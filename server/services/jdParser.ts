import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  LogicalOperator,
  StructuredRequirement,
} from '../../src/types/analysis.ts';
import type { QualificationRequirementGroup } from './educationMatcher.ts';
import {
  classifyRequirementCategory,
  extractSkillsFromText,
  getCanonicalId,
  isSoftOrTransferableSkill,
  normalizeSkillCanonical,
} from './skillNormalizer.ts';

export interface ParsedJobDescription {
  jobTitle: string;
  jdDomain: string;
  mandatoryRequirements: StructuredRequirement[];
  preferredRequirements: StructuredRequirement[];
  alternativeQualifications: QualificationRequirementGroup[];
  experienceRequirements: string[];
  certificationRequirements: string[];
  responsibilities: string[];
  technicalSkills: string[];
  // Compatibility aliases consumed by existing modules
  resolvedJobTitle: string;
  mandatorySkills: string[];
  preferredSkills: string[];
  domainSpecificSkills: string[];
  certificationsAndQualifications: string[];
  toolsAndSoftware: string[];
  transferableSoftSkills: string[];
  requiredQualifications: string[];
  requiredExperienceYears: number | null;
  skillCategories: Array<{ categoryName: string; skills: string[] }>;
  originalSkillWording?: Record<string, string>;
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

async function generateJdJsonWithFallback(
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

export function inferJdDomainDeterministic(text: string): string {
  const lower = text.toLowerCase();
  if (
    /\b(chartered accountant|taxation|gst|tds|statutory audit|financial audit|ind as|tally|icai|bookkeeping|balance sheet|ifrs)\b/i.test(
      lower
    )
  ) {
    return 'Accounting, Taxation & Financial Auditing';
  }
  if (
    /\b(machine learning|deep learning|nlp|pytorch|tensorflow|scikit-learn|llm|data science|ai\/ml|speech-to-text|text-to-speech|computer vision|gemini)\b/i.test(
      lower
    )
  ) {
    return 'AI, Machine Learning & Data Science';
  }
  if (/\b(react|node\.js|typescript|full.?stack|frontend|backend|fastapi|django|kubernetes|aws)\b/i.test(lower)) {
    return 'Software Engineering & Cloud';
  }
  if (/\b(data analyst|power bi|tableau|sql|analytics|business intelligence)\b/i.test(lower)) {
    return 'Data Analytics & Business Intelligence';
  }
  return 'Professional Domain Role';
}

const DEGREE_PREFIX_REGEX =
  /\b(b\.?\s*e\.?\s*\/\s*b\.?\s*tech|b\.?\s*tech|b\.?\s*e\.?|bachelor'?s?(?:\s+of\s+(?:technology|engineering|science|commerce|computer\s+applications))?|m\.?\s*tech|m\.?\s*e\.?|master'?s?(?:\s+of\s+(?:technology|engineering|science|commerce|business\s+administration))?|b\.?\s*sc|m\.?\s*sc|b\.?\s*com|m\.?\s*com|bca|mca|mba)\b/i;

const BRANCH_LIST_ITEM_REGEX =
  /^(information\s+technology|it|computer\s+science(?:\s*(?:&|and)\s*engineering)?|cse|cs|artificial\s+intelligence(?:\s*(?:&|and)\s*(?:machine\s+learning|data\s+science))?|ai(?:\s*&\s*ml|\s*&\s*ds)?|data\s+science|software\s+engineering|electronics(?:\s*(?:&|and)\s*communication)?|ece|mechanical|civil|commerce|accounting|finance|related\s+field)$/i;

/**
 * Parses educational qualification lines and multi-line OR lists like:
 *   B.E/B.Tech in:
 *   - Information Technology
 *   - Computer Science
 *   - Artificial Intelligence
 * or single lines like:
 *   B.E/B.Tech in IT OR CSE OR AI
 *   B.E/B.Tech in Information Technology, Computer Science, or Artificial Intelligence
 */
export function extractQualificationGroupsFromJd(
  jobDescription: string
): QualificationRequirementGroup[] {
  const lines = jobDescription.split(/\r?\n/);
  const groups: QualificationRequirementGroup[] = [];
  let groupIdx = 1;

  let inPreferredSection = false;
  let pendingDegreePrefix: {
    prefix: string;
    status: 'Mandatory' | 'Preferred' | 'Optional';
    options: string[];
  } | null = null;

  const flushPending = () => {
    if (!pendingDegreePrefix) return;
    if (pendingDegreePrefix.options.length > 0) {
      const uniqueOpts = Array.from(new Set(pendingDegreePrefix.options));
      const operator: LogicalOperator =
        pendingDegreePrefix.status === 'Optional'
          ? 'OPTIONAL'
          : uniqueOpts.length > 1
            ? 'OR'
            : 'AND';
      groups.push({
        groupId: `qual_group_${groupIdx++}`,
        label:
          uniqueOpts.length > 1
            ? `${pendingDegreePrefix.prefix} in (${uniqueOpts
                .map((o) => o.replace(`${pendingDegreePrefix!.prefix} in `, ''))
                .join(' OR ')})`
            : uniqueOpts[0],
        operator,
        status: pendingDegreePrefix.status,
        options: uniqueOpts,
      });
    } else {
      groups.push({
        groupId: `qual_group_${groupIdx++}`,
        label: pendingDegreePrefix.prefix,
        operator: pendingDegreePrefix.status === 'Optional' ? 'OPTIONAL' : 'AND',
        status: pendingDegreePrefix.status,
        options: [pendingDegreePrefix.prefix],
      });
    }
    pendingDegreePrefix = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushPending();
      continue;
    }

    if (/^(?:preferred|good\s+to\s+have|nice\s+to\s+have|optional|bonus)\b/i.test(trimmed)) {
      flushPending();
      inPreferredSection = true;
      // Don't continue yet if same line has a degree (e.g. "Preferred: B.Com or M.Com")
    } else if (/^(?:mandatory|required|qualifications?|education|eligible\s+degrees?|technical\s+skills?|skills?|responsibilities)\b/i.test(trimmed)) {
      flushPending();
      inPreferredSection = false;
    }

    const cleanBullet = trimmed.replace(/^[•\-–—*▪►]\s*/, '').trim();

    // Multi-line branch bullet continuation (e.g., "- Information Technology")
    if (pendingDegreePrefix && BRANCH_LIST_ITEM_REGEX.test(cleanBullet)) {
      if (!/related\s+field/i.test(cleanBullet)) {
        pendingDegreePrefix.options.push(`${pendingDegreePrefix.prefix} in ${cleanBullet}`);
      }
      continue;
    }

    // If we were collecting a multi-line degree list and hit something else, flush it
    if (pendingDegreePrefix) {
      flushPending();
    }

    const status: 'Mandatory' | 'Preferred' | 'Optional' =
      inPreferredSection || /\b(preferred|optional|good\s+to\s+have|nice\s+to\s+have)\b/i.test(cleanBullet)
        ? 'Preferred'
        : 'Mandatory';

    // Handle multi-clause semicolon lines like:
    // "Qualified Chartered Accountant (CA / ICAI) required; B.Com or M.Com preferred"
    const subClauses = cleanBullet.split(/\s*;\s*/);
    for (const clause of subClauses) {
      const clauseTrim = clause.trim();
      if (!clauseTrim) continue;

      const clauseStatus: 'Mandatory' | 'Preferred' | 'Optional' =
        /\b(preferred|optional|good\s+to\s+have|nice\s+to\s+have)\b/i.test(clauseTrim)
          ? 'Preferred'
          : status;

      // 1. Check professional qualification (Chartered Accountant / ICAI / CPA / ACCA)
      if (/\b(chartered\s+accountant|icai)\b/i.test(clauseTrim)) {
        groups.push({
          groupId: `qual_group_${groupIdx++}`,
          label: 'Chartered Accountant (ICAI)',
          operator: clauseStatus === 'Preferred' ? 'OPTIONAL' : 'AND',
          status: clauseStatus,
          options: ['Chartered Accountant (ICAI)'],
        });
      }

      // 2. Check multi-line degree header ending with "in:" or "in"
      const multiLineHeaderMatch = clauseTrim.match(
        /^((?:b\.?\s*e\.?\s*\/\s*b\.?\s*tech|b\.?\s*tech|b\.?\s*e\.?|bachelor'?s?(?:\s+degree)?|m\.?\s*tech|master'?s?(?:\s+degree)?|b\.?\s*sc|m\.?\s*sc|b\.?\s*com|m\.?\s*com))\s+in\s*:?\s*$/i
      );
      if (multiLineHeaderMatch) {
        pendingDegreePrefix = {
          prefix: multiLineHeaderMatch[1].trim(),
          status: clauseStatus,
          options: [],
        };
        continue;
      }

      // 3. Check inline degree with OR / comma / slash branches:
      // e.g. "B.E/B.Tech in IT OR CSE OR AI" or "B.E/B.Tech in Information Technology, Computer Science, or Artificial Intelligence"
      const inlineBranchMatch = clauseTrim.match(
        /((?:b\.?\s*e\.?\s*\/\s*b\.?\s*tech|b\.?\s*tech|b\.?\s*e\.?|bachelor'?s?(?:\s+degree)?|m\.?\s*tech|master'?s?(?:\s+degree)?|b\.?\s*sc|m\.?\s*sc|b\.?\s*com|m\.?\s*com))\s+in\s+(.+)$/i
      );
      if (inlineBranchMatch) {
        const prefix = inlineBranchMatch[1].trim();
        const rhs = inlineBranchMatch[2]
          .replace(/\b(required|preferred|mandatory|or\s+equivalent|or\s+related\s+fields?|from\s+a\s+recognized.*)$/i, '')
          .trim();

        const rawBranches = rhs
          .split(/\s*(?:\bOR\b|\bor\b|,|\/|\|)\s*/i)
          .map((b) => b.replace(/^(?:or|and)\s+/i, '').replace(/[.)]+$/, '').trim())
          .filter((b) => b.length >= 2 && !/^related\s+field/i.test(b));

        if (rawBranches.length > 0) {
          const options = rawBranches.map((b) => `${prefix} in ${b}`);
          const operator: LogicalOperator =
            clauseStatus === 'Preferred'
              ? 'OPTIONAL'
              : options.length > 1
                ? 'OR'
                : 'AND';
          groups.push({
            groupId: `qual_group_${groupIdx++}`,
            label:
              options.length > 1
                ? `${prefix} in (${rawBranches.join(' OR ')})`
                : options[0],
            operator,
            status: clauseStatus,
            options,
          });
          continue;
        }
      }

      // 4. Standalone degree mentions (e.g. "B.Com or M.Com preferred", "B.Tech / B.E. degree")
      if (DEGREE_PREFIX_REGEX.test(clauseTrim) && !inlineBranchMatch) {
        const orTokens = clauseTrim
          .replace(/\b(preferred|required|mandatory|qualification)\b/gi, '')
          .split(/\s*(?:\bor\b|\/|,)\s*/i)
          .map((t) => t.trim())
          .filter((t) => DEGREE_PREFIX_REGEX.test(t));

        if (orTokens.length > 1) {
          groups.push({
            groupId: `qual_group_${groupIdx++}`,
            label: orTokens.join(' OR '),
            operator: clauseStatus === 'Preferred' ? 'OPTIONAL' : 'OR',
            status: clauseStatus,
            options: orTokens,
          });
        } else if (orTokens.length === 1) {
          groups.push({
            groupId: `qual_group_${groupIdx++}`,
            label: orTokens[0],
            operator: clauseStatus === 'Preferred' ? 'OPTIONAL' : 'AND',
            status: clauseStatus,
            options: [orTokens[0]],
          });
        }
      }
    }
  }

