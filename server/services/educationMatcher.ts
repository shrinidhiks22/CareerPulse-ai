import type {
  EducationEntry,
  EducationLevel,
  EducationStatus,
  LogicalOperator,
  ParsedResume,
  QualificationGroupMatch,
} from '../../src/types/analysis.ts';

export interface NormalizedQualification {
  degreeFamily: string;
  degreeDisplay: string;
  specializations: string[];
  isProfessionalQualification: boolean;
  professionalTag: string | null;
}

export interface QualificationRequirementGroup {
  groupId: string;
  label: string;
  operator: LogicalOperator;
  status: 'Mandatory' | 'Preferred' | 'Optional';
  options: string[];
}

const SPECIALIZATION_SYNONYMS: Array<{ canonical: string; patterns: RegExp[] }> = [
  {
    canonical: 'Information Technology',
    patterns: [
      /\binformation\s+technology\b/i,
      /\binfo\s+tech\b/i,
      /\b(?:in|of|[-–—/,(])\s*it\b/i,
      /^it$/i,
      /\bb\.?tech\s*[-–—]?\s*it\b/i,
      /\bb\.?e\.?\s*[-–—]?\s*it\b/i,
    ],
  },
  {
    canonical: 'Computer Science',
    patterns: [
      /\bcomputer\s+science(?:\s*(?:&|and)\s*engineering)?\b/i,
      /\bcse\b/i,
      /\bcs\b/i,
      /\bcomp(?:uter)?\s+eng(?:ineering)?\b/i,
    ],
  },
  {
    canonical: 'Artificial Intelligence',
    patterns: [
      /\bartificial\s+intelligence(?:\s*(?:&|and)\s*(?:machine\s+learning|data\s+science))?\b/i,
      /\bai\s*(?:&|and)\s*ml\b/i,
      /\bai\s*(?:&|and)\s*ds\b/i,
      /\baiml\b/i,
      /\baids\b/i,
      /\bai\b/i,
    ],
  },
  {
    canonical: 'Machine Learning',
    patterns: [/\bmachine\s+learning\b/i, /\bai\s*(?:&|and)\s*ml\b/i, /\baiml\b/i],
  },
  {
    canonical: 'Data Science',
    patterns: [/\bdata\s+science\b/i, /\bai\s*(?:&|and)\s*ds\b/i, /\baids\b/i],
  },
  {
    canonical: 'Software Engineering',
    patterns: [/\bsoftware\s+engineering\b/i],
  },
  {
    canonical: 'Electronics & Communication',
    patterns: [
      /\belectronics(?:\s*(?:&|and)\s*communication(?:\s+engineering)?)?\b/i,
      /\bece\b/i,
    ],
  },
  {
    canonical: 'Electrical Engineering',
    patterns: [/\belectrical(?:\s*(?:&|and)\s*electronics)?\b/i, /\beee\b/i],
  },
  {
    canonical: 'Mechanical Engineering',
    patterns: [/\bmechanical(?:\s+engineering)?\b/i],
  },
  {
    canonical: 'Civil Engineering',
    patterns: [/\bcivil(?:\s+engineering)?\b/i],
  },
  {
    canonical: 'Commerce / Accounting',
    patterns: [/\bcommerce\b/i, /\baccounting\b/i, /\bfinance\b/i, /\bb\.?com\b/i, /\bm\.?com\b/i],
  },
];

export function normalizeEducationText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/[()]/g, ' ')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractSpecializations(text: string): string[] {
  const norm = normalizeEducationText(text);
  const found: string[] = [];
  for (const spec of SPECIALIZATION_SYNONYMS) {
    if (spec.patterns.some((re) => re.test(norm) || re.test(text))) {
      if (!found.includes(spec.canonical)) {
        found.push(spec.canonical);
      }
    }
  }
  return found;
}

