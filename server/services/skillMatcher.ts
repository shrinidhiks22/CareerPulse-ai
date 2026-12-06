import type {
  AppSettings,
  EvaluatedRequirementMatch,
  ParsedResume,
  PartialSkillMatch,
  TransferableSkillItem,
} from '../../src/types/analysis.ts';
import type { ParsedJobDescription } from './jdParser.ts';
import { evaluateSkillEvidence } from './projectEvidenceAnalyzer.ts';
import {
  classifyRequirementCategory,
  containsSkillAlias,
  getCanonicalId,
  isSoftOrTransferableSkill,
  normalizeSkillCanonical,
} from './skillNormalizer.ts';

export interface SkillMatchSummary {
  mandatorySkills: string[];
  preferredSkills: string[];
  matchedMandatorySkills: string[];
  matchedPreferredSkills: string[];
  matchedSkills: string[];
  missingMandatorySkills: string[];
  missingPreferredSkills: string[];
  missingSkills: string[];
  listedNotDemonstratedSkills: string[];
  partiallyMatchedSkills: PartialSkillMatch[];
  transferableSkills: TransferableSkillItem[];
  requirementEvaluations: EvaluatedRequirementMatch[];
  mandatorySkillCoverage: number;
  preferredSkillCoverage: number;
  overallSkillCoverage: number;
  projectRelevanceScore: number;
}

/**
 * Evaluates mandatory, preferred, and transferable skills for a parsed JD against a resume,
 * eliminating duplicate canonical counting and applying the 7-tier evidence classification.
 */
