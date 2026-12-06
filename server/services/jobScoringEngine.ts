import type {
  CompatibilityComponentBreakdown,
  ParsedResume,
} from '../../src/types/analysis.ts';
import type { CertificationEvaluationResult } from './certificationMatcher.ts';
import { evaluateExperienceRelevance } from './experienceMatcher.ts';
import type { ParsedJobDescription } from './jdParser.ts';
import type { SkillMatchSummary } from './skillMatcher.ts';
import { computeSemanticSimilarity } from './semanticMatcher.ts';

export interface ScoringWeights {
  mandatoryTechnicalSkills: number;
  educationCompatibility: number;
  domainCompatibility: number;
  projectRelevance: number;
  relevantExperience: number;
  preferredTechnicalSkills: number;
  certificationRequirements: number;
  semanticSimilarity: number;
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  mandatoryTechnicalSkills: 30,
  educationCompatibility: 15,
  domainCompatibility: 15,
  projectRelevance: 15,
  relevantExperience: 10,
  preferredTechnicalSkills: 5,
  certificationRequirements: 5,
  semanticSimilarity: 5,
};

export interface JobScoreComputationResult {
  jobMatchScore: number;
  semanticSimilarityScore: number;
  domainRelevance: number;
  experienceCompatibility: number;
  experienceAlignment: string;
  mandatoryEligibilityMet: boolean;
  eligibilitySummary: string;
  scoreBreakdown: CompatibilityComponentBreakdown[];
}

export function computeJobCompatibilityScore(params: {
  resume: ParsedResume;
  jd: ParsedJobDescription;
  rawJobDescription: string;
  skillMatch: SkillMatchSummary;
  educationCompatibility: number;
  mandatoryQualificationsMet: boolean;
  educationAlignment: string;
  certificationEval: CertificationEvaluationResult;
  weights?: ScoringWeights;
}): JobScoreComputationResult {
  const {
    resume,
    jd,
    rawJobDescription,
    skillMatch,
    educationCompatibility,
    mandatoryQualificationsMet,
    certificationEval,
  } = params;
  const w = params.weights ?? DEFAULT_SCORING_WEIGHTS;

  const semanticSimilarityScore = computeSemanticSimilarity(
    resume.rawText,
    `${jd.resolvedJobTitle}\n${rawJobDescription}`
  );

  // Domain relevance combines mandatory skill overlap and candidate work/project domain vector
  const candExpText = [
    ...resume.workExperience.flatMap((wItem) => [wItem.title, wItem.organization, ...wItem.bullets]),
    ...resume.internships.flatMap((i) => [i.title, i.organization, ...i.bullets]),
    ...resume.projects.flatMap((p) => [p.name, p.description, ...p.bullets]),
  ].join(' ');

  const domainVector = computeSemanticSimilarity(
    candExpText || resume.rawText,
    `${jd.resolvedJobTitle} ${jd.jdDomain}`
  );

  const domainRelevance = Math.min(
    100,
    Math.round(skillMatch.mandatorySkillCoverage * 0.65 + domainVector * 0.35)
  );

  const workCount = resume.workExperience.length;
  const internCount = resume.internships.length;
  const expEval = evaluateExperienceRelevance(
    resume,
    jd,
    rawJobDescription,
    skillMatch.mandatorySkillCoverage,
    domainRelevance
  );
  const experienceCompatibility = expEval.experienceCompatibility;
  const experienceAlignment = expEval.experienceAlignment;

  const hasMandatoryCertGap =
    jd.certificationRequirements.length > 0 &&
    certificationEval.missingCertifications.length > 0 &&
    certificationEval.missingCertifications.some((c) =>
      /chartered accountant|icai|cpa|acca|cfa/i.test(c)
    );

  const mandatoryEligibilityMet =
    mandatoryQualificationsMet && !hasMandatoryCertGap;

  const eligibilitySummary = mandatoryEligibilityMet
    ? 'Mandatory educational/credential eligibility criteria satisfied.'
    : `Mandatory eligibility NOT met: ${params.educationAlignment}${
        hasMandatoryCertGap
          ? ` Missing required credential(s): ${certificationEval.missingCertifications.join(', ')}.`
          : ''
      }`;

  const scoreBreakdown: CompatibilityComponentBreakdown[] = [
    {
      component: 'Mandatory Technical Skills',
      score: skillMatch.mandatorySkillCoverage,
      weight: w.mandatoryTechnicalSkills,
      detail: `${skillMatch.matchedMandatorySkills.length}/${skillMatch.mandatorySkills.length} mandatory skills matched (${skillMatch.listedNotDemonstratedSkills.length} listed without project proof)`,
    },
    {
      component: 'Education Compatibility',
      score: educationCompatibility,
      weight: w.educationCompatibility,
      detail: params.educationAlignment,
    },
    {
      component: 'Domain Compatibility',
      score: domainRelevance,
      weight: w.domainCompatibility,
      detail: `Resume domain (${resume.primaryDomain}) vs. JD domain (${jd.jdDomain})`,
    },
    {
      component: 'Project Relevance',
      score: skillMatch.projectRelevanceScore,
      weight: w.projectRelevance,
      detail: `Evidence-backed demonstration across ${resume.projects.length} project(s) and ${internCount + workCount} role(s)`,
    },
    {
      component: 'Relevant Experience',
      score: experienceCompatibility,
      weight: w.relevantExperience,
      detail: experienceAlignment,
    },
    {
      component: 'Preferred Technical Skills',
      score: skillMatch.preferredSkillCoverage,
      weight: w.preferredTechnicalSkills,
      detail:
        skillMatch.preferredSkills.length > 0
          ? `${skillMatch.matchedPreferredSkills.length}/${skillMatch.preferredSkills.length} preferred skills matched`
          : 'No separate preferred skills section; mirrors mandatory coverage',
    },
    {
      component: 'Certification Requirements',
      score: certificationEval.certificationScore,
      weight: w.certificationRequirements,
      detail: certificationEval.detail,
    },
    {
      component: 'Semantic Similarity',
      score: semanticSimilarityScore,
      weight: w.semanticSimilarity,
      detail: 'TF-IDF & domain concept vector overlap (cannot override unmet mandatory criteria)',
    },
  ];

  let jobMatchScore = Math.round(
    scoreBreakdown.reduce((acc, item) => acc + (item.score * item.weight) / 100, 0)
  );

  // Guardrails: semantic similarity or unrelated skills cannot override domain mismatch or unmet mandatory eligibility
  if (skillMatch.mandatorySkillCoverage < 15 && domainRelevance < 20) {
    jobMatchScore = Math.min(jobMatchScore, 18);
  } else if (!mandatoryEligibilityMet) {
    jobMatchScore = Math.min(jobMatchScore, 35);
  }

  jobMatchScore = Math.max(0, Math.min(100, jobMatchScore));

  return {
    jobMatchScore,
    semanticSimilarityScore,
    domainRelevance,
    experienceCompatibility,
    experienceAlignment,
    mandatoryEligibilityMet,
    eligibilitySummary,
    scoreBreakdown,
  };
}
