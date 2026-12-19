import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BuiltTypeA1Apartment } from './buildTypeA1Apartment';
import {
  FLOOR_FINISH_THICKNESS_M,
  SLAB_THICKNESS_M,
} from './buildTypeA1Apartment';
import {
  LIVING_ROOM_FURNITURE_MANIFEST,
  type FurnitureAssetManifestEntry,
} from './furnitureManifest';

const CM_TO_M = 0.01;
const LOCAL_ASSET_PREFIX = `${import.meta.env.BASE_URL}assets/lumina/models/furniture/`;

export interface LoadLivingRoomFurnitureOptions {
  castShadows?: boolean;
  receiveShadows?: boolean;
  loader?: GLTFLoader;
  signal?: AbortSignal;
  assets?: FurnitureAssetManifestEntry[];
}

export interface LoadedFurnitureMountInfo {
  id: string;
  targetName: string;
  role: FurnitureAssetManifestEntry['role'];
  localPath: string;
  removedPrimitives: string[];
  worldBounds: THREE.Box3;
  meshCount: number;
  triangleCount: number;
}

export interface LoadLivingRoomFurnitureResult {
  mounted: LoadedFurnitureMountInfo[];
  errors: Array<{ id: string; localPath: string; message: string }>;
}

function assertLocalAssetPath(localPath: string): void {
  if (!localPath.startsWith(LOCAL_ASSET_PREFIX) || /^https?:\/\//i.test(localPath)) {
    throw new Error(
      `Refusing non-local furniture GLB path "${localPath}". Runtime loads must strictly stay local under ${LOCAL_ASSET_PREFIX}.`
    );
  }
}

function disposeObjectTreeGeometries(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      mesh.geometry.dispose();
    }
  });
}

