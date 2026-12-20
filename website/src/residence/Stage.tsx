import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Plus, Minus, RotateCcw, RotateCw, Compass } from 'lucide-react';
import { evaluateDayNightLighting } from '../data/lumina3DArchitecture';
import { Library, release, createDollhouseMaterialPalette, type Palette } from './assets';
import { buildTower } from './tower';
import { loadSite } from './landscape';
import { buildCutaway, localEye } from './cutaway';
import { byLevel, centre, type Drawing, type Level, type Space, type Rect } from './plan';

export interface Pin {
  id: string;
  name: string;
  code: string;
  rect?: Rect;
  level?: Level;
}
interface Props {
  plan?: Drawing;
  room?: Space;
  light: number;
  pins: Pin[];
  level: Level;
  highlighted?: Level;
  active?: string;
  chooseLevel: (level: Level) => void;
  hoverLevel: (level?: Level) => void;
  pick: (pin: Pin) => void;
  hover: (pin?: Pin) => void;
}
type CameraAction = 'in' | 'out' | 'rotate' | 'reset';
interface SceneAPI {
  draw: (plan: Drawing | undefined, room: Space | undefined) => void;
  action: (a: CameraAction) => void;
  update: () => void;
  dispose: () => void;
}
function createScene(
  host: HTMLDivElement,
  read: () => Props,
  status: (text: string) => void,
  bearing: HTMLSpanElement | null,
): SceneAPI {
  const canvas = document.createElement('canvas');
  const small = matchMedia('(pointer:coarse)').matches || window.innerWidth < 760;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !small,
    alpha: true,
    powerPreference: small ? 'low-power' : 'high-performance',
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  canvas.setAttribute('aria-label', read().room ? 'Interior camera' : 'Interactive 3D model');
  canvas.tabIndex = 0;
  host.prepend(canvas);
  const lib = new Library(),
    scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.035, 420);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.12;
  orbit.zoomSpeed = 0.73;
  orbit.rotateSpeed = 0.57;
  orbit.enablePan = true;
  const hemi = new T.HemisphereLight(0xffeee1, 0xdbaf96, 1.2);
  const sun = new T.DirectionalLight(0xffddaf, 2.32);
  const fill = new T.DirectionalLight(0xffe1bb, 0.73);
  fill.position.set(-4, 4, -9);
  const lamp = new T.PointLight(0xffcf96, 0, 8, 1.8);
  sun.castShadow = !small;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.021;
  scene.add(hemi, sun, fill, lamp);
  const sky = read().room
    ? new T.TextureLoader().load(
        `${import.meta.env.BASE_URL}assets/lumina/tour/horizon.webp`,
        () => {
          if (!dead) invalidate();
          else sky?.dispose();
        },
        undefined,
        () => {
          if (!dead) {
            skyFailed = true;
            scene.background = null;
            invalidate();
            status('The environment texture failed to load.');
          }
        },
      )
    : null;
  if (sky) {
    sky.colorSpace = T.SRGBColorSpace;
    sky.mapping = T.EquirectangularReflectionMapping;
  }
  let skyFailed = false;
  let tower: ReturnType<typeof buildTower> | undefined, cut: ReturnType<typeof buildCutaway> | undefined;
  let plan: Drawing | undefined, room: Space | undefined, palette: Palette | undefined;
  let sequence = 0,
    dead = false,
    frame = 0,
    anim = 0,
    dirty = false,
    visible = true;
  let yaw = 0,
    pitch = 0,
    fit = 0,
    lastTime = -1;
  let transition: { start: number; end: number; from: T.Vector3; to: T.Vector3 } | undefined;
  const origin = new T.Vector3(),
    projection = new T.Vector3();
  let w = 1,
    h = 1;
  const ray = new T.Raycaster(),
    mouse = new T.Vector2();
  let streetVisible = false,
    trafficTimer = 0,
    elapsed = 0,
    lastFrame = 0;
  function invalidate() {
    if (!dead && visible && !frame) frame = requestAnimationFrame(render);
  }
  function render() {
    frame = 0;
    if (dead || !visible) return;
    if (transition) {
      const t = T.MathUtils.clamp(
        (performance.now() - transition.start) / (transition.end - transition.start),
        0,
        1,
      );
      const ease = t * t * (3 - 2 * t);
      camera.position.lerpVectors(transition.from, transition.to, ease);
      if (t === 1) transition = undefined;
      else invalidate();
    }
    if (room) {
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      if (bearing) bearing.textContent = Math.round(((((-yaw * 180) / Math.PI) % 360) + 360) % 360) + '°';
    } else if (orbit.update()) invalidate();
    camera.updateMatrixWorld();
    const props = read();
    const positions: Array<[number, number]> = [];
    const pins = host.querySelectorAll<HTMLElement>('[data-pin]');
    pins.forEach((node, i) => {
      const pin = props.pins[i];
      if (!pin) return;
      if (pin.rect && cut) {
        const [x, z] = centre(pin.rect);
        projection.set(x - cut.cx, 0.77, z - cut.cz);
      } else if (pin.level && tower) {
        const s = byLevel(pin.level);
        projection.set(0, s.centerY - tower.height / 2, 0);
        const toward = camera.position.clone().setY(0).normalize();
        projection.addScaledVector(toward, Math.min(9.9 / Math.abs(toward.x), 8 / Math.abs(toward.z)));
      } else {
        node.hidden = true;
        return;
      }
      projection.project(camera);
      const x = ((projection.x + 1) * w) / 2,
        y = ((1 - projection.y) * h) / 2;
      const selected = props.active === pin.id;
      const overlap = positions.some(([px, py]) => Math.hypot(px - x, py - y) < (small ? 31 : 29));
      node.hidden =
        projection.z > 1 || x < 12 || x > w - 12 || y < 12 || y > h - 12 || (!selected && overlap);
      if (!node.hidden) {
        node.style.left = x + 'px';
        node.style.top = y + 'px';
        positions.push([x, y]);
      }
    });
    if (dirty) {
      renderer.shadowMap.needsUpdate = true;
      dirty = false;
    }
    // Preserve demand rendering in floor and room views. Limit idle traffic
    // frames and stop scheduling them when the tower leaves the viewport.
    if (tower && streetVisible && !reduced && !anim) {
      const now = performance.now();
      if (lastFrame) elapsed += Math.min(0.16, (now - lastFrame) / 1000);
      lastFrame = now;
      if (!trafficTimer && !frame)
        trafficTimer = window.setTimeout(
          () => {
            trafficTimer = 0;
            if (tower && streetVisible) invalidate();
          },
          small ? 62 : 40,
        );
    }
    tower?.traffic(elapsed, camera);
    renderer.render(scene, camera);
  }
  function lighting() {
    const t = read().light;
    if (t === lastTime) return;
    lastTime = t;
    const state = evaluateDayNightLighting(t);
    hemi.color.set(state.hemiSkyHex).lerp(new T.Color('#fff5e4'), 0.63);
    hemi.intensity = room ? 1.19 : 1.72 - t * 0.54;
    sun.color.set('#fff5da').lerp(new T.Color('#ffb269'), t);
    sun.intensity = room ? 0.82 : 2.47 - 1.21 * t;
    sun.position.set((0.49 - t) * 46, 33 - 17 * t, 16);
    if (tower) {
      // The sunset is behind the left elevation. Preserve warm bounce on the street side.
      sun.position.set((0.49 - t) * 49, 33 - 19 * t, -20).multiplyScalar(2.8);
      fill.position.set(3, 5, 10);
    } else fill.position.set(-4, 4, -9);
    renderer.toneMappingExposure = room ? 1.08 : 1.04;
    lamp.intensity = room ? 5 + t * 7 : 0;
    tower?.light(t);
    scene.backgroundIntensity = 1.66 - 1.48 * t * t;
    dirty = true;
    invalidate();
  }
  function reset(smooth = false) {
    transition = undefined;
    camera.clearViewOffset();
    camera.aspect = w / h;
    orbit.target.copy(origin);
    if (room && cut) {
      const initial = localEye(room, cut.cx, cut.cz);
      camera.position.copy(initial.eye);
      yaw = initial.yaw;
      pitch = initial.pitch;
      camera.fov = small ? 87 : 75;
      const [x, z] = centre(room.rect);
      lamp.position.set(x - cut.cx, 2.42, z - cut.cz);
    } else {
      camera.fov = plan ? 34 : 37;
      const k = 2 * Math.tan((camera.fov * Math.PI) / 360),
        ratio = w / h;
      const target = new T.Vector3();
      if (plan && cut) {
        const top = Math.min(h * 0.225, 153),
          bottom = Math.min(111, h * 0.16);
        fit =
          Math.max(
            ((cut.width + 0.04 * cut.depth) / ratio) * 1.21,
            ((cut.depth * h) / (h - top - bottom)) * 1.045,
          ) / k;
        camera.setViewOffset(w, h, 0, -(top - bottom) / 2, w, h);
        target.set(0.012, 0.957, 0.29).normalize().multiplyScalar(fit);
        orbit.minPolarAngle = 0.015;
        orbit.maxPolarAngle = 1.434;
        orbit.minDistance = fit * 0.19;
        orbit.maxDistance = fit * 1.82;
      } else {
        // Leave room for the entrance and kerb above the fixed time control.
        fit = Math.max(65.5, 39 / ratio) / k;
        target.set(0.429, 0.232, 1).normalize().multiplyScalar(fit);
        orbit.minPolarAngle = 0.24;
        orbit.maxPolarAngle = 1.57;
        orbit.minDistance = 20;
        orbit.maxDistance = fit * 1.55;
      }
      if (smooth && !reduced) {
        const now = performance.now();
        transition = {
          start: now,
          end: now + 670,
          from: plan
            ? new T.Vector3(0.6, 0.7, 1).multiplyScalar(fit * 0.92)
            : new T.Vector3(0.09, 0.865, 0.58).multiplyScalar(fit),
          to: target,
        };
      }
      camera.position.copy(target);
      orbit.update();
    }
    camera.updateProjectionMatrix();
    invalidate();
  }
  function sizeCanvas() {
    // Keep the existing plan and room resolution. Bound the extra work on
    // high-density displays by accounting for the canvas area.
    const original = small ? 1.33 : 1.75;
    const budget = small ? 1_800_000 : 5_000_000;
    const cap =
      tower && renderer.capabilities.maxTextureSize >= 8192
        ? Math.max(original, Math.min(2.25, Math.sqrt(budget / (w * h))))
        : original;
    renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, cap));
  }
  function resize() {
    const nw = Math.max(1, host.clientWidth),
      nh = Math.max(1, host.clientHeight);
    if (w === nw && h === nh) return;
    w = nw;
    h = nh;
    sizeCanvas();
    reset();
  }
  function update() {
    const props = read();
    tower?.select(props.highlighted);
    lighting();
    invalidate();
  }
  async function draw(next?: Drawing, inside?: Space) {
    const ticket = ++sequence;
    cancelAnimationFrame(anim);
    anim = 0;
    if (cut && inside && room && next === plan) {
      room = inside;
      reset();
      invalidate();
      return;
    }
    status('loading');
    const wasTower = !!tower;
    const old = tower?.model ?? cut?.model;
    try {
      if (next) {
        const furniture = await lib.furniture(
          next.spaces.some((s) => ['living', 'lobby', 'hall', 'rec'].includes(s.style)),
        );
        if (ticket !== sequence) return;
        palette ??= createDollhouseMaterialPalette();
        const model = buildCutaway(next, furniture, palette, inside);
        cut = model;
        tower = undefined;
      } else {
        const maps = await loadSite(renderer, small);
        if (ticket !== sequence) {
          Object.values(maps).forEach((map) => map.dispose());
          return;
        }
        tower = buildTower(maps);
        cut = undefined;
      }
      if (old) {
        scene.remove(old);
        release(old);
      }
      scene.add((cut?.model ?? tower?.model)!);
      plan = next;
      room = inside;
      if (wasTower !== !!tower) sizeCanvas();
      orbit.enabled = !room;
      scene.background = room && !skyFailed ? sky : null;
      scene.fog = tower?.fog ?? null;
      // Close-up room clipping distances would cause z-fighting along the road.
      camera.near = tower ? 0.5 : 0.035;
      camera.far = tower ? 640 : 420;
      renderer.shadowMap.enabled = sun.castShadow = !!tower || !small;
      const resolution = small ? 512 : 1024;
      sun.shadow.mapSize.set(resolution, resolution);
      const half = tower ? 54 : Math.max(cut!.width, cut!.depth) * 0.78;
      Object.assign(sun.shadow.camera, {
        left: -half,
        right: half,
        top: half,
        bottom: -half,
        near: 0.1,
        far: tower ? 210 : 112,
      });
      sun.shadow.camera.updateProjectionMatrix();
      lastTime = -1;
      reset(!!old);
      update();
      status(skyFailed ? 'The environment texture failed to load.' : 'ready');
    } catch (e) {
      if (ticket === sequence) status(e instanceof Error ? e.message : 'Unable to open this model.');
    }
  }
  function action(a: CameraAction) {
    transition = undefined;
    if (a === 'reset') return reset();
    const f = a === 'in' ? 0.804 : 1.244;
    if (room) {
      if (a === 'rotate') yaw -= Math.PI / 4;
      else camera.fov = T.MathUtils.clamp(camera.fov * f, 27, 99);
      camera.updateProjectionMatrix();
    } else {
      const offset = camera.position.clone().sub(orbit.target);
      if (a === 'rotate') offset.applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 6);
      else offset.multiplyScalar(f);
      camera.position.copy(orbit.target).add(offset);
      orbit.update();
    }
    invalidate();
  }
  const touches = new Map<number, T.Vector2>();
  let start: T.Vector2 | undefined,
    moved = false;
  function hit(e: PointerEvent) {
    if (!tower || read().plan) return;
    const bounds = canvas.getBoundingClientRect();
    mouse.set((2 * (e.clientX - bounds.left)) / w - 1, 1 - (2 * (e.clientY - bounds.top)) / h);
    ray.setFromCamera(mouse, camera);
    return ray.intersectObjects(tower.targets, false)[0]?.object.userData.id as Level | undefined;
  }
  function down(e: PointerEvent) {
    transition = undefined;
    start = new T.Vector2(e.clientX, e.clientY);
    touches.set(e.pointerId, start.clone());
    moved = touches.size > 1;
    if (room) canvas.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    const p = new T.Vector2(e.clientX, e.clientY),
      last = touches.get(e.pointerId);
    if (!last) {
      if (tower && e.pointerType === 'mouse') read().hoverLevel(hit(e));
      return;
    }
    if (start && p.distanceTo(start) > 5) moved = true;
    if (room) {
      if (touches.size === 2) {
        const other = [...touches.values()].find((q) => q !== last)!;
        camera.fov = T.MathUtils.clamp(
          (camera.fov * last.distanceTo(other)) / Math.max(1, p.distanceTo(other)),
          27,
          99,
        );
        camera.updateProjectionMatrix();
      } else {
        yaw += (p.x - last.x) * 0.006;
        pitch = T.MathUtils.clamp(pitch + (p.y - last.y) * 0.006, -1.48, 1.48);
      }
      invalidate();
    }
    touches.set(e.pointerId, p);
  }
  function up(e: PointerEvent) {
    touches.delete(e.pointerId);
    if (start && !moved && e.type === 'pointerup' && tower && !read().plan) {
      const id = hit(e);
      if (id && !anim) {
        read().hoverLevel(id);
        if (reduced) {
          read().chooseLevel(id);
          return;
        }
        const selected = byLevel(id).centerY;
        const begin = performance.now();
        const lift = () => {
          if (!tower || dead) return;
          const t = Math.min(1, (performance.now() - begin) / 380);
          tower.storeys.forEach((g, key) => {
            if (byLevel(key).centerY > selected) g.position.y = g.userData.base + t * t * 71;
          });
          camera.position.lerp(orbit.target, 0.021);
          invalidate();
          if (t < 1) anim = requestAnimationFrame(lift);
          else {
            anim = 0;
            read().chooseLevel(id);
          }
        };
        lift();
      }
    }
    start = undefined;
  }
  function wheel(e: WheelEvent) {
    if (!room) return;
    e.preventDefault();
    camera.fov = T.MathUtils.clamp(camera.fov + e.deltaY * 0.051, 27, 99);
    camera.updateProjectionMatrix();
    invalidate();
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const n = e.key === 'ArrowRight' ? 1 : -1;
      if (room) yaw -= 0.18 * n;
      else
        camera.position
          .sub(orbit.target)
          .applyAxisAngle(new T.Vector3(0, 1, 0), n * 0.19)
          .add(orbit.target);
      invalidate();
    }
    if (['+', '=', '-', 'Home'].includes(e.key)) {
      e.preventDefault();
      action(e.key === 'Home' ? 'reset' : e.key === '-' ? 'out' : 'in');
    }
  }
  const abort = new AbortController(),
    opt = { signal: abort.signal };
  canvas.addEventListener('pointerdown', down, opt);
  canvas.addEventListener('pointermove', move, opt);
  canvas.addEventListener('pointerup', up, opt);
  canvas.addEventListener('pointercancel', up, opt);
  canvas.addEventListener(
    'pointerleave',
    () => {
      if (tower && !anim) read().hoverLevel();
    },
    opt,
  );
  canvas.addEventListener('wheel', wheel, { ...opt, passive: false });
  canvas.addEventListener('keydown', key, opt);
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      status('The graphics context was lost. Retry to reload this view.');
    },
    opt,
  );
  orbit.addEventListener('change', invalidate);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const io = new IntersectionObserver(
    (entries) => {
      // At the top of the page the hero just touches the viewer. Browsers
      // count that zero-area edge as intersecting, even with no street visible.
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting;
      streetVisible = entry.intersectionRatio >= 0.1;
      if (!streetVisible) lastFrame = 0;
      if (visible) invalidate();
    },
    { threshold: [0, 0.1] },
  );
  io.observe(host);
  return {
    action,
    draw,
    update,
    dispose() {
      dead = true;
      sequence++;
      cancelAnimationFrame(anim);
      cancelAnimationFrame(frame);
      clearTimeout(trafficTimer);
      io.disconnect();
      observer.disconnect();
      abort.abort();
      orbit.dispose();
      lib.dispose();
      release(scene);
      palette?.allTextures.forEach((t) => t.dispose());
      palette?.allMaterials.forEach((m) => m.dispose());
      sky?.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export default function Stage(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    heading = useRef<HTMLSpanElement>(null);
  const current = useRef(props);
  current.current = props;
  const api = useRef<SceneAPI | null>(null);
  const [state, setState] = useState('loading'),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    try {
      api.current = createScene(host.current!, () => current.current, setState, heading.current);
    } catch {
      setState('This device could not start WebGL 2. The original drawings are still available.');
    }
    return () => {
      api.current?.dispose();
      api.current = null;
    };
  }, [retry]);
  useEffect(() => {
    api.current?.draw(props.plan, props.room);
  }, [props.plan, props.room, props.level, retry]);
  useEffect(() => {
    api.current?.update();
  });
  return (
    <div
      className="tour-stage"
      data-state={state === 'ready' ? 'ready' : state === 'loading' ? 'loading' : 'error'}
    >
      <div className="tour-host" ref={host}>
        {state === 'ready' &&
          props.pins.map((p) => (
            <button
              key={p.id}
              type="button"
              data-pin={p.id}
              aria-label={p.name}
              className={'tour-pin ' + (props.active === p.id ? 'is-active' : '')}
              onClick={() => props.pick(p)}
              onPointerEnter={() => props.hover(p)}
              onPointerLeave={() => props.hover()}
              onFocus={() => props.hover(p)}
              onBlur={() => props.hover()}
            >
              {p.code}
            </button>
          ))}
      </div>
      {props.room && (
        <div className="tour-bearing">
          <Compass size={22} />
          <span ref={heading} /> · 360°
        </div>
      )}
      {state !== 'ready' ? (
        <div className="tour-status" role="status">
          {state === 'loading' ? (
            <>
              <b className="tour-spinner" />
              Preparing the 3D view
            </>
          ) : (
            <>
              {state}
              <button
                type="button"
                onClick={() => {
                  setState('loading');
                  setRetry((n) => n + 1);
                }}
              >
                Retry
              </button>
              <a href={props.plan?.pdf ?? byLevel(props.level).planPdfUrl} target="_blank" rel="noreferrer">
                Open original PDF
              </a>
            </>
          )}
        </div>
      ) : (
        <div className="tour-tools">
          {(
            [
              ['in', Plus, 'Zoom in'],
              ['out', Minus, 'Zoom out'],
              ['rotate', RotateCw, 'Rotate view'],
              ['reset', RotateCcw, 'Reset view'],
            ] as const
          ).map(([a, Icon, label]) => (
            <button
              key={a}
              type="button"
              title={label}
              aria-label={label}
              onClick={() => api.current?.action(a)}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
