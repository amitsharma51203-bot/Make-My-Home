import * as THREE from 'three';
import {
  Door,
  FloorZone,
  FurnitureItem,
  HomeProject,
  SelectedEntity,
  Staircase,
  Wall,
  WindowItem,
} from '../types/home';
import {
  createCeilingMaterial,
  createFloorMaterial,
  createWallMaterial,
  getWoodPlankTexture,
} from './proceduralTextures';

export interface WallMetrics {
  length: number;
  angle: number;
  dx: number;
  dz: number;
  midX: number;
  midZ: number;
}

export function computeWallMetrics(wall: Wall): WallMetrics {
  const dx = wall.x2 - wall.x1;
  const dz = wall.z2 - wall.z1;
  const length = Math.max(0.2, Math.hypot(dx, dz));
  const angle = Math.atan2(dz, dx);
  return {
    length,
    angle,
    dx,
    dz,
    midX: (wall.x1 + wall.x2) / 2,
    midZ: (wall.z1 + wall.z2) / 2,
  };
}

export interface StairCutoutRect {
  id: string;
  cx: number;
  cz: number;
  width: number;
  depth: number;
  rotation: number;
  showGuardrail: boolean;
}

export function getStairCutoutRect(stair: Staircase): StairCutoutRect {
  const m = Math.max(0.05, stair.cutoutMargin);
  let w = stair.width + m * 2;
  let d = stair.length + m * 2;
  if (stair.type === 'l_shape') {
    w = stair.width * 2 + 0.6 + m * 2;
    d = stair.length + m * 2;
  } else if (stair.type === 'u_shape') {
    w = stair.width * 2 + 0.35 + m * 2;
    d = stair.length + m * 2;
  } else if (stair.type === 'spiral') {
    w = stair.width + m * 2;
    d = stair.width + m * 2;
  }
  return {
    id: stair.id,
    cx: stair.x,
    cz: stair.z,
    width: w,
    depth: d,
    rotation: stair.rotation,
    showGuardrail: stair.showGuardrail,
  };
}

function getRotatedRectPoints(
  cx: number,
  cz: number,
  w: number,
  d: number,
  rot: number
): [number, number][] {
  const hw = w / 2;
  const hd = d / 2;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const corners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ];
  return corners.map(([lx, lz]) => [
    cx + lx * cos - lz * sin,
    cz + lx * sin + lz * cos,
  ]);
}

function createGlassMaterial(tint = '#93c5fd', isSoftwareGl = false): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint),
    metalness: 0.05,
    roughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.82,
    transparent: true,
    opacity: isSoftwareGl ? 0.38 : 0.92,
    ior: 1.5,
    thickness: 0.04,
    reflectivity: 0.9,
    side: THREE.DoubleSide,
  });
}

function createMetalMaterial(color = '#1e293b', roughness = 0.28): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.85,
    roughness,
  });
}

function normalizeExtrudeUVs(geometry: THREE.BufferGeometry, scale = 0.5) {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  if (!pos || !norm || !uv) return;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (ny > nx && ny > nz) {
      uv.setXY(i, x * scale, z * scale);
    } else if (nx > nz) {
      uv.setXY(i, z * scale, y * scale);
    } else {
      uv.setXY(i, x * scale, y * scale);
    }
  }
  uv.needsUpdate = true;
}