  flushPending();

  // Deduplicate identical qualification groups by label
  const deduped: QualificationRequirementGroup[] = [];
  const seenLabels = new Set<string>();
  for (const g of groups) {
    const key = `${g.status}::${g.options.join('|').toLowerCase()}`;
    if (!seenLabels.has(key)) {
      seenLabels.add(key);
      deduped.push(g);
    }
  }
  return deduped;
}

const EXPERIENCE_LINE_REGEX =
  /(\d+\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:hands-on\s+)?(?:experience|exp)|freshers?\s+with\s+internships?|internship\s+experience)/i;

const RESPONSIBILITY_VERB_REGEX =
  /^(design|develop|build|collaborate|maintain|architect|lead|manage|prepare|conduct|perform|review|ensure|work\s+with|participate|write|optimize|monitor|deploy|research)\b/i;

export function parseJobDescriptionDeterministic(
  jobTitle: string,
  jobDescription: string
): ParsedJobDescription {
  const combined = `${jobTitle}\n${jobDescription}`;
  const jdDomain = inferJdDomainDeterministic(combined);
  const resolvedJobTitle = jobTitle.trim() || jdDomain;

  const alternativeQualifications = extractQualificationGroupsFromJd(jobDescription);
  const extractedAll = extractSkillsFromText(combined);

  const lines = jobDescription.split(/\r?\n/);
  const preferredClauses: string[] = [];
  const experienceRequirements: string[] = [];
  const responsibilities: string[] = [];

  let inPreferredSection = false;
  let inResponsibilitiesSection = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const cleanBullet = line.replace(/^[•\-–—*▪►]\s*/, '').trim();

    const isPreferredHdr = /^(?:preferred|nice\s+to\s+have|good\s+to\s+have|bonus|optional)\b/i.test(
      line
    );
    const isRespHdr = /^(?:responsibilities|key\s+responsibilities|what\s+you'?ll\s+do|role\s+overview|duties)\b/i.test(
      line
    );
    const isReqHdr = /^(?:mandatory|required|core|requirements|qualifications|education|technical\s+skills|skills|tools|soft\s+skills)\b/i.test(
      line
    );

    if (isPreferredHdr) {
      inPreferredSection = true;
      inResponsibilitiesSection = false;
      preferredClauses.push(line);
      continue;
    }
    if (isRespHdr) {
      inResponsibilitiesSection = true;
      inPreferredSection = false;
      continue;
    }
    if (isReqHdr || /:$/.test(line)) {
      inPreferredSection = false;
      inResponsibilitiesSection = false;
    }

    if (EXPERIENCE_LINE_REGEX.test(cleanBullet)) {
      if (!experienceRequirements.includes(cleanBullet)) {
        experienceRequirements.push(cleanBullet);
      }
    }

    if (inPreferredSection) {
      preferredClauses.push(line);
    } else if (/preferred|nice\s+to\s+have|good\s+to\s+have|bonus|optional/i.test(line)) {
      for (const part of line.split(';')) {
        if (/preferred|nice\s+to\s+have|good\s+to\s+have|bonus|optional/i.test(part)) {
          preferredClauses.push(part);
        }
      }
    }

    if (
      inResponsibilitiesSection ||
      (RESPONSIBILITY_VERB_REGEX.test(cleanBullet) && cleanBullet.split(/\s+/).length >= 6)
    ) {
      if (responsibilities.length < 15 && !responsibilities.includes(cleanBullet)) {
        responsibilities.push(cleanBullet);
      }
    }
  }

  const preferredExtracted = new Set(
    extractSkillsFromText(preferredClauses.join('\n')).technicalSkills
  );

  // Exclude academic degrees like B.Com/M.Com from skill list because educationMatcher evaluates degrees cleanly
  const technicalSkills = extractedAll.technicalSkills.filter(
    (s) => extractedAll.skillCategories[s] !== 'Finance Certifications' || s === 'Chartered Accountant (ICAI)' || s === 'CPA / ACCA / CFA'
  );

  const mandatorySkills: string[] = [];
  const preferredSkills: string[] = [];
  const certificationsAndQualifications: string[] = [];
  const toolsAndSoftware: string[] = [];
  const domainSpecificSkills: string[] = [];

  for (const skill of technicalSkills) {
    const cat = extractedAll.skillCategories[skill] ?? '';
    if (cat === 'Finance Certifications') {
      certificationsAndQualifications.push(skill);
    } else if (
      cat === 'Accounting Software' ||
      cat === 'Databases' ||
      cat === 'Cloud & DevOps'
    ) {
      toolsAndSoftware.push(skill);
    } else {
      domainSpecificSkills.push(skill);
    }

    if (preferredExtracted.has(skill)) {
      preferredSkills.push(skill);
    } else {
      mandatorySkills.push(skill);
    }
  }

  // Capture explicit certification phrases (Salesforce, AWS, GCP, Azure, Kubernetes, Finance, etc.)
  const certRegexMatches = combined.match(
    /\b((?:AWS|Amazon\s+Web\s+Services|Google\s+Cloud|GCP|Microsoft\s+Azure|Salesforce|Kubernetes|Oracle|Cisco|CompTIA)\s+(?:Certified\s+)?[A-Za-z0-9\s\-]{2,45}?(?:certification|certificate|developer|architect|administrator|engineer|specialist|associate|professional)|Certified\s+Kubernetes\s+(?:Administrator|Application\s+Developer)|TensorFlow\s+Developer\s+Certificate|Chartered\s+Accountant\s*\(?ICAI\)?|CPA|ACCA|CFA)\b/gi
  );
  const certificationRequirements = Array.from(
    new Set([
      ...certificationsAndQualifications,
      ...(certRegexMatches ?? []).map((m) => m.trim()),
    ])
  );

  // Preserve original JD casing for each extracted canonical skill
  const originalSkillWording: Record<string, string> = {};
  for (const [canon, aliasLower] of Object.entries(extractedAll.matchedAliases)) {
    const escaped = aliasLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\ /g, '[\\s\\-_]+');
    const re = new RegExp(`(^|[^a-zA-Z0-9])(${escaped})([^a-zA-Z0-9]|$)`, 'i');
    const m = combined.match(re);
    originalSkillWording[canon.toLowerCase()] = m?.[2]?.trim() || canon;
  }

  const mandatoryRequirements: StructuredRequirement[] = [];
  const preferredRequirements: StructuredRequirement[] = [];

  let reqIdx = 1;
  for (const skill of mandatorySkills) {
    const cat = extractedAll.skillCategories[skill];
    if (cat === 'Finance Certifications') continue;
    mandatoryRequirements.push({
      id: `req_m_${reqIdx++}`,
      originalWording: originalSkillWording[skill.toLowerCase()] || skill,
      normalizedRequirement: skill,
      canonicalId: getCanonicalId(skill),
      category: classifyRequirementCategory(skill),
      status: 'Mandatory',
      evidenceRequired: 'Project, internship, or work implementation preferred; skills listing verified against evidence',
    });
  }

  for (const skill of preferredSkills) {
    const cat = extractedAll.skillCategories[skill];
    if (cat === 'Finance Certifications') continue;
    preferredRequirements.push({
      id: `req_p_${reqIdx++}`,
      originalWording: originalSkillWording[skill.toLowerCase()] || skill,
      normalizedRequirement: skill,
      canonicalId: getCanonicalId(skill),
      category: classifyRequirementCategory(skill),
      status: 'Preferred',
      evidenceRequired: 'Project, internship, or related tool proficiency',
    });
  }

  for (const qGroup of alternativeQualifications) {
    const targetArr =
      qGroup.status === 'Mandatory' ? mandatoryRequirements : preferredRequirements;
    targetArr.push({
      id: qGroup.groupId,
      originalWording: qGroup.label,
      normalizedRequirement: qGroup.label,
      canonicalId: getCanonicalId(qGroup.label),
      category: qGroup.options.some((o) => /chartered accountant|icai|cpa|acca|cfa/i.test(o))
        ? 'Certification'
        : 'Educational Qualification',
      status: qGroup.status,
      groupId: qGroup.groupId,
      operator: qGroup.operator,
      alternatives: qGroup.options,
      evidenceRequired: 'Academic degree/specialization or accredited professional credential',
    });
  }

  // Dynamic JD-driven skillCategories for Bar Chart (exclude certifications unless empty)
  const categoryMap = new Map<string, string[]>();
  for (const skill of technicalSkills) {
    const cat = extractedAll.skillCategories[skill] ?? 'Domain Skills';
    if (cat === 'Finance Certifications') continue;
    if (!categoryMap.has(cat)) categoryMap.set(cat, []);
    categoryMap.get(cat)!.push(skill);
  }
  if (categoryMap.size === 0 && certificationRequirements.length > 0) {
    categoryMap.set('Certifications & Qualifications', certificationRequirements);
  }

  const skillCategories = Array.from(categoryMap.entries()).map(
    ([categoryName, skills]) => ({ categoryName, skills })
  );

  const expMatch = combined.match(/(\d+)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i);
  const requiredExperienceYears = expMatch ? Number.parseInt(expMatch[1], 10) : null;

  return {
    jobTitle: resolvedJobTitle,
    resolvedJobTitle,
    jdDomain,
    mandatoryRequirements,
    preferredRequirements,
    alternativeQualifications,
    experienceRequirements,
    certificationRequirements,
    responsibilities,
    technicalSkills: mandatorySkills.concat(preferredSkills),
    mandatorySkills,
    preferredSkills,
    domainSpecificSkills,
    certificationsAndQualifications: certificationRequirements,
    toolsAndSoftware,
    transferableSoftSkills: extractedAll.softSkills,
    requiredQualifications: alternativeQualifications.flatMap((g) => g.options),
    requiredExperienceYears:
      requiredExperienceYears !== null && !Number.isNaN(requiredExperienceYears)
        ? requiredExperienceYears
        : null,
    skillCategories,
    originalSkillWording,
  };
}

