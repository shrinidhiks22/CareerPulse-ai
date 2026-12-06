import type {
  AppSettings,
  AuthenticityReport,
  CredibilityCheck,
  ParsedResume,
  SkillEvidenceItem,
  SkillVerificationStatus,
} from '../../src/types/analysis.ts';
import {
  containsSkillAlias,
  getSkillDefinition,
} from './skillExtractor.ts';

const GENERIC_BUZZWORDS = [
  'passionate',
  'hardworking',
  'synergy',
  'cutting-edge',
  'world-class',
  'game-changer',
  'self-starter',
  'visionary',
  'guru',
  'ninja',
  'rockstar',
  'results-driven',
  'dynamic',
  'proactive',
];

export function analyzeResumeAuthenticity(
  resume: ParsedResume,
  settings: AppSettings
): AuthenticityReport {
  // Build granular evidence sources from projects, internships, work experience, and certifications
  const evidenceBlocks: Array<{ label: string; text: string }> = [
    ...resume.projects.map((p) => ({
      label: `Project: ${p.name}`,
      text: `${p.name} ${p.description} ${p.bullets.join(' ')}`,
    })),
    ...resume.internships.map((i) => ({
      label: `Internship: ${i.title}${i.organization ? ` (${i.organization})` : ''}`,
      text: `${i.title} ${i.organization} ${i.bullets.join(' ')}`,
    })),
    ...resume.workExperience.map((w) => ({
      label: `Experience: ${w.title}${w.organization ? ` (${w.organization})` : ''}`,
      text: `${w.title} ${w.organization} ${w.bullets.join(' ')}`,
    })),
    ...resume.certifications.map((c, idx) => ({
      label: `Certification #${idx + 1}`,
      text: c,
    })),
  ];

  const skillVerifications: SkillEvidenceItem[] = [];

  for (const skill of resume.technicalSkills) {
    const def = getSkillDefinition(skill);
    const aliases = def ? def.aliases : [skill.toLowerCase()];
    const related = def ? def.related : [];

    const directSources: string[] = [];
    const relatedSources: string[] = [];

    for (const block of evidenceBlocks) {
      const directMatch = aliases.some((alias) => containsSkillAlias(block.text, alias));
      if (directMatch) {
        directSources.push(block.label);
      } else {
        const hasRelated = related.some((rel) => {
          const relDef = getSkillDefinition(rel);
          const relAliases = relDef ? relDef.aliases : [rel.toLowerCase()];
          return relAliases.some((a) => containsSkillAlias(block.text, a));
        });
        if (hasRelated) {
          relatedSources.push(block.label);
        }
      }
    }

    let status: SkillVerificationStatus;
    let explanation: string;

    const strictRigorous = settings.evidenceSensitivity === 'rigorous';

    if (directSources.length >= (strictRigorous ? 1 : 1)) {
      const hasProjectOrWorkSource = directSources.some(
        (s) => s.startsWith('Project:') || s.startsWith('Experience:') || s.startsWith('Internship:')
      );
      if (hasProjectOrWorkSource) {
        status = 'Strongly Supported';
        explanation = `Directly demonstrated in ${directSources.slice(0, 2).join(', ')}.`;
      } else {
        status = 'Partially Supported';
        explanation = `Mentioned in ${directSources[0]}, but lacks hands-on project or work implementation details.`;
      }
    } else if (relatedSources.length > 0 && !strictRigorous) {
      status = 'Partially Supported';
      explanation = `Related ecosystem technologies appear in ${relatedSources[0]}, though ${skill} itself is not explicitly described.`;
    } else if (relatedSources.length > 0 && strictRigorous) {
      status = 'Partially Supported';
      explanation = `Only indirect ecosystem overlap found in ${relatedSources[0]}; add explicit ${skill} implementation details.`;
    } else {
      status = 'Not Demonstrated';
      explanation = `Listed in the resume, but no supporting project, internship, or work evidence was found.`;
    }

    skillVerifications.push({
      skill,
      category: def?.category ?? 'Technical Skill',
      status,
      evidenceSources: directSources.length > 0 ? directSources : relatedSources,
      explanation,
    });
  }

  const totalSkills = skillVerifications.length;
  const strongCount = skillVerifications.filter((s) => s.status === 'Strongly Supported').length;
  const partialCount = skillVerifications.filter((s) => s.status === 'Partially Supported').length;
  const unsupportedSkills = skillVerifications
    .filter((s) => s.status === 'Not Demonstrated')
    .map((s) => s.skill);

  const supportedSkillsPercentage =
    totalSkills > 0 ? Math.round(((strongCount + partialCount * 0.5) / totalSkills) * 100) : 0;

  // Content Credibility Checks
  const credibilityChecks: CredibilityCheck[] = [];

  // 1. Project Technical Detail
  const detailedProjects = resume.projects.filter(
    (p) => p.bullets.length >= 2 || p.description.split(/\s+/).length >= 14
  ).length;
  if (resume.projects.length === 0) {
    credibilityChecks.push({
      label: 'Project Implementation Depth',
      status: 'Review',
      detail: 'No structured projects found to verify applied technical skills.',
    });
  } else if (detailedProjects === resume.projects.length) {
    credibilityChecks.push({
      label: 'Project Implementation Depth',
      status: 'Pass',
      detail: `All ${resume.projects.length} project(s) contain specific technical descriptions.`,
    });
  } else {
    credibilityChecks.push({
      label: 'Project Implementation Depth',
      status: 'Caution',
      detail: `${resume.projects.length - detailedProjects} of ${resume.projects.length} project(s) have brief or high-level descriptions lacking architectural specifics.`,
    });
  }

  // 2. Specificity & Measurable Achievements
  const allBullets = [
    ...resume.workExperience.flatMap((w) => w.bullets),
    ...resume.internships.flatMap((i) => i.bullets),
    ...resume.projects.flatMap((p) => p.bullets),
  ];
  const quantifiedCount = allBullets.filter((b) => /\d+%|\$\d+|\d+x|\b\d{2,}\b/.test(b)).length;
  const quantRatio = allBullets.length > 0 ? quantifiedCount / allBullets.length : 0;

  if (quantRatio >= 0.3 && quantifiedCount >= 2) {
    credibilityChecks.push({
      label: 'Specificity & Quantified Outcomes',
      status: 'Pass',
      detail: `${quantifiedCount} bullet points include concrete numbers, percentages, or scale indicators.`,
    });
  } else if (quantifiedCount >= 1) {
    credibilityChecks.push({
      label: 'Specificity & Quantified Outcomes',
      status: 'Caution',
      detail: `Only ${quantifiedCount} bullet(s) provide measurable outcomes; adding benchmarks improves verifiability.`,
    });
  } else {
    credibilityChecks.push({
      label: 'Specificity & Quantified Outcomes',
      status: 'Review',
      detail: 'No measurable outcomes detected across project or experience bullets.',
    });
  }

  // 3. Generic / Repetitive Phrasing Check
  const lowerText = resume.rawText.toLowerCase();
  const buzzwordHits = GENERIC_BUZZWORDS.filter((b) =>
    new RegExp(`\\b${b}\\b`, 'i').test(lowerText)
  );
  const repetitionCount = resume.diagnostics.repeatedContent.length;

  if (buzzwordHits.length <= 2 && repetitionCount <= 1) {
    credibilityChecks.push({
      label: 'Originality & Non-Generic Phrasing',
      status: 'Pass',
      detail: 'Descriptions focus on concrete engineering tasks rather than generic buzzwords or repetitive templates.',
    });
  } else {
    credibilityChecks.push({
      label: 'Originality & Non-Generic Phrasing',
      status: 'Caution',
      detail: `Detected ${buzzwordHits.length} generic buzzword(s) and ${repetitionCount} repeated phrase pattern(s).`,
    });
  }

  // 4. Skill-to-Evidence Ratio
  if (supportedSkillsPercentage >= 70) {
    credibilityChecks.push({
      label: 'Skill-to-Project Evidence Alignment',
      status: 'Pass',
      detail: `${supportedSkillsPercentage}% weighted skill-to-evidence alignment across projects and experience.`,
    });
  } else if (supportedSkillsPercentage >= 45) {
    credibilityChecks.push({
      label: 'Skill-to-Project Evidence Alignment',
      status: 'Caution',
      detail: `${supportedSkillsPercentage}% weighted alignment; ${unsupportedSkills.length} listed skill(s) have no documented project context.`,
    });
  } else {
    credibilityChecks.push({
      label: 'Skill-to-Project Evidence Alignment',
      status: 'Review',
      detail: `Only ${supportedSkillsPercentage}% of claimed technical skills are supported by described projects or roles.`,
    });
  }

  // Potentially exaggerated or unsubstantiated claims (constructive & factual)
  const potentiallyExaggeratedClaims: Array<{ claim: string; reason: string }> = [];
  for (const bullet of allBullets) {
    if (
      /\b(100%|million|billion|enterprise-wide|world-class|revolutionary|guaranteed)\b/i.test(bullet) &&
      !/\b(dataset|records|rows|users|requests)\b/i.test(bullet)
    ) {
      potentiallyExaggeratedClaims.push({
        claim: bullet,
        reason: 'Contains sweeping absolute or scale phrasing without clarifying dataset, scope, or verification context.',
      });
    }
    if (
      /\b(architected|led a team of|built from scratch)\b/i.test(bullet) &&
      resume.workExperience.length === 0 &&
      resume.internships.length === 0 &&
      resume.projects.length <= 1
    ) {
      potentiallyExaggeratedClaims.push({
        claim: bullet,
        reason: 'Leadership/architecture claim appears with minimal supporting project or role context.',
      });
    }
  }

  if (totalSkills >= 18 && strongCount <= 3) {
    potentiallyExaggeratedClaims.push({
      claim: `Lists ${totalSkills} technical skills with only ${strongCount} strongly evidenced in projects/experience`,
      reason: 'Large skill inventory relative to documented project implementations; clarify proficiency levels.',
    });
  }

  // Manual verification items
  const manualVerificationItems: string[] = [];
  if (unsupportedSkills.length > 0) {
    manualVerificationItems.push(
      `Verify practical proficiency in unreferenced skills: ${unsupportedSkills.slice(0, 6).join(', ')}.`
    );
  }
  if (!resume.personalInfo.github && !resume.personalInfo.portfolio) {
    manualVerificationItems.push(
      'No public GitHub or portfolio link detected; request code samples or repository walkthroughs.'
    );
  }
  if (resume.diagnostics.missingMeasurableAchievements.length > 0) {
    manualVerificationItems.push(
      `Ask for specific engineering metrics or outcomes for: ${resume.diagnostics.missingMeasurableAchievements
        .slice(0, 3)
        .join(', ')}.`
    );
  }
  if (manualVerificationItems.length === 0) {
    manualVerificationItems.push(
      'Conduct standard technical walkthrough on top listed projects to confirm architectural decision-making.'
    );
  }

  // Compute overall Evidence Consistency Score (0 - 100)
  const passCount = credibilityChecks.filter((c) => c.status === 'Pass').length;
  const cautionCount = credibilityChecks.filter((c) => c.status === 'Caution').length;
  const checkScore = ((passCount * 1 + cautionCount * 0.55) / credibilityChecks.length) * 35;
  const skillScore = (supportedSkillsPercentage / 100) * 55;
  const penalty = Math.min(15, potentiallyExaggeratedClaims.length * 4);

  const evidenceConsistencyScore = Math.max(
    15,
    Math.min(100, Math.round(skillScore + checkScore + 10 - penalty))
  );

  const indicativeAssessment: AuthenticityReport['indicativeAssessment'] =
    evidenceConsistencyScore >= 75
      ? 'Strong evidence consistency'
      : evidenceConsistencyScore >= 52
        ? 'Moderate evidence consistency'
        : 'Needs verification';

  return {
    evidenceConsistencyScore,
    supportedSkillsPercentage,
    indicativeAssessment,
    methodologyNote:
      'Indicative evidence-consistency assessment comparing listed skills against documented project and role implementations. Stylistic fluency alone is never treated as proof of AI or human authorship, and unsupported skills are distinguished from fabricated claims.',
    skillVerifications,
    unsupportedSkills,
    potentiallyExaggeratedClaims: potentiallyExaggeratedClaims.slice(0, 5),
    manualVerificationItems,
    credibilityChecks,
  };
}