export function buildWallGroup(
  wall: Wall,
  doors: Door[],
  windows: WindowItem[],
  selected: SelectedEntity,
  isSoftwareGl: boolean,
  maxAniso: number
): THREE.Group {
  const group = new THREE.Group();
  group.userData = { kind: 'wall', id: wall.id };
  const isSelected = selected?.kind === 'wall' && selected.id === wall.id;

  const { length, angle } = computeWallMetrics(wall);
  const H = Math.max(0.3, wall.height);
  const T = Math.max(0.06, wall.thickness);

  // Clamp and sort doors along wall to split bottom edge cleanly without skipping adjacent doors
  const sortedDoors = doors
    .filter((d) => d.wallId === wall.id)
    .map((d) => {
      const w = Math.min(d.width, Math.max(0.4, length - 0.12));
      const start = THREE.MathUtils.clamp(d.offset, 0.04, Math.max(0.04, length - w - 0.04));
      const h = Math.min(d.height, H - 0.06);
      return { door: d, start, end: start + w, w, h };
    })
    .sort((a, b) => a.start - b.start);

  const wallDoors: typeof sortedDoors = [];
  let cursor = 0.02;
  for (const item of sortedDoors) {
    const clampedStart = Math.max(cursor, item.start);
    const maxEnd = length - 0.04;
    if (clampedStart + 0.35 <= maxEnd) {
      const finalEnd = Math.min(maxEnd, clampedStart + item.w);
      wallDoors.push({
        door: item.door,
        start: clampedStart,
        end: finalEnd,
        w: finalEnd - clampedStart,
        h: item.h,
      });
      cursor = finalEnd + 0.04;
    }
  }

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);

  for (const item of wallDoors) {
    shape.lineTo(item.start, 0);
    if (item.door.type === 'arched_entry') {
      const archR = item.w / 2;
      const springY = Math.max(0.5, item.h - archR);
      shape.lineTo(item.start, springY);
      shape.absarc(item.start + archR, springY, archR, Math.PI, 0, true);
      shape.lineTo(item.end, 0);
    } else {
      shape.lineTo(item.start, item.h);
      shape.lineTo(item.end, item.h);
      shape.lineTo(item.end, 0);
    }
  }
  shape.lineTo(length, 0);
  shape.lineTo(length, H);
  shape.lineTo(0, H);
  shape.closePath();

  // Add window holes
  const wallWindows = windows.filter((w) => w.wallId === wall.id);
  for (const win of wallWindows) {
    const ww = Math.min(win.width, Math.max(0.3, length - 0.16));
    const ws = THREE.MathUtils.clamp(win.offset, 0.08, Math.max(0.08, length - ww - 0.08));
    const sill = THREE.MathUtils.clamp(win.sillHeight, 0.06, Math.max(0.06, H - 0.4));
    const wh = Math.min(win.height, H - sill - 0.08);
    if (wh <= 0.15) continue;

    const hole = new THREE.Path();
    if (win.type === 'arched_window') {
      const r = ww / 2;
      const springY = Math.max(sill + 0.2, sill + wh - r);
      hole.moveTo(ws, sill);
      hole.lineTo(ws + ww, sill);
      hole.lineTo(ws + ww, springY);
      hole.absarc(ws + r, springY, r, 0, Math.PI, false);
      hole.closePath();
    } else {
      hole.moveTo(ws, sill);
      hole.lineTo(ws + ww, sill);
      hole.lineTo(ws + ww, sill + wh);
      hole.lineTo(ws, sill + wh);
      hole.closePath();
    }
    shape.holes.push(hole);
  }

  const extrudeGeom = new THREE.ExtrudeGeometry(shape, {
    depth: T,
    bevelEnabled: false,
    curveSegments: 16,
  });
  extrudeGeom.translate(0, 0, -T / 2);
  normalizeExtrudeUVs(extrudeGeom, 0.45);

  const wallMat = createWallMaterial(wall.material, wall.customColor, wall.customTextureUrl, maxAniso);
  if (isSelected) {
    wallMat.emissive = new THREE.Color('#1d4ed8');
    wallMat.emissiveIntensity = 0.22;
  }

  const wallMesh = new THREE.Mesh(extrudeGeom, wallMat);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  wallMesh.userData = { kind: 'wall', id: wall.id };
  group.add(wallMesh);

  // Subtle top coping cap for half-walls or parapet walls
  if (H < 2.2) {
    const capGeom = new THREE.BoxGeometry(length + 0.02, 0.04, T + 0.03);
    const capMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45, metalness: 0.1 });
    const cap = new THREE.Mesh(capGeom, capMat);
    cap.position.set(length / 2, H + 0.02, 0);
    cap.castShadow = true;
    cap.receiveShadow = true;
    cap.userData = { kind: 'wall', id: wall.id };
    group.add(cap);
  }

  // Place doors inside wall local coordinates
  for (const item of wallDoors) {
    const isDoorSel = selected?.kind === 'door' && selected.id === item.door.id;
    const doorGroup = buildDoorGroup(item.door, item.w, item.h, T, isDoorSel, isSoftwareGl, maxAniso);
    doorGroup.position.set(item.start, 0, 0);
    group.add(doorGroup);
  }

  // Place windows inside wall local coordinates
  for (const win of wallWindows) {
    const ww = Math.min(win.width, Math.max(0.3, length - 0.16));
    const ws = THREE.MathUtils.clamp(win.offset, 0.08, Math.max(0.08, length - ww - 0.08));
    const sill = THREE.MathUtils.clamp(win.sillHeight, 0.06, Math.max(0.06, H - 0.4));
    const wh = Math.min(win.height, H - sill - 0.08);
    if (wh <= 0.15) continue;

    const isWinSel = selected?.kind === 'window' && selected.id === win.id;
    const winGroup = buildWindowGroup(win, ww, wh, T, isWinSel, isSoftwareGl);
    winGroup.position.set(ws, sill, 0);
    group.add(winGroup);
  }

  group.position.set(wall.x1, wall.baseY, wall.z1);
  group.rotation.y = -angle;
  return group;
}

