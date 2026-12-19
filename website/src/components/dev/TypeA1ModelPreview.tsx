import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  AlertTriangle,
  Box,
  Camera,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Focus,
  Info,
  Layers,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  buildTypeA1Apartment,
  type ApartmentRegistryKind,
  type BuiltTypeA1Apartment,
  type TypeA1ApartmentRegistryItem,
} from '../../three/lumina-models/buildTypeA1Apartment';
import {
  LIVING_ROOM_FURNITURE_MANIFEST,
  loadLivingRoomGlbFurniture,
} from '../../three/lumina-models/buildRoomFurnishings';
import type { VerificationStatus } from '../../three/lumina-models/floorPlans/typeA1Plan';

type CameraPresetKey = 'isometric' | 'top' | 'living' | 'kitchen';
type FilterKind = 'all' | ApartmentRegistryKind;

interface CameraPreset {
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<CameraPresetKey, CameraPreset> = {
  isometric: {
    label: 'Isometric Cutaway',
    position: [11.2, 11.4, 13.4],
    target: [0, 0.7, 0],
  },
  top: {
    label: 'Top Plan',
    position: [0, 22.8, 0.01],
    target: [0, 0.2, 0],
  },
  living: {
    label: 'Living / Balcony',
    position: [-3.8, 8.4, -2.8],
    target: [-0.3, 0.45, 2.1],
  },
  kitchen: {
    label: 'Kitchen / Spine',
    position: [8.4, 6.6, -8.2],
    target: [2.2, 0.9, -2.1],
  },
};

const STATUS_BADGE: Record<VerificationStatus, { label: string; classes: string }> = {
  'verified-from-drawing': {
    label: 'Verified from Drawing',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'verified-symbol-on-drawing': {
    label: 'Symbol Verified on CAD',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  'provisional-scaled-from-cad': {
    label: 'Provisional · CAD Scaled',
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  'provisional-assumption': {
    label: 'Provisional Assumption',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  'provisional-requires-verification': {
    label: 'Requires Verification',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

function probeSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoft = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(rendererStr);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

interface GeometryStats {
  meshes: number;
  vertices: number;
  triangles: number;
  namedRooms: number;
  walls: number;
  openings: number;
  details: number;
}

function computeSceneGeometryStats(built: BuiltTypeA1Apartment): GeometryStats {
  let meshes = 0;
  let vertices = 0;
  let triangles = 0;

  built.group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      meshes += 1;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      if (pos) {
        vertices += pos.count;
      }
      if (geo.index) {
        triangles += geo.index.count / 3;
      } else if (pos) {
        triangles += pos.count / 3;
      }
    }
  });

  return {
    meshes,
    vertices,
    triangles: Math.round(triangles),
    namedRooms: built.roomsGroup.children.length,
    walls: built.wallsGroup.children.length,
    openings: built.openingsGroup.children.length,
    details: built.detailsGroup.children.length,
  };
}

export default function TypeA1ModelPreview() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  // Scene controller refs isolated outside React render loop
  const sceneCtxRef = useRef<{
    built: BuiltTypeA1Apartment;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    grid: THREE.GridHelper;
    selectionBox: THREE.Box3Helper;
    highlightedMesh: THREE.Mesh | null;
    originalMaterial: THREE.Material | THREE.Material[] | null;
    requestRender: () => void;
    applyPreset: (key: CameraPresetKey) => void;
    focusObject: (obj: THREE.Object3D) => void;
    selectItemById: (id: string | null) => void;
  } | null>(null);

  const [items, setItems] = useState<TypeA1ApartmentRegistryItem[]>([]);
  const [unresolvedNotes, setUnresolvedNotes] = useState<string[]>([]);
  const [stats, setStats] = useState<GeometryStats>({
    meshes: 0,
    vertices: 0,
    triangles: 0,
    namedRooms: 15,
    walls: 26,
    openings: 20,
    details: 2,
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('isometric');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [notesOpen, setNotesOpen] = useState<boolean>(false);
  const [filterKind, setFilterKind] = useState<FilterKind>('room');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [layers, setLayers] = useState({
    rooms: true,
    walls: true,
    openings: true,
    details: true,
    furniture: true,
    ceiling: false,
    provisionalBalconies: true,
    grid: true,
  });

  const [exportState, setExportState] = useState<{
    status: 'idle' | 'exporting' | 'verifying' | 'done' | 'error';
    bytes?: number;
    reloadedMeshes?: number;
    message?: string;
  }>({ status: 'idle' });

  const [glbFurnitureState, setGlbFurnitureState] = useState<{
    status: 'loading' | 'ready' | 'error';
    mountedIds: string[];
    errorMessage?: string;
  }>({ status: 'loading', mountedIds: [] });

  const [webglError, setWebglError] = useState<string | null>(null);

  // Store latest selection handler for canvas click raycasting
  const onSelectFromCanvasRef = useRef<(id: string | null) => void>(() => {});
  onSelectFromCanvasRef.current = (id: string | null) => {
    setSelectedId(id);
    if (id) setInspectorOpen(true);
  };

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = probeSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'Unable to create WebGL renderer.');
      return;
    }

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAE6DD');
    scene.fog = new THREE.FogExp2('#EAE6DD', 0.014);

    // Studio IBL environment for PBR reflections on brass, glass, marble & frames
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    const iso = CAMERA_PRESETS.isometric;
    camera.position.set(...iso.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 2.4;
    controls.maxDistance = 38;
    controls.update();

    // Architectural studio ground disc + 1-metre grid
    const studioGroundGeo = new THREE.PlaneGeometry(72, 72);
    studioGroundGeo.rotateX(-Math.PI / 2);
    const studioGroundMat = new THREE.MeshStandardMaterial({
      color: '#DFDBD1',
      roughness: 0.94,
      metalness: 0.0,
    });
    const studioGround = new THREE.Mesh(studioGroundGeo, studioGroundMat);
    studioGround.position.y = -0.008;
    studioGround.receiveShadow = !isSoftwareGl;
    studioGround.name = 'studio_ground_plane';
    scene.add(studioGround);

    const grid = new THREE.GridHelper(24, 24, '#B3ABA0', '#CDC7BC');
    grid.position.y = -0.002;
    scene.add(grid);

    // Warm architectural daylighting rig
    const hemiLight = new THREE.HemisphereLight('#E4EFFB', '#BEA88E', 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3E0', 2.0);
    keyLight.position.set(-10, 16, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#D2E2F7', 0.56);
    fillLight.position.set(11, 8, -10);
    scene.add(fillLight);

    // Build procedural 3D Type A(1) furnished dollhouse geometry
    const built = buildTypeA1Apartment({
      includeProvisionalProjections: true,
      includeFurnishings: true,
      includeCeiling: false,
      doorOpenAngleDeg: 48,
      castShadows: !isSoftwareGl,
      receiveShadows: !isSoftwareGl,
    });
    scene.add(built.group);

    // Compute live geometry statistics (meshes, vertices, triangles, named rooms)
    const computedStats = computeSceneGeometryStats(built);

    // Selection bounding-box helper (excluded from exported built.group)
    const selectionBox = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color('#D97706'));
    selectionBox.visible = false;
    scene.add(selectionBox);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Coalesced on-demand render scheduler
    let rafId = 0;
    let fenceTimer = 0;
    let needsRender = false;
    let disposed = false;

    const transition = {
      active: false,
      startPos: new THREE.Vector3(),
      endPos: new THREE.Vector3(),
      startTarget: new THREE.Vector3(),
      endTarget: new THREE.Vector3(),
      progress: 0,
    };

    const draw = () => {
      rafId = 0;
      if (disposed) return;

      let keepAnimating = false;
      if (transition.active) {
        transition.progress = Math.min(1, transition.progress + (isSoftwareGl ? 0.34 : 0.09));
        const ease = 1 - Math.pow(1 - transition.progress, 3);
        camera.position.lerpVectors(transition.startPos, transition.endPos, ease);
        controls.target.lerpVectors(transition.startTarget, transition.endTarget, ease);
        if (transition.progress >= 1) {
          transition.active = false;
        } else {
          keepAnimating = true;
        }
      }

      if (controls.enableDamping) {
        const changed = controls.update();
        if (changed) keepAnimating = true;
      } else {
        controls.update();
      }

      renderer.render(scene, camera);
      needsRender = false;

      if (keepAnimating) {
        if (isSoftwareGl) {
          fenceTimer = window.setTimeout(() => {
            if (!disposed) requestRender();
          }, 16);
        } else {
          requestRender();
        }
      }
    };

    const requestRender = () => {
      if (disposed || needsRender) return;
      needsRender = true;
      rafId = requestAnimationFrame(draw);
    };

    const cancelTransition = () => {
      transition.active = false;
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', cancelTransition);

    const startCameraTransition = (pos: THREE.Vector3, target: THREE.Vector3) => {
      if (isSoftwareGl) {
        transition.active = false;
        camera.position.copy(pos);
        controls.target.copy(target);
        controls.update();
        requestRender();
        return;
      }
      transition.startPos.copy(camera.position);
      transition.endPos.copy(pos);
      transition.startTarget.copy(controls.target);
      transition.endTarget.copy(target);
      transition.progress = 0;
      transition.active = true;
      requestRender();
    };

    const applyPreset = (key: CameraPresetKey) => {
      const preset = CAMERA_PRESETS[key];
      startCameraTransition(
        new THREE.Vector3(...preset.position),
        new THREE.Vector3(...preset.target)
      );
    };

    const focusBox = new THREE.Box3();
    const focusCenter = new THREE.Vector3();
    const focusSize = new THREE.Vector3();
    const focusObject = (obj: THREE.Object3D) => {
      obj.updateWorldMatrix(true, true);
      focusBox.setFromObject(obj);
      if (focusBox.isEmpty()) return;
      focusBox.getCenter(focusCenter);
      focusBox.getSize(focusSize);
      const radius = Math.max(focusSize.x, focusSize.y, focusSize.z, 1.5);
      const dist = Math.max(3.6, radius * 2.0);
      const offset = camera.position.clone().sub(controls.target);
      if (offset.lengthSq() < 0.01) offset.set(4, 4, 4);
      offset.normalize().multiplyScalar(dist);
      offset.y = Math.max(offset.y, dist * 0.52);
      startCameraTransition(focusCenter.clone().add(offset), focusCenter.clone());
    };

    // Selected room floor mesh emissive highlight tracker
    let highlightedMesh: THREE.Mesh | null = null;
    let originalMaterial: THREE.Material | THREE.Material[] | null = null;
    const highlightMat = new THREE.MeshStandardMaterial({
      color: '#FEF08A',
      roughness: 0.35,
      metalness: 0.02,
      emissive: '#CA8A04',
      emissiveIntensity: 0.22,
    });

    const selectBox = new THREE.Box3();
    const selectItemById = (id: string | null) => {
      // Revert previous room highlight material if any
      if (highlightedMesh && originalMaterial) {
        highlightedMesh.material = originalMaterial;
        highlightedMesh = null;
        originalMaterial = null;
      }

      if (!id) {
        selectionBox.visible = false;
        requestRender();
        return;
      }

      const item = built.registry.get(id);
      if (!item) {
        selectionBox.visible = false;
        requestRender();
        return;
      }

      item.object.updateWorldMatrix(true, true);
      selectBox.setFromObject(item.object);
      if (selectBox.isEmpty()) {
        selectionBox.visible = false;
      } else {
        selectBox.expandByScalar(0.03);
        selectionBox.box.copy(selectBox);
        selectionBox.visible = true;
      }

      // If a room is selected, apply a warm highlight to its primary floor mesh
      if (item.kind === 'room') {
        const floorMesh =
          (item.object.getObjectByName(`${item.id}_floor`) as THREE.Mesh) ||
          (item.object.getObjectByName(`${item.id}_provisional_plate`) as THREE.Mesh);
        if (floorMesh && floorMesh.isMesh) {
          highlightedMesh = floorMesh;
          originalMaterial = floorMesh.material;
          floorMesh.material = highlightMat;
        }
      }

      requestRender();
    };

    // Raycast selection on clean click (ignore drags)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const handlePointerUp = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 5) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(built.group.children, true);
      for (const hit of hits) {
        if (!hit.object.visible || hit.object.name === 'apartment_ceiling_slab') continue;
        let curr: THREE.Object3D | null = hit.object;
        while (curr && curr !== built.group) {
          const cid = curr.userData?.id as string | undefined;
          if (cid && built.registry.has(cid)) {
            onSelectFromCanvasRef.current(cid);
            return;
          }
          curr = curr.parent;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    sceneCtxRef.current = {
      built,
      scene,
      camera,
      controls,
      grid,
      selectionBox,
      highlightedMesh,
      originalMaterial,
      requestRender,
      applyPreset,
      focusObject,
      selectItemById,
    };

    // Hydrate React state with canonical metadata & geometry stats
    setItems(built.items);
    setUnresolvedNotes(built.geometryStats.unresolvedNotes);
    setStats(computedStats);

    // Load local CC0 Living Room GLB furniture assets (no remote runtime URLs)
    const abortController = new AbortController();
    void loadLivingRoomGlbFurniture(built, {
      castShadows: !isSoftwareGl,
      receiveShadows: !isSoftwareGl,
      signal: abortController.signal,
    }).then((result) => {
      if (disposed || abortController.signal.aborted) return;
      setStats(computeSceneGeometryStats(built));
      if (result.errors.length > 0) {
        setGlbFurnitureState({
          status: 'error',
          mountedIds: result.mounted.map((m) => m.id),
          errorMessage: result.errors.map((e) => `${e.id}: ${e.message}`).join('; '),
        });
      } else {
        setGlbFurnitureState({
          status: 'ready',
          mountedIds: result.mounted.map((m) => m.id),
        });
      }
      requestRender();
    });

    // Initial render of furnished dollhouse cutaway
    requestRender();

    return () => {
      disposed = true;
      abortController.abort();
      cancelAnimationFrame(rafId);
      clearTimeout(fenceTimer);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.removeEventListener('change', requestRender);
      controls.removeEventListener('start', cancelTransition);
      controls.dispose();
      built.dispose();
      studioGroundGeo.dispose();
      studioGroundMat.dispose();
      grid.dispose();
      selectionBox.dispose();
      highlightMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      sceneCtxRef.current = null;
    };
  }, []);

  // Sync layer visibility
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.built.roomsGroup.visible = layers.rooms;
    ctx.built.wallsGroup.visible = layers.walls;
    ctx.built.openingsGroup.visible = layers.openings;
    ctx.built.detailsGroup.visible = layers.details;
    ctx.built.ceilingGroup.visible = layers.ceiling;
    ctx.built.furnishingGroups.forEach((fg) => {
      fg.visible = layers.rooms && layers.furniture;
    });
    ctx.grid.visible = layers.grid;

    const b2 = ctx.built.roomsGroup.getObjectByName('room-14-balcony-2');
    const b3 = ctx.built.roomsGroup.getObjectByName('room-15-balcony-3');
    if (b2) b2.visible = layers.rooms && layers.provisionalBalconies;
    if (b3) b3.visible = layers.rooms && layers.provisionalBalconies;

    ctx.requestRender();
  }, [layers]);

  // Sync selection highlight
  useEffect(() => {
    sceneCtxRef.current?.selectItemById(selectedId);
  }, [selectedId]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterKind !== 'all' && item.kind !== filterKind) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, filterKind, searchQuery]);

  const handlePreset = (key: CameraPresetKey) => {
    setActivePreset(key);
    sceneCtxRef.current?.applyPreset(key);
  };

  const handleResetCamera = () => {
    setActivePreset('isometric');
    sceneCtxRef.current?.applyPreset('isometric');
  };

  const handleFocusSelected = () => {
    if (!selectedItem || !sceneCtxRef.current) return;
    sceneCtxRef.current.focusObject(selectedItem.object);
  };

  // GLB Export with GLTFLoader Verification
  const handleExportGlb = async () => {
    const ctx = sceneCtxRef.current;
    if (!ctx || exportState.status === 'exporting' || exportState.status === 'verifying') return;
    setExportState({ status: 'exporting', message: 'Serializing binary GLB…' });

    try {
      // 1. Export entire apartment group via GLTFExporter
      const exporter = new GLTFExporter();
      const glbBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        exporter.parse(
          ctx.built.group,
          (result) => {
            if (result instanceof ArrayBuffer) {
              resolve(result);
            } else {
              const json = JSON.stringify(result);
              resolve(new TextEncoder().encode(json).buffer);
            }
          },
          (err) => reject(err),
          { binary: true, onlyVisible: false }
        );
      });

      // 2. Reload and verify the exported GLB with GLTFLoader
      setExportState({
        status: 'verifying',
        bytes: glbBuffer.byteLength,
        message: 'Verifying GLB with GLTFLoader…',
      });

      const loader = new GLTFLoader();
      const verifiedGltf = await new Promise<{ meshCount: number }>((resolve, reject) => {
        loader.parse(
          glbBuffer.slice(0),
          '',
          (gltf) => {
            let meshCount = 0;
            gltf.scene.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) meshCount += 1;
            });
            resolve({ meshCount });
          },
          (err) => reject(err)
        );
      });

      // 3. Trigger browser download of type_a1.glb
      const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = 'type_a1.glb';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);

      setExportState({
        status: 'done',
        bytes: glbBuffer.byteLength,
        reloadedMeshes: verifiedGltf.meshCount,
        message: `Exported & verified via GLTFLoader: ${(glbBuffer.byteLength / 1024).toFixed(1)} KB · ${verifiedGltf.meshCount} meshes reloaded cleanly.`,
      });
    } catch (err) {
      setExportState({
        status: 'error',
        message: err instanceof Error ? err.message : 'GLB export or verification failed.',
      });
    }
  };

  const selectedBadge = selectedItem ? STATUS_BADGE[selectedItem.verificationStatus] : null;

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#EAE6DD] font-sans text-slate-900 select-none"
      data-dev-route="type-a1-3d"
    >
      {/* Dedicated isolated WebGL canvas mount container */}
      <div
        ref={canvasMountRef}
        data-testid="type-a1-3d-canvas"
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      {webglError && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-stone-100/95 p-6">
          <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-lg">
            <h2 className="text-base font-semibold text-rose-900">WebGL Context Unavailable</h2>
            <p className="mt-2 text-sm text-slate-600">{webglError}</p>
          </div>
        </div>
      )}

      {/* Top Studio Toolbar with Geometry Statistics */}
      <header className="pointer-events-none absolute top-4 left-4 right-4 z-20 flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-stone-300/90 bg-white/95 px-4 py-2.5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-amber-300">
              <Box className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight text-slate-900">
                  THE LUMINA · Type A(1) 3D Model Preview
                </h1>
                <span className="rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-800">
                  Dev Preview
                </span>
              </div>
              {/* Dynamic Geometry Statistics */}
              <div
                data-testid="geometry-statistics"
                className="flex items-center gap-2 text-[11px] text-slate-600"
              >
                <span className="font-medium text-slate-800">
                  {stats.namedRooms} Named Rooms
                </span>
                <span className="text-stone-300">·</span>
                <span>{stats.meshes} Meshes</span>
                <span className="text-stone-300">·</span>
                <span>{stats.vertices.toLocaleString()} Vertices</span>
                <span className="text-stone-300">·</span>
                <span>{stats.triangles.toLocaleString()} Triangles</span>
                <span className="text-stone-300">·</span>
                <span className="text-amber-800">280 cm Ceiling (Provisional)</span>
              </div>
            </div>
          </div>

          <div className="h-6 w-px bg-stone-200 hidden sm:block" />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetCamera}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Camera
            </button>

            <button
              type="button"
              onClick={() => setNotesOpen((v) => !v)}
              aria-expanded={notesOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              <Info className="h-3.5 w-3.5" />
              Assumptions ({unresolvedNotes.length})
            </button>

            <button
              type="button"
              onClick={handleExportGlb}
              disabled={exportState.status === 'exporting' || exportState.status === 'verifying'}
              data-export-status={exportState.status}
              data-export-bytes={exportState.bytes ?? 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5 text-amber-300" />
              {exportState.status === 'exporting'
                ? 'Exporting…'
                : exportState.status === 'verifying'
                  ? 'Verifying GLB…'
                  : 'Export type_a1.glb'}
            </button>
          </div>
        </div>

        {/* Toggle Inspector Drawer */}
        <button
          type="button"
          onClick={() => setInspectorOpen((v) => !v)}
          aria-expanded={inspectorOpen}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-stone-300/90 bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-stone-50"
        >
          <Layers className="h-3.5 w-3.5 text-slate-600" />
          {inspectorOpen ? 'Hide Object Inspector' : `Inspect Objects (${items.length})`}
        </button>
      </header>

      {/* Export Status / GLTFLoader Verification Toast */}
      {exportState.message && (
        <div className="pointer-events-none absolute top-20 left-4 z-30">
          <div
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3.5 shadow-md ${
              exportState.status === 'error'
                ? 'border-rose-200 bg-white text-rose-900'
                : 'border-emerald-200 bg-white text-emerald-950'
            }`}
          >
            {exportState.status === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-semibold">{exportState.message}</p>
              {exportState.status === 'done' && (
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Browser download initiated for <code>type_a1.glb</code>. (Files download locally to your computer, not the repo).
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Close export message"
              onClick={() => setExportState({ status: 'idle' })}
              className="ml-2 rounded p-0.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Explicit GLB Asset Load Failure Banner (never falls back to primitives) */}
      {glbFurnitureState.status === 'error' && (
        <div
          role="alert"
          data-testid="living-glb-load-error"
          className="pointer-events-auto absolute top-20 left-4 z-30 max-w-md rounded-xl border border-rose-300 bg-white p-3.5 text-rose-900 shadow-md"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <p className="text-xs font-semibold">
                Living Room GLB Asset Load Failure
              </p>
              <p className="mt-0.5 text-[11px] text-rose-800">
                {glbFurnitureState.errorMessage}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Provisional Modelling Notes Panel */}
      {notesOpen && (
        <section
          aria-label="Provisional Modelling Notes"
          className="pointer-events-auto absolute top-24 left-4 z-30 w-full max-w-md rounded-xl border border-amber-300 bg-white/95 p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <h2 className="text-xs font-semibold uppercase tracking-wide">
                Provisional Geometry & Architectural Notes
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close assumptions panel"
              onClick={() => setNotesOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
            {unresolvedNotes.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Right-Hand Room & Object Inspector Panel */}
      {inspectorOpen && (
        <aside
          aria-label="Room and Object Inspector"
          className="pointer-events-auto absolute top-20 right-4 bottom-20 z-20 flex w-80 flex-col rounded-xl border border-stone-300/90 bg-white/95 shadow-md sm:w-88"
        >
          {/* Selected Item Card with Highlighting Info */}
          <div className="border-b border-stone-200 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Selected 3D Element
              </span>
              {selectedItem && (
                <button
                  type="button"
                  onClick={handleFocusSelected}
                  className="inline-flex items-center gap-1 rounded border border-stone-300 bg-stone-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-stone-100"
                >
                  <Focus className="h-3 w-3" />
                  Focus
                </button>
              )}
            </div>

            {selectedItem ? (
              <div className="mt-1.5 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">{selectedItem.name}</h2>
                  <code
                    data-testid="selected-element-id"
                    className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-700"
                  >
                    {selectedItem.id}
                  </code>
                </div>
                <p className="text-xs font-medium text-slate-700">{selectedItem.dimensionsLabel}</p>
                {selectedBadge && (
                  <span
                    className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold ${selectedBadge.classes}`}
                  >
                    {selectedBadge.label}
                  </span>
                )}
                {selectedItem.kind === 'room' && selectedItem.walkableConfirmed === false && (
                  <div className="mt-1.5 rounded-lg border border-rose-200 bg-rose-50 p-2 text-[11px] leading-snug text-rose-900">
                    <strong>Provisional Non-Walkable Projection:</strong> Modeled as an exterior
                    marker plate without walk-out balcony railings. Excluded from certified RERA balcony area.
                  </div>
                )}
                {selectedItem.kind === 'room' && selectedItem.walkableConfirmed === true && (
                  <div className="flex items-center gap-1 text-[11px] text-emerald-800">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                    <span>Confirmed Architectural Space</span>
                  </div>
                )}
                {selectedItem.id === 'room-01-living' && (
                  <div
                    data-testid="living-glb-manifest-card"
                    className="mt-1.5 rounded-lg border border-stone-200 bg-stone-50 p-2 text-[11px] text-slate-700"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>CC0 GLB Furniture Assets</span>
                      <span className="text-[10px] font-normal text-slate-500">
                        {glbFurnitureState.status === 'ready'
                          ? `${glbFurnitureState.mountedIds.length} loaded`
                          : glbFurnitureState.status === 'error'
                            ? 'Error'
                            : 'Loading…'}
                      </span>
                    </div>
                    {glbFurnitureState.errorMessage ? (
                      <p className="mt-1 text-rose-700">{glbFurnitureState.errorMessage}</p>
                    ) : (
                      <ul className="mt-1 space-y-0.5 text-[10.5px] text-slate-600">
                        {LIVING_ROOM_FURNITURE_MANIFEST.assets.map((asset) => (
                          <li key={asset.id} className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium text-slate-700">{asset.name}</span>
                            <span className="shrink-0 text-slate-500">
                              {asset.author} · {asset.triangleCount.toLocaleString()} tris
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <p className="text-[11px] leading-snug text-slate-500">{selectedItem.notes}</p>
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">
                Click any room floor, wall, door, or window in the 3D cutaway to inspect and highlight it.
              </p>
            )}
          </div>

          {/* Search & Category Tabs */}
          <div className="space-y-2 border-b border-stone-200 px-3.5 py-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                aria-label="Filter 3D objects"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rooms, walls, doors…"
                className="w-full rounded-lg border border-stone-300 bg-stone-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  ['room', 'Rooms'],
                  ['wall', 'Walls'],
                  ['opening', 'Openings'],
                  ['detail', 'Details'],
                  ['all', 'All (64)'],
                ] as Array<[FilterKind, string]>
              ).map(([kindKey, label]) => (
                <button
                  key={kindKey}
                  type="button"
                  onClick={() => setFilterKind(kindKey)}
                  className={`rounded-md px-1.5 py-1 text-center text-[10.5px] font-medium whitespace-nowrap transition ${
                    filterKind === kindKey
                      ? 'bg-slate-900 text-white'
                      : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Identifiable Object List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredItems.map((item) => {
              const isSelected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${
                    isSelected
                      ? 'bg-amber-50 ring-1 ring-amber-400'
                      : 'hover:bg-stone-100/90'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-slate-900">
                        {item.name}
                      </span>
                      {item.kind === 'room' && item.walkableConfirmed === false && (
                        <span className="shrink-0 rounded bg-rose-100 px-1 py-0.5 text-[9px] font-semibold text-rose-800">
                          Prov.
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {item.id} · {item.dimensionsLabel}
                    </div>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Bottom Camera Presets & Layer Visibility Bar */}
      <footer className="pointer-events-none absolute right-4 bottom-4 left-4 z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-300/90 bg-white/95 px-3 py-2 shadow-sm">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <Camera className="h-3.5 w-3.5" />
            Views:
          </span>
          {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handlePreset(key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                activePreset === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-stone-300/90 bg-white/95 px-3 py-2 shadow-sm">
          {(
            [
              ['rooms', 'Rooms'],
              ['furniture', 'Furniture'],
              ['walls', 'Walls'],
              ['openings', 'Openings'],
              ['details', 'Details'],
              ['ceiling', 'Ceiling'],
              ['provisionalBalconies', 'Balcony 2/3 Proj.'],
              ['grid', '1m Grid'],
            ] as Array<[keyof typeof layers, string]>
          ).map(([key, label]) => {
            const active = layers[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-slate-800 bg-slate-800 text-white'
                    : 'border-stone-300 bg-stone-50 text-slate-500 hover:bg-stone-100'
                }`}
              >
                {active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {label}
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
