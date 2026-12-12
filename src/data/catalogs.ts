import {
  CeilingMaterialId,
  DoorType,
  FloorMaterialId,
  FurnitureType,
  HomeProject,
  StairType,
  WallMaterialId,
  WindowType,
} from '../types/home';

export interface DoorCatalogItem {
  type: DoorType;
  name: string;
  subtitle: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultFrameColor: string;
  defaultLeafColor: string;
}

export const DOOR_CATALOG: DoorCatalogItem[] = [
  {
    type: 'single_panel',
    name: 'Single Panel Oak',
    subtitle: 'Standard interior swing door',
    defaultWidth: 0.95,
    defaultHeight: 2.15,
    defaultFrameColor: '#3f2e21',
    defaultLeafColor: '#8c5e3c',
  },
  {
    type: 'double_french',
    name: 'Double French Glass',
    subtitle: 'Symmetrical glazed double doors',
    defaultWidth: 1.8,
    defaultHeight: 2.25,
    defaultFrameColor: '#1e293b',
    defaultLeafColor: '#334155',
  },
  {
    type: 'sliding_glass',
    name: 'Sliding Patio Glass',
    subtitle: 'Wide aluminum track glass slider',
    defaultWidth: 2.6,
    defaultHeight: 2.35,
    defaultFrameColor: '#18181b',
    defaultLeafColor: '#27272a',
  },
  {
    type: 'pivot_luxury',
    name: 'Pivot Entry Door',
    subtitle: 'Architectural wide walnut pivot',
    defaultWidth: 1.45,
    defaultHeight: 2.5,
    defaultFrameColor: '#1c1917',
    defaultLeafColor: '#5c3a21',
  },
  {
    type: 'barn_pocket',
    name: 'Barn Sliding Track',
    subtitle: 'Exposed matte-black rail slider',
    defaultWidth: 1.15,
    defaultHeight: 2.2,
    defaultFrameColor: '#18181b',
    defaultLeafColor: '#9a714d',
  },
  {
    type: 'arched_entry',
    name: 'Arched Classic Door',
    subtitle: 'Curved transom grand doorway',
    defaultWidth: 1.25,
    defaultHeight: 2.45,
    defaultFrameColor: '#292524',
    defaultLeafColor: '#6b4423',
  },
];

export interface WindowCatalogItem {
  type: WindowType;
  name: string;
  subtitle: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultSillHeight: number;
  defaultFrameColor: string;
}

export const WINDOW_CATALOG: WindowCatalogItem[] = [
  {
    type: 'casement',
    name: 'Casement Twin',
    subtitle: 'Divided hinged glass window',
    defaultWidth: 1.4,
    defaultHeight: 1.35,
    defaultSillHeight: 0.9,
    defaultFrameColor: '#1e293b',
  },
  {
    type: 'sliding',
    name: 'Aluminum Slider',
    subtitle: 'Dual-track horizontal sash',
    defaultWidth: 1.8,
    defaultHeight: 1.25,
    defaultSillHeight: 0.95,
    defaultFrameColor: '#334155',
  },
  {
    type: 'picture_floor',
    name: 'Floor-to-Ceiling',
    subtitle: 'Full height panoramic glazing',
    defaultWidth: 2.4,
    defaultHeight: 2.55,
    defaultSillHeight: 0.12,
    defaultFrameColor: '#0f172a',
  },
  {
    type: 'bay',
    name: 'Bay Projection',
    subtitle: '3-facet projecting window seat',
    defaultWidth: 2.1,
    defaultHeight: 1.5,
    defaultSillHeight: 0.65,
    defaultFrameColor: '#f8fafc',
  },
  {
    type: 'clerestory',
    name: 'Clerestory Strip',
    subtitle: 'High daylight ribbon window',
    defaultWidth: 2.2,
    defaultHeight: 0.6,
    defaultSillHeight: 2.1,
    defaultFrameColor: '#1e293b',
  },
  {
    type: 'arched_window',
    name: 'Arched Mullion',
    subtitle: 'Curved top architectural grid',
    defaultWidth: 1.3,
    defaultHeight: 1.85,
    defaultSillHeight: 0.75,
    defaultFrameColor: '#1c1917',
  },
];

export interface StairCatalogItem {
  type: StairType;
  name: string;
  subtitle: string;
  defaultWidth: number;
  defaultLength: number;
  defaultHeight: number;
  defaultSteps: number;
}

