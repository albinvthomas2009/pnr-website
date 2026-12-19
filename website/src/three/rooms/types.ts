import type * as THREE from 'three';
import type { EvaluatedLightingState } from '../../data/lumina3DArchitecture';

export type LuminaRoomId =
  | 'sim-01-living'
  | 'sim-02-dining'
  | 'sim-03-bedroom-1'
  | 'sim-04-bedroom-2'
  | 'sim-05-bedroom-3'
  | 'sim-06-kitchen'
  | 'sim-07-working-area'
  | 'sim-08-toilet-1'
  | 'sim-09-toilet-2'
  | 'sim-10-toilet-3'
  | 'sim-11-dressing-1'
  | 'sim-12-dressing-2'
  | 'sim-13-balcony-1'
  | 'sim-14-balcony-2'
  | 'sim-15-balcony-3';

export type RoomWallSide = 'north' | 'south' | 'east' | 'west';

export interface RoomOpeningSpec {
  id: string;
  kind: 'door' | 'window' | 'archway';
  /** Distance from start of wall segment in metres. */
  startM: number;
  /** Distance to end of wall segment in metres. */
  endM: number;
  sillM: number;
  topM: number;
  /** Optional door leaf swing angle in radians (relative to wall axis). */
  doorSwingRad?: number;
  isEntranceDoor?: boolean;
  includeDrapes?: boolean;
}

export interface RoomCameraDefaults {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  minDistance: number;
  maxDistance: number;
}

export interface Room3DDimensions {
  /** Architectural length in cm (e.g., 330 cm for Living Room). */
  lengthCm: number;
  /** Architectural width in cm (e.g., 340 cm for Living Room). */
  widthCm: number;
  /** Area in square metres (e.g., 11.22). */
  areaSqM: number;
  /** Clear floor-to-ceiling height in cm (provisional 280 cm). */
  clearHeightCm: number;
  isProvisionalHeight: boolean;
}

export interface CutawayWallEntry {
  side: RoomWallSide;
  group: THREE.Group;
  /** Unit normal pointing from the wall into the room interior. */
  inwardNormal: [number, number, number];
  /** Center point on the inner wall face in room local coordinates. */
  wallPoint: [number, number, number];
}

export interface BuiltRoom3D {
  roomId: string;
  dimensions: Room3DDimensions;
  root: THREE.Group;
  ceilingGroup: THREE.Group;
  cutawayWalls: CutawayWallEntry[];
  cameraDefaults: RoomCameraDefaults;
  setCeilingVisible: (visible: boolean) => void;
  updateCameraCutaway: (cameraPosition: THREE.Vector3) => void;
  applyLighting?: (lighting: EvaluatedLightingState) => void;
  dispose: () => void;
}

export type Room3DBuilderFn = (isSoftwareGl: boolean) => BuiltRoom3D;

export interface Room3DRegistryEntry {
  roomNumber: string;
  roomId: LuminaRoomId;
  /** Optional 2D explorer / space planner ID alias (e.g., 'a-living'). */
  plannerAliasId?: string;
  name: string;
  floorZoneLabel: string;
  dimensions: Room3DDimensions;
  status: 'ready' | 'planned';
  /** Lazy dynamic importer — ensures only the active room module is loaded on demand. */
  loadBuilder?: () => Promise<Room3DBuilderFn>;
}
