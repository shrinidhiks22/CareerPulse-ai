export {
  SKILL_TAXONOMY,
  classifyRequirementCategory,
  containsSkillAlias,
  extractSkillsFromText,
  findMatchedAliasInText,
  getSkillDefinition,
  isSoftOrTransferableSkill,
  normalizeSkillCanonical,
} from './skillNormalizer.ts';
export type {
  ExtractedSkillsResult,
  SkillCategory,
  SkillDefinition,
  SkillDomain,
} from './skillNormalizer.ts';
