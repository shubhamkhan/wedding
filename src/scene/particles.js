import * as THREE from 'three';
import { createPetalTexture } from './textures.js';

/**
 * Creates ambient floating golden sparkles and interactive Pushpa Brishti (flower petal shower)
 * centered around the walking couple.
 */
export function createWeddingParticles(scene) {
  const petalTex = createPetalTexture();

  // 1. Ambient golden sparkles / fireflies along the walkway
  const sparkleCount = 260;
  const sparklePos = new Float32Array(sparkleCount * 3);
  for (let i = 0; i < sparkleCount; i++) {
    sparklePos[i * 3] = (Math.random() - 0.5) * 14;
    sparklePos[i * 3 + 1] = 0.25 + Math.random() * 4.8;
    sparklePos[i * 3 + 2] = -28 + Math.random() * 58;
  }

  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
  const sparkleMat = new THREE.PointsMaterial({
    color: 0xffd77d,
    size: 0.085,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  scene.add(sparkles);

  // 2. Pushpa Brishti (Rose & Marigold falling petals)
  const petalCount = 150;
  const petalColors = [
    new THREE.Color(0xe62943), // Crimson Rose
    new THREE.Color(0xf7941d), // Marigold Orange
    new THREE.Color(0xf7c927), // Turmeric Gold
    new THREE.Color(0xff9eb5)  // Soft Pink
  ];

  const petalGeo = new THREE.PlaneGeometry(0.11, 0.14);
  const petalMat = new THREE.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const dummy = new THREE.Object3D();
  const petalState = [];

  for (let i = 0; i < petalCount; i++) {
    petalMesh.setColorAt(i, petalColors[i % petalColors.length]);
    petalState.push({
      x: (Math.random() - 0.5) * 5.5,
      y: 0.4 + Math.random() * 5.0,
      z: (Math.random() - 0.5) * 5.5,
      vy: 0.45 + Math.random() * 0.55,
      swayPhase: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.8,
      burstActive: false
    });
  }
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  scene.add(petalMesh);

  let burstPower = 0;

  function triggerPetalBurst(coupleZ) {
    burstPower = 1.0;
    for (let i = 0; i < petalCount; i++) {
      const p = petalState[i];
      p.x = (Math.random() - 0.5) * 3.6;
      p.y = 2.6 + Math.random() * 2.8;
      p.z = coupleZ + (Math.random() - 0.5) * 3.0;
      p.vy = 0.8 + Math.random() * 0.9;
      p.burstActive = true;
    }
  }

  function update(dt, elapsed, coupleZ) {
    burstPower = Math.max(0, burstPower - dt * 0.35);

    // Gently float sparkles
    const sArr = sparkleGeo.attributes.position.array;
    for (let i = 0; i < sparkleCount; i++) {
      sArr[i * 3 + 1] += Math.sin(elapsed * 1.4 + i) * 0.0022;
    }
    sparkleGeo.attributes.position.needsUpdate = true;

    // Update falling rose & marigold petals around coupleZ
    for (let i = 0; i < petalCount; i++) {
      const p = petalState[i];
      p.y -= p.vy * dt * (1 + burstPower * 0.65);
      p.x += Math.sin(elapsed * 2.1 + p.swayPhase) * 0.35 * dt;

      if (p.y < 0.04) {
        p.y = 3.8 + Math.random() * 2.2;
        p.x = (Math.random() - 0.5) * 5.2;
        p.z = coupleZ + (Math.random() - 0.5) * 6.5;
        p.vy = 0.45 + Math.random() * 0.55;
      }

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(
        elapsed * p.rotSpeed + p.swayPhase,
        elapsed * p.rotSpeed * 0.7,
        Math.sin(elapsed + p.swayPhase) * 0.8
      );
      dummy.updateMatrix();
      petalMesh.setMatrixAt(i, dummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  }

  return { update, triggerPetalBurst };
}
