import React from 'react';
import {
  MousePointer2,
  Square,
  DoorOpen,
  AppWindow,
  TrendingUp,
  Layers,
  Grid2x2,
  Armchair,
  Upload,
} from 'lucide-react';
import { HomeProject, MainCategory } from '../types/home';
import { formatCompactArea } from '../utils/units';

interface LeftSidebarProps {
  activeCategory: MainCategory;
  onSelectCategory: (cat: MainCategory) => void;
  project: HomeProject;
  collapsed: boolean;
}

const CATEGORIES: {
  id: MainCategory;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'select', label: 'Select & Edit', hint: 'Inspect any item', icon: MousePointer2 },
  { id: 'walls', label: 'Walls', hint: 'Custom H & W', icon: Square },
  { id: 'doors', label: 'Doors', hint: '6 door types', icon: DoorOpen },
  { id: 'windows', label: 'Windows', hint: '6 window types', icon: AppWindow },
  { id: 'stairs', label: 'Stairs', hint: 'Auto ceiling cut', icon: TrendingUp },
  { id: 'ceiling', label: 'Ceiling & Roof', hint: 'Cutouts & slab', icon: Layers },
  { id: 'floors', label: 'Floors', hint: 'Room finishes', icon: Grid2x2 },
  { id: 'furniture', label: 'Furniture', hint: 'Smart & decor', icon: Armchair },
  { id: 'upload', label: 'Upload & Plans', hint: 'Files & templates', icon: Upload },
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeCategory,
  onSelectCategory,
  project,
  collapsed,
}) => {
  if (collapsed) return null;

  const totalFloorArea = project.floors.reduce((acc, f) => acc + f.width * f.depth, 0);
  const stairCutCount = project.ceiling.autoCutStairs
    ? project.stairs.filter((s) => s.cutCeiling).length
    : 0;

  return (
    <aside className="w-[10%] min-w-[96px] shrink-0 bg-[#121722] border-r border-slate-800/90 flex flex-col justify-between h-full overflow-y-auto">
      <div className="p-1.5 space-y-1">
        <div className="px-1.5 py-1 text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate">
          Options
        </div>
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              title={`${cat.label} — ${cat.hint}`}
              className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] xl:text-xs font-medium leading-tight whitespace-nowrap truncate">
                  {cat.label}
                </div>
                <div
                  className={`hidden 2xl:block text-[10px] leading-tight whitespace-nowrap truncate mt-0.5 ${
                    active ? 'text-sky-100' : 'text-slate-500'
                  }`}
                >
                  {cat.hint}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-2 border-t border-slate-800/80 space-y-1.5 text-[11px]">
        <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400 truncate">
          Summary
        </div>
        <div className="space-y-1">
          <div className="bg-[#0e131d] border border-slate-800 rounded px-1.5 py-1 flex items-center justify-between gap-1">
            <span className="text-[10px] text-slate-500 truncate">Area</span>
            <span className="font-mono-tabular text-[10px] font-semibold text-slate-200 shrink-0">
              {formatCompactArea(totalFloorArea, project.unit)}
            </span>
          </div>
          <div className="bg-[#0e131d] border border-slate-800 rounded px-1.5 py-1 flex items-center justify-between gap-1">
            <span className="text-[10px] text-slate-500 truncate">Walls</span>
            <span className="font-mono-tabular text-[10px] font-semibold text-slate-200 shrink-0">
              {project.walls.length}
            </span>
          </div>
          <div className="bg-[#0e131d] border border-slate-800 rounded px-1.5 py-1 flex items-center justify-between gap-1">
            <span className="text-[10px] text-slate-500 truncate">D / W</span>
            <span className="font-mono-tabular text-[10px] font-semibold text-slate-200 shrink-0">
              {project.doors.length}/{project.windows.length}
            </span>
          </div>
          <div className="bg-[#0e131d] border border-slate-800 rounded px-1.5 py-1 flex items-center justify-between gap-1">
            <span className="text-[10px] text-slate-500 truncate">Cuts</span>
            <span className="font-mono-tabular text-[10px] font-semibold text-amber-400 shrink-0">
              {stairCutCount + project.manualCutouts.length}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
