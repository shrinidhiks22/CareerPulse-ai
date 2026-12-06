import React, { useState } from 'react';
import {
  Download,
  ExternalLink,
  History,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalysisHistoryItem } from '../types/analysis';

interface HistoryPageProps {
  history: AnalysisHistoryItem[];
  activeId: string | null;
  onSelectAnalysis: (id: string) => void;
  onDeleteAnalysis: (id: string) => Promise<void>;
  onDownloadPdf: (id: string, candidateName: string) => Promise<void>;
  onOpenUpload: () => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  history,
  activeId,
  onSelectAnalysis,
  onDeleteAnalysis,
  onDownloadPdf,
  onOpenUpload,
}) => {
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = history.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.candidateName.toLowerCase().includes(q) ||
      item.fileName.toLowerCase().includes(q) ||
      item.careerProfile.toLowerCase().includes(q) ||
      (item.jobTitle ?? '').toLowerCase().includes(q)
    );
  });

  if (history.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-8">
        <History className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">
          No Saved Analysis History
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Every resume analysis is automatically persisted in SQLite so you can compare ATS improvements and track skill development over time.
        </p>
        <button
          type="button"
          onClick={onOpenUpload}
          className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Analyze First Resume
        </button>
      </div>
    );
  }

  const trendData = [...history]
    .reverse()
    .map((h, idx) => ({
      label: `#${idx + 1} ${h.candidateName.split(' ')[0]}`,
      ats: h.atsScore,
      evidence: h.evidenceConsistencyScore,
    }));

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteAnalysis(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Multi-Analysis Trend Chart */}
      {history.length >= 2 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            ATS &amp; Evidence Score Progression
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track improvements across uploaded resume iterations
          </p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="ats"
                  name="ATS Score"
                  stroke="#2563EB"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="evidence"
                  name="Evidence Consistency"
                  stroke="#16A34A"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* History Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Saved Resume Analyses ({history.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any record to inspect its full dashboard or export its PDF report
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate, file, role..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Candidate &amp; File</th>
                <th className="py-3 px-4">Career Profile</th>
                <th className="py-3 px-4 text-right">ATS Score</th>
                <th className="py-3 px-4 text-right">Evidence</th>
                <th className="py-3 px-4">Job Match</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((item) => {
                const isActive = item.id === activeId;
                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50 ${isActive ? 'bg-blue-50/40' : ''}`}
                  >
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-900">{item.candidateName}</div>
                      <div className="text-slate-500 truncate max-w-[200px]">
                        {item.fileName}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{item.careerProfile}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {item.atsScore}/100
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-800 tabular-nums">
                      {item.evidenceConsistencyScore}%
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {item.jobMatchScore !== null ? (
                        <span className="font-mono tabular-nums">
                          {item.jobMatchScore}% · {item.jobTitle}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not matched</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectAnalysis(item.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>{isActive ? 'Active' : 'Open'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadPdf(item.id, item.candidateName)}
                          className="rounded-md border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
                          title="Download PDF Report"
                          aria-label="Download PDF Report"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          className="rounded-md border border-slate-300 bg-white p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                          title="Delete Analysis"
                          aria-label="Delete Analysis"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
