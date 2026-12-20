import * as T from 'three';
import { batch, block } from './assets';

const sitePath = `${import.meta.env.BASE_URL}assets/lumina/tour/site/`;

export async function loadSite(renderer: T.WebGLRenderer, small: boolean) {
  const loader = new T.TextureLoader().setPath(sitePath);
  const limited = renderer.capabilities.maxTextureSize < 8192;
  const skyName = limited ? 'sky-4k' : small ? 'horizon-8k' : 'horizon-16k';
  const anisotropy = Math.min(small ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  async function load(file: string, size?: number) {
    const tex = await loader.loadAsync(file + '.webp').catch(() => {
      throw Error(`Could not load ${file}.webp. Check your connection and retry.`);
    });
    tex.colorSpace = T.SRGBColorSpace;
    if (size) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.setScalar(1 / size);
      tex.anisotropy = anisotropy;
    }
    return tex;
  }
  const [sky, trees, turf, road, paving, contact] = await Promise.all([
    load(skyName),
    load(limited ? 'trees' : 'trees-hd'),
    load('grass_ground', 9),
    load('clean_asphalt', 4),
    load('pavement_05', 4.5),
    load('contact'),
  ]);
  sky.wrapS = T.RepeatWrapping;
  // The sky is always at infinity. Avoid mip bleeding across the two panels.
  sky.generateMipmaps = false;
  sky.minFilter = T.LinearFilter;
  contact.colorSpace = T.NoColorSpace;
  contact.channel = 1;
  return { sky, trees, turf, road, paving, contact };
}

export type SiteMaps = Awaited<ReturnType<typeof loadSite>>;

// Keep the original 28 x 25 plinth and apron. Grade meets the road at its original
// top elevation. The off-site streets and planting are illustrative surroundings.
function streets(root: T.Group, y: number, maps: SiteMaps) {
  const group = new T.Group();
  const surface = (color: string, map: T.Texture | null = null) =>
    new T.MeshStandardMaterial({ color, map, roughness: 0.89, aoMap: maps.contact });
  const pavers = surface('#c5cbd2', maps.paving);
  const kerb = surface('#a6a19a');
  const asphalt = surface('#c2e0ff', maps.road);
  const paint = surface('#c6bfae');
  block(group, pavers, 0, y - 0.15, 0, 28, 0.3, 25);
  block(group, pavers, 0, y + 0.03, 0, 24, 0.15, 22);
  block(group, pavers, 0, y - 0.025, 11.91, 27.8, 0.127, 1.15);
  const roadY = y - 0.0875;
  block(group, asphalt, 0, roadY - 0.09, 16.1, 800, 0.18, 7.2);
  block(group, asphalt, -17.6, roadY - 0.09, -193.75, 7.2, 0.18, 412.5);
  function walk(x: number, z: number, w: number, d: number) {
    block(group, pavers, x, y - 0.07, z, w, 0.18, d);
  }
  walk(0, 20.6, 800, 1.8);
  walk(207, 11.6, 386, 1.8);
  walk(-211.5, 11.6, 377, 1.8);
  walk(-13.1, -206.25, 1.8, 387.5);
  walk(-22.1, -193.75, 1.8, 412.5);
  block(group, kerb, 0, y - 0.04, 19.8, 800, 0.15, 0.2);
  block(group, kerb, -21.3, y - 0.04, -193.75, 0.2, 0.15, 412.5);
  for (let i = -75; i <= 75; i++) {
    if (i !== -5 && i !== -4) block(group, paint, i * 4.1, roadY + 0.006, 16.1, 2.52, 0.012, 0.086);
    if (i < 2) block(group, paint, -17.6, roadY + 0.006, i * 4.1, 0.086, 0.012, 2.52);
  }
  for (let i = 0; i < 9; i++) block(group, paint, -20.6 + 0.75 * i, roadY + 0.006, 10.8, 0.35, 0.012, 1.76);

  // The linear AO bake was ray traced from the tower meshes onto a 48 m
  // orthographic patch. Use world UVs independent of the tiling material UVs.
  const site = batch(group);
  for (const child of site.children) {
    const mesh = child as T.Mesh;
    mesh.castShadow = false;
    const pos = mesh.geometry.getAttribute('position');
    const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
    for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 48, 0.5 - pos.getZ(i) / 48);
    mesh.geometry.setAttribute('uv1', uv);
  }
  root.add(site);
}

