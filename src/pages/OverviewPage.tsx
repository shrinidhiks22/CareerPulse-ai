import React from 'react';
import {
  ArrowRight,
  Compass,
  FileUp,
  ShieldCheck,
  Target,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ScoreGauge } from '../components/ScoreGauge';
import type { NavSectionId } from '../layouts/DashboardLayout';
import type { AnalysisHistoryItem, FullAnalysisRecord } from '../types/analysis';

interface OverviewPageProps {
  activeAnalysis: FullAnalysisRecord | null;
  history: AnalysisHistoryItem[];
  onOpenUpload: () => void;
  onNavigate: (section: NavSectionId) => void;
}

const DONUT_COLORS = ['#2563EB', '#0EA5E9', '#16A34A', '#D97706', '#64748B'];

export const OverviewPage: React.FC<OverviewPageProps> = ({
  activeAnalysis,
  history,
  onOpenUpload,
  onNavigate,
}) => {
  if (!activeAnalysis) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-2xl mx-auto mt-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <FileUp className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-slate-900">
          Analyze Your First Resume
        </h2>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
          Upload a PDF or DOCX resume to run structured section extraction, transparent ATS scoring, skill-to-project authenticity checks, job description matching, and a personalized 90-day career roadmap.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <FileUp className="h-4 w-4" />
            <span>Upload Resume</span>
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              View Saved History ({history.length})
            </button>
          )}
        </div>
      </div>
    );
  }

  const { atsEvaluation, authenticityReport, jobMatchReport, careerIntelligence, radarMetrics } =
    activeAnalysis;

  const topMissingSkills =
    jobMatchReport && jobMatchReport.missingSkills.length > 0
      ? jobMatchReport.missingSkills.slice(0, 6)
      : careerIntelligence.missingTechnicalSkills.slice(0, 6);

  const donutData = atsEvaluation.categories.map((cat) => ({
    name: cat.label,
    value: cat.score,
    max: cat.maxScore,
  }));

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Resumes Analyzed</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {history.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              History
            </button>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 truncate">
            Active: {activeAnalysis.fileName}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Latest ATS Score</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {atsEvaluation.overallScore}/100
            </span>
            <span
              className={`text-xs font-semibold ${
                atsEvaluation.overallScore >= 75
                  ? 'text-emerald-700'
                  : atsEvaluation.overallScore >= 55
                    ? 'text-amber-700'
                    : 'text-red-700'
              }`}
            >
              {atsEvaluation.band}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full"
              style={{ width: `${atsEvaluation.overallScore}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Authenticity Assessment</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {authenticityReport.evidenceConsistencyScore}%
            </span>
            <span
              className={`text-xs font-semibold ${
                authenticityReport.evidenceConsistencyScore >= 75
                  ? 'text-emerald-700'
                  : authenticityReport.evidenceConsistencyScore >= 52
                    ? 'text-amber-700'
                    : 'text-red-700'
              }`}
            >
              {authenticityReport.indicativeAssessment}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {authenticityReport.supportedSkillsPercentage}% skills backed by project evidence
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Job Match Percentage</div>
          <div className="mt-2 flex items-baseline justify-between">
            {jobMatchReport ? (
              <>
                <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {jobMatchReport.jobMatchScore}%
                </span>
                <span className="text-xs font-medium text-slate-600 truncate max-w-[130px]">
                  {jobMatchReport.jobTitle}
                </span>
              </>
            ) : (
              <>
                <span className="text-base font-medium text-slate-400">Not matched</span>
                <button
                  type="button"
                  onClick={() => onNavigate('job-matcher')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                >
                  Match a JD
                </button>
              </>
            )}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 truncate">
            {jobMatchReport
              ? `${jobMatchReport.matchedSkills.length} matched · ${jobMatchReport.missingSkills.length} missing skills`
              : 'Paste a job description to compute role alignment'}
          </div>
        </div>
      </div>

      {/* Primary Visual Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gauges + Profile */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Evaluation Summary</h2>
            <p className="text-xs text-slate-500 mt-1">
              Profile: {careerIntelligence.currentCareerProfile}
            </p>
          </div>

          <div className="my-6 flex items-center justify-around gap-4">
            <ScoreGauge
              score={atsEvaluation.overallScore}
              label="ATS Score"
              statusText={atsEvaluation.band}
              size={128}
            />
            <ScoreGauge
              score={authenticityReport.evidenceConsistencyScore}
              label="Evidence Score"
              statusText={authenticityReport.indicativeAssessment}
              size={128}
            />
          </div>

          <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => onNavigate('ats-evaluation')}
              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700"
            >
              <span>Inspect ATS Breakdown</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('authenticity')}
              className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Evidence Audit</span>
            </button>
          </div>
        </div>

        {/* Radar Chart: Resume Strengths */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Resume Strength Radar</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-dimensional capability profile (0–100 scale)
          </p>
          <div className="h-64 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarMetrics} outerRadius="72%">
                <PolarGrid stroke="#E2E8F0" />
                <PolarAngleAxis
                  dataKey="dimension"
                  tick={{ fill: '#475569', fontSize: 11 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#2563EB"
                  fill="#2563EB"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart: ATS Weight Distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">ATS Score Composition</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Earned points across the 5 weighted evaluation categories
          </p>
          <div className="h-44 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={2}
                >
                  {donutData.map((entry, idx) => (
                    <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {atsEvaluation.categories.map((cat, idx) => (
              <div key={cat.key} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  <span className="text-slate-700 truncate">{cat.label}</span>
                </div>
                <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                  {cat.score}/{cat.maxScore}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Missing Skills & Career Growth Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-slate-700" />
              <h2 className="text-base font-semibold text-slate-900">Top Missing Skills</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('job-matcher')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Compare Job Role
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {jobMatchReport
              ? `Gaps identified against ${jobMatchReport.jobTitle}`
              : `Priority skills recommended for ${careerIntelligence.currentCareerProfile}`}
          </p>

          {topMissingSkills.length === 0 ? (
            <div className="mt-4 text-sm text-emerald-700">
              All core required skills are currently represented on your resume.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {topMissingSkills.map((skill, idx) => {
                const detail = careerIntelligence.skillsToLearnNext.find(
                  (s) => s.skill.toLowerCase() === skill.toLowerCase()
                );
                return (
                  <div key={`${skill}-${idx}`} className="py-2.5 flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-slate-900">{skill}</div>
                      {detail && (
                        <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {detail.whyImportant}
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-medium text-amber-700 shrink-0">
                      {detail?.priority ?? 'Recommended'} Priority
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-slate-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Career Growth Recommendations
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('career-intelligence')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Full 90-Day Roadmap
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {careerIntelligence.profileSummary}
          </p>

          <div className="mt-4 divide-y divide-slate-100">
            {careerIntelligence.roadmap.map((phase) => (
              <div key={phase.phase} className="py-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                  <span>{phase.phase}</span>
                  <span className="text-blue-600 truncate max-w-[220px]">{phase.focus}</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {phase.objectives[0]}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
