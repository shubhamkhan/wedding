import * as THREE from 'three';
import {
  createAlponaMandalaTexture,
  createFairytaleSkyTexture,
  createHeavenCloudFloorTexture,
  createMarbleDeckTexture,
  createRoyalSandstoneTexture,
  createSolidMarigoldTexture,
  createWalkwayRunnerTexture
} from './textures.js';

/**
 * Sculpts a crinkled, multi-petaled 3D Marigold / Rose blossom geometry so gate garlands
 * have ruffled organic floral relief instead of smooth plastic spheres.
 */
function createRuffledBlossomGeo(radius = 0.068) {
  const geo = new THREE.SphereGeometry(radius, 18, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, y, z);
    if (r > 0.001) {
      const ang = Math.atan2(y, x);
      const elev = Math.asin(THREE.MathUtils.clamp(z / r, -1, 1));
      const ruffle = 1 + Math.sin(ang * 10 + elev * 8) * 0.16 + Math.cos(ang * 15) * 0.08;
      pos.setXYZ(i, x * ruffle, y * ruffle, z * 0.72 * ruffle);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a curved pointed botanical leaf blade (mango / ashoka leaf) arching naturally outward.
 */
function createBotanicalLeafGeo(length = 0.22, width = 0.07) {
  const geo = new THREE.PlaneGeometry(width, length, 4, 8);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    // Narrow petiole base swelling gently in mid-blade, tapering to a sharp botanical drip-tip
    const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const xFinal = x * profile;
    const zArch = Math.sin(t * Math.PI) * 0.025 + Math.abs(xFinal) * 0.35 - Math.pow(t, 2.2) * 0.04;
    pos.setXYZ(i, xFinal, y, zArch);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a pointed teardrop Jasmine (Belphool / Rajanigandha) flower bud.
 */
function createJasmineBudGeo(radius = 0.032, length = 0.075) {
  const pts = [
    new THREE.Vector2(0.002, -length * 0.65),
    new THREE.Vector2(radius * 0.65, -length * 0.25),
    new THREE.Vector2(radius, length * 0.1),
    new THREE.Vector2(radius * 0.75, length * 0.35),
    new THREE.Vector2(0.003, length * 0.45)
  ];
  return new THREE.LatheGeometry(pts, 12);
}

/**
 * Sculpts a natural volumetric 3D cloud puff geometry with cool atmospheric slate-blue
 * undersides and warm sunlit cream-white crests so clouds have real 3D depth instead of flat white blobs.
 */
function createShadedCloudGeo(radius = 1.0) {
  const geo = new THREE.SphereGeometry(radius, 22, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const topCol = new THREE.Color(0xfffcf6);
  const midCol = new THREE.Color(0xeef4fd);
  const botCol = new THREE.Color(0x9fb8db);
  const work = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle organic cloud-puff bumpiness + flatter atmospheric base
    const bump = 1 + Math.sin(x * 3.1 + z * 2.7) * 0.08 + Math.cos(y * 4.2 + x * 2.1) * 0.05;
    const ny = y / radius;
    const flatten = ny < 0 ? 0.62 : 1.0;
    pos.setXYZ(i, x * bump, y * bump * flatten, z * bump);

    const hT = THREE.MathUtils.clamp((ny + 0.65) / 1.5, 0, 1);
    if (hT < 0.5) {
      work.lerpColors(botCol, midCol, hT * 2);
    } else {
      work.lerpColors(midCol, topCol, (hT - 0.5) * 2);
    }
    colors[i * 3] = work.r;
    colors[i * 3 + 1] = work.g;
    colors[i * 3 + 2] = work.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createCloudCluster(cloudMat, { scaleX = 1.6, scaleY = 0.65, scaleZ = 1.8 } = {}) {
  const cluster = new THREE.Group();
  const puffs = [
    [0, 0, 0, 1.0],
    [-0.75, -0.1, 0.3, 0.78],
    [0.78, -0.08, -0.22, 0.82],
    [0.18, 0.24, 0.25, 0.72],
    [-0.38, 0.16, -0.42, 0.68],
    [0.45, -0.12, 0.58, 0.64]
  ];
  puffs.forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(createShadedCloudGeo(r), cloudMat);
    puff.position.set(px * scaleX * 0.55, py * scaleY * 0.8, pz * scaleZ * 0.55);
    puff.scale.set(scaleX, scaleY, scaleZ);
    cluster.add(puff);
  });
  return cluster;
}

/**
 * Builds a carved fluted royal palace stone column with stepped plinth,
 * lotus pedestal collar, golden Kumbha necking bands, and corbelled bracket capital.
 */
function createRoyalStoneColumn(stoneMat, terraceMat, goldMat, { height = 2.15, radius = 0.165 } = {}) {
  const col = new THREE.Group();

  // 3-tier stepped stone plinth & carved pedestal
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.76), terraceMat);
  step1.position.y = 0.07;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.6), stoneMat);
  step2.position.y = 0.19;
  const lotusBase = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.27, 0),
        new THREE.Vector2(0.24, 0.06),
        new THREE.Vector2(0.18, 0.14),
        new THREE.Vector2(radius * 1.04, 0.2)
      ],
      20
    ),
    stoneMat
  );
  lotusBase.position.y = 0.24;
  col.add(step1, step2, lotusBase);

  // Fluted 12-lobe carved stone shaft tapering naturally upward
  const shaftH = height - 0.56;
  const shaftGeo = new THREE.CylinderGeometry(radius * 0.88, radius * 1.02, shaftH, 36, 8);
  const pos = shaftGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const angle = Math.atan2(z, x);
      const flute = Math.sin(angle * 12) * 0.009;
      const scale = (r + flute) / r;
      pos.setXYZ(i, x * scale, y, z * scale);
    }
  }
  shaftGeo.computeVertexNormals();
  const shaft = new THREE.Mesh(shaftGeo, stoneMat);
  shaft.position.y = 0.42 + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  col.add(shaft);

  // Burnished antique-gold Kumbha rings & carved necking collars
  [0.52, height * 0.52, height - 0.22].forEach((ry, idx) => {
    const rr = idx === 2 ? radius * 0.96 : radius * 1.04;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.022, 10, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    col.add(ring);
  });

  // Corbelled royal bracket capital supporting the archway spandrels
  const capNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.48, radius * 0.92, 0.16, 12),
    stoneMat
  );
  capNeck.position.y = height - 0.08;
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), terraceMat);
  abacus.position.y = height + 0.05;
  abacus.castShadow = true;
  col.add(capNeck, abacus);

  return col;
}

