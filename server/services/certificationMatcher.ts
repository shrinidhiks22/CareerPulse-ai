import type { ParsedResume } from '../../src/types/analysis.ts';
import { containsSkillAlias, normalizeSkillCanonical } from './skillNormalizer.ts';

export interface CertificationEvaluationResult {
  matchedCertifications: string[];
  missingCertifications: string[];
  certificationScore: number;
  detail: string;
}

const ACADEMIC_DEGREE_ONLY_REGEX =
  /^(?:b\.?\s*tech|b\.?\s*e\.?|b\.?\s*sc|b\.?\s*com|m\.?\s*tech|m\.?\s*sc|m\.?\s*com|mba|mca|bachelor'?s?|master'?s?|ph\.?\s*d)/i;

const CERT_ACRONYM_EXPANSIONS: Array<[RegExp, string]> = [
  [/\baws\b/gi, 'amazon web services'],
  [/\bgcp\b/gi, 'google cloud platform'],
  [/\bcka\b/gi, 'certified kubernetes administrator'],
  [/\bckad\b/gi, 'certified kubernetes application developer'],
  [/\bpmp\b/gi, 'project management professional'],
  [/\bsfdc\b/gi, 'salesforce'],
  [/\bicai\b/gi, 'chartered accountant'],
  [/\bdev\b/gi, 'developer'],
  [/\bsa\b/gi, 'solutions architect'],
];

const CERT_FILLER_TOKENS = new Set([
  'certified',
  'certification',
  'certifications',
  'certificate',
  'credential',
  'credentials',
  'license',
  'exam',
  'program',
  'in',
  'of',
  'for',
  'the',
  'and',
  'level',
  'track',
]);

/**
 * Normalizes a certification phrase into canonical core tokens so variations like
 * "Salesforce Certified Platform Developer" and "Salesforce Platform Developer certification"
 * produce the exact same token set ["developer", "platform", "salesforce"].
 */
export function normalizeCertificationTokens(raw: string): string[] {
  let s = raw
    .toLowerCase()
    .replace(/[–—−]/g, ' ')
    .replace(/[().,:/\\_-]+/g, ' ')
    .trim();

  for (const [pattern, replacement] of CERT_ACRONYM_EXPANSIONS) {
    s = s.replace(pattern, replacement);
  }

  return Array.from(
    new Set(
      s
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && !CERT_FILLER_TOKENS.has(t))
    )
  ).sort();
}

export function isCertificationEquivalent(resumeCert: string, jdCert: string): boolean {
  if (!resumeCert.trim() || !jdCert.trim()) return false;
  if (ACADEMIC_DEGREE_ONLY_REGEX.test(resumeCert.trim())) return false;

  const canonRes = normalizeSkillCanonical(resumeCert);
  const canonJd = normalizeSkillCanonical(jdCert);
  if (canonRes.toLowerCase() === canonJd.toLowerCase()) {
    return true;
  }

  const resTokens = normalizeCertificationTokens(resumeCert);
  const jdTokens = normalizeCertificationTokens(jdCert);
  if (resTokens.length === 0 || jdTokens.length === 0) return false;

  const resSet = new Set(resTokens);
  const jdSet = new Set(jdTokens);

  // Exact normalized token equivalence (e.g., "Salesforce Certified Platform Developer" === "Salesforce Platform Developer certification")
  if (resTokens.length === jdTokens.length && jdTokens.every((t) => resSet.has(t))) {
    return true;
  }

  // Bidirectional high-overlap check where all core vendor + role tokens of the shorter form exist
  // and no conflicting specialty tokens appear (e.g., "Salesforce Platform Developer I" vs "Salesforce Platform Developer")
  const overlapCount = jdTokens.filter((t) => resSet.has(t)).length;
  const shorterLen = Math.min(jdTokens.length, resTokens.length);
  const longerLen = Math.max(jdTokens.length, resTokens.length);

  if (shorterLen >= 2 && overlapCount === shorterLen && longerLen - shorterLen <= 1) {
    // Ensure the extra token is only a level/tier suffix like "i", "ii", "1", "2", "associate"
    const extraInRes = resTokens.filter((t) => !jdSet.has(t));
    const extraInJd = jdTokens.filter((t) => !resSet.has(t));
    const benignSuffix = /^(i|ii|iii|1|2|3|associate|professional|specialist|fundamentals)$/i;
    const allBenign = [...extraInRes, ...extraInJd].every((t) => benignSuffix.test(t));
    if (allBenign) return true;
  }

  return false;
}

/**
 * Evaluates professional certification requirements strictly against resume certifications
 * and recognized professional license credentials—never confusing academic degrees (e.g. B.Tech IT)
 * with professional designations (e.g. Chartered Accountant / ICAI / CPA / AWS Certified).
 */
export function evaluateCertificationMatch(
  resume: ParsedResume,
  requiredCertifications: string[]
): CertificationEvaluationResult {
  const filteredReqs = Array.from(
    new Set(
      requiredCertifications
        .map((c) => c.trim())
        .filter((c) => c.length >= 2 && !ACADEMIC_DEGREE_ONLY_REGEX.test(c))
    )
  );

  if (filteredReqs.length === 0) {
    return {
      matchedCertifications: [],
      missingCertifications: [],
      certificationScore: resume.certifications.length > 0 ? 100 : 75,
      detail:
        resume.certifications.length > 0
          ? `Candidate holds ${resume.certifications.length} certification(s) (${resume.certifications.slice(0, 2).join(', ')}); none mandatorily restricted in JD.`
          : 'No mandatory professional certifications required in the job description.',
    };
  }

  const candidateCertPool = [
    ...resume.certifications,
    ...resume.education
      .filter((e) => e.level === 'Professional Certification')
      .map((e) => `${e.degree} ${e.institution}`.trim()),
  ].filter(Boolean);

  const certHaystack = candidateCertPool.join(' | ');
  const matchedCertifications: string[] = [];
  const missingCertifications: string[] = [];

  for (const req of filteredReqs) {
    const canonReq = normalizeSkillCanonical(req);
    const isMatch =
      containsSkillAlias(certHaystack, req) ||
      containsSkillAlias(certHaystack, canonReq) ||
      candidateCertPool.some((c) => isCertificationEquivalent(c, req));

    if (isMatch) {
      matchedCertifications.push(canonReq);
    } else {
      missingCertifications.push(canonReq);
    }
  }

  const uniqueMatched = Array.from(new Set(matchedCertifications));
  const uniqueMissing = Array.from(new Set(missingCertifications));
  const certificationScore = Math.round(
    (uniqueMatched.length / Math.max(1, uniqueMatched.length + uniqueMissing.length)) * 100
  );

  const detail =
    uniqueMatched.length > 0 && uniqueMissing.length === 0
      ? `All ${uniqueMatched.length} required certification(s) matched (${uniqueMatched.join(', ')}).`
      : `Matched ${uniqueMatched.length}/${uniqueMatched.length + uniqueMissing.length} certification(s); missing: ${uniqueMissing.join(', ')}.`;

  return {
    matchedCertifications: uniqueMatched,
    missingCertifications: uniqueMissing,
    certificationScore,
    detail,
  };
}