function collectGlbDisposables(root: THREE.Object3D): { dispose: () => void } {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of matList) {
      if (!mat) continue;
      materials.add(mat);
      const std = mat as THREE.MeshStandardMaterial;
      const texCandidates: Array<THREE.Texture | null | undefined> = [
        std.map,
        std.normalMap,
        std.roughnessMap,
        std.metalnessMap,
        std.aoMap,
        std.emissiveMap,
        std.bumpMap,
      ];
      for (const tex of texCandidates) {
        if (tex) textures.add(tex);
      }
    }
  });

  return {
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Pure mounter attaching a parsed glTF scene into `room-01-living_furnishings`,
 * normalizing scale/centering/grounding, removing duplicate primitive meshes,
 * and seating any preserved decorative objects flush on loaded surfaces.
 */
export function mountLoadedFurnitureAsset(
  built: BuiltTypeA1Apartment,
  asset: FurnitureAssetManifestEntry,
  gltfScene: THREE.Object3D,
  options: { castShadows?: boolean; receiveShadows?: boolean } = {}
): LoadedFurnitureMountInfo {
  const castShadows = options.castShadows ?? true;
  const receiveShadows = options.receiveShadows ?? true;

  const furnishingsGroup = built.roomsGroup.getObjectByName(`${asset.roomId}_furnishings`);
  if (!furnishingsGroup) {
    throw new Error(`Missing target furnishings group "${asset.roomId}_furnishings".`);
  }

  // Idempotency guard if remounted
  const existing = furnishingsGroup.getObjectByName(asset.placement.targetName);
  if (existing) {
    furnishingsGroup.remove(existing);
  }

  // Compute raw bounding box cleanly prior to scaling/re-centering
  gltfScene.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(gltfScene);
  if (rawBox.isEmpty()) {
    throw new Error(`Loaded GLB "${asset.id}" contains an empty bounding box.`);
  }
  const rawCenterX = (rawBox.min.x + rawBox.max.x) / 2;
  const rawCenterZ = (rawBox.min.z + rawBox.max.z) / 2;
  const rawMinY = rawBox.min.y;

  let meshCount = 0;
  let triangleCount = 0;
  gltfScene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    meshCount += 1;
    mesh.castShadow = castShadows;
    mesh.receiveShadow = receiveShadows;
    if (mesh.geometry) {
      const pos = mesh.geometry.getAttribute('position');
      if (mesh.geometry.index) {
        triangleCount += mesh.geometry.index.count / 3;
      } else if (pos) {
        triangleCount += pos.count / 3;
      }
    }
    const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of matList) {
      if (mat && 'envMapIntensity' in mat) {
        (mat as THREE.MeshStandardMaterial).envMapIntensity = 0.85;
      }
    }
  });

  const centerAnchor = new THREE.Group();
  centerAnchor.name = `${asset.placement.targetName}_center_anchor`;
  centerAnchor.position.set(-rawCenterX, -rawMinY, -rawCenterZ);
  centerAnchor.add(gltfScene);

  const scaleGroup = new THREE.Group();
  scaleGroup.name = `${asset.placement.targetName}_scale`;
  scaleGroup.scale.setScalar(asset.placement.uniformScale);
  scaleGroup.add(centerAnchor);

  const [worldX, worldZ] = [
    (asset.placement.planPosCm.x - built.centerCm.x) * CM_TO_M,
    (asset.placement.planPosCm.y - built.centerCm.y) * CM_TO_M,
  ];
  const yFloorM = SLAB_THICKNESS_M + FLOOR_FINISH_THICKNESS_M;

  const wrapperGroup = new THREE.Group();
  wrapperGroup.name = asset.placement.targetName;
  wrapperGroup.position.set(worldX, yFloorM + asset.placement.floorOffsetM, worldZ);
  wrapperGroup.rotation.y = asset.placement.rotationYRad;
  wrapperGroup.userData = {
    assetId: asset.id,
    name: asset.name,
    kind: 'furniture-glb',
    roomId: asset.roomId,
    role: asset.role,
    source: asset.source,
    sourceUrl: asset.sourceUrl,
    author: asset.author,
    licence: asset.licence,
    localPath: asset.localPath,
    triangleCount: Math.round(triangleCount),
    fileSizeBytes: asset.fileSizeBytes,
  };
  wrapperGroup.add(scaleGroup);

  furnishingsGroup.add(wrapperGroup);
  built.registerDisposable(collectGlbDisposables(wrapperGroup));

  wrapperGroup.updateMatrixWorld(true);
  const worldBounds = new THREE.Box3().setFromObject(wrapperGroup);

  // Remove duplicate primitive furniture only AFTER GLB succeeds and mounts cleanly
  const removedPrimitives: string[] = [];
  for (const primName of asset.placement.replacesPrimitiveNames) {
    const primObj = furnishingsGroup.getObjectByName(primName);
    if (primObj && primObj.parent) {
      primObj.parent.remove(primObj);
      disposeObjectTreeGeometries(primObj);
      removedPrimitives.push(primName);
    }
  }

  // Re-seat the preserved decorative tabletop vase flush onto the real marble coffee table GLB
  if (asset.role === 'coffee-table') {
    const vaseObj = furnishingsGroup.getObjectByName('living_coffee_table_vase') as THREE.Mesh | undefined;
    if (vaseObj && vaseObj.isMesh) {
      vaseObj.updateMatrixWorld(true);
      const vaseBox = new THREE.Box3().setFromObject(vaseObj);
      const vaseHeight = Math.max(0.05, vaseBox.max.y - vaseBox.min.y);
      vaseObj.position.set(worldX + 0.09, worldBounds.max.y + vaseHeight / 2, worldZ - 0.07);
      vaseObj.updateMatrixWorld(true);
    }
  }

  return {
    id: asset.id,
    targetName: asset.placement.targetName,
    role: asset.role,
    localPath: asset.localPath,
    removedPrimitives,
    worldBounds,
    meshCount,
    triangleCount: Math.round(triangleCount),
  };
}

/**
 * Loads all CC0 Living Room furniture GLB assets locally via `GLTFLoader`
 * and swaps out the temporary Living Room primitives upon load success.
 */
export async function loadLivingRoomGlbFurniture(
  built: BuiltTypeA1Apartment,
  options: LoadLivingRoomFurnitureOptions = {}
): Promise<LoadLivingRoomFurnitureResult> {
  const loader = options.loader ?? new GLTFLoader();
  const assets = options.assets ?? LIVING_ROOM_FURNITURE_MANIFEST.assets;
  const mounted: LoadedFurnitureMountInfo[] = [];
  const errors: Array<{ id: string; localPath: string; message: string }> = [];

  await Promise.all(
    assets.map(async (asset) => {
      try {
        assertLocalAssetPath(asset.localPath);
        if (options.signal?.aborted) return;

        const gltf = await loader.loadAsync(asset.localPath);
        if (options.signal?.aborted) {
          collectGlbDisposables(gltf.scene).dispose();
          return;
        }

        const mountInfo = mountLoadedFurnitureAsset(built, asset, gltf.scene, {
          castShadows: options.castShadows,
          receiveShadows: options.receiveShadows,
        });
        mounted.push(mountInfo);
      } catch (err) {
        errors.push({
          id: asset.id,
          localPath: asset.localPath,
          message: err instanceof Error ? err.message : 'Failed to load local GLB asset.',
        });
      }
    })
  );

  built.group.updateMatrixWorld(true);
  built.bounds.setFromObject(built.group);

  let totalMeshes = 0;
  built.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) totalMeshes += 1;
  });
  built.geometryStats.meshCount = totalMeshes;

  return { mounted, errors };
}
