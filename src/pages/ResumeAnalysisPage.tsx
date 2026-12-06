import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  FileText,
  GraduationCap,
  Mail,
  User,
} from 'lucide-react';
import type { FullAnalysisRecord } from '../types/analysis';

interface ResumeAnalysisPageProps {
  activeAnalysis: FullAnalysisRecord | null;
  onOpenUpload: () => void;
}

export const ResumeAnalysisPage: React.FC<ResumeAnalysisPageProps> = ({
  activeAnalysis,
  onOpenUpload,
}) => {
  const [showRawText, setShowRawText] = useState(false);

  if (!activeAnalysis) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-8">
        <FileText className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">No Resume Loaded</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a PDF or DOCX file to inspect extracted sections and writing diagnostics.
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

  const r = activeAnalysis.parsedResume;
  const d = r.diagnostics;

  return (
    <div className="space-y-6">
      {/* Header Meta Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{r.personalInfo.fullName}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{r.fileName}</span>
            <span aria-hidden="true">·</span>
            <span className="uppercase">{r.fileType}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{r.wordCount} words</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">~{r.pageEstimate} page(s)</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowRawText((prev) => !prev)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          {showRawText ? 'View Structured Sections' : 'Inspect Extracted Raw Text'}
        </button>
      </div>

      {showRawText ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Extracted Document Text
          </h3>
          <pre className="whitespace-pre-wrap font-mono text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-4 max-h-[600px] overflow-y-auto">
            {r.rawText}
          </pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Extracted Resume Sections */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal & Contact Info */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-4">
                <User className="h-4 w-4 text-slate-600" />
                <h3>Personal Information &amp; Contact Details</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Email</span>
                  <span className="text-slate-900 font-medium">
                    {r.personalInfo.email || 'Not detected'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Phone</span>
                  <span className="text-slate-900 font-mono tabular-nums">
                    {r.personalInfo.phone || 'Not detected'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Location</span>
                  <span className="text-slate-900">
                    {r.personalInfo.location || 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Links</span>
                  <span className="text-slate-900 break-all text-xs">
                    {[r.personalInfo.linkedin, r.personalInfo.github, r.personalInfo.portfolio]
                      .filter(Boolean)
                      .join(' · ') || 'No LinkedIn/GitHub detected'}
                  </span>
                </div>
              </div>
            </section>

            {/* Professional Summary */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-2">
                <Mail className="h-4 w-4 text-slate-600" />
                <h3>Professional Summary</h3>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {r.summary || 'No dedicated summary section was found in this resume.'}
              </p>
            </section>

            {/* Skills (Technical & Soft) */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Code2 className="h-4 w-4 text-slate-600" />
                <h3>Extracted Skills</h3>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1.5">
                  Technical Skills ({r.technicalSkills.length})
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {r.technicalSkills.length > 0
                    ? r.technicalSkills.join(' · ')
                    : 'No recognized technical skills detected.'}
                </p>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-medium text-slate-500 mb-1.5">
                  Soft &amp; Collaboration Skills ({r.softSkills.length})
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {r.softSkills.length > 0
                    ? r.softSkills.join(' · ')
                    : 'No explicit soft skills extracted.'}
                </p>
              </div>
            </section>

            {/* Work Experience & Internships */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Briefcase className="h-4 w-4 text-slate-600" />
                  <h3>Work Experience &amp; Internships</h3>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {r.workExperience.length} Work · {r.internships.length} Internship(s)
                </span>
              </div>
              {r.workExperience.length === 0 && r.internships.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No work experience or internship sections detected.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {[...r.workExperience, ...r.internships].map((exp, idx) => (
                    <div key={`${exp.title}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-900">
                          {exp.title}
                          {exp.organization ? ` — ${exp.organization}` : ''}
                        </div>
                        <div className="text-xs text-slate-500">
                          {exp.type === 'internship' ? 'Internship' : 'Work'}
                          {exp.duration ? ` · ${exp.duration}` : ''}
                        </div>
                      </div>
                      {exp.bullets.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-slate-700 list-disc pl-4">
                          {exp.bullets.map((b, bIdx) => (
                            <li key={bIdx}>{b}</li>
                          ))}
                        </ul>
                      )}
                      {exp.technologies.length > 0 && (
                        <div className="mt-2 text-xs text-slate-500">
                          Detected stack: {exp.technologies.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Academic & Personal Projects */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Code2 className="h-4 w-4 text-slate-600" />
                <h3>Projects ({r.projects.length})</h3>
              </div>
              {r.projects.length === 0 ? (
                <p className="text-sm text-slate-500">No dedicated Projects section parsed.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {r.projects.map((proj, idx) => (
                    <div key={`${proj.name}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-900">{proj.name}</div>
                        <span className="text-xs text-slate-500">
                          {proj.hasMetrics ? 'Includes Metrics' : 'No Metrics'}
                        </span>
                      </div>
                      {proj.bullets.length > 0 ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-700 list-disc pl-4">
                          {proj.bullets.map((b, bIdx) => (
                            <li key={bIdx}>{b}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-xs text-slate-700">{proj.description}</p>
                      )}
                      {proj.technologies.length > 0 && (
                        <div className="mt-1.5 text-xs text-slate-500">
                          Technologies evidenced: {proj.technologies.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Education, Certifications & Achievements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
                  <GraduationCap className="h-4 w-4 text-slate-600" />
                  <h3>Education ({r.education.length})</h3>
                </div>
                {r.education.length === 0 ? (
                  <p className="text-xs text-slate-500">No education entries extracted.</p>
                ) : (
                  <div className="space-y-3">
                    {r.education.map((edu, idx) => (
                      <div key={idx} className="text-xs border-b border-slate-100 pb-2 last:border-none last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {edu.degree || edu.institution}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {edu.status && edu.status !== 'Unknown' && (
                              <span
                                className={`text-[11px] font-medium ${
                                  edu.status === 'Pursuing' ? 'text-amber-700' : 'text-emerald-700'
                                }`}
                              >
                                {edu.status}
                              </span>
                            )}
                            {edu.level && (
                              <span className="text-[11px] font-medium text-blue-700">
                                {edu.level}
                              </span>
                            )}
                          </div>
                        </div>
                        {(edu.specialization || edu.field) && (
                          <div className="text-slate-700">
                            Specialization: {edu.specialization || edu.field}
                          </div>
                        )}
                        {edu.institution && edu.degree && (
                          <div className="text-slate-600">{edu.institution}</div>
                        )}
                        <div className="text-slate-500 mt-0.5 tabular-nums">
                          {[edu.duration, edu.gpa ? `Score: ${edu.gpa}` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
                  <Award className="h-4 w-4 text-slate-600" />
                  <h3>Certifications &amp; Achievements</h3>
                </div>
                {r.certifications.length === 0 && r.achievements.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No certifications or achievements listed.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {[...r.certifications, ...r.achievements].map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {/* Right Column: Resume Quality & Content Diagnostics */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h3>Content Quality Diagnostics</h3>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Missing Sections ({d.missingSections.length})
                </div>
                {d.missingSections.length === 0 ? (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>All essential resume sections are present.</span>
                  </div>
                ) : (
                  <ul className="space-y-1 text-xs text-red-700 list-disc pl-4">
                    {d.missingSections.map((sec) => (
                      <li key={sec}>{sec}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Skills Without Supporting Evidence ({d.skillsWithoutEvidence.length})
                </div>
                {d.skillsWithoutEvidence.length === 0 ? (
                  <p className="text-xs text-emerald-700">
                    Every listed technical skill appears in projects or experience.
                  </p>
                ) : (
                  <p className="text-xs text-amber-800 leading-relaxed">
                    {d.skillsWithoutEvidence.join(', ')}
                  </p>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Missing Measurable Achievements ({d.missingMeasurableAchievements.length})
                </div>
                {d.missingMeasurableAchievements.length === 0 ? (
                  <p className="text-xs text-emerald-700">
                    Entries include quantified metrics.
                  </p>
                ) : (
                  <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                    {d.missingMeasurableAchievements.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Weak Action Verbs ({d.weakActionVerbs.length})
                </div>
                {d.weakActionVerbs.length === 0 ? (
                  <p className="text-xs text-emerald-700">No weak passive verbs flagged.</p>
                ) : (
                  <div className="space-y-2">
                    {d.weakActionVerbs.map((w) => (
                      <div key={w.verb} className="text-xs text-slate-600">
                        <span className="font-medium text-slate-900">"{w.verb}"</span> ({w.count}x) → Try:{' '}
                        {w.alternatives.join(', ')}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Weak / Short Descriptions ({d.weakDescriptions.length})
                </div>
                {d.weakDescriptions.length === 0 ? (
                  <p className="text-xs text-emerald-700">All bullets have adequate detail.</p>
                ) : (
                  <div className="space-y-2">
                    {d.weakDescriptions.map((w, idx) => (
                      <div key={idx} className="text-xs text-slate-600">
                        <div className="font-medium text-slate-800">{w.location}</div>
                        <div className="italic text-slate-500">"{w.text}"</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Grammar &amp; Spelling Issues ({d.grammarAndSpellingIssues.length})
                </div>
                {d.grammarAndSpellingIssues.length === 0 ? (
                  <p className="text-xs text-emerald-700">No common spelling errors found.</p>
                ) : (
                  <div className="space-y-1.5">
                    {d.grammarAndSpellingIssues.map((g, idx) => (
                      <div key={idx} className="text-xs text-red-700">
                        "{g.token}" → <span className="font-semibold">{g.suggestion}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Repeated Phrases ({d.repeatedContent.length})
                </div>
                {d.repeatedContent.length === 0 ? (
                  <p className="text-xs text-emerald-700">No repetitive phrasing detected.</p>
                ) : (
                  <div className="space-y-1">
                    {d.repeatedContent.map((rep) => (
                      <div key={rep.phrase} className="text-xs text-amber-800">
                        "{rep.phrase}" ({rep.count} times)
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
