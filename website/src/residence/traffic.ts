import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { avenue, crossStreet, blockX, blockZ } from './city';

const enum Surface {
  Trim,
  Paint,
  Glass,
  Headlight,
  Tail,
  Bulb,
  Shade,
  Beam,
  Brake,
  Pool,
  Halo,
}
type Parts = T.BufferGeometry[];
function part(parts: Parts, g: T.BufferGeometry, surface: Surface, color = 0xffffff) {
  const value = new T.Color(color);
  const count = g.getAttribute('position').count;
  const data = new T.BufferAttribute(new Float32Array(count * 4), 4);
  for (let i = 0; i < count; i++) data.setXYZW(i, value.r, value.g, value.b, surface);
  g.setAttribute('finish', data);
  parts.push(g);
}

// Loft the bonnet, cabin and rear deck from cross sections along the lane.
function body(profile: number[][], finish: Surface, parts: Parts) {
  const pos: number[] = [],
    indices: number[] = [];
  for (const [x, bottom, top, width, rim] of profile) {
    const k = pos.length / 3;
    pos.push(x, bottom, -width, x, top, -rim, x, top, rim, x, bottom, width);
    if (k)
      for (let i = 0; i < 3; i++) {
        const j = k + i;
        indices.push(j - 4, j - 3, j, j, j - 3, j + 1);
      }
  }
  const end = pos.length / 3 - 4;
  indices.push(0, 3, 2, 0, 2, 1, end, end + 1, end + 2, end, end + 2, end + 3);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  part(parts, g, finish);
}

function car() {
  const parts: Parts = [];
  body(
    [
      [-2.12, 0.35, 0.75, 0.75, 0.77],
      [-1.92, 0.21, 0.93, 0.86, 0.82],
      [-1.41, 0.2, 0.96, 0.91, 0.86],
      [1.08, 0.2, 0.89, 0.91, 0.87],
      [1.93, 0.23, 0.79, 0.84, 0.79],
      [2.14, 0.35, 0.67, 0.76, 0.74],
    ],
    Surface.Paint,
    parts,
  );
  body(
    [
      [-1.58, 0.91, 0.96, 0.81, 0.8],
      [-0.94, 0.91, 1.4, 0.84, 0.71],
      [-0.67, 0.9, 1.46, 0.84, 0.7],
      [0.31, 0.88, 1.43, 0.84, 0.69],
      [1.14, 0.86, 0.9, 0.84, 0.79],
    ],
    Surface.Glass,
    parts,
  );
  body(
    [
      [-1.01, 1.36, 1.43, 0.69, 0.68],
      [-0.72, 1.4, 1.5, 0.71, 0.68],
      [0.31, 1.4, 1.47, 0.7, 0.66],
      [0.46, 1.35, 1.4, 0.68, 0.67],
    ],
    Surface.Paint,
    parts,
  );
  part(parts, new T.BoxGeometry(0.09, 0.21, 0.92).translate(2.12, 0.49, 0), Surface.Trim, 0x181c21);
  for (const side of [-1, 1]) {
    const pillar = new T.BoxGeometry(0.084, 0.58, 0.055).rotateX(-side * 0.255);
    part(parts, pillar.translate(-0.24, 1.16, side * 0.77), Surface.Trim, 0x17212a);
    part(parts, new T.BoxGeometry(0.17, 0.11, 0.21).translate(0.69, 0.99, side * 0.9), Surface.Paint);
    part(parts, new T.BoxGeometry(0.13, 0.15, 0.41).translate(2.09, 0.64, side * 0.55), Surface.Headlight);
    part(parts, new T.BoxGeometry(0.14, 0.21, 0.42).translate(-2.075, 0.68, side * 0.57), Surface.Tail);
    for (const axle of [-1.34, 1.36]) {
      part(
        parts,
        new T.CylinderGeometry(0.336, 0.336, 0.23, 12)
          .rotateX(Math.PI / 2)
          .translate(axle, 0.34, side * 0.826),
        Surface.Trim,
        0x0b0e10,
      );
      part(
        parts,
        new T.CircleGeometry(0.212, 10).rotateY(side < 0 ? Math.PI : 0).translate(axle, 0.34, side * 0.944),
        Surface.Trim,
        0x88929d,
      );
    }
  }
  return parts;
}

function glow(parts: Parts, kind: Surface, x: number, y: number, z: number, w: number, d: number) {
  // Only the lamp halo faces the camera. The rest follow the road surface.
  const quad = new T.PlaneGeometry(w, d);
  if (kind !== Surface.Halo) quad.rotateX(-Math.PI / 2);
  part(parts, quad.translate(x, y, z), kind);
}

