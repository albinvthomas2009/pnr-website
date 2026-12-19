import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Moon,
  RotateCcw,
  RotateCw,
  Sun,
  Sunrise,
  Sunset,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEFAULT_3D_HEIGHT_CONFIG,
  evaluateDayNightLighting,
  LIGHTING_PRESET_STOPS,
  LUMINA_A1_FLOORS,
  LUMINA_A1_SIMULATOR_ROOMS,
  type LuminaA1FloorCode,
  type SimulatorRoomHotspot,
} from '../data/lumina3DArchitecture';
import {
  findBuildingLevelById,
  type BuildingLevelId,
} from '../data/luminaBuildingFloors';
import {
  BUILDING_DUSK_BACKGROUND_HEX,
  clampBuildingPanTarget,
  findConceptFloorWorldRegion,
  getBuildingMaxDistance,
} from '../data/luminaBuildingConceptMap';
import { buildLuminaApartmentScene } from '../three/buildLuminaApartment';
import { buildLuminaBuildingScene } from '../three/buildLuminaBuilding';
import { hasInteractive3DRoom } from '../data/lumina3DRoomRegistry';
import { computeOrbitStep } from '../three/rooms/roomArchitectureUtils';
import { LuminaRoomPreviewOverlay } from './LuminaRoomPreviewOverlay';

export type ResidenceViewLevel = 'building' | 'apartment';

interface Lumina3DSimulatorSectionProps {
  viewLevel: ResidenceViewLevel;
  onChangeViewLevel: (level: ResidenceViewLevel) => void;
  selectedFloor: LuminaA1FloorCode;
  onSelectFloor: (floor: LuminaA1FloorCode) => void;
  lightingT: number;
  onChangeLightingT: (t: number) => void;
  onViewTechnicalPlan: () => void;
  onBookViewing: (room: SimulatorRoomHotspot, floor: LuminaA1FloorCode) => void;
  onOpenIn2DPlanner: (roomId: string) => void;
  onOpenInteractiveRoom3D?: (roomId: string) => void;
}

function detectSoftwareWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const BUILDING_DESKTOP_TARGET = new THREE.Vector3(0.0, 0.0, 0.0);
const BUILDING_MOBILE_TARGET = new THREE.Vector3(0.26, 0.12, 0.0);

const APARTMENT_DEFAULT_CAMERA_POS = new THREE.Vector3(9.4, 13.4, 13.8);
const APARTMENT_DEFAULT_TARGET = new THREE.Vector3(0.0, 1.35, -0.25);

