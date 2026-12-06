import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import type {
  AnalysisHistoryItem,
  AppSettings,
  FullAnalysisRecord,
} from '../../src/types/analysis.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'career_intel.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS analyses (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    candidate_name TEXT NOT NULL,
    file_name TEXT NOT NULL,
    ats_score INTEGER NOT NULL,
    evidence_consistency_score INTEGER NOT NULL,
    indicative_assessment TEXT NOT NULL,
    job_title TEXT,
    job_match_score INTEGER,
    career_profile TEXT NOT NULL,
    payload_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    target_track TEXT NOT NULL,
    ats_strictness TEXT NOT NULL,
    evidence_sensitivity TEXT NOT NULL,
    include_soft_skills_in_match INTEGER NOT NULL
  );
`);

const defaultSettingsStmt = db.prepare(`
  INSERT OR IGNORE INTO settings (
    id,
    target_track,
    ats_strictness,
    evidence_sensitivity,
    include_soft_skills_in_match
  ) VALUES (1, 'Auto-detect from resume', 'balanced', 'standard', 1)
`);
defaultSettingsStmt.run();

export function saveAnalysisRecord(record: FullAnalysisRecord): void {
  const stmt = db.prepare(`
    INSERT INTO analyses (
      id,
      created_at,
      updated_at,
      candidate_name,
      file_name,
      ats_score,
      evidence_consistency_score,
      indicative_assessment,
      job_title,
      job_match_score,
      career_profile,
      payload_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      updated_at = excluded.updated_at,
      candidate_name = excluded.candidate_name,
      file_name = excluded.file_name,
      ats_score = excluded.ats_score,
      evidence_consistency_score = excluded.evidence_consistency_score,
      indicative_assessment = excluded.indicative_assessment,
      job_title = excluded.job_title,
      job_match_score = excluded.job_match_score,
      career_profile = excluded.career_profile,
      payload_json = excluded.payload_json
  `);

  stmt.run(
    record.id,
    record.createdAt,
    record.updatedAt,
    record.candidateName,
    record.fileName,
    record.atsEvaluation.overallScore,
    record.authenticityReport.evidenceConsistencyScore,
    record.authenticityReport.indicativeAssessment,
    record.jobMatchReport ? record.jobMatchReport.jobTitle : null,
    record.jobMatchReport ? record.jobMatchReport.jobMatchScore : null,
    record.careerIntelligence.currentCareerProfile,
    JSON.stringify(record)
  );
}

export function listAnalyses(): AnalysisHistoryItem[] {
  const rows = db
    .prepare(
      `SELECT id, created_at, candidate_name, file_name, ats_score,
              evidence_consistency_score, indicative_assessment,
              job_title, job_match_score, career_profile, payload_json
       FROM analyses
       ORDER BY datetime(created_at) DESC`
    )
    .all() as Array<{
      id: string;
      created_at: string;
      candidate_name: string;
      file_name: string;
      ats_score: number;
      evidence_consistency_score: number;
      indicative_assessment: string;
      job_title: string | null;
      job_match_score: number | null;
      career_profile: string;
      payload_json: string;
    }>;

  return rows.map((row) => {
    let topMissingSkills: string[] = [];
    try {
      const parsed = JSON.parse(row.payload_json) as FullAnalysisRecord;
      if (parsed.jobMatchReport && parsed.jobMatchReport.missingSkills.length > 0) {
        topMissingSkills = parsed.jobMatchReport.missingSkills.slice(0, 5);
      } else {
        topMissingSkills = parsed.careerIntelligence.missingTechnicalSkills.slice(0, 5);
      }
    } catch {
      topMissingSkills = [];
    }

    return {
      id: row.id,
      createdAt: row.created_at,
      candidateName: row.candidate_name,
      fileName: row.file_name,
      atsScore: row.ats_score,
      evidenceConsistencyScore: row.evidence_consistency_score,
      indicativeAssessment: row.indicative_assessment,
      jobTitle: row.job_title,
      jobMatchScore: row.job_match_score,
      topMissingSkills,
      careerProfile: row.career_profile,
    };
  });
}

export function getAnalysisById(id: string): FullAnalysisRecord | null {
  const row = db
    .prepare('SELECT payload_json FROM analyses WHERE id = ?')
    .get(id) as { payload_json: string } | undefined;

  if (!row) {
    return null;
  }

  return JSON.parse(row.payload_json) as FullAnalysisRecord;
}

export function deleteAnalysisById(id: string): boolean {
  const result = db.prepare('DELETE FROM analyses WHERE id = ?').run(id);
  return result.changes > 0;
}

export function clearAllAnalyses(): number {
  const result = db.prepare('DELETE FROM analyses').run();
  return result.changes;
}

export function getAppSettings(): AppSettings {
  const row = db
    .prepare(
      `SELECT target_track, ats_strictness, evidence_sensitivity, include_soft_skills_in_match
       FROM settings WHERE id = 1`
    )
    .get() as
    | {
        target_track: string;
        ats_strictness: 'balanced' | 'strict' | 'lenient';
        evidence_sensitivity: 'standard' | 'rigorous';
        include_soft_skills_in_match: number;
      }
    | undefined;

  if (!row) {
    return {
      targetTrack: 'Auto-detect from resume',
      atsStrictness: 'balanced',
      evidenceSensitivity: 'standard',
      includeSoftSkillsInMatch: true,
    };
  }

  return {
    targetTrack: row.target_track,
    atsStrictness: row.ats_strictness,
    evidenceSensitivity: row.evidence_sensitivity,
    includeSoftSkillsInMatch: Boolean(row.include_soft_skills_in_match),
  };
}

export function updateAppSettings(settings: AppSettings): AppSettings {
  const validStrictness =
    settings.atsStrictness === 'strict' ||
    settings.atsStrictness === 'lenient' ||
    settings.atsStrictness === 'balanced'
      ? settings.atsStrictness
      : 'balanced';

  const validSensitivity =
    settings.evidenceSensitivity === 'rigorous' ||
    settings.evidenceSensitivity === 'standard'
      ? settings.evidenceSensitivity
      : 'standard';

  const targetTrack =
    typeof settings.targetTrack === 'string' && settings.targetTrack.trim().length > 0
      ? settings.targetTrack.trim().slice(0, 80)
      : 'Auto-detect from resume';

  db.prepare(
    `UPDATE settings
     SET target_track = ?,
         ats_strictness = ?,
         evidence_sensitivity = ?,
         include_soft_skills_in_match = ?
     WHERE id = 1`
  ).run(
    targetTrack,
    validStrictness,
    validSensitivity,
    settings.includeSoftSkillsInMatch ? 1 : 0
  );

  return getAppSettings();
}