function sanitizeStringArray(arr: unknown, maxItems = 40): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (cleaned.length < 2 || cleaned.length > 85) continue;
    // Do not turn long responsibility sentences into technical skills
    if (cleaned.split(/\s+/).length > 7) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

function isDegreeOrBranchName(item: string): boolean {
  return (
    DEGREE_PREFIX_REGEX.test(item) ||
    BRANCH_LIST_ITEM_REGEX.test(item.trim()) ||
    /\b(bachelor|master|engineering\s+degree|undergraduate|postgraduate)\b/i.test(item)
  );
}

/**
 * Parses a Job Description using deterministic logical-group extraction + Gemini structured JSON enrichment.
 * Validates all Gemini outputs against the source text and preserves OR qualification groups accurately.
 */
export async function parseJobDescription(
  jobTitle: string,
  jobDescription: string
): Promise<ParsedJobDescription> {
  const baseline = parseJobDescriptionDeterministic(jobTitle, jobDescription);
  const ai = getGeminiClient();
  if (!ai) {
    return baseline;
  }

  const jdSchema: Record<string, unknown> = {
    type: Type.OBJECT,
    properties: {
      resolvedJobTitle: { type: Type.STRING },
      jdDomain: { type: Type.STRING },
      mandatoryTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      preferredTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      certificationRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
      toolsAndSoftware: { type: Type.ARRAY, items: { type: Type.STRING } },
      transferableSoftSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      responsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
      requiredExperienceYears: { type: Type.NUMBER },
      skillCategories: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            categoryName: { type: Type.STRING },
            skills: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['categoryName', 'skills'],
        },
      },
    },
    required: [
      'resolvedJobTitle',
      'jdDomain',
      'mandatoryTechnicalSkills',
      'preferredTechnicalSkills',
      'certificationRequirements',
      'toolsAndSoftware',
      'transferableSoftSkills',
      'responsibilities',
      'requiredExperienceYears',
      'skillCategories',
    ],
  };

  let rawJson: string;
  try {
    rawJson = await generateJdJsonWithFallback(
      ai,
      `Extract structured job requirements ONLY from the provided Job Title and Job Description.
Strict Rules:
1. Extract concise technical skills, frameworks, AI/ML technologies, tools, or accounting/finance competencies into mandatoryTechnicalSkills / preferredTechnicalSkills.
2. NEVER put academic degrees or branch alternatives (e.g. "B.E/B.Tech in Information Technology", "Computer Science", "Artificial Intelligence") into mandatoryTechnicalSkills—education is evaluated separately.
3. NEVER turn full responsibility sentences (e.g. "Collaborate with teams to deploy scalable pipelines") into skills; put those into responsibilities.
4. Separate soft/transferable skills into transferableSoftSkills.
5. Group technical/domain skills into dynamic skillCategories matching THIS job's industry (e.g., "AI/ML & NLP", "Speech & Audio AI", "Backend & APIs" for AI/ML JD; "Accounting", "Taxation", "Auditing", "Financial Reporting", "Accounting Software", "Regulatory Compliance" for CA JD).
6. Return requiredExperienceYears as a number if stated, or -1 if not stated.

JOB TITLE: ${jobTitle || '(infer from JD)'}
JOB DESCRIPTION:
${jobDescription.slice(0, 12000)}`,
      jdSchema
    );
  } catch (err) {
    if (isTransientOverloadError(err)) {
      return baseline;
    }
    throw err;
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawJson) as Record<string, unknown>;
  } catch {
    return baseline;
  }

  const jdLower = `${jobTitle}\n${jobDescription}`.toLowerCase();
  const appearsInJd = (item: string): boolean => {
    const words = item
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2);
    if (words.length === 0) return false;
    return words.some((w) => jdLower.includes(w));
  };

  const normalizeAndFilterSkills = (rawArr: unknown): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const s of sanitizeStringArray(rawArr, 35)) {
      if (isSoftOrTransferableSkill(s) || isDegreeOrBranchName(s)) continue;
      if (RESPONSIBILITY_VERB_REGEX.test(s) && s.split(/\s+/).length >= 4) continue;
      if (!appearsInJd(s)) continue;
      const norm = normalizeSkillCanonical(s);
      if (isDegreeOrBranchName(norm)) continue;
      const key = norm.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(norm);
      }
    }
    return out;
  };

  const mergeUnique = (a: string[], b: string[]): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of [...a, ...b]) {
      const norm = normalizeSkillCanonical(item);
      if (isDegreeOrBranchName(norm)) continue;
      const key = norm.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(norm);
      }
    }
    return out;
  };

  const gemPref = normalizeAndFilterSkills(parsed.preferredTechnicalSkills);
  const mergedPreferred = mergeUnique(baseline.preferredSkills, gemPref);
  const prefLower = new Set(mergedPreferred.map((s) => s.toLowerCase()));

  const gemMand = normalizeAndFilterSkills(parsed.mandatoryTechnicalSkills);
  const mergedMandatory = mergeUnique(baseline.mandatorySkills, gemMand).filter(
    (s) => !prefLower.has(s.toLowerCase())
  );

  const gemTools = normalizeAndFilterSkills(parsed.toolsAndSoftware);
  const mergedTools = mergeUnique(baseline.toolsAndSoftware, gemTools);

  const gemCerts = sanitizeStringArray(parsed.certificationRequirements, 15)
    .filter((c) => !isDegreeOrBranchName(c) && appearsInJd(c))
    .map((c) => normalizeSkillCanonical(c));
  const mergedCerts = Array.from(
    new Set([...baseline.certificationRequirements, ...gemCerts])
  );

  const gemSoft = sanitizeStringArray(parsed.transferableSoftSkills, 15)
    .filter((s) => isSoftOrTransferableSkill(s))
    .map((s) => normalizeSkillCanonical(s));
  const softSeen = new Set<string>();
  const mergedSoft: string[] = [];
  for (const s of [...baseline.transferableSoftSkills, ...gemSoft]) {
    const norm = normalizeSkillCanonical(s);
    const key = norm.toLowerCase();
    if (norm && !softSeen.has(key)) {
      softSeen.add(key);
      mergedSoft.push(norm);
    }
  }

  const skillCategories: Array<{ categoryName: string; skills: string[] }> = [];
  if (Array.isArray(parsed.skillCategories)) {
    for (const rawCat of parsed.skillCategories) {
      if (!rawCat || typeof rawCat !== 'object') continue;
      const c = rawCat as Record<string, unknown>;
      const categoryName = typeof c.categoryName === 'string' ? c.categoryName.trim() : '';
      const skills = normalizeAndFilterSkills(c.skills);
      if (categoryName && skills.length > 0) {
        skillCategories.push({ categoryName, skills });
      }
    }
  }

  const finalCategories =
    skillCategories.length > 0 ? skillCategories : baseline.skillCategories;

  const finalTitle =
    jobTitle.trim() ||
    (typeof parsed.resolvedJobTitle === 'string' && parsed.resolvedJobTitle.trim()
      ? parsed.resolvedJobTitle.trim()
      : baseline.resolvedJobTitle);

  const finalDomain =
    typeof parsed.jdDomain === 'string' && parsed.jdDomain.trim()
      ? parsed.jdDomain.trim()
      : baseline.jdDomain;

  const expVal =
    typeof parsed.requiredExperienceYears === 'number' &&
    parsed.requiredExperienceYears >= 0
      ? parsed.requiredExperienceYears
      : baseline.requiredExperienceYears;

  const responsibilities = Array.isArray(parsed.responsibilities)
    ? parsed.responsibilities
        .filter((r): r is string => typeof r === 'string' && r.trim().length >= 8)
        .map((r) => r.trim())
        .slice(0, 12)
    : baseline.responsibilities;

  // Rebuild structured mandatoryRequirements & preferredRequirements coherently
  let idx = 1;
  const origWording = baseline.originalSkillWording ?? {};
  const mandatoryRequirements: StructuredRequirement[] = [
    ...mergedMandatory
      .filter((s) => !mergedCerts.includes(s))
      .map((s) => ({
        id: `req_m_${idx++}`,
        originalWording: origWording[s.toLowerCase()] || s,
        normalizedRequirement: s,
        canonicalId: getCanonicalId(s),
        category: classifyRequirementCategory(s),
        status: 'Mandatory' as const,
        evidenceRequired: 'Project, internship, or work implementation preferred',
      })),
    ...baseline.alternativeQualifications
      .filter((q) => q.status === 'Mandatory')
      .map((q) => ({
        id: q.groupId,
        originalWording: q.label,
        normalizedRequirement: q.label,
        canonicalId: getCanonicalId(q.label),
        category: (q.options.some((o) => /chartered accountant|icai|cpa|acca|cfa/i.test(o))
          ? 'Certification'
          : 'Educational Qualification') as StructuredRequirement['category'],
        status: 'Mandatory' as const,
        groupId: q.groupId,
        operator: q.operator,
        alternatives: q.options,
        evidenceRequired: 'Academic degree/specialization or accredited professional credential',
      })),
  ];

  const preferredRequirements: StructuredRequirement[] = [
    ...mergedPreferred.map((s) => ({
      id: `req_p_${idx++}`,
      originalWording: origWording[s.toLowerCase()] || s,
      normalizedRequirement: s,
      canonicalId: getCanonicalId(s),
      category: classifyRequirementCategory(s),
      status: 'Preferred' as const,
      evidenceRequired: 'Project, internship, or related tool proficiency',
    })),
    ...baseline.alternativeQualifications
      .filter((q) => q.status !== 'Mandatory')
      .map((q) => ({
        id: q.groupId,
        originalWording: q.label,
        normalizedRequirement: q.label,
        canonicalId: getCanonicalId(q.label),
        category: 'Educational Qualification' as const,
        status: 'Preferred' as const,
        groupId: q.groupId,
        operator: q.operator,
        alternatives: q.options,
        evidenceRequired: 'Academic degree/specialization',
      })),
  ];

  return {
    ...baseline,
    jobTitle: finalTitle,
    resolvedJobTitle: finalTitle,
    jdDomain: finalDomain,
    mandatoryRequirements,
    preferredRequirements,
    responsibilities: responsibilities.length > 0 ? responsibilities : baseline.responsibilities,
    technicalSkills: Array.from(new Set([...mergedMandatory, ...mergedPreferred])),
    mandatorySkills: mergedMandatory,
    preferredSkills: mergedPreferred,
    toolsAndSoftware: mergedTools,
    certificationsAndQualifications: mergedCerts,
    certificationRequirements: mergedCerts,
    transferableSoftSkills: mergedSoft,
    requiredExperienceYears: expVal,
    skillCategories: finalCategories,
  };
}
