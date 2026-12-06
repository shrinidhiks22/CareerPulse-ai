import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ScoreGauge } from '../components/ScoreGauge';
import type { FullAnalysisRecord } from '../types/analysis';

interface AtsEvaluationPageProps {
  activeAnalysis: FullAnalysisRecord | null;
  onOpenUpload: () => void;
}

const COLORS = ['#2563EB', '#0EA5E9', '#16A34A', '#D97706', '#64748B'];

export const AtsEvaluationPage: React.FC<AtsEvaluationPageProps> = ({
  activeAnalysis,
  onOpenUpload,
}) => {
  if (!activeAnalysis) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-8">
        <h2 className="text-lg font-semibold text-slate-900">No ATS Evaluation Available</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a resume to calculate transparent category scores and actionable ATS recommendations.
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

  const ats = activeAnalysis.atsEvaluation;

  const barData = ats.categories.map((c) => ({
    name: c.label.split(' ')[0],
    fullLabel: c.label,
    earned: c.score,
    max: c.maxScore,
    percent: Math.round((c.score / c.maxScore) * 100),
  }));

  return (
    <div className="space-y-6">
      {ats.keywordStuffingDetected && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Keyword-Stuffing Guardrail Triggered:</span>{' '}
            This resume lists a high volume of technical keywords with low supporting project evidence. The ATS engine capped skill points so scores remain fair and consistent.
          </div>
        </div>
      )}

      {/* Top Row: Circular Gauge + Bar Chart + Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col items-center justify-center">
          <ScoreGauge
            score={ats.overallScore}
            label="Overall ATS Score"
            statusText={ats.band}
            size={156}
          />
          <p className="mt-4 text-xs text-slate-500 text-center max-w-xs">
            Deterministic weighted scoring across Skills (30), Experience (20), Projects (20), Formatting (15), and Structure (15).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Category Mastery (%)</h2>
          <p className="text-xs text-slate-500 mt-0.5">Percentage of maximum points earned per rubric</p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, 'Score']}
                />
                <Bar dataKey="percent" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Points Contribution</h2>
          <p className="text-xs text-slate-500 mt-0.5">Distribution of earned points ({ats.overallScore} total)</p>
          <div className="h-44 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ats.categories}
                  dataKey="score"
                  nameKey="label"
                  innerRadius={44}
                  outerRadius={70}
                  paddingAngle={2}
                >
                  {ats.categories.map((cat, idx) => (
                    <Cell key={cat.key} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1 text-xs mt-1">
            {ats.categories.map((c, idx) => (
              <div key={c.key} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700">
                  <span
                    className="h-2 w-2 rounded-sm"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  {c.label}
                </span>
                <span className="font-mono tabular-nums text-slate-900 font-medium">
                  {c.score}/{c.maxScore}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Explainable Category Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
        <div className="p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Transparent Score Explanation
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact rubric reasons showing why points were awarded or deducted
          </p>
        </div>

        {ats.categories.map((cat) => {
          const pct = Math.round((cat.score / cat.maxScore) * 100);
          return (
            <div key={cat.key} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{cat.label}</h3>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {cat.score}/{cat.maxScore}
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">({pct}%)</span>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    pct >= 75 ? 'bg-emerald-600' : pct >= 55 ? 'bg-blue-600' : 'bg-amber-600'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-emerald-800">Points Awarded</div>
                  {cat.reasonsEarned.length === 0 ? (
                    <div className="text-slate-500">Baseline credit only.</div>
                  ) : (
                    cat.reasonsEarned.map((r, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-amber-800">Deductions &amp; Gaps</div>
                  {cat.deductions.length === 0 ? (
                    <div className="text-emerald-700">No deductions in this category.</div>
                  ) : (
                    cat.deductions.map((ded, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-700">
                        <Info className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{ded}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Priority Recommendations */}
      {ats.topRecommendations.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Specific Actions to Improve Your ATS Score
          </h2>
          <ol className="mt-3 space-y-2 text-sm text-slate-700 list-decimal pl-5">
            {ats.topRecommendations.map((rec, idx) => (
              <li key={idx}>{rec}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};
