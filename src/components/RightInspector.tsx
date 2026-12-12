import React, { useEffect, useRef } from 'react';
import {
  Trash2,
  Plus,
  Eye,
  Upload,
  Download,
  Camera,
  RotateCw,
  FlipHorizontal,
  PenTool,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CeilingCutout,
  CeilingMaterialId,
  Door,
  DoorType,
  FloorMaterialId,
  FurnitureType,
  HomeProject,
  MainCategory,
  MeasurementUnit,
  RoofStyle,
  SelectedEntity,
  StairRailing,
  StairTreadMaterial,
  StairType,
  Wall,
  WallMaterialId,
  WindowItem,
  WindowType,
} from '../types/home';
import {
  CEILING_MATERIALS,
  DOOR_CATALOG,
  FLOOR_MATERIALS,
  FURNITURE_CATALOG,
  STAIR_CATALOG,
  WALL_MATERIALS,
  WINDOW_CATALOG,
} from '../data/catalogs';
import { DoorThumbnail, StairThumbnail, WindowThumbnail } from './CatalogThumbnails';
import { computeWallMetrics } from '../engine/archBuilders';
import {
  formatArea,
  formatCompactLength,
  formatLength,
  fromMeters,
  getDisplayStep,
  toMeters,
} from '../utils/units';

interface RightInspectorProps {
  project: HomeProject;
  activeCategory: MainCategory;
  selected: SelectedEntity;
  collapsed: boolean;
  wallDrawMode: boolean;
  defaultWallHeight: number;
  defaultWallThickness: number;
  activeDoorType: DoorType;
  activeWindowType: WindowType;
  activeStairType: StairType;
  activeFurnitureType: FurnitureType;
  onSetWallDrawMode: (v: boolean) => void;
  onSetDefaultWallHeight: (v: number) => void;
  onSetDefaultWallThickness: (v: number) => void;
  onSetActiveDoorType: (t: DoorType) => void;
  onSetActiveWindowType: (t: WindowType) => void;
  onSetActiveStairType: (t: StairType) => void;
  onSetActiveFurnitureType: (t: FurnitureType) => void;
  onSelect: (sel: SelectedEntity) => void;
  onUpdateWall: (id: string, patch: Partial<Wall>) => void;
  onDeleteEntity: (sel: NonNullable<SelectedEntity>) => void;
  onAddRoomBox: (w: number, d: number) => void;
  onAddDoorToWall: (wallId: string, type: DoorType) => void;
  onUpdateDoor: (id: string, patch: Partial<Door>) => void;
  onAddWindowToWall: (wallId: string, type: WindowType) => void;
  onUpdateWindow: (id: string, patch: Partial<WindowItem>) => void;
  onPlaceStair: (x: number, z: number, type?: StairType) => void;
  onUpdateStair: (id: string, patch: Partial<HomeProject['stairs'][number]>) => void;
  onFocusStairwell: () => void;
  onUpdateCeiling: (patch: Partial<HomeProject['ceiling']>) => void;
  onAddManualCutout: () => void;
  onUpdateCutout: (id: string, patch: Partial<CeilingCutout>) => void;
  onAddFloorZone: (mat: FloorMaterialId) => void;
  onUpdateFloor: (id: string, patch: Partial<HomeProject['floors'][number]>) => void;
  onPlaceFurniture: (x: number, z: number, type?: FurnitureType) => void;
  onUpdateFurniture: (id: string, patch: Partial<HomeProject['furniture'][number]>) => void;
  onUpdateBlueprint: (patch: Partial<HomeProject['blueprint']>) => void;
  onLoadTemplate: (key: 'duplex' | 'courtyard' | 'spiral' | 'blank') => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportSnapshot: () => void;
}

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  measurementUnit?: MeasurementUnit;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, unit, measurementUnit, onChange }) => {
  const isLength = measurementUnit !== undefined && unit === undefined;
  const displayUnit = isLength ? measurementUnit : (unit ?? 'm');
  const displayVal = isLength ? fromMeters(value, measurementUnit) : value;
  const displayMin = isLength ? fromMeters(min, measurementUnit) : min;
  const displayMax = isLength ? fromMeters(max, measurementUnit) : max;
  const displayStep = isLength ? getDisplayStep(step, measurementUnit) : step;
  const decimals = isLength
    ? measurementUnit === 'in'
      ? 1
      : 2
    : step < 0.1
    ? 2
    : step < 1
    ? 1
    : 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs gap-2">
        <span className="text-slate-400 truncate">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="number"
            min={Number(displayMin.toFixed(2))}
            max={Number(displayMax.toFixed(2))}
            step={displayStep}
            value={Number(displayVal.toFixed(decimals))}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (!Number.isNaN(parsed)) {
                const rawMeters = isLength ? toMeters(parsed, measurementUnit) : parsed;
                onChange(Math.max(min, Math.min(max, rawMeters)));
              }
            }}
            className="w-16 bg-[#0b0f17] border border-slate-700/80 focus:border-sky-500 rounded px-1.5 py-0.5 text-right font-mono-tabular text-[11px] text-slate-100 focus:outline-none"
          />
          {displayUnit && (
            <span className="font-mono-tabular text-[11px] text-slate-400">{displayUnit}</span>
          )}
        </div>
      </div>
      <input
        type="range"
        min={displayMin}
        max={displayMax}
        step={displayStep}
        value={displayVal}
        onChange={(e) => {
          const parsed = parseFloat(e.target.value);
          const rawMeters = isLength ? toMeters(parsed, measurementUnit) : parsed;
          onChange(Math.max(min, Math.min(max, rawMeters)));
        }}
        className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer"
      />
    </div>
  );
};