function buildDoorGroup(
  door: Door,
  w: number,
  h: number,
  wallT: number,
  isSelected: boolean,
  isSoftwareGl: boolean,
  maxAniso: number
): THREE.Group {
  const g = new THREE.Group();
  g.userData = { kind: 'door', id: door.id };

  const frameT = 0.055;
  const frameDepth = wallT + 0.03;
  const frameMat = new THREE.MeshStandardMaterial({
    color: door.frameColor,
    roughness: 0.45,
    metalness: 0.25,
    emissive: isSelected ? new THREE.Color('#2563eb') : new THREE.Color('#000000'),
    emissiveIntensity: isSelected ? 0.38 : 0,
  });

  const leafMat = door.customTextureUrl
    ? new THREE.MeshStandardMaterial({
        map: (() => {
          const t = new THREE.TextureLoader().load(door.customTextureUrl);
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = maxAniso;
          return t;
        })(),
        roughness: 0.48,
      })
    : new THREE.MeshStandardMaterial({
        map: getWoodPlankTexture(`door_${door.leafColor}`, door.leafColor, '#26170d', maxAniso),
        color: '#ffffff',
        roughness: 0.45,
        metalness: 0.08,
      });

  const metalMat = createMetalMaterial('#d4d4d8', 0.2);
  const darkMetal = createMetalMaterial('#18181b', 0.35);
  const glassMat = createGlassMaterial('#bae6fd', isSoftwareGl);

  const innerW = w - frameT * 2;
  const innerH = h - frameT;

  // Frame Jambs (Left, Right, Header)
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, frameDepth), frameMat);
  leftJamb.position.set(frameT / 2, h / 2, 0);
  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, frameDepth), frameMat);
  rightJamb.position.set(w - frameT / 2, h / 2, 0);
  const headerJamb = new THREE.Mesh(new THREE.BoxGeometry(w, frameT, frameDepth), frameMat);
  headerJamb.position.set(w / 2, h - frameT / 2, 0);
  const sillPlate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, frameDepth + 0.01), metalMat);
  sillPlate.position.set(w / 2, 0.008, 0);

  [leftJamb, rightJamb, headerJamb, sillPlate].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData = { kind: 'door', id: door.id };
    g.add(m);
  });

  const swingSign = door.flipSwing ? -1 : 1;
  const openAngle = door.openAmount * (Math.PI * 0.42) * swingSign;

  if (door.type === 'double_french') {
    const leafW = innerW / 2 - 0.005;
    for (let side = 0; side < 2; side++) {
      const pivot = new THREE.Group();
      pivot.position.set(side === 0 ? frameT : w - frameT, 0, 0);
      pivot.rotation.y = side === 0 ? -openAngle : openAngle;

      const xOffset = side === 0 ? leafW / 2 : -leafW / 2;
      const stileL = new THREE.Mesh(new THREE.BoxGeometry(0.08, innerH, 0.045), frameMat);
      stileL.position.set(xOffset - leafW / 2 + 0.04, innerH / 2, 0);
      const stileR = new THREE.Mesh(new THREE.BoxGeometry(0.08, innerH, 0.045), frameMat);
      stileR.position.set(xOffset + leafW / 2 - 0.04, innerH / 2, 0);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.1, 0.045), frameMat);
      railTop.position.set(xOffset, innerH - 0.05, 0);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.18, 0.045), frameMat);
      railBot.position.set(xOffset, 0.09, 0);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.14, innerH - 0.28, 0.015), glassMat);
      pane.position.set(xOffset, innerH / 2 + 0.04, 0);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.09), metalMat);
      handle.position.set(side === 0 ? leafW - 0.07 : -leafW + 0.07, 1.0, 0);

      [stileL, stileR, railTop, railBot, pane, handle].forEach((m) => {
        m.castShadow = true;
        m.userData = { kind: 'door', id: door.id };
        pivot.add(m);
      });
      g.add(pivot);
    }
  } else if (door.type === 'sliding_glass') {
    const panelW = innerW * 0.54;
    // Fixed panel
    const fixedFrame = new THREE.Mesh(new THREE.BoxGeometry(panelW, innerH, 0.04), darkMetal);
    fixedFrame.position.set(frameT + panelW / 2, innerH / 2, -0.025);
    const fixedGlass = new THREE.Mesh(new THREE.BoxGeometry(panelW - 0.1, innerH - 0.12, 0.014), glassMat);
    fixedGlass.position.copy(fixedFrame.position);

    // Sliding panel
    const slideX = w - frameT - panelW / 2 - door.openAmount * (innerW - panelW) * 0.9;
    const slideGroup = new THREE.Group();
    const sBorderTop = new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.06, 0.042), darkMetal);
    sBorderTop.position.set(0, innerH - 0.03, 0);
    const sBorderBot = new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.07, 0.042), darkMetal);
    sBorderBot.position.set(0, 0.035, 0);
    const sBorderL = new THREE.Mesh(new THREE.BoxGeometry(0.06, innerH, 0.042), darkMetal);
    sBorderL.position.set(-panelW / 2 + 0.03, innerH / 2, 0);
    const sBorderR = new THREE.Mesh(new THREE.BoxGeometry(0.06, innerH, 0.042), darkMetal);
    sBorderR.position.set(panelW / 2 - 0.03, innerH / 2, 0);
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(panelW - 0.11, innerH - 0.12, 0.015), glassMat);
    sGlass.position.set(0, innerH / 2, 0);
    const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.65, 10), metalMat);
    pullBar.position.set(-panelW / 2 + 0.08, 1.05, 0.04);

    slideGroup.position.set(slideX, 0, 0.028);
    [sBorderTop, sBorderBot, sBorderL, sBorderR, sGlass, pullBar].forEach((m) => {
      m.castShadow = true;
      m.userData = { kind: 'door', id: door.id };
      slideGroup.add(m);
    });

    [fixedFrame, fixedGlass].forEach((m) => {
      m.castShadow = true;
      m.userData = { kind: 'door', id: door.id };
      g.add(m);
    });
    g.add(slideGroup);
  } else if (door.type === 'barn_pocket') {
    // Exposed black rail above door
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 1.8, 0.045, 0.04), darkMetal);
    rail.position.set(w * 0.25, h + 0.08, wallT / 2 + 0.05);
    rail.userData = { kind: 'door', id: door.id };
    g.add(rail);

    const leaf = new THREE.Group();
    const slideOffset = -door.openAmount * w * 0.88;
    leaf.position.set(w / 2 + slideOffset, 0, wallT / 2 + 0.035);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.02, 0.045), leafMat);
    slab.position.set(0, (h + 0.02) / 2, 0);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.11, 0.055), darkMetal);
    brace.position.set(0, 1.05, 0);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.08), darkMetal);
    handle.position.set(w * 0.36, 1.05, 0.03);

    [slab, brace, handle].forEach((m) => {
      m.castShadow = true;
      m.userData = { kind: 'door', id: door.id };
      leaf.add(m);
    });
    g.add(leaf);
  } else if (door.type === 'pivot_luxury') {
    const pivot = new THREE.Group();
    pivot.position.set(frameT + innerW * 0.18, 0, 0);
    pivot.rotation.y = -openAngle;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(innerW, innerH, 0.065), leafMat);
    slab.position.set(innerW * 0.32, innerH / 2, 0);
    const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.08, innerH - 0.16, 0.07), glassMat);
    inlay.position.set(innerW * 0.65, innerH / 2, 0);
    const barF = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.4, 12), metalMat);
    barF.position.set(innerW * 0.74, 1.15, 0.055);
    const barB = barF.clone();
    barB.position.z = -0.055;

    [slab, inlay, barF, barB].forEach((m) => {
      m.castShadow = true;
      m.userData = { kind: 'door', id: door.id };
      pivot.add(m);
    });
    g.add(pivot);
  } else {
    // single_panel or arched_entry
    const pivot = new THREE.Group();
    pivot.position.set(frameT, 0, 0);
    pivot.rotation.y = -openAngle;

    const leafH = door.type === 'arched_entry' ? Math.max(1.4, innerH - w * 0.35) : innerH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(innerW, leafH, 0.048), leafMat);
    slab.position.set(innerW / 2, leafH / 2, 0);

    // Decorative raised trim panels
    const panelTop = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.66, leafH * 0.34, 0.058), frameMat);
    panelTop.position.set(innerW / 2, leafH * 0.68, 0);
    const panelBot = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.66, leafH * 0.28, 0.058), frameMat);
    panelBot.position.set(innerW / 2, leafH * 0.26, 0);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.11), metalMat);
    lever.position.set(innerW - 0.11, 1.0, 0);

    [slab, panelTop, panelBot, lever].forEach((m) => {
      m.castShadow = true;
      m.userData = { kind: 'door', id: door.id };
      pivot.add(m);
    });
    g.add(pivot);

    if (door.type === 'arched_entry') {
      const transomGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(innerW / 2, innerW / 2, 0.02, 20, 1, false, 0, Math.PI),
        glassMat
      );
      transomGlass.rotation.x = Math.PI / 2;
      transomGlass.rotation.z = -Math.PI / 2;
      transomGlass.position.set(w / 2, leafH, 0);
      transomGlass.userData = { kind: 'door', id: door.id };
      g.add(transomGlass);
    }
  }

  return g;
}

