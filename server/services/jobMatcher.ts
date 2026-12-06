import type {
  AppSettings,
  JobCategoryComparisonItem,
  JobMatchReport,
  ParsedResume,
} from '../../src/types/analysis.ts';
import { evaluateCertificationMatch } from './certificationMatcher.ts';
import { evaluateQualificationGroups } from './educationMatcher.ts';
import type { ParsedJobDescription } from './jdParser.ts';
import { computeJobCompatibilityScore } from './jobScoringEngine.ts';
import { evaluateSkillEvidence } from './projectEvidenceAnalyzer.ts';
import { matchSkillsForJob } from './skillMatcher.ts';
import {
  isSoftOrTransferableSkill,
  normalizeSkillCanonical,
} from './skillNormalizer.ts';

export function matchResumeToJob(
  resume: ParsedResume,
  jd: ParsedJobDescription,
  rawJobDescription: string,
  settings: AppSettings
): JobMatchReport {
  const cleanTitle = jd.resolvedJobTitle.trim();
  const cleanJd = rawJobDescription.trim();

  // 1. Evaluate logical educational & professional qualification groups (AND / OR / OPTIONAL)
  const qualEval = evaluateQualificationGroups(
    resume,
    jd.alternativeQualifications ?? []
  );

  // 2. Evaluate professional certifications strictly separately from academic degrees
  const certEval = evaluateCertificationMatch(
    resume,
    jd.certificationRequirements ?? jd.certificationsAndQualifications ?? []
  );

  // 3. Evaluate mandatory, preferred, transferable skills & 6-tier project evidence
  const skillMatch = matchSkillsForJob(resume, jd, settings);

  // 4. Compute transparent separated score breakdown + mandatory eligibility guardrails
  const scoring = computeJobCompatibilityScore({
    resume,
    jd,
    rawJobDescription: cleanJd,
    skillMatch,
    educationCompatibility: qualEval.educationCompatibility,
    mandatoryQualificationsMet: qualEval.mandatoryQualificationsMet,
    educationAlignment: qualEval.educationAlignment,
    certificationEval: certEval,
  });

  // 5. Dynamic JD-based chart categories (never hardcoded to generic IT stacks)
  const dedupeCategorySkills = (items: string[]): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const raw of items) {
      const norm = normalizeSkillCanonical(raw);
      if (isSoftOrTransferableSkill(norm)) continue;
      const key = norm.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(norm);
      }
    }
    return out;
  };

  const origWording = jd.originalSkillWording ?? {};
  const categoryComparison: JobCategoryComparisonItem[] = jd.skillCategories
    .map((cat) => {
      const cleanSkills = dedupeCategorySkills(cat.skills);
      if (cleanSkills.length === 0) return null;
      const matchedCount = cleanSkills.filter((s) => {
        const cls = evaluateSkillEvidence(resume, origWording[s.toLowerCase()] ?? s).classification;
        return (
          cls === 'Exact Match' ||
          cls === 'Alias Match' ||
          cls === 'Contextual Equivalent' ||
          cls === 'Listed but Not Demonstrated'
        );
      }).length;
      const resumeScore = Math.round((matchedCount / cleanSkills.length) * 100);
      return {
        category: cat.categoryName,
        resumeScore,
        jobRequirement: 100,
        matchedCount,
        totalRequired: cleanSkills.length,
      };
    })
    .filter((item): item is JobCategoryComparisonItem => item !== null);

  // 6. Grounded, context-isolated resume update advice using ONLY current JD and actual resume
  const recommendedResumeUpdates: string[] = [];

  if (skillMatch.mandatorySkillCoverage < 15 && scoring.domainRelevance < 25) {
    recommendedResumeUpdates.push(
      `Significant domain gap detected: your resume reflects ${resume.primaryDomain}, while "${cleanTitle}" requires ${jd.jdDomain} credentials and core skills (${skillMatch.missingMandatorySkills.slice(0, 4).join(', ')}).`
    );
    if (skillMatch.transferableSkills.length > 0) {
      recommendedResumeUpdates.push(
        `If applying to "${cleanTitle}" as a career transition, frame your verified transferable strengths (${skillMatch.transferableSkills.map((t) => t.skill).slice(0, 3).join(', ')}) alongside formal ${jd.jdDomain} coursework—do not claim unpossessed skills.`
      );
    }
    recommendedResumeUpdates.push(
      `Highlight any genuine quantitative, analytical, or compliance-adjacent work from your existing ${resume.projects.length} project(s) and ${resume.internships.length} internship(s) while pursuing ${jd.certificationsAndQualifications[0] || jd.jdDomain} credentials.`
    );
  } else {
    if (!scoring.mandatoryEligibilityMet) {
      recommendedResumeUpdates.push(
        `Eligibility alert for "${cleanTitle}": ${qualEval.qualificationGapDetail}`
      );
    }
    if (skillMatch.listedNotDemonstratedSkills.length > 0) {
      recommendedResumeUpdates.push(
        `Your resume lists ${skillMatch.listedNotDemonstratedSkills.join(', ')} required for "${cleanTitle}", but lacks supporting project or internship evidence—document real implementation details and metrics if you have built with them.`
      );
    }
    if (resume.projects.length > 0 && skillMatch.matchedSkills.length > 0) {
      recommendedResumeUpdates.push(
        `Prioritize "${resume.projects[0].name}" in your summary and emphasize verified skills (${skillMatch.matchedSkills.slice(0, 4).join(', ')}) aligned with "${cleanTitle}".`
      );
    }
    if (skillMatch.missingMandatorySkills.length > 0) {
      recommendedResumeUpdates.push(
        `Close top missing requirements for "${cleanTitle}" (${skillMatch.missingMandatorySkills.slice(0, 4).join(', ')}) through verifiable projects or training before adding them to your resume.`
      );
    }
  }

  const keywordOptimization: Array<{ keyword: string; context: string }> = [];
  for (const evalItem of skillMatch.requirementEvaluations) {
    if (
      evalItem.classification === 'Alias Match' ||
      evalItem.classification === 'Contextual Equivalent' ||
      evalItem.classification === 'Exact Match'
    ) {
      keywordOptimization.push({
        keyword: evalItem.normalized,
        context:
          (evalItem.classification === 'Alias Match' || evalItem.classification === 'Contextual Equivalent') &&
          evalItem.resumeEvidenceTerm
            ? `Evidenced via "${evalItem.resumeEvidenceTerm}" (${evalItem.evidenceSources[0] ?? 'resume'}); include explicit "${evalItem.originalRequirement ?? evalItem.normalized}" phrasing for ATS clarity on "${cleanTitle}".`
            : `Verified in ${evalItem.evidenceSources[0] ?? 'resume'} and directly relevant to "${cleanTitle}".`,
      });
    }
    if (keywordOptimization.length >= 6) break;
  }

  if (keywordOptimization.length === 0 && skillMatch.transferableSkills.length > 0) {
    for (const tr of skillMatch.transferableSkills.slice(0, 3)) {
      keywordOptimization.push({
        keyword: tr.skill,
        context: `Genuine transferable strength for "${cleanTitle}", though domain-specific ${jd.jdDomain} skills remain required.`,
      });
    }
  }

  return {
    jobTitle: cleanTitle,
    jdDomain: jd.jdDomain,
    jobDescriptionSnippet: cleanJd.slice(0, 260) + (cleanJd.length > 260 ? '...' : ''),
    jobMatchScore: scoring.jobMatchScore,
    semanticSimilarityScore: scoring.semanticSimilarityScore,
    skillCoverageScore: skillMatch.overallSkillCoverage,
    mandatorySkillCoverage: skillMatch.mandatorySkillCoverage,
    preferredSkillCoverage: skillMatch.preferredSkillCoverage,
    qualificationCompatibility: qualEval.educationCompatibility,
    experienceCompatibility: scoring.experienceCompatibility,
    projectRelevanceScore: skillMatch.projectRelevanceScore,
    certificationCompatibility: certEval.certificationScore,
    domainRelevance: scoring.domainRelevance,
    mandatoryEligibilityMet: scoring.mandatoryEligibilityMet,
    eligibilitySummary: scoring.eligibilitySummary,
    mandatorySkills: skillMatch.mandatorySkills,
    preferredSkills: skillMatch.preferredSkills,
    domainSpecificSkills: dedupeCategorySkills(jd.domainSpecificSkills),
    certificationsAndQualifications: dedupeCategorySkills(
      jd.certificationsAndQualifications
    ),
    toolsAndSoftware: dedupeCategorySkills(jd.toolsAndSoftware),
    matchedSkills: skillMatch.matchedSkills,
    matchedMandatorySkills: skillMatch.matchedMandatorySkills,
    matchedPreferredSkills: skillMatch.matchedPreferredSkills,
    missingSkills: skillMatch.missingSkills,
    missingMandatorySkills: skillMatch.missingMandatorySkills,
    missingPreferredSkills: skillMatch.missingPreferredSkills,
    listedNotDemonstratedSkills: skillMatch.listedNotDemonstratedSkills,
    partiallyMatchedSkills: skillMatch.partiallyMatchedSkills,
    transferableSkills: skillMatch.transferableSkills,
    qualificationGroupMatches: qualEval.groupMatches,
    requirementEvaluations: skillMatch.requirementEvaluations,
    structuredJdSummary: {
      mandatoryRequirements: jd.mandatoryRequirements ?? [],
      preferredRequirements: jd.preferredRequirements ?? [],
      alternativeQualifications: qualEval.groupMatches,
      experienceRequirements: jd.experienceRequirements ?? [],
      certificationRequirements: jd.certificationRequirements ?? [],
      responsibilities: jd.responsibilities ?? [],
      technicalSkills: jd.technicalSkills ?? [],
    },
    experienceAlignment: scoring.experienceAlignment,
    educationAlignment: qualEval.educationAlignment,
    qualificationGapDetail: qualEval.qualificationGapDetail,
    scoreBreakdown: scoring.scoreBreakdown,
    recommendedResumeUpdates,
    keywordOptimization,
    categoryComparison,
  };
}