const vertex = /* glsl */ `
  attribute vec4 finish;
  varying vec4 paint;
  varying vec2 tex;
  varying float depth;
  uniform float time;
  void main() {
    float kind=finish.a;
    vec3 p=position;
    float dusk=smoothstep(.46,.88,time);
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    vec3 color=finish.rgb;
    if(kind==1.) color=instanceColor;
    vec4 world=modelMatrix*instanceMatrix*vec4(p,1.);
    vec3 eye=normalize(cameraPosition-world.xyz);
    vec3 sky=mix(vec3(.74,.84,.93),vec3(.34,.33,.39),dusk);
    float lit=max(dot(n,normalize(vec3(.49-time,.67-time*.38,-.408))),0.);
    color*=sky*(.38+.55*max(0.,n.y)+.62*lit);
    if(kind==2.) color=vec3(.018,.033,.041)+sky*(.032+.11*max(0.,n.y));
    if(kind==3.) color=mix(vec3(.4),vec3(4.,3.6,2.7),dusk);
    if(kind==4.) color=vec3(.44+2.7*dusk,.026,.009);
    if(kind==5.) color=vec3(1.,.65,.28)*(.4+4.*dusk);
    if(kind==1. || kind==2.) color+=vec3(.23,.19,.16)*pow(max(0.,1.-abs(dot(eye,n))),4.);
    vec4 view=viewMatrix*world;
    if(kind==10.) {
      view=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,position.y-(uv.y-.5)*3.,1.07,1.);
      view.xy+=(uv-.5)*3.;
    }
    depth=-view.z;
    gl_Position=projectionMatrix*view;
    paint=vec4(color,kind);
    tex=uv;
  }
`;
const fragment = /* glsl */ `
  varying vec4 paint;
  varying vec2 tex;
  varying float depth;
  uniform float time;
  void main() {
    float kind=paint.a;
    vec3 color=paint.rgb;
    float alpha=1.-smoothstep(184.,326.,depth);
    if(kind>5.5) {
      float r=length(2.*tex-1.);
      float falloff=max(0.,1.-r);
      float light=smoothstep(.53,.88,time);
      if(kind<6.5) {
        alpha*=.85*(1.-smoothstep(.4,1.,r));
        color=vec3(.001);
      } else {
        alpha*=light*falloff*falloff;
        color=vec3(1.,.48,.14);
        if(kind<7.5) color=vec3(.96,.85,.63);
        else if(kind<8.5) color=vec3(.88,.024,.007);
        if(kind<9.5) alpha*=kind<7.5?.62:.46;
        else alpha*=.53+.46*exp(-12.*r);
      }
    } else {
      color=mix(color,vec3(.14,.108,.103),.56*smoothstep(92.,300.,depth));
    }
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function buildTraffic(root: T.Group, roadY: number, time: { value: number }) {
  function instances(parts: Parts, count: number, soft = false) {
    const geometry = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    const material = new T.ShaderMaterial({
      uniforms: { time },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: soft,
      depthWrite: !soft,
      side: soft ? T.DoubleSide : T.FrontSide,
      forceSinglePass: true,
    });
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.position.y = roadY;
    mesh.frustumCulled = false;
    mesh.setColorAt(0, new T.Color(1, 1, 1));
    root.add(mesh);
    return mesh;
  }
  const poles: Parts = [],
    light: Parts = [];
  part(poles, new T.CylinderGeometry(0.046, 0.093, 5.5, 6).translate(0, 2.75, 0), Surface.Trim, 0x536475);
  part(poles, new T.BoxGeometry(0.1, 0.097, 1.22).translate(0, 5.46, 0.57), Surface.Trim, 0x474c5b);
  part(poles, new T.BoxGeometry(0.34, 0.11, 0.63).translate(0, 5.37, 1.07), Surface.Bulb);
  glow(light, Surface.Halo, 0, 5.37, 1.07, 3, 3);
  glow(light, Surface.Pool, 0, 0.029, 1.8, 12, 9);
  glow(light, Surface.Pool, 0, 0.142, -0.92, 9, 2.65);
  const lights: T.Matrix4[] = [];
  for (let row = -3; row <= 3; row++)
    for (let col = -3; col <= 3; col++) {
      const x = crossStreet + col * blockX,
        z = avenue + row * blockZ;
      for (const s of [-1, 1]) {
        lights.push(
          new T.Matrix4().makeRotationY(s === 1 ? Math.PI : 0).setPosition(x + 30 + s * 18, 0, z + 4 * s),
        );
        lights.push(
          new T.Matrix4().makeRotationY((-s * Math.PI) / 2).setPosition(x + 4 * s, 0, z + 29 - s * 17),
        );
      }
    }
  for (const lamps of [instances(poles, lights.length), instances(light, lights.length, true)])
    lights.forEach((m, i) => lamps.setMatrixAt(i, m));

  const paint = [0xbbbbb5, 0x252630, 0xe4ded4, 0x82868a, 0xab3f31, 0x3b536d, 0xddd8cf, 0x343b41, 0xe3ac54];
  const lanes: {
    matrix: T.Matrix4;
    north: boolean;
    side: number;
    row: number;
    start: number;
    color: T.Color;
  }[] = [];
  let seed = 715;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Left-hand traffic. Cross streets run half a block out of phase, so a
  // platoon has cleared the intersection before the other axis enters it.
  for (const north of [true, false])
    for (let row = -2; row <= 2; row++) {
      for (let col = -3; col <= 3; col++)
        for (const side of [-1, 1]) {
          for (const gap of [-1, 0, 1]) {
            if (gap && rand() < 0.23) continue;
            const matrix = new T.Matrix4().makeRotationY(
              north ? (-side * Math.PI) / 2 : side === 1 ? 0 : Math.PI,
            );
            matrix.scale(new T.Vector3(0.89 + rand() * 0.24, 0.92 + rand() * 0.24, 0.94 + rand() * 0.12));
            const start = col + side * ((north ? -0.31 : 0.19) + gap * (0.127 + rand() * 0.019));
            lanes.push({
              matrix,
              north,
              row,
              side,
              start,
              color: new T.Color(paint[Math.floor(rand() * paint.length)]),
            });
          }
        }
    }
  const spill: Parts = [];
  glow(spill, Surface.Shade, 0, 0.019, 0, 6.3, 3.16);
  glow(spill, Surface.Beam, 3.18, 0.024, 0, 6.5, 3.13);
  glow(spill, Surface.Brake, -2.03, 0.021, 0, 2.4, 2.46);
  const vehicles = instances(car(), lanes.length);
  const pools = instances(spill, lanes.length, true);
  vehicles.instanceColor!.setUsage(T.DynamicDrawUsage);
  for (const mesh of [vehicles, pools]) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Small groups along the shopfronts. Use a single draw call and share
  // the paint attribute with vehicles for a varied, muted clothing palette.
  const figure: Parts = [];
  part(
    figure,
    new T.SphereGeometry(1, 7, 5).scale(0.12, 0.15, 0.118).translate(0, 1.58, 0),
    Surface.Trim,
    0xad8063,
  );
  part(
    figure,
    new T.SphereGeometry(1, 7, 4).scale(0.125, 0.088, 0.122).translate(0, 1.675, -0.018),
    Surface.Trim,
    0x30272b,
  );
  part(
    figure,
    new T.CylinderGeometry(0.207, 0.156, 0.598, 7).scale(1, 1, 0.7).translate(0, 1.146, 0),
    Surface.Paint,
  );
  for (const s of [-1, 1]) {
    part(
      figure,
      new T.CylinderGeometry(0.068, 0.047, 0.55, 5).rotateX(s * 0.25).translate(0.206 * s, 1.146, 0.05),
      Surface.Paint,
    );
    part(
      figure,
      new T.CylinderGeometry(0.094, 0.061, 0.83, 5).rotateX(s * -0.16).translate(0.095 * s, 0.47, 0.025),
      Surface.Trim,
      0x273140,
    );
    part(
      figure,
      new T.BoxGeometry(0.118, 0.092, 0.218).translate(s * 0.095, 0.057, 0.057 + s * 0.068),
      Surface.Trim,
      0x291f1e,
    );
  }
  const walkers: T.Matrix4[] = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const x = crossStreet + i * blockX,
        z = avenue + j * blockZ;
      for (const side of [-1, 1])
        for (const facing of [true, false]) {
          for (let n = 0; n < 4; n++) {
            const offset = 6 + rand() * 44;
            const curb = side * (4.5 + rand() * 0.67);
            for (let member = 0; member < (n % 3 === 0 ? 2 : 1); member++) {
              const step = offset + member * 0.89;
              const px = x + (facing ? step : curb),
                pz = z + (facing ? curb : step);
              if (Math.abs(px) < 14 && Math.abs(pz) < 13) continue;
              const m = new T.Matrix4().makeRotationY(
                (facing ? (side * Math.PI) / 2 : side < 0 ? Math.PI : 0) + rand() - 0.5,
              );
              const size = 0.88 + rand() * 0.24;
              m.scale(new T.Vector3(size, size, size));
              walkers.push(m.setPosition(px, 0.075, pz));
            }
          }
        }
    }
  const people = instances(figure, walkers.length);
  walkers.forEach((m, i) => {
    people.setMatrixAt(i, m);
    people.setColorAt(i, new T.Color(paint[i % paint.length]));
  });
  // Cull the moving cars as a group with their headlights. The frustum
  // changes on orbit and zoom, including when reduced motion is enabled.
  const frustum = new T.Frustum(),
    view = new T.Matrix4(),
    volume = new T.Sphere(new T.Vector3(), 7.5);
  function position(elapsed: number, camera: T.Camera) {
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    let visible = 0;
    lanes.forEach(({ matrix, north, row, side, start, color }) => {
      const phase = T.MathUtils.euclideanModulo(start + (side * elapsed) / 10 + 3.5, 7) - 3.5;
      const x = north ? row * blockX + side * 1.68 : phase * blockX;
      const z = north ? phase * blockZ : row * blockZ - side * 1.68;
      volume.center.set(x + crossStreet, roadY, z + avenue);
      if (!frustum.intersectsSphere(volume)) return;
      matrix.setPosition(x + crossStreet, 0, z + avenue);
      vehicles.setColorAt(visible, color);
      vehicles.setMatrixAt(visible, matrix);
      pools.setMatrixAt(visible, matrix);
      visible++;
    });
    vehicles.count = pools.count = visible;
    vehicles.instanceColor!.needsUpdate = true;
    vehicles.instanceMatrix.needsUpdate = true;
    pools.instanceMatrix.needsUpdate = true;
  }
  return position;
}