function buildWindowGroup(
  win: WindowItem,
  w: number,
  h: number,
  wallT: number,
  isSelected: boolean,
  isSoftwareGl: boolean
): THREE.Group {
  const g = new THREE.Group();
  g.userData = { kind: 'window', id: win.id };

  const frameMat = new THREE.MeshStandardMaterial({
    color: win.frameColor,
    roughness: 0.35,
    metalness: 0.45,
    emissive: isSelected ? new THREE.Color('#2563eb') : new THREE.Color('#000000'),
    emissiveIntensity: isSelected ? 0.4 : 0,
  });
  const sillMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 });
  const glassMat = createGlassMaterial(win.glassTint, isSoftwareGl);

  const fT = 0.045;
  const fD = wallT + 0.025;

  const bayDepth = win.type === 'bay' ? 0.45 : 0;

  // Window Sill
  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.04, fD + 0.09 + bayDepth),
    sillMat
  );
  sill.position.set(w / 2, 0.01, bayDepth / 2);
  sill.castShadow = true;
  sill.receiveShadow = true;
  sill.userData = { kind: 'window', id: win.id };
  g.add(sill);

  if (win.type === 'bay') {
    // 3-facet projecting bay box
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.05, fD + 0.06 + bayDepth), frameMat);
    topCap.position.set(w / 2, h - 0.02, bayDepth / 2);
    const centerGlass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, h - 0.08, 0.018), glassMat);
    centerGlass.position.set(w / 2, h / 2, bayDepth + wallT / 2 - 0.02);

    const sideW = Math.hypot(w * 0.22, bayDepth);
    const sideAngle = Math.atan2(bayDepth, w * 0.22);

    const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(sideW, h - 0.08, 0.018), glassMat);
    leftGlass.position.set(w * 0.11, h / 2, (bayDepth + wallT / 2) / 2);
    leftGlass.rotation.y = -sideAngle;

    const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(sideW, h - 0.08, 0.018), glassMat);
    rightGlass.position.set(w * 0.89, h / 2, (bayDepth + wallT / 2) / 2);
    rightGlass.rotation.y = sideAngle;

    const mL = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.05), frameMat);
    mL.position.set(w * 0.22, h / 2, bayDepth + wallT / 2 - 0.02);
    const mR = mL.clone();
    mR.position.x = w * 0.78;

    [topCap, centerGlass, leftGlass, rightGlass, mL, mR].forEach((m) => {
      m.castShadow = true;
      m.userData = { kind: 'window', id: win.id };
      g.add(m);
    });
    return g;
  }

  // Standard rectangular frame bars
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, fT, fD), frameMat);
  topBar.position.set(w / 2, h - fT / 2, 0);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(w, fT, fD), frameMat);
  botBar.position.set(w / 2, fT / 2, 0);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(fT, h, fD), frameMat);
  leftBar.position.set(fT / 2, h / 2, 0);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(fT, h, fD), frameMat);
  rightBar.position.set(w - fT / 2, h / 2, 0);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(w - fT * 2, h - fT * 2, 0.014), glassMat);
  glass.position.set(w / 2, h / 2, 0);

  [topBar, botBar, leftBar, rightBar, glass].forEach((m) => {
    m.castShadow = true;
    m.userData = { kind: 'window', id: win.id };
    g.add(m);
  });

  if (win.type === 'casement' || win.type === 'sliding') {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.036, h - fT * 2, fD * 0.6), frameMat);
    mullion.position.set(w / 2, h / 2, 0);
    mullion.userData = { kind: 'window', id: win.id };
    g.add(mullion);
  } else if (win.type === 'clerestory') {
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, h - fT * 2, fD * 0.5), frameMat);
    m1.position.set(w * 0.33, h / 2, 0);
    const m2 = m1.clone();
    m2.position.x = w * 0.67;
    [m1, m2].forEach((m) => {
      m.userData = { kind: 'window', id: win.id };
      g.add(m);
    });
  }

  return g;
}

