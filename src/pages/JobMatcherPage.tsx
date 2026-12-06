import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ScoreGauge } from '../components/ScoreGauge';
import type { FullAnalysisRecord } from '../types/analysis';

interface JobMatcherPageProps {
  activeAnalysis: FullAnalysisRecord | null;
  onOpenUpload: () => void;
  onRunJobMatch: (jobTitle: string, jobDescription: string) => Promise<void>;
}

export const JobMatcherPage: React.FC<JobMatcherPageProps> = ({
  activeAnalysis,
  onOpenUpload,
  onRunJobMatch,
}) => {
  const [jobTitle, setJobTitle] = useState(
    activeAnalysis?.jobMatchReport?.jobTitle ?? ''
  );
  const [jobDescription, setJobDescription] = useState('');
  const [isMatching, setIsMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setJobTitle(activeAnalysis?.jobMatchReport?.jobTitle ?? '');
    setError(null);
  }, [activeAnalysis?.id, activeAnalysis?.jobMatchReport?.jobTitle]);

  if (!activeAnalysis) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-8">
        <Briefcase className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">
          Upload a Resume Before Matching Jobs
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          First upload a resume so we can run structured requirement extraction and compatibility scoring against any job description.
        </p>
        <button
          type="button"
          onClick={onOpenUpload}
          className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Upload Resume
        </button>
      </div>
    );
  }

  const handleMatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (jobDescription.trim().length < 25) {
      setError('Please paste a complete job description (at least 25 characters).');
      return;
    }

    setIsMatching(true);
    try {
      await onRunJobMatch(jobTitle.trim(), jobDescription.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to match job description.');
    } finally {
      setIsMatching(false);
    }
  };

  const match = activeAnalysis.jobMatchReport;
  const evalMap = new Map(
    (match?.requirementEvaluations ?? []).map((e) => [e.normalized.toLowerCase(), e])
  );

  return (
    <div className="space-y-6">
      {/* Job Description Input Form */}
      <form
        onSubmit={handleMatchSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Compare Resume Against Target Job Description
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Evaluates logical qualification groups, evidence-verified skills, domain relevance, projects, experience, and semantic similarity for{' '}
              <span className="font-medium text-slate-800">{activeAnalysis.candidateName}</span>.
            </p>
          </div>
          {match && (
            <span className="text-xs text-slate-500">
              Latest matched role: <strong className="text-slate-800">{match.jobTitle}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div>
            <label htmlFor="jd-title" className="block text-xs font-medium text-slate-700 mb-1">
              Job Title
            </label>
            <input
              id="jd-title"
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. AI/ML Engineer, Chartered Accountant – Taxation & Financial Auditing"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div>
            <label htmlFor="jd-body" className="block text-xs font-medium text-slate-700 mb-1">
              Complete Job Description
            </label>
            <textarea
              id="jd-body"
              rows={5}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste mandatory skills, preferred skills, degree/qualification alternatives, certifications, software tools, and responsibilities..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          {jobDescription && (
            <button
              type="button"
              onClick={() => {
                setJobDescription('');
                setError(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Clear Input
            </button>
          )}
          <button
            type="submit"
            disabled={isMatching}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {isMatching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Match...</span>
              </>
            ) : (
              <span>Analyze Job Match</span>
            )}
          </button>
        </div>
      </form>

      {/* Match Results */}
      {match ? (
        <>
          {/* Mandatory Eligibility & Qualification Banner */}
          {match.eligibilitySummary && (
            <div
              className={`rounded-xl border p-4 flex items-start gap-3 ${
                match.mandatoryEligibilityMet === false
                  ? 'border-red-200 bg-red-50/70'
                  : 'border-emerald-200 bg-emerald-50/60'
              }`}
            >
              {match.mandatoryEligibilityMet === false ? (
                <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <div
                  className={`font-semibold ${
                    match.mandatoryEligibilityMet === false ? 'text-red-900' : 'text-emerald-900'
                  }`}
                >
                  {match.mandatoryEligibilityMet === false
                    ? 'Mandatory Eligibility Criteria Not Met'
                    : 'Mandatory Eligibility Criteria Satisfied'}
                </div>
                <p
                  className={
                    match.mandatoryEligibilityMet === false ? 'text-red-800' : 'text-emerald-800'
                  }
                >
                  {match.eligibilitySummary}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col items-center justify-center">
              <ScoreGauge
                score={match.jobMatchScore}
                label="Overall Job Compatibility"
                statusText={
                  match.jobMatchScore >= 75
                    ? 'Strong Role Fit'
                    : match.jobMatchScore >= 50
                      ? 'Moderate Fit'
                      : match.jobMatchScore >= 25
                        ? 'Partial Overlap'
                        : 'Low Domain Fit'
                }
                size={146}
              />
              <div className="mt-4 w-full border-t border-slate-100 pt-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Mandatory Skill Coverage</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {match.mandatorySkillCoverage ?? match.skillCoverageScore}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Preferred Skill Coverage</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {match.preferredSkillCoverage ?? 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Education Compatibility</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {match.qualificationCompatibility ?? 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Project Relevance</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {match.projectRelevanceScore ?? 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Experience Fit</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {match.experienceCompatibility ?? 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Semantic Similarity</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {match.semanticSimilarityScore}%
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    JD Skill Category Alignment — {match.jobTitle}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dynamic coverage (%) across categories extracted from this job description
                    {match.jdDomain ? ` (${match.jdDomain})` : ''}
                  </p>
                </div>
              </div>

              {match.categoryComparison.length === 0 ? (
                <p className="mt-6 text-xs text-slate-500">
                  No domain-specific skill categories parsed from this job description.
                </p>
              ) : (
                <div className="h-64 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={match.categoryComparison}
                      margin={{ top: 8, right: 16, left: -16, bottom: 24 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 11, fill: '#475569' }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={52}
                      />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip
                        formatter={(v: unknown, _name: unknown, item: { payload?: { matchedCount?: number; totalRequired?: number } }) => {
                          const p = item?.payload;
                          const suffix =
                            p && typeof p.matchedCount === 'number' && typeof p.totalRequired === 'number'
                              ? ` (${p.matchedCount}/${p.totalRequired} skills)`
                              : '';
                          return [`${v}%${suffix}`, 'Candidate Coverage'];
                        }}
                      />
                      <Bar dataKey="resumeScore" name="Candidate Coverage" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Qualification & Logical Alternative Group Evaluation */}
          {match.qualificationGroupMatches && match.qualificationGroupMatches.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <GraduationCap className="h-4 w-4 text-blue-600" />
                <h3>Education &amp; Qualification Group Evaluation</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {match.qualificationGroupMatches.map((qg) => (
                  <div key={qg.groupId} className="rounded-lg border border-slate-200 p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{qg.label}</span>
                      <span
                        className={`font-semibold shrink-0 ${
                          qg.matched ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {qg.matched ? `MATCHED (${qg.operator})` : `NOT MATCHED (${qg.operator})`}
                      </span>
                    </div>
                    <p className="text-slate-600">{qg.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transparent Multi-Component Score Breakdown */}
          {match.scoreBreakdown && match.scoreBreakdown.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Transparent Compatibility Score Components
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {match.scoreBreakdown.map((comp) => (
                  <div key={comp.component} className="rounded-lg border border-slate-200 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-slate-900">{comp.component}</span>
                      <span className="font-mono text-slate-700 tabular-nums shrink-0">
                        {comp.score}% <span className="text-slate-400">({comp.weight}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${comp.score}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-600">{comp.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matched / Partially Matched / Missing Skills */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <h3>Matched &amp; Listed Skills ({match.matchedSkills.length})</h3>
              </div>
              {match.matchedSkills.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No direct domain, tool, or qualification matches detected.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5 text-xs text-slate-800 max-h-96 overflow-y-auto pr-1">
                  {match.matchedSkills.map((s, idx) => {
                    const ev = evalMap.get(s.toLowerCase());
                    const cls = ev?.classification ?? 'Exact Match';
                    const isUnproven = cls === 'Listed but Not Demonstrated';
                    const isAlias = cls === 'Alias Match';
                    const isContextual = cls === 'Contextual Equivalent';
                    return (
                      <li key={`${s}-${idx}`} className="py-2 border-b border-slate-100 last:border-none space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{s}</span>
                          <span
                            className={`shrink-0 font-medium ${
                              isUnproven
                                ? 'text-amber-700'
                                : isAlias || isContextual
                                  ? 'text-blue-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {cls}
                          </span>
                        </div>
                        {ev && (
                          <div className="text-[11px] text-slate-600 space-y-0.5">
                            {ev.originalRequirement &&
                              ev.originalRequirement.toLowerCase() !== ev.normalized.toLowerCase() && (
                                <div>
                                  <span className="text-slate-400">JD Requirement:</span>{' '}
                                  <span className="font-medium text-slate-700">{ev.originalRequirement}</span>
                                </div>
                              )}
                            {ev.resumeEvidenceTerm && (
                              <div>
                                <span className="text-slate-400">Resume Evidence:</span>{' '}
                                <span className="font-medium text-slate-700">{ev.resumeEvidenceTerm}</span>
                              </div>
                            )}
                            {ev.evidenceSources.length > 0 && (
                              <div>
                                <span className="text-slate-400">Evidence Source:</span>{' '}
                                <span>{ev.evidenceSources.slice(0, 2).join(', ')}</span>
                              </div>
                            )}
                            <p className="text-slate-500 leading-snug">{ev.explanation}</p>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                <HelpCircle className="h-4 w-4 text-amber-600" />
                <h3>Partially Matched &amp; Related ({match.partiallyMatchedSkills.length})</h3>
              </div>
              {match.partiallyMatchedSkills.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  No partial or related peer-skill matches found.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {match.partiallyMatchedSkills.map((p, idx) => {
                    const ev = evalMap.get(p.requiredSkill.toLowerCase());
                    const cls = p.classification ?? ev?.classification ?? 'Partially Supported';
                    const isRelatedOnly = cls === 'Related but Not Equivalent';
                    return (
                      <div key={`${p.requiredSkill}-${idx}`} className="text-xs border-b border-slate-100 pb-2.5 last:border-none space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{p.requiredSkill}</span>
                          <span
                            className={`shrink-0 font-medium ${
                              isRelatedOnly ? 'text-slate-600' : 'text-amber-700'
                            }`}
                          >
                            {cls}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 space-y-0.5">
                          {(p.resumeEvidenceTerm || ev?.resumeEvidenceTerm) && (
                            <div>
                              <span className="text-slate-400">Resume Evidence:</span>{' '}
                              <span className="font-medium text-slate-700">
                                {p.resumeEvidenceTerm || ev?.resumeEvidenceTerm}
                              </span>
                            </div>
                          )}
                          {p.relatedEvidence.length > 0 && (
                            <div>
                              <span className="text-slate-400">Evidence Source:</span>{' '}
                              <span>{p.relatedEvidence.slice(0, 2).join(', ')}</span>
                            </div>
                          )}
                          <p className="text-slate-500 leading-snug">{p.explanation}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
                <XCircle className="h-4 w-4 text-red-600" />
                <h3>Missing Requirements ({match.missingSkills.length})</h3>
              </div>
              {match.missingSkills.length === 0 ? (
                <p className="mt-3 text-xs text-emerald-700">
                  Zero missing technical or domain requirements!
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs text-slate-800 max-h-96 overflow-y-auto pr-1">
                  {match.missingSkills.map((s, idx) => {
                    const isMand = match.missingMandatorySkills?.includes(s);
                    const ev = evalMap.get(s.toLowerCase());
                    return (
                      <li key={`${s}-${idx}`} className="py-1.5 border-b border-slate-100 last:border-none space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{s}</span>
                          <span className={`shrink-0 ${isMand ? 'text-red-700 font-medium' : 'text-amber-700'}`}>
                            {ev?.classification === 'Related but Not Equivalent'
                              ? 'Related (Not Equiv.)'
                              : isMand
                                ? 'Mandatory'
                                : 'Preferred'}
                          </span>
                        </div>
                        {ev && (
                          <div className="text-[11px] text-slate-500 leading-snug">
                            {ev.originalRequirement &&
                              ev.originalRequirement.toLowerCase() !== ev.normalized.toLowerCase() && (
                                <div>
                                  <span className="text-slate-400">JD Requirement:</span>{' '}
                                  <span>{ev.originalRequirement}</span>
                                </div>
                              )}
                            <div>{ev.explanation}</div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Transferable Soft Abilities (Separated from Technical/Domain Skills) */}
          {match.transferableSkills && match.transferableSkills.length > 0 && (() => {
            const uniqueTransferable = Array.from(
              new Map(
                match.transferableSkills.map((t) => [t.skill.toLowerCase(), t])
              ).values()
            );
            return (
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <h3>Transferable Soft Abilities ({uniqueTransferable.length})</h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Identified separately from domain requirements—these strengthen collaboration and problem-solving without substituting for role-specific technical or statutory expertise.
                </p>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {uniqueTransferable.map((t, idx) => (
                    <div key={`${t.skill}-${idx}`} className="rounded-lg border border-slate-200 p-3 text-xs">
                      <div className="font-semibold text-slate-900">{t.skill}</div>
                      <div className="text-slate-600 mt-0.5">{t.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Genuine Resume Updates & Keyword Optimization */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Recommended Resume Updates ({match.jobTitle})
              </h3>
              <p className="text-xs text-slate-500">
                Context-specific guidance grounded strictly in your existing resume and this JD:
              </p>
              <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4">
                {match.recommendedResumeUpdates.map((upd, idx) => (
                  <li key={idx}>{upd}</li>
                ))}
              </ul>
              <div className="border-t border-slate-100 pt-3 text-xs text-slate-600 space-y-1">
                <div>
                  <strong className="text-slate-800">Experience Alignment:</strong>{' '}
                  {match.experienceAlignment}
                </div>
                <div>
                  <strong className="text-slate-800">Education Alignment:</strong>{' '}
                  {match.educationAlignment}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Supported Keyword Optimization
              </h3>
              <p className="text-xs text-slate-500">
                Job-relevant terms supported by your actual background to feature more visibly
              </p>
              {match.keywordOptimization.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Acquire accredited qualifications and practical domain deliverables for {match.jobTitle} before adding new keywords.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {match.keywordOptimization.map((kw, idx) => (
                    <div key={`${kw.keyword}-${idx}`} className="py-2 first:pt-0 last:pb-0 text-xs">
                      <span className="font-semibold text-slate-900">{kw.keyword}:</span>{' '}
                      <span className="text-slate-600">{kw.context}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Paste a target job description above and click <strong>Analyze Job Match</strong> to compute separated compatibility metrics and dynamic category coverage.
        </div>
      )}
    </div>
  );
};