export function Lumina3DSimulatorSection({
  viewLevel,
  onChangeViewLevel,
  selectedFloor,
  onSelectFloor,
  lightingT,
  onChangeLightingT,
  onViewTechnicalPlan,
  onBookViewing,
  onOpenIn2DPlanner,
  onOpenInteractiveRoom3D,
}: Lumina3DSimulatorSectionProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const markerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const buildingHoverBadgeRef = useRef<HTMLDivElement | null>(null);

  const [hoveredBuildingFloorId, setHoveredBuildingFloorId] = useState<BuildingLevelId | null>(
    null
  );
  const [selectedBuildingLevelId, setSelectedBuildingLevelId] = useState<BuildingLevelId | null>(
    selectedFloor
  );
  const [isolateSelectedFloor, setIsolateSelectedFloor] = useState<boolean>(false);
  const [nonA1LevelSheetId, setNonA1LevelSheetId] = useState<BuildingLevelId | null>(null);
  const [isTransitioningFloor, setIsTransitioningFloor] = useState<boolean>(false);

  const [activeRoom, setActiveRoom] = useState<SimulatorRoomHotspot | null>(null);
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const [showMarkers, setShowMarkers] = useState<boolean>(true);
  const [webglReady, setWebglReady] = useState<boolean>(false);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);
  const [buildingImageFailed, setBuildingImageFailed] = useState<boolean>(false);
  const [cameraTelemetry, setCameraTelemetry] = useState<{ yaw: number; dist: number }>({
    yaw: 0,
    dist: 16,
  });

  // Refs read inside imperative WebGL / pointer loops
  const viewLevelRef = useRef<ResidenceViewLevel>(viewLevel);
  const lightingTRef = useRef<number>(lightingT);
  const hoveredRoomIdRef = useRef<string | null>(hoveredRoomId);
  const activeRoomIdRef = useRef<string | null>(null);
  const hoveredBuildingFloorRef = useRef<BuildingLevelId | null>(hoveredBuildingFloorId);
  const selectedBuildingLevelRef = useRef<BuildingLevelId | null>(selectedBuildingLevelId);
  const isolateFloorRef = useRef<boolean>(isolateSelectedFloor);
  const nonA1LevelSheetRef = useRef<BuildingLevelId | null>(nonA1LevelSheetId);

  // Saved Apartment camera pose so returning from Room 3D or toggling stays preserved
  const savedApartmentCameraRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    isCustom: boolean;
  }>({
    pos: APARTMENT_DEFAULT_CAMERA_POS.clone(),
    target: APARTMENT_DEFAULT_TARGET.clone(),
    isCustom: false,
  });

  const applyLightingRef = useRef<((t: number) => void) | null>(null);
  const applyHighlightsRef = useRef<(() => void) | null>(null);
  const applyBuildingStateRef = useRef<(() => void) | null>(null);
  const syncViewModeRef = useRef<((mode: ResidenceViewLevel) => void) | null>(null);
  const stepOrbitRef = useRef<((deltaYawRad: number, zoomMultiplier: number) => void) | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const enterBuildingFloorRef = useRef<((levelId: BuildingLevelId) => void) | null>(null);

  const onChangeViewLevelRef = useRef(onChangeViewLevel);
  onChangeViewLevelRef.current = onChangeViewLevel;
  const onSelectFloorRef = useRef(onSelectFloor);
  onSelectFloorRef.current = onSelectFloor;
  const onOpenInteractiveRoom3DRef = useRef(onOpenInteractiveRoom3D);
  onOpenInteractiveRoom3DRef.current = onOpenInteractiveRoom3D;

  const lightingState = evaluateDayNightLighting(lightingT);
  const activeHoveredFloorSpec = findBuildingLevelById(hoveredBuildingFloorId);
  const nonA1LevelSpec = findBuildingLevelById(nonA1LevelSheetId);

  function handleOpenRoom(room: SimulatorRoomHotspot) {
    if (hasInteractive3DRoom(room.id) && onOpenInteractiveRoom3DRef.current) {
      setActiveRoom(null);
      onOpenInteractiveRoom3DRef.current(room.id);
    } else {
      setActiveRoom(room);
    }
  }

  function handleReturnToBuilding() {
    setActiveRoom(null);
    setHoveredRoomId(null);
    setNonA1LevelSheetId(null);
    setIsolateSelectedFloor(false);
    setSelectedBuildingLevelId(selectedFloor);
    setIsTransitioningFloor(false);
    onChangeViewLevel('building');
  }

  // Keep floor selection synced when changed externally or via Apartment dropdown
  useEffect(() => {
    setSelectedBuildingLevelId(selectedFloor);
  }, [selectedFloor]);

  useEffect(() => {
    lightingTRef.current = lightingT;
    applyLightingRef.current?.(lightingT);
  }, [lightingT]);

  useEffect(() => {
    hoveredRoomIdRef.current = hoveredRoomId;
    activeRoomIdRef.current = activeRoom?.id ?? null;
    applyHighlightsRef.current?.();
  }, [hoveredRoomId, activeRoom, showMarkers]);

  useEffect(() => {
    hoveredBuildingFloorRef.current = hoveredBuildingFloorId;
    selectedBuildingLevelRef.current = selectedBuildingLevelId;
    isolateFloorRef.current = isolateSelectedFloor;
    nonA1LevelSheetRef.current = nonA1LevelSheetId;
    applyBuildingStateRef.current?.();
  }, [hoveredBuildingFloorId, selectedBuildingLevelId, isolateSelectedFloor, nonA1LevelSheetId]);

  useEffect(() => {
    viewLevelRef.current = viewLevel;
    syncViewModeRef.current?.(viewLevel);
  }, [viewLevel]);

  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let floorTransitionTimer = 0;
    let renderBusy = false;
    let renderDirty = false;

    const isSoftwareGl = detectSoftwareWebGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 400);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initLight = evaluateDayNightLighting(lightingTRef.current);
    scene.background = new THREE.Color(
      viewLevelRef.current === 'building'
        ? BUILDING_DUSK_BACKGROUND_HEX
        : initLight.backgroundHex
    );
    scene.fog =
      viewLevelRef.current === 'building'
        ? null
        : new THREE.Fog(initLight.fogHex, 28, 62);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = initLight.environmentIntensity;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 220);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;

    const hemiLight = new THREE.HemisphereLight(
      initLight.hemiSkyHex,
      initLight.hemiGroundHex,
      initLight.hemiIntensity
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initLight.sunHex, initLight.sunIntensity);
    sunLight.position.set(...initLight.sunPosition);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 85;
      sunLight.shadow.camera.left = -24;
      sunLight.shadow.camera.right = 24;
      sunLight.shadow.camera.top = 28;
      sunLight.shadow.camera.bottom = -12;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    // Matte studio ground disc used only in Apartment Cutaway mode
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#DFD9CE',
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundMesh = new THREE.Mesh(new THREE.CircleGeometry(36, 48), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.26;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const building = buildLuminaBuildingScene(isSoftwareGl, {
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      onTextureLoad: () => {
        if (!disposed) requestRender();
      },
      onTextureError: () => {
        if (!disposed) setBuildingImageFailed(true);
      },
    });
    scene.add(building.root);

    const apartment = buildLuminaApartmentScene(isSoftwareGl, DEFAULT_3D_HEIGHT_CONFIG);
    scene.add(apartment.root);

    // Camera transition scratch state
    const desiredCamPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();
    let hasCameraTransition = false;
    let lastTransitionTime = performance.now();
    let userMovedBuildingCamera = false;
    let cachedW = width;
    let cachedH = height;
    const projVec = new THREE.Vector3();
    let lastReportYaw = Number.NaN;
    let lastReportDist = Number.NaN;

    function getDefaultBuildingPose(aspect: number) {
      const fov = aspect < 0.85 ? 44 : aspect < 1.15 ? 42 : 40;
      const maxZ = getBuildingMaxDistance(aspect, fov);
      if (aspect < 0.85) {
        return {
          pos: new THREE.Vector3(BUILDING_MOBILE_TARGET.x, BUILDING_MOBILE_TARGET.y, maxZ),
          target: BUILDING_MOBILE_TARGET.clone(),
        };
      }
      return {
        pos: new THREE.Vector3(0.0, 0.0, maxZ),
        target: BUILDING_DESKTOP_TARGET.clone(),
      };
    }

    function getDefaultApartmentPose(aspect: number) {
      const distScale = aspect < 1 ? Math.min(1.65, 0.98 / Math.max(aspect, 0.52)) : 1;
      const offset = APARTMENT_DEFAULT_CAMERA_POS.clone()
        .sub(APARTMENT_DEFAULT_TARGET)
        .multiplyScalar(distScale);
      return {
        pos: APARTMENT_DEFAULT_TARGET.clone().add(offset),
        target: APARTMENT_DEFAULT_TARGET.clone(),
      };
    }

    function clampBuildingCameraState() {
      const aspect = cachedW / cachedH;
      const fov = camera.fov;
      const maxZ = getBuildingMaxDistance(aspect, fov);
      const minZ = 6.2;
      const curZ = Math.min(maxZ, Math.max(minZ, Math.abs(camera.position.z) || maxZ));
      const [tx, ty] = clampBuildingPanTarget(controls.target.x, controls.target.y, curZ, aspect, fov);
      controls.target.set(tx, ty, 0);
      camera.position.set(tx, ty, curZ);
    }

    function configureControlsForLevel(level: ResidenceViewLevel, preservePose: boolean) {
      hasCameraTransition = false;
      const aspect = cachedW / cachedH;
      if (level === 'building') {
        building.root.visible = true;
        apartment.root.visible = false;
        groundMesh.visible = false;
        camera.fov = aspect < 0.85 ? 44 : aspect < 1.15 ? 42 : 40;
        camera.updateProjectionMatrix();

        (scene.background as THREE.Color).set(BUILDING_DUSK_BACKGROUND_HEX);
        scene.fog = null;

        const maxZ = getBuildingMaxDistance(aspect, camera.fov);

        controls.enableRotate = false;
        controls.enableZoom = true;
        controls.enablePan = true;
        controls.screenSpacePanning = true;
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
          ONE: THREE.TOUCH.PAN,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
        controls.minDistance = 6.2;
        controls.maxDistance = maxZ;

        if (!preservePose) {
          const def = getDefaultBuildingPose(aspect);
          camera.position.copy(def.pos);
          controls.target.copy(def.target);
        }
        clampBuildingCameraState();
      } else {
        building.root.visible = false;
        apartment.root.visible = true;
        groundMesh.visible = true;
        camera.fov = aspect < 0.85 ? 52 : 40;
        camera.updateProjectionMatrix();

        const currentLight = evaluateDayNightLighting(lightingTRef.current);
        (scene.background as THREE.Color).set(currentLight.backgroundHex);
        scene.fog = new THREE.Fog(currentLight.fogHex, 28, 62);

        controls.enableRotate = true;
        controls.enableZoom = true;
        controls.enablePan = true;
        controls.screenSpacePanning = true;
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
        controls.minDistance = 5.2;
        controls.maxDistance = 38;
        controls.minPolarAngle = 0.18;
        controls.maxPolarAngle = Math.PI * 0.47;

        if (savedApartmentCameraRef.current.isCustom) {
          camera.position.copy(savedApartmentCameraRef.current.pos);
          controls.target.copy(savedApartmentCameraRef.current.target);
        } else {
          const def = getDefaultApartmentPose(aspect);
          camera.position.copy(def.pos);
          controls.target.copy(def.target);
        }
      }
      controls.update();
    }

    function updateProjectedOverlays() {
      if (viewLevelRef.current === 'apartment') {
        for (const room of LUMINA_A1_SIMULATOR_ROOMS) {
          const btn = markerRefs.current.get(room.id);
          if (!btn) continue;
          projVec.set(room.markerWorld.x, room.markerWorld.y, room.markerWorld.z);
          projVec.project(camera);
          const px = (projVec.x * 0.5 + 0.5) * cachedW;
          const py = (-projVec.y * 0.5 + 0.5) * cachedH;
          const outOfBounds =
            projVec.z > 1 || px < 14 || px > cachedW - 14 || py < 14 || py > cachedH - 14;
          if (outOfBounds) {
            btn.style.opacity = '0';
            btn.style.pointerEvents = 'none';
            btn.style.transform = 'translate3d(-9999px, -9999px, 0)';
            continue;
          }
          btn.style.opacity = '1';
          btn.style.pointerEvents = 'auto';
          btn.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }

      const hoverBadge = buildingHoverBadgeRef.current;
      if (hoverBadge) {
        const hoverSpec =
          viewLevelRef.current === 'building'
            ? findBuildingLevelById(hoveredBuildingFloorRef.current)
            : undefined;
        if (!hoverSpec) {
          hoverBadge.style.opacity = '0';
          hoverBadge.style.transform = 'translate3d(-9999px, -9999px, 0)';
        } else {
          const region = findConceptFloorWorldRegion(hoverSpec.id);
          projVec.set(...(region ? region.badgeAnchorWorld : hoverSpec.labelAnchorWorld));
          projVec.project(camera);
          const px = (projVec.x * 0.5 + 0.5) * cachedW;
          const py = (-projVec.y * 0.5 + 0.5) * cachedH;
          if (projVec.z > 1 || px < 20 || px > cachedW - 20 || py < 20 || py > cachedH - 20) {
            hoverBadge.style.opacity = '0';
            hoverBadge.style.transform = 'translate3d(-9999px, -9999px, 0)';
          } else {
            hoverBadge.style.opacity = '1';
            hoverBadge.style.transform = `translate3d(${Math.min(
              cachedW - 125,
              Math.max(105, px)
            ).toFixed(1)}px, ${Math.min(cachedH - 44, Math.max(48, py)).toFixed(
              1
            )}px, 0) translate(-50%, -50%)`;
          }
        }
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 64);
        return;
      }
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED && polls < 24) {
          polls += 1;
          if (polls % 6 === 0) gl.flush();
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 64);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTransitionTime) / 1000));
        lastTransitionTime = now;

        if (hasCameraTransition) {
          if (isSoftwareGl) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            hasCameraTransition = false;
          } else {
            const alpha = 1 - Math.exp(-7.5 * dt);
            camera.position.lerp(desiredCamPos, alpha);
            controls.target.lerp(desiredTarget, alpha);
            if (
              camera.position.distanceTo(desiredCamPos) < 0.04 &&
              controls.target.distanceTo(desiredTarget) < 0.04
            ) {
              camera.position.copy(desiredCamPos);
              controls.target.copy(desiredTarget);
              hasCameraTransition = false;
            }
          }
        }

        const dampingActive = controls.update();
        if (viewLevelRef.current === 'building') {
          clampBuildingCameraState();
        } else {
          savedApartmentCameraRef.current.pos.copy(camera.position);
          savedApartmentCameraRef.current.target.copy(controls.target);
        }

        renderer.render(scene, camera);
        updateProjectedOverlays();

        const yaw = Math.round(
          THREE.MathUtils.radToDeg(
            Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z)
          )
        );
        const dist = Number(camera.position.distanceTo(controls.target).toFixed(1));
        if (yaw !== lastReportYaw || Math.abs(dist - lastReportDist) >= 0.2) {
          lastReportYaw = yaw;
          lastReportDist = dist;
          setCameraTelemetry({ yaw, dist });
        }

        const done = () => {
          renderBusy = false;
          if ((renderDirty || hasCameraTransition || (!isSoftwareGl && dampingActive)) && !disposed) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    applyLightingRef.current = (t: number) => {
      const s = evaluateDayNightLighting(t);
      if (viewLevelRef.current === 'apartment') {
        (scene.background as THREE.Color).set(s.backgroundHex);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set(s.fogHex);
        }
      } else {
        (scene.background as THREE.Color).set(BUILDING_DUSK_BACKGROUND_HEX);
      }
      scene.environmentIntensity = s.environmentIntensity;
      hemiLight.color.set(s.hemiSkyHex);
      hemiLight.groundColor.set(s.hemiGroundHex);
      hemiLight.intensity = s.hemiIntensity;

      sunLight.color.set(s.sunHex);
      sunLight.intensity = s.sunIntensity;
      sunLight.position.set(...s.sunPosition);

      groundMat.color.set(s.isDarkTheme ? '#23201F' : '#DFD9CE');

      for (const pt of apartment.interiorPointLights) {
        pt.intensity = s.interiorLightIntensity;
      }
      apartment.materials.lampShadeEmissive.emissiveIntensity = s.lampEmissiveIntensity;
      apartment.materials.glassPane.emissive.set(s.windowGlowHex);
      apartment.materials.glassPane.emissiveIntensity = s.windowGlowIntensity;

      building.applyLighting(s);
      requestRender();
    };

    applyHighlightsRef.current = () => {
      apartment.setHighlightedRoom(hoveredRoomIdRef.current, activeRoomIdRef.current);
      requestRender();
    };

    applyBuildingStateRef.current = () => {
      const showSelectionBand =
        isolateFloorRef.current || nonA1LevelSheetRef.current !== null;
      building.setFloorDisplayState(
        hoveredBuildingFloorRef.current,
        showSelectionBand ? selectedBuildingLevelRef.current : null,
        isolateFloorRef.current
      );
      requestRender();
    };

    syncViewModeRef.current = (mode: ResidenceViewLevel) => {
      window.clearTimeout(floorTransitionTimer);
      configureControlsForLevel(mode, false);
      applyBuildingStateRef.current?.();
      requestRender();
    };

    stepOrbitRef.current = (deltaYawRad: number, zoomMultiplier: number) => {
      const isBldg = viewLevelRef.current === 'building';
      const curPos = hasCameraTransition ? desiredCamPos : camera.position;
      const curTarget = hasCameraTransition ? desiredTarget : controls.target;

      if (isBldg) {
        const aspect = cachedW / cachedH;
        const maxZ = getBuildingMaxDistance(aspect, camera.fov);
        const nextDist = Math.min(maxZ, Math.max(6.2, curPos.z * zoomMultiplier));
        const [tx, ty] = clampBuildingPanTarget(curTarget.x, curTarget.y, nextDist, aspect, camera.fov);
        desiredTarget.set(tx, ty, 0);
        desiredCamPos.set(tx, ty, nextDist);
        userMovedBuildingCamera = true;
      } else {
        const nextPos = computeOrbitStep(curPos, curTarget, deltaYawRad, zoomMultiplier, 5.2, 38);
        desiredCamPos.set(...nextPos);
        desiredTarget.copy(curTarget);
        savedApartmentCameraRef.current.pos.copy(desiredCamPos);
        savedApartmentCameraRef.current.target.copy(desiredTarget);
        savedApartmentCameraRef.current.isCustom = true;
      }

      hasCameraTransition = true;
      lastTransitionTime = performance.now();
      requestRender();
    };

    resetCameraRef.current = () => {
      window.clearTimeout(floorTransitionTimer);
      setIsTransitioningFloor(false);
      if (viewLevelRef.current === 'building') {
        userMovedBuildingCamera = false;
        setIsolateSelectedFloor(false);
        setNonA1LevelSheetId(null);
        const def = getDefaultBuildingPose(cachedW / cachedH);
        desiredCamPos.copy(def.pos);
        desiredTarget.copy(def.target);
        hasCameraTransition = true;
        lastTransitionTime = performance.now();
      } else {
        savedApartmentCameraRef.current.isCustom = false;
        const def = getDefaultApartmentPose(cachedW / cachedH);
        desiredCamPos.copy(def.pos);
        desiredTarget.copy(def.target);
        hasCameraTransition = true;
        lastTransitionTime = performance.now();
      }
      requestRender();
    };

    enterBuildingFloorRef.current = (levelId: BuildingLevelId) => {
      const spec = findBuildingLevelById(levelId);
      if (!spec) return;

      window.clearTimeout(floorTransitionTimer);
      setSelectedBuildingLevelId(levelId);
      setIsolateSelectedFloor(true);
      userMovedBuildingCamera = true;

      // Focus gently straight-on toward the selected floor on the exterior render
      const region = findConceptFloorWorldRegion(levelId);
      const focusX = region ? region.centerWorld[0] : 0;
      const focusY = region ? region.centerWorld[1] : 0;
      const aspect = cachedW / cachedH;
      const targetZ = Math.min(getBuildingMaxDistance(aspect, camera.fov), 9.6);
      const [clampedX, clampedY] = clampBuildingPanTarget(
        focusX * 0.5,
        focusY * 0.8,
        targetZ,
        aspect,
        camera.fov
      );
      desiredTarget.set(clampedX, clampedY, 0);
      desiredCamPos.set(clampedX, clampedY, targetZ);
      hasCameraTransition = true;
      lastTransitionTime = performance.now();
      requestRender();

      if (spec.hasLuminaA1Cutaway && spec.a1FloorCode) {
        setNonA1LevelSheetId(null);
        setIsTransitioningFloor(true);
        onSelectFloorRef.current(spec.a1FloorCode);
        savedApartmentCameraRef.current.isCustom = false;

        floorTransitionTimer = window.setTimeout(
          () => {
            if (disposed) return;
            setIsTransitioningFloor(false);
            setIsolateSelectedFloor(false);
            onChangeViewLevelRef.current('apartment');
          },
          isSoftwareGl ? 140 : 520
        );
      } else {
        setIsTransitioningFloor(false);
        setNonA1LevelSheetId(spec.id);
      }
    };

    controls.addEventListener('start', () => {
      hasCameraTransition = false;
      if (viewLevelRef.current === 'building') {
        userMovedBuildingCamera = true;
      } else {
        savedApartmentCameraRef.current.isCustom = true;
      }
    });
    controls.addEventListener('change', () => {
      if (viewLevelRef.current === 'building') {
        clampBuildingCameraState();
      } else {
        savedApartmentCameraRef.current.pos.copy(camera.position);
        savedApartmentCameraRef.current.target.copy(controls.target);
      }
      requestRender();
    });

    // Raycast floor picking (Building Mode) and room picking (Apartment Mode)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;

    function setNdcFromClientXY(clientX: number, clientY: number): boolean {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    }

    function pickFloorAtClientXY(clientX: number, clientY: number): BuildingLevelId | null {
      if (!setNdcFromClientXY(clientX, clientY)) return null;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(building.floorRaycastTargets, false);
      return (hits[0]?.object.userData?.levelId as BuildingLevelId | undefined) ?? null;
    }

    function pickRoomAtClientXY(clientX: number, clientY: number): string | null {
      if (!setNdcFromClientXY(clientX, clientY)) return null;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(apartment.roomRaycastTargets, false);
      return (hits[0]?.object.userData?.roomId as string | undefined) ?? null;
    }

    function onPointerDown(e: PointerEvent) {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    }

    function onPointerMove(e: PointerEvent) {
      if (e.buttons !== 0) return;
      if (viewLevelRef.current === 'building') {
        const floorId = pickFloorAtClientXY(e.clientX, e.clientY);
        renderer.domElement.style.cursor = floorId ? 'pointer' : 'grab';
        if (floorId !== hoveredBuildingFloorRef.current) {
          setHoveredBuildingFloorId(floorId);
        }
      } else {
        const roomId = pickRoomAtClientXY(e.clientX, e.clientY);
        renderer.domElement.style.cursor = roomId ? 'pointer' : 'grab';
        if (roomId !== hoveredRoomIdRef.current) {
          setHoveredRoomId(roomId);
        }
      }
    }

    function onPointerLeave() {
      if (hoveredBuildingFloorRef.current !== null) setHoveredBuildingFloorId(null);
      if (hoveredRoomIdRef.current !== null) setHoveredRoomId(null);
    }

    function onPointerUp(e: PointerEvent) {
      if (!pointerDownPos) return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (moved > 6) return;

      if (viewLevelRef.current === 'building') {
        const floorId = pickFloorAtClientXY(e.clientX, e.clientY);
        if (floorId) {
          enterBuildingFloorRef.current?.(floorId);
        }
      } else {
        const roomId = pickRoomAtClientXY(e.clientX, e.clientY);
        if (roomId) {
          const found = LUMINA_A1_SIMULATOR_ROOMS.find((r) => r.id === roomId);
          if (found) handleOpenRoom(found);
        }
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      cachedW = Math.max(container.clientWidth, 320);
      cachedH = Math.max(container.clientHeight, 400);
      camera.aspect = cachedW / cachedH;
      if (viewLevelRef.current === 'building') {
        camera.fov = camera.aspect < 0.85 ? 44 : camera.aspect < 1.15 ? 42 : 40;
        const maxZ = getBuildingMaxDistance(camera.aspect, camera.fov);
        controls.maxDistance = maxZ;
        if (!userMovedBuildingCamera) {
          const def = getDefaultBuildingPose(camera.aspect);
          camera.position.copy(def.pos);
          controls.target.copy(def.target);
          controls.update();
        } else {
          clampBuildingCameraState();
          controls.update();
        }
      } else {
        camera.fov = camera.aspect < 0.85 ? 52 : 40;
        if (!savedApartmentCameraRef.current.isCustom) {
          const def = getDefaultApartmentPose(camera.aspect);
          camera.position.copy(def.pos);
          controls.target.copy(def.target);
          controls.update();
        }
      }
      camera.updateProjectionMatrix();
      renderer.setSize(cachedW, cachedH);
      requestRender();
    });
    resizeObserver.observe(container);

    // Initialize initial level (`building` by default) & lighting
    configureControlsForLevel(viewLevelRef.current, false);
    applyBuildingStateRef.current();
    applyLightingRef.current(lightingTRef.current);
    setWebglReady(true);
    requestRender();

    return () => {
      disposed = true;
      window.clearTimeout(floorTransitionTimer);
      applyLightingRef.current = null;
      applyHighlightsRef.current = null;
      applyBuildingStateRef.current = null;
      syncViewModeRef.current = null;
      stepOrbitRef.current = null;
      resetCameraRef.current = null;
      enterBuildingFloorRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      groundMesh.geometry.dispose();
      groundMat.dispose();
      building.dispose();
      apartment.dispose();
      envTarget.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  function handleCycleRoom(delta: number) {
    if (!activeRoom) return;
    const idx = LUMINA_A1_SIMULATOR_ROOMS.findIndex((r) => r.id === activeRoom.id);
    if (idx === -1) return;
    const nextIdx =
      (idx + delta + LUMINA_A1_SIMULATOR_ROOMS.length) % LUMINA_A1_SIMULATOR_ROOMS.length;
    setActiveRoom(LUMINA_A1_SIMULATOR_ROOMS[nextIdx]);
  }

  return (
    <section
      id="simulator"
      aria-label="THE LUMINA — Hierarchical 3D Residence Explorer"
      data-simulator-ready={webglReady ? 'true' : 'false'}
      data-view-level={viewLevel}
      data-lighting-preset={lightingState.nearestPresetId}
      data-selected-floor={selectedFloor}
      data-hovered-building-floor={hoveredBuildingFloorId ?? ''}
      data-camera-yaw={cameraTelemetry.yaw}
      data-camera-dist={cameraTelemetry.dist}
      className="scroll-mt-20 overflow-x-hidden border-b border-[#231F20]/12 bg-[#EAE7E1]"
    >
      <div className="relative mx-auto max-w-[1440px]">
        <div
          ref={viewportRef}
          data-testid="lumina-3d-viewport"
          className="relative h-[560px] w-full overflow-hidden sm:h-[640px] lg:h-[700px]"
        >
          {webglFailed && (
            <div className="flex h-full w-full items-center justify-center bg-[#F2EFE9] px-6 text-center text-[#231F20]">
              <p className="max-w-md text-base font-medium">
                3D interactive view requires WebGL support. Use the floor plan explorer below to
                inspect every residence configuration in THE LUMINA.
              </p>
            </div>
          )}

          {!webglFailed && viewLevel === 'building' && buildingImageFailed && (
            <div
              data-testid="building-render-error"
              className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#1B2336] px-6 text-center text-white"
            >
              <p className="max-w-md text-base font-medium text-white/90">
                Unable to load THE LUMINA exterior concept render. You can still launch the
                interactive Floor 04 Lumina A(1) 3D apartment cutaway directly.
              </p>
              <button
                type="button"
                onClick={() => enterBuildingFloorRef.current?.('04')}
                className="bg-[#ED1C2E] px-4 py-2 text-sm font-bold tracking-wide text-white uppercase hover:bg-[#C81424]"
              >
                Explore Floor 04 · A(1) 3D
              </button>
            </div>
          )}

          {/* Unified Top Architectural HUD */}
          <div className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 z-10 flex flex-col gap-1.5 sm:top-4 sm:right-5 sm:left-5 sm:gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="pointer-events-auto min-w-0 flex-1 border border-[#231F20]/15 bg-white px-2.5 py-1.5 text-[#231F20] shadow-sm sm:flex-none sm:px-4 sm:py-2.5">
                <p
                  data-testid="residence-breadcrumb"
                  className="truncate text-[10px] font-semibold tracking-[0.12em] text-[#176D68] uppercase sm:text-[12px] sm:tracking-[0.14em]"
                >
                  {viewLevel === 'building'
                    ? 'RESIDENCE · THE LUMINA TOWER'
                    : `RESIDENCE → FLOOR ${selectedFloor} → LUMINA A(1)`}
                </p>
                <h2 className="mt-0.5 truncate font-serif text-base font-bold tracking-tight text-[#231F20] sm:text-2xl">
                  {viewLevel === 'building'
                    ? 'THE LUMINA — Interactive Tower'
                    : `THE LUMINA — A(1) · Floor ${selectedFloor}`}
                </h2>
                <p className="mt-0.5 hidden text-[12px] font-medium text-[#44403C] sm:block sm:text-[13px]">
                  {viewLevel === 'building'
                    ? 'Hover any floor on THE LUMINA exterior and click Floors 04–12 to explore Lumina A(1)'
                    : '3 BHK · 1,141 sq. ft. Carpet · Click any room marker (01–15) to step inside'}
                </p>
              </div>

              {/* Floor Selector inside Apartment Mode (Floors 04–12) */}
              {viewLevel === 'apartment' && (
                <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 border border-[#231F20]/15 bg-white px-2.5 py-1.5 shadow-sm sm:gap-2 sm:px-3.5 sm:py-2">
                  <label
                    htmlFor="simulator-floor-select"
                    className="text-[11px] font-semibold tracking-wide text-[#44403C] uppercase sm:text-[13px]"
                  >
                    Floor
                  </label>
                  <select
                    id="simulator-floor-select"
                    value={selectedFloor}
                    onChange={(e) => onSelectFloor(e.target.value as LuminaA1FloorCode)}
                    className="min-h-[30px] border border-[#231F20]/20 bg-[#F2EFE9] px-1.5 py-0.5 text-[12px] font-bold text-[#231F20] tabular-nums focus-visible:outline-2 focus-visible:outline-[#176D68] sm:min-h-[34px] sm:px-2.5 sm:py-1 sm:text-[14px]"
                  >
                    {LUMINA_A1_FLOORS.map((floor) => (
                      <option key={floor} value={floor}>
                        {floor}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Hierarchical + Camera Controls Bar */}
            <div className="pointer-events-auto flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {viewLevel === 'apartment' && (
                <button
                  type="button"
                  data-testid="return-to-building-btn"
                  aria-label="Return to Building"
                  onClick={handleReturnToBuilding}
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 bg-[#231F20] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-[#ED1C2E] sm:min-h-[38px] sm:px-3.5 sm:py-1.5 sm:text-[13px]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sm:hidden">Building</span>
                  <span className="hidden sm:inline">Return to Building</span>
                </button>
              )}

              {viewLevel === 'apartment' && (
                <>
                  <button
                    type="button"
                    onClick={() => stepOrbitRef.current?.(-Math.PI / 6, 1)}
                    aria-label="Rotate 3D view left"
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1 border border-[#231F20]/15 bg-white px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-[#231F20] shadow-sm transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:min-h-[38px] sm:px-2.5 sm:py-1.5 sm:text-[13px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Rotate L</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => stepOrbitRef.current?.(Math.PI / 6, 1)}
                    aria-label="Rotate 3D view right"
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1 border border-[#231F20]/15 bg-white px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-[#231F20] shadow-sm transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:min-h-[38px] sm:px-2.5 sm:py-1.5 sm:text-[13px]"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Rotate R</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => stepOrbitRef.current?.(0, 0.82)}
                aria-label="Zoom in 3D view"
                className="inline-flex min-h-[32px] shrink-0 items-center gap-1 border border-[#231F20]/15 bg-white px-2 py-1 text-[11px] font-semibold text-[#231F20] shadow-sm transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:min-h-[38px] sm:px-2.5 sm:py-1.5 sm:text-[13px]"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => stepOrbitRef.current?.(0, 1.22)}
                aria-label="Zoom out 3D view"
                className="inline-flex min-h-[32px] shrink-0 items-center gap-1 border border-[#231F20]/15 bg-white px-2 py-1 text-[11px] font-semibold text-[#231F20] shadow-sm transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:min-h-[38px] sm:px-2.5 sm:py-1.5 sm:text-[13px]"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => resetCameraRef.current?.()}
                className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 border border-[#231F20]/15 bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#231F20] shadow-sm transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:min-h-[38px] sm:px-3 sm:py-1.5 sm:text-[13px]"
              >
                <span>Reset View</span>
              </button>

              {viewLevel === 'apartment' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowMarkers((prev) => !prev)}
                    aria-pressed={showMarkers}
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 border border-[#231F20]/15 bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#231F20] shadow-sm transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:min-h-[38px] sm:px-3 sm:py-1.5 sm:text-[13px]"
                  >
                    {showMarkers ? (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{showMarkers ? 'Hide Numbers' : 'Show Numbers'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="view-technical-plan-btn"
                    aria-label="VIEW TECHNICAL PLAN"
                    onClick={onViewTechnicalPlan}
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 border border-[#231F20]/15 bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#231F20] shadow-sm transition-colors hover:border-[#176D68] hover:text-[#176D68] sm:min-h-[38px] sm:px-3 sm:py-1.5 sm:text-[13px]"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sm:hidden">Tech Plan</span>
                    <span className="hidden sm:inline">VIEW TECHNICAL PLAN</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 3D-Anchored Hover Floor Label (Building Mode only — never independent floating floor buttons) */}
          {viewLevel === 'building' && !webglFailed && (
            <div
              ref={buildingHoverBadgeRef}
              data-testid="building-floor-hover-badge"
              className="pointer-events-auto absolute top-0 left-0 z-20 border border-[#ED1C2E] bg-[#231F20] px-3.5 py-2.5 text-white shadow-xl transition-opacity duration-100"
              style={{ opacity: 0, transform: 'translate3d(-9999px, -9999px, 0)' }}
            >
              {activeHoveredFloorSpec && (
                <div className="min-w-[210px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold tracking-wide text-[#C5A36A] uppercase">
                      {activeHoveredFloorSpec.label}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        activeHoveredFloorSpec.hasLuminaA1Cutaway
                          ? 'bg-[#ED1C2E] text-white'
                          : 'bg-white/15 text-white'
                      }`}
                    >
                      {activeHoveredFloorSpec.hasLuminaA1Cutaway ? '3D Interior' : 'Floor Specs'}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-medium text-white/90">
                    {activeHoveredFloorSpec.configurationsSummary}
                  </p>
                  <button
                    type="button"
                    data-testid="badge-explore-floor-btn"
                    onClick={() => enterBuildingFloorRef.current?.(activeHoveredFloorSpec.id)}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1 bg-[#ED1C2E] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white uppercase transition-colors hover:bg-[#C81424]"
                  >
                    <span>Explore Floor {activeHoveredFloorSpec.shortCode} →</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Floor Transition Status Banner (smooth entry into selected A(1) floor) */}
          {viewLevel === 'building' && isTransitioningFloor && (
            <div className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 border border-[#ED1C2E] bg-[#231F20] px-5 py-3 text-center text-white shadow-xl">
              <p className="text-[12px] font-semibold tracking-[0.14em] text-[#C5A36A] uppercase">
                Entering Floor {selectedFloor}
              </p>
              <p className="mt-0.5 font-serif text-lg font-bold">THE LUMINA — A(1) 3D Cutaway</p>
            </div>
          )}

          {/* Documented Non-A(1) Floor Info Card (Ground, Basement, Floors 01–03, Terrace) */}
          {viewLevel === 'building' && nonA1LevelSpec && (
            <div
              data-testid="building-level-drawer"
              className="absolute right-4 bottom-24 z-20 w-[calc(100%-2rem)] max-w-sm border border-[#C5A36A] bg-white p-5 text-[#231F20] shadow-xl sm:right-6 sm:bottom-28"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#176D68] uppercase">
                    Documented Building Level
                  </p>
                  <h3 className="mt-0.5 font-serif text-xl font-bold text-[#231F20]">
                    {nonA1LevelSpec.label}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close level details"
                  onClick={() => {
                    setNonA1LevelSheetId(null);
                    setIsolateSelectedFloor(false);
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center border border-[#231F20]/15 text-[#231F20] hover:bg-[#F2EFE9]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-2 text-[14px] font-semibold text-[#231F20]">
                {nonA1LevelSpec.configurationsSummary}
              </p>
              <p className="mt-1 text-[13px] font-medium leading-relaxed text-[#44403C]">
                {nonA1LevelSpec.keySpacesSummary}
              </p>
              <p className="mt-2.5 border-l-2 border-[#C5A36A] pl-2.5 text-[12px] font-medium text-[#44403C]">
                3D interior walkthrough is showcased for THE LUMINA — A(1) on Floors 04–12.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={nonA1LevelSpec.planPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 border border-[#231F20]/20 bg-[#231F20] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#176D68]"
                >
                  <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download PDF Plan</span>
                </a>
              </div>
            </div>
          )}

          {/* 15 Projected Numbered Room Markers (01..15) in Apartment Cutaway Mode */}
          {viewLevel === 'apartment' && showMarkers && !webglFailed && (
            <div
              data-testid="simulator-room-markers"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
            >
              {LUMINA_A1_SIMULATOR_ROOMS.map((room) => {
                const isSelected = activeRoom?.id === room.id;
                const isHovered = hoveredRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    ref={(el) => {
                      if (el) markerRefs.current.set(room.id, el);
                      else markerRefs.current.delete(room.id);
                    }}
                    type="button"
                    data-testid={`sim-marker-${room.number}`}
                    aria-label={`${room.number} ${room.name} (${room.dimensionsLabel})`}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredRoomId(room.id)}
                    onMouseLeave={() =>
                      setHoveredRoomId((prev) => (prev === room.id ? null : prev))
                    }
                    onClick={() => handleOpenRoom(room)}
                    className={`group pointer-events-auto absolute top-0 left-0 flex h-8 w-8 items-center justify-center rounded-full border-2 text-[12px] font-bold tabular-nums shadow-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ED1C2E] sm:h-9 sm:w-9 sm:text-[13px] ${
                      isSelected || isHovered
                        ? 'z-20 scale-110 border-white bg-[#ED1C2E] text-white'
                        : 'border-white/90 bg-[#231F20]/90 text-white hover:border-white hover:bg-[#ED1C2E]'
                    }`}
                    style={{
                      opacity: 0,
                      pointerEvents: 'none',
                      transform: 'translate3d(-9999px, -9999px, 0)',
                    }}
                  >
                    <span>{room.number}</span>
                    <span
                      className={`pointer-events-none absolute bottom-full mb-1.5 whitespace-nowrap border border-white/15 bg-[#231F20] px-2 py-0.5 text-[12px] font-semibold text-white shadow transition-opacity ${
                        isHovered || isSelected
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                      }`}
                    >
                      {room.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom-Center Day-to-Night Real-Time Lighting Slider (Apartment Cutaway Mode) */}
          {viewLevel === 'apartment' && (
            <div className="pointer-events-none absolute right-2.5 bottom-3 left-2.5 z-10 flex justify-center sm:right-4 sm:bottom-5 sm:left-4">
              <div className="pointer-events-auto flex w-full max-w-xl flex-col gap-2 border border-[#231F20]/15 bg-[#FFFFFF]/95 px-3 py-2.5 text-[#231F20] shadow-md sm:px-4 sm:py-3">
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold text-[#231F20] sm:text-[13px]">
                    {lightingState.nearestPresetId === 'morning' && (
                      <Sunrise className="h-4 w-4 text-[#C5A36A]" aria-hidden="true" />
                    )}
                    {lightingState.nearestPresetId === 'daylight' && (
                      <Sun className="h-4 w-4 text-[#C5A36A]" aria-hidden="true" />
                    )}
                    {lightingState.nearestPresetId === 'sunset' && (
                      <Sunset className="h-4 w-4 text-[#ED1C2E]" aria-hidden="true" />
                    )}
                    {lightingState.nearestPresetId === 'night' && (
                      <Moon className="h-4 w-4 text-[#176D68]" aria-hidden="true" />
                    )}
                    <span>Lighting · {lightingState.nearestPresetLabel}</span>
                  </div>

                  <div
                    role="group"
                    aria-label="Lighting presets"
                    className="grid grid-cols-4 gap-1 sm:flex sm:items-center"
                  >
                    {LIGHTING_PRESET_STOPS.map((preset) => {
                      const isCurrent = lightingState.nearestPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onChangeLightingT(preset.t)}
                          aria-pressed={isCurrent}
                          className={`px-2 py-1 text-center text-[11px] font-semibold transition-colors sm:text-[12px] ${
                            isCurrent
                              ? 'bg-[#231F20] text-white'
                              : 'text-[#44403C] hover:bg-[#F2EFE9] hover:text-[#231F20]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <label htmlFor="day-night-slider" className="sr-only">
                    Day to night lighting time
                  </label>
                  <input
                    id="day-night-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(lightingT * 100)}
                    onChange={(e) => onChangeLightingT(Number(e.target.value) / 100)}
                    className="h-2 w-full cursor-pointer accent-[#ED1C2E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Fallback Preview Overlay if any room lacks 3D */}
          {activeRoom && (
            <LuminaRoomPreviewOverlay
              room={activeRoom}
              selectedFloor={selectedFloor}
              totalRooms={LUMINA_A1_SIMULATOR_ROOMS.length}
              onClose={() => setActiveRoom(null)}
              onPrevious={() => handleCycleRoom(-1)}
              onNext={() => handleCycleRoom(1)}
              onBookViewing={(room, floor) => {
                setActiveRoom(null);
                onBookViewing(room, floor);
              }}
              onOpenIn2DPlanner={(roomId) => {
                setActiveRoom(null);
                onOpenIn2DPlanner(roomId);
              }}
            />
          )}
        </div>

        {/* Bottom Contextual Directory Strip (Apartment mode only) */}
        {viewLevel === 'apartment' && (
          <div className="border-t border-[#231F20]/10 bg-white px-4 py-3 sm:px-6">
            <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible sm:pb-0">
              {LUMINA_A1_SIMULATOR_ROOMS.map((room) => {
                const isSelected = activeRoom?.id === room.id;
                const isInteractive3D = hasInteractive3DRoom(room.id);
                return (
                  <button
                    key={room.id}
                    type="button"
                    onMouseEnter={() => setHoveredRoomId(room.id)}
                    onMouseLeave={() =>
                      setHoveredRoomId((prev) => (prev === room.id ? null : prev))
                    }
                    onClick={() => handleOpenRoom(room)}
                    className={`inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#ED1C2E] bg-[#ED1C2E] text-white'
                        : 'border-[#231F20]/12 bg-[#F2EFE9]/60 text-[#231F20] hover:border-[#176D68] hover:bg-white'
                    }`}
                  >
                    <span
                      className={`tabular-nums ${
                        isSelected ? 'text-white' : 'text-[#ED1C2E]'
                      }`}
                    >
                      {room.number}
                    </span>
                    <span>{room.name}</span>
                    {isInteractive3D && (
                      <span className="border border-[#176D68]/30 bg-[#176D68] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                        3D
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