export function buildStairGroup(
  stair: Staircase,
  isSelected: boolean,
  isSoftwareGl: boolean,
  maxAniso: number
): THREE.Group {
  const g = new THREE.Group();
  g.userData = { kind: 'stair', id: stair.id };

  const treadColors: Record<Staircase['treadMaterial'], [string, string]> = {
    oak: ['#c19664', '#8b5e34'],
    walnut: ['#664329', '#3b2414'],
    marble: ['#e5e7eb', '#9ca3af'],
    concrete: ['#94a3b8', '#64748b'],
  };
  const [baseHex, grainHex] = treadColors[stair.treadMaterial];

  const treadMat = new THREE.MeshStandardMaterial({
    map: getWoodPlankTexture(`stair_${stair.treadMaterial}`, baseHex, grainHex, maxAniso),
    roughness: stair.treadMaterial === 'marble' ? 0.22 : 0.45,
    metalness: 0.05,
    emissive: isSelected ? new THREE.Color('#1d4ed8') : new THREE.Color('#000000'),
    emissiveIntensity: isSelected ? 0.25 : 0,
  });

  const stringerMat = createMetalMaterial('#1e293b', 0.32);
  const steelMat = createMetalMaterial('#cbd5e1', 0.22);
  const glassRailMat = createGlassMaterial('#bae6fd', isSoftwareGl);

  const steps = Math.max(4, Math.min(32, Math.round(stair.steps)));
  const totalH = Math.max(1.0, stair.height);
  const stepRise = totalH / steps;
  const W = Math.max(0.6, stair.width);
  const L = Math.max(1.2, stair.length);

  const addRailingAlongSegment = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number
  ) => {
    if (stair.railing === 'none') return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const segLen = Math.hypot(dx, dy, dz);
    const railH = 0.92;

    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2 + railH;
    const midZ = (z1 + z2) / 2;

    // Top handrail tube
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(x1, y1 + railH, z1),
      new THREE.Vector3(x2, y2 + railH, z2)
    );
    const railGeom = new THREE.TubeGeometry(curve, 2, 0.024, 8, false);
    const railMat = stair.railing === 'wood' ? treadMat : steelMat;
    const railMesh = new THREE.Mesh(railGeom, railMat);
    railMesh.castShadow = true;
    railMesh.userData = { kind: 'stair', id: stair.id };
    g.add(railMesh);

    // Posts
    const posts = Math.max(2, Math.ceil(segLen / 0.9) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const px = THREE.MathUtils.lerp(x1, x2, t);
      const py = THREE.MathUtils.lerp(y1, y2, t);
      const pz = THREE.MathUtils.lerp(z1, z2, t);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, railH, 8), stringerMat);
      post.position.set(px, py + railH / 2, pz);
      post.castShadow = true;
      post.userData = { kind: 'stair', id: stair.id };
      g.add(post);
    }

    if (stair.railing === 'glass') {
      const horizLen = Math.hypot(dx, dz);
      const yaw = Math.atan2(dz, dx);
      const slope = Math.atan2(dy, horizLen);
      const panelGroup = new THREE.Group();
      panelGroup.position.set(midX, midY - railH * 0.45, midZ);
      panelGroup.rotation.y = -yaw;
      const glassPanel = new THREE.Mesh(
        new THREE.BoxGeometry(segLen, railH * 0.78, 0.014),
        glassRailMat
      );
      glassPanel.rotation.z = slope;
      glassPanel.userData = { kind: 'stair', id: stair.id };
      panelGroup.add(glassPanel);
      g.add(panelGroup);
    }
  };

  if (stair.type === 'straight' || stair.type === 'floating') {
    const treadD = L / steps;
    const isFloating = stair.type === 'floating';

    for (let i = 0; i < steps; i++) {
      const y = (i + 1) * stepRise;
      const z = -L / 2 + (i + 0.5) * treadD;

      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(W, isFloating ? 0.065 : 0.048, treadD * 1.08),
        treadMat
      );
      tread.position.set(0, y - 0.025, z);
      tread.castShadow = true;
      tread.receiveShadow = true;
      tread.userData = { kind: 'stair', id: stair.id };
      g.add(tread);

      if (!isFloating) {
        const riser = new THREE.Mesh(
          new THREE.BoxGeometry(W - 0.04, stepRise, 0.028),
          stringerMat
        );
        riser.position.set(0, y - stepRise / 2, z - treadD / 2 + 0.014);
        riser.castShadow = true;
        riser.receiveShadow = true;
        riser.userData = { kind: 'stair', id: stair.id };
        g.add(riser);
      }
    }

    // Stringer beams
    const diagLen = Math.hypot(L, totalH);
    const slope = Math.atan2(totalH, L);
    if (isFloating) {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, diagLen), stringerMat);
      spine.position.set(0, totalH / 2 - 0.14, 0);
      spine.rotation.x = -slope;
      spine.castShadow = true;
      spine.userData = { kind: 'stair', id: stair.id };
      g.add(spine);
    } else {
      for (const sx of [-W / 2 + 0.04, W / 2 - 0.04]) {
        const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, diagLen), stringerMat);
        stringer.position.set(sx, totalH / 2 - 0.1, 0);
        stringer.rotation.x = -slope;
        stringer.castShadow = true;
        stringer.userData = { kind: 'stair', id: stair.id };
        g.add(stringer);
      }
    }

    addRailingAlongSegment(-W / 2 + 0.04, stepRise, -L / 2, -W / 2 + 0.04, totalH, L / 2);
    addRailingAlongSegment(W / 2 - 0.04, stepRise, -L / 2, W / 2 - 0.04, totalH, L / 2);
  } else if (stair.type === 'l_shape') {
    const firstSteps = Math.floor(steps / 2);
    const secondSteps = steps - firstSteps - 1;
    const landingY = (firstSteps + 1) * stepRise;

    const leg1Len = L - W;
    const treadD1 = leg1Len / firstSteps;
    for (let i = 0; i < firstSteps; i++) {
      const y = (i + 1) * stepRise;
      const z = -L / 2 + (i + 0.5) * treadD1;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(W, 0.055, treadD1 * 1.05), treadMat);
      tread.position.set(-W * 0.45, y - 0.025, z);
      tread.castShadow = true;
      tread.receiveShadow = true;
      tread.userData = { kind: 'stair', id: stair.id };
      g.add(tread);
    }

    // Mid-landing
    const landing = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.12, W + 0.1), treadMat);
    landing.position.set(-W * 0.45, landingY - 0.06, L / 2 - W / 2);
    landing.castShadow = true;
    landing.receiveShadow = true;
    landing.userData = { kind: 'stair', id: stair.id };
    g.add(landing);

    // Second leg turning +X
    const leg2Len = Math.max(1.2, W * 1.3);
    const treadD2 = leg2Len / Math.max(1, secondSteps);
    for (let j = 0; j < secondSteps; j++) {
      const y = landingY + (j + 1) * stepRise;
      const x = -W * 0.45 + W / 2 + (j + 0.5) * treadD2;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(treadD2 * 1.05, 0.055, W), treadMat);
      tread.position.set(x, y - 0.025, L / 2 - W / 2);
      tread.castShadow = true;
      tread.receiveShadow = true;
      tread.userData = { kind: 'stair', id: stair.id };
      g.add(tread);
    }

    addRailingAlongSegment(-W * 0.9, stepRise, -L / 2, -W * 0.9, landingY, L / 2);
    addRailingAlongSegment(-W * 0.9, landingY, L / 2, W * 0.05 + leg2Len, totalH, L / 2);
  } else if (stair.type === 'u_shape') {
    const firstSteps = Math.floor((steps - 1) / 2);
    const secondSteps = steps - firstSteps - 1;
    const landingY = (firstSteps + 1) * stepRise;
    const runLen = L - W;
    const treadD1 = runLen / Math.max(1, firstSteps);
    const treadD2 = runLen / Math.max(1, secondSteps);

    for (let i = 0; i < firstSteps; i++) {
      const y = (i + 1) * stepRise;
      const z = -L / 2 + (i + 0.5) * treadD1;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(W, 0.055, treadD1 * 1.05), treadMat);
      tread.position.set(-W * 0.58, y - 0.025, z);
      tread.castShadow = true;
      tread.userData = { kind: 'stair', id: stair.id };
      g.add(tread);
    }

    const landing = new THREE.Mesh(new THREE.BoxGeometry(W * 2.25, 0.12, W), treadMat);
    landing.position.set(0, landingY - 0.06, L / 2 - W / 2);
    landing.castShadow = true;
    landing.userData = { kind: 'stair', id: stair.id };
    g.add(landing);

    for (let j = 0; j < secondSteps; j++) {
      const y = landingY + (j + 1) * stepRise;
      const z = L / 2 - W - (j + 0.5) * treadD2;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(W, 0.055, treadD2 * 1.05), treadMat);
      tread.position.set(W * 0.58, y - 0.025, z);
      tread.castShadow = true;
      tread.userData = { kind: 'stair', id: stair.id };
      g.add(tread);
    }

    addRailingAlongSegment(-W * 1.05, stepRise, -L / 2, -W * 1.05, landingY, L / 2);
    addRailingAlongSegment(W * 1.05, landingY, L / 2, W * 1.05, totalH, -L / 2);
  } else if (stair.type === 'spiral') {
    const radius = W / 2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, totalH + 0.9, 16), stringerMat);
    pole.position.set(0, (totalH + 0.9) / 2, 0);
    pole.castShadow = true;
    pole.userData = { kind: 'stair', id: stair.id };
    g.add(pole);

    const railPoints: THREE.Vector3[] = [];
    const totalAngle = Math.PI * 1.75;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const angle = t * totalAngle;
      const y = (i + 1) * stepRise;

      const treadPivot = new THREE.Group();
      treadPivot.position.set(0, y - 0.025, 0);
      treadPivot.rotation.y = angle;

      const tread = new THREE.Mesh(new THREE.BoxGeometry(radius - 0.06, 0.05, 0.34), treadMat);
      tread.position.set(radius / 2 + 0.03, 0, 0);
      tread.castShadow = true;
      tread.receiveShadow = true;
      tread.userData = { kind: 'stair', id: stair.id };
      treadPivot.add(tread);

      if (stair.railing !== 'none') {
        const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 8), steelMat);
        baluster.position.set(radius - 0.04, 0.45, 0);
        baluster.userData = { kind: 'stair', id: stair.id };
        treadPivot.add(baluster);
      }

      g.add(treadPivot);

      railPoints.push(
        new THREE.Vector3(
          Math.cos(-angle) * (radius - 0.04),
          y + 0.9,
          Math.sin(-angle) * (radius - 0.04)
        )
      );
    }

    if (stair.railing !== 'none' && railPoints.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(railPoints);
      const helix = new THREE.TubeGeometry(curve, 48, 0.024, 8, false);
      const railMesh = new THREE.Mesh(helix, stair.railing === 'wood' ? treadMat : steelMat);
      railMesh.castShadow = true;
      railMesh.userData = { kind: 'stair', id: stair.id };
      g.add(railMesh);
    }
  }

  g.position.set(stair.x, 0, stair.z);
  g.rotation.y = -stair.rotation;
  return g;
}

