import crypto from 'crypto';
import express from 'express';
import multer from 'multer';
import type { FullAnalysisRecord } from '../../src/types/analysis.ts';
import {
  clearAllAnalyses,
  deleteAnalysisById,
  getAnalysisById,
  getAppSettings,
  listAnalyses,
  saveAnalysisRecord,
  updateAppSettings,
} from '../database/db.ts';
import { evaluateAtsScore } from '../services/atsEngine.ts';
import { analyzeResumeAuthenticity } from '../services/authenticityAnalyzer.ts';
import {
  buildRadarMetrics,
  generateCareerIntelligence,
} from '../services/careerRecommender.ts';
import { parseJobDescription } from '../services/jdParser.ts';
import { GeminiApiError } from '../services/geminiClient.ts';
import { matchResumeToJob } from '../services/jobMatcher.ts';
import { generateAnalysisPdfBuffer } from '../services/reportGenerator.ts';
import {
  extractRawTextFromBuffer,
  parseResumeWithStructuredVerification,
} from '../services/resumeParser.ts';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
  fileFilter: (_req, file, cb) => {
    const name = file.originalname.toLowerCase();
    if (name.endsWith('.pdf') || name.endsWith('.docx') || name.endsWith('.txt')) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Please upload a PDF (.pdf) or Word (.docx) document.'));
    }
  },
});

function sanitizeFileNameForHeader(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'report';
}

router.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

router.get('/analyses', (_req, res) => {
  try {
    const items = listAnalyses();
    res.json({ analyses: items });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to list analysis history.',
    });
  }
});

router.get('/analyses/:id', (req, res) => {
  try {
    const record = getAnalysisById(req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Analysis record not found.' });
      return;
    }
    res.json({ analysis: record });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load analysis record.',
    });
  }
});

router.delete('/analyses/:id', (req, res) => {
  try {
    const deleted = deleteAnalysisById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Analysis record not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to delete analysis.',
    });
  }
});

router.delete('/analyses', (_req, res) => {
  try {
    const deletedCount = clearAllAnalyses();
    res.json({ success: true, deletedCount });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to clear history.',
    });
  }
});

router.post('/analyze', (req, res, next) => {
  upload.single('resume')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'File size exceeds the 5 MB limit.' });
        return;
      }
      res.status(400).json({ error: err.message || 'File upload failed.' });
      return;
    }
    next();
  });
}, async (req, res) => {
  try {
    const settings = getAppSettings();
    const jobTitle = typeof req.body?.jobTitle === 'string' ? req.body.jobTitle.trim() : '';
    const jobDescription =
      typeof req.body?.jobDescription === 'string' ? req.body.jobDescription.trim() : '';
    const rawResumeTextInput =
      typeof req.body?.resumeText === 'string' ? req.body.resumeText.trim() : '';

    let rawText = '';
    let fileName = 'pasted_resume.txt';
    let fileType: 'pdf' | 'docx' | 'txt' = 'txt';

    if (req.file) {
      fileName = req.file.originalname;
      const extracted = await extractRawTextFromBuffer(req.file.buffer, req.file.originalname);
      rawText = extracted.text;
      fileType = extracted.fileType;
    } else if (rawResumeTextInput.length >= 60) {
      rawText = rawResumeTextInput;
      fileName =
        typeof req.body?.fileName === 'string' && req.body.fileName.trim()
          ? req.body.fileName.trim().slice(0, 80)
          : 'direct_text_resume.txt';
      fileType = 'txt';
    } else {
      res.status(400).json({
        error: 'Please upload a PDF or DOCX resume file (or paste at least 60 characters of resume text).',
      });
      return;
    }

    const parsedResume = await parseResumeWithStructuredVerification(
      rawText,
      fileName,
      fileType
    );

    let structuredJd = null;
    if (jobDescription.length >= 25) {
      structuredJd = await parseJobDescription(jobTitle, jobDescription);
    }

    const jdSkills = structuredJd ? structuredJd.mandatorySkills : undefined;
    const atsEvaluation = evaluateAtsScore(parsedResume, settings, jdSkills);
    const authenticityReport = analyzeResumeAuthenticity(parsedResume, settings);

    const jobMatchReport = structuredJd
      ? matchResumeToJob(parsedResume, structuredJd, jobDescription, settings)
      : null;

    const careerIntelligence = generateCareerIntelligence(
      parsedResume,
      atsEvaluation,
      authenticityReport,
      jobMatchReport,
      settings
    );

    const radarMetrics = buildRadarMetrics(
      parsedResume,
      atsEvaluation,
      authenticityReport,
      jobMatchReport
    );

    const now = new Date().toISOString();
    const record: FullAnalysisRecord = {
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      candidateName: parsedResume.personalInfo.fullName || 'Candidate',
      fileName: parsedResume.fileName,
      parsedResume,
      atsEvaluation,
      authenticityReport,
      jobMatchReport,
      careerIntelligence,
      radarMetrics,
    };

    saveAnalysisRecord(record);
    res.status(201).json({ analysis: record });
  } catch (err) {
    if (err instanceof GeminiApiError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to analyze this resume.',
    });
  }
});

router.post('/analyses/:id/match-job', async (req, res) => {
  try {
    const existing = getAnalysisById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Analysis record not found.' });
      return;
    }

    const jobTitle = typeof req.body?.jobTitle === 'string' ? req.body.jobTitle.trim() : '';
    const jobDescription =
      typeof req.body?.jobDescription === 'string' ? req.body.jobDescription.trim() : '';

    if (jobDescription.length < 25) {
      res.status(400).json({
        error: 'Please provide a complete job description (at least 25 characters).',
      });
      return;
    }

    const settings = getAppSettings();
    const structuredJd = await parseJobDescription(jobTitle, jobDescription);

    const updatedAts = evaluateAtsScore(
      existing.parsedResume,
      settings,
      structuredJd.mandatorySkills
    );
    const updatedJobMatch = matchResumeToJob(
      existing.parsedResume,
      structuredJd,
      jobDescription,
      settings
    );
    const updatedCareer = generateCareerIntelligence(
      existing.parsedResume,
      updatedAts,
      existing.authenticityReport,
      updatedJobMatch,
      settings
    );
    const updatedRadar = buildRadarMetrics(
      existing.parsedResume,
      updatedAts,
      existing.authenticityReport,
      updatedJobMatch
    );

    const updatedRecord: FullAnalysisRecord = {
      ...existing,
      updatedAt: new Date().toISOString(),
      atsEvaluation: updatedAts,
      jobMatchReport: updatedJobMatch,
      careerIntelligence: updatedCareer,
      radarMetrics: updatedRadar,
    };

    saveAnalysisRecord(updatedRecord);
    res.json({ analysis: updatedRecord });
  } catch (err) {
    if (err instanceof GeminiApiError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to match job description.',
    });
  }
});

router.get('/analyses/:id/report.pdf', async (req, res) => {
  try {
    const record = getAnalysisById(req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Analysis record not found.' });
      return;
    }

    const pdfBuffer = await generateAnalysisPdfBuffer(record);
    const safeName = sanitizeFileNameForHeader(
      record.candidateName.toLowerCase().replace(/\s+/g, '_')
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="careerpulse_${safeName}_report.pdf"`
    );
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate PDF report.',
    });
  }
});

router.get('/settings', (_req, res) => {
  try {
    res.json({ settings: getAppSettings() });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load settings.',
    });
  }
});

router.put('/settings', (req, res) => {
  try {
    const updated = updateAppSettings(req.body ?? {});
    res.json({ settings: updated });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save settings.',
    });
  }
});

export default router;
