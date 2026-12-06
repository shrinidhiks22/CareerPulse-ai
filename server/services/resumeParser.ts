import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import type {
  EducationEntry,
  ExperienceEntry,
  ParsedResume,
  PersonalInfo,
  ProjectEntry,
  ResumeDiagnostics,
} from '../../src/types/analysis.ts';
import {
  extractEducationYearsAndStatus,
  parseStructuredEducation,
} from './educationMatcher.ts';
import { extractExperienceEntries } from './experienceExtractor.ts';
import { extractStructuredResumeWithGemini } from './geminiExtractor.ts';
import { extractSkillsFromText } from './skillNormalizer.ts';

const SECTION_PATTERNS: Array<{ key: string; patterns: RegExp[] }> = [
  {
    key: 'summary',
    patterns: [
      /^(professional\s+summary|career\s+summary|summary|profile|about\s+me|objective|career\s+objective)$/i,
    ],
  },
  {
    key: 'education',
    patterns: [/^(education|academic\s+background|qualifications|academic\s+qualifications)$/i],
  },
  {
    key: 'skills',
    patterns: [
      /^(skills|technical\s+skills|core\s+competencies|technologies|tech\s+stack|skills\s*&\s*tools)$/i,
    ],
  },
  {
    key: 'internships',
    patterns: [
      /^(internships?|internship\s+experience|industrial\s+training|internship\s+&\s+training)$/i,
    ],
  },
  {
    key: 'experience',
    patterns: [
      /^(experience|work\s+experience|professional\s+experience|employment\s+history|career\s+history|work\s+experience\s*&\s*internships?)$/i,
    ],
  },
  {
    key: 'projects',
    patterns: [
      /^(projects?|academic\s+projects|personal\s+projects|key\s+projects|selected\s+projects)$/i,
    ],
  },
  {
    key: 'certifications',
    patterns: [/^(certifications?|licenses?\s*&\s*certifications?|courses?\s*&\s*certifications?)$/i],
  },
  {
    key: 'achievements',
    patterns: [/^(achievements?|awards|honors|accomplishments|extracurriculars?)$/i],
  },
];

const WEAK_ACTION_VERBS = [
  'worked',
  'helped',
  'assisted',
  'responsible',
  'did',
  'made',
  'handled',
  'participated',
  'involved',
  'tried',
  'used',
];

const STRONG_VERB_ALTERNATIVES: Record<string, string[]> = {
  worked: ['Engineered', 'Architected', 'Implemented', 'Delivered'],
  helped: ['Collaborated', 'Facilitated', 'Accelerated', 'Enabled'],
  assisted: ['Supported', 'Coordinated', 'Streamlined', 'Partnered'],
  responsible: ['Spearheaded', 'Owned', 'Directed', 'Managed'],
  did: ['Executed', 'Completed', 'Delivered', 'Produced'],
  made: ['Built', 'Designed', 'Created', 'Developed'],
  handled: ['Orchestrated', 'Resolved', 'Administered', 'Operated'],
  participated: ['Contributed', 'Co-developed', 'Collaborated'],
  involved: ['Contributed to', 'Drove', 'Engineered'],
  tried: ['Evaluated', 'Prototyped', 'Experimented with'],
  used: ['Leveraged', 'Utilized', 'Integrated', 'Deployed'],
};

const COMMON_SPELLING_CORRECTIONS: Record<string, string> = {
  recieve: 'receive',
  seperate: 'separate',
  occured: 'occurred',
  definately: 'definitely',
  managment: 'management',
  developement: 'development',
  experiance: 'experience',
  acheivement: 'achievement',
  responsibilites: 'responsibilities',
  langauge: 'language',
  enviroment: 'environment',
  performace: 'performance',
  algoritm: 'algorithm',
  databse: 'database',
  framewrok: 'framework',
  implimented: 'implemented',
  optmized: 'optimized',
  collabrated: 'collaborated',
  artifical: 'artificial',
  intelligance: 'intelligence',
  proficienty: 'proficiency',
  certficate: 'certificate',
  bachelors: "bachelor's",
  masters: "master's",
};

