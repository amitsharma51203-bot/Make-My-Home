import React, { useEffect, useRef, useState } from 'react';
import {
  DoorType,
  FurnitureType,
  HomeProject,
  MainCategory,
  SelectedEntity,
  StairType,
  Wall,
  WindowType,
} from '../types/home';
import { computeWallMetrics, getStairCutoutRect } from '../engine/archBuilders';
import { formatCompactLength, formatLength } from '../utils/units';

interface Viewport2DProps {
  project: HomeProject;
  selected: SelectedEntity;
  activeCategory: MainCategory;
  activeDoorType: DoorType;
  activeWindowType: WindowType;
  activeStairType: StairType;
  activeFurnitureType: FurnitureType;
  wallDrawMode: boolean;
  onSelect: (entity: SelectedEntity) => void;
  onAddWall: (x1: number, z1: number, x2: number, z2: number) => void;
  onMoveWallEndpoint: (wallId: string, end: 'start' | 'end', x: number, z: number) => void;
  onPlaceDoorOnWall: (wallId: string, offset: number) => void;
  onPlaceWindowOnWall: (wallId: string, offset: number) => void;
  onMoveOpeningToWall: (
    kind: 'door' | 'window',
    id: string,
    wallId: string,
    offset: number
  ) => void;
  onPlaceStair: (x: number, z: number) => void;
  onMoveStair: (id: string, x: number, z: number) => void;
  onPlaceFurniture: (x: number, z: number) => void;
  onMoveFurniture: (id: string, x: number, z: number) => void;
  onMoveCutout: (id: string, x: number, z: number) => void;
  onCommitDrag: () => void;
}

const SNAP = 0.25;
function snapVal(v: number): number {
  return Math.round(v / SNAP) * SNAP;
}

function formatDim(meters: number, unit: HomeProject['unit']): string {
  return formatLength(meters, unit);
}

function distToSegment(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): { dist: number; t: number; projX: number; projZ: number } {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(px - x1, pz - z1), t: 0, projX: x1, projZ: z1 };
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  const projX = x1 + t * dx;
  const projZ = z1 + t * dz;
  return { dist: Math.hypot(px - projX, pz - projZ), t, projX, projZ };
}

