import React, { useEffect, useRef, useState } from 'react';
import {
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Lightbulb,
  DoorOpen,
  Layers,
  Undo2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Settings,
  X,
  ArrowLeft,
  Save,
} from 'lucide-react';
import {
  CeilingCutout,
  Door,
  DoorType,
  FloorMaterialId,
  FurnitureType,
  HomeProject,
  MainCategory,
  MeasurementUnit,
  SelectedEntity,
  StairType,
  TimeOfDay,
  ViewMode,
  Wall,
  WindowItem,
  WindowType,
} from './types/home';
import {
  createBlankLotTemplate,
  createDuplexVillaTemplate,
  createLStairCourtyardTemplate,
  createSpiralLoftTemplate,
  DOOR_CATALOG,
  FURNITURE_CATALOG,
  STAIR_CATALOG,
  WINDOW_CATALOG,
} from './data/catalogs';
import { CameraPreset, Viewport3D } from './components/Viewport3D';
import { Viewport2D } from './components/Viewport2D';
import { LeftSidebar } from './components/LeftSidebar';
import { RightInspector } from './components/RightInspector';
import { HomeLanding } from './components/HomeLanding';
import { computeWallMetrics } from './engine/archBuilders';
import {
  formatLength,
  fromMeters,
  getDisplayStep,
  toMeters,
} from './utils/units';
import {
  createProjectRecord,
  deleteProjectRecord,
  duplicateProjectRecord,
  loadSavedProjects,
  SavedProjectRecord,
  saveProjectRecord,
} from './utils/projectStore';

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [savedProjects, setSavedProjects] = useState<SavedProjectRecord[]>(loadSavedProjects);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [project, setProject] = useState<HomeProject>(() => createDuplexVillaTemplate());
  const [history, setHistory] = useState<HomeProject[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [activeCategory, setActiveCategory] = useState<MainCategory>('doors');
  const [selected, setSelected] = useState<SelectedEntity>(null);

  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  const [wallDrawMode, setWallDrawMode] = useState(false);
  const [defaultWallHeight, setDefaultWallHeight] = useState(3.3);
  const [defaultWallThickness, setDefaultWallThickness] = useState(0.22);

  const [activeDoorType, setActiveDoorType] = useState<DoorType>('single_panel');
  const [activeWindowType, setActiveWindowType] = useState<WindowType>('casement');
  const [activeStairType, setActiveStairType] = useState<StairType>('floating');
  const [activeFurnitureType, setActiveFurnitureType] = useState<FurnitureType>('sofa');

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState(0);

  const snapshotFnRef = useRef<(() => string | null) | null>(null);
  const dragStartProjectRef = useRef<HomeProject | null>(null);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const projectRef = useRef<HomeProject>(project);
  const activeProjectIdRef = useRef<string | null>(activeProjectId);
  projectRef.current = project;
  activeProjectIdRef.current = activeProjectId;

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  useEffect(() => {
    if (!settingsOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('mousedown', onDocDown);
    return () => window.removeEventListener('mousedown', onDocDown);
  }, [settingsOpen]);

  // Continuous debounced auto-save for active multi-project
  useEffect(() => {
    if (!activeProjectId) return;
    const timer = window.setTimeout(() => {
      const updated = saveProjectRecord(activeProjectId, project);
      setSavedProjects(updated);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [activeProjectId, project]);

  // Flush auto-save on browser tab close or browser Back button (popstate)
  useEffect(() => {
    const flushAutoSave = () => {
      const id = activeProjectIdRef.current;
      if (id) {
        const updated = saveProjectRecord(id, projectRef.current);
        setSavedProjects(updated);
      }
    };
    const onPopState = () => {
      if (activeProjectIdRef.current) {
        flushAutoSave();
        setActiveProjectId(null);
        setSelected(null);
        setSettingsOpen(false);
        showToast('Project auto-saved');
      }
    };
    window.addEventListener('beforeunload', flushAutoSave);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeunload', flushAutoSave);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const enterEditorWithProject = (id: string, proj: HomeProject) => {
    setActiveProjectId(id);
    setProject(proj);
    setHistory([]);
    setSelected(null);
    setWallDrawMode(false);
    setSettingsOpen(false);
    try {
      window.history.pushState({ archstudioEditor: true, id }, '');
    } catch {
      // ignore history errors in sandboxed iframes
    }
  };

  const handleOpenProject = (record: SavedProjectRecord) => {
    enterEditorWithProject(record.id, record.project);
  };

  const handleCreateFromTemplate = (key: 'duplex' | 'courtyard' | 'spiral' | 'blank') => {
    const tpl =
      key === 'duplex'
        ? createDuplexVillaTemplate()
        : key === 'courtyard'
        ? createLStairCourtyardTemplate()
        : key === 'spiral'
        ? createSpiralLoftTemplate()
        : createBlankLotTemplate();

    const baseName = tpl.name;
    const exists = savedProjects.some((r) => r.name === baseName);
    if (exists) {
      tpl.name = `${baseName} ${savedProjects.length + 1}`;
    }
    const { record, records } = createProjectRecord(tpl);
    setSavedProjects(records);
    enterEditorWithProject(record.id, record.project);
    showToast(`Created "${record.name}"`);
  };

  const handleDuplicateProject = (id: string) => {
    const updated = duplicateProjectRecord(id);
    setSavedProjects(updated);
    showToast('Project duplicated');
  };

  const handleDeleteProject = (id: string) => {
    const updated = deleteProjectRecord(id);
    setSavedProjects(updated);
    showToast('Project deleted');
  };

  const handleImportJsonToProjects = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as HomeProject;
        if (parsed && Array.isArray(parsed.walls) && parsed.ceiling) {
          const { record, records } = createProjectRecord(parsed);
          setSavedProjects(records);
          enterEditorWithProject(record.id, record.project);
          showToast(`Imported "${record.name}"`);
        } else {
          showToast('Invalid home design file');
        }
      } catch {
        showToast('Could not read JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleSaveCurrentProject = () => {
    if (!activeProjectId) return;
    const updated = saveProjectRecord(activeProjectId, project);
    setSavedProjects(updated);
    showToast(`Saved "${project.name || 'Project'}"`);
  };

  const handleBackToHome = () => {
    if (activeProjectId) {
      const updated = saveProjectRecord(activeProjectId, project);
      setSavedProjects(updated);
    }
    setActiveProjectId(null);
    setSelected(null);
    setSettingsOpen(false);
    try {
      if (window.history.state?.archstudioEditor) {
        window.history.replaceState(null, '');
      }
    } catch {
      // ignore
    }
    showToast('Project auto-saved');
  };

  const commitProject = (updater: (prev: HomeProject) => HomeProject, saveHistory = true) => {
    setProject((prev) => {
      if (saveHistory) {
        setHistory((h) => [...h.slice(-19), prev]);
      }
      return updater(prev);
    });
  };

  const handleCommitDrag = () => {
    if (dragStartProjectRef.current) {
      const before = dragStartProjectRef.current;
      dragStartProjectRef.current = null;
      setHistory((h) => [...h.slice(-19), before]);
    }
  };

  const handleSelect = (entity: SelectedEntity) => {
    setSelected(entity);
    if (entity) {
      setRightCollapsed(false);
    }
  };

  const handleUndo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setProject(previous);
      setSelected(null);
      return h.slice(0, -1);
    });
  };

  const handleSelectCategory = (cat: MainCategory) => {
    setActiveCategory(cat);
    if (cat !== 'walls') {
      setWallDrawMode(false);
    }
    if (rightCollapsed) {
      setRightCollapsed(false);
    }
  };

  const handleAddWall = (x1: number, z1: number, x2: number, z2: number) => {
    const newWall: Wall = {
      id: uid('w'),
      x1,
      z1,
      x2,
      z2,
      height: defaultWallHeight,
      thickness: defaultWallThickness,
      baseY: 0,
      material: 'plaster_white',
      label: `Custom Wall ${project.walls.length + 1}`,
    };
    commitProject((p) => ({ ...p, walls: [...p.walls, newWall] }));
    handleSelect({ kind: 'wall', id: newWall.id });
    showToast(
      `Added wall (H: ${formatLength(defaultWallHeight, project.unit)} · T: ${formatLength(defaultWallThickness, project.unit)})`
    );
  };

  const handleMoveWallEndpoint = (
    wallId: string,
    end: 'start' | 'end',
    x: number,
    z: number
  ) => {
    setProject((p) => {
      if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
      return {
        ...p,
        walls: p.walls.map((w) =>
          w.id === wallId ? (end === 'start' ? { ...w, x1: x, z1: z } : { ...w, x2: x, z2: z }) : w
        ),
      };
    });
  };

  const handleMoveOpeningToWall = (
    kind: 'door' | 'window',
    id: string,
    wallId: string,
    offset: number
  ) => {
    setProject((p) => {
      if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
      const targetWall = p.walls.find((w) => w.id === wallId);
      if (!targetWall) return p;
      const { length } = computeWallMetrics(targetWall);
      if (kind === 'door') {
        return {
          ...p,
          doors: p.doors.map((d) => {
            if (d.id !== id) return d;
            const clampedW = Math.min(d.width, Math.max(0.5, length - 0.16));
            const clampedH = Math.min(d.height, Math.max(1.2, targetWall.height - 0.08));
            const safeOffset = Math.max(0.08, Math.min(length - clampedW - 0.08, offset));
            return { ...d, wallId, offset: safeOffset, width: clampedW, height: clampedH };
          }),
        };
      }
      return {
        ...p,
        windows: p.windows.map((w) => {
          if (w.id !== id) return w;
          const clampedW = Math.min(w.width, Math.max(0.4, length - 0.16));
          const safeOffset = Math.max(0.08, Math.min(length - clampedW - 0.08, offset));
          const maxSill = Math.max(0.1, targetWall.height - 0.45);
          const sillHeight = Math.min(w.sillHeight, maxSill);
          const height = Math.min(w.height, Math.max(0.35, targetWall.height - sillHeight - 0.08));
          return { ...w, wallId, offset: safeOffset, width: clampedW, sillHeight, height };
        }),
      };
    });
  };

  const handleUpdateWall = (id: string, patch: Partial<Wall>) => {
    commitProject((p) => ({
      ...p,
      walls: p.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const handleAddRoomBox = (rw: number, rd: number) => {
    const hw = rw / 2;
    const hd = rd / 2;
    const h = defaultWallHeight;
    const t = defaultWallThickness;
    const ox = 0;
    const oz = 0;
    const walls: Wall[] = [
      { id: uid('w'), x1: ox - hw, z1: oz - hd, x2: ox + hw, z2: oz - hd, height: h, thickness: t, baseY: 0, material: 'plaster_white', label: 'Room North' },
      { id: uid('w'), x1: ox + hw, z1: oz - hd, x2: ox + hw, z2: oz + hd, height: h, thickness: t, baseY: 0, material: 'plaster_white', label: 'Room East' },
      { id: uid('w'), x1: ox + hw, z1: oz + hd, x2: ox - hw, z2: oz + hd, height: h, thickness: t, baseY: 0, material: 'plaster_white', label: 'Room South' },
      { id: uid('w'), x1: ox - hw, z1: oz + hd, x2: ox - hw, z2: oz - hd, height: h, thickness: t, baseY: 0, material: 'plaster_white', label: 'Room West' },
    ];
    commitProject((p) => ({
      ...p,
      walls: [...p.walls, ...walls],
      floors: [
        ...p.floors,
        { id: uid('f'), x: ox, z: oz, width: rw, depth: rd, material: 'oak_wood', label: `Room ${rw}×${rd}` },
      ],
    }));
    showToast(
      `Added ${formatLength(rw, project.unit)} × ${formatLength(rd, project.unit)} room`
    );
  };

  const handlePlaceDoorOnWall = (wallId: string, offset?: number, typeOverride?: DoorType) => {
    const wall = project.walls.find((w) => w.id === wallId);
    if (!wall) return;
    const spec = DOOR_CATALOG.find((d) => d.type === (typeOverride || activeDoorType)) || DOOR_CATALOG[0];
    const { length } = computeWallMetrics(wall);
    const doorW = Math.min(spec.defaultWidth, Math.max(0.65, length - 0.2));
    const doorH = Math.min(spec.defaultHeight, wall.height - 0.1);
    const safeOffset =
      offset !== undefined
        ? Math.max(0.1, Math.min(length - doorW - 0.1, offset))
        : Math.max(0.1, (length - doorW) / 2);

    const door: Door = {
      id: uid('d'),
      wallId,
      offset: safeOffset,
      type: spec.type,
      width: doorW,
      height: doorH,
      frameColor: spec.defaultFrameColor,
      leafColor: spec.defaultLeafColor,
      openAmount: 0.3,
      flipSwing: false,
    };
    commitProject((p) => ({ ...p, doors: [...p.doors, door] }));
    handleSelect({ kind: 'door', id: door.id });
    showToast(`Placed ${spec.name} & cut wall`);
  };

  const handlePlaceWindowOnWall = (wallId: string, offset?: number, typeOverride?: WindowType) => {
    const wall = project.walls.find((w) => w.id === wallId);
    if (!wall) return;
    const spec =
      WINDOW_CATALOG.find((w) => w.type === (typeOverride || activeWindowType)) || WINDOW_CATALOG[0];
    const { length } = computeWallMetrics(wall);
    const winW = Math.min(spec.defaultWidth, Math.max(0.5, length - 0.2));
    const sill = Math.min(spec.defaultSillHeight, Math.max(0.1, wall.height - 0.6));
    const winH = Math.min(spec.defaultHeight, wall.height - sill - 0.1);
    const safeOffset =
      offset !== undefined
        ? Math.max(0.1, Math.min(length - winW - 0.1, offset))
        : Math.max(0.1, (length - winW) / 2);

    const win: WindowItem = {
      id: uid('win'),
      wallId,
      offset: safeOffset,
      type: spec.type,
      width: winW,
      height: winH,
      sillHeight: sill,
      frameColor: spec.defaultFrameColor,
      glassTint: '#93c5fd',
    };
    commitProject((p) => ({ ...p, windows: [...p.windows, win] }));
    handleSelect({ kind: 'window', id: win.id });
    showToast(`Placed ${spec.name} & cut wall`);
  };

  const handlePlaceStair = (x: number, z: number, typeOverride?: StairType) => {
    const spec =
      STAIR_CATALOG.find((s) => s.type === (typeOverride || activeStairType)) || STAIR_CATALOG[0];
    const stair = {
      id: uid('st'),
      x,
      z,
      rotation: 0,
      type: spec.type,
      width: spec.defaultWidth,
      height: project.ceiling.height,
      length: spec.defaultLength,
      steps: spec.defaultSteps,
      railing: 'glass' as const,
      treadMaterial: 'oak' as const,
      cutCeiling: true,
      cutoutMargin: 0.16,
      showGuardrail: true,
    };
    commitProject((p) => ({
      ...p,
      stairs: [...p.stairs, stair],
      ceiling: { ...p.ceiling, autoCutStairs: true },
    }));
    handleSelect({ kind: 'stair', id: stair.id });
    showToast(`Placed ${spec.name} with ceiling cutout`);
  };

  const handlePlaceFurniture = (x: number, z: number, typeOverride?: FurnitureType) => {
    const spec =
      FURNITURE_CATALOG.find((f) => f.type === (typeOverride || activeFurnitureType)) ||
      FURNITURE_CATALOG[0];
    const y = spec.type === 'smart_light' ? Math.max(2.2, project.ceiling.height - 0.35) : 0;
    const item = {
      id: uid('fur'),
      type: spec.type,
      x,
      z,
      y,
      rotation: 0,
      width: spec.width,
      depth: spec.depth,
      height: spec.height,
      color: spec.color,
      smartOn: true,
    };
    commitProject((p) => ({ ...p, furniture: [...p.furniture, item] }));
    handleSelect({ kind: 'furniture', id: item.id });
  };

  const handleDeleteEntity = (sel: NonNullable<SelectedEntity>) => {
    commitProject((p) => {
      switch (sel.kind) {
        case 'wall':
          return {
            ...p,
            walls: p.walls.filter((w) => w.id !== sel.id),
            doors: p.doors.filter((d) => d.wallId !== sel.id),
            windows: p.windows.filter((wn) => wn.wallId !== sel.id),
          };
        case 'door':
          return { ...p, doors: p.doors.filter((d) => d.id !== sel.id) };
        case 'window':
          return { ...p, windows: p.windows.filter((w) => w.id !== sel.id) };
        case 'stair':
          return { ...p, stairs: p.stairs.filter((s) => s.id !== sel.id) };
        case 'cutout':
          return { ...p, manualCutouts: p.manualCutouts.filter((c) => c.id !== sel.id) };
        case 'floor':
          return { ...p, floors: p.floors.filter((f) => f.id !== sel.id) };
        case 'furniture':
          return { ...p, furniture: p.furniture.filter((f) => f.id !== sel.id) };
      }
    });
    setSelected(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Project JSON downloaded');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as HomeProject;
        if (parsed && Array.isArray(parsed.walls) && parsed.ceiling) {
          commitProject(() => parsed);
          setSelected(null);
          showToast(`Loaded "${parsed.name}"`);
        } else {
          showToast('Invalid home design file');
        }
      } catch {
        showToast('Could not read JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleExportSnapshot = () => {
    if (viewMode === '2d') {
      showToast('Switch to 3D or Split view to capture 3D render');
      return;
    }
    const dataUrl = snapshotFnRef.current?.();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '_')}_3d.png`;
    a.click();
    showToast('3D PNG snapshot saved');
  };

  const triggerCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetTrigger((n) => n + 1);
    if (viewMode === '2d') setViewMode('split');
  };

  const timeIcon = (t: TimeOfDay) => {
    if (t === 'morning') return <Sunrise className="w-3.5 h-3.5" />;
    if (t === 'noon') return <Sun className="w-3.5 h-3.5" />;
    if (t === 'sunset') return <Sunset className="w-3.5 h-3.5" />;
    return <Moon className="w-3.5 h-3.5" />;
  };

  const cycleTimeOfDay = () => {
    const order: TimeOfDay[] = ['morning', 'noon', 'sunset', 'night'];
    const idx = order.indexOf(project.smartHome.timeOfDay);
    const next = order[(idx + 1) % order.length];
    setProject((p) => ({ ...p, smartHome: { ...p.smartHome, timeOfDay: next } }));
  };

  if (!activeProjectId) {
    return (
      <HomeLanding
        projects={savedProjects}
        toast={toast}
        onOpenProject={handleOpenProject}
        onCreateFromTemplate={handleCreateFromTemplate}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onImportJson={handleImportJsonToProjects}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0e1117] text-slate-100 overflow-hidden">
      {/* TOP BAR (Landscape Studio Header) */}
      <header className="h-12 shrink-0 bg-[#111620] border-b border-slate-800 px-3 flex items-center justify-between gap-4">
        {/* Zone 1: Back (Auto-Save) + Brand + Panel Collapse */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleBackToHome}
            title="Auto-save & go back to Projects"
            className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-100 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <button
            type="button"
            onClick={() => setLeftCollapsed((c) => !c)}
            title="Toggle left panel"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            {leftCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            ArchStudio 3D
          </span>
          <span className="text-slate-600 hidden sm:inline">/</span>
          <input
            type="text"
            value={project.name}
            onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
            aria-label="Project name"
            className="hidden sm:block bg-transparent border border-transparent hover:border-slate-700 focus:border-sky-500 rounded px-2 py-0.5 text-xs text-slate-300 focus:outline-none w-40 truncate"
          />
        </div>

        {/* Zone 2: View Switcher & Camera Presets */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-[#0b0f17] border border-slate-800 rounded-lg p-0.5">
            {(
              [
                ['split', '2D + 3D'],
                ['3d', '3D Realistic'],
                ['2d', '2D Plan'],
              ] as [ViewMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  viewMode === mode
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="hidden lg:flex items-center bg-[#0b0f17] border border-slate-800 rounded-lg p-0.5">
            {(
              [
                ['iso', 'Iso'],
                ['top', 'Top Cut'],
                ['stairwell', 'Stair Cut'],
                ['interior', 'Walk-In'],
              ] as [CameraPreset, string][]
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                onClick={() => triggerCameraPreset(preset)}
                className={`px-2 py-1 text-[11px] rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  cameraPreset === preset && cameraPresetTrigger > 0
                    ? 'bg-slate-800 text-sky-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Zone 3: Smart Home & Workspace Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSaveCurrentProject}
            title="Save current project"
            className="flex items-center gap-1 px-2 py-1.5 rounded text-xs bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo"
            className="flex items-center gap-1 px-2 py-1.5 rounded text-xs bg-slate-800/70 hover:bg-slate-800 disabled:opacity-35 text-slate-200 cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Undo</span>
          </button>

          <button
            type="button"
            onClick={cycleTimeOfDay}
            title="Cycle sunlight time of day"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs bg-slate-800/70 hover:bg-slate-800 text-slate-200 capitalize cursor-pointer"
          >
            {timeIcon(project.smartHome.timeOfDay)}
            <span className="hidden md:inline">{project.smartHome.timeOfDay}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setProject((p) => ({
                ...p,
                smartHome: {
                  ...p.smartHome,
                  interiorLightsOn: !p.smartHome.interiorLightsOn,
                },
              }))
            }
            title="Toggle smart interior lights"
            className={`flex items-center gap-1 px-2 py-1.5 rounded text-xs cursor-pointer ${
              project.smartHome.interiorLightsOn
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-slate-800/70 text-slate-400 hover:text-white'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Lights</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setProject((p) => ({
                ...p,
                smartHome: { ...p.smartHome, doorsOpen: !p.smartHome.doorsOpen },
              }))
            }
            title="Open or close all doors"
            className={`flex items-center gap-1 px-2 py-1.5 rounded text-xs cursor-pointer ${
              project.smartHome.doorsOpen
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'bg-slate-800/70 text-slate-400 hover:text-white'
            }`}
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Doors</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setProject((p) => ({
                ...p,
                ceiling: { ...p.ceiling, visible: !p.ceiling.visible },
              }))
            }
            title="Toggle ceiling slab visibility"
            className={`flex items-center gap-1 px-2 py-1.5 rounded text-xs cursor-pointer ${
              project.ceiling.visible
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'bg-slate-800/70 text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Ceiling</span>
          </button>

          <div ref={settingsRef} className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              title="Unit & Studio Settings (Meter / Inch / Feet)"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs cursor-pointer ${
                settingsOpen
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800/70 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Settings</span>
              <span className="font-mono-tabular text-[10px] px-1 py-0.2 rounded bg-slate-900/70 text-sky-300">
                {project.unit.toUpperCase()}
              </span>
            </button>

            {settingsOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-[#141b29] border border-slate-700 rounded-xl shadow-2xl p-4 z-50 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">Studio Settings</div>
                    <div className="text-[11px] text-slate-400">
                      Change global measurement unit & ratio
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-slate-300">
                    Measurement Unit (All Views & Sliders)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['m', 'Meter (m)', '1.00 m'],
                        ['in', 'Inch (in)', '39.37 in/m'],
                        ['ft', 'Feet (ft)', '3.28 ft/m'],
                      ] as [MeasurementUnit, string, string][]
                    ).map(([u, title, sub]) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          setProject((p) => ({ ...p, unit: u }));
                          showToast(`All units switched to ${title}`);
                        }}
                        className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          project.unit === u
                            ? 'bg-sky-600/25 border-sky-500 text-white'
                            : 'bg-[#0e131d] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs font-semibold">{title}</div>
                        <div className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                          {sub}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="bg-[#0b0f17] border border-slate-800 rounded-md px-2.5 py-1.5 text-[10px] font-mono-tabular text-slate-400">
                    Ratio: 1.00 m = 39.37 in = 3.281 ft · 1 in = 0.0254 m
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-medium text-slate-300">
                    Default New Wall Size ({project.unit})
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Default Height</span>
                      <span className="font-mono-tabular text-sky-300">
                        {formatLength(defaultWallHeight, project.unit)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={fromMeters(0.5, project.unit)}
                      max={fromMeters(6.0, project.unit)}
                      step={getDisplayStep(0.1, project.unit)}
                      value={fromMeters(defaultWallHeight, project.unit)}
                      onChange={(e) =>
                        setDefaultWallHeight(
                          Math.max(0.5, Math.min(6.0, toMeters(parseFloat(e.target.value), project.unit)))
                        )
                      }
                      className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Default Thickness</span>
                      <span className="font-mono-tabular text-sky-300">
                        {formatLength(defaultWallThickness, project.unit)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={fromMeters(0.08, project.unit)}
                      max={fromMeters(0.45, project.unit)}
                      step={getDisplayStep(0.01, project.unit)}
                      value={fromMeters(defaultWallThickness, project.unit)}
                      onChange={(e) =>
                        setDefaultWallThickness(
                          Math.max(0.08, Math.min(0.45, toMeters(parseFloat(e.target.value), project.unit)))
                        )
                      }
                      className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Display Ratio</span>
                  <span className="font-mono-tabular text-slate-200">
                    Left 10% · View 70% · Right 20%
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setRightCollapsed((c) => !c)}
            title="Toggle right options panel"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            {rightCollapsed ? (
              <PanelRightOpen className="w-4 h-4" />
            ) : (
              <PanelRightClose className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* LANDSCAPE 3-COLUMN WORKSPACE: LEFT OPTIONS + MIDDLE DESIGN + RIGHT SUB-OPTIONS */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSidebar
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          project={project}
          collapsed={leftCollapsed}
        />

        {/* MIDDLE DESIGN CANVAS */}
        <main className="flex-1 min-w-0 h-full relative flex bg-[#0b0f17]">
          {(viewMode === '2d' || viewMode === 'split') && (
            <div
              className={`h-full relative ${
                viewMode === 'split'
                  ? 'w-1/2 border-r border-slate-800'
                  : 'w-full'
              }`}
            >
              <Viewport2D
                project={project}
                selected={selected}
                activeCategory={activeCategory}
                activeDoorType={activeDoorType}
                activeWindowType={activeWindowType}
                activeStairType={activeStairType}
                activeFurnitureType={activeFurnitureType}
                wallDrawMode={wallDrawMode}
                onSelect={handleSelect}
                onAddWall={handleAddWall}
                onMoveWallEndpoint={handleMoveWallEndpoint}
                onPlaceDoorOnWall={(wallId, offset) => handlePlaceDoorOnWall(wallId, offset)}
                onPlaceWindowOnWall={(wallId, offset) => handlePlaceWindowOnWall(wallId, offset)}
                onMoveOpeningToWall={handleMoveOpeningToWall}
                onPlaceStair={(x, z) => handlePlaceStair(x, z)}
                onMoveStair={(id, x, z) =>
                  setProject((p) => {
                    if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
                    return {
                      ...p,
                      stairs: p.stairs.map((s) => (s.id === id ? { ...s, x, z } : s)),
                    };
                  })
                }
                onPlaceFurniture={(x, z) => handlePlaceFurniture(x, z)}
                onMoveFurniture={(id, x, z) =>
                  setProject((p) => {
                    if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
                    return {
                      ...p,
                      furniture: p.furniture.map((f) => (f.id === id ? { ...f, x, z } : f)),
                    };
                  })
                }
                onMoveCutout={(id, x, z) =>
                  setProject((p) => {
                    if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
                    return {
                      ...p,
                      manualCutouts: p.manualCutouts.map((c) =>
                        c.id === id ? { ...c, x, z } : c
                      ),
                    };
                  })
                }
                onCommitDrag={handleCommitDrag}
              />
            </div>
          )}

          {(viewMode === '3d' || viewMode === 'split') && (
            <div className={`h-full relative ${viewMode === 'split' ? 'w-1/2' : 'w-full'}`}>
              <Viewport3D
                project={project}
                selected={selected}
                activeCategory={activeCategory}
                wallDrawMode={wallDrawMode}
                defaultWallHeight={defaultWallHeight}
                defaultWallThickness={defaultWallThickness}
                onSelect={handleSelect}
                onAddWall={handleAddWall}
                onPlaceDoorOnWall={(wallId, offset) => handlePlaceDoorOnWall(wallId, offset)}
                onPlaceWindowOnWall={(wallId, offset) => handlePlaceWindowOnWall(wallId, offset)}
                onMoveOpeningToWall={handleMoveOpeningToWall}
                onPlaceStair={(x, z) => handlePlaceStair(x, z)}
                onMoveStair={(id, x, z) =>
                  setProject((p) => {
                    if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
                    return {
                      ...p,
                      stairs: p.stairs.map((s) => (s.id === id ? { ...s, x, z } : s)),
                    };
                  })
                }
                onPlaceFurniture={(x, z) => handlePlaceFurniture(x, z)}
                onMoveFurniture={(id, x, z) =>
                  setProject((p) => {
                    if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
                    return {
                      ...p,
                      furniture: p.furniture.map((f) => (f.id === id ? { ...f, x, z } : f)),
                    };
                  })
                }
                onMoveCutout={(id, x, z) =>
                  setProject((p) => {
                    if (!dragStartProjectRef.current) dragStartProjectRef.current = p;
                    return {
                      ...p,
                      manualCutouts: p.manualCutouts.map((c) =>
                        c.id === id ? { ...c, x, z } : c
                      ),
                    };
                  })
                }
                onCommitDrag={handleCommitDrag}
                cameraPreset={cameraPreset}
                cameraPresetTrigger={cameraPresetTrigger}
                onRegisterSnapshot={(fn) => {
                  snapshotFnRef.current = fn;
                }}
              />
              <div className="pointer-events-none absolute top-3 left-3 bg-[#111827]/90 border border-slate-700/70 px-2.5 py-1 rounded text-[11px] text-slate-300">
                <span className="font-mono-tabular text-amber-400">3D REALISTIC</span>
                <span aria-hidden="true"> · </span>
                <span>Click to inspect sizes · Drag doors, windows & furniture</span>
              </div>
            </div>
          )}

          {toast && (
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900 border border-sky-500/40 text-slate-100 text-xs px-3.5 py-2 rounded-lg shadow-lg z-20">
              {toast}
            </div>
          )}
        </main>

        {/* RIGHT DYNAMIC SUB-OPTIONS & CUSTOMIZER */}
        <RightInspector
          project={project}
          activeCategory={activeCategory}
          selected={selected}
          collapsed={rightCollapsed}
          wallDrawMode={wallDrawMode}
          defaultWallHeight={defaultWallHeight}
          defaultWallThickness={defaultWallThickness}
          activeDoorType={activeDoorType}
          activeWindowType={activeWindowType}
          activeStairType={activeStairType}
          activeFurnitureType={activeFurnitureType}
          onSetWallDrawMode={setWallDrawMode}
          onSetDefaultWallHeight={setDefaultWallHeight}
          onSetDefaultWallThickness={setDefaultWallThickness}
          onSetActiveDoorType={setActiveDoorType}
          onSetActiveWindowType={setActiveWindowType}
          onSetActiveStairType={setActiveStairType}
          onSetActiveFurnitureType={setActiveFurnitureType}
          onSelect={handleSelect}
          onUpdateWall={handleUpdateWall}
          onDeleteEntity={handleDeleteEntity}
          onAddRoomBox={handleAddRoomBox}
          onAddDoorToWall={(wallId, type) => handlePlaceDoorOnWall(wallId, undefined, type)}
          onUpdateDoor={(id, patch) =>
            commitProject((p) => ({
              ...p,
              doors: p.doors.map((d) => (d.id === id ? { ...d, ...patch } : d)),
            }))
          }
          onAddWindowToWall={(wallId, type) => handlePlaceWindowOnWall(wallId, undefined, type)}
          onUpdateWindow={(id, patch) =>
            commitProject((p) => ({
              ...p,
              windows: p.windows.map((w) => (w.id === id ? { ...w, ...patch } : w)),
            }))
          }
          onPlaceStair={handlePlaceStair}
          onUpdateStair={(id, patch) =>
            commitProject((p) => ({
              ...p,
              stairs: p.stairs.map((s) => (s.id === id ? { ...s, ...patch } : s)),
            }))
          }
          onFocusStairwell={() => triggerCameraPreset('stairwell')}
          onUpdateCeiling={(patch) =>
            commitProject((p) => ({ ...p, ceiling: { ...p.ceiling, ...patch } }))
          }
          onAddManualCutout={() => {
            const cut: CeilingCutout = {
              id: uid('cut'),
              x: 0,
              z: 0,
              width: 2.0,
              depth: 2.0,
              rotation: 0,
              label: 'Skylight Cut',
            };
            commitProject((p) => ({
              ...p,
              manualCutouts: [...p.manualCutouts, cut],
              ceiling: { ...p.ceiling, visible: true },
            }));
            setSelected({ kind: 'cutout', id: cut.id });
            showToast('Added skylight ceiling cutout');
          }}
          onUpdateCutout={(id, patch) =>
            commitProject((p) => ({
              ...p,
              manualCutouts: p.manualCutouts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
            }))
          }
          onAddFloorZone={(mat: FloorMaterialId) => {
            const fz = {
              id: uid('f'),
              x: 0,
              z: 0,
              width: 4.5,
              depth: 4.5,
              material: mat,
              label: 'Custom Zone',
            };
            commitProject((p) => ({ ...p, floors: [...p.floors, fz] }));
            setSelected({ kind: 'floor', id: fz.id });
          }}
          onUpdateFloor={(id, patch) =>
            commitProject((p) => ({
              ...p,
              floors: p.floors.map((f) => (f.id === id ? { ...f, ...patch } : f)),
            }))
          }
          onPlaceFurniture={handlePlaceFurniture}
          onUpdateFurniture={(id, patch) =>
            commitProject((p) => ({
              ...p,
              furniture: p.furniture.map((f) => (f.id === id ? { ...f, ...patch } : f)),
            }))
          }
          onUpdateBlueprint={(patch) =>
            setProject((p) => ({ ...p, blueprint: { ...p.blueprint, ...patch } }))
          }
          onLoadTemplate={(key) => {
            const tpl =
              key === 'duplex'
                ? createDuplexVillaTemplate()
                : key === 'courtyard'
                ? createLStairCourtyardTemplate()
                : key === 'spiral'
                ? createSpiralLoftTemplate()
                : createBlankLotTemplate();
            commitProject(() => tpl);
            setSelected(null);
            showToast(`Loaded "${tpl.name}"`);
          }}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onExportSnapshot={handleExportSnapshot}
        />
      </div>
    </div>
  );
}