export const STAIR_CATALOG: StairCatalogItem[] = [
  {
    type: 'straight',
    name: 'Straight Flight',
    subtitle: 'Clean linear run with stringers',
    defaultWidth: 1.15,
    defaultLength: 3.6,
    defaultHeight: 3.2,
    defaultSteps: 16,
  },
  {
    type: 'l_shape',
    name: 'L-Shape Quarter Turn',
    subtitle: '90-degree mid-landing staircase',
    defaultWidth: 1.1,
    defaultLength: 2.8,
    defaultHeight: 3.2,
    defaultSteps: 16,
  },
  {
    type: 'u_shape',
    name: 'U-Shape Half Turn',
    subtitle: 'Compact 180-degree return stairs',
    defaultWidth: 1.05,
    defaultLength: 2.6,
    defaultHeight: 3.2,
    defaultSteps: 16,
  },
  {
    type: 'floating',
    name: 'Floating Cantilever',
    subtitle: 'Open-riser architectural treads',
    defaultWidth: 1.2,
    defaultLength: 3.8,
    defaultHeight: 3.2,
    defaultSteps: 15,
  },
  {
    type: 'spiral',
    name: 'Spiral Helical',
    subtitle: 'Space-saving central column spiral',
    defaultWidth: 1.8,
    defaultLength: 1.8,
    defaultHeight: 3.2,
    defaultSteps: 16,
  },
];

export const WALL_MATERIALS: { id: WallMaterialId; name: string; swatch: string }[] = [
  { id: 'plaster_white', name: 'Gallery White', swatch: '#f3f2ee' },
  { id: 'plaster_warm', name: 'Warm Limestone', swatch: '#e5ddd0' },
  { id: 'concrete', name: 'Board Concrete', swatch: '#94a3b8' },
  { id: 'brick_red', name: 'Kiln Brick', swatch: '#9a4a3a' },
  { id: 'wood_slat', name: 'Teak Wood Slat', swatch: '#8b5e3c' },
  { id: 'marble', name: 'Veined Marble', swatch: '#e2e8f0' },
  { id: 'slate_dark', name: 'Charcoal Slate', swatch: '#2b313c' },
];

export const FLOOR_MATERIALS: { id: FloorMaterialId; name: string; swatch: string }[] = [
  { id: 'oak_wood', name: 'Natural Oak Plank', swatch: '#c19a6b' },
  { id: 'walnut_wood', name: 'Smoked Walnut', swatch: '#5c3c24' },
  { id: 'marble_white', name: 'Carrara Marble', swatch: '#e9ecef' },
  { id: 'ceramic_tile', name: 'Porcelain Tile', swatch: '#cbd5e1' },
  { id: 'concrete', name: 'Polished Concrete', swatch: '#7c8591' },
  { id: 'carpet_warm', name: 'Bouclé Carpet', swatch: '#b8afa4' },
  { id: 'grass', name: 'Garden Turf', swatch: '#4a7c44' },
];

export const CEILING_MATERIALS: { id: CeilingMaterialId; name: string; swatch: string }[] = [
  { id: 'plaster_white', name: 'Matte Gypsum', swatch: '#f8fafc' },
  { id: 'wood_plank', name: 'Cedar Soffit', swatch: '#a67b5b' },
  { id: 'concrete', name: 'Raw Concrete Slab', swatch: '#94a3b8' },
  { id: 'coffered', name: 'Coffered Acoustic', swatch: '#e2e8f0' },
];