export function normalizeQualificationPhrase(raw: string): NormalizedQualification {
  const norm = normalizeEducationText(raw);

  // Check professional qualifications first (never equivalent to academic engineering degrees)
  if (
    /\b(chartered\s+accountant|icai|ca\s+final|ca\s+inter)\b/i.test(norm) ||
    /\bca\b/i.test(norm.replace(/b\.?c\.?a/g, '').replace(/m\.?c\.?a/g, ''))
  ) {
    return {
      degreeFamily: 'professional_ca',
      degreeDisplay: 'Chartered Accountant (ICAI)',
      specializations: ['Accounting', 'Taxation', 'Auditing'],
      isProfessionalQualification: true,
      professionalTag: 'Chartered Accountant (ICAI)',
    };
  }
  if (/\b(cpa|acca|cfa)\b/i.test(norm)) {
    const match = norm.match(/\b(cpa|acca|cfa)\b/i);
    return {
      degreeFamily: `professional_${match?.[1].toLowerCase() ?? 'finance'}`,
      degreeDisplay: (match?.[1] ?? 'Finance').toUpperCase(),
      specializations: ['Finance', 'Accounting'],
      isProfessionalQualification: true,
      professionalTag: (match?.[1] ?? 'CPA').toUpperCase(),
    };
  }

  let degreeFamily = 'other';
  let degreeDisplay = raw.trim();

  if (
    /\b(b\.?\s*tech|bachelor\s+of\s+technology|b\.?\s*e\.?|bachelor\s+of\s+engineering)\b/i.test(
      norm
    )
  ) {
    degreeFamily = 'bachelor_engineering';
    degreeDisplay = 'B.E / B.Tech';
  } else if (/\b(b\.?\s*sc|bachelor\s+of\s+science)\b/i.test(norm)) {
    degreeFamily = 'bachelor_science';
    degreeDisplay = 'B.Sc';
  } else if (/\b(b\.?\s*c\.?\s*a|bachelor\s+of\s+computer\s+applications)\b/i.test(norm)) {
    degreeFamily = 'bachelor_ca_comp';
    degreeDisplay = 'BCA';
  } else if (/\b(b\.?\s*com|bachelor\s+of\s+commerce)\b/i.test(norm)) {
    degreeFamily = 'bachelor_commerce';
    degreeDisplay = 'B.Com';
  } else if (
    /\b(m\.?\s*tech|master\s+of\s+technology|m\.?\s*e\.?|master\s+of\s+engineering)\b/i.test(norm)
  ) {
    degreeFamily = 'master_engineering';
    degreeDisplay = 'M.E / M.Tech';
  } else if (/\b(m\.?\s*sc|master\s+of\s+science)\b/i.test(norm)) {
    degreeFamily = 'master_science';
    degreeDisplay = 'M.Sc';
  } else if (/\b(m\.?\s*c\.?\s*a|master\s+of\s+computer\s+applications)\b/i.test(norm)) {
    degreeFamily = 'master_ca_comp';
    degreeDisplay = 'MCA';
  } else if (/\b(m\.?\s*com|master\s+of\s+commerce)\b/i.test(norm)) {
    degreeFamily = 'master_commerce';
    degreeDisplay = 'M.Com';
  } else if (/\b(mba|master\s+of\s+business\s+administration)\b/i.test(norm)) {
    degreeFamily = 'master_business';
    degreeDisplay = 'MBA';
  } else if (/\b(ph\.?\s*d|doctorate)\b/i.test(norm)) {
    degreeFamily = 'doctorate';
    degreeDisplay = 'Ph.D';
  } else if (/\b(bachelor'?s|undergraduate\s+degree|graduate\s+in)\b/i.test(norm)) {
    degreeFamily = 'bachelor_general';
    degreeDisplay = "Bachelor's Degree";
  } else if (/\b(master'?s|postgraduate\s+degree)\b/i.test(norm)) {
    degreeFamily = 'master_general';
    degreeDisplay = "Master's Degree";
  }

  const specializations = extractSpecializations(raw);
  return {
    degreeFamily,
    degreeDisplay,
    specializations,
    isProfessionalQualification: false,
    professionalTag: null,
  };
}

export function classifyEducationLevel(line: string): EducationLevel {
  if (
    /\b(10th|class\s*x\b|class\s*10|ssc|sslc|matric|secondary\s+school)\b/i.test(line) &&
    !/\b(12th|xii|senior|higher)\b/i.test(line)
  ) {
    return 'School (10th)';
  }
  if (
    /\b(12th|class\s*xii\b|class\s*12|hsc|intermediate|senior\s+secondary|higher\s+secondary|\+2)\b/i.test(
      line
    )
  ) {
    return 'Higher Secondary (12th)';
  }
  if (
    /\b(m\.?\s*tech|m\.?\s*e\.?|m\.?\s*s\.?|m\.?\s*sc|mba|m\.?\s*com|mca|master|ph\.?\s*d|doctorate)\b/i.test(
      line
    )
  ) {
    return 'Postgraduate Degree';
  }
  if (
    /\b(b\.?\s*tech|b\.?\s*e\.?|b\.?\s*s\.?|b\.?\s*sc|b\.?\s*com|bba|bca|bachelor)\b/i.test(line)
  ) {
    return 'Undergraduate Degree';
  }
  if (/\b(diploma|associate|polytechnic)\b/i.test(line)) {
    return 'Diploma / Associate';
  }
  return 'Other';
}

function extractCanonicalDegreeLabel(line: string): string {
  const norm = normalizeEducationText(line);
  if (/\b(b\.?\s*tech|bachelor\s+of\s+technology)\b/i.test(norm)) return 'B.Tech';
  if (/\b(b\.?\s*e\.?|bachelor\s+of\s+engineering)\b/i.test(norm)) return 'B.E.';
  if (/\b(b\.?\s*sc|bachelor\s+of\s+science)\b/i.test(norm)) return 'B.Sc';
  if (/\b(b\.?\s*com|bachelor\s+of\s+commerce)\b/i.test(norm)) return 'B.Com';
  if (/\b(b\.?\s*c\.?\s*a)\b/i.test(norm)) return 'BCA';
  if (/\b(m\.?\s*tech|master\s+of\s+technology)\b/i.test(norm)) return 'M.Tech';
  if (/\b(m\.?\s*sc|master\s+of\s+science)\b/i.test(norm)) return 'M.Sc';
  if (/\bmca\b/i.test(norm)) return 'MCA';
  if (/\bmba\b/i.test(norm)) return 'MBA';
  if (/\bm\.?\s*com\b/i.test(norm)) return 'M.Com';
  return line.trim();
}

export function extractEducationYearsAndStatus(
  text: string,
  referenceYear = new Date().getFullYear()
): {
  duration: string;
  startYear: number | null;
  completionYear: number | null;
  status: EducationStatus;
} {
  const rangeMatch = text.match(
    /\b((?:19|20)\d{2})\s*[-–—to]+\s*((?:19|20)\d{2}|Present|Current|Expected)\b/i
  );
  if (rangeMatch) {
    const startYear = Number.parseInt(rangeMatch[1], 10);
    const endRaw = rangeMatch[2];
    const isOngoingWord = /present|current|expected/i.test(endRaw);
    const completionYear = isOngoingWord ? null : Number.parseInt(endRaw, 10);
    let status: EducationStatus = 'Unknown';
    if (
      isOngoingWord ||
      /\b(pursuing|ongoing|expected)\b/i.test(text) ||
      (completionYear !== null && completionYear > referenceYear)
    ) {
      status = 'Pursuing';
    } else if (completionYear !== null && completionYear <= referenceYear) {
      status = 'Completed';
    }
    return {
      duration: `${rangeMatch[1]} - ${endRaw}`,
      startYear,
      completionYear,
      status,
    };
  }

  const singleYearMatch = text.match(/\b((?:19|20)\d{2})\b/);
  if (singleYearMatch) {
    const yr = Number.parseInt(singleYearMatch[1], 10);
    const status: EducationStatus =
      /\b(pursuing|ongoing|expected)\b/i.test(text) || yr > referenceYear
        ? 'Pursuing'
        : 'Completed';
    return {
      duration: singleYearMatch[1],
      startYear: null,
      completionYear: yr,
      status,
    };
  }

  return {
    duration: '',
    startYear: null,
    completionYear: null,
    status: /\b(pursuing|ongoing)\b/i.test(text) ? 'Pursuing' : 'Unknown',
  };
}

export function extractEducationSpecialization(line: string): string {
  const specs = extractSpecializations(line);
  return specs[0] ?? '';
}

export function parseStructuredEducation(lines: string[]): EducationEntry[] {
  if (lines.length === 0) return [];
  const entries: EducationEntry[] = [];
  const degreeOrSchoolRegex =
    /\b(10th|12th|Class\s*X\b|Class\s*XII\b|SSC|SSLC|HSC|Intermediate|Senior\s+Secondary|Higher\s+Secondary|Matriculation|B\.?\s*Tech|B\.?\s*E\.?|B\.?\s*S\.?|B\.?\s*Sc|B\.?\s*Com|BBA|BCA|M\.?\s*Tech|M\.?\s*S\.?|M\.?\s*Sc|M\.?\s*Com|MBA|MCA|Ph\.?\s*D|Bachelor|Master|Associate|Diploma)\b/i;
  const institutionRegex =
    /\b(university|institute|college|school|academy|vidyalaya|polytechnic|board|cbse|icse|matriculation)\b/i;

  let current: EducationEntry | null = null;
  for (const rawLine of lines) {
    const line = rawLine.replace(/^[•\-–—*▪►]\s*/, '').trim();
    if (!line) continue;

    if (/\b(aws certified|coursera|udemy|nptel|certificate in)\b/i.test(line)) {
      continue;
    }

    const gpaMatch = line.match(
      /(?:GPA|CGPA|Percentage|Score|Marks)\s*[:\-]?\s*([0-9.]+\s*(?:\/\s*[0-9.]+|%)?)|\b(\d{2}(?:\.\d+)?%)\b/i
    );
    const gpaVal = gpaMatch ? (gpaMatch[1] || gpaMatch[2] || '').trim() : '';
    const yearInfo = extractEducationYearsAndStatus(line);

    const hasDegreeOrSchool = degreeOrSchoolRegex.test(line);
    const hasInstitution = institutionRegex.test(line);

    if (hasDegreeOrSchool || hasInstitution) {
      const startsNewEntry =
        !current ||
        (hasDegreeOrSchool && current.degree !== '') ||
        (hasInstitution && current.institution !== '' && current.degree !== '');

      if (startsNewEntry) {
        if (current) entries.push(current);
        const level = hasDegreeOrSchool ? classifyEducationLevel(line) : 'Other';
        const spec = extractEducationSpecialization(line);
        const cleanInst = hasInstitution
          ? line
              .replace(degreeOrSchoolRegex, '')
              .replace(/^[,\s|–—-]+/, '')
              .trim() || line
          : '';
        current = {
          level,
          institution: hasInstitution
            ? line.includes('—') || line.includes('|') || line.includes(',')
              ? cleanInst
              : line
            : '',
          degree: hasDegreeOrSchool
            ? level === 'Undergraduate Degree' || level === 'Postgraduate Degree'
              ? extractCanonicalDegreeLabel(line)
              : line
            : '',
          field: spec,
          specialization: spec,
          duration: yearInfo.duration,
          startYear: yearInfo.startYear,
          completionYear: yearInfo.completionYear,
          status: yearInfo.status,
          gpa: gpaVal,
        };
      } else if (current) {
        if (!current.institution && hasInstitution) current.institution = line;
        if (!current.degree && hasDegreeOrSchool) {
          const level = classifyEducationLevel(line);
          current.level = level;
          current.degree =
            level === 'Undergraduate Degree' || level === 'Postgraduate Degree'
              ? extractCanonicalDegreeLabel(line)
              : line;
        }
        const spec = extractEducationSpecialization(line);
        if (!current.field && spec) {
          current.field = spec;
          current.specialization = spec;
        }
        if (!current.duration && yearInfo.duration) {
          current.duration = yearInfo.duration;
          current.startYear = yearInfo.startYear;
          current.completionYear = yearInfo.completionYear;
          current.status = yearInfo.status;
        }
        if (!current.gpa && gpaVal) current.gpa = gpaVal;
      }
    } else if (current) {
      const spec = extractEducationSpecialization(line);
      if (!current.field && spec) {
        current.field = spec;
        current.specialization = spec;
      }
      if (!current.duration && yearInfo.duration) {
        current.duration = yearInfo.duration;
        current.startYear = yearInfo.startYear;
        current.completionYear = yearInfo.completionYear;
        current.status = yearInfo.status;
      }
      if (!current.gpa && gpaVal) current.gpa = gpaVal;
    }
  }
  if (current) entries.push(current);

  return entries.slice(0, 8).map((e) => ({
    ...e,
    specialization: e.specialization || e.field,
    field: e.field || e.specialization || '',
    status: e.status ?? 'Unknown',
    startYear: e.startYear ?? null,
    completionYear: e.completionYear ?? null,
  }));
}

function degreeFamiliesCompatible(reqFamily: string, candFamily: string): boolean {
  if (reqFamily === candFamily) return true;
  // Bachelor's engineering vs general Bachelor's
  if (
    reqFamily === 'bachelor_general' &&
    ['bachelor_engineering', 'bachelor_science', 'bachelor_ca_comp', 'bachelor_commerce'].includes(
      candFamily
    )
  ) {
    return true;
  }
  if (
    reqFamily === 'master_general' &&
    ['master_engineering', 'master_science', 'master_ca_comp', 'master_commerce', 'master_business'].includes(
      candFamily
    )
  ) {
    return true;
  }
  // B.E/B.Tech in Computer Science / IT also accepts equivalent Bachelor's when specialization matches? Wait:
  // Only match exact engineering bachelor family or master engineering upgrading bachelor engineering if same field
  if (reqFamily === 'bachelor_engineering' && candFamily === 'master_engineering') {
    return true;
  }
  return false;
}

function doesSingleEducationMatchOption(
  entry: EducationEntry,
  certifications: string[],
  optionText: string
): { matched: boolean; evidence: string } {
  const reqNorm = normalizeQualificationPhrase(optionText);

  if (reqNorm.isProfessionalQualification) {
    const certHaystack = [
      ...certifications,
      entry.degree,
      entry.institution,
    ]
      .join(' ')
      .toLowerCase();

    if (reqNorm.degreeFamily === 'professional_ca') {
      const hasCa =
        /\b(chartered\s+accountant|icai|ca\s+final|ca\s+inter|aca|fca)\b/i.test(certHaystack);
      return {
        matched: hasCa,
        evidence: hasCa ? 'Chartered Accountant (ICAI) credential found' : '',
      };
    }

    const tag = (reqNorm.professionalTag ?? '').toLowerCase();
    const hasProf = tag.length > 0 && new RegExp(`\\b${tag}\\b`, 'i').test(certHaystack);
    return {
      matched: hasProf,
      evidence: hasProf ? `${reqNorm.professionalTag} credential found` : '',
    };
  }

  const candCombined = `${entry.degree} ${entry.specialization || entry.field}`;
  const candNorm = normalizeQualificationPhrase(candCombined);

  if (candNorm.isProfessionalQualification) {
    return { matched: false, evidence: '' };
  }

  const degreeOk =
    reqNorm.degreeFamily === 'other' ||
    degreeFamiliesCompatible(reqNorm.degreeFamily, candNorm.degreeFamily);

  if (!degreeOk) {
    return { matched: false, evidence: '' };
  }

  // If the JD option specifies specializations (e.g. Information Technology, Computer Science, AI),
  // verify at least one specialization matches!
  if (reqNorm.specializations.length > 0) {
    const candSpecs = new Set(
      [
        ...candNorm.specializations,
        ...extractSpecializations(entry.specialization || entry.field || entry.degree),
      ].map((s) => s.toLowerCase())
    );
    const specHit = reqNorm.specializations.find((s) => candSpecs.has(s.toLowerCase()));
    if (!specHit) {
      return { matched: false, evidence: '' };
    }
    const statusNote = entry.status && entry.status !== 'Unknown' ? ` [${entry.status}]` : '';
    return {
      matched: true,
      evidence: `${entry.degree}${entry.specialization || entry.field ? ` – ${entry.specialization || entry.field}` : ''}${statusNote}`,
    };
  }

  const statusNote = entry.status && entry.status !== 'Unknown' ? ` [${entry.status}]` : '';
  return {
    matched: true,
    evidence: `${entry.degree}${entry.specialization || entry.field ? ` – ${entry.specialization || entry.field}` : ''}${statusNote}`,
  };
}

/**
 * Evaluates a set of logical qualification requirement groups (`OR` / `AND` / `OPTIONAL`)
 * against structured resume education entries + certifications.
 */
export function evaluateQualificationGroups(
  resume: ParsedResume,
  groups: QualificationRequirementGroup[]
): {
  groupMatches: QualificationGroupMatch[];
  educationCompatibility: number;
  mandatoryQualificationsMet: boolean;
  educationAlignment: string;
  qualificationGapDetail: string;
} {
  const degreeSummary =
    resume.education
      .map(
        (e) =>
          `${e.degree}${e.specialization || e.field ? ` (${e.specialization || e.field})` : ''}${
            e.status && e.status !== 'Unknown' ? ` [${e.status}]` : ''
          }`
      )
      .join(', ') || 'No formal academic entries extracted';

  if (groups.length === 0) {
    return {
      groupMatches: [],
      educationCompatibility: resume.education.length > 0 ? 85 : 50,
      mandatoryQualificationsMet: true,
      educationAlignment: `Verified education: ${degreeSummary}`,
      qualificationGapDetail: 'No specific degree or qualification restrictions listed in the JD.',
    };
  }

  const groupMatches: QualificationGroupMatch[] = [];

  for (const group of groups) {
    if (group.operator === 'OR' || group.operator === 'OPTIONAL') {
      let matchedOption: string | null = null;
      let candidateEvidence = '';

      for (const opt of group.options) {
        // Check academic education entries
        for (const edu of resume.education) {
          const check = doesSingleEducationMatchOption(edu, resume.certifications, opt);
          if (check.matched) {
            matchedOption = opt;
            candidateEvidence = check.evidence;
            break;
          }
        }
        // Also check certifications directly if option is a professional qualification
        if (!matchedOption) {
          const dummyEntry: EducationEntry = {
            level: 'Other',
            institution: '',
            degree: '',
            field: '',
            duration: '',
            gpa: '',
          };
          const certCheck = doesSingleEducationMatchOption(
            dummyEntry,
            resume.certifications,
            opt
          );
          if (certCheck.matched) {
            matchedOption = opt;
            candidateEvidence = certCheck.evidence;
          }
        }
        if (matchedOption) break;
      }

      const isMatched = Boolean(matchedOption);
      groupMatches.push({
        groupId: group.groupId,
        label: group.label,
        operator: group.operator,
        status: group.status,
        matched: isMatched,
        matchedOption,
        candidateEvidence: candidateEvidence || degreeSummary,
        options: group.options,
        explanation: isMatched
          ? `MATCHED (${group.operator} group satisfied via "${matchedOption}" against candidate credential "${candidateEvidence}").`
          : `NOT MATCHED: None of [${group.options.join(' OR ')}] matched candidate background (${degreeSummary}).`,
      });
    } else {
      // AND operator: every option in the group must match
      const matchedOpts: string[] = [];
      const missingOpts: string[] = [];
      const evidences: string[] = [];

      for (const opt of group.options) {
        let hit = false;
        let hitEv = '';
        for (const edu of resume.education) {
          const check = doesSingleEducationMatchOption(edu, resume.certifications, opt);
          if (check.matched) {
            hit = true;
            hitEv = check.evidence;
            break;
          }
        }
        if (!hit) {
          const dummyEntry: EducationEntry = {
            level: 'Other',
            institution: '',
            degree: '',
            field: '',
            duration: '',
            gpa: '',
          };
          const certCheck = doesSingleEducationMatchOption(
            dummyEntry,
            resume.certifications,
            opt
          );
          if (certCheck.matched) {
            hit = true;
            hitEv = certCheck.evidence;
          }
        }
        if (hit) {
          matchedOpts.push(opt);
          evidences.push(hitEv);
        } else {
          missingOpts.push(opt);
        }
      }

      const allMatched = missingOpts.length === 0 && group.options.length > 0;
      groupMatches.push({
        groupId: group.groupId,
        label: group.label,
        operator: 'AND',
        status: group.status,
        matched: allMatched,
        matchedOption: matchedOpts[0] ?? null,
        candidateEvidence: evidences.join('; ') || degreeSummary,
        options: group.options,
        explanation: allMatched
          ? `MATCHED all required criteria: ${matchedOpts.join(', ')}.`
          : `NOT MATCHED: Missing required qualification(s): ${missingOpts.join(', ')}. Candidate holds: ${degreeSummary}.`,
      });
    }
  }

  const mandatoryGroups = groupMatches.filter((g) => g.status === 'Mandatory');
  const preferredGroups = groupMatches.filter((g) => g.status !== 'Mandatory');

  const mandatoryMatchedCount = mandatoryGroups.filter((g) => g.matched).length;
  const mandatoryQualificationsMet =
    mandatoryGroups.length === 0 || mandatoryMatchedCount === mandatoryGroups.length;

  let score = 0;
  if (mandatoryGroups.length > 0) {
    const mandRatio = mandatoryMatchedCount / mandatoryGroups.length;
    const prefRatio =
      preferredGroups.length > 0
        ? preferredGroups.filter((g) => g.matched).length / preferredGroups.length
        : 1;
    score = Math.round(mandRatio * 85 + prefRatio * 15);
    if (!mandatoryQualificationsMet && mandatoryMatchedCount === 0) {
      // Check if candidate at least has a college degree when failing a professional credential like CA
      score = resume.education.length > 0 ? 10 : 0;
    }
  } else {
    const prefRatio =
      preferredGroups.length > 0
        ? preferredGroups.filter((g) => g.matched).length / preferredGroups.length
        : 1;
    score = Math.round(60 + prefRatio * 40);
  }

  const matchedSummaries = groupMatches
    .filter((g) => g.matched)
    .map((g) => `${g.label} (${g.matchedOption})`);
  const unmetSummaries = groupMatches
    .filter((g) => !g.matched && g.status === 'Mandatory')
    .map((g) => g.label);

  const educationAlignment = mandatoryQualificationsMet
    ? `Qualifications satisfied: ${matchedSummaries.join('; ') || degreeSummary}.`
    : `Qualification mismatch: Candidate holds ${degreeSummary}; missing mandatory requirement(s): ${unmetSummaries.join('; ')}.`;

  const qualificationGapDetail = mandatoryQualificationsMet
    ? matchedSummaries.length > 0
      ? `All mandatory educational/qualification criteria satisfied (${matchedSummaries.join(', ')}).`
      : 'Educational requirements satisfied.'
    : `Unmet mandatory qualification(s): ${unmetSummaries.join('; ')}.`;

  return {
    groupMatches,
    educationCompatibility: Math.max(0, Math.min(100, score)),
    mandatoryQualificationsMet,
    educationAlignment,
    qualificationGapDetail,
  };
}
