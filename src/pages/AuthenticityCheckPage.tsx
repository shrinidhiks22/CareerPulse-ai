import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { ScoreGauge } from '../components/ScoreGauge';
import type {
  FullAnalysisRecord,
  SkillVerificationStatus,
} from '../types/analysis';

interface AuthenticityCheckPageProps {
  activeAnalysis: FullAnalysisRecord | null;
  onOpenUpload: () => void;
}

export const AuthenticityCheckPage: React.FC<AuthenticityCheckPageProps> = ({
  activeAnalysis,
  onOpenUpload,
}) => {
  const [filter, setFilter] = useState<'All' | SkillVerificationStatus>('All');

  if (!activeAnalysis) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-8">
        <ShieldCheck className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">
          No Authenticity Assessment Available
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a resume to verify skill-to-project consistency and evidence backing.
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

  const report = activeAnalysis.authenticityReport;
  const filteredSkills =
    filter === 'All'
      ? report.skillVerifications
      : report.skillVerifications.filter((s) => s.status === filter);

  const strongCount = report.skillVerifications.filter(
    (s) => s.status === 'Strongly Supported'
  ).length;
  const partialCount = report.skillVerifications.filter(
    (s) => s.status === 'Partially Supported'
  ).length;
  const notDemoCount = report.skillVerifications.filter(
    (s) => s.status === 'Not Demonstrated'
  ).length;

  return (
    <div className="space-y-6">
      {/* Methodology Disclaimer Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-900">
            Indicative Evidence Consistency Assessment ({report.indicativeAssessment}):
          </span>{' '}
          {report.methodologyNote}
        </div>
      </div>

      {/* Top Metrics & Credibility Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col items-center justify-center">
          <ScoreGauge
            score={report.evidenceConsistencyScore}
            label="Evidence Consistency"
            statusText={report.indicativeAssessment}
            size={146}
          />
          <div className="mt-4 w-full border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500">Supported Skills Rate</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {report.supportedSkillsPercentage}%
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Resume Content Credibility Checks
          </h2>
          <div className="divide-y divide-slate-100">
            {report.credibilityChecks.map((check) => (
              <div key={check.label} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900">{check.label}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{check.detail}</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    check.status === 'Pass'
                      ? 'text-emerald-700'
                      : check.status === 'Caution'
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }`}
                >
                  {check.status === 'Pass' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  <span>{check.status}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Evidence-Based Skill Verification Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Technical Skills vs. Project &amp; Experience Evidence
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {strongCount} Strongly Supported · {partialCount} Partially Supported · {notDemoCount} Not Demonstrated
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                'All',
                'Strongly Supported',
                'Partially Supported',
                'Not Demonstrated',
              ] as const
            ).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Skill</th>
                <th className="py-3 px-4">Domain</th>
                <th className="py-3 px-4">Verification Status</th>
                <th className="py-3 px-4">Supporting Evidence</th>
                <th className="py-3 px-6">Assessment Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredSkills.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-center text-slate-500">
                    No skills match the selected verification filter.
                  </td>
                </tr>
              ) : (
                filteredSkills.map((item, idx) => (
                  <tr key={`${item.skill}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 font-semibold text-slate-900 whitespace-nowrap">
                      {item.skill}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          item.status === 'Strongly Supported'
                            ? 'text-emerald-700'
                            : item.status === 'Partially Supported'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {item.status === 'Strongly Supported' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : item.status === 'Partially Supported' ? (
                          <HelpCircle className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        <span>{item.status}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {item.evidenceSources.length > 0
                        ? item.evidenceSources.slice(0, 2).join(', ')
                        : 'None found'}
                    </td>
                    <td className="py-3 px-6 text-slate-600">{item.explanation}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Exaggerated Claims & Manual Verification Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Claims Requiring Additional Detail
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Statements that appear broad relative to documented context (not proof of fabrication)
          </p>
          {report.potentiallyExaggeratedClaims.length === 0 ? (
            <p className="mt-4 text-xs text-emerald-700">
              No unusually broad or unsubstantiated claims flagged.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {report.potentiallyExaggeratedClaims.map((item, idx) => (
                <div key={idx} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                  <div className="font-medium text-slate-900">"{item.claim}"</div>
                  <div className="text-slate-600 mt-1">{item.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Recommended Verification Prompts
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Targeted follow-up checks for technical interviews or resume revision
          </p>
          <ul className="mt-4 space-y-2 text-xs text-slate-700 list-disc pl-4">
            {report.manualVerificationItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