const BULLET_PREFIX_REGEX = /^[•\-–—*▪►◦‣∙●○■□]\s*/;

export async function extractRawTextFromBuffer(
  buffer: Buffer,
  fileName: string
): Promise<{ text: string; fileType: 'pdf' | 'docx' | 'txt' }> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith('.pdf')) {
    const header = buffer.subarray(0, 5).toString('ascii');
    if (!header.startsWith('%PDF-')) {
      throw new Error('Invalid PDF file signature. Please upload a genuine, uncorrupted PDF.');
    }
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      const text = (result.text ?? '').trim();
      if (text.length < 40) {
        throw new Error(
          'Could not extract readable text from this PDF. It may be a scanned image-only PDF without embedded text.'
        );
      }
      return { text, fileType: 'pdf' };
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  if (lower.endsWith('.docx')) {
    if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
      throw new Error('Invalid DOCX archive header. Please upload a valid .docx document.');
    }
    const result = await mammoth.extractRawText({ buffer });
    const text = (result.value ?? '').trim();
    if (text.length < 40) {
      throw new Error('DOCX file appears empty or contains no readable resume text.');
    }
    return { text, fileType: 'docx' };
  }

  if (lower.endsWith('.txt')) {
    const text = buffer.toString('utf8').trim();
    if (text.length < 40) {
      throw new Error('Text resume is too short to analyze.');
    }
    return { text, fileType: 'txt' };
  }

  throw new Error('Unsupported file format. Please upload a PDF (.pdf) or Word (.docx) file.');
}

function normalizeSectionHeading(line: string): string | null {
  const cleaned = line
    .replace(/[:\-–—|_•*#]+$/g, '')
    .replace(/^[:\-–—|_•*#]+\s*/g, '')
    .trim();

  if (cleaned.length < 3 || cleaned.length > 52) {
    return null;
  }

  for (const def of SECTION_PATTERNS) {
    if (def.patterns.some((p) => p.test(cleaned))) {
      return def.key;
    }
  }
  return null;
}

function segmentSections(lines: string[]): {
  headerLines: string[];
  sections: Record<string, string[]>;
} {
  const headerLines: string[] = [];
  const sections: Record<string, string[]> = {};
  let currentSection: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const detected = normalizeSectionHeading(trimmed);
    if (detected) {
      currentSection = detected;
      if (!sections[currentSection]) {
        sections[currentSection] = [];
      }
      continue;
    }

    if (!currentSection) {
      headerLines.push(trimmed);
    } else {
      sections[currentSection].push(trimmed);
    }
  }

  return { headerLines, sections };
}

function extractPersonalInfo(headerLines: string[], fullText: string): PersonalInfo {
  const emailMatch = fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = fullText.match(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/
  );
  const linkedinMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  const portfolioMatch = fullText.match(
    /https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s,)]*)?/i
  );

  let fullName = 'Candidate';
  for (const line of headerLines.slice(0, 5)) {
    const hasContact =
      line.includes('@') ||
      /linkedin\.com|github\.com|http/i.test(line) ||
      /\d{4,}/.test(line);
    if (!hasContact && line.split(/\s+/).length >= 2 && line.split(/\s+/).length <= 5 && line.length <= 45) {
      fullName = line.replace(/[|•]/g, '').trim();
      break;
    }
  }

  let location = '';
  for (const line of headerLines.slice(0, 6)) {
    const locMatch = line.match(
      /\b([A-Z][a-zA-Z\s]{2,20},\s*(?:[A-Z]{2}|India|USA|UK|Canada|Germany|Singapore|Australia|Remote))\b/
    );
    if (locMatch) {
      location = locMatch[1].trim();
      break;
    }
  }

  return {
    fullName,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    location,
    linkedin: linkedinMatch ? linkedinMatch[0] : '',
    github: githubMatch ? githubMatch[0] : '',
    portfolio: portfolioMatch ? portfolioMatch[0] : '',
  };
}

export function parseEducation(lines: string[]): EducationEntry[] {
  return parseStructuredEducation(lines);
}

