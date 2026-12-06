import type { ExperienceEntry, ParsedResume } from '../../src/types/analysis.ts';
import type { ParsedJobDescription } from './jdParser.ts';
import { computeSemanticSimilarity } from './semanticMatcher.ts';
import { extractSkillsFromText } from './skillNormalizer.ts';

export interface RoleRelevanceItem {
  title: string;
  organization: string;
  type: 'work' | 'internship';
  normalizedRoleFamily: string;
  relevanceScore: number;
  matchedTechnologies: string[];
  reason: string;
}

export interface ExperienceEvaluationResult {
  experienceCompatibility: number;
  experienceAlignment: string;
  roleEvaluations: RoleRelevanceItem[];
}

const ROLE_FAMILY_RULES: Array<{ family: string; pattern: RegExp }> = [
  {
    family: 'Frontend Web Development',
    pattern: /\b(front[\s-]?end|ui\s*developer|react\s*developer|web\s*design|web\s*development)\b/i,
  },
  {
    family: 'Backend & API Engineering',
    pattern: /\b(back[\s-]?end|api\s*engineer|server[\s-]?side|python\s*backend)\b/i,
  },
  {
    family: 'Full-Stack Engineering',
    pattern: /\b(full[\s-]?stack|software\s*(?:engineer|developer)|swe)\b/i,
  },
  {
    family: 'AI / Machine Learning / Data Science',
    pattern: /\b(ai\s*(?:&|and|\/)?\s*(?:ml|ds)|machine\s+learning|artificial\s+intelligence|data\s+scien(?:ce|tist)|nlp\s+engineer|ml\s+engineer)\b/i,
  },
  {
    family: 'Data Analytics & BI',
    pattern: /\b(data\s+analy(?:st|tics)|business\s+intelligence|bi\s+analyst)\b/i,
  },
  {
    family: 'Accounting, Taxation & Auditing',
    pattern: /\b(chartered\s+accountant|accountant|audit(?:or|ing)?|tax(?:ation)?|article\s+assistant|finance\s+analyst)\b/i,
  },
];

export function normalizeRoleTitleFamily(roleTitle: string): string {
  const normalized = roleTitle
    .toLowerCase()
    .replace(/\bfront\s+end\b/g, 'frontend')
    .replace(/\bback\s+end\b/g, 'backend')
    .replace(/\bfull\s+stack\b/g, 'full-stack')
    .replace(/\bdev\b/g, 'developer')
    .replace(/\beng\b/g, 'engineer');

  for (const rule of ROLE_FAMILY_RULES) {
    if (rule.pattern.test(normalized) || rule.pattern.test(roleTitle)) {
      return rule.family;
    }
  }
  return 'General Professional';
}

