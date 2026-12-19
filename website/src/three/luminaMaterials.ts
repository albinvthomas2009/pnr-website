import * as THREE from 'three';

function createMarbleTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EFECE5';
  ctx.fillRect(0, 0, 512, 512);

  // Soft warm stone veining
  ctx.strokeStyle = 'rgba(182, 171, 154, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    const y0 = (i * 43) % 512;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(150, y0 + 28, 320, y0 - 24, 512, y0 + 14);
    ctx.stroke();
  }

  // Subtle tile grid (2x2 large-format slabs)
  ctx.strokeStyle = 'rgba(120, 110, 98, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeRect(257, 1, 254, 254);
  ctx.strokeRect(1, 257, 254, 254);
  ctx.strokeRect(257, 257, 254, 254);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createOakParquetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const plankTones = ['#C9A47B', '#BF986E', '#CEAC84', '#C39C73'];
  const rows = 8;
  const rowH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 128;
    for (let c = -1; c < 3; c++) {
      const tone = plankTones[(r * 3 + Math.abs(c)) % plankTones.length];
      const x = c * 256 + offset;
      const y = r * rowH;
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, 256, rowH);

      // Fine wood grain lines
      ctx.strokeStyle = 'rgba(92, 62, 34, 0.14)';
      ctx.lineWidth = 1;
      for (let g = 1; g < 5; g++) {
        ctx.beginPath();
        ctx.moveTo(x, y + (rowH / 5) * g);
        ctx.lineTo(x + 256, y + (rowH / 5) * g + ((r % 2) * 2 - 1));
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(78, 54, 34, 0.28)';
      ctx.strokeRect(x, y, 256, rowH);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createWovenRugTexture(baseHex: string, stripeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 256; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export interface LuminaMaterialLibrary {
  slabBase: THREE.MeshStandardMaterial;
  stoneFloor: THREE.MeshStandardMaterial;
  oakFloor: THREE.MeshStandardMaterial;
  bathTile: THREE.MeshStandardMaterial;
  utilityTile: THREE.MeshStandardMaterial;
  balconyDeck: THREE.MeshStandardMaterial;
  wallPlaster: THREE.MeshStandardMaterial;
  wallExterior: THREE.MeshStandardMaterial;
  wallCutCap: THREE.MeshStandardMaterial;
  charcoalFrame: THREE.MeshStandardMaterial;
  glassPane: THREE.MeshPhysicalMaterial;
  balconyGlass: THREE.MeshPhysicalMaterial;
  oakWood: THREE.MeshStandardMaterial;
  darkWalnut: THREE.MeshStandardMaterial;
  linenIvory: THREE.MeshStandardMaterial;
  fabricTaupe: THREE.MeshStandardMaterial;
  accentBurgundy: THREE.MeshStandardMaterial;
  accentTeal: THREE.MeshStandardMaterial;
  brassGold: THREE.MeshStandardMaterial;
  marbleTop: THREE.MeshStandardMaterial;
  stainlessMetal: THREE.MeshStandardMaterial;
  foliageGreen: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  rugNeutral: THREE.MeshStandardMaterial;
  lampShadeEmissive: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createLuminaMaterials(maxAnisotropy = 4): LuminaMaterialLibrary {
  const marbleTex = createMarbleTileTexture();
  marbleTex.anisotropy = maxAnisotropy;

  const oakTex = createOakParquetTexture();
  oakTex.anisotropy = maxAnisotropy;

  const rugTex = createWovenRugTexture('#DFD7CA', 'rgba(130, 118, 102, 0.2)');
  rugTex.anisotropy = maxAnisotropy;

  const textures = [marbleTex, oakTex, rugTex];

  const slabBase = new THREE.MeshStandardMaterial({
    color: '#2B2826',
    roughness: 0.78,
    metalness: 0.05,
  });

  const stoneFloor = new THREE.MeshStandardMaterial({
    map: marbleTex,
    roughness: 0.34,
    metalness: 0.04,
  });

  const oakFloor = new THREE.MeshStandardMaterial({
    map: oakTex,
    roughness: 0.56,
    metalness: 0.02,
  });

  const bathTile = new THREE.MeshStandardMaterial({
    color: '#DFDCD5',
    roughness: 0.28,
    metalness: 0.05,
  });

  const utilityTile = new THREE.MeshStandardMaterial({
    color: '#D5D1C8',
    roughness: 0.45,
    metalness: 0.04,
  });

  const balconyDeck = new THREE.MeshStandardMaterial({
    color: '#B8AC9B',
    roughness: 0.75,
    metalness: 0.02,
  });

  const wallPlaster = new THREE.MeshStandardMaterial({
    color: '#F4F0E8',
    roughness: 0.85,
    metalness: 0.0,
  });

  const wallExterior = new THREE.MeshStandardMaterial({
    color: '#E7E0D4',
    roughness: 0.82,
    metalness: 0.0,
  });

  const wallCutCap = new THREE.MeshStandardMaterial({
    color: '#433E3B',
    roughness: 0.75,
    metalness: 0.05,
  });

  const charcoalFrame = new THREE.MeshStandardMaterial({
    color: '#2B2827',
    roughness: 0.45,
    metalness: 0.35,
  });

  const glassPane = new THREE.MeshPhysicalMaterial({
    color: '#C7DCE6',
    transparent: true,
    opacity: 0.36,
    roughness: 0.1,
    metalness: 0.05,
    emissive: new THREE.Color('#FFF1DC'),
    emissiveIntensity: 0.15,
    side: THREE.DoubleSide,
  });

  const balconyGlass = new THREE.MeshPhysicalMaterial({
    color: '#BDD3DC',
    transparent: true,
    opacity: 0.42,
    roughness: 0.15,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const oakWood = new THREE.MeshStandardMaterial({
    color: '#C59A6C',
    roughness: 0.54,
    metalness: 0.03,
  });

  const darkWalnut = new THREE.MeshStandardMaterial({
    color: '#5C4433',
    roughness: 0.48,
    metalness: 0.05,
  });

  const linenIvory = new THREE.MeshStandardMaterial({
    color: '#ECE6DA',
    roughness: 0.88,
    metalness: 0.0,
  });

  const fabricTaupe = new THREE.MeshStandardMaterial({
    color: '#C8BCAE',
    roughness: 0.9,
    metalness: 0.0,
  });

  const accentBurgundy = new THREE.MeshStandardMaterial({
    color: '#8E2832',
    roughness: 0.82,
    metalness: 0.0,
  });

  const accentTeal = new THREE.MeshStandardMaterial({
    color: '#176D68',
    roughness: 0.78,
    metalness: 0.04,
  });

  const brassGold = new THREE.MeshStandardMaterial({
    color: '#C5A36A',
    roughness: 0.32,
    metalness: 0.78,
  });

  const marbleTop = new THREE.MeshStandardMaterial({
    color: '#F5F2EC',
    roughness: 0.22,
    metalness: 0.06,
  });

  const stainlessMetal = new THREE.MeshStandardMaterial({
    color: '#B8BDC2',
    roughness: 0.28,
    metalness: 0.82,
  });

  const foliageGreen = new THREE.MeshStandardMaterial({
    color: '#4B714D',
    roughness: 0.78,
    metalness: 0.0,
  });

  const terracottaPot = new THREE.MeshStandardMaterial({
    color: '#A76A50',
    roughness: 0.82,
    metalness: 0.0,
  });

  const rugNeutral = new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.95,
    metalness: 0.0,
  });

  const lampShadeEmissive = new THREE.MeshStandardMaterial({
    color: '#FFF6E3',
    emissive: new THREE.Color('#FFB96B'),
    emissiveIntensity: 0.3,
    roughness: 0.55,
  });

  const allMaterials: THREE.Material[] = [
    slabBase,
    stoneFloor,
    oakFloor,
    bathTile,
    utilityTile,
    balconyDeck,
    wallPlaster,
    wallExterior,
    wallCutCap,
    charcoalFrame,
    glassPane,
    balconyGlass,
    oakWood,
    darkWalnut,
    linenIvory,
    fabricTaupe,
    accentBurgundy,
    accentTeal,
    brassGold,
    marbleTop,
    stainlessMetal,
    foliageGreen,
    terracottaPot,
    rugNeutral,
    lampShadeEmissive,
  ];

  return {
    slabBase,
    stoneFloor,
    oakFloor,
    bathTile,
    utilityTile,
    balconyDeck,
    wallPlaster,
    wallExterior,
    wallCutCap,
    charcoalFrame,
    glassPane,
    balconyGlass,
    oakWood,
    darkWalnut,
    linenIvory,
    fabricTaupe,
    accentBurgundy,
    accentTeal,
    brassGold,
    marbleTop,
    stainlessMetal,
    foliageGreen,
    terracottaPot,
    rugNeutral,
    lampShadeEmissive,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
