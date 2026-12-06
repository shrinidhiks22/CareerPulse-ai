import type { ExperienceEntry } from '../../src/types/analysis.ts';
import { extractSkillsFromText } from './skillNormalizer.ts';

const BULLET_PREFIX_REGEX = /^[•\-–—*▪►◦‣∙●○■□]\s*/;
const NUMBERED_LIST_PREFIX_REGEX = /^\d+[.)]\s+/;

const DATE_RANGE_REGEX =
  /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*\d{4}(?:\s*[-–—to]+\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*\d{4}|Present|Current))?|\b(?:19|20)\d{2}\s*[-–—to]+\s*(?:(?:19|20)\d{2}|Present|Current)\b)/i;

const ACTION_VERB_START_REGEX =
  /^(architected|analyzed|assisted|audited|automated|built|collaborated|completed|conducted|configured|contributed|coordinated|created|delivered|designed|developed|documented|drove|engineered|enhanced|evaluated|executed|facilitated|filed|generated|handled|helped|implemented|improved|increased|integrated|led|maintained|managed|migrated|monitored|operated|optimized|orchestrated|owned|participated|partnered|performed|prepared|produced|reconciled|reduced|refactored|researched|resolved|reviewed|spearheaded|streamlined|supported|tested|trained|utilized|worked|wrote)\b/i;

const ROLE_OR_HEADER_HINT_REGEX =
  /\b(intern|internship|trainee|engineer|developer|analyst|associate|consultant|manager|lead|architect|specialist|scientist|researcher|fellow|accountant|auditor|article|assistant|executive|coordinator|officer)\b/i;

const ORG_HINT_REGEX =
  /\b(inc\.?|llc|ltd\.?|corp\.?|technologies|technology|softclou|labs|solutions|foundation|aicte|pvt|private|limited|systems|studio|university|bank|services|group|consulting)\b/i;

function isDateOnlyOrLocationLine(line: string): boolean {
  const withoutDates = line.replace(DATE_RANGE_REGEX, '').replace(/[,|•\-–—()\s]/g, '');
  if (withoutDates.length === 0) return true;
  if (/^(remote|hybrid|on-site|onsite|[A-Z][a-z]+,\s*[A-Z]{2,})$/i.test(line.trim())) {
    return true;
  }
  return false;
}

function looksLikeOrganizationSubtitle(line: string): boolean {
  if (line.length > 75) return false;
  if (/[.!?]$/.test(line)) return false;
  if (ACTION_VERB_START_REGEX.test(line)) return false;
  return (
    DATE_RANGE_REGEX.test(line) ||
    ORG_HINT_REGEX.test(line) ||
    (!ROLE_OR_HEADER_HINT_REGEX.test(line) && line.split(/\s+/).length <= 5)
  );
}

/**
 * Splits a single header line like:
 * - "Backend Engineering Intern | FinStack Labs | May 2024 - Aug 2024" -> role first, org second
 * - "Eagle-HiTech Softclou – AI & DS Intern" -> org first, role second!
 */
function parseHeaderParts(withoutDate: string): { title: string; organization: string } {
  const cleaned = withoutDate.replace(/\.+$/, '').trim();
  const parts = cleaned
    .split(/\s*(?:\||@|–|—|\s-\s)\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const p0IsRole = ROLE_OR_HEADER_HINT_REGEX.test(parts[0]);
    const p1IsRole = ROLE_OR_HEADER_HINT_REGEX.test(parts[1]);
    if (!p0IsRole && p1IsRole) {
      // Organization – Role layout (e.g. "Eagle-HiTech Softclou – AI & DS Intern")
      return { title: parts[1], organization: parts[0] };
    }
    return { title: parts[0], organization: parts[1] };
  }

  return { title: parts[0] || cleaned, organization: '' };
}

