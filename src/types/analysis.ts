export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

export type EducationLevel =
  | 'School (10th)'
  | 'Higher Secondary (12th)'
  | 'Undergraduate Degree'
  | 'Postgraduate Degree'
  | 'Diploma / Associate'
  | 'Professional Certification'
  | 'Other';

export type EducationStatus = 'Pursuing' | 'Completed' | 'Unknown';

export interface EducationEntry {
  level: EducationLevel;
  institution: string;
  degree: string;
  field: string;
  specialization?: string;
  duration: string;
  startYear?: number | null;
  completionYear?: number | null;
  status?: EducationStatus;
  gpa: string;
}

export interface ExperienceEntry {
  title: string;
  organization: string;
  duration: string;
  type: 'work' | 'internship';
  bullets: string[];
  technologies: string[];
}

export interface ProjectEntry {
  name: string;
  duration: string;
  description: string;
  bullets: string[];
  technologies: string[];
  hasMetrics: boolean;
}

export interface ResumeDiagnostics {
  missingSections: string[];
  weakDescriptions: Array<{ location: string; text: string; suggestion: string }>;
  repeatedContent: Array<{ phrase: string; count: number }>;
  grammarAndSpellingIssues: Array<{ token: string; suggestion: string; context: string }>;
  missingMeasurableAchievements: string[];
  weakActionVerbs: Array<{ verb: string; count: number; alternatives: string[] }>;
  skillsWithoutEvidence: string[];
}

export interface ParsedResume {
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  wordCount: number;
  pageEstimate: number;
  rawText: string;
  personalInfo: PersonalInfo;
  summary: string;
  primaryDomain: string;
  education: EducationEntry[];
  technicalSkills: string[];
  softSkills: string[];
  internships: ExperienceEntry[];
  workExperience: ExperienceEntry[];
  projects: ProjectEntry[];
  certifications: string[];
  achievements: string[];
  sectionsFound: string[];
  diagnostics: ResumeDiagnostics;
}

export interface AtsCategoryScore {
  key: 'technicalSkills' | 'experience' | 'projects' | 'formatting' | 'structure';
  label: string;
  score: number;
  maxScore: number;
  reasonsEarned: string[];
  deductions: string[];
  recommendations: string[];
}

export interface AtsEvaluation {
  overallScore: number;
  band: 'Strong' | 'Competitive' | 'Needs Improvement' | 'Early Stage';
  categories: AtsCategoryScore[];
  keywordStuffingDetected: boolean;
  topRecommendations: string[];
}

export type SkillVerificationStatus =
  | 'Strongly Supported'
  | 'Partially Supported'
  | 'Not Demonstrated';

export interface SkillEvidenceItem {
  skill: string;
  category: string;
  status: SkillVerificationStatus;
  evidenceSources: string[];
  explanation: string;
}

export interface CredibilityCheck {
  label: string;
  status: 'Pass' | 'Caution' | 'Review';
  detail: string;
}

export interface AuthenticityReport {
  evidenceConsistencyScore: number;
  supportedSkillsPercentage: number;
  indicativeAssessment:
    | 'Strong evidence consistency'
    | 'Moderate evidence consistency'
    | 'Needs verification';
  methodologyNote: string;
  skillVerifications: SkillEvidenceItem[];
  unsupportedSkills: string[];
  potentiallyExaggeratedClaims: Array<{ claim: string; reason: string }>;
  manualVerificationItems: string[];
  credibilityChecks: CredibilityCheck[];
}

export interface PartialSkillMatch {
  requiredSkill: string;
  classification?: SkillEvidenceClassification;
  resumeEvidenceTerm?: string;
  relatedEvidence: string[];
  explanation: string;
}

export interface TransferableSkillItem {
  skill: string;
  evidence: string;
  note: string;
}

export interface JobCategoryComparisonItem {
  category: string;
  resumeScore: number;
  jobRequirement: number;
  matchedCount: number;
  totalRequired: number;
}

export interface CompatibilityComponentBreakdown {
  component: string;
  score: number;
  weight: number;
  detail: string;
}

export type RequirementCategory =
  | 'Educational Qualification'
  | 'Technical Skill'
  | 'Programming Language'
  | 'Framework / Library'
  | 'AI/ML Technology'
  | 'Certification'
  | 'Work Experience'
  | 'Project Experience'
  | 'Soft Skill'
  | 'Domain Knowledge';

export type LogicalOperator = 'AND' | 'OR' | 'OPTIONAL';

export interface StructuredRequirement {
  id: string;
  originalWording: string;
  normalizedRequirement: string;
  canonicalId?: string;
  category: RequirementCategory;
  status: 'Mandatory' | 'Preferred' | 'Optional';
  groupId?: string;
  operator?: LogicalOperator;
  alternatives?: string[];
  evidenceRequired: string;
}

export interface QualificationGroupMatch {
  groupId: string;
  label: string;
  operator: LogicalOperator;
  status: 'Mandatory' | 'Preferred' | 'Optional';
  matched: boolean;
  matchedOption: string | null;
  candidateEvidence: string;
  options: string[];
  explanation: string;
}

