import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAtsScore } from '../server/services/atsEngine.ts';
import { analyzeResumeAuthenticity } from '../server/services/authenticityAnalyzer.ts';
import { generateCareerIntelligence } from '../server/services/careerRecommender.ts';
import {
  evaluateCertificationMatch,
  isCertificationEquivalent,
} from '../server/services/certificationMatcher.ts';
import { evaluateExperienceRelevance } from '../server/services/experienceMatcher.ts';
import { extractStructuredJdDeterministic } from '../server/services/geminiExtractor.ts';
import {
  GeminiApiError,
  formatGeminiError,
  getGeminiClient,
} from '../server/services/geminiClient.ts';
import { parseJobDescriptionDeterministic } from '../server/services/jdParser.ts';
import { matchResumeToJob } from '../server/services/jobMatcher.ts';
import { evaluateSkillEvidence } from '../server/services/projectEvidenceAnalyzer.ts';
import { parseResumeText } from '../server/services/resumeParser.ts';
import { matchSkillsForJob } from '../server/services/skillMatcher.ts';
import {
  SKILL_TAXONOMY,
  compareSkillConcepts,
  getCanonicalId,
  normalizeSkillCanonical,
} from '../server/services/skillNormalizer.ts';
import type { AppSettings, ParsedResume } from '../src/types/analysis.ts';

const DEFAULT_SETTINGS: AppSettings = {
  targetTrack: 'Auto-detect from resume',
  atsStrictness: 'balanced',
  evidenceSensitivity: 'rigorous',
  includeSoftSkillsInMatch: true,
};

const USER_AI_RESUME = `
Shrinidhi S
Bengaluru, India | shrinidhi@example.com | +91 9876543210
https://linkedin.com/in/shrinidhi | https://github.com/shrinidhi

PROFESSIONAL SUMMARY
Pursuing B.Tech in Information Technology with hands-on AI/ML and full-stack internships. Built multimodal NLP and voice AI prototypes using Python, Scikit-learn, PDFPlumber, OpenAI Whisper, gTTS, RAG, and Google Gemini.

EDUCATION
B.Tech – Information Technology
PSNA College of Engineering & Technology
2023–2027 | CGPA: 8.6/10
12th Higher Secondary (CBSE) – Kendriya Vidyalaya
2023 | 92.4%
10th Class X (CBSE) – Kendriya Vidyalaya
2021 | 94.8%

TECHNICAL SKILLS
Languages: Python, TypeScript, SQL
AI & ML: Machine Learning, NLP, Scikit-learn, TensorFlow, RAG, OpenAI Whisper, gTTS, Google Gemini, PDFPlumber
Web & Backend: React.js, FastAPI, Git

INTERNSHIPS
1. Eagle-HiTech Softclou – AI & DS Intern.
May 2025 - Jul 2025
• Built Python data preprocessing scripts and Scikit-learn classification experiments.
2. Edunet Foundation & AICTE – Front End Web Development Intern.
Dec 2024 - Feb 2025
• Developed responsive React UI modules and REST API integrations.
3. CodeBind Technologies – Web Development Intern.
Jun 2024 - Jul 2024
• Implemented frontend components and tested form workflows.

PROJECTS
AI Resume Analyzer & Career Intelligence System | Python, NLP, Scikit-learn, PDFPlumber, RAG
• Developed an AI Resume Analyzer with career recommendation features, dynamic skill-gap prioritization, and career path recommendations using Python, NLP, Scikit-learn, RAG, and PDFPlumber achieving 92% parsing accuracy.
Voice AI Query Assistant | Python, OpenAI Whisper, gTTS, Google Gemini
• Integrated OpenAI Whisper transcription, Gemini API responses, and gTTS speech synthesis for hands-free Q&A.
`;

const AI_ML_JD = `
Job Title: AI/ML Engineer

Mandatory Qualifications:
- B.E/B.Tech in:
  - Information Technology
  - Computer Science
  - Artificial Intelligence

Mandatory Technical Skills:
- Python Programming
- Machine Learning (ML)
- Natural Language Processing (NLP)
- Retrieval-Augmented Generation
- OpenAI API
- Recommendation Systems
- Speech-to-Text
- Text-to-Speech
- Google Gemini API
- TensorFlow project development
- FastAPI

Preferred Skills:
- Computer Vision (CV)
- Docker

Soft Skills:
- Analytical Thinking, Communication, Problem Solving
`;

