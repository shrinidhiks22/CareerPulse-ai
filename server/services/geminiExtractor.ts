import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  EducationEntry,
  EducationLevel,
  ExperienceEntry,
} from '../../src/types/analysis.ts';
import { extractEducationYearsAndStatus } from './educationMatcher.ts';
import {
  parseJobDescription,
  parseJobDescriptionDeterministic,
  type ParsedJobDescription,
} from './jdParser.ts';
import { extractSkillsFromText } from './skillNormalizer.ts';

export type StructuredJdExtraction = ParsedJobDescription;

export interface StructuredResumeExtraction {
  primaryDomain: string;
  education: EducationEntry[];
  internships: ExperienceEntry[];
  workExperience: ExperienceEntry[];
  certifications: string[];
  extractedSkills: string[];
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isPermanentClientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /PERMISSION_DENIED|API_KEY_INVALID|INVALID_ARGUMENT|403|401|400|NOT_FOUND|404/i.test(msg);
}

function isTransientOverloadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|504|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|temporarily/i.test(msg);
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (isPermanentClientError(err) || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw lastErr;
}

async function generateStructuredJsonWithFallback(
  ai: GoogleGenAI,
  contents: string,
  responseSchema: Record<string, unknown>
): Promise<string> {
  try {
    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
      2
    );
    return (response.text ?? '{}').trim();
  } catch (err) {
    if (!isTransientOverloadError(err)) {
      throw err;
    }
    const liteResponse = await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents,
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
      2
    );
    return (liteResponse.text ?? '{}').trim();
  }
}

function sanitizeStringArray(arr: unknown, maxItems = 40): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (cleaned.length < 2 || cleaned.length > 90) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

function normalizeEducationLevel(raw: unknown): EducationLevel {
  const s = typeof raw === 'string' ? raw.toLowerCase() : '';
  if (s.includes('10') || (s.includes('secondary') && !s.includes('senior') && !s.includes('higher'))) {
    return 'School (10th)';
  }
  if (s.includes('12') || s.includes('higher secondary') || s.includes('senior secondary')) {
    return 'Higher Secondary (12th)';
  }
  if (s.includes('postgraduate') || s.includes('master')) {
    return 'Postgraduate Degree';
  }
  if (s.includes('diploma') || s.includes('associate')) {
    return 'Diploma / Associate';
  }
  if (s.includes('certification')) {
    return 'Professional Certification';
  }
  if (s.includes('undergraduate') || s.includes('bachelor') || s.includes('b.tech') || s.includes('degree')) {
    return 'Undergraduate Degree';
  }
  return 'Other';
}

function tokenAppearsInSource(text: string, sourceLower: string): boolean {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  if (words.length === 0) return false;
  const hits = words.filter((w) => sourceLower.includes(w)).length;
  return hits / words.length >= 0.45;
}

