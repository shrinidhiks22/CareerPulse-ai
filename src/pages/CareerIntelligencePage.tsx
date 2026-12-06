import React from 'react';
import { CheckCircle2, Compass, Layers, Target } from 'lucide-react';
import type { FullAnalysisRecord } from '../types/analysis';

interface CareerIntelligencePageProps {
  activeAnalysis: FullAnalysisRecord | null;
  onOpenUpload: () => void;
}

export const CareerIntelligencePage: React.FC<CareerIntelligencePageProps> = ({
  activeAnalysis,
  onOpenUpload,
}) => {
  if (!activeAnalysis) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-8">
        <Compass className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">
          No Career Intelligence Generated Yet
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a resume to receive suitable job role predictions, priority skill gaps, tailored project blueprints, and a 30/60/90-day roadmap.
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

  const ci = activeAnalysis.careerIntelligence;

  return (
    <div className="space-y-6">
      {/* Career Profile & Strengths */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <div className="text-xs font-medium text-blue-600">Detected Career Profile</div>
            <h2 className="text-xl font-semibold text-slate-900 mt-1">
              {ci.currentCareerProfile}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{ci.profileSummary}</p>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold text-slate-700 mb-2">
              Verified Existing Strengths
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {ci.existingStrengths.map((str, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{str}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Suitable Job Roles */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-4">
            <Target className="h-4 w-4 text-slate-600" />
            <h3>Suitable Job Roles</h3>
          </div>
          <div className="space-y-4">
            {ci.suitableJobRoles.map((role) => (
              <div key={role.role} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{role.role}</span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    {role.readinessScore}% ready
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${role.readinessScore}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500">{role.rationale}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Separated Skill Inventory Breakdown */}
      {ci.skillInventoryAnalysis && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Grounded Skill Inventory Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Separates verified target-role skills, unsubstantiated listed skills, skills to improve, missing skills, and out-of-scope background.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5">
              <div className="font-semibold text-emerald-800">
                Already Possessed ({ci.skillInventoryAnalysis.skillsAlreadyPossessed.length})
              </div>
              <p className="text-slate-600 leading-relaxed">
                {ci.skillInventoryAnalysis.skillsAlreadyPossessed.join(', ') || 'None verified yet'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5">
              <div className="font-semibold text-amber-800">
                Listed, Not Demonstrated ({ci.skillInventoryAnalysis.skillsListedNotDemonstrated.length})
              </div>
              <p className="text-slate-600 leading-relaxed">
                {ci.skillInventoryAnalysis.skillsListedNotDemonstrated.join(', ') || 'None'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5">
              <div className="font-semibold text-blue-800">
                Skills to Improve ({ci.skillInventoryAnalysis.skillsToImprove.length})
              </div>
              <p className="text-slate-600 leading-relaxed">
                {ci.skillInventoryAnalysis.skillsToImprove.join(', ') || 'None'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5">
              <div className="font-semibold text-red-800">
                Skills to Learn ({ci.skillInventoryAnalysis.skillsToLearn.length})
              </div>
              <p className="text-slate-600 leading-relaxed">
                {ci.skillInventoryAnalysis.skillsToLearn.slice(0, 8).join(', ') || 'None'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-700">
                Outside Role Scope ({ci.skillInventoryAnalysis.irrelevantSkillsToTargetRole.length})
              </div>
              <p className="text-slate-500 leading-relaxed">
                {ci.skillInventoryAnalysis.irrelevantSkillsToTargetRole.slice(0, 8).join(', ') || 'None'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Prioritized Skills to Learn Next */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Prioritized Skills to Learn Next
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Targeted recommendations tied to your actual resume gaps and career goal
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Skill</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Why It Matters</th>
                <th className="py-3 px-4">Goal Alignment</th>
                <th className="py-3 px-6">Demonstration Project</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ci.skillsToLearnNext.map((rec, idx) => (
                <tr key={`${rec.skill}-${idx}`} className="hover:bg-slate-50/60 align-top">
                  <td className="py-3.5 px-6 font-semibold text-slate-900 whitespace-nowrap">
                    {rec.skill}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`font-semibold ${
                        rec.priority === 'High'
                          ? 'text-red-700'
                          : rec.priority === 'Medium'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {rec.priority}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 min-w-[200px]">{rec.whyImportant}</td>
                  <td className="py-3.5 px-4 text-slate-600 min-w-[180px]">
                    {rec.careerGoalAlignment}
                  </td>
                  <td className="py-3.5 px-6 text-slate-700 min-w-[220px]">
                    {rec.demonstrationProject}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recommended Projects to Build */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Layers className="h-4 w-4 text-slate-700" />
          <h2>Recommended Projects to Build</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {ci.recommendedProjects.map((proj, idx) => (
            <div
              key={`${proj.title}-${idx}`}
              className="rounded-lg border border-slate-200 p-4 flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="text-xs text-slate-500">
                  {proj.difficulty} · {proj.targetSkills.join(', ')}
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mt-1">{proj.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{proj.description}</p>
              </div>
              <div className="border-t border-slate-100 pt-2.5 text-xs text-slate-700">
                <strong className="text-slate-900">Outcome:</strong> {proj.expectedOutcome}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 30 / 60 / 90-Day Career Development Roadmap */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Structured 30 / 60 / 90-Day Learning Roadmap
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {ci.roadmap.map((phase) => (
            <div key={phase.phase} className="rounded-lg border border-slate-200 p-5 space-y-3">
              <div>
                <div className="text-xs font-semibold text-blue-600">{phase.phase}</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">{phase.focus}</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">Action Items</div>
                <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                  {phase.objectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-semibold text-slate-700 mb-1">Key Deliverables</div>
                <ul className="space-y-1 text-xs text-emerald-800 list-disc pl-4">
                  {phase.deliverables.map((del, idx) => (
                    <li key={idx}>{del}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