const CHARTERED_ACCOUNTANT_JD = `
Job Title: Chartered Accountant – Taxation & Financial Auditing

Mandatory Requirements:
- Chartered Accountant qualification (ICAI)
- Financial Accounting, General Ledger, Trial Balance
- Direct Taxation, Tax Audit (Form 3CD), TDS & Withholding Tax
- Indirect Taxation: GST Compliance & Filings (GSTR-1, GSTR-3B)
- Statutory Audit & Internal Audit
- Financial Statements, Ind AS, IFRS & GAAP
- Companies Act Compliance, Regulatory Compliance
- Tally Prime / ERP 9, Microsoft Excel

Preferred / Good to Have:
- SAP FICO, QuickBooks / Zoho Books, Transfer Pricing

Transferable Soft Skills:
- Analytical Thinking, Communication, Leadership, Team Collaboration
`;

function makeMinimalResume(overrides: Partial<ParsedResume>): ParsedResume {
  return {
    fileName: 'fixture.txt',
    fileType: 'txt',
    wordCount: 50,
    pageEstimate: 1,
    rawText: overrides.rawText ?? '',
    personalInfo: {
      fullName: 'Test Candidate',
      email: 'test@example.com',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      portfolio: '',
    },
    summary: overrides.summary ?? '',
    primaryDomain: 'Software Engineering',
    education: [],
    technicalSkills: overrides.technicalSkills ?? [],
    softSkills: overrides.softSkills ?? [],
    internships: overrides.internships ?? [],
    workExperience: overrides.workExperience ?? [],
    projects: overrides.projects ?? [],
    certifications: overrides.certifications ?? [],
    achievements: [],
    sectionsFound: ['skills'],
    diagnostics: {
      missingSections: [],
      weakDescriptions: [],
      repeatedContent: [],
      grammarAndSpellingIssues: [],
      missingMeasurableAchievements: [],
      weakActionVerbs: [],
      skillsWithoutEvidence: [],
    },
    ...overrides,
  };
}

test('TEST CASE 1: Education equivalence (B.E/B.Tech in Information Technology vs B.Tech – Information Technology + Pursuing status)', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');
  const btech = resume.education.find((e) => e.level === 'Undergraduate Degree');
  assert.ok(btech);
  assert.equal(btech.degree, 'B.Tech');
  assert.equal(btech.specialization, 'Information Technology');
  assert.equal(btech.startYear, 2023);
  assert.equal(btech.completionYear, 2027);
  assert.equal(btech.status, 'Pursuing');

  const jd = parseJobDescriptionDeterministic(
    'Software Engineer',
    'Required Qualification: B.E/B.Tech in Information Technology\nSkills: Python, React'
  );
  const match = matchResumeToJob(resume, jd, 'Required Qualification: B.E/B.Tech in Information Technology', DEFAULT_SETTINGS);

  assert.equal(match.mandatoryEligibilityMet, true);
  assert.ok(match.qualificationCompatibility >= 85);
  assert.ok(match.qualificationGroupMatches?.every((g) => g.matched));
  assert.ok(!match.missingSkills.some((s) => /information technology|b\.?tech/i.test(s)));
});

test('TEST CASE 2: Alternative qualification OR logic (B.E/B.Tech in IT OR CSE OR AI)', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');

  const inlineJd = parseJobDescriptionDeterministic(
    'AI/ML Engineer',
    'Qualifications: B.E/B.Tech in IT OR CSE OR AI\nSkills: Python, Machine Learning'
  );
  const inlineMatch = matchResumeToJob(resume, inlineJd, 'B.E/B.Tech in IT OR CSE OR AI', DEFAULT_SETTINGS);
  assert.equal(inlineMatch.mandatoryEligibilityMet, true);
  assert.equal(inlineMatch.qualificationGroupMatches?.length, 1);
  assert.equal(inlineMatch.qualificationGroupMatches?.[0].operator, 'OR');
  assert.equal(inlineMatch.qualificationGroupMatches?.[0].matched, true);

  const bulletJd = parseJobDescriptionDeterministic('AI/ML Engineer', AI_ML_JD);
  const bulletMatch = matchResumeToJob(resume, bulletJd, AI_ML_JD, DEFAULT_SETTINGS);
  assert.equal(bulletMatch.mandatoryEligibilityMet, true);
  assert.equal(bulletMatch.qualificationGroupMatches?.[0].matched, true);
  assert.ok(!bulletMatch.missingSkills.includes('Artificial Intelligence'));
  assert.ok(!bulletMatch.missingSkills.includes('Computer Science'));
});

