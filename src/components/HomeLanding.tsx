import React from 'react';
import {
  Plus,
  FolderOpen,
  Copy,
  Trash2,
  Upload,
  Clock,
  Layers,
  DoorOpen,
  Square,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { HomeProject } from '../types/home';
import { SavedProjectRecord } from '../utils/projectStore';
import { formatCompactArea } from '../utils/units';

interface HomeLandingProps {
  projects: SavedProjectRecord[];
  toast: string | null;
  onOpenProject: (record: SavedProjectRecord) => void;
  onCreateFromTemplate: (key: 'duplex' | 'courtyard' | 'spiral' | 'blank') => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onImportJson: (file: File) => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Saved just now';
  if (diffSec < 3600) return `Saved ${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `Saved ${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString();
}

function projectFloorArea(proj: HomeProject): number {
  return proj.floors.reduce((acc, f) => acc + f.width * f.depth, 0);
}

export const HomeLanding: React.FC<HomeLandingProps> = ({
  projects,
  toast,
  onOpenProject,
  onCreateFromTemplate,
  onDuplicateProject,
  onDeleteProject,
  onImportJson,
}) => {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0a0f18] text-slate-100 flex flex-col">
      {/* 2ND FILE BACKGROUND (Black letterbox bars cropped out cleanly) */}
      <img
        src="/assets/aistudio/home_hero_bg.jpg"
        alt="Modern architectural home background"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Architectural legibility scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070b13]/92 via-[#090e18]/78 to-[#070b13]/90"
      />

      {/* TOP BAR */}
      <header className="relative z-10 h-14 shrink-0 px-6 border-b border-white/10 bg-[#080d16]/75 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center font-display font-bold text-white text-sm shadow-lg">
            A3D
          </div>
          <div>
            <h1 className="font-display text-base font-bold tracking-tight text-white leading-none">
              ArchStudio 3D
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5">
              2D CAD & 3D Realistic Smart Home Designer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span>Import JSON</span>
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportJson(f);
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => onCreateFromTemplate('blank')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white shadow-lg cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Home Project</span>
          </button>
        </div>
      </header>

      {/* MAIN FIRST-INTERFACE CONTENT */}
      <main className="relative z-10 flex-1 min-h-0 px-6 py-5 flex items-center justify-center">
        <div className="w-full max-w-7xl h-full max-h-[760px] grid grid-cols-12 gap-6 items-stretch">
          {/* LEFT SHOWCASE: 1ST FILE ANIMATION PLAYS ON APP OPEN */}
          <section className="col-span-12 md:col-span-4 lg:col-span-4 flex flex-col justify-center min-h-0">
            <div className="relative h-full max-h-[680px] rounded-2xl overflow-hidden border border-white/15 bg-[#090d16]/85 shadow-2xl flex flex-col">
              <div className="relative flex-1 min-h-0 bg-black/40 overflow-hidden">
                <video
                  src="/assets/aistudio/Create_home_animation_f473e8eb_66678030.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#070b13] via-[#070b13]/75 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-sky-300">
                    3D Smart Home Showcase
                  </div>
                  <div className="font-display text-lg font-bold text-white leading-snug mt-0.5">
                    Design Every Wall, Stair & Ceiling Cut in 3D
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT WORKSPACE: MULTI-PROJECT HUB & STARTER TEMPLATES */}
          <section className="col-span-12 md:col-span-8 lg:col-span-8 flex flex-col min-h-0 bg-[#0b111c]/82 border border-white/12 rounded-2xl p-5 shadow-2xl">
            {/* QUICK START TEMPLATES */}
            <div className="shrink-0">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Start a New Project</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Auto-saves automatically when you go Back
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {(
                  [
                    ['blank', 'Blank Custom Plot', '8×6m empty custom walls'],
                    ['duplex', 'Modern Duplex Villa', 'Floating stairs + ceiling cut'],
                    ['courtyard', 'Courtyard L-Stair', 'L-stairs + skylight atrium'],
                    ['spiral', 'Spiral Loft Studio', 'Helical stairs + round cut'],
                  ] as const
                ).map(([key, title, desc]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onCreateFromTemplate(key)}
                    className="group text-left p-3 rounded-xl bg-[#111927]/90 hover:bg-sky-600/20 border border-slate-700/70 hover:border-sky-500/70 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-white truncate">{title}</span>
                      <Plus className="w-3.5 h-3.5 text-sky-400 shrink-0 group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 truncate">{desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* SAVED PROJECTS LIST (MULTI-PROJECT) */}
            <div className="mt-5 flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between mb-2.5 shrink-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <FolderOpen className="w-4 h-4 text-sky-400" />
                  <span>Saved Projects ({projects.length})</span>
                </div>
                {projects[0] && (
                  <button
                    type="button"
                    onClick={() => onOpenProject(projects[0])}
                    className="flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    <span>Continue Latest</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {projects.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700/80 bg-[#0d1421]/60 p-8 text-center">
                  <div className="text-sm font-medium text-slate-300">No saved projects yet</div>
                  <p className="text-xs text-slate-400 mt-1">
                    Click New Home Project above to create your first 3D design.
                  </p>
                </div>
              ) : (
                <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 lg:grid-cols-2 gap-3 content-start">
                  {projects.map((rec) => {
                    const p = rec.project;
                    const area = projectFloorArea(p);
                    return (
                      <div
                        key={rec.id}
                        className="group rounded-xl bg-[#111927]/95 border border-slate-700/75 hover:border-sky-500/70 p-3.5 flex flex-col justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-white truncate">
                              {rec.name}
                            </h3>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                              <Clock className="w-3 h-3 text-slate-500" />
                              <span>{formatRelativeTime(rec.updatedAt)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular uppercase text-sky-400">
                                {p.unit}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onDuplicateProject(rec.id)}
                              title="Duplicate project"
                              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProject(rec.id)}
                              title="Delete project"
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                          <div className="bg-[#0a101a] border border-slate-800 rounded-md px-2 py-1.5">
                            <div className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Square className="w-2.5 h-2.5" />
                              <span>Walls</span>
                            </div>
                            <div className="font-mono-tabular font-semibold text-slate-200 mt-0.5">
                              {p.walls.length}
                            </div>
                          </div>
                          <div className="bg-[#0a101a] border border-slate-800 rounded-md px-2 py-1.5">
                            <div className="text-[10px] text-slate-500 flex items-center gap-1">
                              <DoorOpen className="w-2.5 h-2.5" />
                              <span>D / W</span>
                            </div>
                            <div className="font-mono-tabular font-semibold text-slate-200 mt-0.5">
                              {p.doors.length}/{p.windows.length}
                            </div>
                          </div>
                          <div className="bg-[#0a101a] border border-slate-800 rounded-md px-2 py-1.5">
                            <div className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Layers className="w-2.5 h-2.5" />
                              <span>Stairs</span>
                            </div>
                            <div className="font-mono-tabular font-semibold text-slate-200 mt-0.5">
                              {p.stairs.length}
                            </div>
                          </div>
                          <div className="bg-[#0a101a] border border-slate-800 rounded-md px-2 py-1.5">
                            <div className="text-[10px] text-slate-500">Area</div>
                            <div className="font-mono-tabular font-semibold text-sky-300 mt-0.5 truncate">
                              {formatCompactArea(area, p.unit)}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenProject(rec)}
                          className="w-full py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <span>Open in 2D & 3D Studio</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 bg-slate-900 border border-sky-500/50 text-slate-100 text-xs px-4 py-2 rounded-lg shadow-xl z-50">
          {toast}
        </div>
      )}
    </div>
  );
};
