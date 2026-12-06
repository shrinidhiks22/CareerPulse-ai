import PDFDocument from 'pdfkit';
import type { FullAnalysisRecord } from '../../src/types/analysis.ts';

export function generateAnalysisPdfBuffer(record: FullAnalysisRecord): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const writeHeading = (title: string) => {
      doc.moveDown(0.7);
      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .fillColor('#0F172A')
        .text(title);
      doc
        .moveTo(doc.page.margins.left, doc.y + 2)
        .lineTo(doc.page.width - doc.page.margins.right, doc.y + 2)
        .strokeColor('#CBD5E1')
        .lineWidth(0.75)
        .stroke();
      doc.moveDown(0.5);
    };

    const writeBody = (text: string) => {
      doc.font('Helvetica').fontSize(10).fillColor('#334155').text(text, { lineGap: 2 });
    };

    const writeBullet = (text: string) => {
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#334155')
        .text(`• ${text}`, { indent: 10, lineGap: 2 });
    };

    // Header
    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#0F172A')
      .text('CareerPulse — Resume & Career Intelligence Report');
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#64748B')
      .text(
        `Candidate: ${record.candidateName}  |  File: ${record.fileName}  |  Generated: ${new Date(
          record.updatedAt
        ).toLocaleDateString()}`
      );

    // Executive Summary Metrics
    writeHeading('1. Executive Summary');
    writeBullet(
      `Overall ATS Score: ${record.atsEvaluation.overallScore}/100 (${record.atsEvaluation.band})`
    );
    writeBullet(
      `Evidence Consistency Score: ${record.authenticityReport.evidenceConsistencyScore}/100 (${record.authenticityReport.indicativeAssessment})`
    );
    writeBullet(
      `Supported Skills Rate: ${record.authenticityReport.supportedSkillsPercentage}%`
    );
    writeBullet(
      `Detected Career Profile: ${record.careerIntelligence.currentCareerProfile}`
    );
    if (record.jobMatchReport) {
      writeBullet(
        `Job Match (${record.jobMatchReport.jobTitle}): ${record.jobMatchReport.jobMatchScore}% (Mandatory Eligibility: ${record.jobMatchReport.mandatoryEligibilityMet === false ? 'Unmet' : 'Met'})`
      );
    }

    // ATS Breakdown
    writeHeading('2. ATS Category Breakdown');
    for (const cat of record.atsEvaluation.categories) {
      writeBullet(`${cat.label}: ${cat.score}/${cat.maxScore}`);
    }
    if (record.atsEvaluation.topRecommendations.length > 0) {
      doc.moveDown(0.3);
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text('Top ATS Improvements:');
      for (const rec of record.atsEvaluation.topRecommendations) {
        writeBullet(rec);
      }
    }

    // Authenticity & Skill Verification
    writeHeading('3. Resume Authenticity & Skill-to-Project Verification');
    writeBody(record.authenticityReport.methodologyNote);
    doc.moveDown(0.3);
    const strong = record.authenticityReport.skillVerifications
      .filter((s) => s.status === 'Strongly Supported')
      .map((s) => s.skill);
    const partial = record.authenticityReport.skillVerifications
      .filter((s) => s.status === 'Partially Supported')
      .map((s) => s.skill);
    const missing = record.authenticityReport.unsupportedSkills;

    writeBullet(`Strongly Supported Skills: ${strong.join(', ') || 'None detected'}`);
    writeBullet(`Partially Supported Skills: ${partial.join(', ') || 'None'}`);
    writeBullet(`Listed but Not Demonstrated in Projects/Experience: ${missing.join(', ') || 'None'}`);

    // Job Description Match (if present)
    if (record.jobMatchReport) {
      writeHeading(`4. Job Description Match — ${record.jobMatchReport.jobTitle}`);
      writeBullet(`Overall Match Score: ${record.jobMatchReport.jobMatchScore}% (Domain: ${record.jobMatchReport.jdDomain})`);
      if (record.jobMatchReport.eligibilitySummary) {
        writeBullet(record.jobMatchReport.eligibilitySummary);
      }
      if (record.jobMatchReport.qualificationGroupMatches && record.jobMatchReport.qualificationGroupMatches.length > 0) {
        for (const qg of record.jobMatchReport.qualificationGroupMatches) {
          writeBullet(`Qualification Group (${qg.operator}): ${qg.label} — ${qg.matched ? 'MATCHED' : 'NOT MATCHED'} (${qg.explanation})`);
        }
      }
      if (record.jobMatchReport.scoreBreakdown && record.jobMatchReport.scoreBreakdown.length > 0) {
        for (const comp of record.jobMatchReport.scoreBreakdown) {
          writeBullet(`${comp.component} (${comp.weight}%): ${comp.score}% — ${comp.detail}`);
        }
      }
      writeBullet(
        `Matched Skills: ${record.jobMatchReport.matchedSkills.join(', ') || 'None'}`
      );
      if (record.jobMatchReport.listedNotDemonstratedSkills && record.jobMatchReport.listedNotDemonstratedSkills.length > 0) {
        writeBullet(
          `Listed but Not Demonstrated: ${record.jobMatchReport.listedNotDemonstratedSkills.join(', ')}`
        );
      }
      writeBullet(
        `Missing Required Skills: ${record.jobMatchReport.missingSkills.join(', ') || 'None'}`
      );
      if (record.jobMatchReport.transferableSkills && record.jobMatchReport.transferableSkills.length > 0) {
        writeBullet(
          `Transferable Soft Abilities (Not Domain Expertise): ${record.jobMatchReport.transferableSkills.map((t) => t.skill).join(', ')}`
        );
      }
      for (const update of record.jobMatchReport.recommendedResumeUpdates) {
        writeBullet(`Update Advice: ${update}`);
      }
    }

    // Career Intelligence & 30-60-90 Day Roadmap
    writeHeading('5. Career Intelligence & 30 / 60 / 90-Day Roadmap');
    writeBody(record.careerIntelligence.profileSummary);
    doc.moveDown(0.3);
    for (const phase of record.careerIntelligence.roadmap) {
      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor('#1E293B')
        .text(`${phase.phase} — ${phase.focus}`);
      for (const obj of phase.objectives) {
        writeBullet(obj);
      }
      doc.moveDown(0.25);
    }

    doc.end();
  });
}
