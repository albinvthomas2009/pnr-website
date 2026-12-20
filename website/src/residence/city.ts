import * as T from 'three';

// Illustrative, off-site blocks. These dimensions describe the scenery only.
// Roads line up with the kerb and crossing of the existing entrance model.
export const avenue = 16.1;
export const crossStreet = -17.6;
export const blockX = 60;
export const blockZ = 58;

export type StreetTree = (x: number, z: number, h: number, species: number) => void;
export type Footprint = (x: number, z: number, w: number, d: number) => void;

// A single instanced mesh covers the district, including projecting balconies,
// cornices, roof plant and shop canopies. Each group of parts shares a parcel.
const enum Finish {
  Apartment,
  Ribbon,
  Glass,
  Shop,
  Stone,
  Metal,
  Rail,
  Light,
  Screen,
  Beacon,
}
const storey = 3.05;

export function buildCity(
  root: T.Group,
  grade: number,
  time: { value: number },
  tree: StreetTree,
  shade: Footprint,
) {
  let seed = 5167;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const parcels: number[] = [],
    finishes: number[] = [],
    transforms: T.Matrix4[] = [];

  function building(x: number, z: number, w: number, d: number, floors: number, style: Finish) {
    const distance = Math.hypot(x, z);
    const h = storey * floors;
    const variant = rand(),
      tone = rand();
    const radius = Math.hypot(w, d) / 2 + 1;
    function part(finish: Finish, bottom: number, height: number, width = w, depth = d, dx = 0, dz = 0) {
      transforms.push(
        new T.Matrix4().makeScale(width, height, depth).setPosition(x + dx, bottom + height / 2, z + dz),
      );
      parcels.push(x, z, radius, h + 4);
      finishes.push(finish, variant, tone);
    }
    shade(x, z, w, d);
    const streetLevel = distance < 147;
    if (streetLevel) {
      part(Finish.Shop, 0, storey);
      part(Finish.Metal, storey - 0.46, 0.46, w + 0.9, d + 0.9);
      part(Finish.Light, storey - 0.52, 0.065, w + 0.84, d + 0.84);
    }
    const base = streetLevel ? storey : 0;
    part(style, base, h - base);
    part(Finish.Stone, h, 0.34, w + 0.45, d + 0.45);
    // Mechanical penthouses, secondary volumes and antennae break up the skyline.
    const roofH = 0.8 + rand() * 1.8;
    const rooftop = (rand() - 0.5) * w * 0.53;
    const plantW = 0.12 + variant * 0.29;
    part(
      variant > 0.44 ? Finish.Screen : Finish.Stone,
      h + 0.34,
      roofH,
      w * plantW,
      d * (0.16 + 0.33 * tone),
      rooftop,
    );
    if (distance < 125) {
      // Separate banks of condensers and slender rails over roof gardens.
      for (let k = 0; k < 2 + Math.floor(variant * 4); k++)
        part(Finish.Screen, h + 0.34, 0.68, 1.22, 1.5, -w * 0.36 + k * 1.7, -d * 0.32);
      for (let k = 0; k < 4; k++)
        part(Finish.Metal, h + 0.34, 0.12, 0.15, d * 0.46, w * 0.37 - k * 0.46, -d * 0.06);
      if (tone > 0.58) {
        for (let k = 0; k < 5; k++)
          part(Finish.Rail, h + 0.34, 0.46, 0.95, d * 0.22, -w * 0.34 + k * 1.14, d * 0.33);
      }
    }
    if (distance < 165) {
      if (tone <= 0.58) part(Finish.Metal, h + 0.34, 0.48, w * 0.38, d * 0.085, -rooftop, d * 0.31);
      for (const side of [-1, 1]) {
        part(Finish.Stone, h + 0.34, 0.44, w, 0.18, 0, (side * (d - 0.18)) / 2);
        part(Finish.Stone, h + 0.34, 0.44, 0.18, d, (side * (w - 0.18)) / 2);
      }
      if (style === Finish.Apartment) {
        const span = variant < 0.55 ? w * 0.92 : w * 0.51;
        for (let n = 1; n < floors; n++) {
          for (const side of [-1, 1]) {
            part(Finish.Stone, n * storey, 0.19, span, 0.91, 0, (side * (d + 0.88)) / 2);
            part(Finish.Rail, n * storey + 0.19, 0.8, span, 0.045, 0, (side * (d + 1.74)) / 2);
          }
        }
      }
    }
    if (variant > 0.59 && style !== Finish.Glass) {
      const inset = variant > 0.8 ? 1 : -1;
      part(Finish.Stone, base, h - base + 0.56, w * 0.146, d + 0.27, w * 0.393 * inset);
      if (style === Finish.Ribbon)
        part(Finish.Screen, base, h - base + 0.6, w * 0.044, d + 0.32, w * 0.4 * inset);
    }
    if (distance < 130 && style === Finish.Ribbon) {
      for (let k = 1; k < 4; k++) part(Finish.Stone, base, h - base, w + 0.14, 0.14, 0, d * (k / 4 - 0.5));
    }
    if (distance < 148 && style === Finish.Glass) {
      for (let k = 1; k < 6; k++) part(Finish.Metal, base, h - base, 0.14, d + 0.17, w * (k / 6 - 0.5));
    }
    if (floors > 8) {
      const side = variant > 0.5 ? 1 : -1;
      part(Finish.Metal, base, h - base + 0.7, 1.35, d + 0.34, side * w * 0.36);
      if (style === Finish.Glass) {
        part(Finish.Light, h - 0.25, 0.12, w + 0.09, d + 0.09);
        part(Finish.Screen, h + 0.34, 1.65, w * 0.86, d * 0.78);
      }
      if (variant > 0.7) {
        part(Finish.Stone, h + 0.33, 1.3, w * 0.73, d * 0.62);
        part(Finish.Light, h + 1.59, 0.155, w * 0.735, d * 0.625);
        part(Finish.Light, base, h - base, 0.115, d + 0.41, side * w * 0.36 + 0.68);
      }
      if (rand() < 0.32) {
        const mast = 2 + rand() * 6;
        part(Finish.Metal, h + roofH + 0.3, mast, 0.18, 0.18, rooftop);
        part(Finish.Beacon, h + roofH + mast + 0.29, 0.36, 0.36, 0.36, rooftop);
      }
    }
  }

  // Vary the frontage and building heights by block. Keep a clear view of
  // the Lumina from all sides with lower retail streets nearest the site.
  for (let j = -7; j <= 7; j++) {
    for (let i = -7; i <= 7; i++) {
      const cx = crossStreet + blockX * (i + 0.5),
        cz = avenue + blockZ * (j - 0.5);
      const r = Math.hypot(cx, cz);
      if (r > 406) continue;
      if (!i && !j) {
        building(29, -1.8, 12.2, 20.8, 3, Finish.Ribbon);
        building(23, -26.4, 22, 14, 4, Finish.Apartment);
        building(-1.7, -27.4, 15, 13, 3, Finish.Ribbon);
      } else {
        const split = r < 134 || rand() < 0.48;
        const district = rand();
        for (const u of [-1, 1]) {
          const rows = split || u === 1 ? [-1, 1] : [0];
          for (const v of rows) {
            const x = cx + u * (11 + rand() * 2.2),
              z = cz + v * (10.7 + rand() * 2.4);
            const range = Math.hypot(x, z);
            const w = 13 + rand() * 6.8,
              d = (v === 0 ? 29 : 12) + rand() * 6.8;
            const high = range > 153 && rand() < 0.09 + district * 0.28;
            const floors =
              range < 56
                ? 2 + rand() * 2.55
                : range < 98
                  ? 3 + rand() * 4
                  : range < 153
                    ? 4 + rand() * 6
                    : high
                      ? 10 + rand() * (range > 250 ? 11 : 6)
                      : 4 + rand() * 7;
            const style =
              rand() < (high ? 0.55 : 0.21) ? Finish.Glass : rand() < 0.5 ? Finish.Ribbon : Finish.Apartment;
            // Leave breathing room above the roof in the opening composition.
            const opening = z < 0 && Math.abs(x - z * 0.429) < range * 0.235;
            building(x, z, w, d, Math.floor(opening ? Math.min(floors, 8) : floors), style);
          }
        }
      }
      if (r < 196) {
        for (const k of [-1, 1]) {
          for (let n = -2; n <= 2; n++) {
            if (rand() < 0.7 && (i || j || k > 0))
              tree(cx + k * 23.9, cz + n * 9.4, 4.3 + rand() * 3.4, n % 2 ? 2 : 1);
            if (rand() < 0.76 && (i || j || k < 0))
              tree(cx + n * 9.5, cz + k * 23.2, 4 + rand() * 3.3, rand() < 0.5 ? 0 : 2);
          }
        }
      }
    }
  }

  // A transverse row of shops breaks the straight sightline at the
  // limits of the animated traffic, before the outer skyline begins.
  for (let i = -3; i <= 3; i++)
    for (const s of [-1, 1]) {
      building(crossStreet + blockX * i, s * 247, 14, 11, 4, Finish.Ribbon);
      building(s * 250, avenue + blockZ * i, 11, 14, 4, Finish.Ribbon);
    }
  // Offset the outer streets so the arterial roads meet a skyline, even
  // when the orbit camera is looking exactly down an avenue.
  for (let i = -6; i <= 6; i++)
    for (const s of [-1, 1]) {
      building(crossStreet + blockX * i, s * 402, 27, 16, 7 + Math.floor(rand() * 6), Finish.Glass);
      building(s * 402, avenue + blockZ * i, 16, 28, 6 + Math.floor(rand() * 7), Finish.Ribbon);
    }

  const geometry = new T.BoxGeometry();
  geometry.setAttribute('parcel', new T.InstancedBufferAttribute(new Float32Array(parcels), 4));
  geometry.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(finishes), 3));
  const material = new T.ShaderMaterial({
    uniforms: { time, storey: { value: storey } },
    vertexShader: cityVertex,
    fragmentShader: cityFragment,
  });
  const blocks = new T.InstancedMesh(geometry, material, transforms.length);
  transforms.forEach((m, i) => blocks.setMatrixAt(i, m));
  blocks.position.y = grade;
  blocks.name = 'City blocks';
  root.add(blocks);
}