export const Viewport2D: React.FC<Viewport2DProps> = ({
  project,
  selected,
  activeCategory,
  wallDrawMode,
  onSelect,
  onAddWall,
  onMoveWallEndpoint,
  onPlaceDoorOnWall,
  onPlaceWindowOnWall,
  onMoveOpeningToWall,
  onPlaceStair,
  onMoveStair,
  onPlaceFurniture,
  onMoveFurniture,
  onMoveCutout,
  onCommitDrag,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const blueprintImgRef = useRef<HTMLImageElement | null>(null);

  const [cam, setCam] = useState({ x: 0, z: 0, pxPerMeter: 44 });
  const [drawStart, setDrawStart] = useState<{ x: number; z: number } | null>(null);
  const [hoverWorld, setHoverWorld] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [blueprintTick, setBlueprintTick] = useState(0);

  const dragRef = useRef<{
    mode:
      | 'pan'
      | 'wall_start'
      | 'wall_end'
      | 'stair'
      | 'furniture'
      | 'door'
      | 'window'
      | 'cutout'
      | null;
    id?: string;
    wallId?: string;
    startScreenX: number;
    startScreenY: number;
    startCamX: number;
    startCamZ: number;
    offsetX: number;
    offsetZ: number;
  }>({
    mode: null,
    startScreenX: 0,
    startScreenY: 0,
    startCamX: 0,
    startCamZ: 0,
    offsetX: 0,
    offsetZ: 0,
  });

  // Load blueprint image when URL changes
  useEffect(() => {
    if (!project.blueprint.imageUrl) {
      blueprintImgRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      blueprintImgRef.current = img;
      setBlueprintTick((n) => n + 1);
    };
    img.src = project.blueprint.imageUrl;
  }, [project.blueprint.imageUrl]);

  const screenToWorld = (sx: number, sy: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, z: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    return {
      x: cam.x + (sx - rect.left - cx) / cam.pxPerMeter,
      z: cam.z + (sy - rect.top - cy) / cam.pxPerMeter,
    };
  };

  // Render 2D CAD Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w <= 0 || h <= 0) return;

    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // CAD Blueprint Dark Graphite Background
    ctx.fillStyle = '#0d131c';
    ctx.fillRect(0, 0, w, h);

    const toScreenX = (wx: number) => w / 2 + (wx - cam.x) * cam.pxPerMeter;
    const toScreenY = (wz: number) => h / 2 + (wz - cam.z) * cam.pxPerMeter;

    // Draw grid lines
    const minWX = cam.x - w / (2 * cam.pxPerMeter);
    const maxWX = cam.x + w / (2 * cam.pxPerMeter);
    const minWZ = cam.z - h / (2 * cam.pxPerMeter);
    const maxWZ = cam.z + h / (2 * cam.pxPerMeter);

    const startX = Math.floor(minWX * 2) / 2;
    const startZ = Math.floor(minWZ * 2) / 2;

    for (let x = startX; x <= maxWX; x += 0.5) {
      const sx = toScreenX(x);
      const isMajor = Math.abs(x - Math.round(x)) < 0.01;
      ctx.strokeStyle = isMajor ? 'rgba(148, 163, 184, 0.14)' : 'rgba(148, 163, 184, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
    }
    for (let z = startZ; z <= maxWZ; z += 0.5) {
      const sy = toScreenY(z);
      const isMajor = Math.abs(z - Math.round(z)) < 0.01;
      ctx.strokeStyle = isMajor ? 'rgba(148, 163, 184, 0.14)' : 'rgba(148, 163, 184, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();
    }

    // Uploaded 2D Blueprint Underlay
    if (project.blueprint.visible && blueprintImgRef.current) {
      const img = blueprintImgRef.current;
      const bw = project.blueprint.scale * cam.pxPerMeter;
      const bh = bw * (img.height / Math.max(1, img.width));
      const bx = toScreenX(project.blueprint.offsetX) - bw / 2;
      const by = toScreenY(project.blueprint.offsetZ) - bh / 2;
      ctx.save();
      ctx.globalAlpha = project.blueprint.opacity;
      ctx.drawImage(img, bx, by, bw, bh);
      ctx.restore();
    }

    // Floor Zones
    const floorFill: Record<string, string> = {
      oak_wood: 'rgba(193, 154, 107, 0.14)',
      walnut_wood: 'rgba(102, 67, 41, 0.18)',
      marble_white: 'rgba(226, 232, 240, 0.12)',
      ceramic_tile: 'rgba(148, 163, 184, 0.12)',
      concrete: 'rgba(100, 116, 139, 0.14)',
      carpet_warm: 'rgba(184, 175, 164, 0.14)',
      grass: 'rgba(74, 124, 68, 0.16)',
    };

    for (const f of project.floors) {
      const fx = toScreenX(f.x - f.width / 2);
      const fy = toScreenY(f.z - f.depth / 2);
      const fw = f.width * cam.pxPerMeter;
      const fd = f.depth * cam.pxPerMeter;
      ctx.fillStyle = floorFill[f.material] || 'rgba(148,163,184,0.1)';
      ctx.fillRect(fx, fy, fw, fd);
      if (selected?.kind === 'floor' && selected.id === f.id) {
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.strokeRect(fx, fy, fw, fd);
      }
      ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.label, toScreenX(f.x), toScreenY(f.z));
    }

    // Furniture Footprints
    for (const item of project.furniture) {
      const isSel = selected?.kind === 'furniture' && selected.id === item.id;
      ctx.save();
      ctx.translate(toScreenX(item.x), toScreenY(item.z));
      ctx.rotate(item.rotation);
      const fw = item.width * cam.pxPerMeter;
      const fd = item.depth * cam.pxPerMeter;
      ctx.fillStyle = isSel ? 'rgba(59, 130, 246, 0.35)' : 'rgba(148, 163, 184, 0.18)';
      ctx.strokeStyle = isSel ? '#60a5fa' : 'rgba(203, 213, 225, 0.5)';
      ctx.lineWidth = isSel ? 2 : 1.2;
      ctx.fillRect(-fw / 2, -fd / 2, fw, fd);
      ctx.strokeRect(-fw / 2, -fd / 2, fw, fd);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.type.replace('_', ' ').toUpperCase(), 0, 0);
      ctx.restore();
    }

    // Stairs & Automatic Ceiling Cutout Indicators
    for (const st of project.stairs) {
      const isSel = selected?.kind === 'stair' && selected.id === st.id;
      const cutRect = getStairCutoutRect(st);

      // Draw Ceiling Cutout Boundary (dashed amber/cyan box)
      if (project.ceiling.autoCutStairs && st.cutCeiling) {
        ctx.save();
        ctx.translate(toScreenX(cutRect.cx), toScreenY(cutRect.cz));
        ctx.rotate(cutRect.rotation);
        const cw = cutRect.width * cam.pxPerMeter;
        const cd = cutRect.depth * cam.pxPerMeter;
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
        ctx.fillRect(-cw / 2, -cd / 2, cw, cd);
        ctx.strokeRect(-cw / 2, -cd / 2, cw, cd);
        ctx.setLineDash([]);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('CEILING CUT', -cw / 2 + 4, -cd / 2 - 5);
        ctx.restore();
      }

      // Draw Staircase Steps
      ctx.save();
      ctx.translate(toScreenX(st.x), toScreenY(st.z));
      ctx.rotate(st.rotation);

      const sw = st.width * cam.pxPerMeter;
      const sl = st.length * cam.pxPerMeter;

      if (st.type === 'spiral') {
        const rad = sw / 2;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? 'rgba(59,130,246,0.28)' : 'rgba(56, 189, 248, 0.14)';
        ctx.fill();
        ctx.strokeStyle = isSel ? '#60a5fa' : '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        for (let i = 0; i < st.steps; i++) {
          const a = (i / st.steps) * Math.PI * 1.75;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = isSel ? 'rgba(59,130,246,0.28)' : 'rgba(56, 189, 248, 0.12)';
        ctx.strokeStyle = isSel ? '#60a5fa' : '#38bdf8';
        ctx.lineWidth = isSel ? 2 : 1.5;
        ctx.fillRect(-sw / 2, -sl / 2, sw, sl);
        ctx.strokeRect(-sw / 2, -sl / 2, sw, sl);

        const treadCount = Math.min(20, st.steps);
        for (let i = 1; i < treadCount; i++) {
          const ty = -sl / 2 + (i / treadCount) * sl;
          ctx.beginPath();
          ctx.moveTo(-sw / 2, ty);
          ctx.lineTo(sw / 2, ty);
          ctx.stroke();
        }
        // Direction UP arrow
        ctx.beginPath();
        ctx.moveTo(0, -sl * 0.35);
        ctx.lineTo(0, sl * 0.35);
        ctx.lineTo(-5, sl * 0.25);
        ctx.moveTo(0, sl * 0.35);
        ctx.lineTo(5, sl * 0.25);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Manual Ceiling Cutouts
    for (const mc of project.manualCutouts) {
      const isSel = selected?.kind === 'cutout' && selected.id === mc.id;
      ctx.save();
      ctx.translate(toScreenX(mc.x), toScreenY(mc.z));
      ctx.rotate(mc.rotation);
      const cw = mc.width * cam.pxPerMeter;
      const cd = mc.depth * cam.pxPerMeter;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = isSel ? '#60a5fa' : '#fbbf24';
      ctx.lineWidth = isSel ? 2.2 : 1.5;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
      ctx.fillRect(-cw / 2, -cd / 2, cw, cd);
      ctx.strokeRect(-cw / 2, -cd / 2, cw, cd);
      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(mc.label || 'SKY CUT', 0, 3);
      ctx.restore();
    }

    // Walls
    for (const wall of project.walls) {
      if (!project.smartHome.upperWallsVisible && wall.baseY >= 2.5) continue;
      const isSel = selected?.kind === 'wall' && selected.id === wall.id;
      const { length, angle, midX, midZ } = computeWallMetrics(wall);

      ctx.save();
      ctx.translate(toScreenX(wall.x1), toScreenY(wall.z1));
      ctx.rotate(angle);

      const lenPx = length * cam.pxPerMeter;
      const thickPx = Math.max(4, wall.thickness * cam.pxPerMeter);

      ctx.fillStyle = wall.baseY >= 2.5 ? 'rgba(148, 163, 184, 0.5)' : isSel ? '#3b82f6' : '#e2e8f0';
      ctx.strokeStyle = isSel ? '#93c5fd' : '#475569';
      ctx.lineWidth = isSel ? 2 : 1;
      ctx.fillRect(0, -thickPx / 2, lenPx, thickPx);
      ctx.strokeRect(0, -thickPx / 2, lenPx, thickPx);

      // Render Doors on this wall
      for (const door of project.doors.filter((d) => d.wallId === wall.id)) {
        const isDSel = selected?.kind === 'door' && selected.id === door.id;
        const dw = Math.min(door.width, length - 0.1) * cam.pxPerMeter;
        const dx = Math.min(door.offset, length - door.width) * cam.pxPerMeter;

        // Gap clear
        ctx.fillStyle = '#0d131c';
        ctx.fillRect(dx, -thickPx / 2 - 1, dw, thickPx + 2);

        // Door leaf & swing arc
        ctx.strokeStyle = isDSel ? '#60a5fa' : '#f59e0b';
        ctx.lineWidth = isDSel ? 2.4 : 1.6;
        if (door.type === 'sliding_glass' || door.type === 'barn_pocket') {
          ctx.strokeRect(dx, -2, dw, 4);
        } else {
          const swingDir = door.flipSwing ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(dx, 0);
          ctx.lineTo(dx, swingDir * dw);
          ctx.stroke();
          ctx.beginPath();
          if (swingDir > 0) {
            ctx.arc(dx, 0, dw, 0, Math.PI / 2);
          } else {
            ctx.arc(dx, 0, dw, -Math.PI / 2, 0);
          }
          ctx.stroke();
        }
      }

      // Render Windows on this wall
      for (const win of project.windows.filter((wn) => wn.wallId === wall.id)) {
        const isWSel = selected?.kind === 'window' && selected.id === win.id;
        const ww = Math.min(win.width, length - 0.1) * cam.pxPerMeter;
        const wx = Math.min(win.offset, length - win.width) * cam.pxPerMeter;

        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(wx, -thickPx / 2, ww, thickPx);
        ctx.strokeStyle = isWSel ? '#ffffff' : '#bae6fd';
        ctx.lineWidth = isWSel ? 2.2 : 1.2;
        ctx.strokeRect(wx, -thickPx / 2, ww, thickPx);
      }

      ctx.restore();

      // Wall dimension callout (Length, Height, Thickness/Width)
      if (wall.baseY < 2.5) {
        const mx = toScreenX(midX);
        const mz = toScreenY(midZ);
        ctx.fillStyle = isSel ? '#93c5fd' : 'rgba(226, 232, 240, 0.78)';
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${formatCompactLength(length, project.unit)} · H${formatCompactLength(wall.height, project.unit)} · T${formatCompactLength(wall.thickness, project.unit)}`,
          mx,
          mz - 10
        );
      }

      // Endpoint drag handles for selected wall
      if (isSel) {
        for (const [hx, hz] of [
          [wall.x1, wall.z1],
          [wall.x2, wall.z2],
        ]) {
          ctx.beginPath();
          ctx.arc(toScreenX(hx), toScreenY(hz), 7, 0, Math.PI * 2);
          ctx.fillStyle = '#3b82f6';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    // Active Wall Draw Preview
    if (wallDrawMode && drawStart) {
      const sx1 = toScreenX(drawStart.x);
      const sy1 = toScreenY(drawStart.z);
      const sx2 = toScreenX(hoverWorld.x);
      const sy2 = toScreenY(hoverWorld.z);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.setLineDash([]);

      const previewLen = Math.hypot(hoverWorld.x - drawStart.x, hoverWorld.z - drawStart.z);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(formatDim(previewLen, project.unit), (sx1 + sx2) / 2, (sy1 + sy2) / 2 - 10);
    }

    ctx.restore();
  }, [project, selected, cam, drawStart, hoverWorld, wallDrawMode, blueprintTick]);

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => {
      setCam((c) => ({ ...c }));
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  const findNearestWall = (wx: number, wz: number): { wall: Wall; t: number; dist: number } | null => {
    let best: { wall: Wall; t: number; dist: number } | null = null;
    for (const wall of project.walls) {
      if (!project.smartHome.upperWallsVisible && wall.baseY >= 2.5) continue;
      const res = distToSegment(wx, wz, wall.x1, wall.z1, wall.x2, wall.z2);
      if (!best || res.dist < best.dist) {
        best = { wall, t: res.t, dist: res.dist };
      }
    }
    return best;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    const sx = snapVal(world.x);
    const sz = snapVal(world.z);

    // Middle-click or Right-click or Alt+click pans
    if (e.button === 1 || e.button === 2 || e.altKey) {
      dragRef.current = {
        mode: 'pan',
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startCamX: cam.x,
        startCamZ: cam.z,
        offsetX: 0,
        offsetZ: 0,
      };
      return;
    }

    // Wall drawing mode
    if (activeCategory === 'walls' && wallDrawMode) {
      if (!drawStart) {
        setDrawStart({ x: sx, z: sz });
      } else {
        if (Math.hypot(sx - drawStart.x, sz - drawStart.z) >= 0.35) {
          onAddWall(drawStart.x, drawStart.z, sx, sz);
        }
        setDrawStart(null);
      }
      return;
    }

    // Check selected wall endpoint handles first
    if (selected?.kind === 'wall') {
      const sw = project.walls.find((w) => w.id === selected.id);
      if (sw) {
        if (Math.hypot(world.x - sw.x1, world.z - sw.z1) < 0.35) {
          dragRef.current = { ...dragRef.current, mode: 'wall_start', id: sw.id };
          return;
        }
        if (Math.hypot(world.x - sw.x2, world.z - sw.z2) < 0.35) {
          dragRef.current = { ...dragRef.current, mode: 'wall_end', id: sw.id };
          return;
        }
      }
    }

    // Check existing Doors & Windows on walls FIRST so user can grab and drag them anytime
    for (const wall of project.walls) {
      const { length, angle } = computeWallMetrics(wall);
      const cos = Math.cos(-angle);
      const sin = Math.sin(-angle);
      const lx = (world.x - wall.x1) * cos - (world.z - wall.z1) * sin;
      const lz = (world.x - wall.x1) * sin + (world.z - wall.z1) * cos;
      if (Math.abs(lz) < 0.42 && lx >= 0 && lx <= length) {
        for (const d of project.doors.filter((dr) => dr.wallId === wall.id)) {
          if (lx >= d.offset - 0.1 && lx <= d.offset + d.width + 0.1) {
            onSelect({ kind: 'door', id: d.id });
            dragRef.current = { ...dragRef.current, mode: 'door', id: d.id, wallId: wall.id };
            return;
          }
        }
        for (const wn of project.windows.filter((w2) => w2.wallId === wall.id)) {
          if (lx >= wn.offset - 0.1 && lx <= wn.offset + wn.width + 0.1) {
            onSelect({ kind: 'window', id: wn.id });
            dragRef.current = { ...dragRef.current, mode: 'window', id: wn.id, wallId: wall.id };
            return;
          }
        }
      }
    }

    // Placement modes when clicking an empty part of a wall in 2D
    if (activeCategory === 'doors') {
      const hit = findNearestWall(world.x, world.z);
      if (hit && hit.dist < 0.55) {
        const { length } = computeWallMetrics(hit.wall);
        const offset = Math.max(0.1, hit.t * length - 0.5);
        onPlaceDoorOnWall(hit.wall.id, offset);
        return;
      }
    }
    if (activeCategory === 'windows') {
      const hit = findNearestWall(world.x, world.z);
      if (hit && hit.dist < 0.55) {
        const { length } = computeWallMetrics(hit.wall);
        const offset = Math.max(0.1, hit.t * length - 0.7);
        onPlaceWindowOnWall(hit.wall.id, offset);
        return;
      }
    }

    // Check Stairs
    for (const st of project.stairs) {
      if (Math.hypot(world.x - st.x, world.z - st.z) < Math.max(st.width, st.length) * 0.6) {
        onSelect({ kind: 'stair', id: st.id });
        dragRef.current = {
          ...dragRef.current,
          mode: 'stair',
          id: st.id,
          offsetX: st.x - world.x,
          offsetZ: st.z - world.z,
        };
        return;
      }
    }

    // Check Manual Cutouts
    for (const mc of project.manualCutouts) {
      if (Math.abs(world.x - mc.x) < mc.width / 2 && Math.abs(world.z - mc.z) < mc.depth / 2) {
        onSelect({ kind: 'cutout', id: mc.id });
        dragRef.current = {
          ...dragRef.current,
          mode: 'cutout',
          id: mc.id,
          offsetX: mc.x - world.x,
          offsetZ: mc.z - world.z,
        };
        return;
      }
    }

    // Check Furniture
    for (const fur of project.furniture) {
      if (Math.hypot(world.x - fur.x, world.z - fur.z) < Math.max(fur.width, fur.depth) * 0.55) {
        onSelect({ kind: 'furniture', id: fur.id });
        dragRef.current = {
          ...dragRef.current,
          mode: 'furniture',
          id: fur.id,
          offsetX: fur.x - world.x,
          offsetZ: fur.z - world.z,
        };
        return;
      }
    }

    // Check Walls
    const wallHit = findNearestWall(world.x, world.z);
    if (wallHit && wallHit.dist < 0.35) {
      onSelect({ kind: 'wall', id: wallHit.wall.id });
      return;
    }

    // Place Stair / Furniture on empty space if that category is active
    if (activeCategory === 'stairs') {
      onPlaceStair(sx, sz);
      return;
    }
    if (activeCategory === 'furniture') {
      onPlaceFurniture(sx, sz);
      return;
    }

    // Otherwise check Floor zones or pan
    for (const f of project.floors) {
      if (Math.abs(world.x - f.x) <= f.width / 2 && Math.abs(world.z - f.z) <= f.depth / 2) {
        onSelect({ kind: 'floor', id: f.id });
        dragRef.current = {
          mode: 'pan',
          startScreenX: e.clientX,
          startScreenY: e.clientY,
          startCamX: cam.x,
          startCamZ: cam.z,
          offsetX: 0,
          offsetZ: 0,
        };
        return;
      }
    }

    onSelect(null);
    dragRef.current = {
      mode: 'pan',
      startScreenX: e.clientX,
      startScreenY: e.clientY,
      startCamX: cam.x,
      startCamZ: cam.z,
      offsetX: 0,
      offsetZ: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    setHoverWorld({ x: snapVal(world.x), z: snapVal(world.z) });

    const d = dragRef.current;
    if (!d.mode) return;

    if (d.mode === 'pan') {
      const dx = (e.clientX - d.startScreenX) / cam.pxPerMeter;
      const dy = (e.clientY - d.startScreenY) / cam.pxPerMeter;
      setCam((c) => ({ ...c, x: d.startCamX - dx, z: d.startCamZ - dy }));
    } else if (d.mode === 'wall_start' && d.id) {
      onMoveWallEndpoint(d.id, 'start', snapVal(world.x), snapVal(world.z));
    } else if (d.mode === 'wall_end' && d.id) {
      onMoveWallEndpoint(d.id, 'end', snapVal(world.x), snapVal(world.z));
    } else if (d.mode === 'stair' && d.id) {
      onMoveStair(d.id, snapVal(world.x + d.offsetX), snapVal(world.z + d.offsetZ));
    } else if (d.mode === 'furniture' && d.id) {
      onMoveFurniture(d.id, snapVal(world.x + d.offsetX), snapVal(world.z + d.offsetZ));
    } else if (d.mode === 'cutout' && d.id) {
      onMoveCutout(d.id, snapVal(world.x + d.offsetX), snapVal(world.z + d.offsetZ));
    } else if ((d.mode === 'door' || d.mode === 'window') && d.id) {
      const nearest = findNearestWall(world.x, world.z);
      const fallbackWall = d.wallId ? project.walls.find((w) => w.id === d.wallId) : undefined;
      const targetWall = nearest && nearest.dist < 0.9 ? nearest.wall : fallbackWall;
      if (targetWall) {
        d.wallId = targetWall.id;
        const { length } = computeWallMetrics(targetWall);
        const res = distToSegment(
          world.x,
          world.z,
          targetWall.x1,
          targetWall.z1,
          targetWall.x2,
          targetWall.z2
        );
        const openingW =
          d.mode === 'door'
            ? project.doors.find((dr) => dr.id === d.id)?.width || 0.95
            : project.windows.find((wn) => wn.id === d.id)?.width || 1.2;
        const clampedOffset = Math.max(
          0.08,
          Math.min(length - openingW - 0.08, res.t * length - openingW / 2)
        );
        onMoveOpeningToWall(d.mode, d.id, targetWall.id, clampedOffset);
      }
    }
  };

  const handlePointerUp = () => {
    if (dragRef.current.mode && dragRef.current.mode !== 'pan') {
      onCommitDrag();
    }
    dragRef.current.mode = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setCam((c) => ({
      ...c,
      pxPerMeter: Math.max(18, Math.min(120, c.pxPerMeter * factor)),
    }));
  };

  const modeHint = (() => {
    if (activeCategory === 'walls' && wallDrawMode) {
      return drawStart ? 'Click second point to finish wall' : 'Click start point on grid to draw wall';
    }
    if (activeCategory === 'doors') return 'Click any wall in 2D to snap door onto it';
    if (activeCategory === 'windows') return 'Click any wall in 2D to snap window onto it';
    if (activeCategory === 'stairs') return 'Click floor plan to place stairs (auto-cuts ceiling)';
    if (activeCategory === 'furniture') return 'Click floor plan to place furniture';
    return 'Drag items or wall endpoints · Scroll to zoom · Drag canvas to pan';
  })();

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#0d131c] overflow-hidden">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full block cursor-crosshair"
      />
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 bg-[#111827]/95 border border-slate-700/70 px-2.5 py-1 rounded text-[11px] text-slate-300">
        <span className="font-mono-tabular text-sky-400">2D CAD</span>
        <span aria-hidden="true">·</span>
        <span>{modeHint}</span>
      </div>
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-[#111827]/95 border border-slate-700/70 px-2 py-1 rounded text-[11px] text-slate-300">
        <button
          type="button"
          onClick={() => setCam((c) => ({ ...c, pxPerMeter: Math.min(120, c.pxPerMeter * 1.18) }))}
          className="px-1.5 py-0.5 hover:bg-slate-800 rounded text-slate-200 cursor-pointer"
        >
          +
        </button>
        <span className="font-mono-tabular text-[10px] text-slate-400">
          {Math.round((cam.pxPerMeter / 44) * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setCam((c) => ({ ...c, pxPerMeter: Math.max(18, c.pxPerMeter * 0.85) }))}
          className="px-1.5 py-0.5 hover:bg-slate-800 rounded text-slate-200 cursor-pointer"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => setCam({ x: 0, z: 0, pxPerMeter: 44 })}
          className="px-1.5 py-0.5 hover:bg-slate-800 rounded text-slate-300 cursor-pointer"
        >
          Reset
        </button>
      </div>
    </div>
  );
};