export interface FurnitureCatalogItem {
  type: FurnitureType;
  name: string;
  category: string;
  width: number;
  depth: number;
  height: number;
  color: string;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  { type: 'sofa', name: 'Modern Sectional Sofa', category: 'Living', width: 2.4, depth: 1.05, height: 0.78, color: '#64748b' },
  { type: 'tv_console', name: 'Media Console + 65" TV', category: 'Living', width: 2.0, depth: 0.45, height: 1.35, color: '#27272a' },
  { type: 'dining_table', name: 'Oak Dining Set (6P)', category: 'Dining', width: 2.0, depth: 1.1, height: 0.76, color: '#8c5e3c' },
  { type: 'kitchen_island', name: 'Marble Kitchen Island', category: 'Kitchen', width: 2.4, depth: 1.0, height: 0.92, color: '#e2e8f0' },
  { type: 'bed', name: 'King Platform Bed', category: 'Bedroom', width: 2.0, depth: 2.15, height: 0.95, color: '#cbd5e1' },
  { type: 'wardrobe', name: 'Floor-to-Ceiling Wardrobe', category: 'Bedroom', width: 1.8, depth: 0.62, height: 2.35, color: '#9a7b5c' },
  { type: 'desk', name: 'Architect Studio Desk', category: 'Study', width: 1.5, depth: 0.75, height: 0.75, color: '#78563a' },
  { type: 'bathtub', name: 'Freestanding Soaking Tub', category: 'Bath', width: 1.7, depth: 0.82, height: 0.58, color: '#f8fafc' },
  { type: 'plant', name: 'Indoor Olive Tree', category: 'Decor', width: 0.65, depth: 0.65, height: 1.65, color: '#3f6e44' },
  { type: 'smart_light', name: 'Smart Ceiling Pendant', category: 'Smart', width: 0.5, depth: 0.5, height: 0.4, color: '#fbbf24' },
  { type: 'ac_unit', name: 'Smart Split AC Unit', category: 'Smart', width: 1.05, depth: 0.24, height: 0.32, color: '#f1f5f9' },
];

