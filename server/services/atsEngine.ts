import type {
  AppSettings,
  AtsCategoryScore,
  AtsEvaluation,
  ParsedResume,
} from '../../src/types/analysis.ts';
import { extractSkillsFromText } from './skillExtractor.ts';

const STRONG_ACTION_VERBS = [
  'architected',
  'engineered',
  'developed',
  'designed',
  'implemented',
  'built',
  'optimized',
  'automated',
  'deployed',
  'reduced',
  'increased',
  'improved',
  'led',
  'spearheaded',
  'delivered',
  'integrated',
  'scalable',
  'launched',
  'trained',
  'evaluated',
];

export function evaluateAtsScore(
  resume: ParsedResume,
  settings: AppSettings,
  jobRequiredSkills?: string[]
): AtsEvaluation {
  const strictnessMultiplier =
    settings.atsStrictness === 'strict' ? 0.92 : settings.atsStrictness === 'lenient' ? 1.06 : 1.0;

  // 1. Technical Skills (0 - 30)
  const techCount = resume.technicalSkills.length;
  const evidencedCount = Math.max(0, techCount - resume.diagnostics.skillsWithoutEvidence.length);
  const evidenceRatio = techCount > 0 ? evidencedCount / techCount : 0;

  // Detect keyword stuffing: claiming > 26 technical skills while < 35% are backed by projects/experience
  const keywordStuffingDetected = techCount > 26 && evidenceRatio < 0.35;

  let techScore = 0;
  const techEarned: string[] = [];
  const techDeductions: string[] = [];
  const techRecs: string[] = [];

  if (techCount >= 10) {
    techScore += 14;
    techEarned.push(`Strong breadth of ${techCount} recognized technical skills`);
  } else if (techCount >= 5) {
    techScore += 10;
    techEarned.push(`Solid core of ${techCount} recognized technical skills`);
    techRecs.push('Add domain-relevant tools, frameworks, or databases that you have genuinely used.');
  } else if (techCount > 0) {
    techScore += 5;
    techDeductions.push(`Only ${techCount} technical skills detected in the document`);
    techRecs.push('Create a dedicated Technical Skills section grouped by Languages, Frameworks, and Tools.');
  } else {
    techDeductions.push('No recognizable technical skills extracted');
    techRecs.push('Include explicit technical skills relevant to your engineering or analytics domain.');
  }

  // Up to 10 points for evidence-backed skills (prevents rewarding keyword stuffing)
  const evidencePoints = Math.round(evidenceRatio * 10);
  techScore += evidencePoints;
  if (evidenceRatio >= 0.7) {
    techEarned.push(`${Math.round(evidenceRatio * 100)}% of technical skills are backed by project or work evidence`);
  } else if (techCount > 0) {
    techDeductions.push(
      `${resume.diagnostics.skillsWithoutEvidence.length} listed skills lack supporting project or experience mentions`
    );
    techRecs.push('Reference every core listed skill inside at least one project or role bullet point.');
  }

  // Up to 6 points for job alignment or multi-category depth
  if (jobRequiredSkills && jobRequiredSkills.length > 0) {
    const resumeSet = new Set(resume.technicalSkills.map((s) => s.toLowerCase()));
    const matched = jobRequiredSkills.filter((s) => resumeSet.has(s.toLowerCase())).length;
    const alignPoints = Math.round((matched / jobRequiredSkills.length) * 6);
    techScore += alignPoints;
    techEarned.push(`Matches ${matched}/${jobRequiredSkills.length} target job technical requirements`);
  } else {
    const catCount = new Set(
      Object.values(extractSkillsFromText(resume.rawText).skillCategories)
    ).size;
    const depthPts = Math.min(6, catCount * 1.5);
    techScore += Math.round(depthPts);
    if (catCount >= 3) {
      techEarned.push(`Spans ${catCount} technical domains (languages, frameworks, data/cloud)`);
    }
  }

  if (keywordStuffingDetected) {
    techScore = Math.max(8, techScore - 6);
    techDeductions.push(
      'Keyword-stuffing guardrail applied: high skill count with low supporting implementation evidence'
    );
  }
  techScore = Math.min(30, Math.round(techScore * strictnessMultiplier));

  // 2. Experience (Work + Internships) (0 - 20)
  const allExp = [...resume.workExperience, ...resume.internships];
  let expScore = 0;
  const expEarned: string[] = [];
  const expDeductions: string[] = [];
  const expRecs: string[] = [];

  if (allExp.length >= 2) {
    expScore += 10;
    expEarned.push(`${allExp.length} work/internship roles documented`);
  } else if (allExp.length === 1) {
    expScore += 7;
    expEarned.push('1 work/internship experience documented');
    expRecs.push('Add additional internship, freelance, or open-source contributions if applicable.');
  } else {
    expScore += 2;
    expDeductions.push('No formal work or internship experience section detected');
    expRecs.push('Include internships, research assistantships, or open-source engineering roles.');
  }

  const expBullets = allExp.flatMap((e) => e.bullets);
  const strongVerbHits = expBullets.filter((b) =>
    STRONG_ACTION_VERBS.some((v) => new RegExp(`\\b${v}\\b`, 'i').test(b))
  ).length;
  const metricHits = expBullets.filter((b) => /\d+%|\$\d+|\d+x|\b\d{2,}\b/.test(b)).length;

  if (expBullets.length > 0) {
    const verbPts = Math.min(5, Math.round((strongVerbHits / expBullets.length) * 6));
    const metricPts = Math.min(5, Math.round((metricHits / expBullets.length) * 7));
    expScore += verbPts + metricPts;
    if (verbPts >= 3) expEarned.push('Strong engineering action verbs used in experience bullets');
    else expDeductions.push('Experience bullets rely on passive or generic verbs');

    if (metricPts >= 3) expEarned.push('Quantified impact metrics present in experience descriptions');
    else {
      expDeductions.push('Experience bullets lack measurable metrics (%, latency, users, revenue)');
      expRecs.push('Quantify outcomes using concrete metrics (e.g., "Reduced API latency by 35%").');
    }
  }
  expScore = Math.min(20, Math.round(expScore * strictnessMultiplier));

  // 3. Projects (0 - 20)
  let projScore = 0;
  const projEarned: string[] = [];
  const projDeductions: string[] = [];
  const projRecs: string[] = [];

  if (resume.projects.length >= 3) {
    projScore += 9;
    projEarned.push(`${resume.projects.length} structured projects identified`);
  } else if (resume.projects.length >= 1) {
    projScore += 6;
    projEarned.push(`${resume.projects.length} project(s) documented`);
    projRecs.push('Highlight 2–3 end-to-end projects that demonstrate your target stack.');
  } else {
    projDeductions.push('No dedicated Projects section parsed');
    projRecs.push('Add a Projects section detailing architecture, stack, and measurable outcomes.');
  }

  const projectsWithTech = resume.projects.filter((p) => p.technologies.length >= 2).length;
  const projectsWithMetrics = resume.projects.filter((p) => p.hasMetrics).length;
  const projectsWithDetail = resume.projects.filter((p) => p.bullets.length >= 2).length;

  if (resume.projects.length > 0) {
    const techPts = Math.min(5, Math.round((projectsWithTech / resume.projects.length) * 5));
    const detailPts = Math.min(3, Math.round((projectsWithDetail / resume.projects.length) * 3));
    const metricPts = Math.min(3, Math.round((projectsWithMetrics / resume.projects.length) * 3));
    projScore += techPts + detailPts + metricPts;

    if (techPts >= 4) projEarned.push('Projects clearly specify implemented technologies');
    else projDeductions.push('Some project entries omit concrete frameworks or tools used');

    if (metricPts >= 2) projEarned.push('Projects include measurable outcomes or dataset/scale figures');
    else {
      projDeductions.push('Project descriptions lack measurable results or performance benchmarks');
      projRecs.push('Add accuracy, latency, user count, or throughput metrics to each project.');
    }
  }
  projScore = Math.min(20, Math.round(projScore * strictnessMultiplier));

  // 4. Formatting & Readability (0 - 15)
  let fmtScore = 0;
  const fmtEarned: string[] = [];
  const fmtDeductions: string[] = [];
  const fmtRecs: string[] = [];

  if (resume.wordCount >= 280 && resume.wordCount <= 950) {
    fmtScore += 6;
    fmtEarned.push(`Optimal resume length (${resume.wordCount} words, ~${resume.pageEstimate} page(s))`);
  } else if (resume.wordCount < 280) {
    fmtScore += 3;
    fmtDeductions.push(`Resume is sparse (${resume.wordCount} words); lacks descriptive depth`);
    fmtRecs.push('Expand project and experience descriptions to 350–750 words.');
  } else {
    fmtScore += 4;
    fmtDeductions.push(`Resume is dense (${resume.wordCount} words); consider tightening phrasing`);
    fmtRecs.push('Trim older or repetitive bullets so recruiters can scan within 1–2 pages.');
  }

  const spellErrors = resume.diagnostics.grammarAndSpellingIssues.length;
  if (spellErrors === 0) {
    fmtScore += 5;
    fmtEarned.push('Zero common spelling errors detected');
  } else {
    fmtScore += Math.max(1, 5 - spellErrors * 2);
    fmtDeductions.push(`${spellErrors} potential spelling issue(s) found`);
    fmtRecs.push('Fix flagged spelling errors before submitting to ATS portals.');
  }

  const repeatCount = resume.diagnostics.repeatedContent.length;
  if (repeatCount === 0) {
    fmtScore += 4;
    fmtEarned.push('Clean phrasing with minimal repetitive n-grams');
  } else {
    fmtScore += Math.max(1, 4 - repeatCount);
    fmtDeductions.push(`${repeatCount} repeated multi-word phrase(s) detected`);
    fmtRecs.push('Vary sentence starters and avoid copying identical phrases across bullets.');
  }
  fmtScore = Math.min(15, Math.round(fmtScore * strictnessMultiplier));

  // 5. Resume Structure & Contact (0 - 15)
  let structScore = 0;
  const structEarned: string[] = [];
  const structDeductions: string[] = [];
  const structRecs: string[] = [];

  if (resume.personalInfo.email) structScore += 3;
  else {
    structDeductions.push('Missing email address');
    structRecs.push('Add a professional email address in the header.');
  }
  if (resume.personalInfo.phone) structScore += 2;
  else structDeductions.push('Missing phone number');

  if (resume.personalInfo.linkedin || resume.personalInfo.github) {
    structScore += 3;
    structEarned.push('Professional profile link(s) (LinkedIn/GitHub) included');
  } else {
    structDeductions.push('No GitHub or LinkedIn link found');
    structRecs.push('Include clickable GitHub and LinkedIn URLs so recruiters can verify work.');
  }

  if (resume.education.length > 0) {
    structScore += 4;
    structEarned.push('Education section parsed cleanly');
  } else {
    structDeductions.push('Education section missing or unlabeled');
    structRecs.push('Include a clear "Education" heading with institution, degree, and dates.');
  }

  if (resume.summary.length >= 40) {
    structScore += 3;
    structEarned.push('Concise professional summary present');
  } else {
    structScore += 1;
    structDeductions.push('Professional summary missing or very brief');
    structRecs.push('Add a 2–3 sentence summary highlighting your core stack and career focus.');
  }
  structScore = Math.min(15, Math.round(structScore * strictnessMultiplier));

  const categories: AtsCategoryScore[] = [
    {
      key: 'technicalSkills',
      label: 'Technical Skills',
      score: techScore,
      maxScore: 30,
      reasonsEarned: techEarned,
      deductions: techDeductions,
      recommendations: techRecs,
    },
    {
      key: 'experience',
      label: 'Experience & Internships',
      score: expScore,
      maxScore: 20,
      reasonsEarned: expEarned,
      deductions: expDeductions,
      recommendations: expRecs,
    },
    {
      key: 'projects',
      label: 'Projects & Depth',
      score: projScore,
      maxScore: 20,
      reasonsEarned: projEarned,
      deductions: projDeductions,
      recommendations: projRecs,
    },
    {
      key: 'formatting',
      label: 'Formatting & Readability',
      score: fmtScore,
      maxScore: 15,
      reasonsEarned: fmtEarned,
      deductions: fmtDeductions,
      recommendations: fmtRecs,
    },
    {
      key: 'structure',
      label: 'Resume Structure & Contact',
      score: structScore,
      maxScore: 15,
      reasonsEarned: structEarned,
      deductions: structDeductions,
      recommendations: structRecs,
    },
  ];

  const overallScore = Math.min(
    100,
    categories.reduce((acc, c) => acc + c.score, 0)
  );

  const band: AtsEvaluation['band'] =
    overallScore >= 82
      ? 'Strong'
      : overallScore >= 65
        ? 'Competitive'
        : overallScore >= 45
          ? 'Needs Improvement'
          : 'Early Stage';

  const topRecommendations = categories
    .flatMap((c) => c.recommendations)
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .slice(0, 6);

  return {
    overallScore,
    band,
    categories,
    keywordStuffingDetected,
    topRecommendations,
  };
}