export async function extractStructuredResumeWithGemini(
  rawText: string
): Promise<StructuredResumeExtraction | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const schema: Record<string, unknown> = {
    type: Type.OBJECT,
    properties: {
      primaryDomain: { type: Type.STRING },
      education: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            level: {
              type: Type.STRING,
              description:
                'One of: School (10th), Higher Secondary (12th), Undergraduate Degree, Postgraduate Degree, Diploma / Associate, Other',
            },
            degree: { type: Type.STRING },
            field: { type: Type.STRING },
            institution: { type: Type.STRING },
            duration: { type: Type.STRING },
            gpa: { type: Type.STRING },
          },
          required: ['level', 'degree', 'field', 'institution', 'duration', 'gpa'],
        },
      },
      internships: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            organization: { type: Type.STRING },
            duration: { type: Type.STRING },
            bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'organization', 'duration', 'bullets'],
        },
      },
      workExperience: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            organization: { type: Type.STRING },
            duration: { type: Type.STRING },
            bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'organization', 'duration', 'bullets'],
        },
      },
      certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
      extractedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: [
      'primaryDomain',
      'education',
      'internships',
      'workExperience',
      'certifications',
      'extractedSkills',
    ],
  };

  let rawJson: string;
  try {
    rawJson = await generateStructuredJsonWithFallback(
      ai,
      `Extract structured resume entities strictly from the provided resume text.
Rules:
1. Do NOT invent, infer, or duplicate entries.
2. Count each distinct internship or job role ONCE (do not split a role's date line or location line into a separate entry, and never treat academic projects as internships).
3. Extract ALL academic education entries (including 10th / Class X, 12th / Class XII, B.Tech / Bachelor's, Master's) with their degree, specialization/field (e.g. Information Technology), institution, duration (e.g. 2023-2027), and GPA/percentage.
4. Keep professional certifications separate from academic degrees.
5. Identify the candidate's primary domain (e.g., "Information Technology & Software Engineering", "Accounting & Finance", "AI & Data Science", etc.).

RESUME TEXT:
${rawText.slice(0, 14000)}`,
      schema
    );
  } catch (err) {
    if (isTransientOverloadError(err)) {
      return null;
    }
    throw err;
  }

  const parsed = JSON.parse(rawJson) as Record<string, unknown>;
  const sourceLower = rawText.toLowerCase();

  const validateExperienceList = (
    items: unknown,
    type: 'work' | 'internship'
  ): ExperienceEntry[] => {
    if (!Array.isArray(items)) return [];
    const seen = new Set<string>();
    const results: ExperienceEntry[] = [];

    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const title = typeof item.title === 'string' ? item.title.trim() : '';
      const organization =
        typeof item.organization === 'string' ? item.organization.trim() : '';
      const duration = typeof item.duration === 'string' ? item.duration.trim() : '';
      const bullets = sanitizeStringArray(item.bullets, 12);

      if (!title && !organization) continue;
      const anchor = `${title} ${organization}`.trim();
      if (!tokenAppearsInSource(anchor, sourceLower)) continue;

      const dedupeKey = `${title.toLowerCase()}::${organization.toLowerCase()}::${duration.toLowerCase()}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const combined = `${title} ${organization} ${bullets.join(' ')}`;
      results.push({
        title,
        organization,
        duration,
        type,
        bullets,
        technologies: extractSkillsFromText(combined).technicalSkills,
      });
    }
    return results;
  };

  const education: EducationEntry[] = [];
  if (Array.isArray(parsed.education)) {
    for (const rawEdu of parsed.education) {
      if (!rawEdu || typeof rawEdu !== 'object') continue;
      const edu = rawEdu as Record<string, unknown>;
      const degree = typeof edu.degree === 'string' ? edu.degree.trim() : '';
      const field = typeof edu.field === 'string' ? edu.field.trim() : '';
      const institution =
        typeof edu.institution === 'string' ? edu.institution.trim() : '';
      const duration = typeof edu.duration === 'string' ? edu.duration.trim() : '';
      const gpa = typeof edu.gpa === 'string' ? edu.gpa.trim() : '';

      if (!degree && !institution) continue;
      if (!tokenAppearsInSource(`${degree} ${institution}`, sourceLower)) continue;

      const yrInfo = extractEducationYearsAndStatus(`${duration} ${degree}`);
      education.push({
        level: normalizeEducationLevel(edu.level ?? degree),
        degree,
        field,
        specialization: field,
        institution,
        duration: duration || yrInfo.duration,
        startYear: yrInfo.startYear,
        completionYear: yrInfo.completionYear,
        status: yrInfo.status,
        gpa,
      });
    }
  }

  return {
    primaryDomain:
      typeof parsed.primaryDomain === 'string' && parsed.primaryDomain.trim()
        ? parsed.primaryDomain.trim()
        : 'General Technical Profile',
    education,
    internships: validateExperienceList(parsed.internships, 'internship'),
    workExperience: validateExperienceList(parsed.workExperience, 'work'),
    certifications: sanitizeStringArray(parsed.certifications, 20).filter((c) =>
      tokenAppearsInSource(c, sourceLower)
    ),
    extractedSkills: sanitizeStringArray(parsed.extractedSkills, 50),
  };
}

export function extractStructuredJdDeterministic(
  jobTitle: string,
  jobDescription: string
): StructuredJdExtraction {
  return parseJobDescriptionDeterministic(jobTitle, jobDescription);
}

export async function extractStructuredJdWithGemini(
  jobTitle: string,
  jobDescription: string
): Promise<StructuredJdExtraction> {
  return parseJobDescription(jobTitle, jobDescription);
}
