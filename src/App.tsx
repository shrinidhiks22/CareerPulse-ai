import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { UploadAnalyzeModal } from './components/UploadAnalyzeModal';
import { DashboardLayout, type NavSectionId } from './layouts/DashboardLayout';
import { AtsEvaluationPage } from './pages/AtsEvaluationPage';
import { AuthenticityCheckPage } from './pages/AuthenticityCheckPage';
import { CareerIntelligencePage } from './pages/CareerIntelligencePage';
import { HistoryPage } from './pages/HistoryPage';
import { JobMatcherPage } from './pages/JobMatcherPage';
import { OverviewPage } from './pages/OverviewPage';
import { ResumeAnalysisPage } from './pages/ResumeAnalysisPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  analyzeResumeUpload,
  clearAllHistory,
  deleteAnalysis,
  downloadPdfReport,
  fetchAnalyses,
  fetchAnalysisById,
  fetchSettings,
  matchJobToAnalysis,
  saveSettings,
} from './services/api';
import type {
  AnalysisHistoryItem,
  AppSettings,
  FullAnalysisRecord,
} from './types/analysis';

const DEFAULT_SETTINGS: AppSettings = {
  targetTrack: 'Auto-detect from resume',
  atsStrictness: 'balanced',
  evidenceSensitivity: 'standard',
  includeSoftSkillsInMatch: true,
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<FullAnalysisRecord | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const loadInitialData = useCallback(async () => {
    setIsLoadingInitial(true);
    setGlobalError(null);
    try {
      const [analysesList, loadedSettings] = await Promise.all([
        fetchAnalyses(),
        fetchSettings(),
      ]);
      setHistory(analysesList);
      setSettings(loadedSettings);
      if (analysesList.length > 0) {
        const latest = await fetchAnalysisById(analysesList[0].id);
        setActiveAnalysis(latest);
      }
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Unable to load workspace data from server.'
      );
    } finally {
      setIsLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const refreshHistory = async () => {
    const list = await fetchAnalyses();
    setHistory(list);
  };

  const handleAnalyzeSubmit = async (params: {
    file?: File | null;
    resumeText?: string;
    jobTitle?: string;
    jobDescription?: string;
  }) => {
    setGlobalError(null);
    const created = await analyzeResumeUpload(params);
    setActiveAnalysis(created);
    await refreshHistory();
    setActiveSection('overview');
  };

  const handleSelectAnalysis = async (id: string) => {
    setGlobalError(null);
    try {
      const record = await fetchAnalysisById(id);
      setActiveAnalysis(record);
      setActiveSection('overview');
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Failed to load selected analysis.'
      );
    }
  };

  const handleRunJobMatch = async (jobTitle: string, jobDescription: string) => {
    if (!activeAnalysis) return;
    setGlobalError(null);
    const updated = await matchJobToAnalysis(activeAnalysis.id, jobTitle, jobDescription);
    setActiveAnalysis(updated);
    await refreshHistory();
  };

  const handleDeleteAnalysis = async (id: string) => {
    setGlobalError(null);
    await deleteAnalysis(id);
    const updatedList = await fetchAnalyses();
    setHistory(updatedList);
    if (activeAnalysis?.id === id) {
      if (updatedList.length > 0) {
        const nextRecord = await fetchAnalysisById(updatedList[0].id);
        setActiveAnalysis(nextRecord);
      } else {
        setActiveAnalysis(null);
      }
    }
  };

  const handleClearHistory = async () => {
    setGlobalError(null);
    await clearAllHistory();
    setHistory([]);
    setActiveAnalysis(null);
  };

  const handleExportPdf = async (id?: string, candidateName?: string) => {
    const targetId = id ?? activeAnalysis?.id;
    const targetName = candidateName ?? activeAnalysis?.candidateName ?? 'resume';
    if (!targetId) return;

    setIsExportingPdf(true);
    setGlobalError(null);
    try {
      await downloadPdfReport(targetId, targetName);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSaveSettings = async (next: AppSettings) => {
    setGlobalError(null);
    const saved = await saveSettings(next);
    setSettings(saved);
  };

  return (
    <>
      <DashboardLayout
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        activeAnalysis={activeAnalysis}
        onOpenUpload={() => setIsUploadOpen(true)}
        onExportPdf={() => void handleExportPdf()}
        isExportingPdf={isExportingPdf}
      >
        {globalError && (
          <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{globalError}</span>
            </div>
            <button
              type="button"
              onClick={() => setGlobalError(null)}
              className="font-semibold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {isLoadingInitial ? (
          <div className="flex items-center justify-center py-24 text-sm text-slate-500 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <span>Loading workspace...</span>
          </div>
        ) : (
          <>
            {activeSection === 'overview' && (
              <OverviewPage
                activeAnalysis={activeAnalysis}
                history={history}
                onOpenUpload={() => setIsUploadOpen(true)}
                onNavigate={setActiveSection}
              />
            )}
            {activeSection === 'resume-analysis' && (
              <ResumeAnalysisPage
                activeAnalysis={activeAnalysis}
                onOpenUpload={() => setIsUploadOpen(true)}
              />
            )}
            {activeSection === 'ats-evaluation' && (
              <AtsEvaluationPage
                activeAnalysis={activeAnalysis}
                onOpenUpload={() => setIsUploadOpen(true)}
              />
            )}
            {activeSection === 'authenticity' && (
              <AuthenticityCheckPage
                activeAnalysis={activeAnalysis}
                onOpenUpload={() => setIsUploadOpen(true)}
              />
            )}
            {activeSection === 'job-matcher' && (
              <JobMatcherPage
                activeAnalysis={activeAnalysis}
                onOpenUpload={() => setIsUploadOpen(true)}
                onRunJobMatch={handleRunJobMatch}
              />
            )}
            {activeSection === 'career-intelligence' && (
              <CareerIntelligencePage
                activeAnalysis={activeAnalysis}
                onOpenUpload={() => setIsUploadOpen(true)}
              />
            )}
            {activeSection === 'history' && (
              <HistoryPage
                history={history}
                activeId={activeAnalysis?.id ?? null}
                onSelectAnalysis={(id) => void handleSelectAnalysis(id)}
                onDeleteAnalysis={handleDeleteAnalysis}
                onDownloadPdf={(id, name) => handleExportPdf(id, name)}
                onOpenUpload={() => setIsUploadOpen(true)}
              />
            )}
            {activeSection === 'settings' && (
              <SettingsPage
                settings={settings}
                onSaveSettings={handleSaveSettings}
                onClearHistory={handleClearHistory}
                historyCount={history.length}
              />
            )}
          </>
        )}
      </DashboardLayout>

      <UploadAnalyzeModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onAnalyze={handleAnalyzeSubmit}
      />
    </>
  );
}