export function buildCeilingGroup(
  project: HomeProject,
  isSoftwareGl: boolean,
  maxAniso: number
): THREE.Group {
  const g = new THREE.Group();
  const { ceiling, walls, floors, stairs, manualCutouts } = project;
  if (!ceiling.visible) return g;

  // Compute outer footprint bounds from ground walls and floors
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const w of walls) {
    if (w.baseY > 0.5) continue;
    minX = Math.min(minX, w.x1, w.x2);
    maxX = Math.max(maxX, w.x1, w.x2);
    minZ = Math.min(minZ, w.z1, w.z2);
    maxZ = Math.max(maxZ, w.z1, w.z2);
  }
  for (const f of floors) {
    minX = Math.min(minX, f.x - f.width / 2);
    maxX = Math.max(maxX, f.x + f.width / 2);
    minZ = Math.min(minZ, f.z - f.depth / 2);
    maxZ = Math.max(maxZ, f.z + f.depth / 2);
  }

  if (!Number.isFinite(minX)) {
    minX = -5;
    maxX = 5;
    minZ = -4;
    maxZ = 4;
  }

  const overhang = 0.25;
  minX -= overhang;
  maxX += overhang;
  minZ -= overhang;
  maxZ += overhang;

  // Map world (x, z) -> Shape 2D (x, -z) so after rotateX(-PI/2) it lands at (x, y, z)
  const shape = new THREE.Shape();
  shape.moveTo(minX, -minZ);
  shape.lineTo(maxX, -minZ);
  shape.lineTo(maxX, -maxZ);
  shape.lineTo(minX, -maxZ);
  shape.closePath();

  const cutouts: StairCutoutRect[] = [];
  if (ceiling.autoCutStairs) {
    for (const st of stairs) {
      if (st.cutCeiling) {
        cutouts.push(getStairCutoutRect(st));
      }
    }
  }
  for (const mc of manualCutouts) {
    cutouts.push({
      id: mc.id,
      cx: mc.x,
      cz: mc.z,
      width: mc.width,
      depth: mc.depth,
      rotation: mc.rotation,
      showGuardrail: true,
    });
  }

  // Cut holes into ceiling slab
  for (const cut of cutouts) {
    const pts = getRotatedRectPoints(cut.cx, cut.cz, cut.width, cut.depth, cut.rotation);
    const hole = new THREE.Path();
    pts.forEach(([px, pz], idx) => {
      const cx = THREE.MathUtils.clamp(px, minX + 0.15, maxX - 0.15);
      const cz = THREE.MathUtils.clamp(pz, minZ + 0.15, maxZ - 0.15);
      if (idx === 0) hole.moveTo(cx, -cz);
      else hole.lineTo(cx, -cz);
    });
    hole.closePath();
    shape.holes.push(hole);
  }

  const slabT = Math.max(0.1, ceiling.thickness);
  const slabGeom = new THREE.ExtrudeGeometry(shape, {
    depth: slabT,
    bevelEnabled: false,
  });
  slabGeom.rotateX(-Math.PI / 2);
  normalizeExtrudeUVs(slabGeom, 0.35);

  const slabMat = createCeilingMaterial(ceiling.material, ceiling.opacity, maxAniso);
  const slabMesh = new THREE.Mesh(slabGeom, slabMat);
  slabMesh.position.y = ceiling.height;
  slabMesh.castShadow = true;
  slabMesh.receiveShadow = true;
  slabMesh.userData = { kind: 'ceiling', id: 'ceiling' };
  g.add(slabMesh);

  // Add architectural trim & upper safety guardrail around every ceiling cutout
  const trimMat = createMetalMaterial('#334155', 0.35);
  const railGlassMat = createGlassMaterial('#bae6fd', isSoftwareGl);

  for (const cut of cutouts) {
    const cutGroup = new THREE.Group();
    cutGroup.position.set(cut.cx, ceiling.height, cut.cz);
    cutGroup.rotation.y = -cut.rotation;

    const hw = cut.width / 2;
    const hd = cut.depth / 2;

    // Fascia edge trim around cut opening
    const trimBars: [number, number, number, number][] = [
      [0, -hd, cut.width + 0.04, 0.04],
      [0, hd, cut.width + 0.04, 0.04],
      [-hw, 0, 0.04, cut.depth],
      [hw, 0, 0.04, cut.depth],
    ];
    for (const [bx, bz, bw, bd] of trimBars) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, slabT + 0.03, bd), trimMat);
      bar.position.set(bx, slabT / 2, bz);
      bar.castShadow = true;
      bar.userData = { kind: cut.id.startsWith('cut') ? 'cutout' : 'stair', id: cut.id };
      cutGroup.add(bar);
    }

    // Upper floor stairwell safety balustrade around the cut
    if (cut.showGuardrail) {
      const gH = 0.92;
      const sides: [number, number, number, number][] = [
        [0, -hd - 0.02, cut.width, 0.02],
        [-hw - 0.02, 0, 0.02, cut.depth],
        [hw + 0.02, 0, 0.02, cut.depth],
      ];
      for (const [sx, sz, sw, sd] of sides) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(sw, gH, sd), railGlassMat);
        panel.position.set(sx, slabT + gH / 2, sz);
        panel.userData = { kind: cut.id.startsWith('cut') ? 'cutout' : 'stair', id: cut.id };
        cutGroup.add(panel);

        const capRail = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.04, 0.035, sd + 0.03), trimMat);
        capRail.position.set(sx, slabT + gH + 0.015, sz);
        capRail.castShadow = true;
        capRail.userData = { kind: cut.id.startsWith('cut') ? 'cutout' : 'stair', id: cut.id };
        cutGroup.add(capRail);
      }
    }

    g.add(cutGroup);
  }

  // Optional Roof Style above ceiling slab
  const totalW = maxX - minX;
  const totalD = maxZ - minZ;
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const roofBaseY = ceiling.height + slabT;

  if (ceiling.roofStyle === 'pergola') {
    const beamMat = new THREE.MeshStandardMaterial({ color: '#785233', roughness: 0.55 });
    const count = Math.max(4, Math.floor(totalW / 0.9));
    for (let i = 0; i < count; i++) {
      const x = minX + 0.3 + (i / (count - 1)) * (totalW - 0.6);
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, totalD), beamMat);
      louver.position.set(x, roofBaseY + 0.25, centerZ);
      louver.castShadow = true;
      g.add(louver);
    }
  } else if (ceiling.roofStyle === 'gable') {
    const roofH = Math.min(2.6, Math.min(totalW, totalD) * 0.28);
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-totalW / 2 - 0.3, 0);
    roofShape.lineTo(totalW / 2 + 0.3, 0);
    roofShape.lineTo(0, roofH);
    roofShape.closePath();

    const gableGeom = new THREE.ExtrudeGeometry(roofShape, {
      depth: totalD + 0.6,
      bevelEnabled: false,
    });
    const gableMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.72,
      metalness: 0.15,
      transparent: ceiling.opacity < 0.99,
      opacity: ceiling.opacity,
    });
    const gable = new THREE.Mesh(gableGeom, gableMat);
    gable.position.set(centerX, roofBaseY, minZ - 0.3);
    gable.castShadow = true;
    gable.receiveShadow = true;
    g.add(gable);
  }

  return g;
}