function fmtSize(meters: number, unit: MeasurementUnit): string {
  return formatLength(meters, unit);
}

const SizeGrid: React.FC<{ items: { label: string; value: string }[] }> = ({ items }) => (
  <div className="grid grid-cols-3 gap-1.5 bg-[#0b0f17] border border-slate-800 rounded-lg p-2">
    {items.map((it) => (
      <div key={it.label} className="min-w-0">
        <div className="text-[10px] text-slate-500 truncate">{it.label}</div>
        <div className="font-mono-tabular text-[11px] font-semibold text-sky-300 truncate">
          {it.value}
        </div>
      </div>
    ))}
  </div>
);

export const RightInspector: React.FC<RightInspectorProps> = (props) => {
  const { project, activeCategory, selected, collapsed } = props;
  const asideRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (selected && asideRef.current) {
      asideRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selected?.kind, selected?.id]);

  if (collapsed) return null;

  const selectedWall = selected?.kind === 'wall' ? project.walls.find((w) => w.id === selected.id) : null;
  const selectedDoor = selected?.kind === 'door' ? project.doors.find((d) => d.id === selected.id) : null;
  const selectedWindow = selected?.kind === 'window' ? project.windows.find((w) => w.id === selected.id) : null;
  const selectedStair = selected?.kind === 'stair' ? project.stairs.find((s) => s.id === selected.id) : null;
  const selectedFloor = selected?.kind === 'floor' ? project.floors.find((f) => f.id === selected.id) : null;
  const selectedFur = selected?.kind === 'furniture' ? project.furniture.find((f) => f.id === selected.id) : null;
  const selectedCutout = selected?.kind === 'cutout' ? project.manualCutouts.find((c) => c.id === selected.id) : null;

  const targetWallId = selectedWall?.id || project.walls[0]?.id;

  const handleImageFile = (file: File, cb: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <aside
      ref={asideRef}
      className="w-[20%] min-w-[230px] shrink-0 bg-[#121722] border-l border-slate-800/90 flex flex-col h-full overflow-y-auto"
    >
      {/* SELECTED ITEM INSPECTOR */}
      {selected && (
        <div className="p-3.5 border-b border-slate-800 bg-[#161d2b]">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-semibold text-sky-400">
              Selected {selected.kind.charAt(0).toUpperCase() + selected.kind.slice(1)}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => props.onDeleteEntity(selected)}
                title="Delete selected item"
                className="p-1.5 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => props.onSelect(null)}
                title="Close inspector"
                className="p-1.5 rounded bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {selectedWall && (() => {
            const metrics = computeWallMetrics(selectedWall);
            return (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-200 font-medium">
                <span>{selectedWall.label || 'Custom Wall'}</span>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  Area {formatArea(metrics.length * selectedWall.height, project.unit)}
                </span>
              </div>
              <SizeGrid
                items={[
                  { label: 'Length', value: fmtSize(metrics.length, project.unit) },
                  { label: 'Height', value: fmtSize(selectedWall.height, project.unit) },
                  { label: 'Thickness', value: fmtSize(selectedWall.thickness, project.unit) },
                ]}
              />

              <SliderRow
                label="Wall Length"
                value={metrics.length}
                min={0.5}
                max={16}
                step={0.1}
                measurementUnit={project.unit}
                onChange={(newLen) => {
                  const ux = metrics.dx / metrics.length;
                  const uz = metrics.dz / metrics.length;
                  props.onUpdateWall(selectedWall.id, {
                    x2: Number((selectedWall.x1 + ux * newLen).toFixed(2)),
                    z2: Number((selectedWall.z1 + uz * newLen).toFixed(2)),
                  });
                }}
              />
              <SliderRow
                label="Wall Height"
                value={selectedWall.height}
                min={0.4}
                max={6.5}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateWall(selectedWall.id, { height: v })}
              />
              <SliderRow
                label="Wall Width (Thickness)"
                value={selectedWall.thickness}
                min={0.08}
                max={0.5}
                step={0.01}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateWall(selectedWall.id, { thickness: v })}
              />
              <SliderRow
                label="Base Elevation (Y)"
                value={selectedWall.baseY}
                min={0}
                max={5.0}
                step={0.1}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateWall(selectedWall.id, { baseY: v })}
              />

              <div className="space-y-1.5">
                <div className="text-xs text-slate-400">Wall Finish</div>
                <div className="grid grid-cols-7 gap-1.5">
                  {WALL_MATERIALS.map((mat) => (
                    <button
                      key={mat.id}
                      type="button"
                      title={mat.name}
                      onClick={() =>
                        props.onUpdateWall(selectedWall.id, {
                          material: mat.id,
                          customTextureUrl: undefined,
                        })
                      }
                      className={`h-6 rounded border cursor-pointer ${
                        selectedWall.material === mat.id
                          ? 'border-sky-400 ring-2 ring-sky-500/40'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: mat.swatch }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-slate-800/80 hover:bg-slate-800 px-2 py-1 rounded cursor-pointer">
                    <input
                      type="color"
                      value={selectedWall.customColor || '#cbd5e1'}
                      onChange={(e) =>
                        props.onUpdateWall(selectedWall.id, {
                          material: 'custom',
                          customColor: e.target.value,
                          customTextureUrl: undefined,
                        })
                      }
                      className="w-4 h-4 bg-transparent border-0 cursor-pointer"
                    />
                    <span>Custom Paint</span>
                  </label>
                  <label className="flex-1 flex items-center justify-center gap-1 text-[11px] text-slate-200 bg-slate-800/80 hover:bg-slate-700 px-2 py-1.5 rounded cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload Texture</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleImageFile(f, (url) =>
                            props.onUpdateWall(selectedWall.id, {
                              material: 'custom',
                              customTextureUrl: url,
                            })
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => props.onAddDoorToWall(selectedWall.id, props.activeDoorType)}
                  className="px-2 py-1.5 text-[11px] font-medium bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 rounded cursor-pointer"
                >
                  + Add Door
                </button>
                <button
                  type="button"
                  onClick={() => props.onAddWindowToWall(selectedWall.id, props.activeWindowType)}
                  className="px-2 py-1.5 text-[11px] font-medium bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 rounded cursor-pointer"
                >
                  + Add Window
                </button>
              </div>
            </div>
            );
          })()}

          {selectedDoor && (
            <div className="space-y-3">
              <SizeGrid
                items={[
                  { label: 'Width', value: fmtSize(selectedDoor.width, project.unit) },
                  { label: 'Height', value: fmtSize(selectedDoor.height, project.unit) },
                  { label: 'Wall Offset', value: fmtSize(selectedDoor.offset, project.unit) },
                ]}
              />
              <div className="grid grid-cols-2 gap-1.5">
                {DOOR_CATALOG.map((d) => (
                  <button
                    key={d.type}
                    type="button"
                    onClick={() => props.onUpdateDoor(selectedDoor.id, { type: d.type })}
                    className={`px-2 py-1.5 text-[11px] rounded border text-left truncate cursor-pointer ${
                      selectedDoor.type === d.type
                        ? 'bg-sky-600/25 border-sky-500 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
              <SliderRow
                label="Door Width"
                value={selectedDoor.width}
                min={0.65}
                max={3.2}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateDoor(selectedDoor.id, { width: v })}
              />
              <SliderRow
                label="Door Height"
                value={selectedDoor.height}
                min={1.8}
                max={3.0}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateDoor(selectedDoor.id, { height: v })}
              />
              <SliderRow
                label="Wall Position"
                value={selectedDoor.offset}
                min={0.1}
                max={10}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateDoor(selectedDoor.id, { offset: v })}
              />
              <SliderRow
                label="Open / Slide"
                value={selectedDoor.openAmount * 100}
                min={0}
                max={100}
                step={5}
                unit="%"
                onChange={(v) => props.onUpdateDoor(selectedDoor.id, { openAmount: v / 100 })}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    props.onUpdateDoor(selectedDoor.id, { flipSwing: !selectedDoor.flipSwing })
                  }
                  className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip Swing</span>
                </button>
                <label className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Custom Design</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleImageFile(f, (url) =>
                          props.onUpdateDoor(selectedDoor.id, { customTextureUrl: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-1.5 text-slate-300">
                  <input
                    type="color"
                    value={selectedDoor.leafColor}
                    onChange={(e) =>
                      props.onUpdateDoor(selectedDoor.id, {
                        leafColor: e.target.value,
                        customTextureUrl: undefined,
                      })
                    }
                    className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                  />
                  <span>Leaf Color</span>
                </label>
                <label className="flex items-center gap-1.5 text-slate-300">
                  <input
                    type="color"
                    value={selectedDoor.frameColor}
                    onChange={(e) =>
                      props.onUpdateDoor(selectedDoor.id, { frameColor: e.target.value })
                    }
                    className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                  />
                  <span>Frame</span>
                </label>
              </div>
            </div>
          )}

          {selectedWindow && (
            <div className="space-y-3">
              <SizeGrid
                items={[
                  { label: 'Width', value: fmtSize(selectedWindow.width, project.unit) },
                  { label: 'Height', value: fmtSize(selectedWindow.height, project.unit) },
                  { label: 'Sill Elev', value: fmtSize(selectedWindow.sillHeight, project.unit) },
                ]}
              />
              <div className="grid grid-cols-2 gap-1.5">
                {WINDOW_CATALOG.map((w) => (
                  <button
                    key={w.type}
                    type="button"
                    onClick={() => props.onUpdateWindow(selectedWindow.id, { type: w.type })}
                    className={`px-2 py-1.5 text-[11px] rounded border text-left truncate cursor-pointer ${
                      selectedWindow.type === w.type
                        ? 'bg-sky-600/25 border-sky-500 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {w.name}
                  </button>
                ))}
              </div>
              <SliderRow
                label="Window Width"
                value={selectedWindow.width}
                min={0.4}
                max={4.0}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateWindow(selectedWindow.id, { width: v })}
              />
              <SliderRow
                label="Window Height"
                value={selectedWindow.height}
                min={0.35}
                max={2.9}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateWindow(selectedWindow.id, { height: v })}
              />
              <SliderRow
                label="Sill Height (From Floor)"
                value={selectedWindow.sillHeight}
                min={0.1}
                max={2.4}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateWindow(selectedWindow.id, { sillHeight: v })}
              />
              <SliderRow
                label="Wall Position"
                value={selectedWindow.offset}
                min={0.1}
                max={10}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateWindow(selectedWindow.id, { offset: v })}
              />
            </div>
          )}

          {selectedStair && (
            <div className="space-y-3">
              <SizeGrid
                items={[
                  { label: 'Width', value: fmtSize(selectedStair.width, project.unit) },
                  { label: 'Height', value: fmtSize(selectedStair.height, project.unit) },
                  { label: 'Run Length', value: fmtSize(selectedStair.length, project.unit) },
                ]}
              />
              <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
                    <Scissors className="w-3.5 h-3.5" />
                    <span>Auto Ceiling Cutout</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedStair.cutCeiling}
                    onChange={(e) =>
                      props.onUpdateStair(selectedStair.id, { cutCeiling: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </div>
                {selectedStair.cutCeiling && (
                  <>
                    <SliderRow
                      label="Cutout Clearance Margin"
                      value={selectedStair.cutoutMargin}
                      min={0.05}
                      max={0.65}
                      step={0.02}
                      measurementUnit={project.unit}
                      onChange={(v) =>
                        props.onUpdateStair(selectedStair.id, { cutoutMargin: v })
                      }
                    />
                    <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                      <span>Upper Floor Glass Guardrail</span>
                      <input
                        type="checkbox"
                        checked={selectedStair.showGuardrail}
                        onChange={(e) =>
                          props.onUpdateStair(selectedStair.id, {
                            showGuardrail: e.target.checked,
                          })
                        }
                        className="w-3.5 h-3.5 accent-sky-500"
                      />
                    </label>
                  </>
                )}
                <button
                  type="button"
                  onClick={props.onFocusStairwell}
                  className="w-full py-1.5 text-[11px] font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 rounded cursor-pointer"
                >
                  Inspect Stairwell Ceiling Cut in 3D
                </button>
              </div>

              <SliderRow
                label="Stair Width"
                value={selectedStair.width}
                min={0.7}
                max={2.4}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateStair(selectedStair.id, { width: v })}
              />
              <SliderRow
                label="Stair Total Height"
                value={selectedStair.height}
                min={1.8}
                max={5.0}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateStair(selectedStair.id, { height: v })}
              />
              <SliderRow
                label="Stair Length (Run)"
                value={selectedStair.length}
                min={1.4}
                max={5.6}
                step={0.1}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateStair(selectedStair.id, { length: v })}
              />
              <SliderRow
                label="Steps Count"
                value={selectedStair.steps}
                min={6}
                max={28}
                step={1}
                unit=""
                onChange={(v) => props.onUpdateStair(selectedStair.id, { steps: v })}
              />
              <SliderRow
                label="Rotation"
                value={Math.round((selectedStair.rotation * 180) / Math.PI)}
                min={0}
                max={360}
                step={15}
                unit="°"
                onChange={(deg) =>
                  props.onUpdateStair(selectedStair.id, {
                    rotation: (deg * Math.PI) / 180,
                  })
                }
              />

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400">Railing</div>
                  <select
                    value={selectedStair.railing}
                    onChange={(e) =>
                      props.onUpdateStair(selectedStair.id, {
                        railing: e.target.value as StairRailing,
                      })
                    }
                    className="w-full bg-[#0e131d] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="glass">Tempered Glass</option>
                    <option value="steel">Brushed Steel</option>
                    <option value="wood">Oak Wood</option>
                    <option value="none">No Railing</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400">Treads</div>
                  <select
                    value={selectedStair.treadMaterial}
                    onChange={(e) =>
                      props.onUpdateStair(selectedStair.id, {
                        treadMaterial: e.target.value as StairTreadMaterial,
                      })
                    }
                    className="w-full bg-[#0e131d] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="oak">Natural Oak</option>
                    <option value="walnut">Dark Walnut</option>
                    <option value="marble">White Marble</option>
                    <option value="concrete">Concrete</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {selectedCutout && (
            <div className="space-y-3">
              <SizeGrid
                items={[
                  { label: 'Width', value: fmtSize(selectedCutout.width, project.unit) },
                  { label: 'Depth', value: fmtSize(selectedCutout.depth, project.unit) },
                  {
                    label: 'Area',
                    value: formatArea(selectedCutout.width * selectedCutout.depth, project.unit),
                  },
                ]}
              />
              <SliderRow
                label="Cutout Width"
                value={selectedCutout.width}
                min={0.6}
                max={6.0}
                step={0.1}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateCutout(selectedCutout.id, { width: v })}
              />
              <SliderRow
                label="Cutout Depth"
                value={selectedCutout.depth}
                min={0.6}
                max={6.0}
                step={0.1}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateCutout(selectedCutout.id, { depth: v })}
              />
              <SliderRow
                label="Rotation"
                value={Math.round((selectedCutout.rotation * 180) / Math.PI)}
                min={0}
                max={360}
                step={15}
                unit="°"
                onChange={(deg) =>
                  props.onUpdateCutout(selectedCutout.id, {
                    rotation: (deg * Math.PI) / 180,
                  })
                }
              />
            </div>
          )}

          {selectedFloor && (
            <div className="space-y-3">
              <SizeGrid
                items={[
                  { label: 'Width', value: fmtSize(selectedFloor.width, project.unit) },
                  { label: 'Depth', value: fmtSize(selectedFloor.depth, project.unit) },
                  {
                    label: 'Area',
                    value: formatArea(selectedFloor.width * selectedFloor.depth, project.unit),
                  },
                ]}
              />
              <SliderRow
                label="Zone Width"
                value={selectedFloor.width}
                min={1}
                max={16}
                step={0.25}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateFloor(selectedFloor.id, { width: v })}
              />
              <SliderRow
                label="Zone Depth"
                value={selectedFloor.depth}
                min={1}
                max={16}
                step={0.25}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateFloor(selectedFloor.id, { depth: v })}
              />
              <div className="grid grid-cols-2 gap-1.5">
                {FLOOR_MATERIALS.map((fm) => (
                  <button
                    key={fm.id}
                    type="button"
                    onClick={() => props.onUpdateFloor(selectedFloor.id, { material: fm.id })}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded border text-[11px] cursor-pointer ${
                      selectedFloor.material === fm.id
                        ? 'border-sky-500 bg-sky-600/20 text-white'
                        : 'border-slate-800 bg-[#0e131d] text-slate-300'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: fm.swatch }}
                    />
                    <span className="truncate">{fm.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedFur && (
            <div className="space-y-3">
              <SizeGrid
                items={[
                  { label: 'Width', value: fmtSize(selectedFur.width, project.unit) },
                  { label: 'Depth', value: fmtSize(selectedFur.depth, project.unit) },
                  { label: 'Height', value: fmtSize(selectedFur.height, project.unit) },
                ]}
              />
              <SliderRow
                label="Width"
                value={selectedFur.width}
                min={0.3}
                max={4.5}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateFurniture(selectedFur.id, { width: v })}
              />
              <SliderRow
                label="Depth"
                value={selectedFur.depth}
                min={0.2}
                max={3.5}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateFurniture(selectedFur.id, { depth: v })}
              />
              <SliderRow
                label="Height"
                value={selectedFur.height}
                min={0.2}
                max={3.0}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateFurniture(selectedFur.id, { height: v })}
              />
              <SliderRow
                label="Elevation Y"
                value={selectedFur.y}
                min={0}
                max={4.0}
                step={0.05}
                measurementUnit={project.unit}
                onChange={(v) => props.onUpdateFurniture(selectedFur.id, { y: v })}
              />
              <button
                type="button"
                onClick={() =>
                  props.onUpdateFurniture(selectedFur.id, {
                    rotation: (selectedFur.rotation + Math.PI / 4) % (Math.PI * 2),
                  })
                }
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Rotate 45°</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* CONTEXT-AWARE CATEGORY CATALOG */}
      <div className="p-3.5 space-y-4 flex-1">
        {activeCategory === 'select' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-200">Studio Inspector</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Click any wall, door, window, staircase, or furniture piece in either 2D Plan or 3D
              View to customize its height, width, thickness, material, or position.
            </p>
            <div className="space-y-1.5 pt-2">
              <div className="text-[11px] font-medium text-slate-400">Quick Selection</div>
              {project.stairs.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => props.onSelect({ kind: 'stair', id: st.id })}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded bg-[#0e131d] hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 cursor-pointer"
                >
                  <span>Staircase #{idx + 1} ({st.type})</span>
                  <span className="font-mono-tabular text-amber-400">
                    {st.cutCeiling ? 'Cut ON' : 'Cut OFF'}
                  </span>
                </button>
              ))}
              {project.walls.slice(0, 6).map((w, idx) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => props.onSelect({ kind: 'wall', id: w.id })}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-[#0e131d] hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 cursor-pointer"
                >
                  <span className="truncate">{w.label || `Wall #${idx + 1}`}</span>
                  <span className="font-mono-tabular text-slate-400">
                    H{formatCompactLength(w.height, project.unit)} · T
                    {formatCompactLength(w.thickness, project.unit)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeCategory === 'walls' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-slate-200 mb-1">
                Custom Wall Designer
              </div>
              <p className="text-[11px] text-slate-400">
                Mark 2 points in 2D or 3D to draw a wall with custom Height & Thickness, or click
                any wall to view & edit all its sizes.
              </p>
            </div>

            <button
              type="button"
              onClick={() => props.onSetWallDrawMode(!props.wallDrawMode)}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                props.wallDrawMode
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              <PenTool className="w-4 h-4" />
              <span>{props.wallDrawMode ? 'Mark in 2D / 3D (Active)' : 'Draw Custom Wall (2D & 3D)'}</span>
            </button>

            <div className="space-y-3 bg-[#0e131d] border border-slate-800 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-300">New Wall Defaults</div>
              <SliderRow
                label="Default Wall Height"
                value={props.defaultWallHeight}
                min={0.5}
                max={6.0}
                step={0.1}
                measurementUnit={project.unit}
                onChange={props.onSetDefaultWallHeight}
              />
              <SliderRow
                label="Default Wall Width (Thick)"
                value={props.defaultWallThickness}
                min={0.08}
                max={0.45}
                step={0.01}
                measurementUnit={project.unit}
                onChange={props.onSetDefaultWallThickness}
              />
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium text-slate-400">Quick Add Room Box</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  [3.5, 3.5],
                  [4.5, 4.0],
                  [6.0, 4.5],
                ].map(([rw, rd]) => (
                  <button
                    key={`${rw}x${rd}`}
                    type="button"
                    onClick={() => props.onAddRoomBox(rw, rd)}
                    className="py-2 px-1 rounded bg-[#0e131d] hover:bg-slate-800 border border-slate-800 text-[10px] font-mono-tabular text-slate-200 cursor-pointer truncate"
                  >
                    +{formatCompactLength(rw, project.unit)}×{formatCompactLength(rd, project.unit)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-400">
                All Walls ({project.walls.length})
              </div>
              <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                {project.walls.map((w, i) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => props.onSelect({ kind: 'wall', id: w.id })}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-xs border cursor-pointer ${
                      selected?.kind === 'wall' && selected.id === w.id
                        ? 'bg-sky-600/20 border-sky-500 text-white'
                        : 'bg-[#0e131d] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{w.label || `Wall ${i + 1}`}</span>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      H{formatCompactLength(w.height, project.unit)} · T
                      {formatCompactLength(w.thickness, project.unit)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeCategory === 'doors' && (
          <div className="space-y-3">
            <div>
              <div className="text-xs font-semibold text-slate-200">All Door Types</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Click any wall in 2D or 3D to place & cut the wall, or drag existing doors across
                walls.
              </p>
            </div>
            <div className="space-y-2">
              {DOOR_CATALOG.map((item) => {
                const active = props.activeDoorType === item.type;
                return (
                  <div
                    key={item.type}
                    onClick={() => props.onSetActiveDoorType(item.type)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-600/20 border-sky-500'
                        : 'bg-[#0e131d] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <DoorThumbnail type={item.type} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-100 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{item.subtitle}</div>
                      <div className="font-mono-tabular text-[10px] text-sky-400 mt-0.5">
                        {formatCompactLength(item.defaultWidth, project.unit)} ×{' '}
                        {formatCompactLength(item.defaultHeight, project.unit)}
                      </div>
                    </div>
                    {targetWallId && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.onSetActiveDoorType(item.type);
                          props.onAddDoorToWall(targetWallId, item.type);
                        }}
                        className="px-2 py-1 text-[11px] font-medium bg-sky-600 hover:bg-sky-500 text-white rounded shrink-0 cursor-pointer"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeCategory === 'windows' && (
          <div className="space-y-3">
            <div>
              <div className="text-xs font-semibold text-slate-200">All Window Types</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Click any wall in 2D or 3D to place & cut the wall, or drag existing windows
                across walls.
              </p>
            </div>
            <div className="space-y-2">
              {WINDOW_CATALOG.map((item) => {
                const active = props.activeWindowType === item.type;
                return (
                  <div
                    key={item.type}
                    onClick={() => props.onSetActiveWindowType(item.type)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-600/20 border-sky-500'
                        : 'bg-[#0e131d] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <WindowThumbnail type={item.type} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-100 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{item.subtitle}</div>
                      <div className="font-mono-tabular text-[10px] text-sky-400 mt-0.5">
                        {formatCompactLength(item.defaultWidth, project.unit)} ×{' '}
                        {formatCompactLength(item.defaultHeight, project.unit)} · Sill{' '}
                        {formatCompactLength(item.defaultSillHeight, project.unit)}
                      </div>
                    </div>
                    {targetWallId && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.onSetActiveWindowType(item.type);
                          props.onAddWindowToWall(targetWallId, item.type);
                        }}
                        className="px-2 py-1 text-[11px] font-medium bg-sky-600 hover:bg-sky-500 text-white rounded shrink-0 cursor-pointer"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeCategory === 'stairs' && (
          <div className="space-y-3">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Staircases & Auto Ceiling Cut
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Wherever stairs are placed, the ceiling slab automatically cuts a stairwell opening
                with upper guardrails.
              </p>
            </div>
            <div className="space-y-2">
              {STAIR_CATALOG.map((item) => {
                const active = props.activeStairType === item.type;
                return (
                  <div
                    key={item.type}
                    onClick={() => props.onSetActiveStairType(item.type)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-600/20 border-sky-500'
                        : 'bg-[#0e131d] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <StairThumbnail type={item.type} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-100 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{item.subtitle}</div>
                      <div className="font-mono-tabular text-[10px] text-amber-400 mt-0.5">
                        W {formatCompactLength(item.defaultWidth, project.unit)} · H{' '}
                        {formatCompactLength(item.defaultHeight, project.unit)} · {item.defaultSteps} steps
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onSetActiveStairType(item.type);
                        props.onPlaceStair(0, 0, item.type);
                      }}
                      className="px-2 py-1 text-[11px] font-medium bg-sky-600 hover:bg-sky-500 text-white rounded shrink-0 cursor-pointer"
                    >
                      + Place
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeCategory === 'ceiling' && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-slate-200">
              Ceiling Slab, Cutouts & Roof
            </div>

            <div className="space-y-2.5 bg-[#0e131d] border border-slate-800 rounded-lg p-3">
              <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                  <span>Show Ceiling Slab</span>
                </span>
                <input
                  type="checkbox"
                  checked={project.ceiling.visible}
                  onChange={(e) => props.onUpdateCeiling({ visible: e.target.checked })}
                  className="w-4 h-4 accent-sky-500"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-amber-300 cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Auto-Cut Above Stairs</span>
                </span>
                <input
                  type="checkbox"
                  checked={project.ceiling.autoCutStairs}
                  onChange={(e) => props.onUpdateCeiling({ autoCutStairs: e.target.checked })}
                  className="w-4 h-4 accent-amber-500"
                />
              </label>
            </div>

            <SliderRow
              label="Ceiling Height"
              value={project.ceiling.height}
              min={2.2}
              max={5.5}
              step={0.05}
              measurementUnit={project.unit}
              onChange={(v) => props.onUpdateCeiling({ height: v })}
            />
            <SliderRow
              label="Slab Thickness"
              value={project.ceiling.thickness}
              min={0.1}
              max={0.5}
              step={0.02}
              measurementUnit={project.unit}
              onChange={(v) => props.onUpdateCeiling({ thickness: v })}
            />
            <SliderRow
              label="Ceiling Opacity (X-Ray)"
              value={project.ceiling.opacity * 100}
              min={20}
              max={100}
              step={5}
              unit="%"
              onChange={(v) => props.onUpdateCeiling({ opacity: v / 100 })}
            />

            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Ceiling Finish</div>
              <div className="grid grid-cols-2 gap-1.5">
                {CEILING_MATERIALS.map((cm) => (
                  <button
                    key={cm.id}
                    type="button"
                    onClick={() => props.onUpdateCeiling({ material: cm.id as CeilingMaterialId })}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded border text-[11px] cursor-pointer ${
                      project.ceiling.material === cm.id
                        ? 'border-sky-500 bg-sky-600/20 text-white'
                        : 'border-slate-800 bg-[#0e131d] text-slate-300'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: cm.swatch }}
                    />
                    <span className="truncate">{cm.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Roof Architecture</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['none', 'Open Slab'],
                    ['flat_terrace', 'Flat Terrace'],
                    ['gable', 'Pitched Gable'],
                    ['pergola', 'Timber Pergola'],
                  ] as [RoofStyle, string][]
                ).map(([style, label]) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => props.onUpdateCeiling({ roofStyle: style })}
                    className={`px-2 py-1.5 rounded border text-[11px] cursor-pointer ${
                      project.ceiling.roofStyle === style
                        ? 'border-sky-500 bg-sky-600/20 text-white'
                        : 'border-slate-800 bg-[#0e131d] text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={props.onAddManualCutout}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Skylight / Atrium Cut</span>
            </button>
          </div>
        )}

        {activeCategory === 'floors' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-200">Floor Zones & Surfaces</div>
            <div className="grid grid-cols-1 gap-1.5">
              {FLOOR_MATERIALS.map((fm) => (
                <div
                  key={fm.id}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#0e131d] border border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-5 h-5 rounded border border-slate-600"
                      style={{ backgroundColor: fm.swatch }}
                    />
                    <span className="text-xs text-slate-200">{fm.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => props.onAddFloorZone(fm.id)}
                    className="px-2 py-1 text-[11px] bg-sky-600 hover:bg-sky-500 text-white rounded cursor-pointer"
                  >
                    + Add Zone
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeCategory === 'furniture' && (
          <div className="space-y-3">
            <div>
              <div className="text-xs font-semibold text-slate-200">Furniture & Smart Home</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Select an item and click 2D Plan or click + Place to insert.
              </p>
            </div>
            <div className="space-y-1.5">
              {FURNITURE_CATALOG.map((item) => {
                const active = props.activeFurnitureType === item.type;
                return (
                  <div
                    key={item.type}
                    onClick={() => props.onSetActiveFurnitureType(item.type)}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg border cursor-pointer ${
                      active
                        ? 'bg-sky-600/20 border-sky-500'
                        : 'bg-[#0e131d] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-medium text-slate-200 truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {item.category} · {formatCompactLength(item.width, project.unit)} ×{' '}
                        {formatCompactLength(item.depth, project.unit)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onSetActiveFurnitureType(item.type);
                        props.onPlaceFurniture(0, 0, item.type);
                      }}
                      className="px-2 py-1 text-[11px] bg-sky-600 hover:bg-sky-500 text-white rounded shrink-0 cursor-pointer"
                    >
                      + Place
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeCategory === 'upload' && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-slate-200">
              Upload Designs, Blueprints & Templates
            </div>

            {/* Project Save / Upload */}
            <div className="space-y-2 bg-[#0e131d] border border-slate-800 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-300">
                Design File (.JSON) & Snapshot
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-1.5 py-2 px-2 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Design</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) props.onImportJson(f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={props.onExportJson}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save JSON</span>
                </button>
              </div>
              <button
                type="button"
                onClick={props.onExportSnapshot}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Download 3D Render PNG</span>
              </button>
            </div>

            {/* 2D Floorplan Blueprint Underlay Upload */}
            <div className="space-y-2.5 bg-[#0e131d] border border-slate-800 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-300">
                2D Blueprint Image Underlay
              </div>
              <p className="text-[11px] text-slate-400">
                Upload any floorplan sketch or photo to trace 3D walls over it in 2D view.
              </p>
              <label className="w-full flex items-center justify-center gap-1.5 py-2 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {project.blueprint.imageUrl ? 'Replace Blueprint Image' : 'Upload Blueprint Image'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      handleImageFile(f, (url) =>
                        props.onUpdateBlueprint({ imageUrl: url, visible: true })
                      );
                    }
                  }}
                />
              </label>

              {project.blueprint.imageUrl && (
                <div className="space-y-2 pt-1">
                  <SliderRow
                    label="Overlay Opacity"
                    value={project.blueprint.opacity * 100}
                    min={10}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={(v) => props.onUpdateBlueprint({ opacity: v / 100 })}
                  />
                  <SliderRow
                    label="Blueprint Width Scale"
                    value={project.blueprint.scale}
                    min={5}
                    max={40}
                    step={0.5}
                    measurementUnit={project.unit}
                    onChange={(v) => props.onUpdateBlueprint({ scale: v })}
                  />
                  <button
                    type="button"
                    onClick={() => props.onUpdateBlueprint({ imageUrl: null })}
                    className="w-full py-1 text-[11px] text-rose-400 hover:bg-rose-500/10 rounded cursor-pointer"
                  >
                    Remove Blueprint Image
                  </button>
                </div>
              )}
            </div>

            {/* Pre-built Smart Home Templates */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Architectural Starter Plans</span>
              </div>
              {(
                [
                  ['duplex', 'Modern Duplex Villa', 'Floating stairs + ceiling cut + terrace'],
                  ['courtyard', 'Courtyard L-Stair House', 'L-stairs + skylight atrium cut'],
                  ['spiral', 'Spiral Loft Studio', 'Helical stairs + circular ceiling cut'],
                  ['blank', 'Blank Custom Room', 'Start from clean 8×6m walls'],
                ] as const
              ).map(([key, title, desc]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => props.onLoadTemplate(key)}
                  className="w-full text-left p-2.5 rounded-lg bg-[#0e131d] hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-slate-200">{title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