export function matchSkillsForJob(
  resume: ParsedResume,
  jd: ParsedJobDescription,
  settings: AppSettings
): SkillMatchSummary {
  const certLowerSet = new Set(
    jd.certificationRequirements.map((c) => getCanonicalId(c))
  );

  const dedupeSkills = (items: string[]): string[] => {
    const out: string[] = [];
    const seenIds = new Set<string>();
    for (const raw of items) {
      const norm = normalizeSkillCanonical(raw);
      if (!norm || isSoftOrTransferableSkill(norm)) continue;
      const cid = getCanonicalId(norm) || norm.toLowerCase();
      if (!seenIds.has(cid)) {
        seenIds.add(cid);
        out.push(norm);
      }
    }
    return out;
  };

  const preferredSkills = dedupeSkills(jd.preferredSkills);
  const preferredIdSet = new Set(preferredSkills.map((s) => getCanonicalId(s) || s.toLowerCase()));

  const mandatorySkills = dedupeSkills([
    ...jd.mandatorySkills,
    ...jd.domainSpecificSkills,
    ...jd.toolsAndSoftware,
    ...jd.certificationsAndQualifications,
  ]).filter((s) => !preferredIdSet.has(getCanonicalId(s) || s.toLowerCase()));

  const requirementEvaluations: EvaluatedRequirementMatch[] = [];
  const matchedMandatorySkills: string[] = [];
  const missingMandatorySkills: string[] = [];
  const matchedPreferredSkills: string[] = [];
  const missingPreferredSkills: string[] = [];
  const listedNotDemonstratedSkills: string[] = [];
  const partiallyMatchedSkills: PartialSkillMatch[] = [];

  let mandatoryCreditSum = 0;
  let projectEvidenceCreditSum = 0;
  let projectEvalCount = 0;

  const origWording = jd.originalSkillWording ?? {};

  for (const skill of mandatorySkills) {
    const jdInputTerm = origWording[skill.toLowerCase()] || skill;
    const ev = evaluateSkillEvidence(resume, jdInputTerm);
    const isCertOnly = certLowerSet.has(getCanonicalId(skill));
    const cat = classifyRequirementCategory(skill);

    requirementEvaluations.push({
      requirement: ev.canonical,
      originalRequirement: ev.originalRequirement,
      canonicalId: ev.canonicalId,
      normalized: ev.canonical,
      resumeEvidenceTerm: ev.resumeEvidenceTerm,
      category: cat,
      mandatory: true,
      classification: ev.classification,
      demonstratedInProjects: ev.demonstratedInProjects,
      matchedVia: ev.matchedVia,
      evidenceSources: ev.evidenceSources,
      explanation: ev.explanation,
    });

    if (
      ev.classification === 'Exact Match' ||
      ev.classification === 'Alias Match' ||
      ev.classification === 'Contextual Equivalent'
    ) {
      matchedMandatorySkills.push(skill);
      mandatoryCreditSum += ev.classification === 'Contextual Equivalent' ? 0.95 : 1;
      if (!isCertOnly) {
        projectEvidenceCreditSum += ev.demonstratedInProjects ? 1 : 0.65;
        projectEvalCount++;
      }
    } else if (ev.classification === 'Listed but Not Demonstrated') {
      matchedMandatorySkills.push(skill);
      listedNotDemonstratedSkills.push(skill);
      mandatoryCreditSum += 0.65;
      if (!isCertOnly) {
        projectEvidenceCreditSum += 0.3;
        projectEvalCount++;
      }
    } else if (ev.classification === 'Partially Supported') {
      partiallyMatchedSkills.push({
        requiredSkill: skill,
        classification: ev.classification,
        resumeEvidenceTerm: ev.resumeEvidenceTerm,
        relatedEvidence: ev.evidenceSources,
        explanation: ev.explanation,
      });
      mandatoryCreditSum += 0.45;
      if (!isCertOnly) {
        projectEvidenceCreditSum += ev.demonstratedInProjects ? 0.55 : 0.35;
        projectEvalCount++;
      }
    } else if (ev.classification === 'Related but Not Equivalent') {
      partiallyMatchedSkills.push({
        requiredSkill: skill,
        classification: ev.classification,
        resumeEvidenceTerm: ev.resumeEvidenceTerm,
        relatedEvidence: ev.evidenceSources,
        explanation: ev.explanation,
      });
      missingMandatorySkills.push(skill);
      mandatoryCreditSum += 0.15;
      if (!isCertOnly) {
        projectEvidenceCreditSum += 0.1;
        projectEvalCount++;
      }
    } else {
      missingMandatorySkills.push(skill);
      if (!isCertOnly) {
        projectEvalCount++;
      }
    }
  }

  let preferredCreditSum = 0;
  for (const skill of preferredSkills) {
    const jdInputTerm = origWording[skill.toLowerCase()] || skill;
    const ev = evaluateSkillEvidence(resume, jdInputTerm);
    const cat = classifyRequirementCategory(skill);

    requirementEvaluations.push({
      requirement: ev.canonical,
      originalRequirement: ev.originalRequirement,
      canonicalId: ev.canonicalId,
      normalized: ev.canonical,
      resumeEvidenceTerm: ev.resumeEvidenceTerm,
      category: cat,
      mandatory: false,
      classification: ev.classification,
      demonstratedInProjects: ev.demonstratedInProjects,
      matchedVia: ev.matchedVia,
      evidenceSources: ev.evidenceSources,
      explanation: ev.explanation,
    });

    if (
      ev.classification === 'Exact Match' ||
      ev.classification === 'Alias Match' ||
      ev.classification === 'Contextual Equivalent'
    ) {
      matchedPreferredSkills.push(skill);
      preferredCreditSum += ev.classification === 'Contextual Equivalent' ? 0.95 : 1;
    } else if (ev.classification === 'Listed but Not Demonstrated') {
      matchedPreferredSkills.push(skill);
      if (!listedNotDemonstratedSkills.includes(skill)) {
        listedNotDemonstratedSkills.push(skill);
      }
      preferredCreditSum += 0.65;
    } else if (ev.classification === 'Partially Supported') {
      if (!partiallyMatchedSkills.some((p) => p.requiredSkill === skill)) {
        partiallyMatchedSkills.push({
          requiredSkill: skill,
          classification: ev.classification,
          resumeEvidenceTerm: ev.resumeEvidenceTerm,
          relatedEvidence: ev.evidenceSources,
          explanation: ev.explanation,
        });
      }
      preferredCreditSum += 0.45;
    } else if (ev.classification === 'Related but Not Equivalent') {
      if (!partiallyMatchedSkills.some((p) => p.requiredSkill === skill)) {
        partiallyMatchedSkills.push({
          requiredSkill: skill,
          classification: ev.classification,
          resumeEvidenceTerm: ev.resumeEvidenceTerm,
          relatedEvidence: ev.evidenceSources,
          explanation: ev.explanation,
        });
      }
      missingPreferredSkills.push(skill);
      preferredCreditSum += 0.15;
    } else {
      missingPreferredSkills.push(skill);
    }
  }

  const matchedSkills = Array.from(
    new Set([...matchedMandatorySkills, ...matchedPreferredSkills])
  );
  const missingSkills = Array.from(
    new Set([...missingMandatorySkills, ...missingPreferredSkills])
  );

  // Transferable soft abilities (never counted as domain/technical expertise)
  const transferableSkills: TransferableSkillItem[] = [];
  if (settings.includeSoftSkillsInMatch) {
    const jdSoft =
      jd.transferableSoftSkills.length > 0
        ? jd.transferableSoftSkills
        : resume.softSkills;
    const seenSoftIds = new Set<string>();
    for (const soft of jdSoft) {
      const normSoft = normalizeSkillCanonical(soft);
      const softKey = getCanonicalId(normSoft) || normSoft.toLowerCase();
      if (!normSoft || seenSoftIds.has(softKey)) continue;
      const inResume =
        resume.softSkills.some(
          (s) => (getCanonicalId(s) || s.toLowerCase()) === softKey
        ) || containsSkillAlias(resume.rawText, soft);
      if (inResume) {
        seenSoftIds.add(softKey);
        transferableSkills.push({
          skill: normSoft,
          evidence: 'Referenced in resume profile or project/internship teamwork',
          note: `Transferable strength — not counted as direct ${jd.jdDomain} expertise.`,
        });
      }
    }
  }

  const mandatorySkillCoverage =
    mandatorySkills.length > 0
      ? Math.round((mandatoryCreditSum / mandatorySkills.length) * 100)
      : 100;

  const preferredSkillCoverage =
    preferredSkills.length > 0
      ? Math.round((preferredCreditSum / preferredSkills.length) * 100)
      : mandatorySkillCoverage;

  const totalUnique = mandatorySkills.length + preferredSkills.length;
  const overallSkillCoverage =
    totalUnique > 0
      ? Math.round(((mandatoryCreditSum + preferredCreditSum) / totalUnique) * 100)
      : 0;

  const projectRelevanceScore =
    projectEvalCount > 0
      ? Math.round((projectEvidenceCreditSum / projectEvalCount) * 100)
      : resume.projects.length > 0
        ? 60
        : 20;

  return {
    mandatorySkills,
    preferredSkills,
    matchedMandatorySkills,
    matchedPreferredSkills,
    matchedSkills,
    missingMandatorySkills,
    missingPreferredSkills,
    missingSkills,
    listedNotDemonstratedSkills,
    partiallyMatchedSkills,
    transferableSkills,
    requirementEvaluations,
    mandatorySkillCoverage: Math.max(0, Math.min(100, mandatorySkillCoverage)),
    preferredSkillCoverage: Math.max(0, Math.min(100, preferredSkillCoverage)),
    overallSkillCoverage: Math.max(0, Math.min(100, overallSkillCoverage)),
    projectRelevanceScore: Math.max(0, Math.min(100, projectRelevanceScore)),
  };
}