test('TEST CASE 3: Unrelated qualification (Chartered Accountant vs B.Tech IT -> NOT MATCHED)', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');
  const caJd = parseJobDescriptionDeterministic(
    'Chartered Accountant – Taxation & Financial Auditing',
    CHARTERED_ACCOUNTANT_JD
  );
  const match = matchResumeToJob(resume, caJd, CHARTERED_ACCOUNTANT_JD, DEFAULT_SETTINGS);

  assert.equal(match.mandatoryEligibilityMet, false);
  assert.ok(match.qualificationCompatibility <= 15);
  assert.ok(match.qualificationGroupMatches?.some((g) => !g.matched));
  assert.ok(match.jobMatchScore <= 18);
});

test('TEST CASE 4: Critical 3 fixes — RAG <-> Retrieval-Augmented Generation, OpenAI Whisper -> OpenAI API (Partial), Career Recommendation -> Recommendation Systems (Partial)', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');
  const jd = parseJobDescriptionDeterministic('AI/ML Engineer', AI_ML_JD);
  const match = matchResumeToJob(resume, jd, AI_ML_JD, DEFAULT_SETTINGS);

  // 1. RAG <-> Retrieval-Augmented Generation -> Alias Match (NOT Missing!)
  const ragEval = match.requirementEvaluations?.find(
    (e) => e.canonicalId === 'retrieval_augmented_generation'
  );
  assert.ok(ragEval);
  assert.equal(ragEval.classification, 'Alias Match');
  assert.equal(ragEval.resumeEvidenceTerm, 'RAG');
  assert.equal(ragEval.normalized, 'Retrieval-Augmented Generation');
  assert.ok(match.matchedSkills.includes('Retrieval-Augmented Generation'));
  assert.ok(!match.missingSkills.includes('Retrieval-Augmented Generation'));

  // 2. OpenAI API (with only OpenAI Whisper in resume) -> Partially Supported (NOT Missing, NOT Exact!)
  const openAiEval = match.requirementEvaluations?.find((e) => e.canonicalId === 'openai_api');
  assert.ok(openAiEval);
  assert.equal(openAiEval.classification, 'Partially Supported');
  assert.equal(openAiEval.resumeEvidenceTerm, 'OpenAI Whisper');
  assert.ok(match.partiallyMatchedSkills.some((p) => p.requiredSkill === 'OpenAI API'));
  assert.ok(!match.missingSkills.includes('OpenAI API'));
  assert.ok(!match.matchedSkills.includes('OpenAI API'));

  // 3. Recommendation Systems (with career recommendation features in project) -> Partially Supported (NOT Missing!)
  const recEval = match.requirementEvaluations?.find(
    (e) => e.canonicalId === 'recommendation_systems'
  );
  assert.ok(recEval);
  assert.equal(recEval.classification, 'Partially Supported');
  assert.ok(recEval.evidenceSources.some((s) => s.includes('AI Resume Analyzer')));
  assert.ok(match.partiallyMatchedSkills.some((p) => p.requiredSkill === 'Recommendation Systems'));
  assert.ok(!match.missingSkills.includes('Recommendation Systems'));
});

