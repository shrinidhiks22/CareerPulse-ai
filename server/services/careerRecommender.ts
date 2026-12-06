import type {
  AppSettings,
  AtsEvaluation,
  AuthenticityReport,
  CareerIntelligenceReport,
  JobMatchReport,
  ParsedResume,
  ProjectRecommendation,
  RadarDimension,
  RoadmapPhase,
  SkillInventoryAnalysis,
  SkillRecommendation,
} from '../../src/types/analysis.ts';
import {
  extractSkillsFromText,
  getSkillDefinition,
} from './skillNormalizer.ts';

interface RoleArchetype {
  role: string;
  trackKeywords: string[];
  coreSkills: string[];
  growthSkills: string[];
  projectTemplates: Array<{
    title: string;
    targetSkills: string[];
    difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
    description: string;
    expectedOutcome: string;
  }>;
}

const ROLE_ARCHETYPES: RoleArchetype[] = [
  {
    role: 'AI/ML Engineer',
    trackKeywords: [
      'Python',
      'Machine Learning',
      'Deep Learning',
      'NLP',
      'PyTorch',
      'TensorFlow',
      'Scikit-learn',
      'LLMs',
      'Speech-to-Text',
      'Text-to-Speech',
      'Google Gemini',
      'Computer Vision',
    ],
    coreSkills: ['Python', 'Machine Learning', 'Scikit-learn', 'SQL', 'Pandas', 'NumPy'],
    growthSkills: ['TensorFlow', 'PyTorch', 'FastAPI', 'Docker', 'LLMs', 'CI/CD', 'AWS'],
    projectTemplates: [
      {
        title: 'End-to-End Inference API with Model Evaluation Pipeline',
        targetSkills: ['FastAPI', 'Scikit-learn', 'Docker', 'Automated Testing'],
        difficulty: 'Intermediate',
        description:
          'Train a reproducible ML classifier with cross-validation, wrap inference in a typed FastAPI service with request validation, and containerize with Docker.',
        expectedOutcome:
          'Demonstrates production ML engineering—covering API serving, containerization, and latency benchmarks.',
      },
      {
        title: 'Semantic Document Retrieval & Evaluation System',
        targetSkills: ['NLP', 'Sentence Transformers', 'Vector Databases', 'Python'],
        difficulty: 'Advanced',
        description:
          'Build a semantic search and retrieval pipeline using embeddings, benchmark precision@k against TF-IDF baselines, and expose evaluation metrics.',
        expectedOutcome: 'Proves practical applied NLP and measurable retrieval quality.',
      },
    ],
  },
  {
    role: 'Full-Stack Software Engineer',
    trackKeywords: [
      'React',
      'TypeScript',
      'JavaScript',
      'Node.js',
      'Express',
      'Next.js',
      'PostgreSQL',
      'MongoDB',
    ],
    coreSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'REST APIs', 'SQL'],
    growthSkills: [
      'PostgreSQL',
      'Docker',
      'Automated Testing',
      'CI/CD',
      'Authentication & Security',
      'Redis',
    ],
    projectTemplates: [
      {
        title: 'Multi-Tenant SaaS Task & Analytics Platform',
        targetSkills: ['TypeScript', 'React', 'PostgreSQL', 'Authentication & Security', 'Docker'],
        difficulty: 'Intermediate',
        description:
          'Architect a full-stack web app with role-based access control, parameterized PostgreSQL queries, automated integration tests, and Docker Compose setup.',
        expectedOutcome:
          'Demonstrates end-to-end ownership from relational schema design to secure REST APIs and accessible UI.',
      },
    ],
  },
  {
    role: 'Backend & API Engineer',
    trackKeywords: [
      'Node.js',
      'FastAPI',
      'Django',
      'Spring Boot',
      'Go',
      'Java',
      'PostgreSQL',
      'Microservices',
      'REST APIs',
    ],
    coreSkills: ['Python', 'Java', 'Node.js', 'REST APIs', 'SQL', 'PostgreSQL'],
    growthSkills: ['Docker', 'Kubernetes', 'Redis', 'Microservices', 'CI/CD', 'AWS'],
    projectTemplates: [
      {
        title: 'High-Throughput Order & Ledger REST Service',
        targetSkills: ['PostgreSQL', 'Redis', 'Docker', 'Automated Testing'],
        difficulty: 'Intermediate',
        description:
          'Build an idempotent REST API with connection pooling, transactional SQL migrations, Redis cache-aside pattern, and load-test benchmarks.',
        expectedOutcome:
          'Provides concrete latency and throughput metrics that hiring managers value for backend roles.',
      },
    ],
  },
  {
    role: 'Data Analyst / Data Scientist',
    trackKeywords: ['SQL', 'Pandas', 'NumPy', 'Data Analysis', 'Power BI', 'Tableau', 'Python', 'R'],
    coreSkills: ['SQL', 'Python', 'Pandas', 'Data Analysis'],
    growthSkills: ['PostgreSQL', 'Power BI', 'Tableau', 'Scikit-learn', 'Apache Spark', 'AWS'],
    projectTemplates: [
      {
        title: 'Cohort Retention & Revenue Forecasting Workbench',
        targetSkills: ['SQL', 'Pandas', 'Power BI', 'Scikit-learn'],
        difficulty: 'Intermediate',
        description:
          'Write analytical SQL window queries on a real-world dataset, clean anomalies in Pandas, forecast churn with Scikit-learn, and publish an executive dashboard.',
        expectedOutcome: 'Bridges descriptive BI storytelling with predictive statistical modeling.',
      },
    ],
  },
  {
    role: 'Chartered Accountant / Audit & Tax Specialist',
    trackKeywords: [
      'Financial Accounting',
      'GST Compliance & Filings',
      'TDS & Withholding Tax',
      'Statutory Audit',
      'Ind AS',
      'Tally Prime / ERP 9',
      'Direct Taxation',
      'Chartered Accountant (ICAI)',
    ],
    coreSkills: [
      'Financial Accounting',
      'GST Compliance & Filings',
      'TDS & Withholding Tax',
      'Statutory Audit',
      'Tally Prime / ERP 9',
      'Microsoft Excel',
    ],
    growthSkills: [
      'Ind AS',
      'SAP FICO',
      'Internal Audit',
      'Companies Act Compliance',
      'Transfer Pricing',
    ],
    projectTemplates: [
      {
        title: 'End-to-End GST, TDS & Financial Statement Finalization Case Study',
        targetSkills: ['GST Compliance & Filings', 'TDS & Withholding Tax', 'Tally Prime / ERP 9', 'Ind AS'],
        difficulty: 'Intermediate',
        description:
          'Prepare a complete trial balance to Schedule III Balance Sheet & P&L package, reconcile GSTR-2B vs ITC ledger, and document TDS Form 26Q compliance.',
        expectedOutcome:
          'Demonstrates practical statutory compliance, reconciliation precision, and financial reporting mastery.',
      },
    ],
  },
];