/**
 * Sculpts an authentic Royal Chhatri (palace cupola dome pavilion with 4 corner colonnettes,
 * overhanging Chhajja stone eaves, fluted lotus-ribbed dome, and golden Kalash pinnacle finial).
 */
function createRoyalChhatriDome(stoneMat, marbleMat, goldMat, scale = 1.0) {
  const chhatri = new THREE.Group();

  // Overhanging Chhajja sloped stone eaves brim
  const eaves = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.46 * scale, 0.1 * scale, 8), stoneMat);
  eaves.position.y = 0.05 * scale;
  eaves.castShadow = true;
  chhatri.add(eaves);

  // Fluted ivory-marble Lotus Onion Dome (Gumbad)
  const domePts = [
    new THREE.Vector2(0.3 * scale, 0.08 * scale),
    new THREE.Vector2(0.34 * scale, 0.2 * scale),
    new THREE.Vector2(0.31 * scale, 0.34 * scale),
    new THREE.Vector2(0.18 * scale, 0.46 * scale),
    new THREE.Vector2(0.05 * scale, 0.52 * scale),
    new THREE.Vector2(0.004 * scale, 0.54 * scale)
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 32);
  const dPos = domeGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    const z = dPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.04 * scale) {
      const a = Math.atan2(z, x);
      const rib = Math.sin(a * 16) * 0.007 * scale;
      const s = (r + rib) / r;
      dPos.setXYZ(i, x * s, y, z * s);
    }
  }
  domeGeo.computeVertexNormals();
  const dome = new THREE.Mesh(domeGeo, marbleMat);
  dome.castShadow = true;
  chhatri.add(dome);

  // Inverted lotus cap + multi-tiered golden Kalash spire finial
  const lotusCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.04 * scale, 0.05 * scale, 12), goldMat);
  lotusCap.position.y = 0.54 * scale;
  const k1 = new THREE.Mesh(new THREE.SphereGeometry(0.048 * scale, 12, 10), goldMat);
  k1.position.y = 0.6 * scale;
  const k2 = new THREE.Mesh(new THREE.SphereGeometry(0.03 * scale, 10, 8), goldMat);
  k2.position.y = 0.665 * scale;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.014 * scale, 0.14 * scale, 8), goldMat);
  spire.position.y = 0.74 * scale;
  chhatri.add(lotusCap, k1, k2, spire);

  return chhatri;
}

/**
 * Builds a complete King-Dynasty Royal Heaven Gate (Swarga Dwar) with Twin Fluted Columns,
 * Spiraling Floral & Mango-Leaf Vines, Carved Multi-Cusped Palace Archway, Spandrel Niches,
 * Kangoora Crown Battlements, Draped Natural Ruffled Marigold-Rose-Jasmine Swags, Hanging Brass Bells,
 * and Royal Chhatri Lotus Domes.
 */
