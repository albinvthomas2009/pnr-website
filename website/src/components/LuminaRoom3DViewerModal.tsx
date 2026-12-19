import { useEffect, useId, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  RotateCcw,
  RotateCw,
  Sun,
  Sunrise,
  Sunset,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  findRoom3DEntry,
  LUMINA_3D_ROOM_REGISTRY,
} from '../data/lumina3DRoomRegistry';
import {
  evaluateDayNightLighting,
  LIGHTING_PRESET_STOPS,
  type LuminaA1FloorCode,
} from '../data/lumina3DArchitecture';
import {
  computeOrbitStep,
  formatRoomDimensionsLine,
} from '../three/rooms/roomArchitectureUtils';
import type { BuiltRoom3D, Room3DRegistryEntry } from '../three/rooms/types';

interface LuminaRoom3DViewerModalProps {
  roomIdOrAlias: string;
  selectedFloor: LuminaA1FloorCode;
  lightingT: number;
  onChangeLightingT: (t: number) => void;
  onSelectRoom: (roomId: string) => void;
  onClose: () => void;
  onBookViewing: (entry: Room3DRegistryEntry, floor: LuminaA1FloorCode) => void;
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

export function LuminaRoom3DViewerModal({
  roomIdOrAlias,
  selectedFloor,
  lightingT,
  onChangeLightingT,
  onSelectRoom,
  onClose,
  onBookViewing,
}: LuminaRoom3DViewerModalProps) {
  const titleId = useId();
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const entry = findRoom3DEntry(roomIdOrAlias);
  const entryIndex = entry
    ? LUMINA_3D_ROOM_REGISTRY.findIndex((r) => r.roomId === entry.roomId)
    : -1;
  const prevEntry =
    entryIndex >= 0
      ? LUMINA_3D_ROOM_REGISTRY[
          (entryIndex - 1 + LUMINA_3D_ROOM_REGISTRY.length) %
            LUMINA_3D_ROOM_REGISTRY.length
        ]
      : undefined;
  const nextEntry =
    entryIndex >= 0
      ? LUMINA_3D_ROOM_REGISTRY[(entryIndex + 1) % LUMINA_3D_ROOM_REGISTRY.length]
      : undefined;

  const [isLoadingModel, setIsLoadingModel] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewerReady, setViewerReady] = useState(false);
  const [ceilingVisible, setCeilingVisible] = useState(true);
  const [cameraYawDeg, setCameraYawDeg] = useState(0);

  const ceilingVisibleRef = useRef(ceilingVisible);
  const lightingTRef = useRef(lightingT);
  lightingTRef.current = lightingT;

  const builtRoomRef = useRef<BuiltRoom3D | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const applyLightingRef = useRef<((t: number) => void) | null>(null);
  const animateCameraToRef = useRef<
    ((pos: [number, number, number], target: [number, number, number]) => void) | null
  >(null);
  const stepOrbitRef = useRef<((deltaYawRad: number, zoomMultiplier: number) => void) | null>(
    null
  );
  const resetViewRef = useRef<(() => void) | null>(null);