const SKILL_WHY_MAP: Record<string, { why: string; projectIdea: string }> = {
  Docker: {
    why: 'Standardizes local-to-production environments and eliminates runtime dependency drift across engineering teams.',
    projectIdea:
      'Containerize one of your existing APIs or ML models with a multi-stage Dockerfile and Docker Compose.',
  },
  FastAPI: {
    why: 'The industry standard Python framework for serving ML models and high-performance typed REST APIs.',
    projectIdea:
      'Wrap an ML inference script or data pipeline into a documented FastAPI microservice with Pydantic validation.',
  },
  TensorFlow: {
    why: 'Widely adopted in production deep learning pipelines and enterprise AI teams.',
    projectIdea:
      'Train and export a neural network classifier with evaluation curves and SavedModel inference.',
  },
  PyTorch: {
    why: 'Dominant deep learning framework across modern NLP, computer vision, and transformer engineering.',
    projectIdea:
      'Fine-tune a pretrained transformer model on a domain dataset and log validation F1 scores.',
  },
  PostgreSQL: {
    why: 'Production relational database expected in almost all backend, full-stack, and data engineering roles.',
    projectIdea:
      'Migrate a local project to PostgreSQL with indexed schemas and parameterized queries.',
  },
  'Speech-to-Text': {
    why: 'Core conversational and voice AI capability for transcribing user audio accurately in real time.',
    projectIdea:
      'Benchmark Whisper transcription latency and word error rate across noisy domain audio samples.',
  },
  'Text-to-Speech': {
    why: 'Enables natural voice response synthesis in voice assistants and multimodal AI systems.',
    projectIdea:
      'Build a streaming TTS pipeline with gTTS or neural speech synthesis and audio caching.',
  },
  'Google Gemini': {
    why: 'Modern multimodal LLM SDK supporting structured JSON outputs, tool calling, and audio/vision reasoning.',
    projectIdea:
      'Build a schema-validated extraction workflow using @google/genai responseSchema with unit tests.',
  },
  'Retrieval-Augmented Generation': {
    why: 'Core architecture for grounding LLM responses in private documents and reducing hallucinations.',
    projectIdea:
      'Implement a hybrid chunking + embedding retrieval pipeline with citation evaluation metrics.',
  },
  'OpenAI API': {
    why: 'Widely requested for structured tool calling, chat completions, and embeddings workflows.',
    projectIdea:
      'Build a chat/function-calling pipeline using OpenAI Chat Completions with prompt evaluation tests.',
  },
  'Recommendation Systems': {
    why: 'Powers personalized ranking, career/product matching, and prioritization engines across AI applications.',
    projectIdea:
      'Implement and benchmark a hybrid content-based + collaborative filtering ranker with precision@k metrics.',
  },
  'Computer Vision': {
    why: 'Essential for image understanding, object detection, and OCR pipelines.',
    projectIdea:
      'Implement an OpenCV or YOLO detection pipeline with precision/recall evaluation on labeled images.',
  },
  'GST Compliance & Filings': {
    why: 'Core indirect tax requirement across Indian accounting, advisory, and audit practices.',
    projectIdea:
      'Complete a practical GSTR-1, GSTR-3B, and ITC 2B reconciliation workbook using sample invoices.',
  },
  'Statutory Audit': {
    why: 'Mandatory assurance function validating accuracy of financial statements under the Companies Act.',
    projectIdea:
      'Draft an audit checklist covering vouching, verification, CARO reporting, and internal control testing.',
  },
  'TDS & Withholding Tax': {
    why: 'Essential direct tax compliance across vendor payments, salaries, and Form 26AS/AIS reconciliation.',
    projectIdea:
      'Build a monthly TDS deduction & Form 26Q computation schedule in Excel with section-wise thresholds.',
  },
  'Ind AS': {
    why: 'Governs modern corporate financial reporting, consolidation, and disclosure compliance.',
    projectIdea:
      'Prepare a Schedule III financial statement disclosure walkthrough comparing Ind AS treatments.',
  },
  'Tally Prime / ERP 9': {
    why: 'Ubiquitous accounting ERP used for ledger management, GST returns, and trial balance preparation.',
    projectIdea:
      'Record multi-GST ledger transactions in Tally Prime and generate reconciled P&L and Balance Sheet exports.',
  },
};