// Sample the original equirectangular sky directly. No second cubemap resample,
// no projected ground in the photograph, and no translation when orbiting.
function skyDome(map: SiteMaps['sky'], haze: T.Color, time: { value: number }, grade: number) {
  // Two half panoramas stacked vertically keep 16K horizontal detail within
  // an 8192px GPU texture limit. The 4K fallback retains its full upper sky.
  const folded = map.image.height === 3072;
  const skySpan = (folded ? 1536 / 16384 : map.image.height / map.image.width) * 2 * Math.PI;
  const material = new T.ShaderMaterial({
    uniforms: {
      panorama: { value: map },
      haze: { value: haze },
      time,
      grade: { value: grade },
      folded: { value: folded },
      skySpan: { value: skySpan },
    },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform bool folded;
      uniform float skySpan;
      uniform float grade;
      uniform float time;
      uniform vec3 haze;
      varying vec3 ray;
      void main() {
        vec3 d = normalize(ray);
        float u = fract(atan(d.z, d.x) / 6.2831853 + .96);
        float elevation = asin(clamp(d.y, -1., 1.)) + atan((cameraPosition.y - grade) / 340.) + .02;
        float v = (.098175 + elevation) / skySpan;
        if (folded) {
          // Each 8190px panel has a one-texel wrap gutter on either side.
          v = (clamp(v, .5 / 1536., 1. - .5 / 1536.) + 1. - floor(u * 2.)) * .5;
          u = (1. + fract(u * 2.) * 8190.) / 8192.;
        }
        vec3 sky = texture2D(panorama, vec2(u, v)).rgb;
        float dusk = smoothstep(.48, .97, time);
        sky *= mix(vec3(.77, .94, 1.24), vec3(.84, .26, .11), dusk);
        sky *= 1. - .87 * smoothstep(.86, 1., time);
        gl_FragColor = vec4(mix(haze, sky, smoothstep(-.097, .041, elevation)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  material.addEventListener('dispose', () => map.dispose());
  const sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), material);
  sky.frustumCulled = false;
  sky.renderOrder = 2;
  return sky;
}

// One draw for the entire tree belt. Each species has three Cycles views
// (6, 39 and 76 degrees). Interpolate them as the camera rises above the crown.
function landscapeTrees(root: T.Group, y: number, maps: SiteMaps, haze: T.Color, time: { value: number }) {
  const occlusion = document.createElement('canvas');
  occlusion.width = occlusion.height = 1024;
  const ctx = occlusion.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);
  ctx.scale(4, 4);
  const canopy = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  canopy.addColorStop(0, 'rgba(0,0,0,.95)');
  canopy.addColorStop(0.15, 'rgba(0,0,0,.76)');
  canopy.addColorStop(0.61, 'rgba(0,0,0,.64)');
  canopy.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = canopy;

  const data: number[] = [];
  let seed = 3721;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hill = (x: number, z: number) =>
    T.MathUtils.smoothstep(Math.hypot(x, z), 76, 205) *
    T.MathUtils.smoothstep(Math.min(Math.abs(x + 17.6), Math.abs(z - 16.1)), 11, 41) *
    (4 + 2 * Math.sin(x * 0.068) + 2 * Math.sin(z * 0.057));
  function tree(x: number, z: number, height: number, species: number) {
    const radius = height * [0.45, 0.6, 0.33][species];
    if (z > 10.7 - radius && z < 21.5 + radius) return;
    if (z < 12.5 && x > -23 - radius && x < -12.2 + radius) return;
    data.push(x, y + hill(x, z) - 0.08, z, height, species, 0.65 + random() * 0.65, random());
    if (Math.max(Math.abs(x), Math.abs(z)) + radius * 1.4 < 128) {
      ctx.save();
      ctx.translate(x, z);
      ctx.scale(radius * 1.4, radius * 1.4);
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  }
  for (let z = -248; z <= 248; z += 8) {
    for (let x = -248; x <= 248; x += 8) {
      const px = x + random() * 7,
        pz = z + random() * 7;
      const distance = Math.hypot(px, pz);
      if (distance < 32 || distance > 245 || random() < 0.075) continue;
      const height = (7 + random() * 10) * T.MathUtils.smoothstep(distance, 8, 64);
      tree(px, pz, height, random() < 0.58 ? 1 : random() < 0.5 ? 0 : 2);
      if (distance < 98) tree(px - 3, pz + 4, height * (0.3 + random() * 0.5), 1);
    }
  }
  for (let i = 0; i < 5; i++) {
    tree(18 + random() * 2, 6 - i * 6, 5 + random() * 3, i % 2 ? 2 : 1);
    tree(12 - i * 5.3, -17 - random() * 3, 4 + random() * 2, i % 3);
    tree(-27 - random() * 2, 6 - i * 6, 7 + random() * 3, 1);
  }
  for (let i = -4; i <= 4; i++) if (Math.abs(i) > 1) tree(i * 7, 26, 5 + random() * 2, i % 2 ? 2 : 1);

  const shade = new T.CanvasTexture(occlusion);
  shade.channel = 1;
  const g = new T.PlaneGeometry(800, 800, 160, 160).rotateX(-Math.PI / 2);
  const uv = g.attributes.uv.clone();
  for (let i = 0; i < uv.count; i++) {
    const x = g.attributes.position.getX(i),
      z = g.attributes.position.getZ(i);
    uv.setXY(i, 0.5 + x / 256, 0.5 - z / 256);
    g.attributes.position.setY(i, hill(x, z));
    g.attributes.uv.setXY(i, x, -z);
  }
  g.computeVertexNormals();
  g.setAttribute('uv1', uv);
  const grass = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      map: maps.turf,
      color: '#6acc94',
      roughness: 1,
      aoMap: shade,
      aoMapIntensity: 1.18,
    }),
  );
  grass.position.y = y;
  grass.receiveShadow = true;
  root.add(grass);

  const plane = new T.PlaneGeometry();
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(plane.index);
  geometry.setAttribute('position', plane.attributes.position);
  geometry.setAttribute('uv', plane.attributes.uv);
  geometry.instanceCount = data.length / 7;
  const instances = new T.InstancedInterleavedBuffer(new Float32Array(data), 7);
  geometry.setAttribute('base', new T.InterleavedBufferAttribute(instances, 4, 0));
  geometry.setAttribute('variation', new T.InterleavedBufferAttribute(instances, 3, 4));
  const leaves = new T.ShaderMaterial({
    alphaToCoverage: true,
    uniforms: { atlas: { value: maps.trees }, haze: { value: haze }, time },
    vertexShader: `
      attribute vec4 base;
      attribute vec3 variation;
      varying vec2 tex;
      varying vec4 style;
      varying float visibility;
      void main() {
        vec3 center = base.xyz + vec3(0., .5 * base.w, 0.);
        bool shadowPass = projectionMatrix[3].w == 1.;
        vec3 look = shadowPass
          ? transpose(mat3(viewMatrix))[2] : normalize(cameraPosition - center);
        vec3 right = normalize(vec3(look.z, 0., -look.x));
        vec3 up = cross(look, right);
        // Keep the lowest selectable storey in sight at grazing orbit angles.
        float along = dot(center.xz, cameraPosition.xz) / max(dot(cameraPosition.xz, cameraPosition.xz), 1.);
        visibility = 1.;
        if (!shadowPass && along > 0. && along < 1.) {
          float offset = length(center.xz - along * cameraPosition.xz);
          float clearance = along * (cameraPosition.y - base.y) - base.w;
          visibility = max(smoothstep(10., 23., offset), smoothstep(-1., 3., clearance));
        }
        vec3 world = center + (position.x * right + position.y * up) * (base.w * 1.52);
        vec4 p = viewMatrix * vec4(world, 1.);
        gl_Position = projectionMatrix * p;
        float angle = degrees(asin(clamp(look.y, 0., 1.)));
        style = vec4(variation.xy, clamp((angle - 6.) / 34., 0., 2.), -p.z);
        tex = vec2(variation.z < .5 ? uv.x : 1. - uv.x, uv.y);
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform float time;
      uniform vec3 haze;
      varying vec2 tex;
      varying vec4 style;
      varying float visibility;
      void main() {
        vec2 uv = (clamp(tex, .003, .997) + vec2(floor(style.z), 2. - style.x)) / 3.;
        vec4 a = texture2D(atlas, uv, -.35);
        vec4 b = texture2D(atlas, uv + vec2(1./3., 0.), -.35);
        float k = smoothstep(.1, .9, fract(style.z));
        float coverage = mix(a.a, b.a, k);
        if (coverage * visibility < .32) discard;
        vec3 color = mix(a.rgb * a.a, b.rgb * b.a, k) / coverage;
        color *= style.y * mix(vec3(.71, .83, .63), vec3(.11, .13, .16), time * time);
        color *= smoothstep(.02, .72, tex.y) * .72 + .28;
        color = mix(color, haze, smoothstep(86., 388., style.w) * .82);
        gl_FragColor = vec4(color, smoothstep(.32, .57, coverage * visibility));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  leaves.addEventListener('dispose', () => maps.trees.dispose());
  const forest = new T.Mesh(geometry, leaves);
  forest.frustumCulled = false;
  // The shadow pass samples the silhouette from the sun's elevation, independent
  // of the camera. It only updates when the existing time control changes.
  const depth = new T.ShaderMaterial({
    uniforms: leaves.uniforms,
    vertexShader: leaves.vertexShader,
    fragmentShader: leaves.fragmentShader,
    colorWrite: false,
  });
  leaves.addEventListener('dispose', () => depth.dispose());
  leaves.shadowSide = T.FrontSide;
  forest.castShadow = true;
  forest.customDepthMaterial = depth;
  root.add(forest);
}

export function buildLandscape(root: T.Group, y: number, maps: SiteMaps) {
  const fog = new T.Fog(0x99aaba, 169, 440);
  const time = { value: 0 };
  streets(root, y, maps);
  landscapeTrees(root, y - 0.14, maps, fog.color, time);
  root.add(skyDome(maps.sky, fog.color, time, y));
  return {
    fog,
    light(t: number) {
      time.value = t;
      fog.color.set('#5d7883').lerp(new T.Color('#232535'), t);
    },
  };
}
