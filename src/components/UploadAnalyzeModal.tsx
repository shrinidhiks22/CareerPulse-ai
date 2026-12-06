import React, { useRef, useState } from 'react';
import { AlertCircle, FileText, Loader2, Upload, X } from 'lucide-react';

interface UploadAnalyzeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalyze: (params: {
    file?: File | null;
    resumeText?: string;
    jobTitle?: string;
    jobDescription?: string;
  }) => Promise<void>;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const UploadAnalyzeModal: React.FC<UploadAnalyzeModalProps> = ({
  isOpen,
  onClose,
  onAnalyze,
}) => {
  const [inputMode, setInputMode] = useState<'file' | 'text'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const validateAndSetFile = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx') && !lower.endsWith('.txt')) {
      setError('Unsupported file format. Please select a PDF (.pdf) or Word (.docx) document.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('File exceeds the 5 MB maximum upload limit.');
      return;
    }
    if (file.size < 64) {
      setError('File appears empty or corrupted.');
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (inputMode === 'file' && !selectedFile) {
      setError('Please select a PDF or DOCX resume file to analyze.');
      return;
    }
    if (inputMode === 'text' && resumeText.trim().length < 60) {
      setError('Please paste at least 60 characters of resume content.');
      return;
    }
    if (jobDescription.trim().length > 0 && jobDescription.trim().length < 25) {
      setError('If providing a job description, enter at least 25 characters (or leave it blank).');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAnalyze({
        file: inputMode === 'file' ? selectedFile : null,
        resumeText: inputMode === 'text' ? resumeText.trim() : undefined,
        jobTitle: jobTitle.trim() || undefined,
        jobDescription: jobDescription.trim() || undefined,
      });
      setSelectedFile(null);
      setResumeText('');
      setJobTitle('');
      setJobDescription('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Please verify the file.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="upload-modal-title" className="text-lg font-semibold text-slate-900">
              Analyze New Resume
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload a PDF or DOCX resume and optionally compare against a target job description.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setInputMode('file');
                setError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                inputMode === 'file'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upload PDF / DOCX
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode('text');
                setError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                inputMode === 'text'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Paste Resume Text
            </button>
          </div>

          {inputMode === 'file' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                validateAndSetFile(e.dataTransfer.files[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border border-dashed p-6 text-center transition-colors ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/50'
                  : 'border-slate-300 bg-slate-50 hover:border-slate-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                className="hidden"
              />
              {selectedFile ? (
                <div className="flex items-center justify-center gap-3">
                  <FileText className="h-7 w-7 text-blue-600 shrink-0" />
                  <div className="text-left">
                    <div className="text-sm font-medium text-slate-900">{selectedFile.name}</div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {(selectedFile.size / 1024).toFixed(1)} KB · Ready to analyze
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-7 w-7 text-slate-400 mx-auto" />
                  <div className="text-sm font-medium text-slate-700">
                    Click to browse or drag and drop your resume
                  </div>
                  <div className="text-xs text-slate-500">
                    Supports PDF (.pdf) and Word (.docx) up to 5 MB
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Resume Plain Text
              </label>
              <textarea
                rows={6}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste complete resume text including summary, skills, projects, experience, and education..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Optional Job Description Comparison
              </span>
              <span className="text-xs text-slate-500">You can also match roles later</span>
            </div>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Target Job Title (e.g., AI/ML Engineer, Full-Stack Developer)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste target job description here to compute semantic match & skill gaps immediately..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Running Analysis...</span>
                </>
              ) : (
                <span>Run Full Analysis</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