export type SkillEvidenceClassification =
  | 'Exact Match'
  | 'Alias Match'
  | 'Contextual Equivalent'
  | 'Partially Supported'
  | 'Related but Not Equivalent'
  | 'Listed but Not Demonstrated'
  | 'Missing';

export interface EvaluatedRequirementMatch {
  requirement: string;
  originalRequirement?: string;
  canonicalId?: string;
  normalized: string;
  resumeEvidenceTerm?: string;
  category: RequirementCategory;
  mandatory: boolean;
  classification: SkillEvidenceClassification;
  demonstratedInProjects?: boolean;
  matchedVia?: string;
  evidenceSources: string[];
  explanation: string;
}

export interface JobMatchReport {
  jobTitle: string;
  jdDomain: string;
  jobDescriptionSnippet: string;
  jobMatchScore: number;
  semanticSimilarityScore: number;
  skillCoverageScore: number;
  mandatorySkillCoverage: number;
  preferredSkillCoverage: number;
  qualificationCompatibility: number;
  experienceCompatibility: number;
  projectRelevanceScore?: number;
  certificationCompatibility?: number;
  domainRelevance: number;
  mandatoryEligibilityMet?: boolean;
  eligibilitySummary?: string;
  mandatorySkills: string[];
  preferredSkills: string[];
  domainSpecificSkills: string[];
  certificationsAndQualifications: string[];
  toolsAndSoftware: string[];
  matchedSkills: string[];
  matchedMandatorySkills: string[];
  matchedPreferredSkills: string[];
  missingSkills: string[];
  missingMandatorySkills: string[];
  missingPreferredSkills: string[];
  listedNotDemonstratedSkills?: string[];
  partiallyMatchedSkills: PartialSkillMatch[];
  transferableSkills: TransferableSkillItem[];
  qualificationGroupMatches?: QualificationGroupMatch[];
  requirementEvaluations?: EvaluatedRequirementMatch[];
  structuredJdSummary?: {
    mandatoryRequirements: StructuredRequirement[];
    preferredRequirements: StructuredRequirement[];
    alternativeQualifications: QualificationGroupMatch[];
    experienceRequirements: string[];
    certificationRequirements: string[];
    responsibilities: string[];
    technicalSkills: string[];
  };
  experienceAlignment: string;
  educationAlignment: string;
  qualificationGapDetail: string;
  scoreBreakdown: CompatibilityComponentBreakdown[];
  recommendedResumeUpdates: string[];
  keywordOptimization: Array<{ keyword: string; context: string }>;
  categoryComparison: JobCategoryComparisonItem[];
}

export interface SkillRecommendation {
  skill: string;
  priority: 'High' | 'Medium' | 'Low';
  whyImportant: string;
  careerGoalAlignment: string;
  demonstrationProject: string;
}

export interface ProjectRecommendation {
  title: string;
  targetSkills: string[];
  difficulty: 'Intermediate' | 'Advanced' | 'Foundational';
  description: string;
  expectedOutcome: string;
}

export interface RoadmapPhase {
  phase: 'Short-Term (0-30 Days)' | 'Mid-Term (30-60 Days)' | 'Long-Term (60-90 Days)';
  focus: string;
  objectives: string[];
  deliverables: string[];
}

export interface SkillInventoryAnalysis {
  skillsAlreadyPossessed: string[];
  skillsListedNotDemonstrated: string[];
  skillsToImprove: string[];
  skillsToLearn: string[];
  irrelevantSkillsToTargetRole: string[];
}

export interface CareerIntelligenceReport {
  currentCareerProfile: string;
  profileSummary: string;
  suitableJobRoles: Array<{ role: string; readinessScore: number; rationale: string }>;
  existingStrengths: string[];
  missingTechnicalSkills: string[];
  skillInventoryAnalysis?: SkillInventoryAnalysis;
  skillsToLearnNext: SkillRecommendation[];
  recommendedProjects: ProjectRecommendation[];
  roadmap: RoadmapPhase[];
}

export interface RadarDimension {
  dimension: string;
  score: number;
  fullMark: number;
}

export interface FullAnalysisRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  candidateName: string;
  fileName: string;
  parsedResume: ParsedResume;
  atsEvaluation: AtsEvaluation;
  authenticityReport: AuthenticityReport;
  jobMatchReport: JobMatchReport | null;
  careerIntelligence: CareerIntelligenceReport;
  radarMetrics: RadarDimension[];
}

export interface AnalysisHistoryItem {
  id: string;
  createdAt: string;
  candidateName: string;
  fileName: string;
  atsScore: number;
  evidenceConsistencyScore: number;
  indicativeAssessment: string;
  jobTitle: string | null;
  jobMatchScore: number | null;
  topMissingSkills: string[];
  careerProfile: string;
}

export interface AppSettings {
  targetTrack: string;
  atsStrictness: 'balanced' | 'strict' | 'lenient';
  evidenceSensitivity: 'standard' | 'rigorous';
  includeSoftSkillsInMatch: boolean;
}
