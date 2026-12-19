import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box, CheckCircle2, Layers, RotateCcw } from 'lucide-react';

interface Building3DExplorerProps {
  modelGlbPath: string;
  modelGlbAvailable: boolean;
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

export function Building3DExplorer({
  modelGlbPath,
  modelGlbAvailable,
}: Building3DExplorerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const [loadState, setLoadState] = useState<'standby' | 'loading' | 'ready' | 'error'>(
    modelGlbAvailable ? 'loading' : 'standby'
  );
  const [errorDetail, setErrorDetail] = useState<string>('');

  useEffect(() => {
    if (!modelGlbAvailable) {
      setLoadState('standby');
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let loadedRoot: THREE.Object3D | null = null;

    setLoadState('loading');
    setErrorDetail('');

    const isSoftwareGl = detectSoftwareWebGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F2EFE9');

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 500);
    camera.position.set(22, 16, 26);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;

    const hemiLight = new THREE.HemisphereLight(0xf6f8fc, 0xd9d2c5, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 1.8);
    keyLight.position.set(18, 28, 16);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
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
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    let defaultTarget = new THREE.Vector3(0, 0, 0);
    let defaultCameraPos = new THREE.Vector3(22, 16, 26);

    resetViewRef.current = () => {
      camera.position.copy(defaultCameraPos);
      controls.target.copy(defaultTarget);
      controls.update();
      requestRender();
    };

    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const nextW = Math.max(container.clientWidth, 320);
      const nextH = Math.max(container.clientHeight, 320);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      requestRender();
    });
    resizeObserver.observe(container);

    const loader = new GLTFLoader();
    loader.load(
      modelGlbPath,
      (gltf) => {
        if (disposed) return;
        loadedRoot = gltf.scene;
        const box = new THREE.Box3().setFromObject(loadedRoot);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        loadedRoot.position.sub(center);
        loadedRoot.position.y += size.y / 2;
        scene.add(loadedRoot);

        const maxDim = Math.max(size.x, size.y, size.z, 1);
        defaultTarget = new THREE.Vector3(0, size.y * 0.45, 0);
        defaultCameraPos = new THREE.Vector3(maxDim * 1.15, maxDim * 0.85, maxDim * 1.25);
        camera.position.copy(defaultCameraPos);
        controls.target.copy(defaultTarget);
        controls.update();

        setLoadState('ready');
        requestRender();
      },
      undefined,
      (err) => {
        if (disposed) return;
        setErrorDetail(
          err instanceof Error ? err.message : 'Unable to load architectural GLB asset.'
        );
        setLoadState('error');
      }
    );

    return () => {
      disposed = true;
      resetViewRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      if (loadedRoot) {
        loadedRoot.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((mat) => mat?.dispose());
          }
        });
      }
      envTarget.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [modelGlbAvailable, modelGlbPath]);

  if (!modelGlbAvailable) {
    return (
      <div
        data-testid="building-3d-explorer"
        className="mt-6 border border-[#C5A36A]/65 bg-white p-5"
      >
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#176D68]">
          <Layers className="h-4 w-4" aria-hidden="true" />
          <span>THE LUMINA — Tower Profile</span>
        </div>
        <p className="mt-2.5 text-[15px] font-medium leading-relaxed text-[#231F20]/85">
          Twelve residential stories set above dedicated basement and ground arrival levels,
          crowned by an open sky recreation terrace.
        </p>
        <a
          href="#simulator"
          className="mt-4 inline-flex min-h-[40px] items-center gap-2 bg-[#231F20] px-4 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-[#176D68]"
        >
          <Box className="h-4 w-4" aria-hidden="true" />
          <span>Open 3D Apartment Simulator</span>
        </a>
      </div>
    );
  }

  return (
    <div
      data-testid="building-3d-explorer"
      className="mt-6 border border-[#C5A36A]/65 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#231F20]/10 px-5 py-3.5">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#231F20]">
          <Box className="h-4 w-4 text-[#176D68]" aria-hidden="true" />
          <span>Tower 3D View</span>
        </div>

        <div className="flex items-center gap-2">
          {loadState === 'ready' && (
            <>
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#176D68]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ready</span>
              </span>
              <button
                type="button"
                onClick={() => resetViewRef.current?.()}
                className="inline-flex min-h-[32px] items-center gap-1 border border-[#231F20]/20 px-2.5 py-1 text-[13px] font-semibold text-[#231F20] transition-colors hover:border-[#176D68] hover:text-[#176D68]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset Camera</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="relative h-[320px] w-full bg-[#F2EFE9]">
        <div ref={mountRef} className="h-full w-full" />
        {loadState === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F2EFE9]/90 px-6 text-center text-sm font-medium text-[#231F20]">
            Loading architectural 3D tower model…
          </div>
        )}
        {loadState === 'error' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F2EFE9] px-6 text-center text-sm font-medium text-[#ED1C2E]">
            {errorDetail}
          </div>
        )}
      </div>
    </div>
  );
}
