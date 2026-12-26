import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface TextureBundle {
  snowAlbedo: THREE.CanvasTexture;
  snowBump: THREE.CanvasTexture;
  asphaltAlbedo: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  sidewalkAlbedo: THREE.CanvasTexture;
  cobbleAlbedo: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  brickAlbedo: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  sidingAlbedo: THREE.CanvasTexture;
  sidingBump: THREE.CanvasTexture;
  shingleAlbedo: THREE.CanvasTexture;
  shingleBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  logAlbedo: THREE.CanvasTexture;
  logBump: THREE.CanvasTexture;
  woodFloorAlbedo: THREE.CanvasTexture;
  rugAlbedo: THREE.CanvasTexture;
  envMap: THREE.Texture;
  streetSignMap: (name: string) => THREE.CanvasTexture;
  houseNumberMap: (num: string) => THREE.CanvasTexture;
  compassStoneMap: () => THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

function createSnowTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(101);
  const [c, ctx] = createCanvas(512, 512);
  const [b, bctx] = createCanvas(512, 512);

  // Soft cool twilight-friendly snow (never blinding pure white)
  ctx.fillStyle = '#cdd9ea';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Gentle wind drifts
  for (let i = 0; i < 65; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 28 + rand() * 75;
    const ry = 10 + rand() * 28;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
    const bright = rand() > 0.45;
    grad.addColorStop(0, bright ? 'rgba(226, 235, 248, 0.28)' : 'rgba(165, 182, 208, 0.25)');
    grad.addColorStop(1, 'rgba(205, 217, 234, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const bgrad = bctx.createRadialGradient(x, y, 2, x, y, rx);
    bgrad.addColorStop(0, bright ? 'rgba(210,210,210,0.35)' : 'rgba(65,65,65,0.3)');
    bgrad.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.save();
    bctx.translate(x, y);
    bctx.scale(1, ry / rx);
    bctx.translate(-x, -y);
    bctx.fillStyle = bgrad;
    bctx.beginPath();
    bctx.arc(x, y, rx, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  }

  // Fine frost micro-grain & subtle crystalline sparkle specks
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = rand() < 0.9 ? 1.0 : 1.7;
    const alpha = 0.08 + rand() * 0.22;
    ctx.fillStyle = rand() > 0.35 ? `rgba(240,246,255,${alpha})` : `rgba(148,166,194,${alpha})`;
    ctx.fillRect(x, y, r, r);
    const v = Math.floor(110 + rand() * 70);
    bctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    bctx.fillRect(x, y, r, r);
  }

  return [configureTexture(c, 10, 10, true), configureTexture(b, 10, 10, false)];
}

function createAsphaltTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(202);
  const [c, ctx] = createCanvas(512, 512);
  const [r, rctx] = createCanvas(512, 512);

  ctx.fillStyle = '#383850';
  ctx.fillRect(0, 0, 512, 512);
  // Balanced urban slate roughness so warm streetlamp glow pools softly on roads
  rctx.fillStyle = '#bdbdbd';
  rctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 5000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const shade = 34 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgba(${shade}, ${shade + 5}, ${shade + 13}, 0.55)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Clean uniform matte frosted asphalt (zero distracting circular dot shimmer!)
  for (let i = 0; i < 6; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rad = 110 + rand() * 90;
    const g = rctx.createRadialGradient(x, y, 20, x, y, rad);
    g.addColorStop(0, 'rgba(182, 182, 182, 0.25)');
    g.addColorStop(1, 'rgba(205, 205, 205, 0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(x, y, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // Very light frost dusting along outer grain
  for (let i = 0; i < 140; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = `rgba(186, 201, 224, ${0.03 + rand() * 0.045})`;
    ctx.beginPath();
    ctx.arc(x, y, 8 + rand() * 20, 0, Math.PI * 2);
    ctx.fill();
  }

  return [configureTexture(c, 1, 1, true), configureTexture(r, 1, 1, false)];
}

function createSidewalkTexture(): THREE.CanvasTexture {
  const rand = seededRand(303);
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#8b96a8';
  ctx.fillRect(0, 0, 256, 256);

  // Paving joints
  ctx.strokeStyle = 'rgba(58, 66, 82, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  for (let i = 0; i < 1200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(210, 220, 236, 0.22)' : 'rgba(65, 74, 92, 0.18)';
    ctx.fillRect(x, y, 2, 2);
  }
  return configureTexture(c, 1, 1, true);
}

function createCobbleTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(404);
  const [c, ctx] = createCanvas(512, 512);
  const [b, bctx] = createCanvas(512, 512);

  ctx.fillStyle = '#3c4352';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 12;
  const rh = 512 / rows;
  for (let row = 0; row < rows; row++) {
    const cols = 8;
    const cw = 512 / cols;
    const offset = row % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + 3;
      const y = row * rh + 3;
      const w = cw - 6;
      const h = rh - 6;
      const tone = 82 + Math.floor(rand() * 34);
      const warm = rand() > 0.65 ? 10 : 0;
      ctx.fillStyle = `rgb(${tone + warm}, ${tone + 4}, ${tone + 12})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();

      const bt = 165 + Math.floor(rand() * 65);
      bctx.fillStyle = `rgb(${bt},${bt},${bt})`;
      bctx.beginPath();
      bctx.roundRect(x, y, w, h, 8);
      bctx.fill();
    }
  }
  return [configureTexture(c, 3, 3, true), configureTexture(b, 3, 3, false)];
}

function createBrickTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(505);
  const [c, ctx] = createCanvas(512, 512);
  const [b, bctx] = createCanvas(512, 512);
  ctx.fillStyle = '#c2bab0';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const rh = 512 / rows;
  const cols = 6;
  const cw = 512 / cols;
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 205 + Math.floor(rand() * 48);
      ctx.fillStyle = `rgb(${shade}, ${shade - 12}, ${shade - 18})`;
      ctx.fillRect(col * cw + off + 2, row * rh + 2, cw - 4, rh - 4);
      const bt = 185 + Math.floor(rand() * 45);
      bctx.fillStyle = `rgb(${bt},${bt},${bt})`;
      bctx.fillRect(col * cw + off + 2, row * rh + 2, cw - 4, rh - 4);
    }
  }
  return [configureTexture(c, 2, 1.5, true), configureTexture(b, 2, 1.5, false)];
}

function createSidingTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(606);
  const [c, ctx] = createCanvas(512, 512);
  const [b, bctx] = createCanvas(512, 512);
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  const planks = 14;
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const shade = 225 + Math.floor(rand() * 26);
    const g = ctx.createLinearGradient(0, y, 0, y + ph);
    g.addColorStop(0, `rgb(${shade},${shade},${shade})`);
    g.addColorStop(0.85, `rgb(${shade - 18},${shade - 18},${shade - 18})`);
    g.addColorStop(1, 'rgb(165,165,165)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 512, ph);

    const bg = bctx.createLinearGradient(0, y, 0, y + ph);
    bg.addColorStop(0, '#484848');
    bg.addColorStop(0.82, '#e2e2e2');
    bg.addColorStop(1, '#222222');
    bctx.fillStyle = bg;
    bctx.fillRect(0, y, 512, ph);
  }
  return [configureTexture(c, 2, 1.4, true), configureTexture(b, 2, 1.4, false)];
}

function createShingleTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(707);
  const [c, ctx] = createCanvas(512, 512);
  const [b, bctx] = createCanvas(512, 512);
  ctx.fillStyle = '#d4d8df';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 14;
  const cols = 10;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const s = 185 + Math.floor(rand() * 52);
      ctx.fillStyle = `rgb(${s},${s + 2},${s + 5})`;
      ctx.fillRect(col * cw + off + 1, r * rh + 1, cw - 2, rh - 3);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(col * cw + off, (r + 1) * rh - 3, cw, 3);
      const bs = 165 + Math.floor(rand() * 60);
      bctx.fillStyle = `rgb(${bs},${bs},${bs})`;
      bctx.fillRect(col * cw + off + 1, r * rh + 1, cw - 2, rh - 3);
    }
  }
  return [configureTexture(c, 2.5, 2, true), configureTexture(b, 2.5, 2, false)];
}

function createStoneTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(808);
  const [c, ctx] = createCanvas(512, 512);
  const [b, bctx] = createCanvas(512, 512);
  ctx.fillStyle = '#aeb3bc';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 85; i++) {
    const x = rand() * 480;
    const y = rand() * 480;
    const w = 38 + rand() * 78;
    const h = 24 + rand() * 42;
    const s = 180 + Math.floor(rand() * 55);
    ctx.fillStyle = `rgb(${s},${s},${s + 4})`;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    bctx.fillStyle = `rgb(${s},${s},${s})`;
    bctx.beginPath();
    bctx.roundRect(x, y, w, h, 8);
    bctx.fill();
  }
  return [configureTexture(c, 2, 1.5, true), configureTexture(b, 2, 1.5, false)];
}

function createLogTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const rand = seededRand(909);
  const [c, ctx] = createCanvas(512, 512);
  const [b, bctx] = createCanvas(512, 512);
  const logs = 10;
  const lh = 512 / logs;
  for (let i = 0; i < logs; i++) {
    const y = i * lh;
    const g = ctx.createLinearGradient(0, y, 0, y + lh);
    const v = 212 + Math.floor(rand() * 28);
    g.addColorStop(0, `rgb(${v - 75},${v - 75},${v - 75})`);
    g.addColorStop(0.32, `rgb(${v},${v},${v})`);
    g.addColorStop(0.75, `rgb(${v - 26},${v - 26},${v - 26})`);
    g.addColorStop(1, `rgb(${v - 110},${v - 110},${v - 110})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 512, lh);

    const bg = bctx.createLinearGradient(0, y, 0, y + lh);
    bg.addColorStop(0, '#181818');
    bg.addColorStop(0.45, '#f0f0f0');
    bg.addColorStop(1, '#181818');
    bctx.fillStyle = bg;
    bctx.fillRect(0, y, 512, lh);
  }
  return [configureTexture(c, 1.5, 1.2, true), configureTexture(b, 1.5, 1.2, false)];
}

