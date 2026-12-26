import * as THREE from 'three';
import { HouseDef } from './worldData';

function createSignCanvas(label: string, bg: string, border: string, textCol: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.roundRect(4, 4, 504, 120, 18);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.roundRect(10, 10, 492, 108, 14);
  ctx.stroke();
  ctx.fillStyle = textCol;
  ctx.font = '700 50px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function createAwningTexture(stripeA: string, stripeB: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDisplayGift(w: number, h: number, d: number, col: string, rib: string): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 }));
  box.position.y = h / 2;
  g.add(box);
  const rm = new THREE.MeshStandardMaterial({ color: rib, metalness: 0.4, roughness: 0.3 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.05), rm);
  r1.position.y = h / 2;
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, h + 0.02, d + 0.02), rm);
  r2.position.y = h / 2;
  g.add(r2);
  return g;
}

export interface StorefrontBuildResult {
  group: THREE.Group;
  doorHinge: THREE.Group;
  interiorGlow: THREE.Mesh;
  /** Detailed interior display props toggled by distance hysteresis (keeps lights/shell static). */
  detailGroup: THREE.Group;
  ownedTextures: THREE.Texture[];
}

/**
 * Genuine Commercial Storefront Builder (ZERO house mailboxes, ZERO flat opaque windows!):
 * Each store has its OWN architectural facade, canopy/awning, recessed transparent glass
 * display windows, visible furnished interior (counters, shelves, cakes/gifts/toys/plants),
 * pendant lights, brass-handled glass entrance door & illuminated storefront signboard!
 */