test('TEST CASE 5: Contextual Equivalence (OpenAI Whisper -> Speech-to-Text/ASR, gTTS -> Text-to-Speech, MySQL -> RDBMS, Sentence Transformers -> Semantic Search)', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');

  const sttEval = evaluateSkillEvidence(resume, 'Speech-to-Text');
  assert.equal(sttEval.classification, 'Contextual Equivalent');
  assert.equal(sttEval.resumeEvidenceTerm, 'OpenAI Whisper');
  assert.ok(sttEval.evidenceSources.some((s) => s.includes('Voice AI Query Assistant')));

  const asrEval = evaluateSkillEvidence(resume, 'Automatic Speech Recognition');
  assert.equal(asrEval.classification, 'Contextual Equivalent');
  assert.equal(asrEval.resumeEvidenceTerm, 'OpenAI Whisper');

  const ttsEval = evaluateSkillEvidence(resume, 'Text-to-Speech');
  assert.equal(ttsEval.classification, 'Contextual Equivalent');
  assert.equal(ttsEval.resumeEvidenceTerm, 'gTTS');

  const mysqlResume = makeMinimalResume({
    rawText: 'Built relational schemas with MySQL and SQL.',
    technicalSkills: ['MySQL', 'SQL'],
  });
  const rdbmsEval = evaluateSkillEvidence(mysqlResume, 'Relational Database Management');
  assert.equal(rdbmsEval.classification, 'Contextual Equivalent');
  assert.equal(rdbmsEval.resumeEvidenceTerm, 'MySQL');

  const sbertResume = makeMinimalResume({
    rawText: 'Built document search using Sentence Transformers.',
    technicalSkills: ['Sentence Transformers'],
  });
  const semSearchEval = evaluateSkillEvidence(sbertResume, 'Semantic Search');
  assert.equal(semSearchEval.classification, 'Contextual Equivalent');
});

test('TEST CASE 6: Project Evidence distinguishes Listed but Not Demonstrated (TensorFlow) from Exact/Alias Project Matches (Python, NLP, Scikit-learn, PDFPlumber, React.js -> React)', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');
  const jd = parseJobDescriptionDeterministic('AI/ML Engineer', AI_ML_JD);
  const match = matchResumeToJob(resume, jd, AI_ML_JD, DEFAULT_SETTINGS);

  const tfEval = match.requirementEvaluations?.find((e) => e.normalized === 'TensorFlow');
  assert.ok(tfEval);
  assert.equal(tfEval.classification, 'Listed but Not Demonstrated');
  assert.ok(match.listedNotDemonstratedSkills?.includes('TensorFlow'));

  const nlpEval = match.requirementEvaluations?.find((e) => e.normalized === 'NLP');
  assert.ok(nlpEval);
  assert.ok(nlpEval.classification === 'Exact Match' || nlpEval.classification === 'Alias Match');
  assert.equal(nlpEval.demonstratedInProjects, true);

  // Full form without parenthetical acronym -> Alias Match against "NLP" in resume
  const nlpFullEval = evaluateSkillEvidence(resume, 'Natural Language Processing');
  assert.equal(nlpFullEval.classification, 'Alias Match');
  assert.equal(nlpFullEval.demonstratedInProjects, true);

  const pythonEval = match.requirementEvaluations?.find((e) => e.normalized === 'Python');
  assert.ok(pythonEval);
  assert.equal(pythonEval.classification, 'Exact Match');
  assert.equal(pythonEval.demonstratedInProjects, true);

  const sklearnEval = evaluateSkillEvidence(resume, 'Scikit-learn');
  assert.equal(sklearnEval.classification, 'Exact Match');
  assert.equal(sklearnEval.demonstratedInProjects, true);

  const pdfPlumberEval = evaluateSkillEvidence(resume, 'PDFPlumber');
  assert.equal(pdfPlumberEval.classification, 'Exact Match');
  assert.equal(pdfPlumberEval.demonstratedInProjects, true);

  // React.js in resume vs React in JD -> Alias Match (when resume uses React.js without bare "React")
  const reactJsResume = makeMinimalResume({
    rawText: 'Technical Skills: React.js\nProjects:\nDashboard UI | React.js\n• Built UI using React.js.',
    technicalSkills: ['React'],
    projects: [
      {
        name: 'Dashboard UI',
        duration: '',
        description: 'React.js frontend',
        bullets: ['Built UI using React.js.'],
        technologies: ['React'],
        hasMetrics: false,
      },
    ],
  });
  const reactEval = evaluateSkillEvidence(reactJsResume, 'React');
  assert.equal(reactEval.classification, 'Alias Match');
  assert.equal(reactEval.resumeEvidenceTerm, 'React.js');
});