export function extractExperienceEntries(
  lines: string[],
  defaultType: 'work' | 'internship'
): ExperienceEntry[] {
  if (lines.length === 0) return [];
  const entries: ExperienceEntry[] = [];
  let current: ExperienceEntry | null = null;

  for (const rawLine of lines) {
    if (/^[•\-–—*▪►◦‣∙●○■□]+$/.test(rawLine.trim())) continue;

    const isBullet = BULLET_PREFIX_REGEX.test(rawLine);
    const isNumberedEntry = NUMBERED_LIST_PREFIX_REGEX.test(rawLine);
    let cleanLine = rawLine
      .replace(BULLET_PREFIX_REGEX, '')
      .replace(NUMBERED_LIST_PREFIX_REGEX, '')
      .trim();
    if (!cleanLine) continue;

    if (isBullet && !isNumberedEntry) {
      if (!current) {
        current = {
          title: defaultType === 'internship' ? 'Internship Role' : 'Experience Role',
          organization: '',
          duration: '',
          type: defaultType,
          bullets: [],
          technologies: [],
        };
      }
      if (cleanLine.length > 5) {
        current.bullets.push(cleanLine);
      }
      continue;
    }

    if (current && current.bullets.length === 0 && !isNumberedEntry) {
      if (isDateOnlyOrLocationLine(cleanLine)) {
        const dMatch = cleanLine.match(DATE_RANGE_REGEX);
        if (dMatch && !current.duration) {
          current.duration = dMatch[0];
        }
        continue;
      }
      if (
        !current.organization &&
        !current.duration &&
        !ROLE_OR_HEADER_HINT_REGEX.test(current.title) &&
        ROLE_OR_HEADER_HINT_REGEX.test(cleanLine) &&
        DATE_RANGE_REGEX.test(cleanLine)
      ) {
        const dMatch = cleanLine.match(DATE_RANGE_REGEX);
        const rolePart = cleanLine.replace(DATE_RANGE_REGEX, '').replace(/[|–—-]+$/, '').trim();
        current.organization = current.title;
        if (rolePart) current.title = rolePart;
        if (dMatch) current.duration = dMatch[0];
        if (/intern/i.test(cleanLine)) current.type = 'internship';
        continue;
      }
      if (!current.organization && looksLikeOrganizationSubtitle(cleanLine)) {
        const dMatch = cleanLine.match(DATE_RANGE_REGEX);
        const orgPart = cleanLine.replace(DATE_RANGE_REGEX, '').replace(/[|–—-]+$/, '').trim();
        if (orgPart) current.organization = orgPart;
        if (dMatch && !current.duration) current.duration = dMatch[0];
        if (/intern/i.test(cleanLine)) current.type = 'internship';
        continue;
      }
    }

    const hasHeaderDelimiter = /\s*(?:\||@|–|—|\s-\s)\s*/.test(cleanLine);
    const hasRoleHint = ROLE_OR_HEADER_HINT_REGEX.test(cleanLine);
    const looksLikeSentence =
      !isNumberedEntry &&
      (cleanLine.length > 90 ||
        /^[a-z]/.test(cleanLine) ||
        ACTION_VERB_START_REGEX.test(cleanLine) ||
        (/[.!?]$/.test(cleanLine) && !DATE_RANGE_REGEX.test(cleanLine) && !hasRoleHint) ||
        (!DATE_RANGE_REGEX.test(cleanLine) &&
          !hasHeaderDelimiter &&
          !hasRoleHint &&
          cleanLine.split(/\s+/).length >= 6));

    if (looksLikeSentence && current) {
      current.bullets.push(cleanLine);
      continue;
    }

    if (current && (current.bullets.length > 0 || current.title)) {
      entries.push(current);
    }

    const dateMatch = cleanLine.match(DATE_RANGE_REGEX);
    const isIntern = defaultType === 'internship' || /intern/i.test(cleanLine);
    const withoutDate = cleanLine.replace(DATE_RANGE_REGEX, '').trim();
    const { title, organization } = parseHeaderParts(withoutDate);

    current = {
      title,
      organization,
      duration: dateMatch ? dateMatch[0] : '',
      type: isIntern ? 'internship' : defaultType,
      bullets: [],
      technologies: [],
    };
  }

  if (current) entries.push(current);

  for (const entry of entries) {
    const combined = `${entry.title} ${entry.organization} ${entry.bullets.join(' ')}`;
    entry.technologies = extractSkillsFromText(combined).technicalSkills;
  }

  return entries;
}