function computeSkillInventoryAnalysis(
  resume: ParsedResume,
  authenticity: AuthenticityReport,
  jobMatch: JobMatchReport | null,
  archMissing: string[]
): SkillInventoryAnalysis {
  if (!jobMatch) {
    const strong = authenticity.skillVerifications
      .filter((s) => s.status === 'Strongly Supported')
      .map((s) => s.skill);
    const partial = authenticity.skillVerifications
      .filter((s) => s.status === 'Partially Supported')
      .map((s) => s.skill);
    return {
      skillsAlreadyPossessed: strong,
      skillsListedNotDemonstrated: authenticity.unsupportedSkills,
      skillsToImprove: partial,
      skillsToLearn: archMissing.slice(0, 8),
      irrelevantSkillsToTargetRole: [],
    };
  }

  const evals = jobMatch.requirementEvaluations ?? [];
  const skillsAlreadyPossessed = Array.from(
    new Set(
      evals
        .filter(
          (e) =>
            e.classification === 'Exact Match' ||
            e.classification === 'Alias Match' ||
            e.classification === 'Contextual Equivalent'
        )
        .map((e) => e.normalized)
    )
  );

  const skillsListedNotDemonstrated = Array.from(
    new Set(
      jobMatch.listedNotDemonstratedSkills && jobMatch.listedNotDemonstratedSkills.length > 0
        ? jobMatch.listedNotDemonstratedSkills
        : evals
            .filter((e) => e.classification === 'Listed but Not Demonstrated')
            .map((e) => e.normalized)
    )
  );

  const skillsToImprove = Array.from(
    new Set([
      ...skillsListedNotDemonstrated,
      ...evals
        .filter(
          (e) =>
            e.classification === 'Partially Supported' ||
            e.classification === 'Related but Not Equivalent'
        )
        .map((e) => e.normalized),
    ])
  );

  const skillsToLearn = Array.from(
    new Set(
      jobMatch.missingSkills.filter(
        (m) => !jobMatch.partiallyMatchedSkills.some((p) => p.requiredSkill === m)
      )
    )
  );

  const jdAllRelevantLower = new Set(
    [
      ...jobMatch.mandatorySkills,
      ...jobMatch.preferredSkills,
      ...jobMatch.domainSpecificSkills,
      ...jobMatch.toolsAndSoftware,
      ...jobMatch.certificationsAndQualifications,
      ...(jobMatch.partiallyMatchedSkills?.flatMap((p) => p.relatedEvidence) ?? []),
    ].map((s) => s.toLowerCase())
  );

  const isFinanceJd = /accounting|taxation|audit|chartered accountant|finance/i.test(
    `${jobMatch.jobTitle} ${jobMatch.jdDomain}`
  );

  const irrelevantSkillsToTargetRole = resume.technicalSkills.filter((skill) => {
    if (jdAllRelevantLower.has(skill.toLowerCase())) return false;
    const def = getSkillDefinition(skill);
    if (isFinanceJd && def?.domain === 'software_it') return true;
    if (!isFinanceJd && def?.domain === 'finance_accounting') return true;
    return !jdAllRelevantLower.has(skill.toLowerCase()) && jobMatch.domainRelevance < 35;
  });

  return {
    skillsAlreadyPossessed,
    skillsListedNotDemonstrated,
    skillsToImprove,
    skillsToLearn,
    irrelevantSkillsToTargetRole,
  };
}