function createRoyalDynastyGate({
  span = 2.42,
  pillarH = 1.92,
  showSideChhatris = true,
  showCentralChhatri = true,
  stoneMat,
  terraceMat,
  marbleMat,
  nicheMat,
  goldMat,
  blossomGeo,
  leafGeo,
  budGeo,
  marigoldOrangeMat,
  marigoldYellowMat,
  roseAccentMat,
  jasmineMat,
  leafMat
}) {
  const gate = new THREE.Group();

  // Left & Right Royal Fluted Columns + Spiraling Vines + Mangal Ghat + Plinth Aarti Diya
  [-1, 1].forEach((side) => {
    const col = createRoyalStoneColumn(stoneMat, terraceMat, goldMat, { height: pillarH });
    col.position.x = side * span;
    gate.add(col);

    // Spiral organic mango-leaf & ruffled marigold vine wrapping down each column shaft
    const vineSteps = 14;
    for (let v = 0; v < vineSteps; v++) {
      const vt = v / (vineSteps - 1);
      const ang = vt * Math.PI * 3.2 * side + (side > 0 ? 0 : Math.PI);
      const vy = 0.48 + vt * (pillarH - 0.68);
      const vr = 0.175;
      const fx = side * span + Math.cos(ang) * vr;
      const fz = Math.sin(ang) * vr;
      const flower = new THREE.Mesh(
        blossomGeo,
        v % 4 === 0 ? roseAccentMat : v % 2 === 0 ? marigoldOrangeMat : marigoldYellowMat
      );
      flower.scale.setScalar(0.68);
      flower.position.set(fx, vy, fz);
      flower.lookAt(fx + Math.cos(ang), vy, fz + Math.sin(ang));
      gate.add(flower);

      if (v % 2 === 1) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.scale.setScalar(0.65);
        leaf.position.set(fx, vy - 0.02, fz);
        leaf.rotation.set(0.7, -ang, 0.3 * side);
        gate.add(leaf);
      }
    }

    const ghat = createMangalGhat(leafGeo);
    ghat.position.set(side * (span - 0.18), 0.14, 0.44);
    ghat.scale.setScalar(0.84);
    gate.add(ghat);

    // Lit terracotta Aarti Diya resting on outer corner of stepped column plinth
    const diya = createDiya();
    diya.position.set(side * (span + 0.24), 0.14, 0.32);
    diya.scale.setScalar(0.82);
    gate.add(diya);

    if (showSideChhatris) {
      const sideDome = createRoyalChhatriDome(terraceMat, marbleMat, goldMat, 0.64);
      sideDome.position.set(side * span, pillarH + 0.72, 0);
      gate.add(sideDome);
    }
  });

  // Carved Cusped Mughal-Rajput-Bengali Archway Lintel & Spandrel Beam bridging the columns cleanly
  const archBaseY = pillarH - 0.14;
  const lintelTopY = pillarH + 0.64;
  const outerW = span + 0.36;
  const innerW = span - 0.22;

  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-outerW, archBaseY);
  spandrelShape.lineTo(-outerW, lintelTopY);
  spandrelShape.lineTo(outerW, lintelTopY);
  spandrelShape.lineTo(outerW, archBaseY);
  spandrelShape.lineTo(innerW, archBaseY);

  // Build 5-lobed cusped palace arch curve cleanly from right (+innerW) to left (-innerW)
  const cuspPts = [];
  const cusps = 5;
  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 (right) -> 1 (left)
    const ang = t * Math.PI;
    const baseR = innerW;
    const archH = 0.66;
    const cuspWave = Math.abs(Math.sin(t * Math.PI * cusps)) * 0.085;
    const px = Math.cos(ang) * (baseR - cuspWave * 0.6);
    const py = archBaseY + Math.sin(ang) * archH + cuspWave;
    cuspPts.push(new THREE.Vector2(px, py));
  }
  cuspPts.forEach((pt) => spandrelShape.lineTo(pt.x, pt.y));
  spandrelShape.lineTo(-outerW, archBaseY);

  const archGeo = new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2
  });
  archGeo.translate(0, 0, -0.17);
  const archStone = new THREE.Mesh(archGeo, stoneMat);
  archStone.castShadow = true;
  archStone.receiveShadow = true;
  gate.add(archStone);

  // Gleaming Gold Carved Scallop Border tracing the cusped inner arch front & back
  const cuspCurve3 = new THREE.CatmullRomCurve3(cuspPts.map((pt) => new THREE.Vector3(pt.x, pt.y, 0.19)));
  const cuspTrimFront = new THREE.Mesh(new THREE.TubeGeometry(cuspCurve3, 56, 0.024, 8, false), goldMat);
  const cuspCurveBack = new THREE.CatmullRomCurve3(cuspPts.map((pt) => new THREE.Vector3(pt.x, pt.y, -0.19)));
  const cuspTrimBack = new THREE.Mesh(new THREE.TubeGeometry(cuspCurveBack, 56, 0.024, 8, false), goldMat);
  gate.add(cuspTrimFront, cuspTrimBack);

  // Carved Lotus Keystone Finial at arch center apex
  const keystone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 12), goldMat);
  keystone.rotation.x = Math.PI;
  keystone.position.set(0, archBaseY + 0.68, 0.19);
  gate.add(keystone);

  // Overhanging Royal Crown Cornice Beam + Carved Antique-Gold Frieze Trim + Kangoora Merlons
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(outerW * 2 + 0.18, 0.1, 0.54), terraceMat);
  cornice.position.y = lintelTopY + 0.04;
  cornice.castShadow = true;
  const friezeGold = new THREE.Mesh(new THREE.BoxGeometry(outerW * 2 + 0.06, 0.045, 0.42), goldMat);
  friezeGold.position.y = lintelTopY - 0.06;
  gate.add(cornice, friezeGold);

  // Carved sandstone Kangoora parapet merlons along top cornice
  for (let mx = -outerW + 0.45; mx <= outerW - 0.45; mx += 0.34) {
    if (showCentralChhatri && Math.abs(mx) < 0.45) continue;
    const merlon = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.13, 6), terraceMat);
    merlon.position.set(mx, lintelTopY + 0.145, 0.16);
    gate.add(merlon);
  }

  // Recessed Palace Spandrel Niches (Aala) & Carved Gold Lotus Rosette Medallions
  [-1, 1].forEach((side) => {
    const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.04), nicheMat);
    nicheFrame.position.set(side * (span * 0.68), archBaseY + 0.44, 0.172);
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), goldMat);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(side * (span * 0.68), archBaseY + 0.48, 0.19);
    gate.add(nicheFrame, rosette);
  });

  // Lush Organic Ruffled Marigold, Crimson Rose, Jasmine & Pointed Mango-Leaf Festoons
  const swags = [
    [-innerW * 0.92, -innerW * 0.28],
    [-innerW * 0.34, innerW * 0.34],
    [innerW * 0.28, innerW * 0.92]
  ];
  swags.forEach(([xStart, xEnd], swagIdx) => {
    const midX = (xStart + xEnd) * 0.5;
    const anchorY = archBaseY + Math.sin(Math.acos(THREE.MathUtils.clamp(midX / innerW, -1, 1))) * 0.48;
    const dip = 0.27;
    const steps = 13;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const fx = THREE.MathUtils.lerp(xStart, xEnd, u);
      const fy = anchorY - Math.sin(u * Math.PI) * dip;
      const isCenter = Math.abs(s - steps * 0.5) < 0.9;
      const flowerMat = isCenter
        ? roseAccentMat
        : (s + swagIdx) % 3 === 0
          ? marigoldYellowMat
          : marigoldOrangeMat;

      const flower = new THREE.Mesh(blossomGeo, flowerMat);
      flower.scale.setScalar(isCenter ? 1.15 : 0.92 + (s % 2) * 0.12);
      flower.position.set(fx, fy, 0.17);
      flower.rotation.set(0.2 * (s % 3 - 1), 0.3 * (s % 2), s * 0.55);
      gate.add(flower);

      // Curved tapered mango leaf pairs tucked naturally behind blossoms
      if (s % 2 === 0 && u > 0.1 && u < 0.9) {
        [-1, 1].forEach((ls) => {
          const leaf = new THREE.Mesh(leafGeo, leafMat);
          leaf.scale.setScalar(0.55);
          leaf.position.set(fx + ls * 0.02, fy + 0.04, 0.155);
          leaf.rotation.set(0.5, ls * 0.3, -ls * 0.95);
          gate.add(leaf);
        });
      }

      // Delicate dangling Jasmine (Belphool) bud & rose-bud tassels
      if (s === Math.floor(steps / 2) || s === 3 || s === steps - 3) {
        const stemLen = s === Math.floor(steps / 2) ? 3 : 2;
        const thread = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, stemLen * 0.095, 5),
          leafMat
        );
        thread.position.set(fx, fy - stemLen * 0.048, 0.17);
        gate.add(thread);
        for (let d = 1; d <= stemLen; d++) {
          const isBottomTip = d === stemLen;
          const drop = new THREE.Mesh(
            isBottomTip ? blossomGeo : budGeo,
            isBottomTip ? (s === Math.floor(steps / 2) ? roseAccentMat : marigoldOrangeMat) : jasmineMat
          );
          drop.scale.setScalar(isBottomTip ? 0.58 : 0.85);
          drop.position.set(fx, fy - d * 0.095, 0.17);
          gate.add(drop);
        }
      }
    }
  });

  // Twin Hanging Brass Temple Bells (Ghanta) inside left & right arch corners
  [-1, 1].forEach((side) => {
    const bellGroup = new THREE.Group();
    bellGroup.position.set(side * (innerW - 0.28), archBaseY + 0.28, 0.02);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), goldMat);
    chain.position.y = -0.12;
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.13, 14), goldMat);
    bell.position.y = -0.26;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), goldMat);
    clapper.position.y = -0.32;
    bellGroup.add(chain, bell, clapper);
    gate.add(bellGroup);
  });

  if (showCentralChhatri) {
    // Grand Central Royal Palace Pavilion Chhatri Dome crowning the King-Dynasty Gate inside camera sky headroom
    const pavilionCols = [
      [-0.24, -0.18],
      [0.24, -0.18],
      [-0.24, 0.18],
      [0.24, 0.18]
    ];
    pavilionCols.forEach(([px, pz]) => {
      const miniCol = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.28, 10), stoneMat);
      miniCol.position.set(px, lintelTopY + 0.22, pz);
      gate.add(miniCol);
    });
    const centerDome = createRoyalChhatriDome(terraceMat, marbleMat, goldMat, 0.96);
    centerDome.position.set(0, lintelTopY + 0.34, 0);
    gate.add(centerDome);
  }

  return gate;
}