export const createDuplexVillaTemplate = (): HomeProject => ({
  name: 'Modern Duplex Villa',
  unit: 'm',
  walls: [
    // Outer Perimeter (12m x 9m)
    { id: 'w1', x1: -6, z1: -4.5, x2: 6, z2: -4.5, height: 3.3, thickness: 0.25, baseY: 0, material: 'plaster_white', label: 'North Exterior' },
    { id: 'w2', x1: 6, z1: -4.5, x2: 6, z2: 4.5, height: 3.3, thickness: 0.25, baseY: 0, material: 'plaster_warm', label: 'East Exterior' },
    { id: 'w3', x1: 6, z1: 4.5, x2: -6, z2: 4.5, height: 3.3, thickness: 0.25, baseY: 0, material: 'plaster_white', label: 'South Front Facade' },
    { id: 'w4', x1: -6, z1: 4.5, x2: -6, z2: -4.5, height: 3.3, thickness: 0.25, baseY: 0, material: 'concrete', label: 'West Feature Wall' },
    // Interior Partitions with custom heights
    { id: 'w5', x1: -0.5, z1: -4.5, x2: -0.5, z2: 0.4, height: 3.3, thickness: 0.16, baseY: 0, material: 'wood_slat', label: 'Living Divider' },
    { id: 'w6', x1: -0.5, z1: 0.4, x2: -3.2, z2: 0.4, height: 1.2, thickness: 0.16, baseY: 0, material: 'marble', label: 'Kitchen Half-Wall' },
    { id: 'w7', x1: 2.2, z1: -4.5, x2: 2.2, z2: -0.5, height: 3.3, thickness: 0.16, baseY: 0, material: 'plaster_warm', label: 'Bedroom Partition' },
    { id: 'w8', x1: 2.2, z1: -0.5, x2: 6, z2: -0.5, height: 3.3, thickness: 0.16, baseY: 0, material: 'plaster_white', label: 'Bedroom South Wall' },
    // Upper Floor Terrace Parapet Walls (demonstrating custom baseY & height)
    { id: 'w9', x1: -6, z1: -4.5, x2: 6, z2: -4.5, height: 1.05, thickness: 0.18, baseY: 3.54, material: 'concrete', label: 'Upper North Parapet' },
    { id: 'w10', x1: -6, z1: -4.5, x2: -6, z2: 4.5, height: 1.05, thickness: 0.18, baseY: 3.54, material: 'concrete', label: 'Upper West Parapet' },
  ],
  doors: [
    {
      id: 'd1',
      wallId: 'w3',
      offset: 7.5,
      type: 'pivot_luxury',
      width: 1.45,
      height: 2.5,
      frameColor: '#1c1917',
      leafColor: '#5c3a21',
      openAmount: 0.25,
      flipSwing: false,
    },
    {
      id: 'd2',
      wallId: 'w1',
      offset: 2.2,
      type: 'sliding_glass',
      width: 2.6,
      height: 2.4,
      frameColor: '#18181b',
      leafColor: '#27272a',
      openAmount: 0.4,
      flipSwing: false,
    },
    {
      id: 'd3',
      wallId: 'w8',
      offset: 1.2,
      type: 'single_panel',
      width: 0.95,
      height: 2.15,
      frameColor: '#3f2e21',
      leafColor: '#8c5e3c',
      openAmount: 0.3,
      flipSwing: false,
    },
  ],
  windows: [
    {
      id: 'win1',
      wallId: 'w3',
      offset: 2.0,
      type: 'picture_floor',
      width: 2.6,
      height: 2.55,
      sillHeight: 0.15,
      frameColor: '#0f172a',
      glassTint: '#93c5fd',
    },
    {
      id: 'win2',
      wallId: 'w2',
      offset: 1.5,
      type: 'casement',
      width: 1.6,
      height: 1.4,
      sillHeight: 0.9,
      frameColor: '#1e293b',
      glassTint: '#bae6fd',
    },
    {
      id: 'win3',
      wallId: 'w2',
      offset: 5.8,
      type: 'bay',
      width: 2.0,
      height: 1.45,
      sillHeight: 0.7,
      frameColor: '#1e293b',
      glassTint: '#bae6fd',
    },
    {
      id: 'win4',
      wallId: 'w4',
      offset: 3.6,
      type: 'clerestory',
      width: 2.8,
      height: 0.65,
      sillHeight: 2.2,
      frameColor: '#1e293b',
      glassTint: '#bae6fd',
    },
  ],
  stairs: [
    {
      id: 'st1',
      x: 0.85,
      z: 1.85,
      rotation: 0,
      type: 'floating',
      width: 1.2,
      height: 3.3,
      length: 3.6,
      steps: 15,
      railing: 'glass',
      treadMaterial: 'oak',
      cutCeiling: true,
      cutoutMargin: 0.16,
      showGuardrail: true,
    },
  ],
  ceiling: {
    visible: true,
    height: 3.3,
    thickness: 0.24,
    material: 'plaster_white',
    autoCutStairs: true,
    roofStyle: 'none',
    opacity: 1,
  },
  manualCutouts: [],
  floors: [
    { id: 'f1', x: -3.25, z: 0, width: 5.5, depth: 9.0, material: 'oak_wood', label: 'Living & Kitchen' },
    { id: 'f2', x: 2.75, z: 2.0, width: 6.5, depth: 5.0, material: 'marble_white', label: 'Foyer & Stair Hall' },
    { id: 'f3', x: 4.1, z: -2.5, width: 3.8, depth: 4.0, material: 'walnut_wood', label: 'Master Suite' },
    { id: 'f4', x: 0.85, z: -2.5, width: 2.7, depth: 4.0, material: 'ceramic_tile', label: 'Gallery & Dining' },
  ],
  furniture: [
    { id: 'fur1', type: 'sofa', x: -3.8, z: 2.2, y: 0, rotation: Math.PI / 2, width: 2.4, depth: 1.05, height: 0.78, color: '#475569' },
    { id: 'fur2', type: 'tv_console', x: -1.1, z: 2.2, y: 0, rotation: -Math.PI / 2, width: 2.0, depth: 0.45, height: 1.35, color: '#18181b' },
    { id: 'fur3', type: 'kitchen_island', x: -3.6, z: -1.9, y: 0, rotation: 0, width: 2.4, depth: 1.0, height: 0.92, color: '#e2e8f0' },
    { id: 'fur4', type: 'dining_table', x: 0.85, z: -2.3, y: 0, rotation: 0, width: 1.8, depth: 1.05, height: 0.76, color: '#8c5e3c' },
    { id: 'fur5', type: 'bed', x: 4.4, z: -2.7, y: 0, rotation: -Math.PI / 2, width: 2.0, depth: 2.15, height: 0.95, color: '#e2e8f0' },
    { id: 'fur6', type: 'plant', x: -5.2, z: 3.7, y: 0, rotation: 0, width: 0.65, depth: 0.65, height: 1.65, color: '#3f6e44' },
    { id: 'fur7', type: 'smart_light', x: -3.5, z: 2.2, y: 3.0, rotation: 0, width: 0.5, depth: 0.5, height: 0.4, color: '#fbbf24', smartOn: true },
  ],
  blueprint: {
    imageUrl: null,
    opacity: 0.45,
    scale: 16,
    offsetX: 0,
    offsetZ: 0,
    visible: true,
  },
  smartHome: {
    timeOfDay: 'morning',
    interiorLightsOn: true,
    doorsOpen: true,
    upperWallsVisible: true,
  },
});