export function generateCareerIntelligence(
  resume: ParsedResume,
  ats: AtsEvaluation,
  authenticity: AuthenticityReport,
  jobMatch: JobMatchReport | null,
  settings: AppSettings
): CareerIntelligenceReport {
  const resumeSkillsLower = new Set(resume.technicalSkills.map((s) => s.toLowerCase()));
  const totalRoles = resume.workExperience.length + resume.internships.length;

  const seniorityLabel =
    resume.workExperience.length >= 2
      ? 'Mid-Level'
      : resume.workExperience.length === 1 || resume.internships.length >= 1
        ? 'Junior / Early-Career'
        : 'Entry-Level';

  const scoredRoles = ROLE_ARCHETYPES.map((arch) => {
    const trackHits = arch.trackKeywords.filter((k) => resumeSkillsLower.has(k.toLowerCase())).length;
    const coreHits = arch.coreSkills.filter((k) => resumeSkillsLower.has(k.toLowerCase())).length;
    const rawReadiness = Math.round(
      (trackHits / arch.trackKeywords.length) * 55 +
        (coreHits / arch.coreSkills.length) * 35 +
        (authenticity.supportedSkillsPercentage / 100) * 10
    );
    const readinessScore = Math.min(96, Math.max(8, rawReadiness));
    return { arch, trackHits, readinessScore };
  }).sort((a, b) => b.readinessScore - a.readinessScore);

  const preferredTrack =
    settings.targetTrack && settings.targetTrack !== 'Auto-detect from resume'
      ? scoredRoles.find((r) =>
          r.arch.role.toLowerCase().includes(settings.targetTrack.toLowerCase())
        ) ?? scoredRoles[0]
      : scoredRoles[0];

  const primaryArch = preferredTrack.arch;
  const currentCareerProfile = `${seniorityLabel} ${primaryArch.role}`;

  const profileSummary = jobMatch
    ? `Evaluated ${resume.technicalSkills.length} extracted skills, ${resume.projects.length} project(s), ${resume.workExperience.length} work role(s), and ${resume.internships.length} internship(s) specifically against "${jobMatch.jobTitle}" (${jobMatch.jobMatchScore}% compatibility).`
    : resume.technicalSkills.length > 0
      ? `Based on ${resume.technicalSkills.length} extracted skills, ${resume.projects.length} project(s), ${resume.workExperience.length} work role(s), and ${resume.internships.length} internship(s), your current profile aligns most closely with ${primaryArch.role} (${preferredTrack.readinessScore}% readiness).`
      : `Early-stage profile with ${resume.projects.length} project(s). Expanding structured domain skills and documented builds will strengthen role alignment.`;

  const suitableJobRoles = scoredRoles.slice(0, 4).map((item) => ({
    role: item.arch.role,
    readinessScore: item.readinessScore,
    rationale:
      item.trackHits > 0
        ? `Matches ${item.trackHits} core competencies in ${item.arch.role} (${item.arch.trackKeywords
            .filter((k) => resumeSkillsLower.has(k.toLowerCase()))
            .slice(0, 3)
            .join(', ')}).`
        : `No direct domain skill overlap yet; requires formal foundations in ${item.arch.coreSkills
            .slice(0, 3)
            .join(', ')}.`,
  }));

  const existingStrengths: string[] = [];
  const strongSkills = authenticity.skillVerifications
    .filter((s) => s.status === 'Strongly Supported')
    .map((s) => s.skill);

  if (strongSkills.length > 0) {
    existingStrengths.push(
      `Verified hands-on proficiency in ${strongSkills.slice(0, 5).join(', ')} backed by project or internship evidence.`
    );
  }
  if (resume.projects.some((p) => p.hasMetrics)) {
    existingStrengths.push('Demonstrates outcome-oriented execution with measurable project benchmarks.');
  }
  if (totalRoles > 0) {
    existingStrengths.push(
      `Practical delivery experience across ${resume.workExperience.length} work role(s) and ${resume.internships.length} internship(s).`
    );
  }
  if (ats.overallScore >= 75) {
    existingStrengths.push(`Strong ATS structural readiness (${ats.overallScore}/100).`);
  }
  if (existingStrengths.length === 0) {
    existingStrengths.push(
      `Academic and foundational background in ${resume.primaryDomain}.`
    );
  }

  const hasActiveJd = Boolean(jobMatch);
  const jdMissing = jobMatch?.missingSkills ?? [];
  const targetGoalName = jobMatch ? jobMatch.jobTitle : primaryArch.role;
  const isCrossDomainPivot = Boolean(jobMatch && jobMatch.domainRelevance < 25);

  const archMissing = hasActiveJd
    ? []
    : [...primaryArch.coreSkills, ...primaryArch.growthSkills].filter(
        (s) => !resumeSkillsLower.has(s.toLowerCase())
      );

  const skillInventoryAnalysis = computeSkillInventoryAnalysis(
    resume,
    authenticity,
    jobMatch,
    archMissing
  );

  // Never tell the candidate to "learn" skills they already listed (put those in "demonstrate" advice instead)
  const listedNotDemo = skillInventoryAnalysis.skillsListedNotDemonstrated;
  const missingTechnicalSkills = Array.from(
    new Set([...jdMissing, ...archMissing])
  ).slice(0, 10);

  const skillsToLearnNext: SkillRecommendation[] = missingTechnicalSkills.slice(0, 6).map((skill, idx) => {
    const isJdCritical = jdMissing.some((m) => m.toLowerCase() === skill.toLowerCase());
    const priority: 'High' | 'Medium' | 'Low' =
      isJdCritical || idx < 2 ? 'High' : idx < 4 ? 'Medium' : 'Low';
    const info = SKILL_WHY_MAP[skill] ?? {
      why: `${skill} is explicitly required for ${targetGoalName} (${jobMatch?.jdDomain ?? primaryArch.role}).`,
      projectIdea: `Complete a documented case study or applied deliverable demonstrating ${skill} in a ${jobMatch?.jdDomain ?? primaryArch.role} context.`,
    };

    return {
      skill,
      priority,
      whyImportant: info.why,
      careerGoalAlignment: isJdCritical
        ? `Required by the submitted "${targetGoalName}" job description and not present in your resume.`
        : `Closes a core competency gap toward ${targetGoalName}.`,
      demonstrationProject: info.projectIdea,
    };
  });

  const recommendedProjects: ProjectRecommendation[] = [];
  if (hasActiveJd && jobMatch) {
    const topGaps = jdMissing.slice(0, 4);
    if (isCrossDomainPivot) {
      recommendedProjects.push({
        title: `${targetGoalName} Foundational Case Study & Certification Track`,
        targetSkills: topGaps.length > 0 ? topGaps : [jobMatch.jdDomain],
        difficulty: 'Foundational',
        description: `Because your current profile is rooted in ${resume.primaryDomain}, transitioning toward ${targetGoalName} requires accredited domain qualifications (${jobMatch.certificationsAndQualifications.join(', ') || jobMatch.jdDomain}) and practical case-work in ${topGaps.slice(0, 3).join(', ')}.`,
        expectedOutcome: `Establishes verified baseline domain competence aligned with ${targetGoalName}.`,
      });
    } else {
      if (listedNotDemo.length > 0) {
        recommendedProjects.push({
          title: `Substantiate Listed Skills for ${targetGoalName} (${listedNotDemo.slice(0, 3).join(' + ')})`,
          targetSkills: listedNotDemo.slice(0, 3),
          difficulty: 'Intermediate',
          description: `You already list ${listedNotDemo.join(', ')} on your resume, but no supporting project was detected. Build or document a concrete deliverable using ${listedNotDemo.slice(0, 2).join(' and ')} with measurable outcomes.`,
          expectedOutcome: `Upgrades ${listedNotDemo.join(', ')} from "Listed but Not Demonstrated" to "Exact Match" with verified project evidence.`,
        });
      }
      if (topGaps.length > 0) {
        recommendedProjects.push({
          title: `${targetGoalName} Applied Portfolio Project (${topGaps.slice(0, 3).join(' + ')})`,
          targetSkills: topGaps.slice(0, 3),
          difficulty: 'Intermediate',
          description: `Build a focused, verifiable deliverable tailored to "${targetGoalName}" combining your verified background (${strongSkills[0] ?? resume.technicalSkills[0] ?? resume.primaryDomain}) with ${topGaps.slice(0, 3).join(', ')}.`,
          expectedOutcome: `Closes the top ${Math.min(3, topGaps.length)} skill gaps identified for ${targetGoalName}.`,
        });
      }
    }
  } else {
    for (const tpl of primaryArch.projectTemplates) {
      recommendedProjects.push({
        title: tpl.title,
        targetSkills: tpl.targetSkills,
        difficulty: tpl.difficulty,
        description: tpl.description,
        expectedOutcome: tpl.expectedOutcome,
      });
    }
  }

  const shortTermFocusSkills = isCrossDomainPivot
    ? missingTechnicalSkills.slice(0, 3)
    : listedNotDemo.length > 0
      ? listedNotDemo.slice(0, 3)
      : authenticity.unsupportedSkills.length > 0
        ? authenticity.unsupportedSkills.slice(0, 3)
        : missingTechnicalSkills.slice(0, 2);

  const midTermSkills = missingTechnicalSkills.slice(0, 3);
  const longTermSkills = missingTechnicalSkills.slice(3, 6);

  const roadmap: RoadmapPhase[] = isCrossDomainPivot && jobMatch
    ? [
        {
          phase: 'Short-Term (0-30 Days)',
          focus: `Domain Foundations & Qualification Mapping (${jobMatch.jdDomain})`,
          objectives: [
            `Assess formal credential prerequisites for "${targetGoalName}" (${jobMatch.certificationsAndQualifications.join(', ') || 'domain certifications'}).`,
            `Begin foundational study in ${shortTermFocusSkills.join(', ') || jobMatch.jdDomain}.`,
            `Identify genuine analytical or quantitative skills from your ${resume.primaryDomain} work that transfer responsibly.`,
          ],
          deliverables: [
            `Prerequisite qualification roadmap for ${targetGoalName}`,
            'Completed introductory domain coursework notes',
          ],
        },
        {
          phase: 'Mid-Term (30-60 Days)',
          focus: `Core Practical Skills (${midTermSkills.join(', ') || jobMatch.jdDomain})`,
          objectives: [
            `Develop hands-on proficiency in ${midTermSkills.join(', ') || jobMatch.jdDomain} using industry tools (${jobMatch.toolsAndSoftware.join(', ') || 'domain software'}).`,
            `Complete structured practical exercises or accredited coursework in ${jobMatch.jdDomain}.`,
          ],
          deliverables: [
            recommendedProjects[0]?.title ?? `Documented ${jobMatch.jdDomain} Case Study`,
          ],
        },
        {
          phase: 'Long-Term (60-90 Days)',
          focus: `Certification Readiness & Applied Experience (${longTermSkills.join(', ') || targetGoalName})`,
          objectives: [
            `Complete formal assessments/certifications required for ${targetGoalName}.`,
            `Update resume only with newly earned, verified credentials and practical deliverables.`,
          ],
          deliverables: [
            `Verified ${jobMatch.jdDomain} portfolio & updated domain-aligned resume`,
          ],
        },
      ]
    : [
        {
          phase: 'Short-Term (0-30 Days)',
          focus: `Evidence Strengthening & Core Foundations (${shortTermFocusSkills.join(', ') || primaryArch.coreSkills.slice(0, 2).join(', ')})`,
          objectives: [
            listedNotDemo.length > 0
              ? `Substantiate JD-relevant skills currently listed without project proof (${listedNotDemo.slice(0, 3).join(', ')}) with concrete project outcomes.`
              : authenticity.unsupportedSkills.length > 0
                ? `Substantiate currently unverified skills (${authenticity.unsupportedSkills.slice(0, 3).join(', ')}) inside existing project or role bullets.`
                : `Solidify core ${primaryArch.coreSkills.slice(0, 2).join(' & ')} fundamentals.`,
            resume.diagnostics.missingMeasurableAchievements.length > 0
              ? `Add quantified outcomes to ${resume.diagnostics.missingMeasurableAchievements.slice(0, 2).join(' and ')}.`
              : 'Refine resume summary and action verbs for ATS clarity.',
          ],
          deliverables: [
            'Updated ATS-ready resume (>80/100 target) with complete skill-to-evidence alignment',
            '1 verified mini-project or documented deliverable',
          ],
        },
        {
          phase: 'Mid-Term (30-60 Days)',
          focus: `Role-Specific Stack Expansion (${midTermSkills.join(', ') || primaryArch.growthSkills.slice(0, 2).join(', ')})`,
          objectives: [
            `Learn and apply ${midTermSkills.slice(0, 2).join(' and ') || primaryArch.growthSkills[0]} in a practical workflow aligned with ${targetGoalName}.`,
            `Document verifiable quality checks, accuracy metrics, and trade-offs.`,
          ],
          deliverables: [
            recommendedProjects[0]?.title ?? 'Applied Portfolio Deliverable',
          ],
        },
        {
          phase: 'Long-Term (60-90 Days)',
          focus: `Production Readiness & Targeted Applications (${longTermSkills.join(', ') || targetGoalName})`,
          objectives: [
            `Complete end-to-end delivery and deployment/verification for ${targetGoalName}.`,
            `Conduct targeted applications backed by genuine evidenced skills.`,
          ],
          deliverables: [
            'Live or verifiable capstone deliverable',
            `Tailored application package for ${targetGoalName}`,
          ],
        },
      ];

  return {
    currentCareerProfile,
    profileSummary,
    suitableJobRoles,
    existingStrengths,
    missingTechnicalSkills,
    skillInventoryAnalysis,
    skillsToLearnNext,
    recommendedProjects: recommendedProjects.slice(0, 3),
    roadmap,
  };
}

