import * as THREE from 'three';
import { createBlossomTexture, createPetalTexture } from './textures.js';

/**
 * Sculpts a gently cupped & curled 3D flower petal mesh so Pushpa Brishti petals
 * catch natural sunlight & sky bounce instead of looking like flat paper quads.
 */
function createCurledPetalGeo(w = 0.095, h = 0.115) {
  const geo = new THREE.PlaneGeometry(w, h, 4, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (w * 0.5);
    const ny = y / (h * 0.5);
    // Natural petal bowl curvature + delicate curled tip lip
    const z = (nx * nx) * 0.016 - (ny * ny) * 0.01 + Math.max(0, ny) * 0.008;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a 3D multi-layered cupped whole flower blossom geometry (shallow saucer cup
 * + raised inner petal crown cross-card) for descending Marigold & Jasmine flowers.
 */
function create3DBlossomGeo(size = 0.135) {
  const baseGeo = new THREE.PlaneGeometry(size, size, 4, 4);
  const pos = baseGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y) / (size * 0.5);
    // Outer petals curve upward like a real blooming marigold/jasmine cup
    pos.setZ(i, Math.pow(Math.min(1.2, r), 1.6) * 0.022);
  }
  baseGeo.computeVertexNormals();
  return baseGeo;
}

/**
 * Creates natural multi-layered Pushpa Brishti (curled velvety rose/jasmine petals
 * paired with full blooming 3D marigold & shiuli blossoms falling from the sky).
 */
export function createWeddingParticles(scene) {
  const petalTex = createPetalTexture();
  const blossomTex = createBlossomTexture();

  // 1. Tumbling Curled Flower Petals (Velvet Red Rose, Pink Rose, Marigold Gold, Ivory Jasmine)
  const petalCount = 175;
  const petalColors = [
    new THREE.Color(0xc91a34), // Deep Red Rose
    new THREE.Color(0xe85a7a), // Soft Blush Rose
    new THREE.Color(0xf4961c), // Saffron Marigold
    new THREE.Color(0xfff5e4)  // Ivory Shiuli / Jasmine
  ];

  const petalGeo = createCurledPetalGeo(0.095, 0.115);
  const petalMat = new THREE.MeshStandardMaterial({
    map: petalTex,
    alphaTest: 0.2,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide
  });

  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const dummy = new THREE.Object3D();
  const petalState = [];

  for (let i = 0; i < petalCount; i++) {
    petalMesh.setColorAt(i, petalColors[i % petalColors.length]);
    petalState.push({
      x: (Math.random() - 0.5) * 6.0,
      y: 0.5 + Math.random() * 5.2,
      z: -24 + (Math.random() - 0.5) * 7.0,
      vy: 0.36 + Math.random() * 0.42,
      swayPhase: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.4,
      scale: 0.78 + Math.random() * 0.48
    });
  }
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  scene.add(petalMesh);

  // 2. Whole Blooming 3D Marigold, Rose & Jasmine Flowers mixed naturally into Pushpa Brishti
  const blossomCount = 68;
  const blossomColors = [
    new THREE.Color(0xf58c18), // Deep Orange Genda
    new THREE.Color(0xf7c228), // Golden Yellow Genda
    new THREE.Color(0xd82842), // Crimson Rose Blossom
    new THREE.Color(0xfff8ec)  // Pure Jasmine / Belphool
  ];
  const blossomGeo = create3DBlossomGeo(0.14);
  const blossomMat = new THREE.MeshStandardMaterial({
    map: blossomTex,
    alphaTest: 0.24,
    roughness: 0.68,
    metalness: 0.02,
    side: THREE.DoubleSide
  });

  const blossomMesh = new THREE.InstancedMesh(blossomGeo, blossomMat, blossomCount);
  const blossomState = [];
  for (let i = 0; i < blossomCount; i++) {
    blossomMesh.setColorAt(i, blossomColors[i % blossomColors.length]);
    blossomState.push({
      x: (Math.random() - 0.5) * 5.6,
      y: 0.6 + Math.random() * 5.4,
      z: -24 + (Math.random() - 0.5) * 6.8,
      vy: 0.42 + Math.random() * 0.38,
      swayPhase: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.9,
      scale: 0.75 + Math.random() * 0.5
    });
  }
  if (blossomMesh.instanceColor) blossomMesh.instanceColor.needsUpdate = true;
  scene.add(blossomMesh);

  let burstPower = 0;

  function triggerPetalBurst(coupleZ) {
    burstPower = 1.0;
    for (let i = 0; i < petalCount; i++) {
      const p = petalState[i];
      p.x = (Math.random() - 0.5) * 3.8;
      p.y = 2.6 + Math.random() * 2.8;
      p.z = coupleZ + (Math.random() - 0.5) * 3.4;
      p.vy = 0.65 + Math.random() * 0.75;
    }
    for (let i = 0; i < blossomCount; i++) {
      const b = blossomState[i];
      b.x = (Math.random() - 0.5) * 3.6;
      b.y = 2.7 + Math.random() * 2.7;
      b.z = coupleZ + (Math.random() - 0.5) * 3.2;
      b.vy = 0.72 + Math.random() * 0.65;
    }
  }

  function updateArray(items, count, mesh, dt, elapsed, coupleZ) {
    for (let i = 0; i < count; i++) {
      const p = items[i];
      p.y -= p.vy * dt * (1 + burstPower * 0.6);
      p.x += Math.sin(elapsed * 1.85 + p.swayPhase) * 0.32 * dt;
      p.z += Math.cos(elapsed * 1.35 + p.swayPhase) * 0.14 * dt;

      if (p.y < 0.04) {
        p.y = 4.0 + Math.random() * 2.2;
        p.x = (Math.random() - 0.5) * 5.6;
        p.z = coupleZ + (Math.random() - 0.5) * 6.8;
        p.vy = 0.36 + Math.random() * 0.42;
      }

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(
        elapsed * p.rotSpeed + p.swayPhase,
        elapsed * p.rotSpeed * 0.75 + p.swayPhase * 0.5,
        Math.sin(elapsed * 1.4 + p.swayPhase) * 0.85
      );
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function update(dt, elapsed, coupleZ) {
    burstPower = Math.max(0, burstPower - dt * 0.35);
    updateArray(petalState, petalCount, petalMesh, dt, elapsed, coupleZ);
    updateArray(blossomState, blossomCount, blossomMesh, dt, elapsed, coupleZ);
  }

  return { update, triggerPetalBurst };
}
