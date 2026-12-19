import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { FurnitureAssetManifest } from '../three/lumina-models/furnitureManifest';
import { createDollhouseMaterialPalette } from '../three/lumina-models/proceduralMaterials';

// Keep one immutable library across level changes. Dispose on unmount, even when
// individual requests settle after navigation. Scene instances share GLB resources.
export type Objects = Map<string, T.Object3D>;
export class Library {
  private files = new Map<string, Promise<T.Group>>();
  private disposed = false;
  private catalog?: Promise<FurnitureAssetManifest>;
  private manifest() {
    this.catalog ??= fetch(`${import.meta.env.BASE_URL}assets/lumina/models/furniture/manifest.json`)
      .then((response) => {
        if (!response.ok) throw Error('Unable to load the furniture manifest.');
        return response.json() as Promise<FurnitureAssetManifest>;
      })
      .then((data) => {
        const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
        const prefix = `${base}/assets/lumina/models/furniture/`;
        const assets = data.assets.map((a) => ({
          ...a,
          localPath: a.localPath.startsWith('/assets/') ? `${base}${a.localPath}` : a.localPath,
        }));
        if (
          !['sofa', 'armchair', 'coffee-table'].every((role) =>
            assets.some((a) => a.role === role && a.localPath.startsWith(prefix)),
          )
        ) {
          throw Error('The furniture manifest is incomplete.');
        }
        return { ...data, assets };
      });
    return this.catalog;
  }
  private loader = new GLTFLoader();
  private load(url: string) {
    if (!this.files.has(url)) {
      this.files.set(
        url,
        this.loader
          .loadAsync(url)
          .then((g) => {
            if (this.disposed) release(g.scene, true);
            return g.scene;
          })
          .catch(() => {
            this.files.delete(url);
            throw Error('Could not load ' + url.split('/').pop() + '. Check your connection and retry.');
          }),
      );
    }
    return this.files.get(url)!;
  }
  async furniture(living: boolean) {
    const sets = new Map<string, T.Object3D>();
    const assets = living ? (await this.manifest()).assets : [];
    if (this.disposed) throw Error('Viewer closed');
    const bundle = this.load(`${import.meta.env.BASE_URL}assets/lumina/models/tour.glb`);
    const [collection, ...lounge] = await Promise.all([bundle, ...assets.map((a) => this.load(a.localPath))]);
    for (const id of ['bed', 'chair', 'table', 'plant', 'wc', 'basin', 'washer', 'bike', 'car']) {
      const item = collection.getObjectByName(id);
      if (!item) throw Error('The furnishing library is missing ' + id + '.');
      sets.set(id, item);
    }
    lounge.forEach((g, i) => {
      const bounds = new T.Box3().setFromObject(g),
        mid = bounds.getCenter(new T.Vector3());
      const centered = new T.Group(),
        copy = g.clone();
      copy.position.sub(new T.Vector3(mid.x, bounds.min.y, mid.z));
      centered.add(copy);
      sets.set(assets[i].role, centered);
    });
    return sets;
  }
  dispose() {
    this.disposed = true;
    for (const f of this.files.values())
      void f.then(
        (g) => release(g, true),
        () => {},
      );
    this.files.clear();
  }
}
export function release(root: T.Object3D, shared = false) {
  const mats = new Set<T.Material>(),
    geos = new Set<T.BufferGeometry>(),
    maps = new Set<T.Texture>();
  root.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) obj.dispose();
    if (!(obj instanceof T.Mesh) || (!shared && obj.userData.shared)) return;
    geos.add(obj.geometry);
    for (const m of [obj.material].flat()) mats.add(m);
  });
  mats.forEach((m) => {
    for (const value of Object.values(m)) if (value instanceof T.Texture) maps.add(value);
    m.dispose();
  });
  maps.forEach((m) => {
    m.dispose();
    if (shared && m.image instanceof ImageBitmap) m.image.close();
  });
  geos.forEach((g) => g.dispose());
}
export type Palette = ReturnType<typeof createDollhouseMaterialPalette>;
export { createDollhouseMaterialPalette };
export function mat(c: string, metalness = 0, roughness = 0.82) {
  return new T.MeshStandardMaterial({ color: c, metalness, roughness });
}
export const solid = (c: string) => new T.MeshBasicMaterial({ color: c });
export function block(
  parent: T.Object3D,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const g = new T.BoxGeometry(w, h, d);
  if ((m as T.MeshStandardMaterial).map) {
    const a = g.attributes.uv;
    for (let i = 0; i < a.count; i++)
      a.setXY(i, a.getX(i) * (i < 8 ? d : w), a.getY(i) * (i >= 8 && i < 16 ? d : h));
  }
  const mesh = new T.Mesh(g, m);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
export function place(
  lib: Objects,
  id: string,
  parent: T.Object3D,
  x: number,
  z: number,
  yaw = 0,
  scale = 1,
) {
  const model = lib.get(id)!.clone();
  model.position.set(x, 0.025, z);
  model.rotation.y = yaw;
  model.scale.setScalar(scale);
  model.traverse((m) => {
    m.userData.shared = true;
    if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true;
  });
  parent.add(model);
  return model;
}

// Static construction geometry is batched by material. Repeated GLB meshes use
// instancing, preserving their vertex attributes and textures without copies.
export function batch(source: T.Group) {
  const out = new T.Group();
  const layers = new Map<T.Material, T.BufferGeometry[]>();
  const instances = new Map<T.BufferGeometry, T.Mesh[]>();
  source.updateMatrixWorld(true);
  source.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (o.userData.shared) {
      if (!instances.has(o.geometry)) instances.set(o.geometry, []);
      instances.get(o.geometry)!.push(o);
    } else {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      g.applyMatrix4(o.matrixWorld);
      if (!layers.has(o.material)) layers.set(o.material, []);
      layers.get(o.material)!.push(g);
      o.geometry.dispose();
    }
  });
  layers.forEach((list, m) => {
    const g = mergeGeometries(list);
    if (!g) throw Error('Geometry could not be assembled.');
    const mesh = new T.Mesh(g, m);
    mesh.castShadow = !m.transparent;
    mesh.receiveShadow = true;
    out.add(mesh);
    list.forEach((geo) => geo.dispose());
  });
  instances.forEach((items, geo) => {
    const mesh = new T.InstancedMesh(geo, items[0].material, items.length);
    mesh.userData.shared = true;
    items.forEach((o, i) => mesh.setMatrixAt(i, o.matrixWorld));
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  });
  return out;
}