export function buildStorefront(house: HouseDef): StorefrontBuildResult {
  const g = new THREE.Group();
  g.position.set(house.x, 0, house.z);
  g.rotation.y = house.rotY;

  const w = house.width;
  const d = house.depth;
  const isBakery = house.id === 'h_sw';
  const isGiftShop = house.id === 'h_se';
  const isToyShop = house.id === 'h_w1';
  const isBookshop = house.id === 'h_w2';
  // else Florist (h_e2)

  const wallColor = isBakery
    ? '#efe3d1'
    : isGiftShop
      ? '#1f4739'
      : isToyShop
        ? '#e5c176'
        : isBookshop
          ? '#6f8578'
          : '#dfe8da';
  const trimColor = isBakery
    ? '#9d2d34'
    : isGiftShop
      ? '#f0e2c8'
      : isToyShop
        ? '#a83432'
        : isBookshop
          ? '#4a2e1e'
          : '#2e5940';
  const awningA = isBakery
    ? '#a82c34'
    : isGiftShop
      ? '#9c2530'
      : isToyShop
        ? '#2c6896'
        : isBookshop
          ? '#593622'
          : '#2e6b48';
  const awningB = isBookshop ? '#e8dac2' : '#f6efe2';
  const signLabel = isBakery
    ? 'CHRISTMAS BAKERY'
    : isGiftShop
      ? 'DECOR & GIFTS'
      : isToyShop
        ? 'TOY EMPORIUM'
        : isBookshop
          ? 'THE OLD BOOKSHOP'
          : 'FLOWER SHOP';
  const signBorder = isBakery
    ? '#f06aab'
    : isGiftShop
      ? '#f5c879'
      : isToyShop
        ? '#49d8c0'
        : isBookshop
          ? '#e5c273'
          : '#f29bbd';
  const signBg = isBakery
    ? '#3c1622'
    : isGiftShop
      ? '#162d26'
      : isToyShop
        ? '#1a2740'
        : isBookshop
          ? '#2a1c14'
          : '#223326';

  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.52 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b462e', roughness: 0.72 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#4c5163', roughness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#dfb664', metalness: 0.85, roughness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#d8ecff',
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  const storeH = isGiftShop ? 6.6 : isToyShop ? 6.0 : 5.8;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3), stoneMat);
  plinth.position.y = 0.15;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Back, left, right walls & upper second floor fascia (leaving front ground floor WIDE OPEN for glass!)
  const openH = 3.15;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, storeH, 0.45), wallMat);
  backWall.position.set(0, 0.3 + storeH / 2, -d / 2 + 0.22);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, storeH, d), wallMat);
    sideWall.position.set(sx * (w / 2 - 0.21), 0.3 + storeH / 2, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    g.add(sideWall);
  }

  // Upper facade above glass storefront + decorative cornice parapet (distinct flat/mansard commercial roofline!)
  const upperH = storeH - openH;
  const upperFront = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, 0.52), wallMat);
  upperFront.position.set(0, 0.3 + openH + upperH / 2, d / 2 - 0.26);
  upperFront.castShadow = true;
  g.add(upperFront);

  // Roof slab + festive snow cap + stepped commercial crown cornice!
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.36, d + 0.5), stoneMat);
  roof.position.y = 0.3 + storeH + 0.18;
  roof.castShadow = true;
  g.add(roof);
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.56, 0.42, 0.36), trimMat);
  parapet.position.set(0, 0.3 + storeH + 0.52, d / 2 + 0.08);
  g.add(parapet);
  const snowCap = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.2, 0.12, d + 0.2),
    new THREE.MeshStandardMaterial({ color: '#d0dceb', roughness: 0.94 })
  );
  snowCap.position.y = 0.3 + storeH + 0.42;
  g.add(snowCap);

  // Upper floor decorative framed windows
  const upWinMat = new THREE.MeshStandardMaterial({
    color: '#ffe8bc',
    emissive: '#ffbc6b',
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });
  for (const wx of [-w * 0.3, 0, w * 0.3]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.32, 0.12), trimMat);
    wf.position.set(wx, 0.3 + openH + upperH * 0.52, d / 2 + 0.02);
    g.add(wf);
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.06), upWinMat);
    wp.position.set(wx, 0.3 + openH + upperH * 0.52, d / 2 + 0.09);
    g.add(wp);
  }
  // Architectural side & rear windows so ZERO blank shop walls face side streets or river!
  for (const sx of [-1, 1]) {
    for (const wy of [2.15, 4.45]) {
      const sf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.24, 1.24), trimMat);
      sf.position.set(sx * (w / 2 + 0.02), wy, -0.4);
      g.add(sf);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), upWinMat);
      sp.rotation.y = sx * (Math.PI / 2);
      sp.position.set(sx * (w / 2 + 0.09), wy, -0.4);
      g.add(sp);
    }
  }
  for (const wx of [-w * 0.25, w * 0.25]) {
    const bf = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.24, 0.12), trimMat);
    bf.position.set(wx, 4.35, -d / 2 - 0.02);
    g.add(bf);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), upWinMat);
    bp.rotation.y = Math.PI;
    bp.position.set(wx, 4.35, -d / 2 - 0.09);
    g.add(bp);
  }

  // ---- Warm Illuminated Interior Floor, Back Wall & Ceiling Pendant Lamps ----
  const interiorFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.6, d - 0.5),
    new THREE.MeshStandardMaterial({ color: isBakery ? '#e0cbb2' : '#5e4332', roughness: 0.62 })
  );
  interiorFloor.rotation.x = -Math.PI / 2;
  interiorFloor.position.set(0, 0.32, 0);
  g.add(interiorFloor);

  const backGlowWall = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.8, openH - 0.15),
    new THREE.MeshStandardMaterial({
      color: isBakery ? '#ffebd2' : isGiftShop ? '#fff0d6' : isToyShop ? '#ffefc4' : '#e6f5de',
      emissive: isBakery ? '#ffbc78' : isGiftShop ? '#ffc875' : isToyShop ? '#ffd280' : '#ffdb96',
      emissiveIntensity: 0.45,
      roughness: 0.85,
    })
  );
  backGlowWall.position.set(0, 0.3 + openH / 2, -d / 2 + 0.5);
  g.add(backGlowWall);

  // Two warm glowing pendant lamps hanging inside ceiling
  for (const lx of [-2.1, 2.1]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), stoneMat);
    cord.position.set(lx, 2.95, d / 2 - 1.35);
    g.add(cord);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.22, 12),
      new THREE.MeshStandardMaterial({
        color: '#ffe8b4',
        emissive: '#ffc46a',
        emissiveIntensity: 2.0,
      })
    );
    shade.position.set(lx, 2.55, d / 2 - 1.35);
    g.add(shade);
  }
  const interiorLight = new THREE.PointLight('#ffd294', 2.2, 11, 1.45);
  interiorLight.position.set(0, 2.4, d / 2 - 1.1);
  g.add(interiorLight);

  // ---- STORE-SPECIFIC VISIBLE INTERIOR DISPLAYS (wrapped in distance-LOD detailGroup!) ----
  const detailGroup = new THREE.Group();
  g.add(detailGroup);
  const addDetail = (obj: THREE.Object3D) => detailGroup.add(obj);
  if (isBakery) {
    // Pastry counter + tiered cakes + bread shelves visible right through window!
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.85), woodMat);
    counter.position.set(-1.9, 0.75, d / 2 - 1.65);
    addDetail(counter);
    const glassCase = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.55, 0.72), glassMat);
    glassCase.position.set(-1.9, 1.46, d / 2 - 1.65);
    addDetail(glassCase);
    const cake1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.22, 12), new THREE.MeshStandardMaterial({ color: '#fff2e6' }));
    cake1.position.set(-2.5, 1.34, d / 2 - 1.65);
    addDetail(cake1);
    const cake2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.18, 12), new THREE.MeshStandardMaterial({ color: '#f07894' }));
    cake2.position.set(-2.5, 1.54, d / 2 - 1.65);
    addDetail(cake2);
    for (let i = 0; i < 4; i++) {
      const pastry = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#d89242' : '#c94c4c' })
      );
      pastry.scale.set(1.2, 0.7, 1.1);
      pastry.position.set(-1.85 + i * 0.34, 1.3, d / 2 - 1.62);
      addDetail(pastry);
    }
    for (const sy of [1.0, 1.65, 2.25]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.52), woodMat);
      shelf.position.set(2.25, sy, d / 2 - 1.9);
      addDetail(shelf);
      for (let b = -1; b <= 1; b++) {
        const loaf = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.12, 0.24, 4, 8),
          new THREE.MeshStandardMaterial({ color: '#c48140', roughness: 0.75 })
        );
        loaf.rotation.z = Math.PI / 2;
        loaf.position.set(2.25 + b * 0.6, sy + 0.16, d / 2 - 1.9);
        addDetail(loaf);
      }
    }
    // Outdoor cafe bistro table & chairs on side patio
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14), trimMat);
    tTop.position.set(-3.1, 0.78, d / 2 + 1.05);
    g.add(tTop);
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.75, 8), stoneMat);
    tLeg.position.set(-3.1, 0.38, d / 2 + 1.05);
    g.add(tLeg);
  } else if (isGiftShop) {
    // Decor & Gift Shop: glowing miniature Christmas trees, hanging golden stars & gift stacks!
    for (const tx of [-2.4, 2.4]) {
      const mini = new THREE.Group();
      mini.position.set(tx, 0.32, d / 2 - 1.35);
      for (let l = 0; l < 3; l++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.62 - l * 0.16, 0.72, 10),
          new THREE.MeshStandardMaterial({ color: '#1c5c42', roughness: 0.85 })
        );
        cone.position.y = 0.55 + l * 0.48;
        mini.add(cone);
      }
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: '#ffe484', emissive: '#ffbf50', emissiveIntensity: 2.0 })
      );
      star.position.y = 1.95;
      mini.add(star);
      addDetail(mini);
    }
    const g1 = makeDisplayGift(0.55, 0.42, 0.5, '#c43238', '#f0cf78');
    g1.position.set(-1.55, 0.32, d / 2 - 1.05);
    const g2 = makeDisplayGift(0.45, 0.36, 0.45, '#2b6cb0', '#f6e09e');
    g2.position.set(1.55, 0.32, d / 2 - 1.05);
    addDetail(g1);
    addDetail(g2);
    // Exterior festive wrapped gifts beside entrance!
    const eg = makeDisplayGift(0.58, 0.46, 0.58, '#b82e38', '#f2cf78');
    eg.position.set(-2.9, 0.0, d / 2 + 0.68);
    g.add(eg);
  } else if (isToyShop) {
    // Playful colorful toy displays stacked visibly on display pedestals
    const colors = ['#e64c4c', '#3d92d6', '#f2c144', '#4ec48a', '#f07eb4'];
    for (let i = 0; i < 5; i++) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.65), woodMat);
      const px = i < 3 ? -2.8 + i * 0.82 : 1.7 + (i - 3) * 0.92;
      ped.position.set(px, 0.58, d / 2 - 1.25);
      addDetail(ped);
      const toy = makeDisplayGift(0.44, 0.42 + (i % 2) * 0.14, 0.44, colors[i], '#fff6e0');
      toy.position.set(px, 0.86, d / 2 - 1.25);
      addDetail(toy);
    }
  } else if (isBookshop) {
    // THE OLD BOOKSHOP: tall loaded bookshelves, colorful vertical/stacked books, reading nook & outdoor stand!
    const spineCols = ['#8c2d34', '#2b5944', '#2d4a7a', '#b88435', '#6e3d6b', '#a84f32', '#3f6b6e'];
    for (const sx of [-1, 1]) {
      const shelfUnit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.55, 0.52), woodMat);
      shelfUnit.position.set(sx * 2.28, 1.58, d / 2 - 2.15);
      addDetail(shelfUnit);
      for (let row = 0; row < 4; row++) {
        const ry = 0.62 + row * 0.56;
        for (let b = 0; b < 7; b++) {
          const bh = 0.3 + ((row + b) % 3) * 0.06;
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, bh, 0.36),
            new THREE.MeshStandardMaterial({ color: spineCols[(row * 3 + b + (sx > 0 ? 2 : 0)) % spineCols.length], roughness: 0.68 })
          );
          book.position.set(sx * 2.28 - 0.88 + b * 0.29, ry + bh / 2, d / 2 - 1.98);
          addDetail(book);
        }
      }
    }
    for (const lx of [-1.45, -1.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 0.05), trimMat);
      rail.position.set(lx, 1.4, d / 2 - 1.72);
      rail.rotation.x = 0.14;
      addDetail(rail);
    }
    const rTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.72), woodMat);
    rTable.position.set(1.85, 0.86, d / 2 - 1.05);
    addDetail(rTable);
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.54, 8), trimMat);
    tLeg.position.set(1.85, 0.58, d / 2 - 1.05);
    addDetail(tLeg);
    for (let s = 0; s < 3; s++) {
      const sb = new THREE.Mesh(
        new THREE.BoxGeometry(0.32 - s * 0.04, 0.07, 0.24),
        new THREE.MeshStandardMaterial({ color: spineCols[s * 2] })
      );
      sb.position.set(1.85, 0.94 + s * 0.07, d / 2 - 1.05);
      sb.rotation.y = s * 0.28;
      addDetail(sb);
    }
    // Charming outdoor bargain book rack standing beside front door!
    const outRack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 0.42), woodMat);
    outRack.position.set(-2.5, 0.41, d / 2 + 0.65);
    g.add(outRack);
    for (let k = 0; k < 5; k++) {
      const ob = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.26, 0.22),
        new THREE.MeshStandardMaterial({ color: spineCols[(k + 1) % spineCols.length] })
      );
      ob.position.set(-2.9 + k * 0.2, 0.94, d / 2 + 0.65);
      ob.rotation.x = -0.25;
      g.add(ob);
    }
  } else {
    // Flower & Garden Shop: wooden racks full of colorful blooming potted plants!
    const bloomCols = ['#f06aab', '#ff9b42', '#e8d464', '#b882f2', '#49d8c0'];
    for (const sx of [-1, 1]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.9), woodMat);
      rack.position.set(sx * 2.25, 0.88, d / 2 - 1.25);
      addDetail(rack);
      for (let i = 0; i < 4; i++) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.24, 8), new THREE.MeshStandardMaterial({ color: '#b56340' }));
        pot.position.set(sx * 2.25 - 0.78 + i * 0.52, 1.06, d / 2 - 1.22);
        addDetail(pot);
        const bloom = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.2, 0),
          new THREE.MeshStandardMaterial({
            color: bloomCols[i % bloomCols.length],
            emissive: bloomCols[i % bloomCols.length],
            emissiveIntensity: 0.25,
          })
        );
        bloom.position.set(sx * 2.25 - 0.78 + i * 0.52, 1.32, d / 2 - 1.22);
        addDetail(bloom);
      }
      // Exterior overflowing wooden flower planter flanking shop entrance!
      const extBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 0.56), woodMat);
      extBox.position.set(sx * 2.55, 0.22, d / 2 + 0.62);
      g.add(extBox);
      for (let i = 0; i < 3; i++) {
        const eb = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 7, 7),
          new THREE.MeshStandardMaterial({ color: bloomCols[(i + (sx > 0 ? 2 : 0)) % bloomCols.length] })
        );
        eb.position.set(sx * 2.55 - 0.45 + i * 0.45, 0.52, d / 2 + 0.62);
        g.add(eb);
      }
    }
  }

  // ---- Large Transparent Storefront Display Glass Windows (left & right bays!) ----
  for (const sx of [-1, 1]) {
    const winW = 2.65;
    const winH = 2.2;
    const cx = sx * (w * 0.28);
    // Low solid knee-wall wainscot under display window
    const knee = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.24, 0.72, 0.28), trimMat);
    knee.position.set(cx, 0.66, d / 2 - 0.08);
    g.add(knee);
    // Recessed transparent glass pane revealing furnished interior!
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
    pane.position.set(cx, 2.08, d / 2 - 0.14);
    g.add(pane);
    // Crisp window sill & perimeter frame
    const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.36, 0.1, 0.38), trimMat);
    sill.position.set(cx, 1.0, d / 2 + 0.02);
    g.add(sill);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.24, 0.14, 0.24), trimMat);
    frameTop.position.set(cx, 3.22, d / 2 - 0.08);
    g.add(frameTop);
  }

  // ---- Proper Glass Entrance Door with Brass Handle & Doormat ----
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.48, 0.26), trimMat);
  doorFrame.position.set(0, 1.54, d / 2 - 0.04);
  g.add(doorFrame);
  const interiorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 2.24),
    new THREE.MeshBasicMaterial({ color: '#ffcf86' })
  );
  interiorGlow.position.set(0, 1.48, d / 2 - 0.12);
  interiorGlow.visible = false;
  g.add(interiorGlow);

  const doorHinge = new THREE.Group();
  doorHinge.position.set(-0.62, 1.48, d / 2 + 0.02);
  const doorStileL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.24, 0.1), trimMat);
  doorStileL.position.set(0.08, 0, 0);
  const doorStileR = doorStileL.clone();
  doorStileR.position.set(1.16, 0, 0);
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 0.1), trimMat);
  doorTop.position.set(0.62, 1.01, 0);
  const doorBot = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.48, 0.1), trimMat);
  doorBot.position.set(0.62, -0.88, 0);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.54), glassMat);
  doorGlass.position.set(0.62, 0.12, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8), brassMat);
  handle.position.set(1.06, -0.05, 0.09);
  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.065, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#1f543b', roughness: 0.88 })
  );
  wreath.position.set(0.62, 0.38, 0.08);
  doorHinge.add(doorStileL, doorStileR, doorTop, doorBot, doorGlass, handle, wreath);
  g.add(doorHinge);

  // Welcome entrance mat (clean threshold!)
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.04, 0.92),
    new THREE.MeshStandardMaterial({ color: '#5d3f32', roughness: 0.94 })
  );
  mat.position.set(0, 0.02, d / 2 + 0.56);
  g.add(mat);

  // Striped Retail Awning Canopy across full storefront!
  const awningTex = createAwningTexture(awningA, awningB);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.1, 0.12, 1.48),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.72 })
  );
  awning.position.set(0, 3.24, d / 2 + 0.62);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  g.add(awning);

  // Crisp Glowing Shop Signboard mounted cleanly above the awning!
  const signTex = createSignCanvas(signLabel, signBg, signBorder, '#fff6e4');
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#ffffff',
    emissiveMap: signTex,
    emissiveIntensity: 1.28,
    roughness: 0.25,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.86, 0.16), [
    stoneMat,
    stoneMat,
    stoneMat,
    stoneMat,
    signMat,
    signMat,
  ]);
  sign.position.set(0, 4.18, d / 2 + 0.28);
  g.add(sign);

  // Side decorative wall lanterns
  for (const sx of [-1, 1]) {
    const lBox = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ffe8b4', emissive: '#ffc46a', emissiveIntensity: 1.9 })
    );
    lBox.position.set(sx * (w / 2 - 0.35), 2.55, d / 2 + 0.18);
    g.add(lBox);
  }

  return { group: g, doorHinge, interiorGlow, detailGroup, ownedTextures: [awningTex, signTex] };
}
