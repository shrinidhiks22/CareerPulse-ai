import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import type { AppSettings } from '../types/analysis';

interface SettingsPageProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onClearHistory: () => Promise<void>;
  historyCount: number;
}

const TARGET_TRACK_OPTIONS = [
  'Auto-detect from resume',
  'AI/ML Engineer',
  'Full-Stack Software Engineer',
  'Backend & API Engineer',
  'Data Analyst / Data Scientist',
  'Cloud & DevOps Engineer',
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onSaveSettings,
  onClearHistory,
  historyCount,
}) => {
  const [form, setForm] = useState<AppSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedNotice(false);
    try {
      await onSaveSettings(form);
      setSavedNotice(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = async () => {
    setIsClearing(true);
    try {
      await onClearHistory();
      setConfirmClear(false);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Evaluation &amp; Scoring Preferences
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Settings are stored in SQLite and applied to all future resume evaluations and job matches.
          </p>
        </div>

        <div>
          <label htmlFor="target-track" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Default Career Intelligence Track
          </label>
          <select
            id="target-track"
            value={form.targetTrack}
            onChange={(e) => setForm({ ...form, targetTrack: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {TARGET_TRACK_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            ATS Scoring Strictness
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['lenient', 'balanced', 'strict'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setForm({ ...form, atsStrictness: mode })}
                className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors ${
                  form.atsStrictness === mode
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Authenticity Evidence Verification Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'standard', label: 'Standard (allows related ecosystem credit)' },
                { id: 'rigorous', label: 'Rigorous (requires direct project evidence)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm({ ...form, evidenceSensitivity: opt.id })}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                  form.evidenceSensitivity === opt.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.includeSoftSkillsInMatch}
            onChange={(e) =>
              setForm({ ...form, includeSoftSkillsInMatch: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          <span>Include extracted soft skills when comparing against job descriptions</span>
        </label>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="text-xs text-emerald-700 flex items-center gap-1.5">
            {savedNotice && (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Preferences saved to database.</span>
              </>
            )}
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Save Preferences</span>
          </button>
        </div>
      </form>

      {/* Data Management */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">History Storage Management</h3>
        <p className="text-xs text-slate-600">
          Currently storing <span className="font-mono font-semibold tabular-nums">{historyCount}</span> saved resume analysis record(s) in local SQLite.
        </p>

        {!confirmClear ? (
          <button
            type="button"
            disabled={historyCount === 0}
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Reset All Analysis History</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleClear}
              disabled={isClearing}
              className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {isClearing ? 'Clearing...' : 'Confirm Delete All'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
