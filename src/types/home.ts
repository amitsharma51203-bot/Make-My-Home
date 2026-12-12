export type MainCategory =
  | 'select'
  | 'walls'
  | 'doors'
  | 'windows'
  | 'stairs'
  | 'ceiling'
  | 'floors'
  | 'furniture'
  | 'upload';

export type ViewMode = 'split' | '3d' | '2d';

export type WallMaterialId =
  | 'plaster_white'
  | 'plaster_warm'
  | 'brick_red'
  | 'concrete'
  | 'wood_slat'
  | 'marble'
  | 'slate_dark'
  | 'custom';

export interface Wall {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  height: number;
  thickness: number;
  baseY: number;
  material: WallMaterialId;
  customColor?: string;
  customTextureUrl?: string;
  label?: string;
}

export type DoorType =
  | 'single_panel'
  | 'double_french'
  | 'sliding_glass'
  | 'pivot_luxury'
  | 'barn_pocket'
  | 'arched_entry';

export interface Door {
  id: string;
  wallId: string;
  offset: number;
  type: DoorType;
  width: number;
  height: number;
  frameColor: string;
  leafColor: string;
  openAmount: number;
  flipSwing: boolean;
  customTextureUrl?: string;
}

export type WindowType =
  | 'casement'
  | 'sliding'
  | 'picture_floor'
  | 'bay'
  | 'clerestory'
  | 'arched_window';

export interface WindowItem {
  id: string;
  wallId: string;
  offset: number;
  type: WindowType;
  width: number;
  height: number;
  sillHeight: number;
  frameColor: string;
  glassTint: string;
}

export type StairType =
  | 'straight'
  | 'l_shape'
  | 'u_shape'
  | 'floating'
  | 'spiral';

export type StairRailing = 'glass' | 'steel' | 'wood' | 'none';
export type StairTreadMaterial = 'oak' | 'walnut' | 'marble' | 'concrete';

export interface Staircase {
  id: string;
  x: number;
  z: number;
  rotation: number;
  type: StairType;
  width: number;
  height: number;
  length: number;
  steps: number;
  railing: StairRailing;
  treadMaterial: StairTreadMaterial;
  cutCeiling: boolean;
  cutoutMargin: number;
  showGuardrail: boolean;
}

export interface CeilingCutout {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  rotation: number;
  label?: string;
}

export type CeilingMaterialId =
  | 'plaster_white'
  | 'wood_plank'
  | 'concrete'
  | 'coffered';

export type RoofStyle = 'none' | 'flat_terrace' | 'gable' | 'pergola';

export interface CeilingConfig {
  visible: boolean;
  height: number;
  thickness: number;
  material: CeilingMaterialId;
  autoCutStairs: boolean;
  roofStyle: RoofStyle;
  opacity: number;
}

export type FloorMaterialId =
  | 'oak_wood'
  | 'walnut_wood'
  | 'marble_white'
  | 'ceramic_tile'
  | 'concrete'
  | 'carpet_warm'
  | 'grass';

export interface FloorZone {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  material: FloorMaterialId;
  label: string;
}

export type FurnitureType =
  | 'sofa'
  | 'bed'
  | 'dining_table'
  | 'kitchen_island'
  | 'tv_console'
  | 'wardrobe'
  | 'desk'
  | 'bathtub'
  | 'plant'
  | 'smart_light'
  | 'ac_unit';

export interface FurnitureItem {
  id: string;
  type: FurnitureType;
  x: number;
  z: number;
  y: number;
  rotation: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  smartOn?: boolean;
}

export interface BlueprintOverlay {
  imageUrl: string | null;
  opacity: number;
  scale: number;
  offsetX: number;
  offsetZ: number;
  visible: boolean;
}

export type TimeOfDay = 'morning' | 'noon' | 'sunset' | 'night';

export interface SmartHomeState {
  timeOfDay: TimeOfDay;
  interiorLightsOn: boolean;
  doorsOpen: boolean;
  upperWallsVisible: boolean;
}

export type MeasurementUnit = 'm' | 'in' | 'ft';

export interface HomeProject {
  name: string;
  unit: MeasurementUnit;
  walls: Wall[];
  doors: Door[];
  windows: WindowItem[];
  stairs: Staircase[];
  ceiling: CeilingConfig;
  manualCutouts: CeilingCutout[];
  floors: FloorZone[];
  furniture: FurnitureItem[];
  blueprint: BlueprintOverlay;
  smartHome: SmartHomeState;
}

export type SelectedEntity =
  | { kind: 'wall'; id: string }
  | { kind: 'door'; id: string }
  | { kind: 'window'; id: string }
  | { kind: 'stair'; id: string }
  | { kind: 'cutout'; id: string }
  | { kind: 'floor'; id: string }
  | { kind: 'furniture'; id: string }
  | null;