function createWoodFloorTexture(): THREE.CanvasTexture {
  const rand = seededRand(1111);
  const [c, ctx] = createCanvas(512, 512);
  const planks = 8;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const r = 112 + Math.floor(rand() * 28);
    const g = 74 + Math.floor(rand() * 20);
    const b = 46 + Math.floor(rand() * 14);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(i * pw, 0, pw, 512);
    ctx.fillStyle = 'rgba(30,18,10,0.45)';
    ctx.fillRect(i * pw, 0, 2, 512);
    for (let s = 0; s < 18; s++) {
      ctx.fillStyle = `rgba(55,32,18,${0.08 + rand() * 0.1})`;
      ctx.fillRect(i * pw + rand() * pw, 0, 1 + rand() * 2, 512);
    }
  }
  return configureTexture(c, 4, 4, true);
}

function createRugTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#6f2228';
  ctx.fillRect(0, 0, 512, 512);

  // Cream & gold festive woven borders
  ctx.strokeStyle = '#d6b26f';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.strokeStyle = '#254337';
  ctx.lineWidth = 10;
  ctx.strokeRect(52, 52, 408, 408);

  ctx.strokeStyle = '#e5d4b2';
  ctx.lineWidth = 6;
  ctx.strokeRect(72, 72, 368, 368);

  // Center diamond medallion
  ctx.fillStyle = '#254337';
  ctx.beginPath();
  ctx.moveTo(256, 130);
  ctx.lineTo(382, 256);
  ctx.lineTo(256, 382);
  ctx.lineTo(130, 256);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#d6b26f';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#8b2932';
  ctx.beginPath();
  ctx.moveTo(256, 178);
  ctx.lineTo(334, 256);
  ctx.lineTo(256, 334);
  ctx.lineTo(178, 256);
  ctx.closePath();
  ctx.fill();

  return configureTexture(c, 1, 1, true);
}

function createTwilightEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const [c, ctx] = createCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#17172f');
  g.addColorStop(0.35, '#29264f');
  g.addColorStop(0.52, '#5a4388');
  g.addColorStop(0.68, '#2d2444');
  g.addColorStop(1.0, '#1a1728');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Rich arcade urban bounce lights (amber, pink, cyan, soft gold) for cars/glass/ornaments!
  const highlights = [
    { x: 90, y: 122, r: 46, col: 'rgba(255, 155, 66, 0.72)' },
    { x: 245, y: 118, r: 56, col: 'rgba(245, 200, 121, 0.68)' },
    { x: 375, y: 124, r: 46, col: 'rgba(240, 106, 171, 0.56)' },
    { x: 455, y: 118, r: 40, col: 'rgba(73, 216, 192, 0.48)' },
    { x: 165, y: 55, r: 34, col: 'rgba(205, 192, 255, 0.72)' },
  ];
  for (const h of highlights) {
    const hg = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r);
    hg.addColorStop(0, h.col);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  const rt = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return rt.texture;
}

export function createTextureBundle(renderer: THREE.WebGLRenderer): TextureBundle {
  const [snowAlbedo, snowBump] = createSnowTextures();
  const [asphaltAlbedo, asphaltRoughness] = createAsphaltTextures();
  const sidewalkAlbedo = createSidewalkTexture();
  const [cobbleAlbedo, cobbleBump] = createCobbleTextures();
  const [brickAlbedo, brickBump] = createBrickTextures();
  const [sidingAlbedo, sidingBump] = createSidingTextures();
  const [shingleAlbedo, shingleBump] = createShingleTextures();
  const [stoneAlbedo, stoneBump] = createStoneTextures();
  const [logAlbedo, logBump] = createLogTextures();
  const woodFloorAlbedo = createWoodFloorTexture();
  const rugAlbedo = createRugTexture();
  const envMap = createTwilightEnvMap(renderer);

  const createdDynamic: THREE.CanvasTexture[] = [];

  const streetSignMap = (name: string) => {
    const [c, ctx] = createCanvas(512, 128);
    ctx.fillStyle = '#18382c';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#d7b56d';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 108);
    ctx.fillStyle = '#f5eedc';
    ctx.font = '600 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    createdDynamic.push(t);
    return t;
  };

  const houseNumberMap = (num: string) => {
    const [c, ctx] = createCanvas(128, 96);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#d6b26f';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 116, 84);
    ctx.fillStyle = '#f5ebd1';
    ctx.font = '700 48px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, 64, 50);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    createdDynamic.push(t);
    return t;
  };

  const compassStoneMap = () => {
    const [c, ctx] = createCanvas(512, 512);
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(42, 52, 68, 0.85)';
    ctx.beginPath();
    ctx.arc(256, 256, 244, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d6b26f';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(214,178,111,0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 256, 200, 0, Math.PI * 2);
    ctx.stroke();

    // N / E / S / W labels aligned with -Z = N, +X = E
    ctx.font = '700 46px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f0cf87';
    ctx.fillText('N', 256, 56);
    ctx.fillStyle = '#dce2ec';
    ctx.fillText('S', 256, 456);
    ctx.fillText('E', 456, 256);
    ctx.fillText('W', 56, 256);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    createdDynamic.push(t);
    return t;
  };

  return {
    snowAlbedo,
    snowBump,
    asphaltAlbedo,
    asphaltRoughness,
    sidewalkAlbedo,
    cobbleAlbedo,
    cobbleBump,
    brickAlbedo,
    brickBump,
    sidingAlbedo,
    sidingBump,
    shingleAlbedo,
    shingleBump,
    stoneAlbedo,
    stoneBump,
    logAlbedo,
    logBump,
    woodFloorAlbedo,
    rugAlbedo,
    envMap,
    streetSignMap,
    houseNumberMap,
    compassStoneMap,
    dispose: () => {
      [
        snowAlbedo,
        snowBump,
        asphaltAlbedo,
        asphaltRoughness,
        sidewalkAlbedo,
        cobbleAlbedo,
        cobbleBump,
        brickAlbedo,
        brickBump,
        sidingAlbedo,
        sidingBump,
        shingleAlbedo,
        shingleBump,
        stoneAlbedo,
        stoneBump,
        logAlbedo,
        logBump,
        woodFloorAlbedo,
        rugAlbedo,
        envMap,
        ...createdDynamic,
      ].forEach((t) => t.dispose());
    },
  };
}