export function buildRadarMetrics(
  resume: ParsedResume,
  ats: AtsEvaluation,
  authenticity: AuthenticityReport,
  jobMatch: JobMatchReport | null
): RadarDimension[] {
  const catPercent = (key: string): number => {
    const cat = ats.categories.find((c) => c.key === key);
    if (!cat || cat.maxScore === 0) return 0;
    return Math.round((cat.score / cat.maxScore) * 100);
  };

  const dimensions: RadarDimension[] = [
    { dimension: 'Technical Depth', score: catPercent('technicalSkills'), fullMark: 100 },
    { dimension: 'Experience', score: catPercent('experience'), fullMark: 100 },
    { dimension: 'Projects', score: catPercent('projects'), fullMark: 100 },
    {
      dimension: 'Structure & ATS',
      score: Math.round((catPercent('formatting') + catPercent('structure')) / 2),
      fullMark: 100,
    },
    { dimension: 'Skill Evidence', score: authenticity.evidenceConsistencyScore, fullMark: 100 },
  ];

  if (jobMatch) {
    dimensions.push({
      dimension: 'Role Alignment',
      score: jobMatch.jobMatchScore,
      fullMark: 100,
    });
  } else {
    const skillsMeta = extractSkillsFromText(resume.rawText);
    const domainDiversity = Math.min(100, new Set(Object.values(skillsMeta.skillCategories)).size * 18);
    dimensions.push({
      dimension: 'Domain Breadth',
      score: domainDiversity,
      fullMark: 100,
    });
  }

  return dimensions;
}