export function parseExperienceBlock(
  lines: string[],
  defaultType: 'work' | 'internship'
): ExperienceEntry[] {
  return extractExperienceEntries(lines, defaultType);
}

function parseProjects(lines: string[]): ProjectEntry[] {
  if (lines.length === 0) return [];
  const projects: ProjectEntry[] = [];
  let current: ProjectEntry | null = null;

  for (const line of lines) {
    const isBullet = BULLET_PREFIX_REGEX.test(line);
    const cleanLine = line.replace(BULLET_PREFIX_REGEX, '').trim();
    const prevBullet =
      current && current.bullets.length > 0
        ? current.bullets[current.bullets.length - 1]
        : '';
    const isWrappedContinuation =
      !isBullet &&
      Boolean(current) &&
      (/^[a-z]/.test(cleanLine) ||
        (prevBullet.length > 0 &&
          !/[.!?]$/.test(prevBullet) &&
          !/[|:]/.test(cleanLine) &&
          !/^\d+[.)]\s/.test(cleanLine)));

    if (isWrappedContinuation && current && current.bullets.length > 0) {
      current.bullets[current.bullets.length - 1] = `${prevBullet} ${cleanLine}`.trim();
      continue;
    }

    const looksLikeProjectHeader =
      !isBullet &&
      cleanLine.length > 2 &&
      cleanLine.length <= 100 &&
      !/^[a-z]/.test(cleanLine) &&
      (!current || /[|:]/.test(cleanLine) || (current.bullets.length >= 1 && !/\.$/.test(cleanLine)));

    if (looksLikeProjectHeader && (!current || current.bullets.length >= 1 || /\|/.test(cleanLine))) {
      if (current) projects.push(current);
      const [namePart, ...rest] = cleanLine.split(/\s*\|\s*/);
      current = {
        name: namePart.replace(/[:\-–—]+$/, '').trim(),
        duration: '',
        description: rest.join(' | '),
        bullets: [],
        technologies: [],
        hasMetrics: false,
      };
    } else if (current) {
      if (cleanLine.length > 6) {
        current.bullets.push(cleanLine);
      }
    } else if (cleanLine.length > 6) {
      current = {
        name: 'Academic / Technical Project',
        duration: '',
        description: cleanLine,
        bullets: [cleanLine],
        technologies: [],
        hasMetrics: false,
      };
    }
  }

  if (current) projects.push(current);

  for (const proj of projects) {
    const combined = `${proj.name} ${proj.description} ${proj.bullets.join(' ')}`;
    proj.technologies = extractSkillsFromText(combined).technicalSkills;
    proj.hasMetrics = /\d+%|\$\d+|\d+\+|\d+x|\b\d{2,}\s*(?:users|requests|ms|seconds|rows|records|accuracy)\b/i.test(
      combined
    );
    if (!proj.description && proj.bullets.length > 0) {
      proj.description = proj.bullets[0];
    }
  }

  return projects;
}

function parseListItems(lines: string[]): string[] {
  return lines
    .map((l) => l.replace(BULLET_PREFIX_REGEX, '').trim())
    .filter((l) => l.length > 3);
}

function inferPrimaryDomain(skills: string[], rawText: string): string {
  const meta = extractSkillsFromText(rawText);
  let itCount = 0;
  let finCount = 0;
  for (const s of skills) {
    const d = meta.skillDomains[s];
    if (d === 'software_it') itCount++;
    if (d === 'finance_accounting') finCount++;
  }
  if (finCount > itCount && finCount >= 2) return 'Accounting & Finance';
  if (itCount >= 2) return 'Information Technology & Software';
  return 'General Professional Profile';
}