export function evaluateExperienceRelevance(
  resume: ParsedResume,
  jd: ParsedJobDescription,
  rawJobDescription: string,
  mandatorySkillCoverage: number,
  domainRelevance: number
): ExperienceEvaluationResult {
  const allRoles: ExperienceEntry[] = [...resume.workExperience, ...resume.internships];
  const workCount = resume.workExperience.length;
  const internCount = resume.internships.length;
  const approxYears = workCount * 1.5 + internCount * 0.4;
  const reqYears = jd.requiredExperienceYears;

  const jdRoleFamily = normalizeRoleTitleFamily(`${jd.resolvedJobTitle} ${rawJobDescription.slice(0, 400)}`);
  const jdSkillsLower = new Set(
    [...jd.mandatorySkills, ...jd.preferredSkills, ...jd.toolsAndSoftware].map((s) =>
      s.toLowerCase()
    )
  );

  const roleEvaluations: RoleRelevanceItem[] = allRoles.map((entry) => {
    const roleFamily = normalizeRoleTitleFamily(entry.title);
    const entryText = `${entry.title} ${entry.organization} ${entry.bullets.join(' ')}`;
    const entrySkills = extractSkillsFromText(entryText).technicalSkills;
    const matchedTechs = entrySkills.filter((s) => jdSkillsLower.has(s.toLowerCase()));

    const textOverlap = computeSemanticSimilarity(
      entryText,
      `${jd.resolvedJobTitle}\n${rawJobDescription}`
    );

    const familyExact = roleFamily === jdRoleFamily && roleFamily !== 'General Professional';
    const familyAdjacent =
      (jdRoleFamily === 'Frontend Web Development' && roleFamily === 'Full-Stack Engineering') ||
      (jdRoleFamily === 'Full-Stack Engineering' &&
        (roleFamily === 'Frontend Web Development' || roleFamily === 'Backend & API Engineering')) ||
      (jdRoleFamily === 'AI / Machine Learning / Data Science' &&
        (roleFamily === 'Data Analytics & BI' || roleFamily === 'Backend & API Engineering'));

    const techRatio =
      jdSkillsLower.size > 0
        ? Math.min(100, Math.round((matchedTechs.length / Math.min(4, jdSkillsLower.size)) * 100))
        : textOverlap;

    const relevanceScore = Math.min(
      100,
      Math.round(
        (familyExact ? 45 : familyAdjacent ? 25 : 5) +
          techRatio * 0.35 +
          textOverlap * 0.2
      )
    );

    const reason = familyExact
      ? `Role title "${entry.title}" aligns with ${jdRoleFamily}; ${matchedTechs.length > 0 ? `evidenced technologies: ${matchedTechs.join(', ')}` : 'responsibility overlap verified'}.`
      : matchedTechs.length > 0
        ? `Partial technology overlap (${matchedTechs.join(', ')}) from "${entry.title}".`
        : `"${entry.title}" (${roleFamily}) has minimal direct overlap with "${jd.resolvedJobTitle}".`;

    return {
      title: entry.title,
      organization: entry.organization,
      type: entry.type,
      normalizedRoleFamily: roleFamily,
      relevanceScore,
      matchedTechnologies: matchedTechs,
      reason,
    };
  });

  let yearsScore = 70;
  let yearsNote = `Candidate has ${workCount} work role(s) and ${internCount} internship(s).`;

  if (reqYears !== null && reqYears > 0) {
    if (approxYears >= reqYears) {
      yearsScore = 92;
      yearsNote = `Candidate has ${workCount} work role(s) and ${internCount} internship(s) (~${approxYears.toFixed(1)} yrs equiv.) vs. ${reqYears}+ yrs requested.`;
    } else if (approxYears >= reqYears * 0.5) {
      yearsScore = 62;
      yearsNote = `Candidate has ${workCount} work role(s) and ${internCount} internship(s) (~${approxYears.toFixed(1)} yrs equiv.), below the ${reqYears}+ years requested.`;
    } else {
      yearsScore = 30;
      yearsNote = `Role asks for ${reqYears}+ years; candidate has ${workCount} work role(s) and ${internCount} internship(s).`;
    }
  } else if (workCount === 0 && internCount === 0) {
    yearsScore = 35;
    yearsNote = 'No formal work or internship entries detected in resume.';
  }

  const maxRoleRelevance =
    roleEvaluations.length > 0
      ? Math.max(...roleEvaluations.map((r) => r.relevanceScore))
      : 0;

  const experienceCompatibility =
    domainRelevance < 20 && maxRoleRelevance < 25
      ? Math.min(25, Math.round(yearsScore * 0.2 + domainRelevance * 0.5 + maxRoleRelevance * 0.3))
      : Math.round(yearsScore * 0.45 + maxRoleRelevance * 0.3 + Math.max(domainRelevance, mandatorySkillCoverage) * 0.25);

  const topRelevant = roleEvaluations
    .filter((r) => r.relevanceScore >= 40)
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 2);

  const experienceAlignment =
    domainRelevance < 25 && topRelevant.length === 0
      ? `${yearsNote} However, prior roles (${resume.primaryDomain}) do not cover ${jd.jdDomain} responsibilities.`
      : topRelevant.length > 0
        ? `${yearsNote} Most relevant: ${topRelevant.map((r) => `${r.title}${r.organization ? ` @ ${r.organization}` : ''} (${r.relevanceScore}% fit)`).join('; ')}.`
        : yearsNote;

  return {
    experienceCompatibility: Math.max(0, Math.min(100, experienceCompatibility)),
    experienceAlignment,
    roleEvaluations,
  };
}