export function buildFloorMesh(
  floor: FloorZone,
  isSelected: boolean,
  maxAniso: number
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(floor.width, 0.08, floor.depth);
  const mat = createFloorMaterial(floor.material, maxAniso);
  if (mat.map) {
    mat.map = mat.map.clone();
    mat.map.repeat.set(Math.max(1, floor.width / 2.2), Math.max(1, floor.depth / 2.2));
    mat.map.needsUpdate = true;
  }
  if (isSelected) {
    mat.emissive = new THREE.Color('#1d4ed8');
    mat.emissiveIntensity = 0.2;
  }
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(floor.x, -0.04, floor.z);
  mesh.receiveShadow = true;
  mesh.userData = { kind: 'floor', id: floor.id };
  return mesh;
}

export function buildFurnitureGroup(
  item: FurnitureItem,
  isSelected: boolean,
  interiorLightsOn: boolean
): THREE.Group {
  const g = new THREE.Group();
  g.userData = { kind: 'furniture', id: item.id };

  const primaryMat = new THREE.MeshStandardMaterial({
    color: item.color,
    roughness: 0.65,
    metalness: 0.05,
    emissive: isSelected ? new THREE.Color('#2563eb') : new THREE.Color('#000000'),
    emissiveIntensity: isSelected ? 0.28 : 0,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c5333', roughness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.35, metalness: 0.5 });
  const fabricLight = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 });

  const { width: w, depth: d, height: h } = item;

  if (item.type === 'sofa') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), primaryMat);
    base.position.set(0, 0.18, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.2, 0.22), primaryMat);
    back.position.set(0, 0.45, -d / 2 + 0.11);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, d), primaryMat);
    armL.position.set(-w / 2 + 0.09, 0.3, 0);
    const armR = armL.clone();
    armR.position.x = w / 2 - 0.09;
    [base, back, armL, armR].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
    for (let i = 0; i < 3; i++) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry((w - 0.44) / 3, 0.14, d - 0.28), primaryMat);
      cushion.position.set((-w / 2 + 0.22 + ((w - 0.44) / 6)) + i * ((w - 0.44) / 3), 0.36, 0.06);
      cushion.castShadow = true;
      g.add(cushion);
    }
  } else if (item.type === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), woodMat);
    frame.position.set(0, 0.14, 0);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), woodMat);
    headboard.position.set(0, h / 2, -d / 2 + 0.06);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.22, d - 0.16), fabricLight);
    mattress.position.set(0, 0.36, 0.04);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.24, d * 0.6), primaryMat);
    blanket.position.set(0, 0.37, d * 0.17);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 0.12, 0.42), fabricLight);
    p1.position.set(-w * 0.22, 0.52, -d / 2 + 0.38);
    const p2 = p1.clone();
    p2.position.x = w * 0.22;
    [frame, headboard, mattress, blanket, p1, p2].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
  } else if (item.type === 'dining_table') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), primaryMat);
    top.position.set(0, h - 0.03, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
    for (const [lx, lz] of [
      [-w / 2 + 0.12, -d / 2 + 0.12],
      [w / 2 - 0.12, -d / 2 + 0.12],
      [-w / 2 + 0.12, d / 2 - 0.12],
      [w / 2 - 0.12, d / 2 - 0.12],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, h - 0.04, 0.07), darkMat);
      leg.position.set(lx, (h - 0.04) / 2, lz);
      leg.castShadow = true;
      g.add(leg);
    }
    // 4 minimalist chairs
    for (const [cx, cz, rot] of [
      [-w * 0.28, -d / 2 - 0.22, 0],
      [w * 0.28, -d / 2 - 0.22, 0],
      [-w * 0.28, d / 2 + 0.22, Math.PI],
      [w * 0.28, d / 2 + 0.22, Math.PI],
    ]) {
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), fabricLight);
      seat.position.y = 0.45;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.05), woodMat);
      back.position.set(0, 0.66, -0.18);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.16, 0.44, 8), darkMat);
      base.position.y = 0.22;
      chair.add(seat, back, base);
      chair.position.set(cx, 0, cz);
      chair.rotation.y = rot;
      chair.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) c.castShadow = true;
      });
      g.add(chair);
    }
  } else if (item.type === 'kitchen_island') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, h - 0.06, d - 0.16), darkMat);
    body.position.set(0, (h - 0.06) / 2, 0);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), primaryMat);
    counter.position.set(0, h - 0.03, 0);
    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.45), createMetalMaterial('#cbd5e1', 0.2));
    sink.position.set(-w * 0.2, h + 0.005, 0);
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8), createMetalMaterial('#e2e8f0', 0.15));
    faucet.position.set(-w * 0.2, h + 0.14, -0.18);
    [body, counter, sink, faucet].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
  } else if (item.type === 'tv_console') {
    const credenza = new THREE.Mesh(new THREE.BoxGeometry(w, 0.48, d), primaryMat);
    credenza.position.set(0, 0.26, 0);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.88, 0.04), darkMat);
    screen.position.set(0, 1.02, 0);
    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.8, 0.82),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.3 })
    );
    display.position.set(0, 1.02, 0.022);
    [credenza, screen, display].forEach((m) => {
      m.castShadow = true;
      g.add(m);
    });
  } else if (item.type === 'plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 16), fabricLight);
    pot.position.y = 0.21;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 8), woodMat);
    trunk.position.y = 0.72;
    const leafMat = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.8 });
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), leafMat);
    c1.position.set(0, 1.32, 0);
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), leafMat);
    c2.position.set(0.18, 1.12, 0.12);
    const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), leafMat);
    c3.position.set(-0.18, 1.15, -0.1);
    [pot, trunk, c1, c2, c3].forEach((m) => {
      m.castShadow = true;
      g.add(m);
    });
  } else if (item.type === 'smart_light') {
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 16), darkMat);
    canopy.position.y = 0.35;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 8), darkMat);
    rod.position.y = 0.18;
    const shadeMat = new THREE.MeshStandardMaterial({
      color: interiorLightsOn ? '#fef3c7' : '#cbd5e1',
      emissive: interiorLightsOn ? new THREE.Color('#f59e0b') : new THREE.Color('#000000'),
      emissiveIntensity: interiorLightsOn ? 1.4 : 0,
      roughness: 0.3,
    });
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), shadeMat);
    shade.scale.set(1.2, 0.65, 1.2);
    g.add(canopy, rod, shade);
  } else if (item.type === 'bathtub') {
    const tub = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fabricLight);
    tub.position.y = h / 2;
    const inner = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.18, 0.05, d - 0.18),
      new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.1, metalness: 0.1 })
    );
    inner.position.y = h - 0.04;
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h + 0.2, 10), createMetalMaterial('#cbd5e1', 0.15));
    faucet.position.set(-w / 2 - 0.08, (h + 0.2) / 2, 0);
    [tub, inner, faucet].forEach((m) => {
      m.castShadow = true;
      g.add(m);
    });
  } else {
    // Wardrobe, Desk, AC Unit
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), primaryMat);
    box.position.y = h / 2;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);
  }

  g.position.set(item.x, item.y, item.z);
  g.rotation.y = -item.rotation;
  g.traverse((child) => {
    child.userData = { kind: 'furniture', id: item.id };
  });
  return g;
}