function createMangalGhat(leafGeo) {
  const ghat = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a143, metalness: 0.76, roughness: 0.26 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x266f2f, roughness: 0.48, side: THREE.DoubleSide });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.88 });

  // Sculpted rounded brass Kalash pot via LatheGeometry
  const potPts = [
    new THREE.Vector2(0.09, 0.0),
    new THREE.Vector2(0.2, 0.12),
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.11, 0.34),
    new THREE.Vector2(0.145, 0.41),
    new THREE.Vector2(0.12, 0.42)
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 24), brassMat);

  // Curved natural Mango leaves (Aam Pata) fanning gracefully outward
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.setScalar(1.05);
    leaf.position.set(Math.cos(a) * 0.09, 0.4, Math.sin(a) * 0.09);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = 0.82;
    ghat.add(leaf);
  }

  const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), coconutMat);
  coconut.scale.set(0.95, 1.15, 0.95);
  coconut.position.y = 0.48;

  ghat.add(pot, coconut);
  return ghat;
}

function createDiya() {
  const diya = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({ color: 0x994827, roughness: 0.82 });
  const oilMat = new THREE.MeshPhysicalMaterial({ color: 0x3b1f0b, roughness: 0.12, clearcoat: 0.8 });
  const outerFlameMat = new THREE.MeshBasicMaterial({ color: 0xff8c24, transparent: true, opacity: 0.86 });
  const coreFlameMat = new THREE.MeshBasicMaterial({ color: 0xfff5c0 });

  // Carved natural terracotta Diya bowl
  const bowlPts = [
    new THREE.Vector2(0.06, 0),
    new THREE.Vector2(0.135, 0.055),
    new THREE.Vector2(0.115, 0.075),
    new THREE.Vector2(0.055, 0.03)
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 20), clayMat);

  const oilPool = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.014, 16), oilMat);
  oilPool.position.y = 0.045;

  const flame = new THREE.Group();
  flame.position.y = 0.072;
  const outerTear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.13, 12), outerFlameMat);
  outerTear.position.y = 0.055;
  const innerTear = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.085, 10), coreFlameMat);
  innerTear.position.y = 0.04;
  flame.add(outerTear, innerTear);
  flame.userData.isFlame = true;

  diya.add(bowl, oilPool, flame);
  return diya;
}