export const createLStairCourtyardTemplate = (): HomeProject => ({
  name: 'Courtyard L-Stair Residence',
  unit: 'm',
  walls: [
    { id: 'cw1', x1: -5.5, z1: -4, x2: 5.5, z2: -4, height: 3.4, thickness: 0.24, baseY: 0, material: 'brick_red', label: 'North Brick Wall' },
    { id: 'cw2', x1: 5.5, z1: -4, x2: 5.5, z2: 4, height: 3.4, thickness: 0.24, baseY: 0, material: 'plaster_white', label: 'East Wall' },
    { id: 'cw3', x1: 5.5, z1: 4, x2: -5.5, z2: 4, height: 3.4, thickness: 0.24, baseY: 0, material: 'plaster_white', label: 'South Front' },
    { id: 'cw4', x1: -5.5, z1: 4, x2: -5.5, z2: -4, height: 3.4, thickness: 0.24, baseY: 0, material: 'plaster_warm', label: 'West Wall' },
    { id: 'cw5', x1: 0, z1: -4, x2: 0, z2: -0.2, height: 3.4, thickness: 0.16, baseY: 0, material: 'slate_dark', label: 'Central Spine' },
  ],
  doors: [
    { id: 'cd1', wallId: 'cw3', offset: 4.5, type: 'double_french', width: 1.8, height: 2.3, frameColor: '#1e293b', leafColor: '#334155', openAmount: 0.3, flipSwing: false },
  ],
  windows: [
    { id: 'cwin1', wallId: 'cw3', offset: 1.2, type: 'arched_window', width: 1.4, height: 1.9, sillHeight: 0.65, frameColor: '#1c1917', glassTint: '#93c5fd' },
    { id: 'cwin2', wallId: 'cw2', offset: 2.5, type: 'picture_floor', width: 2.6, height: 2.6, sillHeight: 0.15, frameColor: '#0f172a', glassTint: '#bae6fd' },
  ],
  stairs: [
    {
      id: 'cst1',
      x: 2.9,
      z: -1.4,
      rotation: 0,
      type: 'l_shape',
      width: 1.15,
      height: 3.4,
      length: 3.0,
      steps: 16,
      railing: 'steel',
      treadMaterial: 'walnut',
      cutCeiling: true,
      cutoutMargin: 0.18,
      showGuardrail: true,
    },
  ],
  ceiling: {
    visible: true,
    height: 3.4,
    thickness: 0.24,
    material: 'wood_plank',
    autoCutStairs: true,
    roofStyle: 'flat_terrace',
    opacity: 1,
  },
  manualCutouts: [
    { id: 'cut1', x: -2.8, z: 0.5, width: 2.0, depth: 2.0, rotation: 0, label: 'Atrium Skylight' },
  ],
  floors: [
    { id: 'cf1', x: 0, z: 0, width: 11, depth: 8, material: 'marble_white', label: 'Main Slab' },
  ],
  furniture: [
    { id: 'cfur1', type: 'sofa', x: -3.2, z: 1.5, y: 0, rotation: 0, width: 2.4, depth: 1.05, height: 0.78, color: '#475569' },
    { id: 'cfur2', type: 'dining_table', x: -2.8, z: -2.0, y: 0, rotation: 0, width: 2.0, depth: 1.1, height: 0.76, color: '#8c5e3c' },
    { id: 'cfur3', type: 'bed', x: 3.2, z: 1.8, y: 0, rotation: -Math.PI / 2, width: 2.0, depth: 2.15, height: 0.95, color: '#cbd5e1' },
  ],
  blueprint: { imageUrl: null, opacity: 0.45, scale: 16, offsetX: 0, offsetZ: 0, visible: true },
  smartHome: { timeOfDay: 'sunset', interiorLightsOn: true, doorsOpen: true, upperWallsVisible: true },
});