const cityVertex = /* glsl */ `
  attribute vec4 parcel;
  attribute vec3 finish;
  uniform float storey;
  flat varying vec3 style;
  flat varying vec3 wall;
  varying vec3 local;
  varying vec2 cell;
  varying vec3 eye;
  void main(){
    // Recess any foreground parcel that would hide the selected floor. All
    // pieces move together, including the rooftop and balcony railings.
    vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
    vec3 camera = cameraPosition - modelMatrix[3].xyz;
    vec2 direction = camera.xz/max(length(camera.xz),.01);
    float along=dot(parcel.xy,direction);
    float offset=length(parcel.xy-direction*along)-parcel.z;
    float height=(along-parcel.z-14.)*camera.y/max(length(camera.xz)-14.,.01);
    float inWay=smoothstep(-1.,12.,along)*(1.-smoothstep(4.,13.,offset));
    float clearance=smoothstep(-1.,parcel.w+2.,height);
    float cutaway=inWay*(1.-clearance)*(1.-smoothstep(.7,1.9,camera.y/max(length(camera.xz),1.)));
    p.y-=parcel.w*cutaway+10.*smoothstep(.9,1.,cutaway);
    local=p;
    vec3 size=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
    float span=abs(normal.x)*size.z+abs(normal.z)*size.x;
    float bay=finish.x<.5?2.8:finish.x<1.5?1.68:1.45;
    cell=uv*vec2(max(1.,floor(span/bay+.5)),max(1.,floor(size.y/storey+.5)));
    wall=normal;
    style=finish;
    eye=camera-p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;

const cityFragment = /* glsl */ `
  uniform float time;
  flat varying vec3 style;
  flat varying vec3 wall;
  varying vec3 local;
  varying vec2 cell;
  varying vec3 eye;

  // Stable per-bay variation for curtains, occupancy and light temperature.
  vec3 noise3(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yxz+33.33);
    return fract((q.xxy+q.yzz)*q.zyx);
  }
  void main(){
    float kind=style.x;
    float dusk=smoothstep(.48,.9,time);
    float night=smoothstep(.87,1.,time);
    float light=smoothstep(.55,.91,time);
    float sun=max(0.,dot(wall,normalize(vec3(.49-time,.67-time*.38,-.408))));
    float exposure=.36+.61*sun+.18*wall.y;
    float openness=.53+.47*smoothstep(0.,24.,local.y);
    vec3 glow=mix(vec3(1.,.76,.47),vec3(1.,.44,.14),style.y);
    vec3 sky=mix(vec3(.76,.93,1.12),vec3(.42,.46,.51),dusk);
    sky=mix(sky,vec3(.12,.15,.23),night);
    vec3 base=mix(vec3(.18,.19,.204),vec3(.52,.482,.431),style.z);
    if (style.y>.69) base*=vec3(.79,.98,1.09);
    if (style.z>.68 && style.y<.48) base*=vec3(1.,.7,.57);
    if(kind>1.5 && kind<2.5) base=vec3(.086,.128,.165);
    vec3 ambient=openness*exposure*sky*.85;
    vec3 color=base*ambient;
    vec2 fw=max(fwidth(cell),vec2(.0001));

    if (abs(wall.y)>.5) {
      color*=.6;
      if(kind>4.5) color*=.4;
      if(kind<4.5) color*=.87+.13*step(.06,fract(local.x*.28))*step(.05,fract(local.z*.28));
    } else if(kind<3.5) {
      vec2 bay=fract(cell);
      vec3 unit=noise3(floor(cell)+83.5*style.y+wall.xz*47.);
      bool shop=kind>2.5;
      vec2 margin=kind<.5?vec2(.113,.127):kind<1.5?vec2(.04,.216):shop?vec2(.033,.135):vec2(.037,.074);
      vec2 edge=.5-abs(bay-.5);
      vec2 mask=smoothstep(margin-fw*.44,margin+fw*.44,edge);
      float pane=mask.x*mask.y;
      vec3 ray=normalize(eye);
      float fresnel=pow(1.-clamp(dot(ray,wall),0.,1.),3.);
      vec3 glass=mix(vec3(.045,.073,.105),vec3(.21,.34,.41),sun+.22*fresnel);
      float top=smoothstep(1.,47.,local.y);
      float reflectSky=.15+.85*smoothstep(-.22,.32,top*.52-ray.y);
      float sunset=smoothstep(.39,.98,dot(reflect(-ray,wall),normalize(vec3(-.72,.04,-.69))));
      glass=glass*(.47+unit.z*.51)*sky*reflectSky;
      glass+=vec3(.93,.41,.18)*sunset*dusk*(1.-night)*reflectSky*(.15+.35*unit.y);
      if(kind>1.5 && !shop){
        glass+=vec3(.031,.12,.185)*top*(1.-night)*(.34+fresnel+.5*style.y);
        glass*=.84+.16*step(.18,noise3(vec2(floor(cell.x),style.y)).x);
      }
      float lit=step(unit.x,(shop?.89:kind<.5?.39:kind<1.5?.3:.24)*light+.027);
      vec3 warm=mix(vec3(1.,.42,.13),vec3(1.,.77,.52),unit.y);
      if(unit.y>.86) warm=vec3(.63,.84,1.);
      float curtains=.5+.5*smoothstep(.05,.4,abs(bay.x-.5)+unit.z*.19);
      // Mullions frame a recessed pane, with individual interior blinds.
      float drape=.7+.3*smoothstep(0.,.5,bay.x)*(.6+.4*cos(24.*bay.x+unit.y));
      float blind=1.-.57*smoothstep(.98-unit.z*.57,1.-unit.z*.57,bay.y);
      float ceiling=smoothstep(.1,.86,bay.y);
      float inside=(.19+.81*curtains)*(.56+.44*ceiling)*drape*blind;
      float intensity=shop?.97:.58;
      glass+=warm*lit*inside*(.22+unit.z*1.13)*intensity*(.3+.7*light);
      if (kind<.5 || shop) {
        glass*=.5+.5*smoothstep(0.,.033+fw.x,abs(bay.x-.5));
      }
      color*=.67+.33*smoothstep(.0,.28,bay.y);
      color=mix(color,glass,pane);
      // Shadow under each spandrel and slim transoms on storefronts.
      if (shop) {
        color*=1.-.75*step(.68,bay.y);
        color*=.46+.54*smoothstep(.13,.21+unit.z*.16,bay.y);
      }
      if (kind<.5) color*=.7+.3*smoothstep(.0,.09,edge.x);
      if (kind<2.5) color*=.52+.48*smoothstep(.0,.062+fw.y,abs(bay.y-.67));
      if (kind>1.5 && !shop) color+=.23*glass*step(.79,bay.y);
      if (kind<1.5) color*=1.-.39*smoothstep(.89,1.,bay.y);
    } else if(kind<4.5) {
      color*=1.24;
    } else if(kind<6.5) {
      color*=kind<5.5?.19:.35;
    } else if(kind<7.5){
      color=glow*(.12+1.37*light);
    } else if(kind<8.5){
      color*=.29+.29*step(.48,fract(local.y*4.));
    } else {
      color=vec3(3.,.06,.01)*light;
    }
    float distanceToEye=length(eye);
    float air=smoothstep(76.,575.,distanceToEye);
    vec3 mist=mix(vec3(.50,.65,.77),vec3(.27,.178,.158),dusk);
    mist=mix(mist,vec3(.045,.052,.08),night);
    color=mix(color,mist,.009+.94*air);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