/**
 * Builds the 5-chapter Bengali Wedding Walkway, Alpona Mandalas,
 * Floral Mandap Arches, Flickering Diyas, and Floating Sky Lanterns.
 */
export function createBengaliEnvironment(scene, assetPrefix = '') {
  const envGroup = new THREE.Group();

  // Enchanted starlit twilight dome (indigo zenith -> warm rose-gold horizon)
  const skyTex = createFairytaleSkyTexture();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 36, 24),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  envGroup.add(skyDome);

  // Deep atmospheric cloud sea far below the elevated wedding walkway (natural altitude depth)
  const cloudFloorTex = createHeavenCloudFloorTexture();
  const groundGeo = new THREE.PlaneGeometry(180, 180);
  const groundMat = new THREE.MeshStandardMaterial({
    map: cloudFloorTex,
    color: 0xd0e2f8,
    roughness: 0.96,
    metalness: 0.0
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.82;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Volumetric 3D shaded clouds billowing below & beside the marble courtyard bridge
  const cloudMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0
  });
  const driftingClouds = [];
  for (let z = -34; z <= 32; z += 3.8) {
    [-1, 1].forEach((side, sIdx) => {
      // Near-bridge fluffy 3D cloud billows kissing the sides of the sandstone terrace
      const nearCloud = createCloudCluster(cloudMat, {
        scaleX: 1.65 + ((Math.abs(z) * 7 + sIdx) % 3) * 0.22,
        scaleY: 0.68,
        scaleZ: 1.95
      });
      nearCloud.position.set(side * (3.25 + (Math.abs(z) % 1.2) * 0.4), -0.45, z + side * 0.7);
      nearCloud.userData = { baseX: nearCloud.position.x, phase: z * 0.4 + sIdx, speed: 0.22 };
      envGroup.add(nearCloud);
      driftingClouds.push(nearCloud);

      // Outer deep valley clouds rolling softly out toward the sunlit horizon
      const outerCloud = createCloudCluster(cloudMat, {
        scaleX: 2.8,
        scaleY: 0.95,
        scaleZ: 3.1
      });
      outerCloud.position.set(side * (7.2 + (Math.abs(z * 1.3) % 4.5)), -0.62, z - side * 1.1);
      outerCloud.userData = { baseX: outerCloud.position.x, phase: z * 0.25 - sIdx, speed: 0.14 };
      envGroup.add(outerCloud);
      driftingClouds.push(outerCloud);
    });
  }

  // High distant floating clouds visible softly in the upper sky
  for (let i = 0; i < 14; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const skyCloud = createCloudCluster(cloudMat, { scaleX: 2.6, scaleY: 0.72, scaleZ: 2.2 });
    skyCloud.position.set(side * (7.2 + (i % 4) * 3.2), 4.8 + (i % 3) * 1.2, -32 + i * 4.4);
    skyCloud.userData = { baseX: skyCloud.position.x, phase: i * 0.9, speed: 0.11 };
    envGroup.add(skyCloud);
    driftingClouds.push(skyCloud);
  }

  // Carved Cream-Marble & Sandstone Celestial Courtyard Bridge supporting the Benarasi runner
  const marbleTex = createMarbleDeckTexture();
  const marbleMat = new THREE.MeshStandardMaterial({
    map: marbleTex,
    roughness: 0.42,
    metalness: 0.05
  });
  const sandstoneCurbMat = new THREE.MeshStandardMaterial({
    color: 0xd9b382,
    roughness: 0.62,
    metalness: 0.08
  });

  const marbleDeck = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 65), marbleMat);
  marbleDeck.position.set(0, -0.11, 0);
  marbleDeck.receiveShadow = true;
  envGroup.add(marbleDeck);

  [-1.92, 1.92].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 65), sandstoneCurbMat);
    curb.position.set(cx, 0.02, 0);
    curb.receiveShadow = true;
    envGroup.add(curb);
  });

  // Crimson & Gold Benarasi Walkway Runner (-28 to +28 along Z)
  const runnerTex = createWalkwayRunnerTexture();
  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 62),
    new THREE.MeshStandardMaterial({ map: runnerTex, roughness: 0.48, metalness: 0.08 })
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.y = 0.012;
  runner.receiveShadow = true;
  envGroup.add(runner);

  // 5 Chapter Alpona Mandala Platforms along Z (-24 -> +24)
  const alponaTex = createAlponaMandalaTexture();
  const alponaMat = new THREE.MeshStandardMaterial({
    map: alponaTex,
    transparent: true,
    roughness: 0.6
  });

  const chapterZs = [-24, -12, 0, 12, 24];
  chapterZs.forEach((z, idx) => {
    const scale = idx === 4 ? 5.2 : 3.7;
    const mandala = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale), alponaMat);
    mandala.rotation.x = -Math.PI / 2;
    mandala.position.set(0, 0.022, z);
    mandala.receiveShadow = true;
    envGroup.add(mandala);
  });

  // Carved Sandstone & Ivory-Marble Royal Dynasty Gates (Grand Triple-Chhatri Crown at Start & Finale!)
  const sandstoneTex = createRoyalSandstoneTexture();
  const royalStoneMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    roughness: 0.68,
    metalness: 0.04
  });
  const palaceMarbleMat = new THREE.MeshPhysicalMaterial({
    map: marbleTex,
    color: 0xfbf7ef,
    roughness: 0.34,
    clearcoat: 0.18
  });
  const gateGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe3b14a,
    metalness: 0.78,
    roughness: 0.24
  });
  const archStoneNicheMat = new THREE.MeshStandardMaterial({
    color: 0xb99164,
    roughness: 0.76
  });

  // Shared full-bleed opaque blossom & botanical leaf materials/geometries across every gate
  const blossomTex = createSolidMarigoldTexture();
  const gateBlossomGeo = createRuffledBlossomGeo(0.07);
  const gateLeafGeo = createBotanicalLeafGeo(0.22, 0.072);
  const gateBudGeo = createJasmineBudGeo(0.028, 0.07);
  const marigoldOrangeMat = new THREE.MeshStandardMaterial({
    map: blossomTex,
    color: 0xf6821c,
    roughness: 0.7
  });
  const marigoldYellowMat = new THREE.MeshStandardMaterial({
    map: blossomTex,
    color: 0xf8c628,
    roughness: 0.7
  });
  const roseAccentMat = new THREE.MeshStandardMaterial({
    map: blossomTex,
    color: 0xd01e3a,
    roughness: 0.66
  });
  const gateJasmineMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.48 });
  const gateLeafMat = new THREE.MeshStandardMaterial({
    color: 0x246a2c,
    roughness: 0.56,
    side: THREE.DoubleSide
  });

  // Sculpted Royal Sandstone Courtyard Bollards lining both marble curbs
  for (let bz = -29; bz <= 29; bz += 4.8) {
    [-1.92, 1.92].forEach((bx) => {
      const bollard = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 0.42, 10), sandstoneCurbMat);
      post.position.y = 0.21;
      const lotusKnob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), royalStoneMat);
      lotusKnob.position.y = 0.45;
      bollard.add(post, lotusKnob);
      bollard.position.set(bx, 0.04, bz);
      envGroup.add(bollard);
    });
  }

  const archZs = [-27.6, -16, -5, 6, 17, 25.5];
  const diyaFlames = [];
  archZs.forEach((z, idx) => {
    const isGrandGate = idx === 0 || idx === archZs.length - 1;
    const gate = createRoyalDynastyGate({
      span: 2.38,
      pillarH: isGrandGate ? 1.94 : 1.9,
      showSideChhatris: true,
      showCentralChhatri: isGrandGate,
      stoneMat: royalStoneMat,
      terraceMat: sandstoneCurbMat,
      marbleMat: palaceMarbleMat,
      nicheMat: archStoneNicheMat,
      goldMat: gateGoldMat,
      blossomGeo: gateBlossomGeo,
      leafGeo: gateLeafGeo,
      budGeo: gateBudGeo,
      marigoldOrangeMat,
      marigoldYellowMat,
      roseAccentMat,
      jasmineMat: gateJasmineMat,
      leafMat: gateLeafMat
    });
    gate.position.set(0, 0, z);
    gate.traverse((child) => {
      if (child.userData.isFlame) diyaFlames.push(child);
    });
    envGroup.add(gate);
  });

  // Royal Corner Palace Flanking Columns framing the Chapter 5 Sanctuary (z = 24)
  [-3.15, 3.15].forEach((x) => {
    const c1 = createRoyalStoneColumn(royalStoneMat, sandstoneCurbMat, gateGoldMat, { height: 2.35 });
    c1.position.set(x, 0, 22.4);
    const c2 = createRoyalStoneColumn(royalStoneMat, sandstoneCurbMat, gateGoldMat, { height: 2.35 });
    c2.position.set(x, 0, 25.6);
    envGroup.add(c1, c2);
  });

  // Earthen Diyas (Pradip) lining the walkway
  for (let z = -26; z <= 26; z += 3.2) {
    [-1.85, 1.85].forEach((x) => {
      const diya = createDiya();
      diya.position.set(x, 0.01, z);
      envGroup.add(diya);
      diya.traverse((child) => {
        if (child.userData.isFlame) diyaFlames.push(child);
      });
    });
  }

  // Floating Sky Lanterns (Fanush)
  const lanterns = [];
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xff6a1a,
    emissiveIntensity: 0.9,
    roughness: 0.4,
    transparent: true,
    opacity: 0.9
  });

  for (let i = 0; i < 24; i++) {
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.34, 10), lanternMat);
    const side = i % 2 === 0 ? -1 : 1;
    lantern.position.set(
      side * (3.5 + Math.random() * 8),
      3.8 + Math.random() * 5.5,
      -26 + Math.random() * 54
    );
    lantern.userData = {
      baseY: lantern.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.45 + Math.random() * 0.4
    };
    envGroup.add(lantern);
    lanterns.push(lantern);
  }

  scene.add(envGroup);

  // Ornate 3D Golden Memory Portrait Frames along the walkway
  const texLoader = new THREE.TextureLoader();
  const frameGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe3b14a,
    metalness: 0.72,
    roughness: 0.28
  });
  const frameBackMat = new THREE.MeshStandardMaterial({ color: 0x3f0812, roughness: 0.7 });

  function addPortraitStand(imagePath, x, z, rotY, aspect = 0.72) {
    const stand = new THREE.Group();
    const h = 1.85;
    const w = h * aspect;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.35, 12), frameGoldMat);
    post.position.y = 0.675;
    stand.add(post);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.06), frameGoldMat);
    backing.position.y = 1.85;
    stand.add(backing);

    const innerRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.07), frameBackMat);
    innerRim.position.y = 1.85;
    stand.add(innerRim);

    const tex = texLoader.load(imagePath);
    tex.colorSpace = THREE.SRGBColorSpace;
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    art.position.set(0, 1.85, 0.042);
    stand.add(art);

    // Top natural marigold flower accent on portrait frame
    const flower = new THREE.Mesh(gateBlossomGeo, marigoldOrangeMat);
    flower.scale.setScalar(1.15);
    flower.position.set(0, 1.85 + h / 2 + 0.1, 0.04);
    stand.add(flower);

    stand.position.set(x, 0, z);
    stand.rotation.y = rotY;
    envGroup.add(stand);
  }

  addPortraitStand(`${assetPrefix}assets/couple-mandap.jpg`, 2.35, -21, -0.38, 0.67);
  addPortraitStand(`${assetPrefix}assets/couple-gaye-holud.jpg`, -2.35, -12, 0.38, 0.67);
  addPortraitStand(`${assetPrefix}assets/couple-subho-drishti.jpg`, 2.35, -1.5, -0.38, 1.33);
  addPortraitStand(`${assetPrefix}assets/couple-saat-paak.jpg`, -2.35, 1.5, 0.38, 1.33);
  addPortraitStand(`${assetPrefix}assets/couple-sindoor.jpg`, 2.35, 12, -0.38, 1.0);
  addPortraitStand(`${assetPrefix}assets/couple-bou-bhaat.jpg`, -2.35, 14.5, 0.38, 0.67);

  // Natural atmospheric golden-hour sky horizon palettes (matches real daylight-to-dusk sky)
  const chapterThemes = [
    { bg: new THREE.Color(0x9ec1eb), light: new THREE.Color(0xfff1d4) }, // 1: Celestial Blue Morning
    { bg: new THREE.Color(0xdccdb8), light: new THREE.Color(0xffe9aa) }, // 2: Warm Golden Hour
    { bg: new THREE.Color(0xd8c3ce), light: new THREE.Color(0xffe2ca) }, // 3: Soft Rose Clouds
    { bg: new THREE.Color(0x9eb3dc), light: new THREE.Color(0xffdfc0) }, // 4: Serene Dusk Horizon
    { bg: new THREE.Color(0xe6d6c2), light: new THREE.Color(0xfff3d4) }  // 5: Forever Sunlit Sky
  ];

  const workingBg = new THREE.Color();

  function update(dt, elapsed, progress, keyLight) {
    // Flicker earthen Diya flames
    for (let i = 0; i < diyaFlames.length; i++) {
      const f = diyaFlames[i];
      const pulse = 0.88 + Math.sin(elapsed * 9.5 + i * 1.7) * 0.18;
      f.scale.set(1, pulse, 1);
    }

    // Gently breathe & drift heavenly white clouds
    for (let i = 0; i < driftingClouds.length; i++) {
      const c = driftingClouds[i];
      c.position.x = c.userData.baseX + Math.sin(elapsed * c.userData.speed + c.userData.phase) * 0.25;
    }

    // Drift floating Fanush sky lanterns
    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      l.position.y = l.userData.baseY + Math.sin(elapsed * l.userData.speed + l.userData.phase) * 0.38;
      l.rotation.y += dt * 0.25;
    }

    // Blend sky/fog mood smoothly based on scroll progress (0..1)
    const scaled = THREE.MathUtils.clamp(progress, 0, 1) * (chapterThemes.length - 1);
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const themeA = chapterThemes[idx];
    const themeB = chapterThemes[Math.min(idx + 1, chapterThemes.length - 1)];

    workingBg.lerpColors(themeA.bg, themeB.bg, frac);
    scene.background.lerp(workingBg, 0.08);
    if (scene.fog) scene.fog.color.copy(scene.background);

    if (keyLight) {
      keyLight.color.lerpColors(themeA.light, themeB.light, frac);
    }
  }

  return { group: envGroup, update };
}