function computeDiagnostics(
  rawText: string,
  sections: Record<string, string[]>,
  personalInfo: PersonalInfo,
  technicalSkills: string[],
  internships: ExperienceEntry[],
  workExperience: ExperienceEntry[],
  projects: ProjectEntry[]
): ResumeDiagnostics {
  const missingSections: string[] = [];
  if (!sections.summary || sections.summary.length === 0) missingSections.push('Professional Summary');
  if (!sections.education || sections.education.length === 0) missingSections.push('Education');
  if (!sections.skills || sections.skills.length === 0) missingSections.push('Technical Skills');
  if (workExperience.length === 0 && internships.length === 0) {
    missingSections.push('Work Experience or Internships');
  }
  if (projects.length === 0) missingSections.push('Academic or Personal Projects');
  if (!personalInfo.github && !personalInfo.linkedin) {
    missingSections.push('Professional Profile Links (LinkedIn / GitHub)');
  }

  const weakDescriptions: Array<{ location: string; text: string; suggestion: string }> = [];
  const missingMeasurableAchievements: string[] = [];

  const allEntries: Array<{ location: string; bullets: string[] }> = [
    ...workExperience.map((e) => ({ location: `Work: ${e.title}`, bullets: e.bullets })),
    ...internships.map((e) => ({ location: `Internship: ${e.title}`, bullets: e.bullets })),
    ...projects.map((p) => ({ location: `Project: ${p.name}`, bullets: p.bullets })),
  ];

  const metricRegex = /\d+%|\$\d+|\d+x|\b\d{2,}\b/i;
  for (const entry of allEntries) {
    let entryHasMetric = false;
    for (const bullet of entry.bullets) {
      if (metricRegex.test(bullet)) {
        entryHasMetric = true;
      }
      if (bullet.split(/\s+/).length < 6) {
        weakDescriptions.push({
          location: entry.location,
          text: bullet,
          suggestion: 'Expand with specific implementation details, tools used, and measurable outcome.',
        });
      }
    }
    if (entry.bullets.length > 0 && !entryHasMetric) {
      missingMeasurableAchievements.push(entry.location);
    }
  }

  const trigramCounts = new Map<string, number>();
  const words = rawText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length - 2; i++) {
    const phrase = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
    if (phrase.length > 10) {
      trigramCounts.set(phrase, (trigramCounts.get(phrase) ?? 0) + 1);
    }
  }
  const repeatedContent = Array.from(trigramCounts.entries())
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([phrase, count]) => ({ phrase, count }));

  const grammarAndSpellingIssues: Array<{ token: string; suggestion: string; context: string }> = [];
  const lines = rawText.split(/\r?\n/);
  for (const [misspelled, correction] of Object.entries(COMMON_SPELLING_CORRECTIONS)) {
    const re = new RegExp(`\\b${misspelled}\\b`, 'i');
    const matchingLine = lines.find((l) => re.test(l));
    if (matchingLine) {
      grammarAndSpellingIssues.push({
        token: misspelled,
        suggestion: correction,
        context: matchingLine.trim().slice(0, 90),
      });
    }
  }

  const weakActionVerbs: Array<{ verb: string; count: number; alternatives: string[] }> = [];
  for (const verb of WEAK_ACTION_VERBS) {
    const re = new RegExp(`\\b${verb}\\b`, 'gi');
    const matches = rawText.match(re);
    if (matches && matches.length > 0) {
      weakActionVerbs.push({
        verb,
        count: matches.length,
        alternatives: STRONG_VERB_ALTERNATIVES[verb] ?? ['Developed', 'Implemented', 'Delivered'],
      });
    }
  }

  const evidenceText = [
    ...workExperience.flatMap((w) => [w.title, ...w.bullets]),
    ...internships.flatMap((i) => [i.title, ...i.bullets]),
    ...projects.flatMap((p) => [p.name, p.description, ...p.bullets]),
  ].join(' ');

  const evidencedSkills = new Set(extractSkillsFromText(evidenceText).technicalSkills);
  const skillsWithoutEvidence = technicalSkills.filter((skill) => !evidencedSkills.has(skill));

  return {
    missingSections,
    weakDescriptions: weakDescriptions.slice(0, 8),
    repeatedContent,
    grammarAndSpellingIssues,
    missingMeasurableAchievements: missingMeasurableAchievements.slice(0, 8),
    weakActionVerbs: weakActionVerbs.slice(0, 6),
    skillsWithoutEvidence,
  };
}