export const createSpiralLoftTemplate = (): HomeProject => ({
  name: 'Spiral Loft Studio',
  unit: 'm',
  walls: [
    { id: 'sw1', x1: -4, z1: -3.5, x2: 4, z2: -3.5, height: 3.2, thickness: 0.22, baseY: 0, material: 'concrete', label: 'Back Wall' },
    { id: 'sw2', x1: 4, z1: -3.5, x2: 4, z2: 3.5, height: 3.2, thickness: 0.22, baseY: 0, material: 'plaster_white', label: 'Right Wall' },
    { id: 'sw3', x1: 4, z1: 3.5, x2: -4, z2: 3.5, height: 3.2, thickness: 0.22, baseY: 0, material: 'plaster_white', label: 'Front Wall' },
    { id: 'sw4', x1: -4, z1: 3.5, x2: -4, z2: -3.5, height: 3.2, thickness: 0.22, baseY: 0, material: 'wood_slat', label: 'Left Accent' },
  ],
  doors: [
    { id: 'sd1', wallId: 'sw3', offset: 3.2, type: 'barn_pocket', width: 1.2, height: 2.2, frameColor: '#18181b', leafColor: '#9a714d', openAmount: 0.4, flipSwing: false },
  ],
  windows: [
    { id: 'swin1', wallId: 'sw2', offset: 2.0, type: 'picture_floor', width: 2.8, height: 2.5, sillHeight: 0.15, frameColor: '#0f172a', glassTint: '#bae6fd' },
  ],
  stairs: [
    {
      id: 'sst1',
      x: 2.1,
      z: -1.6,
      rotation: 0,
      type: 'spiral',
      width: 1.9,
      height: 3.2,
      length: 1.9,
      steps: 16,
      railing: 'steel',
      treadMaterial: 'oak',
      cutCeiling: true,
      cutoutMargin: 0.18,
      showGuardrail: true,
    },
  ],
  ceiling: {
    visible: true,
    height: 3.2,
    thickness: 0.22,
    material: 'concrete',
    autoCutStairs: true,
    roofStyle: 'none',
    opacity: 1,
  },
  manualCutouts: [],
  floors: [{ id: 'sf1', x: 0, z: 0, width: 8, depth: 7, material: 'concrete', label: 'Loft Floor' }],
  furniture: [
    { id: 'sfur1', type: 'desk', x: -2.3, z: -2.2, y: 0, rotation: 0, width: 1.5, depth: 0.75, height: 0.75, color: '#78563a' },
    { id: 'sfur2', type: 'sofa', x: -2.0, z: 1.5, y: 0, rotation: 0, width: 2.2, depth: 1.0, height: 0.78, color: '#64748b' },
  ],
  blueprint: { imageUrl: null, opacity: 0.45, scale: 14, offsetX: 0, offsetZ: 0, visible: true },
  smartHome: { timeOfDay: 'noon', interiorLightsOn: true, doorsOpen: false, upperWallsVisible: true },
});

export const createBlankLotTemplate = (): HomeProject => ({
  name: 'Custom Home Project',
  unit: 'm',
  walls: [
    { id: 'bw1', x1: -4, z1: -3, x2: 4, z2: -3, height: 3.2, thickness: 0.22, baseY: 0, material: 'plaster_white', label: 'North Wall' },
    { id: 'bw2', x1: 4, z1: -3, x2: 4, z2: 3, height: 3.2, thickness: 0.22, baseY: 0, material: 'plaster_white', label: 'East Wall' },
    { id: 'bw3', x1: 4, z1: 3, x2: -4, z2: 3, height: 3.2, thickness: 0.22, baseY: 0, material: 'plaster_white', label: 'South Wall' },
    { id: 'bw4', x1: -4, z1: 3, x2: -4, z2: -3, height: 3.2, thickness: 0.22, baseY: 0, material: 'plaster_white', label: 'West Wall' },
  ],
  doors: [],
  windows: [],
  stairs: [],
  ceiling: {
    visible: true,
    height: 3.2,
    thickness: 0.22,
    material: 'plaster_white',
    autoCutStairs: true,
    roofStyle: 'none',
    opacity: 1,
  },
  manualCutouts: [],
  floors: [{ id: 'bf1', x: 0, z: 0, width: 8, depth: 6, material: 'oak_wood', label: 'Main Floor' }],
  furniture: [],
  blueprint: { imageUrl: null, opacity: 0.45, scale: 14, offsetX: 0, offsetZ: 0, visible: true },
  smartHome: { timeOfDay: 'morning', interiorLightsOn: true, doorsOpen: false, upperWallsVisible: true },
});