test('TEST CASE 7: Experience extraction counts exact 3 internships, never counts projects as internships, and normalizes role titles', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');

  assert.equal(resume.internships.length, 3);
  assert.equal(resume.workExperience.length, 0);
  assert.equal(resume.projects.length, 2);
  assert.equal(resume.internships[0].organization, 'Eagle-HiTech Softclou');
  assert.equal(resume.internships[0].title, 'AI & DS Intern');
  assert.equal(resume.internships[1].organization, 'Edunet Foundation & AICTE');
  assert.equal(resume.internships[1].title, 'Front End Web Development Intern');
  assert.equal(resume.internships[2].organization, 'CodeBind Technologies');
  assert.equal(resume.internships[2].title, 'Web Development Intern');

  // Role title & bullet relevance evaluation ("Frontend Development Experience" vs "Front End Web Development Intern")
  const feJd = parseJobDescriptionDeterministic(
    'Frontend Developer',
    'Required: Frontend Development Experience, React, REST API'
  );
  const expEval = evaluateExperienceRelevance(
    resume,
    feJd,
    'Frontend Development Experience with React',
    100,
    80
  );
  const feRole = expEval.roleEvaluations.find((r) =>
    r.title.includes('Front End Web Development Intern')
  );
  assert.ok(feRole);
  assert.equal(feRole.normalizedRoleFamily, 'Frontend Web Development');
  assert.ok(feRole.relevanceScore >= 60);
});

test('TEST CASE 8: Related-but-Not-Equivalent & False-Positive Prevention', () => {
  // Related but Not Equivalent pairs
  assert.equal(compareSkillConcepts('TensorFlow', 'PyTorch').classification, 'Related but Not Equivalent');
  assert.equal(compareSkillConcepts('PyTorch', 'TensorFlow').classification, 'Related but Not Equivalent');
  assert.equal(compareSkillConcepts('MySQL', 'PostgreSQL').classification, 'Related but Not Equivalent');
  assert.equal(compareSkillConcepts('PostgreSQL', 'MySQL').classification, 'Related but Not Equivalent');
  assert.equal(compareSkillConcepts('React', 'Angular').classification, 'Related but Not Equivalent');
  assert.equal(compareSkillConcepts('AWS', 'GCP').classification, 'Related but Not Equivalent');

  // False-positive rejections (MUST be Missing / non-equivalent)
  assert.equal(compareSkillConcepts('AI', 'Machine Learning').classification, 'Missing');
  assert.equal(compareSkillConcepts('Python', 'Data Science').classification, 'Missing');
  assert.equal(compareSkillConcepts('Java', 'JavaScript').classification, 'Missing');
  assert.equal(compareSkillConcepts('JavaScript', 'Java').classification, 'Missing');
  assert.equal(compareSkillConcepts('HTML', 'React').classification, 'Missing');
  assert.equal(compareSkillConcepts('MySQL', 'MongoDB').classification, 'Missing');

  // Contextual negative regex guards inside full resume evaluation
  const noisyResume = makeMinimalResume({
    rawText:
      'Used TF-IDF for ranking, traversed binary tree node structures, and please attach my CV. Familiar with JavaScript.',
  });
  assert.equal(evaluateSkillEvidence(noisyResume, 'TensorFlow').classification, 'Missing');
  assert.equal(evaluateSkillEvidence(noisyResume, 'Node.js').classification, 'Missing');
  assert.equal(evaluateSkillEvidence(noisyResume, 'Computer Vision').classification, 'Missing');
  assert.equal(evaluateSkillEvidence(noisyResume, 'Java').classification, 'Missing');
});

test('TEST CASE 9: Certification equivalence normalization (Salesforce Certified Platform Developer <-> Salesforce Platform Developer certification)', () => {
  assert.equal(
    isCertificationEquivalent(
      'Salesforce Certified Platform Developer',
      'Salesforce Platform Developer certification'
    ),
    true
  );
  assert.equal(
    isCertificationEquivalent(
      'AWS Certified Solutions Architect',
      'Amazon Web Services Solutions Architect certification'
    ),
    true
  );
  assert.equal(
    isCertificationEquivalent(
      'Salesforce Certified Administrator',
      'Salesforce Platform Developer certification'
    ),
    false
  );

  const certResume = makeMinimalResume({
    certifications: ['Salesforce Certified Platform Developer'],
  });
  const certEval = evaluateCertificationMatch(certResume, [
    'Salesforce Platform Developer certification',
  ]);
  assert.equal(certEval.matchedCertifications.length, 1);
  assert.equal(certEval.missingCertifications.length, 0);
  assert.equal(certEval.certificationScore, 100);
});

