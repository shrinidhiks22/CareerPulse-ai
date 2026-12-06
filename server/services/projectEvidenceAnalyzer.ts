import type {
  ParsedResume,
  SkillEvidenceClassification,
} from '../../src/types/analysis.ts';
import {
  containsSkillAlias,
  findMatchedAliasInText,
  getCanonicalId,
  normalizeSkillCanonical,
  normalizeSurfaceToken,
  resolveSkillConcept,
} from './skillNormalizer.ts';

export interface SkillEvidenceAnalysis {
  requirement: string;
  originalRequirement: string;
  canonical: string;
  canonicalId: string;
  classification: SkillEvidenceClassification;
  demonstratedInProjects: boolean;
  resumeEvidenceTerm?: string;
  matchedVia?: string;
  evidenceSources: string[];
  explanation: string;
}

interface EvidenceBlock {
  kind: 'project' | 'internship' | 'work' | 'certification' | 'education';
  label: string;
  text: string;
}

function buildEvidenceBlocks(resume: ParsedResume): EvidenceBlock[] {
  return [
    ...resume.projects.map((p) => ({
      kind: 'project' as const,
      label: `Project: ${p.name}`,
      text: `${p.name} ${p.description} ${p.bullets.join(' ')}`,
    })),
    ...resume.internships.map((i) => ({
      kind: 'internship' as const,
      label: `Internship: ${i.title}${i.organization ? ` (${i.organization})` : ''}`,
      text: `${i.title} ${i.organization} ${i.bullets.join(' ')}`,
    })),
    ...resume.workExperience.map((w) => ({
      kind: 'work' as const,
      label: `Experience: ${w.title}${w.organization ? ` (${w.organization})` : ''}`,
      text: `${w.title} ${w.organization} ${w.bullets.join(' ')}`,
    })),
    ...resume.certifications.map((c, idx) => ({
      kind: 'certification' as const,
      label: `Certification #${idx + 1}`,
      text: c,
    })),
    ...resume.education.map((e) => ({
      kind: 'education' as const,
      label: `Education: ${e.degree}`,
      text: `${e.degree} ${e.specialization || e.field} ${e.institution}`,
    })),
  ];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Finds the exact casing snippet in source text corresponding to a matched alias
 * (e.g., returns "RAG" instead of "rag", "OpenAI Whisper" instead of "openai whisper").
 */
function preserveOriginalCasing(text: string, alias: string): string {
  const escaped = escapeRegExp(alias.trim()).replace(/\\ /g, '[\\s\\-_]+');
  const re = new RegExp(`(^|[^a-zA-Z0-9])(${escaped})([^a-zA-Z0-9]|$)`, 'i');
  const m = text.match(re);
  return m?.[2]?.trim() || alias;
}

function checkBlockContainsSkill(
  blockText: string,
  canonical: string,
  rawRequirement: string
): { hit: boolean; matchedAlias: string | null } {
  const def = resolveSkillConcept(canonical) ?? resolveSkillConcept(rawRequirement);
  if (def) {
    const aliasHit = findMatchedAliasInText(blockText, def);
    if (aliasHit) {
      return { hit: true, matchedAlias: preserveOriginalCasing(blockText, aliasHit) };
    }
  }
  const cleanRaw = rawRequirement.trim();
  if (cleanRaw.length >= 2 && containsSkillAlias(blockText, cleanRaw, def)) {
    return { hit: true, matchedAlias: preserveOriginalCasing(blockText, cleanRaw) };
  }
  return { hit: false, matchedAlias: null };
}

function findDirectTermInInventory(
  resume: ParsedResume,
  canonical: string,
  rawRequirement: string
): { hit: boolean; matchedTerm: string | null; sourceLabel: string } {
  const skillListText = resume.technicalSkills.join(' | ');
  const summaryAndRaw = [resume.summary, resume.rawText].filter(Boolean).join(' | ');

  // Prefer finding original surface form in rawText / summary first so "RAG" isn't overwritten by canonical "Retrieval-Augmented Generation"
  const rawCheck = checkBlockContainsSkill(summaryAndRaw, canonical, rawRequirement);
  if (rawCheck.hit && rawCheck.matchedAlias) {
    return {
      hit: true,
      matchedTerm: rawCheck.matchedAlias,
      sourceLabel: 'Technical Skills',
    };
  }

  const skillsCheck = checkBlockContainsSkill(skillListText, canonical, rawRequirement);
  if (skillsCheck.hit && skillsCheck.matchedAlias) {
    return {
      hit: true,
      matchedTerm: skillsCheck.matchedAlias,
      sourceLabel: 'Technical Skills',
    };
  }

  if (resume.technicalSkills.some((s) => s.toLowerCase() === canonical.toLowerCase())) {
    return { hit: true, matchedTerm: canonical, sourceLabel: 'Technical Skills' };
  }

  return { hit: false, matchedTerm: null, sourceLabel: '' };
}

function findConceptEvidenceInResume(
  resume: ParsedResume,
  blocks: EvidenceBlock[],
  targetCanonical: string
): {
  found: boolean;
  handsOnSources: string[];
  allSources: string[];
  matchedTerm: string | null;
} {
  const handsOnSources: string[] = [];
  const otherSources: string[] = [];
  let matchedTerm: string | null = null;

  for (const block of blocks) {
    const res = checkBlockContainsSkill(block.text, targetCanonical, targetCanonical);
    if (res.hit) {
      if (!matchedTerm && res.matchedAlias) matchedTerm = res.matchedAlias;
      if (block.kind === 'project' || block.kind === 'internship' || block.kind === 'work') {
        handsOnSources.push(block.label);
      } else {
        otherSources.push(block.label);
      }
    }
  }

  const invCheck = findDirectTermInInventory(resume, targetCanonical, targetCanonical);
  if (invCheck.hit) {
    if (!matchedTerm && invCheck.matchedTerm) matchedTerm = invCheck.matchedTerm;
    if (invCheck.sourceLabel && !otherSources.includes(invCheck.sourceLabel)) {
      otherSources.unshift(invCheck.sourceLabel);
    }
  }

  const allSources = Array.from(new Set([...otherSources, ...handsOnSources]));
  return {
    found: handsOnSources.length > 0 || otherSources.length > 0,
    handsOnSources,
    allSources,
    matchedTerm,
  };
}

/**
 * Evaluates a single JD requirement against the parsed resume using the 7-tier taxonomy:
 * 1. Exact Match
 * 2. Alias Match
 * 3. Contextual Equivalent
 * 4. Partially Supported
 * 5. Related but Not Equivalent
 * 6. Listed but Not Demonstrated
 * 7. Missing
 */
export function evaluateSkillEvidence(
  resume: ParsedResume,
  rawRequirement: string
): SkillEvidenceAnalysis {
  const def = resolveSkillConcept(rawRequirement);
  const canonical = def?.canonical ?? normalizeSkillCanonical(rawRequirement);
  const canonicalId = def?.canonicalId ?? getCanonicalId(rawRequirement);
  const blocks = buildEvidenceBlocks(resume);

  const projectSources: string[] = [];
  const workOrInternSources: string[] = [];
  const certOrEduSources: string[] = [];
  const matchedTermsFound: string[] = [];

  for (const block of blocks) {
    const res = checkBlockContainsSkill(block.text, canonical, rawRequirement);
    if (res.hit) {
      if (res.matchedAlias) matchedTermsFound.push(res.matchedAlias);
      if (block.kind === 'project') projectSources.push(block.label);
      else if (block.kind === 'internship' || block.kind === 'work') workOrInternSources.push(block.label);
      else certOrEduSources.push(block.label);
    }
  }

  const invCheck = findDirectTermInInventory(resume, canonical, rawRequirement);
  const handsOnSources = [...projectSources, ...workOrInternSources];
  const primaryTerm = matchedTermsFound[0] || invCheck.matchedTerm || canonical;

  const isAliasSurfaceMatch = (() => {
    const reqSurface = normalizeSurfaceToken(rawRequirement);
    const resSurface = normalizeSurfaceToken(primaryTerm);
    const canonSurface = normalizeSurfaceToken(canonical);
    // If resume used an alias/abbreviation different from the JD's surface wording (e.g. "RAG" vs "Retrieval-Augmented Generation", "React.js" vs "React")
    if (resSurface && reqSurface && resSurface !== reqSurface) {
      // Check if one is simply canonical display vs raw suffix like "Python Programming" vs "Python"
      if (resSurface === canonSurface && reqSurface.startsWith(resSurface + ' ')) {
        return false;
      }
      return true;
    }
    return false;
  })();

  const allDirectSources = Array.from(
    new Set([
      ...(invCheck.hit ? [invCheck.sourceLabel] : []),
      ...handsOnSources,
      ...certOrEduSources,
    ])
  );

  // Tier 1 & 2 (with hands-on or alias evidence)
  const GENERIC_DESCRIPTIVE_ALIASES = new Set(['speech synthesis', 'voice synthesis']);
  const hitOnlyGenericDescriptive =
    GENERIC_DESCRIPTIVE_ALIASES.has(primaryTerm.toLowerCase()) &&
    Boolean(def?.contextualEquivalents?.length);

  if (handsOnSources.length > 0 && !hitOnlyGenericDescriptive) {
    if (isAliasSurfaceMatch) {
      return {
        requirement: rawRequirement,
        originalRequirement: rawRequirement,
        canonical,
        canonicalId,
        classification: 'Alias Match',
        demonstratedInProjects: true,
        resumeEvidenceTerm: primaryTerm,
        matchedVia: primaryTerm.toLowerCase(),
        evidenceSources: allDirectSources,
        explanation: `Matched via canonical alias "${primaryTerm}" (normalized to "${canonical}") demonstrated in ${handsOnSources.slice(0, 2).join(', ')}.`,
      };
    }

    return {
      requirement: rawRequirement,
      originalRequirement: rawRequirement,
      canonical,
      canonicalId,
      classification: 'Exact Match',
      demonstratedInProjects: true,
      resumeEvidenceTerm: primaryTerm,
      matchedVia: primaryTerm.toLowerCase(),
      evidenceSources: allDirectSources,
      explanation: `Exact match evidenced directly in ${handsOnSources.slice(0, 2).join(', ')}.`,
    };
  }

  // Listed in skills / summary / certifications / education without hands-on project proof
  if ((invCheck.hit || certOrEduSources.length > 0) && !hitOnlyGenericDescriptive) {
    if (isAliasSurfaceMatch) {
      return {
        requirement: rawRequirement,
        originalRequirement: rawRequirement,
        canonical,
        canonicalId,
        classification: 'Alias Match',
        demonstratedInProjects: false,
        resumeEvidenceTerm: primaryTerm,
        matchedVia: primaryTerm.toLowerCase(),
        evidenceSources:
          certOrEduSources.length > 0 ? certOrEduSources : ['Technical Skills'],
        explanation: `"${primaryTerm}" in resume is a canonical alias of "${canonical}". Add project/internship bullets to strengthen hands-on proof.`,
      };
    }

    return {
      requirement: rawRequirement,
      originalRequirement: rawRequirement,
      canonical,
      canonicalId,
      classification: 'Listed but Not Demonstrated',
      demonstratedInProjects: false,
      resumeEvidenceTerm: primaryTerm,
      evidenceSources:
        certOrEduSources.length > 0 ? certOrEduSources : ['Technical Skills'],
      explanation: `Listed as "${primaryTerm}" in resume${certOrEduSources.length > 0 ? ` (${certOrEduSources[0]})` : ''}, but no supporting project, internship, or work implementation was found.`,
    };
  }

  // Tier 3: Contextual Equivalent (e.g., OpenAI Whisper -> Speech-to-Text, gTTS -> Text-to-Speech, MySQL -> RDBMS)
  if (def?.contextualEquivalents) {
    for (const rule of def.contextualEquivalents) {
      const ev = findConceptEvidenceInResume(resume, blocks, rule.sourceCanonical);
      if (ev.found) {
        const term = ev.matchedTerm || rule.sourceCanonical;
        return {
          requirement: rawRequirement,
          originalRequirement: rawRequirement,
          canonical,
          canonicalId,
          classification: 'Contextual Equivalent',
          demonstratedInProjects: ev.handsOnSources.length > 0,
          resumeEvidenceTerm: term,
          matchedVia: term.toLowerCase(),
          evidenceSources: ev.allSources,
          explanation: rule.note,
        };
      }
    }
  }

  // Tier 4: Partially Supported (e.g., OpenAI Whisper -> OpenAI API, career recommendation features -> Recommendation Systems)
  if (def?.partialEvidenceFrom) {
    for (const rule of def.partialEvidenceFrom) {
      if (rule.sourceCanonical) {
        const ev = findConceptEvidenceInResume(resume, blocks, rule.sourceCanonical);
        if (ev.found) {
          const term = ev.matchedTerm || rule.sourceCanonical;
          return {
            requirement: rawRequirement,
            originalRequirement: rawRequirement,
            canonical,
            canonicalId,
            classification: 'Partially Supported',
            demonstratedInProjects: ev.handsOnSources.length > 0,
            resumeEvidenceTerm: term,
            matchedVia: term.toLowerCase(),
            evidenceSources: ev.allSources,
            explanation: rule.note,
          };
        }
      }

      if (rule.phrases && rule.phrases.length > 0) {
        const matchedSources: string[] = [];
        const matchedSnippets: string[] = [];
        let hasHandsOn = false;

        for (const block of blocks) {
          for (const re of rule.phrases) {
            const m = block.text.match(re);
            if (m) {
              if (block.kind === 'project' || block.kind === 'internship' || block.kind === 'work') {
                hasHandsOn = true;
              }
              if (!matchedSources.includes(block.label)) matchedSources.push(block.label);
              if (!matchedSnippets.includes(m[0])) matchedSnippets.push(m[0]);
            }
          }
        }

        if (matchedSources.length === 0) {
          const summaryAndRaw = `${resume.summary} ${resume.rawText}`;
          for (const re of rule.phrases) {
            const m = summaryAndRaw.match(re);
            if (m) {
              matchedSources.push('Resume Profile / Summary');
              if (!matchedSnippets.includes(m[0])) matchedSnippets.push(m[0]);
            }
          }
        }

        if (matchedSources.length > 0) {
          const snippetLabel = matchedSnippets.slice(0, 2).join('; ');
          return {
            requirement: rawRequirement,
            originalRequirement: rawRequirement,
            canonical,
            canonicalId,
            classification: 'Partially Supported',
            demonstratedInProjects: hasHandsOn,
            resumeEvidenceTerm: snippetLabel,
            matchedVia: snippetLabel.toLowerCase(),
            evidenceSources: matchedSources,
            explanation: rule.note,
          };
        }
      }
    }
  }

  // Tier 5: Related but Not Equivalent (e.g., TensorFlow <-> PyTorch, MySQL <-> PostgreSQL, React <-> Angular)
  if (def?.relatedNotEquivalent) {
    for (const peerCanonical of def.relatedNotEquivalent) {
      const ev = findConceptEvidenceInResume(resume, blocks, peerCanonical);
      if (ev.found) {
        const term = ev.matchedTerm || peerCanonical;
        return {
          requirement: rawRequirement,
          originalRequirement: rawRequirement,
          canonical,
          canonicalId,
          classification: 'Related but Not Equivalent',
          demonstratedInProjects: false,
          resumeEvidenceTerm: term,
          matchedVia: term.toLowerCase(),
          evidenceSources: ev.allSources,
          explanation: `${term} is a related peer technology in the same category, but is NOT equivalent to ${canonical}.`,
        };
      }
    }
  }

  // Tier 7: Missing (no false positives from unrelated skills like Java/JS, HTML/React, MySQL/MongoDB, AI/ML, Python/Data Science)
  return {
    requirement: rawRequirement,
    originalRequirement: rawRequirement,
    canonical,
    canonicalId,
    classification: 'Missing',
    demonstratedInProjects: false,
    evidenceSources: [],
    explanation: `No direct, alias, contextual, or partial evidence for "${canonical}" found in skills, projects, or experience.`,
  };
}