export function parseResumeText(
  rawText: string,
  fileName: string,
  fileType: 'pdf' | 'docx' | 'txt'
): ParsedResume {
  const cleanedText = rawText.replace(/\r\n/g, '\n').replace(/\t/g, ' ').trim();
  const lines = cleanedText.split('\n').map((l) => l.trim()).filter(Boolean);

  const { headerLines, sections } = segmentSections(lines);
  const personalInfo = extractPersonalInfo(headerLines, cleanedText);
  const summary = (sections.summary ?? []).join(' ').trim();
  const education = parseEducation(sections.education ?? []);

  const allWork = parseExperienceBlock(sections.experience ?? [], 'work');
  const explicitInternships = parseExperienceBlock(sections.internships ?? [], 'internship');
  const internships = [
    ...explicitInternships,
    ...allWork.filter((e) => e.type === 'internship'),
  ];
  const workExperience = allWork.filter((e) => e.type === 'work');

  const projects = parseProjects(sections.projects ?? []);
  const certifications = parseListItems(sections.certifications ?? []);
  const achievements = parseListItems(sections.achievements ?? []);

  const extracted = extractSkillsFromText(cleanedText);
  const wordCount = cleanedText.split(/\s+/).filter(Boolean).length;
  const pageEstimate = Math.max(1, Math.ceil(wordCount / 450));
  const primaryDomain = inferPrimaryDomain(extracted.technicalSkills, cleanedText);

  const diagnostics = computeDiagnostics(
    cleanedText,
    sections,
    personalInfo,
    extracted.technicalSkills,
    internships,
    workExperience,
    projects
  );

  return {
    fileName,
    fileType,
    wordCount,
    pageEstimate,
    rawText: cleanedText,
    personalInfo,
    summary,
    primaryDomain,
    education,
    technicalSkills: extracted.technicalSkills,
    softSkills: extracted.softSkills,
    internships,
    workExperience,
    projects,
    certifications,
    achievements,
    sectionsFound: Object.keys(sections),
    diagnostics,
  };
}

export async function parseResumeWithStructuredVerification(
  rawText: string,
  fileName: string,
  fileType: 'pdf' | 'docx' | 'txt'
): Promise<ParsedResume> {
  const base = parseResumeText(rawText, fileName, fileType);
  const structured = await extractStructuredResumeWithGemini(base.rawText);

  if (!structured) {
    return base;
  }

  // Enrich structured education with deterministic startYear/completionYear/status if missing
  const enrichedStructuredEdu = structured.education.map((e) => {
    const yearInfo = extractEducationYearsAndStatus(e.duration);
    return {
      ...e,
      specialization: e.specialization || e.field,
      field: e.field || e.specialization || '',
      startYear: e.startYear ?? yearInfo.startYear,
      completionYear: e.completionYear ?? yearInfo.completionYear,
      status: e.status && e.status !== 'Unknown' ? e.status : yearInfo.status,
    };
  });

  const education =
    enrichedStructuredEdu.length >= base.education.length && enrichedStructuredEdu.length > 0
      ? enrichedStructuredEdu
      : base.education;

  // Deterministic section parser is authoritative when it extracted explicit internship entries;
  // only fall back to Gemini internships if deterministic parser found 0.
  const internships =
    base.internships.length > 0 ? base.internships : structured.internships;
  const workExperience =
    base.workExperience.length > 0 ? base.workExperience : structured.workExperience;
  const certifications =
    structured.certifications.length > 0 ? structured.certifications : base.certifications;
  const primaryDomain = structured.primaryDomain || base.primaryDomain;

  const { sections } = segmentSections(
    base.rawText.split('\n').map((l) => l.trim()).filter(Boolean)
  );

  const diagnostics = computeDiagnostics(
    base.rawText,
    sections,
    base.personalInfo,
    base.technicalSkills,
    internships,
    workExperience,
    base.projects
  );

  return {
    ...base,
    primaryDomain,
    education,
    internships,
    workExperience,
    certifications,
    diagnostics,
  };
}
