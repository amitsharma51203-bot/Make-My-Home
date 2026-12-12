import * as THREE from 'three';
import { CeilingMaterialId, FloorMaterialId, WallMaterialId } from '../types/home';

const textureCache = new Map<string, THREE.Texture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function getWoodPlankTexture(
  key: string,
  baseHex: string,
  grainHex: string,
  maxAniso = 4
): THREE.Texture {
  const cacheKey = `wood_${key}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const plankH = 512 / planks;

  for (let i = 0; i < planks; i++) {
    const y = i * plankH;
    // Slight plank tone shift
    const shade = (i % 3 === 0 ? 12 : i % 2 === 0 ? -10 : 4);
    ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`;
    ctx.fillRect(0, y, 512, plankH);

    // Subtle wood grain lines
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.22;
    for (let g = 0; g < 18; g++) {
      ctx.lineWidth = 1 + (g % 2);
      ctx.beginPath();
      const gy = y + ((g + 0.5) / 18) * plankH;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + Math.sin(g + i) * 4, 340, gy - Math.cos(g) * 4, 512, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Plank seam
    ctx.fillStyle = 'rgba(20, 12, 8, 0.45)';
    ctx.fillRect(0, y, 512, 2);

    // Staggered end joint
    const jointX = ((i * 193 + 90) % 440) + 36;
    ctx.fillRect(jointX, y, 2, plankH);
  }

  const tex = finalizeTexture(canvas, 2, 2, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getMarbleTexture(key: string, maxAniso = 4): THREE.Texture {
  const cacheKey = `marble_${key}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#eceef0';
  ctx.fillRect(0, 0, 512, 512);

  // Organic veins
  for (let v = 0; v < 14; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(130, 142, 158, 0.22)' : 'rgba(180, 188, 198, 0.3)';
    ctx.lineWidth = 1 + (v % 3) * 0.9;
    ctx.beginPath();
    let x = (v * 73) % 512;
    let y = 0;
    ctx.moveTo(x, y);
    for (let step = 1; step <= 8; step++) {
      y = (step / 8) * 512;
      x += Math.sin(step * 1.4 + v) * 42;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Large tile grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  const tex = finalizeTexture(canvas, 2, 2, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getTileTexture(maxAniso = 4): THREE.Texture {
  const cacheKey = 'ceramic_tile';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#d3dbe3';
  ctx.fillRect(0, 0, 512, 512);

  const cells = 4;
  const size = 512 / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const tone = ((r + c) % 2 === 0 ? 216 : 210);
      ctx.fillStyle = `rgb(${tone}, ${tone + 5}, ${tone + 10})`;
      ctx.fillRect(c * size + 3, r * size + 3, size - 6, size - 6);
    }
  }

  const tex = finalizeTexture(canvas, 3, 3, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getBrickTexture(maxAniso = 4): THREE.Texture {
  const cacheKey = 'brick_red';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#c8c3ba'; // mortar
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  const palette = ['#8e4234', '#9e4c3b', '#7f3a2e', '#a65442'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = palette[(r * 3 + Math.abs(c)) % palette.length];
      ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }

  const tex = finalizeTexture(canvas, 1, 1, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getConcreteTexture(toneHex = '#8b949e', maxAniso = 4): THREE.Texture {
  const cacheKey = `concrete_${toneHex}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = toneHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, 256, 128);
  ctx.strokeRect(0, 128, 256, 128);

  const tex = finalizeTexture(canvas, 2, 2, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getWoodSlatTexture(maxAniso = 4): THREE.Texture {
  const cacheKey = 'wood_slat';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1f1916';
  ctx.fillRect(0, 0, 256, 256);

  const slats = 16;
  const sw = 256 / slats;
  for (let i = 0; i < slats; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#8c5e3c' : '#7d5233';
    ctx.fillRect(i * sw + 2, 0, sw - 4, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(i * sw + 2, 0, 2, 256);
  }

  const tex = finalizeTexture(canvas, 1, 1, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getGrassTexture(maxAniso = 4): THREE.Texture {
  const cacheKey = 'grass_lawn';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4f7942';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4000; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 180, 95, 0.22)' : 'rgba(35, 60, 28, 0.18)';
    ctx.fillRect(x, y, 2, 5);
  }

  const tex = finalizeTexture(canvas, 16, 16, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function createWallMaterial(
  matId: WallMaterialId,
  customColor?: string,
  customTextureUrl?: string,
  maxAniso = 4
): THREE.MeshStandardMaterial {
  if (customTextureUrl) {
    const tex = new THREE.TextureLoader().load(customTextureUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.04 });
  }

  switch (matId) {
    case 'plaster_warm':
      return new THREE.MeshStandardMaterial({ color: '#e5ddd0', roughness: 0.85, metalness: 0.02 });
    case 'brick_red':
      return new THREE.MeshStandardMaterial({ map: getBrickTexture(maxAniso), roughness: 0.88, metalness: 0.02 });
    case 'concrete':
      return new THREE.MeshStandardMaterial({ map: getConcreteTexture('#9aa3ae', maxAniso), roughness: 0.82, metalness: 0.05 });
    case 'wood_slat':
      return new THREE.MeshStandardMaterial({ map: getWoodSlatTexture(maxAniso), roughness: 0.65, metalness: 0.05 });
    case 'marble':
      return new THREE.MeshStandardMaterial({ map: getMarbleTexture('wall', maxAniso), roughness: 0.25, metalness: 0.08 });
    case 'slate_dark':
      return new THREE.MeshStandardMaterial({ color: '#2b313c', roughness: 0.78, metalness: 0.08 });
    case 'custom':
      return new THREE.MeshStandardMaterial({ color: customColor || '#cbd5e1', roughness: 0.75, metalness: 0.04 });
    case 'plaster_white':
    default:
      return new THREE.MeshStandardMaterial({ color: '#f3f2ee', roughness: 0.82, metalness: 0.02 });
  }
}

export function createFloorMaterial(matId: FloorMaterialId, maxAniso = 4): THREE.MeshStandardMaterial {
  switch (matId) {
    case 'walnut_wood':
      return new THREE.MeshStandardMaterial({
        map: getWoodPlankTexture('walnut', '#664329', '#3b2414', maxAniso),
        roughness: 0.45,
        metalness: 0.05,
      });
    case 'marble_white':
      return new THREE.MeshStandardMaterial({
        map: getMarbleTexture('floor', maxAniso),
        roughness: 0.18,
        metalness: 0.08,
      });
    case 'ceramic_tile':
      return new THREE.MeshStandardMaterial({
        map: getTileTexture(maxAniso),
        roughness: 0.32,
        metalness: 0.06,
      });
    case 'concrete':
      return new THREE.MeshStandardMaterial({
        map: getConcreteTexture('#7d8691', maxAniso),
        roughness: 0.55,
        metalness: 0.08,
      });
    case 'carpet_warm':
      return new THREE.MeshStandardMaterial({
        color: '#b8afa4',
        roughness: 0.96,
        metalness: 0.0,
      });
    case 'grass':
      return new THREE.MeshStandardMaterial({
        map: getGrassTexture(maxAniso),
        roughness: 0.92,
        metalness: 0.0,
      });
    case 'oak_wood':
    default:
      return new THREE.MeshStandardMaterial({
        map: getWoodPlankTexture('oak', '#c19664', '#8b5e34', maxAniso),
        roughness: 0.48,
        metalness: 0.04,
      });
  }
}

export function createCeilingMaterial(
  matId: CeilingMaterialId,
  opacity = 1,
  maxAniso = 4
): THREE.MeshStandardMaterial {
  const transparent = opacity < 0.99;
  switch (matId) {
    case 'wood_plank':
      return new THREE.MeshStandardMaterial({
        map: getWoodPlankTexture('cedar', '#a67b5b', '#6d4b33', maxAniso),
        roughness: 0.58,
        metalness: 0.03,
        transparent,
        opacity,
      });
    case 'concrete':
      return new THREE.MeshStandardMaterial({
        map: getConcreteTexture('#94a3b8', maxAniso),
        roughness: 0.8,
        metalness: 0.05,
        transparent,
        opacity,
      });
    case 'coffered':
      return new THREE.MeshStandardMaterial({
        map: getTileTexture(maxAniso),
        color: '#eef2f6',
        roughness: 0.72,
        metalness: 0.04,
        transparent,
        opacity,
      });
    case 'plaster_white':
    default:
      return new THREE.MeshStandardMaterial({
        color: '#f4f6f9',
        roughness: 0.85,
        metalness: 0.02,
        transparent,
        opacity,
      });
  }
}
