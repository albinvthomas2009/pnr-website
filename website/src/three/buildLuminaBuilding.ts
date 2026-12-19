import * as THREE from 'three';
import {
  BUILDING_CONCEPT_IMAGE_PATH,
  BUILDING_CONCEPT_IMAGE_WIDTH_PX,
  BUILDING_CONCEPT_IMAGE_HEIGHT_PX,
  BUILDING_PLANE_HEIGHT,
  BUILDING_PLANE_WIDTH,
  LUMINA_CONCEPT_FLOOR_REGIONS_WORLD,
  type FloorChevronRegionWorld,
} from '../data/luminaBuildingConceptMap';
import type { BuildingLevelId } from '../data/luminaBuildingFloors';
import type { EvaluatedLightingState } from '../data/lumina3DArchitecture';

export interface BuildLuminaBuildingOptions {
  maxAnisotropy?: number;
  onTextureLoad?: () => void;
  onTextureError?: () => void;
}

export interface BuiltLuminaBuilding {
  root: THREE.Group;
  floorRaycastTargets: THREE.Mesh[];
  setFloorDisplayState: (
    hoveredId: BuildingLevelId | null,
    selectedId: BuildingLevelId | null,
    isolateSelected: boolean
  ) => void;
  applyLighting: (lighting: EvaluatedLightingState) => void;
  dispose: () => void;
}



function createChevronGeometry(region: FloorChevronRegionWorld, z: number): THREE.BufferGeometry {
  const positions = new Float32Array([
    region.leftX,
    region.topLeftY,
    z,
    region.spineX,
    region.topSpineY,
    z,
    region.rightX,
    region.topRightY,
    z,
    region.leftX,
    region.botLeftY,
    z,
    region.spineX,
    region.botSpineY,
    z,
    region.rightX,
    region.botRightY,
    z,
  ]);
  const indices = [0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createChevronOutlineGeometry(
  region: FloorChevronRegionWorld,
  z: number
): THREE.BufferGeometry {
  const pts = [
    region.leftX,
    region.topLeftY,
    z,
    region.spineX,
    region.topSpineY,
    z,
    region.rightX,
    region.topRightY,
    z,
    region.rightX,
    region.botRightY,
    z,
    region.spineX,
    region.botSpineY,
    z,
    region.leftX,
    region.botLeftY,
    z,
    region.leftX,
    region.topLeftY,
    z,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

export function buildLuminaBuildingScene(
  isSoftwareGl: boolean,
  options?: BuildLuminaBuildingOptions
): BuiltLuminaBuilding {
  const root = new THREE.Group();
  root.name = 'the-lumina-tower-concept-root';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const textureLoader = new THREE.TextureLoader();
  const conceptTexture = textureLoader.load(
    BUILDING_CONCEPT_IMAGE_PATH,
    () => {
      options?.onTextureLoad?.();
    },
    undefined,
    () => {
      options?.onTextureError?.();
    }
  );
  conceptTexture.colorSpace = THREE.SRGBColorSpace;
  conceptTexture.wrapS = THREE.ClampToEdgeWrapping;
  conceptTexture.wrapT = THREE.ClampToEdgeWrapping;
  conceptTexture.generateMipmaps = true;
  conceptTexture.minFilter = THREE.LinearMipmapLinearFilter;
  conceptTexture.magFilter = THREE.LinearFilter;
  conceptTexture.anisotropy = isSoftwareGl
    ? 1
    : Math.min(8, Math.max(1, options?.maxAnisotropy ?? 4));
  textures.push(conceptTexture);

  const conceptGeo = new THREE.PlaneGeometry(BUILDING_PLANE_WIDTH, BUILDING_PLANE_HEIGHT);
  geometries.push(conceptGeo);

  const conceptMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFFFFF'),
    map: conceptTexture,
    transparent: false,
    toneMapped: false,
  });
  materials.push(conceptMaterial);

  const conceptMesh = new THREE.Mesh(conceptGeo, conceptMaterial);
  conceptMesh.name = 'lumina-exterior-concept-plane';
  conceptMesh.position.set(0, 0, 0);
  root.add(conceptMesh);

  // Calibrated interactive floor hit areas & perspective-aligned PNR Red overlays
  const floorRaycastTargets: THREE.Mesh[] = [];
  interface TrackedFloorOverlay {
    id: BuildingLevelId;
    overlayMat: THREE.MeshBasicMaterial;
    outlineMat: THREE.LineBasicMaterial;
  }
  const trackedOverlays: TrackedFloorOverlay[] = [];

  for (const region of LUMINA_CONCEPT_FLOOR_REGIONS_WORLD) {
    const overlayGeo = createChevronGeometry(region, 0.025);
    geometries.push(overlayGeo);

    const overlayMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ED1C2E'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    materials.push(overlayMat);

    const overlayMesh = new THREE.Mesh(overlayGeo, overlayMat);
    overlayMesh.name = `lumina-floor-hitbox-${region.id}`;
    overlayMesh.userData = { levelId: region.id };
    overlayMesh.renderOrder = 2;
    root.add(overlayMesh);
    floorRaycastTargets.push(overlayMesh);

    const outlineGeo = createChevronOutlineGeometry(region, 0.032);
    geometries.push(outlineGeo);

    const outlineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#FF8A94'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    });
    materials.push(outlineMat);

    const outlineLine = new THREE.Line(outlineGeo, outlineMat);
    outlineLine.name = `lumina-floor-outline-${region.id}`;
    outlineLine.renderOrder = 3;
    root.add(outlineLine);

    trackedOverlays.push({
      id: region.id,
      overlayMat,
      outlineMat,
    });
  }

  function setFloorDisplayState(
    hoveredId: BuildingLevelId | null,
    selectedId: BuildingLevelId | null,
    isolateSelected: boolean
  ) {
    for (const item of trackedOverlays) {
      const isSelected = item.id === selectedId;
      const isHovered = item.id === hoveredId;

      if (isSelected) {
        item.overlayMat.color.set('#ED1C2E');
        item.overlayMat.opacity = isolateSelected ? 0.36 : 0.3;
        item.outlineMat.color.set('#FFD4D8');
        item.outlineMat.opacity = 0.96;
      } else if (isHovered) {
        item.overlayMat.color.set('#ED1C2E');
        item.overlayMat.opacity = 0.25;
        item.outlineMat.color.set('#FF99A2');
        item.outlineMat.opacity = 0.88;
      } else {
        item.overlayMat.opacity = 0;
        item.outlineMat.opacity = 0;
      }
    }
  }

  function applyLighting(lighting: EvaluatedLightingState) {
    const subtleScale = lighting.isDarkTheme ? 0.96 : 1.0;
    conceptMaterial.color.setRGB(subtleScale, subtleScale, subtleScale);
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    root,
    floorRaycastTargets,
    setFloorDisplayState,
    applyLighting,
    dispose,
  };
}
