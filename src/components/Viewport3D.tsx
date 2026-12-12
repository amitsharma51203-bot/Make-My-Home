import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  HomeProject,
  MainCategory,
  SelectedEntity,
  TimeOfDay,
  Wall,
} from '../types/home';
import {
  buildCeilingGroup,
  buildFloorMesh,
  buildFurnitureGroup,
  buildStairGroup,
  buildWallGroup,
  computeWallMetrics,
} from '../engine/archBuilders';
import { getGrassTexture } from '../engine/proceduralTextures';
import { formatLength } from '../utils/units';

export type CameraPreset = 'iso' | 'top' | 'front' | 'stairwell' | 'interior';

interface Viewport3DProps {
  project: HomeProject;
  selected: SelectedEntity;
  activeCategory: MainCategory;
  wallDrawMode: boolean;
  defaultWallHeight: number;
  defaultWallThickness: number;
  onSelect: (entity: SelectedEntity) => void;
  onAddWall: (x1: number, z1: number, x2: number, z2: number) => void;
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
  cameraPreset: CameraPreset;
  cameraPresetTrigger: number;
  onRegisterSnapshot?: (fn: () => string | null) => void;
}

const SKY_PRESETS: Record<
  TimeOfDay,
  {
    bg: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
  }
> = {
  morning: {
    bg: '#dce9f5',
    sunColor: '#fff1d6',
    sunIntensity: 2.1,
    sunPos: [14, 15, 11],
    hemiSky: '#c7e0ff',
    hemiGround: '#6b7280',
    hemiIntensity: 0.75,
  },
  noon: {
    bg: '#d7ecff',
    sunColor: '#ffffff',
    sunIntensity: 2.4,
    sunPos: [6, 24, 9],
    hemiSky: '#dbeafe',
    hemiGround: '#78716c',
    hemiIntensity: 0.85,
  },
  sunset: {
    bg: '#f2d3b3',
    sunColor: '#ff9e5e',
    sunIntensity: 2.0,
    sunPos: [-18, 8, 12],
    hemiSky: '#fed7aa',
    hemiGround: '#475569',
    hemiIntensity: 0.65,
  },
  night: {
    bg: '#0d1526',
    sunColor: '#93c5fd',
    sunIntensity: 0.48,
    sunPos: [-12, 16, -10],
    hemiSky: '#1e293b',
    hemiGround: '#0f172a',
    hemiIntensity: 0.4,
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}

function snapCoord(v: number, step = 0.25): number {
  return Math.round(v / step) * step;
}

function distToWall2D(px: number, pz: number, wall: Wall): { dist: number; offset: number } {
  const dx = wall.x2 - wall.x1;
  const dz = wall.z2 - wall.z1;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return { dist: Infinity, offset: 0 };
  const t = Math.max(0, Math.min(1, ((px - wall.x1) * dx + (pz - wall.z1) * dz) / (len * len)));
  const projX = wall.x1 + t * dx;
  const projZ = wall.z1 + t * dz;
  return { dist: Math.hypot(px - projX, pz - projZ), offset: t * len };
}

function findWallOffsetFromPoint(wall: Wall, pt: THREE.Vector3): number {
  const dx = wall.x2 - wall.x1;
  const dz = wall.z2 - wall.z1;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return 0;
  const t = Math.max(0, Math.min(1, ((pt.x - wall.x1) * dx + (pt.z - wall.z1) * dz) / (len * len)));
  return t * len;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  project,
  selected,
  activeCategory,
  wallDrawMode,
  defaultWallHeight,
  defaultWallThickness,
  onSelect,
  onAddWall,
  onPlaceDoorOnWall,
  onPlaceWindowOnWall,
  onMoveOpeningToWall,
  onPlaceStair,
  onMoveStair,
  onPlaceFurniture,
  onMoveFurniture,
  onMoveCutout,
  onCommitDrag,
  cameraPreset,
  cameraPresetTrigger,
  onRegisterSnapshot,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [drawPreviewInfo, setDrawPreviewInfo] = useState<{
    len: number;
    h: number;
    t: number;
  } | null>(null);
  const [cursorMode, setCursorMode] = useState<'orbit' | 'grab' | 'grabbing' | 'crosshair'>('orbit');

  // Latest props in refs for pointer handlers
  const propsRef = useRef({
    project,
    selected,
    activeCategory,
    wallDrawMode,
    defaultWallHeight,
    defaultWallThickness,
    onSelect,
    onAddWall,
    onPlaceDoorOnWall,
    onPlaceWindowOnWall,
    onMoveOpeningToWall,
    onPlaceStair,
    onMoveStair,
    onPlaceFurniture,
    onMoveFurniture,
    onMoveCutout,
    onCommitDrag,
  });
  propsRef.current = {
    project,
    selected,
    activeCategory,
    wallDrawMode,
    defaultWallHeight,
    defaultWallThickness,
    onSelect,
    onAddWall,
    onPlaceDoorOnWall,
    onPlaceWindowOnWall,
    onMoveOpeningToWall,
    onPlaceStair,
    onMoveStair,
    onPlaceFurniture,
    onMoveFurniture,
    onMoveCutout,
    onCommitDrag,
  };

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    modelRoot: THREE.Group;
    lightsRoot: THREE.Group;
    previewRoot: THREE.Group;
    selectionBox: THREE.BoxHelper | null;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.DirectionalLight;
    isSoftwareGl: boolean;
    maxAniso: number;
    requestRender: () => void;
    transitionTarget: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
  } | null>(null);

  const wallStartRef = useRef<{ x: number; z: number } | null>(null);

  // Clear pending wall start if wallDrawMode turns off
  useEffect(() => {
    if (!wallDrawMode) {
      wallStartRef.current = null;
      setDrawPreviewInfo(null);
      const refs = sceneRefs.current;
      if (refs) {
        while (refs.previewRoot.children.length > 0) {
          const ch = refs.previewRoot.children[0];
          refs.previewRoot.remove(ch);
          disposeObject3D(ch);
        }
        refs.requestRender();
      }
    }
  }, [wallDrawMode]);

  // Initialize Three.js renderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dce9f5');
    scene.fog = new THREE.Fog('#dce9f5', 32, 85);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 800) / (container.clientHeight || 600),
      0.1,
      200
    );
    camera.position.set(12.5, 10.5, 13.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 2.2;
    controls.maxDistance = 42;
    controls.target.set(0, 1.3, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const groundGeom = new THREE.PlaneGeometry(140, 140);
    const groundMat = new THREE.MeshStandardMaterial({
      map: getGrassTexture(maxAniso),
      roughness: 0.94,
      metalness: 0.0,
    });
    const groundMesh = new THREE.Mesh(groundGeom, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.09;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const gridHelper = new THREE.GridHelper(36, 36, 0x64748b, 0x94a3b8);
    gridHelper.position.y = -0.082;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.22;
    scene.add(gridHelper);

    const hemiLight = new THREE.HemisphereLight('#c7e0ff', '#6b7280', 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff1d6', 2.1);
    sunLight.position.set(14, 15, 11);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 55;
    const d = 14;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#bfdbfe', 0.45);
    fillLight.position.set(-12, 9, -10);
    scene.add(fillLight);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    const lightsRoot = new THREE.Group();
    scene.add(lightsRoot);
    const previewRoot = new THREE.Group();
    scene.add(previewRoot);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        const refs = sceneRefs.current;
        let keepGoing = false;
        if (refs?.transitionTarget) {
          const { pos, target } = refs.transitionTarget;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, pos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, pos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, pos.z, 7, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, target.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, target.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, target.z, 7, delta);

          if (
            camera.position.distanceTo(pos) < 0.05 &&
            controls.target.distanceTo(target) < 0.05
          ) {
            camera.position.copy(pos);
            controls.target.copy(target);
            refs.transitionTarget = null;
          } else {
            keepGoing = true;
          }
        }

        const dampingChanged = controls.update();
        if (dampingChanged && controls.enableDamping) {
          keepGoing = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepGoing) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      modelRoot,
      lightsRoot,
      previewRoot,
      selectionBox: null,
      sunLight,
      hemiLight,
      fillLight,
      isSoftwareGl,
      maxAniso,
      requestRender,
      transitionTarget: null,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onControlStart = () => {
      if (sceneRefs.current) {
        sceneRefs.current.transitionTarget = null;
      }
    };
    const onControlChange = () => requestRender();
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Raycasting & Direct 3D Drag / Place State
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitVec = new THREE.Vector3();

    const drag3D = {
      active: false,
      moved: false,
      kind: '' as '' | 'door' | 'window' | 'furniture' | 'stair' | 'cutout',
      id: '',
      offsetX: 0,
      offsetZ: 0,
      startX: 0,
      startY: 0,
    };

    const getEntityFromHit = (
      obj: THREE.Object3D | null
    ): { kind: NonNullable<SelectedEntity>['kind']; id: string } | null => {
      let curr = obj;
      while (curr && curr !== modelRoot) {
        const ud = curr.userData as { kind?: string; id?: string };
        if (ud?.kind && ud?.id && ud.kind !== 'ceiling') {
          return {
            kind: ud.kind as NonNullable<SelectedEntity>['kind'],
            id: ud.id,
          };
        }
        curr = curr.parent;
      }
      return null;
    };

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const update3DWallPreview = (pt: THREE.Vector3) => {
      while (previewRoot.children.length > 0) {
        const ch = previewRoot.children[0];
        previewRoot.remove(ch);
        disposeObject3D(ch);
      }
      const sx = snapCoord(pt.x);
      const sz = snapCoord(pt.z);
      const { defaultWallHeight: h, defaultWallThickness: t } = propsRef.current;

      // Ground cursor pin
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      pin.position.set(sx, 0.04, sz);
      previewRoot.add(pin);

      if (wallStartRef.current) {
        const start = wallStartRef.current;
        const dx = sx - start.x;
        const dz = sz - start.z;
        const len = Math.hypot(dx, dz);
        setDrawPreviewInfo({ len, h, t });

        if (len > 0.2) {
          const angle = Math.atan2(dz, dx);
          const ghost = new THREE.Mesh(
            new THREE.BoxGeometry(len, h, t),
            new THREE.MeshBasicMaterial({
              color: '#38bdf8',
              transparent: true,
              opacity: 0.42,
              wireframe: false,
            })
          );
          ghost.position.set((start.x + sx) / 2, h / 2, (start.z + sz) / 2);
          ghost.rotation.y = -angle;
          previewRoot.add(ghost);
        }
      } else {
        setDrawPreviewInfo(null);
      }
      requestRender();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);

      const p = propsRef.current;
      drag3D.startX = e.clientX;
      drag3D.startY = e.clientY;
      drag3D.moved = false;
      drag3D.active = false;

      // 1. Mark & Draw Wall directly in 3D
      if (p.activeCategory === 'walls' && p.wallDrawMode) {
        if (raycaster.ray.intersectPlane(floorPlane, hitVec)) {
          const sx = snapCoord(hitVec.x);
          const sz = snapCoord(hitVec.z);
          if (!wallStartRef.current) {
            wallStartRef.current = { x: sx, z: sz };
            update3DWallPreview(hitVec);
          } else {
            if (Math.hypot(sx - wallStartRef.current.x, sz - wallStartRef.current.z) >= 0.35) {
              p.onAddWall(wallStartRef.current.x, wallStartRef.current.z, sx, sz);
            }
            wallStartRef.current = null;
            update3DWallPreview(hitVec);
          }
        }
        return;
      }

      const hits = raycaster.intersectObjects(modelRoot.children, true);
      const hitEntity = hits.length > 0 ? getEntityFromHit(hits[0].object) : null;

      // 2. Direct Dragging for Doors, Windows, Furniture, Stairs, Cutouts
      // Start drag if user clicks directly on a draggable item (unless placing a new item on a wall/empty space)
      const isDraggableKind =
        hitEntity &&
        (hitEntity.kind === 'door' ||
          hitEntity.kind === 'window' ||
          hitEntity.kind === 'furniture' ||
          hitEntity.kind === 'stair' ||
          hitEntity.kind === 'cutout');

      if (isDraggableKind && hitEntity) {
        // Select immediately so right inspector displays all sizes
        p.onSelect(hitEntity);
        controls.enabled = false;
        drag3D.active = true;
        drag3D.kind = hitEntity.kind as typeof drag3D.kind;
        drag3D.id = hitEntity.id;
        setCursorMode('grabbing');

        if (raycaster.ray.intersectPlane(floorPlane, hitVec)) {
          if (hitEntity.kind === 'furniture') {
            const fur = p.project.furniture.find((f) => f.id === hitEntity.id);
            drag3D.offsetX = fur ? fur.x - hitVec.x : 0;
            drag3D.offsetZ = fur ? fur.z - hitVec.z : 0;
          } else if (hitEntity.kind === 'stair') {
            const st = p.project.stairs.find((s) => s.id === hitEntity.id);
            drag3D.offsetX = st ? st.x - hitVec.x : 0;
            drag3D.offsetZ = st ? st.z - hitVec.z : 0;
          } else if (hitEntity.kind === 'cutout') {
            const mc = p.project.manualCutouts.find((c) => c.id === hitEntity.id);
            drag3D.offsetX = mc ? mc.x - hitVec.x : 0;
            drag3D.offsetZ = mc ? mc.z - hitVec.z : 0;
          }
        }
        return;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const p = propsRef.current;

      if (p.activeCategory === 'walls' && p.wallDrawMode) {
        setCursorMode('crosshair');
        if (raycaster.ray.intersectPlane(floorPlane, hitVec)) {
          update3DWallPreview(hitVec);
        }
        return;
      }

      if (drag3D.active) {
        const movedPx = Math.hypot(e.clientX - drag3D.startX, e.clientY - drag3D.startY);
        if (movedPx > 3) drag3D.moved = true;

        if (drag3D.kind === 'door' || drag3D.kind === 'window') {
          // Raycast against wall meshes OR project onto floor and snap to nearest wall
          const wallMeshes: THREE.Object3D[] = [];
          modelRoot.traverse((obj) => {
            if (obj.userData?.kind === 'wall' && (obj as THREE.Mesh).isMesh) {
              wallMeshes.push(obj);
            }
          });
          const wallHits = raycaster.intersectObjects(wallMeshes, false);
          if (wallHits.length > 0) {
            const wallId = wallHits[0].object.userData.id as string;
            const wall = p.project.walls.find((w) => w.id === wallId);
            if (wall) {
              const offset = findWallOffsetFromPoint(wall, wallHits[0].point);
              const openingW =
                drag3D.kind === 'door'
                  ? p.project.doors.find((d) => d.id === drag3D.id)?.width || 0.95
                  : p.project.windows.find((w) => w.id === drag3D.id)?.width || 1.2;
              const { length } = computeWallMetrics(wall);
              const clampedOffset = Math.max(
                0.08,
                Math.min(length - openingW - 0.08, offset - openingW / 2)
              );
              p.onMoveOpeningToWall(drag3D.kind, drag3D.id, wall.id, clampedOffset);
              return;
            }
          }
          // Fallback: project ray onto ground plane and find nearest wall within 1.2m
          if (raycaster.ray.intersectPlane(floorPlane, hitVec)) {
            let best: { wall: Wall; dist: number; offset: number } | null = null;
            for (const w of p.project.walls) {
              if (!p.project.smartHome.upperWallsVisible && w.baseY >= 2.5) continue;
              const res = distToWall2D(hitVec.x, hitVec.z, w);
              if (!best || res.dist < best.dist) {
                best = { wall: w, dist: res.dist, offset: res.offset };
              }
            }
            if (best && best.dist < 1.2) {
              const openingW =
                drag3D.kind === 'door'
                  ? p.project.doors.find((d) => d.id === drag3D.id)?.width || 0.95
                  : p.project.windows.find((w) => w.id === drag3D.id)?.width || 1.2;
              const { length } = computeWallMetrics(best.wall);
              const clampedOffset = Math.max(
                0.08,
                Math.min(length - openingW - 0.08, best.offset - openingW / 2)
              );
              p.onMoveOpeningToWall(drag3D.kind, drag3D.id, best.wall.id, clampedOffset);
            }
          }
          return;
        }

        // Dragging furniture, stair, or cutout across 3D floor
        if (raycaster.ray.intersectPlane(floorPlane, hitVec)) {
          const nx = snapCoord(hitVec.x + drag3D.offsetX, 0.1);
          const nz = snapCoord(hitVec.z + drag3D.offsetZ, 0.1);
          if (drag3D.kind === 'furniture') {
            p.onMoveFurniture(drag3D.id, nx, nz);
          } else if (drag3D.kind === 'stair') {
            p.onMoveStair(drag3D.id, nx, nz);
          } else if (drag3D.kind === 'cutout') {
            p.onMoveCutout(drag3D.id, nx, nz);
          }
        }
        return;
      }

      // Hover cursor hint
      const hits = raycaster.intersectObjects(modelRoot.children, true);
      const ent = hits.length > 0 ? getEntityFromHit(hits[0].object) : null;
      if (
        ent &&
        (ent.kind === 'door' ||
          ent.kind === 'window' ||
          ent.kind === 'furniture' ||
          ent.kind === 'stair' ||
          ent.kind === 'cutout')
      ) {
        setCursorMode('grab');
      } else if (
        p.activeCategory === 'doors' ||
        p.activeCategory === 'windows' ||
        p.activeCategory === 'stairs' ||
        p.activeCategory === 'furniture'
      ) {
        setCursorMode('crosshair');
      } else {
        setCursorMode('orbit');
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (drag3D.active) {
        drag3D.active = false;
        controls.enabled = true;
        setCursorMode('grab');
        if (drag3D.moved) {
          propsRef.current.onCommitDrag();
        }
        return;
      }

      if (e.button !== 0) return;
      const moved = Math.hypot(e.clientX - drag3D.startX, e.clientY - drag3D.startY);
      if (moved > 5) return;

      const p = propsRef.current;
      if (p.activeCategory === 'walls' && p.wallDrawMode) return;

      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(modelRoot.children, true);

      // 3. Mark on 3D Wall to Place Door / Window directly
      if (p.activeCategory === 'doors' || p.activeCategory === 'windows') {
        const wallHit = hits.find((h) => getEntityFromHit(h.object)?.kind === 'wall');
        if (wallHit) {
          const wallId = getEntityFromHit(wallHit.object)!.id;
          const wall = p.project.walls.find((w) => w.id === wallId);
          if (wall) {
            const offset = findWallOffsetFromPoint(wall, wallHit.point);
            if (p.activeCategory === 'doors') {
              p.onPlaceDoorOnWall(wall.id, Math.max(0.08, offset - 0.5));
            } else {
              p.onPlaceWindowOnWall(wall.id, Math.max(0.08, offset - 0.65));
            }
            return;
          }
        }
      }

      // 4. Mark on 3D Floor to Place Stairs / Furniture directly
      if (
        (p.activeCategory === 'stairs' || p.activeCategory === 'furniture') &&
        (!hits.length || getEntityFromHit(hits[0].object)?.kind === 'floor')
      ) {
        if (raycaster.ray.intersectPlane(floorPlane, hitVec)) {
          const sx = snapCoord(hitVec.x);
          const sz = snapCoord(hitVec.z);
          if (p.activeCategory === 'stairs') {
            p.onPlaceStair(sx, sz);
          } else {
            p.onPlaceFurniture(sx, sz);
          }
          return;
        }
      }

      // 5. Click to Select any 3D part (shows all sizes in Right Panel!)
      if (hits.length > 0) {
        const ent = getEntityFromHit(hits[0].object);
        if (ent) {
          p.onSelect(ent);
          return;
        }
      }
      p.onSelect(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    if (onRegisterSnapshot) {
      onRegisterSnapshot(() => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      });
    }

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild 3D architectural geometry, selection highlight box, & smart lighting
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const {
      modelRoot,
      lightsRoot,
      scene,
      sunLight,
      hemiLight,
      fillLight,
      isSoftwareGl,
      maxAniso,
      requestRender,
    } = refs;

    if (refs.selectionBox) {
      scene.remove(refs.selectionBox);
      refs.selectionBox.dispose();
      refs.selectionBox = null;
    }

    while (modelRoot.children.length > 0) {
      const child = modelRoot.children[0];
      modelRoot.remove(child);
      disposeObject3D(child);
    }
    while (lightsRoot.children.length > 0) {
      lightsRoot.remove(lightsRoot.children[0]);
    }

    const sky = SKY_PRESETS[project.smartHome.timeOfDay];
    scene.background = new THREE.Color(sky.bg);
    scene.fog = new THREE.Fog(sky.bg, 32, 85);
    sunLight.color.set(sky.sunColor);
    sunLight.intensity = sky.sunIntensity;
    sunLight.position.set(...sky.sunPos);
    hemiLight.color.set(sky.hemiSky);
    hemiLight.groundColor.set(sky.hemiGround);
    hemiLight.intensity = sky.hemiIntensity;
    fillLight.intensity = project.smartHome.timeOfDay === 'night' ? 0.25 : 0.45;

    for (const floor of project.floors) {
      const isSel = selected?.kind === 'floor' && selected.id === floor.id;
      modelRoot.add(buildFloorMesh(floor, isSel, maxAniso));
    }

    const openMult = project.smartHome.doorsOpen ? 1 : 0;
    const effectiveDoors = project.doors.map((d) => ({
      ...d,
      openAmount: openMult === 1 ? Math.max(0.28, d.openAmount) : 0,
    }));

    for (const wall of project.walls) {
      if (!project.smartHome.upperWallsVisible && wall.baseY >= 2.5) continue;
      modelRoot.add(
        buildWallGroup(wall, effectiveDoors, project.windows, selected, isSoftwareGl, maxAniso)
      );
    }

    for (const stair of project.stairs) {
      const isSel = selected?.kind === 'stair' && selected.id === stair.id;
      modelRoot.add(buildStairGroup(stair, isSel, isSoftwareGl, maxAniso));
    }

    modelRoot.add(buildCeilingGroup(project, isSoftwareGl, maxAniso));

    for (const item of project.furniture) {
      const isSel = selected?.kind === 'furniture' && selected.id === item.id;
      modelRoot.add(buildFurnitureGroup(item, isSel, project.smartHome.interiorLightsOn));

      if (item.type === 'smart_light' && project.smartHome.interiorLightsOn) {
        const pl = new THREE.PointLight('#ffedd5', 6.5, 11, 1.6);
        pl.position.set(item.x, Math.max(2.0, item.y - 0.15), item.z);
        lightsRoot.add(pl);
      }
    }

    if (project.smartHome.interiorLightsOn) {
      const roomLight1 = new THREE.PointLight('#fde68a', 4.5, 16, 1.5);
      roomLight1.position.set(-2.5, Math.min(2.8, project.ceiling.height - 0.3), 1.0);
      const roomLight2 = new THREE.PointLight('#fde68a', 4.0, 16, 1.5);
      roomLight2.position.set(2.5, Math.min(2.8, project.ceiling.height - 0.3), -1.0);
      lightsRoot.add(roomLight1, roomLight2);
    }

    // Add crisp 3D selection bounding box around the selected object
    if (selected) {
      let targetObj: THREE.Object3D | null = null;
      modelRoot.traverse((obj) => {
        if (!targetObj && obj.userData?.kind === selected.kind && obj.userData?.id === selected.id) {
          targetObj = obj;
        }
      });
      if (targetObj) {
        const box = new THREE.BoxHelper(targetObj, 0x38bdf8);
        scene.add(box);
        refs.selectionBox = box;
      }
    }

    requestRender();
  }, [project, selected]);

  // Smooth camera preset transitions
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || cameraPresetTrigger === 0) return;

    const firstStair = project.stairs[0];
    const ceilH = project.ceiling.height;

    let pos = new THREE.Vector3(12.5, 10.5, 13.5);
    let target = new THREE.Vector3(0, 1.3, 0);

    switch (cameraPreset) {
      case 'top':
        pos = new THREE.Vector3(0.01, 18.5, 0.01);
        target = new THREE.Vector3(0, 0, 0);
        break;
      case 'front':
        pos = new THREE.Vector3(0, 3.6, 14.5);
        target = new THREE.Vector3(0, 1.6, 0);
        break;
      case 'stairwell':
        if (firstStair) {
          pos = new THREE.Vector3(firstStair.x + 3.2, ceilH + 3.4, firstStair.z + 3.6);
          target = new THREE.Vector3(firstStair.x, ceilH * 0.65, firstStair.z);
        } else {
          pos = new THREE.Vector3(4.5, 7.2, 4.5);
          target = new THREE.Vector3(0, 1.8, 0);
        }
        break;
      case 'interior':
        pos = new THREE.Vector3(-4.2, 1.75, 3.4);
        target = new THREE.Vector3(1.5, 1.5, -1.2);
        break;
      case 'iso':
      default:
        pos = new THREE.Vector3(12.5, 10.5, 13.5);
        target = new THREE.Vector3(0, 1.3, 0);
        break;
    }

    refs.transitionTarget = { pos, target };
    refs.requestRender();
  }, [cameraPreset, cameraPresetTrigger]);

  const cursorClass =
    cursorMode === 'crosshair'
      ? 'cursor-crosshair'
      : cursorMode === 'grabbing'
      ? 'cursor-grabbing'
      : cursorMode === 'grab'
      ? 'cursor-pointer'
      : 'cursor-grab';

  return (
    <div className="relative w-full h-full bg-[#0e1117] overflow-hidden">
      <div ref={mountRef} className={`w-full h-full ${cursorClass}`} />
      {drawPreviewInfo && (
        <div className="pointer-events-none absolute bottom-3 right-3 bg-[#111827]/95 border border-sky-500/50 px-3 py-1.5 rounded text-xs text-sky-200 font-mono-tabular">
          Length {formatLength(drawPreviewInfo.len, project.unit)} · Height{' '}
          {formatLength(drawPreviewInfo.h, project.unit)} · Thickness{' '}
          {formatLength(drawPreviewInfo.t, project.unit)}
        </div>
      )}
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-slate-200 text-sm">
          Restoring 3D graphics context...
        </div>
      )}
    </div>
  );
};