test('TEST CASE 10: Duplicate counting prevention & Context Isolation (AI/ML -> Chartered Accountant)', () => {
  // Duplicate aliases in JD ("RAG, Retrieval-Augmented Generation, React, React.js, JS, JavaScript") count once per canonicalId
  const dupJdText = `
    Job Title: Software Engineer
    Mandatory Skills:
    - RAG
    - Retrieval-Augmented Generation
    - React
    - React.js
    - JS
    - JavaScript
  `;
  const dupResume = makeMinimalResume({
    rawText: 'Projects:\nRAG Chat App | Retrieval-Augmented Generation, React, JavaScript\n• Built RAG pipeline with React and JavaScript.',
    technicalSkills: ['Retrieval-Augmented Generation', 'React', 'JavaScript'],
    projects: [
      {
        name: 'RAG Chat App',
        duration: '',
        description: 'RAG pipeline with React and JavaScript',
        bullets: ['Built RAG pipeline with React and JavaScript.'],
        technologies: ['Retrieval-Augmented Generation', 'React', 'JavaScript'],
        hasMetrics: false,
      },
    ],
  });
  const dupParsedJd = parseJobDescriptionDeterministic('Software Engineer', dupJdText);
  const dupMatch = matchResumeToJob(dupResume, dupParsedJd, dupJdText, DEFAULT_SETTINGS);
  assert.equal(dupMatch.mandatorySkills.length, 3);
  assert.equal(dupMatch.matchedSkills.length, 3);
  assert.equal(dupMatch.mandatorySkillCoverage, 100);

  // Context isolation: AI/ML -> Chartered Accountant
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');
  const ats = evaluateAtsScore(resume, DEFAULT_SETTINGS);
  const auth = analyzeResumeAuthenticity(resume, DEFAULT_SETTINGS);

  const aiJd = extractStructuredJdDeterministic('AI/ML Engineer', AI_ML_JD);
  const aiMatch = matchResumeToJob(resume, aiJd, AI_ML_JD, DEFAULT_SETTINGS);
  const aiCareer = generateCareerIntelligence(resume, ats, auth, aiMatch, DEFAULT_SETTINGS);
  assert.ok(aiCareer.skillInventoryAnalysis?.skillsListedNotDemonstrated.includes('TensorFlow'));

  const caJd = extractStructuredJdDeterministic(
    'Chartered Accountant – Taxation & Financial Auditing',
    CHARTERED_ACCOUNTANT_JD
  );
  const caMatch = matchResumeToJob(resume, caJd, CHARTERED_ACCOUNTANT_JD, DEFAULT_SETTINGS);
  const caCareer = generateCareerIntelligence(resume, ats, auth, caMatch, DEFAULT_SETTINGS);

  assert.equal(caMatch.jobTitle, 'Chartered Accountant – Taxation & Financial Auditing');
  assert.equal(caMatch.mandatoryEligibilityMet, false);
  assert.ok(caMatch.jobMatchScore <= 18);
  assert.deepEqual(
    caMatch.categoryComparison.map((c) => c.category).sort(),
    ['Accounting', 'Accounting Software', 'Auditing', 'Financial Reporting', 'Regulatory Compliance', 'Taxation'].sort()
  );

  const caMatchSerialized = JSON.stringify(caMatch).toLowerCase();
  assert.ok(!caMatchSerialized.includes('ai/ml engineer'));
  assert.ok(!caMatchSerialized.includes('tensorflow'));
  assert.ok(!caMatchSerialized.includes('fastapi'));

  const caGuidanceSerialized = JSON.stringify({
    profileSummary: caCareer.profileSummary,
    skillsToLearnNext: caCareer.skillsToLearnNext,
    recommendedProjects: caCareer.recommendedProjects,
    roadmap: caCareer.roadmap,
  }).toLowerCase();
  assert.ok(!caGuidanceSerialized.includes('ai/ml engineer'));
  assert.ok(!caGuidanceSerialized.includes('tensorflow'));
  assert.ok(!caGuidanceSerialized.includes('fastapi'));
  assert.ok(caCareer.skillInventoryAnalysis?.irrelevantSkillsToTargetRole.includes('FastAPI'));
  assert.ok(caCareer.skillInventoryAnalysis?.skillsToLearn.includes('GST Compliance & Filings'));
});

