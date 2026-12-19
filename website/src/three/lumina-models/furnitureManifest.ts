import manifestData from '../../../public/assets/lumina/models/furniture/manifest.json';

export type LivingRoomFurnitureRole = 'sofa' | 'armchair' | 'coffee-table';

export interface FurnitureAssetPlacement {
  targetName: string;
  replacesPrimitiveNames: string[];
  planPosCm: { x: number; y: number };
  uniformScale: number;
  rotationYRad: number;
  floorOffsetM: number;
}

export interface FurnitureAssetManifestEntry {
  id: string;
  name: string;
  roomId: 'room-01-living';
  role: LivingRoomFurnitureRole;
  source: string;
  sourceUrl: string;
  apiUrl: string;
  author: string;
  licence: string;
  licenceUrl: string;
  localPath: string;
  fileSizeBytes: number;
  triangleCount: number;
  vertexCount: number;
  meshCount: number;
  textureResolution: string;
  nativeDimensionsM: {
    width: number;
    height: number;
    depth: number;
  };
  placement: FurnitureAssetPlacement;
}

export interface FurnitureAssetManifest {
  schemaVersion: string;
  project: string;
  milestone: string;
  roomScope: string[];
  optimizationTarget: string;
  totalFileSizeBytes: number;
  totalTriangleCount: number;
  assets: FurnitureAssetManifestEntry[];
}

export const LIVING_ROOM_FURNITURE_MANIFEST: FurnitureAssetManifest =
  manifestData as FurnitureAssetManifest;
