import * as THREE from 'three';
import { createAlponaMandalaTexture, createWalkwayRunnerTexture } from './textures.js';

function createMarigoldGarlandArc(radius = 2.65) {
  const arc = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf78c1f, roughness: 0.6 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf6c428, roughness: 0.6 });
  const jasmineMat = new THREE.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.5 });

  const count = 26;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const angle = Math.PI * t;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * (radius * 0.55) + 2.85;
    const mat = i % 3 === 0 ? yellowMat : orangeMat;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat);
    flower.position.set(x, y, 0);
    arc.add(flower);

    // Hanging jasmine & marigold tassels along top curve
    if (i % 4 === 2) {
      for (let d = 1; d <= 3; d++) {
        const drop = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 8, 6),
          d === 3 ? orangeMat : jasmineMat
        );
        drop.position.set(x, y - d * 0.14, 0);
        arc.add(drop);
      }
    }
  }
  return arc;
}

function createMangalGhat() {
  const ghat = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, metalness: 0.72, roughness: 0.28 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a7a33, roughness: 0.55 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.85 });

  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), brassMat);
  pot.scale.set(1, 0.88, 1);
  pot.position.y = 0.2;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.12, 16), brassMat);
  neck.position.y = 0.37;

  // Mango leaves (Aam Pata) fanning out
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 6), leafMat);
    leaf.position.set(Math.cos(a) * 0.12, 0.48, Math.sin(a) * 0.12);
    leaf.rotation.z = -Math.cos(a) * 0.8;
    leaf.rotation.x = Math.sin(a) * 0.8;
    ghat.add(leaf);
  }

  const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), coconutMat);
  coconut.scale.set(0.95, 1.15, 0.95);
  coconut.position.y = 0.49;

  ghat.add(pot, neck, coconut);
  return ghat;
}

function createDiya() {
  const diya = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({ color: 0x9e4c2a, roughness: 0.85 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd25a });

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.08, 14), clayMat);
  bowl.position.y = 0.04;

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 10), flameMat);
  flame.position.y = 0.14;
  flame.userData.isFlame = true;

  diya.add(bowl, flame);
  return diya;
}

function createFloralPillar() {
  const pillar = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8f1024, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe3b14a, metalness: 0.6, roughness: 0.32 });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf7941d, roughness: 0.6 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 16), goldMat);
  base.position.y = 0.11;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 3.0, 16), poleMat);
  shaft.position.y = 1.6;
  shaft.castShadow = true;

  // Spiral marigold rings on pillar
  for (let y = 0.7; y <= 2.7; y += 0.65) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.042, 8, 16), marigoldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    pillar.add(ring);
  }

  const ghat = createMangalGhat();
  ghat.position.set(0, 0.0, 0.44);
  ghat.scale.setScalar(0.85);

  pillar.add(base, shaft, ghat);
  return pillar;
}

/**
 * Builds the 5-chapter Bengali Wedding Walkway, Alpona Mandalas,
 * Floral Mandap Arches, Flickering Diyas, and Floating Sky Lanterns.
 */
export function createBengaliEnvironment(scene, assetPrefix = '') {
  const envGroup = new THREE.Group();

  // Floor & Ground
  const groundGeo = new THREE.PlaneGeometry(140, 140);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x260810,
    roughness: 0.92,
    metalness: 0.05
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Crimson & Gold Benarasi Walkway Runner (-28 to +28 along Z)
  const runnerTex = createWalkwayRunnerTexture();
  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 62),
    new THREE.MeshStandardMaterial({ map: runnerTex, roughness: 0.7 })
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

  // Floral Toran Arches placed at chapter gateways
  const archZs = [-18, -6, 6, 18];
  archZs.forEach((z) => {
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, z);

    const leftPillar = createFloralPillar();
    leftPillar.position.x = -2.65;
    const rightPillar = createFloralPillar();
    rightPillar.position.x = 2.65;

    const garland = createMarigoldGarlandArc(2.65);
    archGroup.add(leftPillar, rightPillar, garland);
    envGroup.add(archGroup);
  });

  // Grand Finale Mandap Pillars framing Chapter 5 (z = 24)
  [-3.1, 3.1].forEach((x) => {
    const p1 = createFloralPillar();
    p1.position.set(x, 0, 22.5);
    p1.scale.setScalar(1.18);
    const p2 = createFloralPillar();
    p2.position.set(x, 0, 25.5);
    p2.scale.setScalar(1.18);
    envGroup.add(p1, p2);
  });

  // Earthen Diyas (Pradip) lining the walkway
  const diyaFlames = [];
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

    // Top marigold flower accent on frame
    const flower = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf7941d, roughness: 0.55 })
    );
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

  // Chapter palette targets for smooth mood transitions
  const chapterThemes = [
    { bg: new THREE.Color(0x330813), light: new THREE.Color(0xffdba8) }, // 1: Subho Drishti
    { bg: new THREE.Color(0x4f270b), light: new THREE.Color(0xffe17d) }, // 2: Gaye Holud
    { bg: new THREE.Color(0x3f0e22), light: new THREE.Color(0xffc99e) }, // 3: Saat Paak
    { bg: new THREE.Color(0x190b2a), light: new THREE.Color(0xffb570) }, // 4: Sindoor Daan
    { bg: new THREE.Color(0x280818), light: new THREE.Color(0xffe6ad) }  // 5: Forever
  ];

  const workingBg = new THREE.Color();

  function update(dt, elapsed, progress, keyLight) {
    // Flicker earthen Diya flames
    for (let i = 0; i < diyaFlames.length; i++) {
      const f = diyaFlames[i];
      const pulse = 0.88 + Math.sin(elapsed * 9.5 + i * 1.7) * 0.18;
      f.scale.set(1, pulse, 1);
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