test('TEST CASE 11: Automated Bidirectional Regression Suite across ALL SKILL_TAXONOMY aliases', () => {
  let totalAliasPairsTested = 0;

  for (const def of SKILL_TAXONOMY) {
    assert.ok(def.canonicalId.length > 0, `Missing canonicalId for ${def.canonical}`);
    assert.equal(normalizeSkillCanonical(def.canonical), def.canonical);
    assert.equal(getCanonicalId(def.canonical), def.canonicalId);

    for (const alias of def.aliases) {
      // Direction 1: Alias in Resume, Canonical in JD
      const forward = compareSkillConcepts(alias, def.canonical);
      assert.ok(
        forward.classification === 'Exact Match' || forward.classification === 'Alias Match',
        `Expected Exact/Alias Match for resume="${alias}" -> jd="${def.canonical}", got ${forward.classification}`
      );
      assert.equal(forward.canonicalId, def.canonicalId);

      // Direction 2: Canonical in Resume, Alias in JD
      const reverse = compareSkillConcepts(def.canonical, alias);
      assert.ok(
        reverse.classification === 'Exact Match' || reverse.classification === 'Alias Match',
        `Expected Exact/Alias Match for resume="${def.canonical}" -> jd="${alias}", got ${reverse.classification}`
      );
      assert.equal(reverse.canonicalId, def.canonicalId);

      totalAliasPairsTested += 2;
    }
  }

  assert.ok(totalAliasPairsTested >= 400, `Expected >=400 bidirectional alias tests, ran ${totalAliasPairsTested}`);
});

test('TEST CASE 12: Transferable soft skills deduplicate alias variants cleanly', () => {
  const resume = parseResumeText(USER_AI_RESUME, 'shrinidhi_resume.pdf', 'pdf');
  const jd = parseJobDescriptionDeterministic(
    'AI Engineer',
    `
    Requirements:
    - Python and Machine Learning
    - Strong problem solving, problem-solving, critical thinking, teamwork, team collaboration, and collaboration skills.
    `
  );
  jd.transferableSoftSkills = [
    'Problem Solving',
    'problem solving',
    'problem-solving',
    'critical thinking',
    'Team Collaboration',
    'teamwork',
    'collaboration',
  ];

  const matchSummary = matchSkillsForJob(resume, jd, DEFAULT_SETTINGS);
  const transferableNames = matchSummary.transferableSkills.map((t) => t.skill);
  assert.equal(
    new Set(transferableNames).size,
    transferableNames.length,
    `Expected unique transferableSkills, got duplicates: ${transferableNames.join(', ')}`
  );
  assert.equal(
    transferableNames.filter((s) => s === 'Problem Solving').length <= 1,
    true
  );
  assert.equal(
    transferableNames.filter((s) => s === 'Team Collaboration').length <= 1,
    true
  );
});

test('TEST CASE 13: Gemini client omits Vertex location params and formats API errors cleanly', () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key-placeholder';
  try {
    const client = getGeminiClient();
    assert.ok(client);
    assert.equal(client.vertexai, false);
  } finally {
    if (prevKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = prevKey;
    }
  }

  const locErr = formatGeminiError(
    new Error(
      'got status: 400 Bad Request. {"error":{"code":400,"message":"User location is not supported for the API use.","status":"FAILED_PRECONDITION"}}'
    )
  );
  assert.ok(locErr instanceof GeminiApiError);
  assert.equal(locErr.statusCode, 400);
  assert.equal(locErr.code, 'FAILED_PRECONDITION');
  assert.ok(locErr.message.includes('User location is not supported'));
  assert.ok(locErr.message.includes('supported region'));

  const keyErr = formatGeminiError(
    new Error(
      '{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"API_KEY_INVALID"}}'
    )
  );
  assert.equal(keyErr.statusCode, 401);
  assert.equal(keyErr.code, 'API_KEY_INVALID');

  const rateErr = formatGeminiError(
    new Error(
      '{"error":{"code":429,"message":"Resource exhausted","status":"RESOURCE_EXHAUSTED"}}'
    )
  );
  assert.equal(rateErr.statusCode, 429);
  assert.equal(rateErr.code, 'RESOURCE_EXHAUSTED');
});