  const lightingState = evaluateDayNightLighting(lightingT);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    ceilingVisibleRef.current = ceilingVisible;
    if (builtRoomRef.current) {
      builtRoomRef.current.setCeilingVisible(ceilingVisible);
      requestRenderRef.current?.();
    }
  }, [ceilingVisible]);

  useEffect(() => {
    applyLightingRef.current?.(lightingT);
  }, [lightingT]);

  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container || !entry?.loadBuilder) {
      setIsLoadingModel(false);
      setLoadError('Interactive 3D room model is not yet available for this space.');
      return;
    }

    let disposed = false;
    let roomMounted = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    setCameraYawDeg(0);

    const isSoftwareGl = detectSoftwareWebGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setIsLoadingModel(false);
      setLoadError('WebGL is unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAE7E1');
    scene.fog = new THREE.Fog('#EAE7E1', 14, 30);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.08, 45);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.screenSpacePanning = true;

    const hemiLight = new THREE.HemisphereLight('#FFFBF2', '#C5B8A5', 0.72);
    scene.add(hemiLight);

    const keySunLight = new THREE.DirectionalLight('#FFF3E0', 1.15);
    keySunLight.position.set(-2.5, 5.2, 4.4);
    if (!isSoftwareGl) {
      keySunLight.castShadow = true;
      keySunLight.shadow.mapSize.set(1024, 1024);
      keySunLight.shadow.camera.near = 0.5;
      keySunLight.shadow.camera.far = 16;
      keySunLight.shadow.camera.left = -3.8;
      keySunLight.shadow.camera.right = 3.8;
      keySunLight.shadow.camera.top = 3.8;
      keySunLight.shadow.camera.bottom = -3.8;
      keySunLight.shadow.bias = -0.0005;
      keySunLight.shadow.normalBias = 0.02;
    }
    scene.add(keySunLight);

    const fillLight = new THREE.DirectionalLight('#EAF2FA', 0.42);
    fillLight.position.set(3.5, 3.0, -3.5);
    scene.add(fillLight);

    const studioGroundMat = new THREE.MeshStandardMaterial({
      color: '#DDD7CB',
      roughness: 0.95,
      metalness: 0.0,
    });
    const studioGround = new THREE.Mesh(new THREE.CircleGeometry(14, 48), studioGroundMat);
    studioGround.rotation.x = -Math.PI / 2;
    studioGround.position.y = -0.16;
    studioGround.receiveShadow = true;
    scene.add(studioGround);

    const desiredCamPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();
    let hasCameraTransition = false;
    let lastTransitionTime = performance.now();
    let lastYawReport = 0;
    let lastReportedYawDeg = Number.NaN;

    const groundDayColor = new THREE.Color('#DDD7CB');
    const groundNightColor = new THREE.Color('#191B21');

    function applySceneLighting(t: number) {
      const state = evaluateDayNightLighting(t);
      scene.background = new THREE.Color(state.backgroundHex);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.set(state.fogHex);
      }
      hemiLight.color.set(state.hemiSkyHex);
      hemiLight.groundColor.set(state.hemiGroundHex);
      hemiLight.intensity = state.hemiIntensity * 0.72;
      keySunLight.color.set(state.sunHex);
      keySunLight.intensity = state.sunIntensity * 0.55;
      keySunLight.position.set(...state.sunPosition);
      fillLight.intensity = state.isDarkTheme ? 0.16 : 0.42;
      scene.environmentIntensity = Math.max(0.18, state.environmentIntensity * 0.65);

      const nightMix = Math.max(0, Math.min(1, (t - 0.62) / 0.38));
      studioGroundMat.color.copy(groundDayColor).lerp(groundNightColor, nightMix);

      builtRoomRef.current?.applyLighting?.(state);
      requestRender();
    }
    applyLightingRef.current = applySceneLighting;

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
      if (disposed || !roomMounted) return;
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
            const alpha = 1 - Math.exp(-8.5 * dt);
            camera.position.lerp(desiredCamPos, alpha);
            controls.target.lerp(desiredTarget, alpha);
            if (
              camera.position.distanceTo(desiredCamPos) < 0.015 &&
              controls.target.distanceTo(desiredTarget) < 0.015
            ) {
              camera.position.copy(desiredCamPos);
              controls.target.copy(desiredTarget);
              hasCameraTransition = false;
            }
          }
        }

        const dampingActive = controls.update();
        builtRoomRef.current?.updateCameraCutaway(camera.position);
        renderer.render(scene, camera);

        const yaw = Math.round(
          THREE.MathUtils.radToDeg(
            Math.atan2(
              camera.position.x - controls.target.x,
              camera.position.z - controls.target.z
            )
          )
        );
        if (yaw !== lastReportedYawDeg && (!hasCameraTransition || now - lastYawReport > 80)) {
          lastYawReport = now;
          lastReportedYawDeg = yaw;
          setCameraYawDeg(yaw);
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

    requestRenderRef.current = requestRender;

    animateCameraToRef.current = (pos, target) => {
      desiredCamPos.set(...pos);
      desiredTarget.set(...target);
      hasCameraTransition = true;
      lastTransitionTime = performance.now();
      requestRender();
    };

    stepOrbitRef.current = (deltaYawRad, zoomMultiplier) => {
      const room = builtRoomRef.current;
      const minD = room?.cameraDefaults.minDistance ?? 0.85;
      const maxD = room?.cameraDefaults.maxDistance ?? 7.8;
      const currentPos = hasCameraTransition ? desiredCamPos : camera.position;
      const currentTarget = hasCameraTransition ? desiredTarget : controls.target;

      const nextPos = computeOrbitStep(
        currentPos,
        currentTarget,
        deltaYawRad,
        zoomMultiplier,
        minD,
        maxD
      );
      animateCameraToRef.current?.(nextPos, [currentTarget.x, currentTarget.y, currentTarget.z]);
    };

    resetViewRef.current = () => {
      const room = builtRoomRef.current;
      if (!room) return;
      const aspect = Math.max(container.clientWidth, 320) / Math.max(container.clientHeight, 360);
      const scale = aspect < 1 ? Math.min(1.22, 1.0 / Math.max(aspect, 0.58)) : 1;
      camera.fov = aspect < 0.85 ? Math.min(60, room.cameraDefaults.fov + 8) : room.cameraDefaults.fov;
      camera.updateProjectionMatrix();
      const t = new THREE.Vector3(...room.cameraDefaults.target);
      const p = new THREE.Vector3(...room.cameraDefaults.position)
        .sub(t)
        .multiplyScalar(scale)
        .add(t);
      animateCameraToRef.current?.([p.x, p.y, p.z], room.cameraDefaults.target);
    };

    controls.addEventListener('start', () => {
      hasCameraTransition = false;
    });
    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const nextW = Math.max(container.clientWidth, 320);
      const nextH = Math.max(container.clientHeight, 360);
      const nextAspect = nextW / nextH;
      camera.aspect = nextAspect;
      if (builtRoomRef.current) {
        const baseFov = builtRoomRef.current.cameraDefaults.fov;
        camera.fov = nextAspect < 0.85 ? Math.min(60, baseFov + 8) : baseFov;
      }
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      requestRender();
    });
    resizeObserver.observe(container);

    setIsLoadingModel(true);
    setLoadError(null);
    setViewerReady(false);

    entry
      .loadBuilder()
      .then((buildRoom) => {
        if (disposed) return;
        const built = buildRoom(isSoftwareGl);
        builtRoomRef.current = built;
        built.setCeilingVisible(ceilingVisibleRef.current);
        scene.add(built.root);

        const curW = Math.max(container.clientWidth, 320);
        const curH = Math.max(container.clientHeight, 360);
        const aspect = curW / curH;
        const distScale = aspect < 1 ? Math.min(1.22, 1.0 / Math.max(aspect, 0.58)) : 1;
        camera.aspect = aspect;
        camera.fov = aspect < 0.85 ? Math.min(60, built.cameraDefaults.fov + 8) : built.cameraDefaults.fov;
        camera.updateProjectionMatrix();
        renderer.setSize(curW, curH);

        const targetVec = new THREE.Vector3(...built.cameraDefaults.target);
        const posVec = new THREE.Vector3(...built.cameraDefaults.position)
          .sub(targetVec)
          .multiplyScalar(distScale)
          .add(targetVec);

        camera.position.copy(posVec);
        controls.target.copy(targetVec);
        controls.minDistance = built.cameraDefaults.minDistance;
        controls.maxDistance = built.cameraDefaults.maxDistance;
        controls.update();
        built.updateCameraCutaway(camera.position);

        applySceneLighting(lightingTRef.current);

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }

        roomMounted = true;
        setIsLoadingModel(false);
        setViewerReady(true);
        requestRender();
      })
      .catch(() => {
        if (disposed) return;
        setIsLoadingModel(false);
        setLoadError('Unable to load the interactive 3D room model.');
      });

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      applyLightingRef.current = null;
      animateCameraToRef.current = null;
      stepOrbitRef.current = null;
      resetViewRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      studioGround.geometry.dispose();
      studioGroundMat.dispose();
      builtRoomRef.current?.dispose();
      builtRoomRef.current = null;
      envTarget.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [entry]);

  if (!entry) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="lumina-room-3d-viewer"
      data-room-id={entry.roomId}
      data-room-3d-ready={viewerReady ? 'true' : 'false'}
      data-ceiling-visible={ceilingVisible ? 'true' : 'false'}
      data-camera-yaw={cameraYawDeg}
      data-lighting-preset={lightingState.nearestPresetId}
      className="fixed inset-0 z-50 flex flex-col bg-[#1B1816] text-white"
    >
      {/* Clean Architectural Header & Hierarchical Breadcrumb */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/12 bg-[#231F20] px-3.5 py-2.5 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ED1C2E] text-[14px] font-bold text-white tabular-nums">
            {entry.roomNumber}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold tracking-[0.14em] text-[#C5A36A] uppercase sm:text-[12px]">
              RESIDENCE → FLOOR {selectedFloor} → LUMINA A(1) → {entry.roomNumber}
            </p>
            <h3
              id={titleId}
              className="truncate font-serif text-lg font-bold text-white sm:text-2xl"
            >
              {entry.name}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Previous / Next Room Navigation */}
          <div className="inline-flex items-center border border-white/15 bg-white/5">
            <button
              type="button"
              onClick={() => prevEntry && onSelectRoom(prevEntry.roomId)}
              aria-label={prevEntry ? `Previous room: ${prevEntry.name}` : 'Previous room'}
              data-testid="room-prev-btn"
              className="inline-flex min-h-[38px] items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-[#C5A36A]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <span className="border-x border-white/15 px-2.5 py-1 text-[12px] font-bold text-[#C5A36A] tabular-nums">
              {entry.roomNumber} / 15
            </span>
            <button
              type="button"
              onClick={() => nextEntry && onSelectRoom(nextEntry.roomId)}
              aria-label={nextEntry ? `Next room: ${nextEntry.name}` : 'Next room'}
              data-testid="room-next-btn"
              className="inline-flex min-h-[38px] items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-[#C5A36A]"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onBookViewing(entry, selectedFloor)}
            data-testid="room-book-viewing-btn"
            className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#ED1C2E] px-3.5 py-1.5 text-[12px] font-bold tracking-wide text-white uppercase transition-colors hover:bg-[#C81424] focus-visible:outline-2 focus-visible:outline-white sm:text-[13px]"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>BOOK A VIEWING</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            data-testid="return-to-apartment-btn"
            aria-label="Return to Apartment"
            className="inline-flex min-h-[38px] items-center gap-1.5 border border-white/25 bg-white/8 px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:border-white/55 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#C5A36A] sm:text-[13px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Apartment</span>
          </button>
        </div>
      </header>

      {/* Main Unobstructed 3D WebGL Room Viewport */}
      <div className="relative flex-1 overflow-hidden bg-[#E8E3D9]">
        <div
          ref={canvasHostRef}
          data-testid="room-3d-canvas-host"
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />

        {/* Compact Room Dimensions Info Overlay */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 border border-[#231F20]/15 bg-[#FFFFFF]/94 px-3 py-1.5 text-[12px] font-semibold text-[#231F20] tabular-nums shadow-sm sm:top-4 sm:left-4 sm:px-3.5 sm:py-2 sm:text-[13px]">
          <span className="text-[#176D68]">{entry.floorZoneLabel}</span>
          <span className="mx-1.5 text-[#231F20]/30">·</span>
          <span>{formatRoomDimensionsLine(entry.dimensions)}</span>
        </div>

        {/* Lazy-Loading State */}
        {isLoadingModel && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#E8E3D9] text-[#231F20]">
            <Loader2 className="h-6 w-6 animate-spin text-[#176D68]" aria-hidden="true" />
            <p className="text-[14px] font-semibold">Loading 3D geometry for {entry.name}…</p>
          </div>
        )}

        {/* Error State */}
        {loadError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F2EFE9] px-6 text-center text-[#231F20]">
            <p className="max-w-md text-base font-medium">{loadError}</p>
          </div>
        )}

        {/* Bottom Dock: Camera + Ceiling Toggle + Synced Day-to-Night Lighting */}
        <div className="pointer-events-none absolute right-2.5 bottom-3 left-2.5 z-10 flex justify-center sm:right-4 sm:bottom-5 sm:left-4">
          <div className="pointer-events-auto flex max-w-full flex-col items-center gap-2 border border-[#231F20]/18 bg-[#FFFFFF]/95 px-3 py-2.5 text-[#231F20] shadow-lg sm:px-5 sm:py-3">
            {/* Row 1: Camera & Ceiling Controls */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => stepOrbitRef.current?.(-Math.PI / 5, 1)}
                aria-label="Rotate room view left"
                className="inline-flex min-h-[36px] items-center gap-1 border border-[#231F20]/15 bg-[#F2EFE9] px-2.5 py-1 text-[12px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:bg-white hover:text-[#176D68] sm:text-[13px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotate Left</span>
              </button>

              <button
                type="button"
                onClick={() => stepOrbitRef.current?.(Math.PI / 5, 1)}
                aria-label="Rotate room view right"
                className="inline-flex min-h-[36px] items-center gap-1 border border-[#231F20]/15 bg-[#F2EFE9] px-2.5 py-1 text-[12px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:bg-white hover:text-[#176D68] sm:text-[13px]"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotate Right</span>
              </button>

              <button
                type="button"
                onClick={() => stepOrbitRef.current?.(0, 0.8)}
                aria-label="Zoom in room camera"
                className="inline-flex min-h-[36px] items-center gap-1 border border-[#231F20]/15 bg-[#F2EFE9] px-2.5 py-1 text-[12px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:bg-white hover:text-[#176D68] sm:text-[13px]"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Zoom In</span>
              </button>

              <button
                type="button"
                onClick={() => stepOrbitRef.current?.(0, 1.25)}
                aria-label="Zoom out room camera"
                className="inline-flex min-h-[36px] items-center gap-1 border border-[#231F20]/15 bg-[#F2EFE9] px-2.5 py-1 text-[12px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:bg-white hover:text-[#176D68] sm:text-[13px]"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Zoom Out</span>
              </button>

              <button
                type="button"
                onClick={() => resetViewRef.current?.()}
                className="inline-flex min-h-[36px] items-center gap-1 border border-[#231F20]/15 bg-[#F2EFE9] px-2.5 py-1 text-[12px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:bg-white hover:text-[#176D68] sm:text-[13px]"
              >
                <span>Reset View</span>
              </button>

              <button
                type="button"
                onClick={() => setCeilingVisible((prev) => !prev)}
                aria-pressed={ceilingVisible}
                data-testid="toggle-ceiling-btn"
                className={`inline-flex min-h-[36px] items-center gap-1.5 border px-2.5 py-1 text-[12px] font-semibold transition-colors sm:text-[13px] ${
                  ceilingVisible
                    ? 'border-[#176D68] bg-[#176D68] text-white'
                    : 'border-[#231F20]/20 bg-white text-[#231F20] hover:border-[#176D68]'
                }`}
              >
                {ceilingVisible ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{ceilingVisible ? 'Hide Ceiling' : 'Show Ceiling'}</span>
              </button>
            </div>

            {/* Row 2: Synced Day-to-Night Presets & Slider */}
            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[#231F20]/10 pt-2">
              <div className="flex items-center gap-1">
                {LIGHTING_PRESET_STOPS.map((stop) => {
                  const active = lightingState.nearestPresetId === stop.id;
                  const Icon =
                    stop.id === 'morning'
                      ? Sunrise
                      : stop.id === 'daylight'
                      ? Sun
                      : stop.id === 'sunset'
                      ? Sunset
                      : Moon;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() => onChangeLightingT(stop.t)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[32px] items-center gap-1 border px-2 py-1 text-[11px] font-semibold transition-colors sm:px-2.5 sm:text-[12px] ${
                        active
                          ? 'border-[#231F20] bg-[#231F20] text-white'
                          : 'border-[#231F20]/15 bg-[#F2EFE9] text-[#231F20] hover:border-[#231F20]/40'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{stop.label}</span>
                    </button>
                  );
                })}
              </div>

              <label className="hidden items-center gap-2 text-[12px] font-semibold text-[#44403C] sm:flex">
                <span>Lighting</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={lightingT}
                  onChange={(e) => onChangeLightingT(Number(e.target.value))}
                  aria-label="Room lighting time of day"
                  className="h-1.5 w-24 cursor-pointer accent-[#176D68]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
