import type {
  AnalysisHistoryItem,
  AppSettings,
  FullAnalysisRecord,
} from '../types/analysis';

async function handleJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (data as { error?: string }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchAnalyses(): Promise<AnalysisHistoryItem[]> {
  const res = await fetch('/api/analyses');
  const data = await handleJsonResponse<{ analyses: AnalysisHistoryItem[] }>(res);
  return data.analyses;
}

export async function fetchAnalysisById(id: string): Promise<FullAnalysisRecord> {
  const res = await fetch(`/api/analyses/${encodeURIComponent(id)}`);
  const data = await handleJsonResponse<{ analysis: FullAnalysisRecord }>(res);
  return data.analysis;
}

export async function analyzeResumeUpload(params: {
  file?: File | null;
  resumeText?: string;
  jobTitle?: string;
  jobDescription?: string;
}): Promise<FullAnalysisRecord> {
  const formData = new FormData();
  if (params.file) {
    formData.append('resume', params.file);
  }
  if (params.resumeText) {
    formData.append('resumeText', params.resumeText);
  }
  if (params.jobTitle) {
    formData.append('jobTitle', params.jobTitle);
  }
  if (params.jobDescription) {
    formData.append('jobDescription', params.jobDescription);
  }

  const res = await fetch('/api/analyze', {
    method: 'POST',
    body: formData,
  });
  const data = await handleJsonResponse<{ analysis: FullAnalysisRecord }>(res);
  return data.analysis;
}

export async function matchJobToAnalysis(
  analysisId: string,
  jobTitle: string,
  jobDescription: string
): Promise<FullAnalysisRecord> {
  const res = await fetch(`/api/analyses/${encodeURIComponent(analysisId)}/match-job`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobTitle, jobDescription }),
  });
  const data = await handleJsonResponse<{ analysis: FullAnalysisRecord }>(res);
  return data.analysis;
}

export async function deleteAnalysis(id: string): Promise<void> {
  const res = await fetch(`/api/analyses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await handleJsonResponse<{ success: boolean }>(res);
}

export async function clearAllHistory(): Promise<void> {
  const res = await fetch('/api/analyses', { method: 'DELETE' });
  await handleJsonResponse<{ success: boolean }>(res);
}

export async function downloadPdfReport(id: string, candidateName: string): Promise<void> {
  const res = await fetch(`/api/analyses/${encodeURIComponent(id)}/report.pdf`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Failed to download PDF report.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = candidateName.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'resume';
  a.href = url;
  a.download = `careerpulse_${safeName}_report.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchSettings(): Promise<AppSettings> {
  const res = await fetch('/api/settings');
  const data = await handleJsonResponse<{ settings: AppSettings }>(res);
  return data.settings;
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  const data = await handleJsonResponse<{ settings: AppSettings }>(res);
  return data.settings;
}
