import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createBenarasiSareeTexture,
  createBrideFaceTexture,
  createDhutiTexture,
  createGroomFaceTexture,
  createHairStrandTexture,
  createOrnaVeilTexture,
  createPaanLeafTextures,
  createPalluSareeRibbonTexture,
  createPanjabiTexture,
  createPixarEyeTexture,
  createSilkBumpTexture
} from './textures.js';

/**
 * Injects real-time WebGL GLSL cloth wave deformation into MeshPhysicalMaterial
 * so saree pleats, pallu, orna veil, and dhoti react organically to stride & breeze on the GPU.
 */
function applyClothFlutterShader(material, clothUniforms, {
  topY = 0.4,
  bottomY = -0.4,
  ampZ = 0.015,
  ampRadial = 0.008,
  phaseOffset = 0,
  key = 'default'
} = {}) {
  const spanY = Math.max(0.05, topY - bottomY);
  material.customProgramCacheKey = () => `wedding_cloth_${key}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clothUniforms.uTime;
    shader.uniforms.uWalk = clothUniforms.uWalk;
    shader.uniforms.uPhase = clothUniforms.uPhase;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWalk;
        uniform float uPhase;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          float clothH = clamp((${topY.toFixed(4)} - transformed.y) / ${spanY.toFixed(4)}, 0.0, 1.0);
          float clothW = clothH * clothH;
          float angle = atan(transformed.z + 0.0001, transformed.x + 0.0001);
          float legKick = sin(uPhase + ${phaseOffset.toFixed(4)} + angle * 1.4) * uWalk;
          float breeze = sin(uTime * 2.3 + transformed.x * 7.2 + transformed.y * 5.2) * 0.65
                       + cos(uTime * 3.4 + transformed.z * 8.1) * 0.35;
          transformed.z += (breeze * ${ampZ.toFixed(4)} + legKick * ${(ampZ * 1.85).toFixed(4)}) * clothW;
          transformed.x += sin(uTime * 1.9 + transformed.z * 6.5 + ${phaseOffset.toFixed(4)}) * ${ampRadial.toFixed(4)} * clothW;
        }`
      );
  };
  return material;
}

/**
 * Injects warm Fresnel subsurface wrap glow into skin materials in linear light space
 * for genuine film-style soft skin translucency on cheeks, ears, neck, and fingers.
 */
function applySkinSubsurfaceShader(material, { tint = 0xff6b47, strength = 0.2 } = {}) {
  const sssColor = new THREE.Color(tint);
  material.customProgramCacheKey = () => 'wedding_skin_sss_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSssTint = { value: sssColor };
    shader.uniforms.uSssStrength = { value: strength };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSssTint;
        uniform float uSssStrength;`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float sssFresnel = pow(max(0.0001, 1.0 - saturate(dot(geometryNormal, geometryViewDir))), 2.35);
        reflectedLight.indirectDiffuse += uSssTint * sssFresnel * uSssStrength;`
      );
  };
  return material;
}

/**
 * Sculpts an authentic 3D Pixar-style head mesh with brow ridge, orbital eye-socket recesses,
 * full apple cheeks, subtle mouth projection, narrowed temples, and tapered chin
 * (phiStart = -PI/2 so u=0.5 faces +Z).
 */
function createMoviePixarHeadGeo({ isBride = false }) {
  const geo = new THREE.SphereGeometry(0.31, 72, 54, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    v.y *= isBride ? 1.03 : 1.08;
    v.x *= isBride ? 0.91 : 0.93;
    v.z *= 0.95;

    // Gentle temple narrowing above the cheekbones
    if (v.y > 0.04 && v.y < 0.21 && v.z > 0) {
      v.x *= 0.945;
    }

    // Soft orbital eye-socket indentation so eyeballs nestle inside face naturally
    if (v.z > 0.14 && v.y > -0.025 && v.y < 0.085) {
      const ex = Math.abs(v.x) - 0.096;
      const ey = v.y - 0.026;
      const eyeDist = Math.hypot(ex, ey);
      if (eyeDist < 0.085) {
        const recess = Math.cos((eyeDist / 0.085) * (Math.PI * 0.5));
        v.z -= recess * 0.022;
      }
    }

    // Subtle brow arch ridge directly above eye sockets
    if (v.z > 0.16 && v.y >= 0.075 && v.y < 0.135) {
      const bx = Math.abs(v.x) - 0.092;
      if (Math.abs(bx) < 0.085) {
        v.z += (1 - Math.abs(bx) / 0.085) * 0.008;
      }
    }

    // Tapered jawline & rounded cute chin
    if (v.y < -0.045) {
      const chinT = Math.min(1, (-0.045 - v.y) / 0.28);
      const taper = isBride ? 1 - chinT * 0.31 : 1 - chinT * 0.21;
      v.x *= taper;
      if (v.z > 0) v.z *= 1 - chinT * 0.12;
    }

    // Soft rounded Pixar apple cheeks below outer eye corners
    if (v.z > 0.12 && v.y > -0.11 && v.y < 0.005) {
      const cx = Math.abs(v.x) - 0.132;
      const cy = v.y + 0.045;
      const cheekDist = Math.hypot(cx, cy);
      if (cheekDist < 0.095) {
        const swell = Math.cos((cheekDist / 0.095) * (Math.PI * 0.5));
        v.z += swell * 0.022;
        v.x += Math.sign(v.x) * swell * 0.008;
      }
    }

    // Subtle rounded mouth/philtrum projection for natural lip seating
    if (v.z > 0.18 && v.y > -0.14 && v.y < -0.045 && Math.abs(v.x) < 0.075) {
      const mDist = Math.hypot(v.x / 0.075, (v.y + 0.09) / 0.048);
      if (mDist < 1) {
        v.z += Math.cos(mDist * Math.PI * 0.5) * 0.011;
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createShubhamSculptedHair(hairMat) {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.324, 64, 44, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    const inFaceFront = v.z > 0.04 && v.y < 0.145 + Math.cos(v.x * 5.2) * 0.03;
    if (inFaceFront && Math.abs(v.x) < 0.255) {
      v.multiplyScalar(0.72);
    } else {
      if (v.y > 0.1 && v.z > -0.08) {
        const topFactor = Math.min(1, (v.y - 0.1) / 0.22);
        const waveRipple = Math.sin(v.x * 16 + v.z * 8) * 0.014 * topFactor;
        v.y += topFactor * 0.088 + waveRipple;
        v.z += topFactor * 0.04 * Math.max(0, v.z);
        v.x += topFactor * 0.015;
      }
      v.x *= 1.02;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const hairMesh = new THREE.Mesh(geo, hairMat);
  hairMesh.castShadow = true;
  group.add(hairMesh);

  [-1, 1].forEach((side) => {
    const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.095, 6, 10), hairMat);
    sb.position.set(side * 0.252, 0.02, 0.045);
    sb.rotation.z = side * 0.18;
    group.add(sb);
  });

  return group;
}

function createAnamikaSculptedHair(hairMat) {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.322, 64, 44, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    const partArch = 0.14 + Math.abs(v.x) * 0.15;
    const inFaceFront = v.z > 0.035 && v.y < partArch;
    if (inFaceFront && Math.abs(v.x) < 0.24) {
      v.multiplyScalar(0.72);
    } else {
      if (v.y > 0.05) v.x *= 1.03;
      if (v.y > 0.14 && v.z > 0.05 && Math.abs(v.x) < 0.028) {
        v.y -= 0.014;
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const hairShell = new THREE.Mesh(geo, hairMat);
  hairShell.castShadow = true;
  group.add(hairShell);

  const backFlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.295, 0.66, 24, 1, false, Math.PI * 0.62, Math.PI * 0.76),
    hairMat
  );
  backFlow.position.set(0, -0.23, -0.095);
  group.add(backFlow);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 16), hairMat);
  bun.position.set(0, -0.01, -0.27);
  group.add(bun);

  const gajraMat = new THREE.MeshStandardMaterial({ color: 0xfff9ed, roughness: 0.45 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), gajraMat);
    pearl.position.set(Math.cos(a) * 0.135, -0.01 + Math.sin(a) * 0.135, -0.22);
    group.add(pearl);
  }

  return group;
}

function buildPixarEyesAndBrows(skinMat, hairMat, isBride = false) {
  const eyesGroup = new THREE.Group();
  const eyeTex = createPixarEyeTexture();
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: 0.48 });
  const eyelids = [];
  const eyeballs = [];

  [-1, 1].forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.098, 0.022, 0.252);

    const eyeball = new THREE.Mesh(
      new THREE.SphereGeometry(isBride ? 0.062 : 0.058, 28, 22, -Math.PI / 2, Math.PI * 2),
      eyeMat
    );
    eyeball.scale.set(0.96, isBride ? 1.12 : 1.02, 0.72);
    eyeball.rotation.y = -side * 0.04;
    eyePivot.add(eyeball);
    eyeballs.push({ mesh: eyeball, baseYaw: -side * 0.04 });

    // Subtle soft lower eyelid rim framing the eye naturally inside the socket
    const lowerLidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048 * side, -0.018, 0.022),
      new THREE.Vector3(0, -0.044, 0.036),
      new THREE.Vector3(0.05 * side, -0.016, 0.02)
    ]);
    eyePivot.add(
      new THREE.Mesh(new THREE.TubeGeometry(lowerLidCurve, 12, 0.0048, 8, false), skinMat)
    );

    const lidPivot = new THREE.Group();
    const upperLidShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.063, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46),
      skinMat
    );
    upperLidShell.scale.set(0.98, isBride ? 1.1 : 1.02, 0.76);
    lidPivot.add(upperLidShell);
    lidPivot.rotation.x = -0.84;
    eyePivot.add(lidPivot);
    eyelids.push(lidPivot);

    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052 * side, 0.006, 0.022),
      new THREE.Vector3(0, 0.044, 0.038),
      new THREE.Vector3(0.054 * side, 0.013, 0.02)
    ]);
    eyePivot.add(
      new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 14, isBride ? 0.007 : 0.0045, 8, false), lashMat)
    );

    if (isBride) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.028, 6), lashMat);
      wing.position.set(side * 0.056, 0.015, 0.022);
      wing.rotation.z = -side * 1.12;
      eyePivot.add(wing);
    }

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.038, 0.096, 0.278),
      new THREE.Vector3(side * 0.098, isBride ? 0.118 : 0.11, 0.272),
      new THREE.Vector3(side * 0.155, isBride ? 0.095 : 0.096, 0.244)
    ]);
    eyesGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(browCurve, 14, isBride ? 0.0085 : 0.0125, 8, false), hairMat)
    );

    eyesGroup.add(eyePivot);
  });

  return { eyesGroup, eyelids, eyeballs };
}

function buildSculptedSmile(isBride = false) {
  const smileGroup = new THREE.Group();
  smileGroup.position.set(0, -0.09, 0.278);

  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x4b1518, roughness: 0.72 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.2 });

  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), cavityMat);
  cavity.scale.set(1.25, 0.36, 0.35);
  cavity.position.set(0, -0.002, -0.006);

  const teethCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.034, 0.005, -0.006),
    new THREE.Vector3(0, -0.001, 0.007),
    new THREE.Vector3(0.034, 0.005, -0.006)
  ]);
  const teethArc = new THREE.Mesh(new THREE.TubeGeometry(teethCurve, 14, 0.0068, 8, false), teethMat);

  if (isBride) {
    const lipMat = new THREE.MeshPhysicalMaterial({ color: 0xc23846, roughness: 0.28, clearcoat: 0.38 });

    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, 0.009, -0.01),
      new THREE.Vector3(-0.015, 0.006, 0.008),
      new THREE.Vector3(0, 0.003, 0.011),
      new THREE.Vector3(0.015, 0.006, 0.008),
      new THREE.Vector3(0.044, 0.009, -0.01)
    ]);
    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.007, -0.009),
      new THREE.Vector3(0, -0.014, 0.009),
      new THREE.Vector3(0.04, 0.007, -0.009)
    ]);

    smileGroup.add(
      cavity,
      teethArc,
      new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 18, 0.0072, 8, false), lipMat),
      new THREE.Mesh(new THREE.TubeGeometry(lowerCurve, 18, 0.0082, 8, false), lipMat)
    );
  } else {
    const lipMat = new THREE.MeshStandardMaterial({ color: 0xa64b44, roughness: 0.45 });

    const upperLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.046, 0.009, -0.011),
      new THREE.Vector3(0, 0.004, 0.009),
      new THREE.Vector3(0.046, 0.009, -0.011)
    ]);
    const lowerLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, 0.008, -0.01),
      new THREE.Vector3(0, -0.016, 0.008),
      new THREE.Vector3(0.044, 0.008, -0.01)
    ]);

    smileGroup.add(
      cavity,
      teethArc,
      new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 16, 0.0068, 8, false), lipMat),
      new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 16, 0.0085, 8, false), lipMat)
    );
  }

  return smileGroup;
}

function createPixarHead({ isBride = false }) {
  const headGroup = new THREE.Group();

  const skinTex = isBride ? createBrideFaceTexture() : createGroomFaceTexture();
  const skinMat = applySkinSubsurfaceShader(
    new THREE.MeshPhysicalMaterial({
      map: skinTex,
      roughness: 0.44,
      sheen: 0.38,
      sheenColor: new THREE.Color(0xffbfa3),
      clearcoat: 0.06
    }),
    { tint: 0xff6b47, strength: 0.18 }
  );

  const baseSkinMat = applySkinSubsurfaceShader(
    new THREE.MeshPhysicalMaterial({
      color: isBride ? 0xe8b18c : 0xd9986d,
      roughness: 0.46,
      sheen: 0.32,
      sheenColor: new THREE.Color(0xffbfa3)
    }),
    { tint: 0xff6b47, strength: 0.2 }
  );

  const hairTex = createHairStrandTexture();
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairTex,
    color: 0x1d1513,
    roughness: 0.42,
    metalness: 0.06,
    sheen: 0.28,
    sheenColor: new THREE.Color(0x524038)
  });

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c354, metalness: 0.82, roughness: 0.2 });

  const headMesh = new THREE.Mesh(createMoviePixarHeadGeo({ isBride }), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Sculpted 3D Nose bridge, tip & delicate nostril alae
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(isBride ? 0.016 : 0.019, 0.042, 8, 12), baseSkinMat);
  nose.position.set(0, -0.02, 0.285);
  nose.rotation.x = -0.3;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(isBride ? 0.021 : 0.024, 14, 12), baseSkinMat);
  noseTip.scale.set(1.04, 0.84, 0.92);
  noseTip.position.set(0, -0.044, 0.298);
  headGroup.add(nose, noseTip);

  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(isBride ? 0.011 : 0.013, 10, 8), baseSkinMat);
    nostril.scale.set(0.95, 0.82, 0.9);
    nostril.position.set(side * (isBride ? 0.016 : 0.019), -0.048, 0.288);
    headGroup.add(nostril);
  });

  if (isBride) {
    const nath = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0042, 8, 16), goldMat);
    nath.position.set(0.022, -0.048, 0.294);
    nath.rotation.y = Math.PI / 2.5;
    headGroup.add(nath);
  }

  const { eyesGroup, eyelids, eyeballs } = buildPixarEyesAndBrows(baseSkinMat, hairMat, isBride);
  headGroup.add(eyesGroup);
  headGroup.add(buildSculptedSmile(isBride));

  // 3D Sculpted Ears with outer helix rim & Pivoted Jhumkas
  const jhumkaPivots = [];
  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.278, -0.022, -0.012);
    earGroup.rotation.y = -side * 0.26;
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), baseSkinMat);
    ear.scale.set(0.45, 0.98, 0.72);
    const helix = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 16, Math.PI * 1.45), baseSkinMat);
    helix.rotation.set(0, Math.PI / 2, -0.4);
    helix.position.x = side * 0.006;
    earGroup.add(ear, helix);
    headGroup.add(earGroup);

    if (isBride) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), goldMat);
      stud.position.set(side * 0.302, -0.058, 0.015);
      const jhumkaPivot = new THREE.Group();
      jhumkaPivot.position.set(side * 0.305, -0.068, 0.015);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.033, 0.06, 14), goldMat);
      bell.position.y = -0.044;
      jhumkaPivot.add(bell);
      headGroup.add(stud, jhumkaPivot);
      jhumkaPivots.push(jhumkaPivot);
    }
  });

  if (isBride) {
    headGroup.add(createAnamikaSculptedHair(hairMat));
    // Golden Tikli & Sindoor
    const tikliChain = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.14, 4, 8), goldMat);
    tikliChain.position.set(0, 0.245, 0.21);
    tikliChain.rotation.x = 0.68;
    const tikliPendant = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), goldMat);
    tikliPendant.scale.set(1, 1.2, 0.45);
    tikliPendant.position.set(0, 0.155, 0.282);
    headGroup.add(tikliChain, tikliPendant);
  } else {
    headGroup.add(createShubhamSculptedHair(hairMat));
  }

  return { headGroup, eyelids, eyeballs, jhumkaPivots, baseSkinMat };
}

function buildBengaliTopor() {
  const topor = new THREE.Group();
  const sholaMat = new THREE.MeshStandardMaterial({ color: 0xfbf7ec, roughness: 0.52 });
  const sholaCreviceMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b54c, metalness: 0.72, roughness: 0.28 });

  topor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.258, 0.088, 28), sholaCreviceMat));

  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.238, 0.16, 28), sholaMat);
  tier1.position.y = 0.122;

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const med = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.01, 8, 14), sholaCreviceMat);
    med.position.set(Math.sin(a) * 0.206, 0.118, Math.cos(a) * 0.206);
    med.rotation.y = a;
    const centerDot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), sholaMat);
    centerDot.position.set(Math.sin(a) * 0.21, 0.118, Math.cos(a) * 0.21);
    topor.add(med, centerDot);
  }

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 8, 28), goldMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.2;

  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.39, 28), sholaMat);
  tier2.position.y = 0.395;

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.012, 8, 22), sholaCreviceMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.36;

  const kalgi = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), sholaMat);
  kalgi.scale.set(0.85, 1.4, 0.85);
  kalgi.position.y = 0.605;

  const kodomDrops = [];
  [-1, 1].forEach((side) => {
    const dropPivot = new THREE.Group();
    dropPivot.position.set(side * 0.255, -0.01, 0.03);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), sholaMat);
    cord.position.y = -0.06;
    const kodom = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), sholaMat);
    kodom.position.y = -0.128;
    dropPivot.add(cord, kodom);
    topor.add(dropPivot);
    kodomDrops.push(dropPivot);
  });

  topor.add(tier1, ring1, tier2, ring2, kalgi);
  return { topor, kodomDrops };
}

function buildBengaliMukut() {
  const mukut = new THREE.Group();
  const sholaMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.48 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc05b, metalness: 0.78, roughness: 0.22 });

  const archShape = new THREE.Shape();
  archShape.moveTo(-0.205, 0);
  archShape.quadraticCurveTo(-0.145, 0.125, -0.08, 0.115);
  archShape.quadraticCurveTo(-0.038, 0.2, 0, 0.265);
  archShape.quadraticCurveTo(0.038, 0.2, 0.08, 0.115);
  archShape.quadraticCurveTo(0.145, 0.125, 0.205, 0);
  archShape.quadraticCurveTo(0, 0.042, -0.205, 0);

  const crown = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelSize: 0.007,
      bevelThickness: 0.007
    }),
    sholaMat
  );
  crown.position.set(0, 0.032, 0.14);
  crown.rotation.x = -0.22;
  mukut.add(crown);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.015, 8, 26, Math.PI * 1.1), goldMat);
  band.rotation.x = Math.PI * 0.42;
  band.rotation.z = -Math.PI * 0.05;
  mukut.add(band);

  const centerGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xd11932, roughness: 0.2, metalness: 0.3 })
  );
  centerGem.scale.set(0.85, 1.3, 0.5);
  centerGem.position.set(0, 0.145, 0.175);
  mukut.add(centerGem);

  return mukut;
}

function createFlutedClothGeo(points, radialSegs = 48, foldCount = 12, foldDepth = 0.014) {
  const geo = new THREE.LatheGeometry(points, radialSegs);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.z);
    if (r > 0.04) {
      const angle = Math.atan2(v.z, v.x);
      const hemWeight = THREE.MathUtils.clamp(0.45 + (0.2 - v.y) * 0.75, 0, 1);
      const fold = Math.sin(angle * foldCount) * foldDepth * hemWeight;
      const scale = (r + fold) / r;
      v.x *= scale;
      v.z *= scale;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts Anamika's continuous ankle-length Benarasi Saree skirt with 5 vertical front-center
 * Kuchi pleats built directly into the single watertight mesh so pleats never Z-fight or hide-and-show.
 */
function createBenarasiSkirtWithKuchiGeo(points, radialSegs = 72) {
  const geo = new THREE.LatheGeometry(points, radialSegs, Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.z);
    if (r > 0.04) {
      const angle = Math.atan2(v.x, v.z); // 0 = dead-center front (+Z)
      const hemWeight = THREE.MathUtils.clamp((0.12 - v.y) / 0.7, 0.15, 1);
      let radialDelta = Math.sin(angle * 18) * 0.0075 * hemWeight;

      // Sculpt crisp center-front Kuchi accordion box pleats across +/- 25 deg
      const kuchiHalfArc = 0.44;
      if (Math.abs(angle) < kuchiHalfArc) {
        const frontMask = Math.cos((angle / kuchiHalfArc) * (Math.PI * 0.5));
        const smoothMask = frontMask * frontMask;
        const kuchiFolds = Math.sin(angle * 28) * 0.011 + 0.015;
        radialDelta += kuchiFolds * smoothMask * hemWeight;
      }

      const scale = (r + radialDelta) / r;
      v.x *= scale;
      v.z *= scale;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a genuine asymmetric Bengali Dhoti thigh wrap with diagonal side-to-front
 * pleats, outer hip drape, and tucked inner thigh so front & side views look completely natural.
 */
function createDhotiThighGeo(thighLen, side = 1) {
  const pts = [
    new THREE.Vector2(0.068, -thighLen),
    new THREE.Vector2(0.082, -thighLen * 0.72),
    new THREE.Vector2(0.098, -thighLen * 0.42),
    new THREE.Vector2(0.096, -thighLen * 0.16),
    new THREE.Vector2(0.088, 0)
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yNorm = THREE.MathUtils.clamp(-v.y / thighLen, 0, 1);
    const midWeight = Math.sin(yNorm * Math.PI);
    const angle = Math.atan2(v.x, v.z); // 0 = front, +PI/2 = +X
    const outerDot = Math.max(0, Math.sin(angle) * side);
    const innerDot = Math.max(0, -Math.sin(angle) * side);
    const frontDot = Math.max(0, Math.cos(angle));

    // Tuck inner thigh slightly so left & right dhoti never intersect; swell gently on outer side/front
    const asymScale = 1 + (outerDot * 0.15 + frontDot * 0.12 - innerDot * 0.16) * midWeight;
    v.x *= asymScale;
    v.z *= asymScale;

    // Diagonal Bengali Dhoti pleats curving from outer hip toward front knee
    const diagPhase = yNorm * Math.PI * 2.4 - angle * side * 2.1;
    const pleat = Math.sin(diagPhase) * 0.0075 * midWeight * (0.4 + outerDot * 0.6 + frontDot * 0.5);
    const r = Math.hypot(v.x, v.z);
    if (r > 0.01) {
      v.x += (v.x / r) * pleat;
      v.z += (v.z / r) * pleat;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a pleated volumetric front Bengali Dhuti Kocha cloth fold (replaces flat planes).
 */
function createDhutiKochaGeo(height = 0.5) {
  const geo = new THREE.CylinderGeometry(0.068, 0.088, height, 28, 16, true, -0.58, 1.16);
  geo.translate(0, -height * 0.5, 0);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yNorm = THREE.MathUtils.clamp(-v.y / height, 0, 1);
    const angle = Math.atan2(v.x, v.z);
    const fold = Math.sin(angle * 16) * 0.009 * (0.35 + yNorm * 0.65);
    const r = Math.hypot(v.x, v.z);
    if (r > 0.01) {
      v.x += (v.x / r) * fold;
      v.z += (v.z / r) * fold;
    }
    // Gentle natural forward drape near ankle hem
    v.z += Math.sin(yNorm * Math.PI * 0.65) * 0.018;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a flat, curved body-hugging saree cloth ribbon along a 3D spine curve
 * with UVs mapped across width (u = 0..1) so both golden zari borders frame the crimson silk.
 */
function createDrapedSareeRibbon(curve, { width = 0.115, segments = 32, yPivot = 0.25, repeatV = 1.6 } = {}) {
  const cols = 4; // cross-width subdivisions so the ribbon curves gently over bust/hip
  const positions = [];
  const uvs = [];
  const indices = [];

  const p = new THREE.Vector3();
  const T = new THREE.Vector3();
  const outward = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vert = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPoint(t, p);
    curve.getTangent(t, T).normalize();

    outward.set(p.x, Math.max(0, (p.y - yPivot) * 1.45), p.z).normalize();
    B.crossVectors(T, outward).normalize();

    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const offset = (u - 0.5) * width;
      const arch = (1 - Math.pow((u - 0.5) * 2, 2)) * 0.008;
      vert.copy(p).addScaledVector(B, offset).addScaledVector(outward, arch);
      positions.push(vert.x, vert.y, vert.z);
      uvs.push(u, t * repeatV);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + (cols + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Wraps each arm inside a shoulder THREE.Group pivot and offsets all child meshes downward
 * so arms swing naturally from the shoulders rather than spinning around their centers.
 */
function createShoulderPivotedArm(
  skinMat,
  sleeveMat,
  { isBride = false, fullSleeve = false, side = 1, upperLen = 0.2, foreLen = 0.195, radius = 0.05 } = {}
) {
  const shoulderPivot = new THREE.Group();

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.06, 16, 14), sleeveMat);
  shoulderPivot.add(shoulderCap);

  const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(radius, upperLen * 0.68, 10, 16), sleeveMat);
  upperArm.position.y = -upperLen * 0.5;
  upperArm.castShadow = true;
  shoulderPivot.add(upperArm);

  const cuffMat = new THREE.MeshStandardMaterial({
    color: isBride ? 0xe5b24d : 0x922026,
    metalness: isBride ? 0.55 : 0.1,
    roughness: 0.38
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xe7be6a, metalness: 0.65, roughness: 0.25 });

  if (!fullSleeve) {
    // Half-sleeve gold zari border at elbow (Anamika's blouse)
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, 0.0085, 8, 18), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -upperLen * 0.86;
    shoulderPivot.add(cuff);
  }

  // Elbow pivot positioned at bottom of upper arm with smooth spherical cap
  const elbowPivot = new THREE.Group();
  elbowPivot.position.y = -upperLen;
  shoulderPivot.add(elbowPivot);

  const elbowMat = fullSleeve ? sleeveMat : skinMat;
  const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.82, 12, 10), elbowMat);
  elbowPivot.add(elbowCap);

  const foreRadius = fullSleeve ? radius * 0.88 : radius * 0.78;
  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(foreRadius, foreLen * 0.7, 10, 16), elbowMat);
  forearm.position.y = -foreLen * 0.5;
  forearm.castShadow = true;
  elbowPivot.add(forearm);

  if (fullSleeve) {
    // Groom's long-sleeve Kurta embroidered maroon & gold wrist cuffs (like groom-3d.png)
    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(foreRadius * 1.03, foreRadius * 1.06, 0.036, 16), cuffMat);
    wristCuff.position.y = -foreLen + 0.025;
    const goldEdge = new THREE.Mesh(new THREE.TorusGeometry(foreRadius * 1.04, 0.005, 8, 18), goldTrimMat);
    goldEdge.rotation.x = Math.PI / 2;
    goldEdge.position.y = -foreLen + 0.043;
    elbowPivot.add(wristCuff, goldEdge);
  }

  if (isBride) {
    const shankhaMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.28 });
    const polaMat = new THREE.MeshStandardMaterial({ color: 0xd41c2c, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c752, metalness: 0.8, roughness: 0.2 });

    [
      { y: -foreLen + 0.088, mat: goldMat },
      { y: -foreLen + 0.068, mat: shankhaMat },
      { y: -foreLen + 0.048, mat: polaMat },
      { y: -foreLen + 0.028, mat: shankhaMat },
      { y: -foreLen + 0.01, mat: goldMat }
    ].forEach(({ y, mat }) => {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(foreRadius * 1.08, 0.0075, 8, 18), mat);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = y;
      elbowPivot.add(bangle);
    });
  }

  // Hand pivot offset downward at wrist with wrist joint sphere & articulable fingers
  const handPivot = new THREE.Group();
  handPivot.position.y = -foreLen;

  const wristCap = new THREE.Mesh(new THREE.SphereGeometry(foreRadius * 0.84, 12, 10), skinMat);
  handPivot.add(wristCap);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), skinMat);
  palm.scale.set(0.84, 1.08, 0.64);
  palm.position.y = -0.018;
  handPivot.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.023, 6, 8), skinMat);
  thumb.position.set(-side * 0.028, -0.011, 0.014);
  thumb.rotation.z = side * 0.52;
  handPivot.add(thumb);

  const fingers = [];
  for (let f = 0; f < 4; f++) {
    const fingerPivot = new THREE.Group();
    fingerPivot.position.set((f - 1.5) * 0.013, -0.038, 0.005);
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0076, 0.025, 6, 8), skinMat);
    finger.position.y = -0.013;
    fingerPivot.rotation.x = 0.28;
    fingerPivot.add(finger);
    handPivot.add(fingerPivot);
    fingers.push(fingerPivot);
  }
  elbowPivot.add(handPivot);

  return { shoulderPivot, elbowPivot, handPivot, fingers };
}

/**
 * Wraps each leg inside a hip THREE.Group pivot and offsets thigh/shin/foot meshes downward.
 * When dhotiDrape=true, sculpts a realistic ballooning Bengali Dhuti thigh drape tapering to a bordered ankle cuff.
 */
function createHipPivotedLeg(
  pantMat,
  shoeMat,
  { thighLen = 0.295, shinLen = 0.295, thighRadius = 0.072, shinRadius = 0.056, dhotiDrape = false, side = 1 } = {}
) {
  const hipPivot = new THREE.Group();

  let thigh;
  if (dhotiDrape) {
    thigh = new THREE.Mesh(createDhotiThighGeo(thighLen, side), pantMat);
  } else {
    thigh = new THREE.Mesh(new THREE.CapsuleGeometry(thighRadius, thighLen * 0.72, 10, 14), pantMat);
    thigh.position.y = -thighLen * 0.5;
  }
  thigh.castShadow = true;
  hipPivot.add(thigh);

  const kneePivot = new THREE.Group();
  kneePivot.position.y = -thighLen;
  hipPivot.add(kneePivot);

  const kneeCap = new THREE.Mesh(
    new THREE.SphereGeometry(dhotiDrape ? 0.066 : thighRadius * 0.88, 12, 10),
    pantMat
  );
  kneePivot.add(kneeCap);

  let shin;
  if (dhotiDrape) {
    // Smooth tapered folded Dhuti calf wrap with gold-bordered ankle cuff
    const dhotiShinPts = [
      new THREE.Vector2(0.046, -shinLen + 0.015),
      new THREE.Vector2(0.056, -shinLen * 0.65),
      new THREE.Vector2(0.067, -shinLen * 0.25),
      new THREE.Vector2(0.066, 0)
    ];
    shin = new THREE.Mesh(createFlutedClothGeo(dhotiShinPts, 28, 7, 0.0045), pantMat);
    const ankleTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.047, 0.0075, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xc99c54, metalness: 0.45, roughness: 0.35 })
    );
    ankleTrim.rotation.x = Math.PI / 2;
    ankleTrim.position.y = -shinLen + 0.02;
    kneePivot.add(ankleTrim);
  } else {
    shin = new THREE.Mesh(new THREE.CapsuleGeometry(shinRadius, shinLen * 0.72, 10, 14), pantMat);
    shin.position.y = -shinLen * 0.5;
  }
  shin.castShadow = true;
  kneePivot.add(shin);

  const anklePivot = new THREE.Group();
  anklePivot.position.y = -shinLen;
  kneePivot.add(anklePivot);

  const ankleCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), shoeMat);
  ankleCap.position.y = -0.008;
  anklePivot.add(ankleCap);

  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.095, 8, 12), shoeMat);
  foot.rotation.x = Math.PI / 2;
  foot.scale.set(0.95, 1, 0.7);
  foot.position.set(0, -0.022, 0.045);
  foot.castShadow = true;
  anklePivot.add(foot);

  return { hipPivot, kneePivot, anklePivot };
}

function createRealisticPaanLeaf(leafMat, stemMat) {
  const leafGroup = new THREE.Group();
  const seg = 30;
  const geo = new THREE.PlaneGeometry(0.25, 0.29, seg, seg);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const sx = (u - 0.5) * 2;

    // Gentle midrib V-trough + natural cupped curl + curved drip-tip
    const midribTrough = Math.abs(sx) * 0.028;
    const archAlongLen = Math.sin(v * Math.PI) * 0.016 - Math.pow(Math.max(0, v - 0.65) / 0.35, 1.8) * 0.024;
    const z = midribTrough + archAlongLen;

    pos.setZ(i, z);
  }
  geo.computeVertexNormals();

  // Shift blade upward so petiole notch (v ~ 0.20) sits right in Anamika's palm
  geo.translate(0, 0.085, 0);

  const blade = new THREE.Mesh(geo, leafMat);
  blade.castShadow = true;
  leafGroup.add(blade);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.004, 0.003),
    new THREE.Vector3(0.004, -0.042, -0.006),
    new THREE.Vector3(0.008, -0.08, -0.016)
  ]);
  leafGroup.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.0055, 8, false), stemMat));

  return leafGroup;
}

/**
 * Optional external GLTF/GLB character loader using GLTFLoader + THREE.AnimationMixer.
 * Call this if you export custom sculpted & auto-rigged .glb characters (groom.glb / bride.glb)
 * matching groom-3d.png & bride-3d.png from Blender/Mixamo.
 */
export async function loadRiggedGLBCouple(groomUrl, brideUrl) {
  const loader = new GLTFLoader();
  const [groomGltf, brideGltf] = await Promise.all([
    loader.loadAsync(groomUrl),
    loader.loadAsync(brideUrl)
  ]);

  const coupleRoot = new THREE.Group();
  const groom = groomGltf.scene;
  const bride = brideGltf.scene;
  [groom, bride].forEach((model) => {
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  });
  groom.position.set(-0.32, 0, 0);
  bride.position.set(0.32, 0, 0);
  coupleRoot.add(groom, bride);

  const groomMixer = new THREE.AnimationMixer(groom);
  const brideMixer = new THREE.AnimationMixer(bride);
  const groomWalk = groomGltf.animations[0] ? groomMixer.clipAction(groomGltf.animations[0]) : null;
  const brideWalk = brideGltf.animations[0] ? brideMixer.clipAction(brideGltf.animations[0]) : null;
  if (groomWalk) groomWalk.play();
  if (brideWalk) brideWalk.play();

  let saatPaakTimer = 0;

  return {
    root: coupleRoot,
    groom,
    bride,
    update(dt, _elapsed, walkVelocity) {
      const speedScale = Math.min(Math.abs(walkVelocity) * 0.9, 1.6);
      groomMixer.update(dt * speedScale);
      brideMixer.update(dt * speedScale);
      if (saatPaakTimer > 0) {
        saatPaakTimer = Math.max(0, saatPaakTimer - dt);
        coupleRoot.rotation.y = (1 - saatPaakTimer / 4.5) * Math.PI * 2;
      } else {
        coupleRoot.rotation.y = THREE.MathUtils.lerp(coupleRoot.rotation.y, 0, 0.12);
      }
    },
    triggerSubhoDrishti() {},
    triggerSaatPaak() {
      saatPaakTimer = 4.5;
    },
    triggerCelebrate() {}
  };
}

/**
 * Builds the 3D Bengali Wedding Couple using THREE.Group hierarchical pivots,
 * downward-offset limb meshes swinging from shoulders/hips via sine waves,
 * and corrected UV likeness projections matching groom-3d.png & bride-3d.png.
 */
export function createBengaliCouple() {
  const coupleRoot = new THREE.Group();
  coupleRoot.name = 'BengaliCouple';

  const silkBump = createSilkBumpTexture();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc05b, metalness: 0.82, roughness: 0.22 });

  // Shared GPU cloth animation uniforms driven in real-time by WebGL shaders
  const clothUniforms = {
    uTime: { value: 0 },
    uWalk: { value: 0 },
    uPhase: { value: 0 }
  };

  // =========================================================
  // GROOM (SHUBHAM) — groom-3d.png Proportions, Kurta & Draped Bengali Dhoti
  // =========================================================
  const groom = new THREE.Group();
  groom.position.set(-0.255, 0, 0);

  const groomPelvis = new THREE.Group();
  groomPelvis.position.y = 0.68;
  groom.add(groomPelvis);

  const groomChest = new THREE.Group();
  groomChest.position.y = 0.08;
  groomPelvis.add(groomChest);

  const groomHead = createPixarHead({ isBride: false });
  const groomNeckGroup = new THREE.Group();
  groomNeckGroup.position.y = 0.45;
  groomChest.add(groomNeckGroup);

  const groomNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.13, 18), groomHead.baseSkinMat);
  groomNeck.position.y = 0.05;
  groomNeckGroup.add(groomNeck);

  groomHead.headGroup.position.y = 0.29;
  groomHead.headGroup.scale.setScalar(0.86);
  const { topor, kodomDrops } = buildBengaliTopor();
  topor.position.set(0, 0.27, -0.02);
  topor.rotation.x = -0.08;
  groomHead.headGroup.add(topor);
  groomNeckGroup.add(groomHead.headGroup);

  // Tailored knee-length Silk Kurta matching groom-3d.png
  const panjabiTex = createPanjabiTexture();
  const panjabiMat = applyClothFlutterShader(
    new THREE.MeshPhysicalMaterial({
      map: panjabiTex,
      bumpMap: silkBump,
      bumpScale: 0.006,
      roughness: 0.46,
      sheen: 0.34,
      sheenColor: new THREE.Color(0xfff5de),
      side: THREE.DoubleSide
    }),
    clothUniforms,
    { topY: 0.1, bottomY: -0.22, ampZ: 0.011, ampRadial: 0.005, phaseOffset: 0.2, key: 'panjabi' }
  );

  const panjabiPts = [
    new THREE.Vector2(0.222, -0.22),
    new THREE.Vector2(0.208, -0.06),
    new THREE.Vector2(0.18, 0.1),
    new THREE.Vector2(0.202, 0.28),
    new THREE.Vector2(0.194, 0.38),
    new THREE.Vector2(0.145, 0.43),
    new THREE.Vector2(0.088, 0.455)
  ];
  const panjabiGeo = new THREE.LatheGeometry(panjabiPts, 44);
  panjabiGeo.rotateY(Math.PI);
  const groomTorso = new THREE.Mesh(panjabiGeo, panjabiMat);
  groomTorso.castShadow = true;
  groomChest.add(groomTorso);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.096, 0.016, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0x922026, roughness: 0.42 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.445;
  groomChest.add(collar);

  const dhutiTex = createDhutiTexture();
  const dhutiMat = new THREE.MeshPhysicalMaterial({
    map: dhutiTex,
    bumpMap: silkBump,
    bumpScale: 0.007,
    roughness: 0.48,
    sheen: 0.32,
    sheenColor: new THREE.Color(0xfff8ea)
  });
  const dhutiClothMat = applyClothFlutterShader(
    (() => {
      const m = dhutiMat.clone();
      m.side = THREE.DoubleSide;
      return m;
    })(),
    clothUniforms,
    {
      topY: 0.08,
      bottomY: -0.54,
      ampZ: 0.014,
      ampRadial: 0.007,
      phaseOffset: 0.6,
      key: 'dhuti'
    }
  );
  const mojariMat = new THREE.MeshStandardMaterial({ color: 0xe3cb9d, roughness: 0.4 });

  const dhutiPts = [
    new THREE.Vector2(0.228, -0.19),
    new THREE.Vector2(0.224, -0.05),
    new THREE.Vector2(0.192, 0.1)
  ];
  const dhutiUpper = new THREE.Mesh(createFlutedClothGeo(dhutiPts, 44, 16, 0.008), dhutiClothMat);
  dhutiUpper.castShadow = true;
  groomPelvis.add(dhutiUpper);

  // Volumetric sculpted 3D pleated Bengali Dhuti Kocha tucked naturally at center front
  const dhutiKochaPivot = new THREE.Group();
  dhutiKochaPivot.position.set(0, -0.02, 0.095);
  const kochaMesh = new THREE.Mesh(createDhutiKochaGeo(0.5), dhutiClothMat);
  kochaMesh.castShadow = true;
  dhutiKochaPivot.add(kochaMesh);
  groomPelvis.add(dhutiKochaPivot);

  // Asymmetric side-pleated Dhoti thighs + tapered gold-trimmed calves
  const groomLeftLeg = createHipPivotedLeg(dhutiMat, mojariMat, {
    thighLen: 0.3,
    shinLen: 0.3,
    dhotiDrape: true,
    side: -1
  });
  groomLeftLeg.hipPivot.position.set(-0.095, -0.01, 0);
  const groomRightLeg = createHipPivotedLeg(dhutiMat, mojariMat, {
    thighLen: 0.3,
    shinLen: 0.3,
    dhotiDrape: true,
    side: 1
  });
  groomRightLeg.hipPivot.position.set(0.095, -0.01, 0);
  groomPelvis.add(groomLeftLeg.hipPivot, groomRightLeg.hipPivot);

  const sleeveCreamMat = new THREE.MeshPhysicalMaterial({
    map: panjabiTex,
    color: 0xf6ebd4,
    bumpMap: silkBump,
    bumpScale: 0.006,
    roughness: 0.46
  });
  const groomLeftArm = createShoulderPivotedArm(groomHead.baseSkinMat, sleeveCreamMat, {
    fullSleeve: true,
    side: -1,
    upperLen: 0.21,
    foreLen: 0.2,
    radius: 0.05
  });
  groomLeftArm.shoulderPivot.position.set(-0.2, 0.38, 0);
  const groomRightArm = createShoulderPivotedArm(groomHead.baseSkinMat, sleeveCreamMat, {
    fullSleeve: true,
    side: 1,
    upperLen: 0.21,
    foreLen: 0.2,
    radius: 0.05
  });
  groomRightArm.shoulderPivot.position.set(0.185, 0.38, 0);
  groomRightArm.shoulderPivot.rotation.set(-0.15, 0.08, 0.14);
  groomRightArm.elbowPivot.rotation.set(-0.42, 0, 0.04);
  groomChest.add(groomLeftArm.shoulderPivot, groomRightArm.shoulderPivot);

  // =========================================================
  // BRIDE (ANAMIKA) — bride-3d.png Proportions, Benarasi Sari & Gold-Bordered Orna
  // =========================================================
  const bride = new THREE.Group();
  bride.position.set(0.255, 0, 0);

  const bridePelvis = new THREE.Group();
  bridePelvis.position.y = 0.67;
  bride.add(bridePelvis);

  const brideChest = new THREE.Group();
  brideChest.position.y = 0.07;
  bridePelvis.add(brideChest);

  const brideHead = createPixarHead({ isBride: true });
  const brideNeckGroup = new THREE.Group();
  brideNeckGroup.position.y = 0.41;
  brideChest.add(brideNeckGroup);

  const brideNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.125, 18), brideHead.baseSkinMat);
  brideNeck.position.y = 0.052;
  brideNeckGroup.add(brideNeck);

  brideHead.headGroup.position.y = 0.28;
  brideHead.headGroup.scale.setScalar(0.84);
  const mukut = buildBengaliMukut();
  mukut.position.set(0, 0.18, 0.01);
  brideHead.headGroup.add(mukut);

  const ornaTex = createOrnaVeilTexture();
  const ornaMat = applyClothFlutterShader(
    new THREE.MeshPhysicalMaterial({
      map: ornaTex,
      bumpMap: silkBump,
      bumpScale: 0.005,
      roughness: 0.38,
      transparent: true,
      alphaTest: 0.05,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xffd27d),
      side: THREE.DoubleSide
    }),
    clothUniforms,
    { topY: 0.45, bottomY: -0.65, ampZ: 0.022, ampRadial: 0.014, phaseOffset: 1.4, key: 'orna' }
  );
  const ornaVeil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.255, 0.43, 1.18, 32, 14, true, Math.PI * 0.44, Math.PI * 1.12),
    ornaMat
  );
  ornaVeil.position.set(0, -0.34, -0.055);
  brideHead.headGroup.add(ornaVeil);
  brideNeckGroup.add(brideHead.headGroup);

  // Native Benarasi saree + flat gold-bordered chest Pallu & diagonal waist wrap (like bride-3d.png)
  const sareeTex = createBenarasiSareeTexture();
  const sareePalluTex = createPalluSareeRibbonTexture();
  const sareeMat = new THREE.MeshPhysicalMaterial({
    map: sareeTex,
    bumpMap: silkBump,
    bumpScale: 0.009,
    roughness: 0.4,
    metalness: 0.16,
    sheen: 0.42,
    sheenColor: new THREE.Color(0xffca6b)
  });
  const sareeRibbonMat = applyClothFlutterShader(
    new THREE.MeshPhysicalMaterial({
      map: sareePalluTex,
      bumpMap: silkBump,
      bumpScale: 0.008,
      roughness: 0.38,
      metalness: 0.2,
      sheen: 0.46,
      sheenColor: new THREE.Color(0xffd680),
      side: THREE.DoubleSide
    }),
    clothUniforms,
    { topY: 0.42, bottomY: -0.2, ampZ: 0.01, ampRadial: 0.006, phaseOffset: 1.3, key: 'saree_ribbon' }
  );
  const sareeSkirtMat = applyClothFlutterShader(
    (() => {
      const m = sareeMat.clone();
      m.side = THREE.DoubleSide;
      return m;
    })(),
    clothUniforms,
    {
      topY: 0.13,
      bottomY: -0.59,
      ampZ: 0.02,
      ampRadial: 0.011,
      phaseOffset: 2.1,
      key: 'saree_skirt'
    }
  );
  // Hip wrap uses exact same cloth shader phase & vertical span as sareeSkirtMat so it stays locked flush
  const sareeHipWrapMat = applyClothFlutterShader(
    new THREE.MeshPhysicalMaterial({
      map: sareePalluTex,
      bumpMap: silkBump,
      bumpScale: 0.008,
      roughness: 0.38,
      metalness: 0.2,
      sheen: 0.46,
      sheenColor: new THREE.Color(0xffd680),
      side: THREE.DoubleSide
    }),
    clothUniforms,
    {
      topY: 0.13,
      bottomY: -0.59,
      ampZ: 0.02,
      ampRadial: 0.011,
      phaseOffset: 2.1,
      key: 'saree_hip_wrap'
    }
  );
  const sareeBackPalluMat = applyClothFlutterShader(
    sareeRibbonMat.clone(),
    clothUniforms,
    {
      topY: 0.4,
      bottomY: -0.34,
      ampZ: 0.022,
      ampRadial: 0.012,
      phaseOffset: 1.1,
      key: 'saree_pallu'
    }
  );

  const blouseMat = new THREE.MeshPhysicalMaterial({
    color: 0xa41024,
    bumpMap: silkBump,
    bumpScale: 0.006,
    roughness: 0.42
  });

  // Feminine hourglass silhouette with sculpted warm upper-chest neckline (like bride-3d.png)
  const brideTorsoPts = [
    new THREE.Vector2(0.01, 0.02),
    new THREE.Vector2(0.132, 0.02),
    new THREE.Vector2(0.122, 0.13),
    new THREE.Vector2(0.156, 0.25),
    new THREE.Vector2(0.152, 0.31),
    new THREE.Vector2(0.01, 0.31)
  ];
  const brideTorso = new THREE.Mesh(new THREE.LatheGeometry(brideTorsoPts, 44), blouseMat);
  brideTorso.castShadow = true;
  brideChest.add(brideTorso);

  // Warm sculpted upper chest / clavicle skin blending smoothly into neck under her Chik & Rani Haar
  const brideSkinChestPts = [
    new THREE.Vector2(0.01, 0.26),
    new THREE.Vector2(0.148, 0.28),
    new THREE.Vector2(0.146, 0.365),
    new THREE.Vector2(0.098, 0.405),
    new THREE.Vector2(0.058, 0.425)
  ];
  const brideSkinChest = new THREE.Mesh(new THREE.LatheGeometry(brideSkinChestPts, 36), brideHead.baseSkinMat);
  brideSkinChest.castShadow = true;
  brideChest.add(brideSkinChest);

  // Crimson blouse shoulder panels framing her scoop neckline like bride-3d.png
  [-1, 1].forEach((side) => {
    const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 8, 12), blouseMat);
    strap.position.set(side * 0.126, 0.34, 0.022);
    strap.rotation.set(0.32, 0, -side * 0.35);
    brideChest.add(strap);
  });

  // Wide flat gold-bordered Benarasi Saree Pallu sweeping diagonally across chest over left shoulder
  const palluFrontCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.126, 0.035, 0.075),
    new THREE.Vector3(-0.025, 0.15, 0.148),
    new THREE.Vector3(0.068, 0.28, 0.152),
    new THREE.Vector3(0.118, 0.405, 0.02),
    new THREE.Vector3(0.11, 0.39, -0.105)
  ]);
  const palluFront = new THREE.Mesh(
    createDrapedSareeRibbon(palluFrontCurve, { width: 0.122, segments: 28, yPivot: 0.24, repeatV: 1.8 }),
    sareeRibbonMat
  );
  palluFront.castShadow = true;
  brideChest.add(palluFront);

  // Flowing Back Aanchal (gold-bordered Benarasi tail) hanging behind her left shoulder
  const palluBackGeo = new THREE.PlaneGeometry(0.16, 0.72, 6, 18);
  palluBackGeo.translate(0, -0.36, 0);
  const palluBack = new THREE.Mesh(palluBackGeo, sareeBackPalluMat);
  palluBack.position.set(0.1, 0.39, -0.115);
  palluBack.rotation.set(0.1, 0.18, 0.04);
  palluBack.castShadow = true;
  brideChest.add(palluBack);

  const kamarbandh = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.017, 10, 28), goldMat);
  kamarbandh.rotation.x = Math.PI / 2;
  kamarbandh.position.y = 0.035;
  const beltBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 16), goldMat);
  beltBuckle.rotation.x = Math.PI / 2;
  beltBuckle.position.set(0, 0.035, 0.14);
  brideChest.add(kamarbandh, beltBuckle);

  // Crisp gold Chik & 2-strand Rani Haar clearly visible like bride-3d.png
  const chik = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.013, 8, 22), goldMat);
  chik.rotation.x = Math.PI / 2 + 0.2;
  chik.position.set(0, 0.37, 0.04);
  const raniHaar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 8, 24), goldMat);
  raniHaar.rotation.x = Math.PI / 2 + 0.55;
  raniHaar.position.set(0, 0.29, 0.078);
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), goldMat);
  pendant.scale.set(1, 1.2, 0.45);
  pendant.position.set(0, 0.185, 0.155);
  brideChest.add(chik, raniHaar, pendant);

  const blouseSleeveMat = blouseMat;

  // Full ankle-length Benarasi Saree skirt with continuous sculpted front Kuchi pleats (no Z-fighting)
  const skirtPts = [
    new THREE.Vector2(0.285, -0.585),
    new THREE.Vector2(0.264, -0.36),
    new THREE.Vector2(0.232, -0.15),
    new THREE.Vector2(0.186, 0.01),
    new THREE.Vector2(0.142, 0.12)
  ];
  const sareeSkirt = new THREE.Mesh(createBenarasiSkirtWithKuchiGeo(skirtPts, 72), sareeSkirtMat);
  sareeSkirt.castShadow = true;

  // Signature diagonal gold-bordered hip sari wrap hovering cleanly +0.016m outside the skirt
  const hipWrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.175, 0.075, 0.04),
    new THREE.Vector3(-0.148, -0.02, 0.168),
    new THREE.Vector3(-0.055, -0.13, 0.242),
    new THREE.Vector3(0.012, -0.22, 0.262)
  ]);
  const hipWrap = new THREE.Mesh(
    createDrapedSareeRibbon(hipWrapCurve, { width: 0.092, segments: 24, yPivot: 0.2, repeatV: 1.4 }),
    sareeHipWrapMat
  );
  sareeSkirt.add(hipWrap);
  bridePelvis.add(sareeSkirt);

  const brideLeftLeg = createHipPivotedLeg(sareeMat, goldMat, {
    thighLen: 0.295,
    shinLen: 0.295,
    thighRadius: 0.052,
    shinRadius: 0.04
  });
  brideLeftLeg.hipPivot.position.set(-0.072, -0.01, 0);
  const brideRightLeg = createHipPivotedLeg(sareeMat, goldMat, {
    thighLen: 0.295,
    shinLen: 0.295,
    thighRadius: 0.052,
    shinRadius: 0.04
  });
  brideRightLeg.hipPivot.position.set(0.072, -0.01, 0);
  bridePelvis.add(brideLeftLeg.hipPivot, brideRightLeg.hipPivot);

  const brideLeftArm = createShoulderPivotedArm(brideHead.baseSkinMat, blouseSleeveMat, {
    isBride: true,
    side: -1,
    upperLen: 0.2,
    foreLen: 0.19,
    radius: 0.044
  });
  brideLeftArm.shoulderPivot.position.set(-0.165, 0.36, 0);
  brideLeftArm.shoulderPivot.rotation.set(-0.17, -0.08, -0.16);
  brideLeftArm.elbowPivot.rotation.set(-0.45, 0, -0.04);
  const brideRightArm = createShoulderPivotedArm(brideHead.baseSkinMat, blouseSleeveMat, {
    isBride: true,
    side: 1,
    upperLen: 0.2,
    foreLen: 0.19,
    radius: 0.044
  });
  brideRightArm.shoulderPivot.position.set(0.168, 0.36, 0);
  brideChest.add(brideLeftArm.shoulderPivot, brideRightArm.shoulderPivot);

  // Realistic 3D Paan Pata attached inside Anamika's hand pivots
  const { map: leafMap, bumpMap: leafBump } = createPaanLeafTextures();
  const leafMat = new THREE.MeshPhysicalMaterial({
    map: leafMap,
    bumpMap: leafBump,
    bumpScale: 0.012,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.3,
    clearcoat: 0.68,
    clearcoatRoughness: 0.16,
    sheen: 0.28,
    sheenColor: new THREE.Color(0x7be058),
    side: THREE.DoubleSide
  });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b7a24, roughness: 0.46 });

  const leftPaan = createRealisticPaanLeaf(leafMat, stemMat);
  leftPaan.position.set(0, -0.03, -0.018);
  leftPaan.rotation.set(Math.PI - 0.12, 0, 0.1);
  leftPaan.scale.setScalar(0.001);
  brideLeftArm.handPivot.add(leftPaan);

  const rightPaan = createRealisticPaanLeaf(leafMat, stemMat);
  rightPaan.position.set(0, -0.03, -0.018);
  rightPaan.rotation.set(Math.PI - 0.12, 0, -0.1);
  rightPaan.scale.setScalar(0.001);
  brideRightArm.handPivot.add(rightPaan);

  coupleRoot.add(groom, bride);

  // =========================================================
  // BIOMECHANICAL HUMAN GAIT & EXPRESSIVE ANIMATION CONTROLLER
  // =========================================================
  const animState = {
    walkCycle: 0,
    walkSpeed: 0,
    blinkTimer: 2.6,
    blinkProgress: 0,
    subhoDrishtiTimer: 0,
    saatPaakTimer: 0,
    celebrateTimer: 0,
    gazeYawTarget: 0.12,
    gazeTimer: 1.8
  };

  function triggerSubhoDrishti() {
    animState.subhoDrishtiTimer = 4.8;
  }

  function triggerSaatPaak() {
    animState.saatPaakTimer = 4.5;
  }

  function triggerCelebrate() {
    animState.celebrateTimer = 2.0;
  }

  /**
   * Asymmetric human gait solver:
   * - Swing phase (cos > 0): early knee flexion lift so foot clears ground cleanly
   * - Stance phase (cos <= 0): weight-bearing knee extension + gentle heel-strike cushion
   * - Ankle articulation: heel-strike dorsiflexion -> flat stance compensation -> toe-off push
   */
  function animateLegHumanGait(legRig, phase, strideWeight, scale = 1.0) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    // Negative rotation.x swings leg forward (+Z); positive pushes back (-Z)
    const hipPitch = (-s * 0.44 - 0.03) * strideWeight * scale;
    const swingLift = Math.pow(Math.max(0, c), 1.25) * 0.86;
    const heelCushion = Math.pow(Math.max(0, s), 2.0) * 0.16;
    const kneePitch = (0.05 + swingLift + heelCushion) * strideWeight * scale;

    // Keep foot flat during stance while allowing natural heel-strike & toe-off roll
    const stanceMask = THREE.MathUtils.clamp(-c * 0.5 + 0.5, 0, 1);
    const heelLift = Math.max(0, s) * -0.22;
    const toePush = Math.max(0, -s) * 0.34;
    const anklePitch = (heelLift + toePush - (hipPitch + kneePitch) * 0.42 * stanceMask) * strideWeight * scale;

    legRig.hipPivot.rotation.x = hipPitch;
    legRig.kneePivot.rotation.x = kneePitch;
    legRig.anklePivot.rotation.x = anklePitch;
  }

  function update(dt, elapsed, walkVelocity) {
    // Include gentle walking stride automatically during Saat Paak circles
    const saatWalkBoost = animState.saatPaakTimer > 0 ? 1.15 : 0;
    const absVel = Math.min(Math.max(Math.abs(walkVelocity), saatWalkBoost), 2.8);
    animState.walkSpeed = THREE.MathUtils.lerp(animState.walkSpeed, absVel, 0.14);
    const strideWeight = Math.min(animState.walkSpeed * 1.45, 1);

    if (animState.walkSpeed > 0.02) {
      animState.walkCycle += dt * (4.8 + animState.walkSpeed * 2.35);
    } else {
      animState.walkCycle = THREE.MathUtils.lerp(
        animState.walkCycle,
        Math.round(animState.walkCycle / Math.PI) * Math.PI,
        0.1
      );
    }

    const phaseL = animState.walkCycle;
    const phaseR = animState.walkCycle + Math.PI;

    // Push live GPU cloth wave uniforms
    clothUniforms.uTime.value = elapsed;
    clothUniforms.uWalk.value = strideWeight;
    clothUniforms.uPhase.value = phaseL;

    animateLegHumanGait(groomLeftLeg, phaseL, strideWeight, 1.0);
    animateLegHumanGait(groomRightLeg, phaseR, strideWeight, 1.0);
    animateLegHumanGait(brideLeftLeg, phaseR, strideWeight, 0.58);
    animateLegHumanGait(brideRightLeg, phaseL, strideWeight, 0.58);

    // Real center-of-mass arc (highest over planted leg, soft dip on double-support) + idle weight shift
    const idleShift = (1 - strideWeight) * Math.sin(elapsed * 0.95) * 0.012;
    const bounce = Math.cos(phaseL * 2) * 0.022 * strideWeight;
    const latSway = Math.sin(phaseL) * 0.022 * strideWeight + idleShift;
    const hipYaw = Math.sin(phaseL) * 0.08 * strideWeight;
    const hipRoll = Math.cos(phaseL) * 0.042 * strideWeight + idleShift * 1.4;
    const breath = Math.sin(elapsed * 2.05) * 0.007;

    groomPelvis.position.set(latSway, 0.68 + bounce + breath, 0);
    groomPelvis.rotation.set(0.032 * strideWeight, hipYaw, hipRoll);
    groomChest.rotation.x = 0.02 * strideWeight + Math.sin(elapsed * 2.05) * 0.015;
    groomChest.rotation.y = -hipYaw * 1.15;
    groomChest.rotation.z = -hipRoll * 0.7;

    bridePelvis.position.set(-latSway * 0.85, 0.67 + bounce * 0.9 + breath, 0);
    bridePelvis.rotation.set(0.025 * strideWeight, -hipYaw * 0.85, -hipRoll * 0.85);
    brideChest.rotation.x = 0.016 * strideWeight + Math.sin(elapsed * 2.05 + 0.4) * 0.015;
    brideChest.rotation.y = hipYaw * 1.05;
    brideChest.rotation.z = hipRoll * 0.65;

    // Gentle garment follow-through on top of GPU vertex pleats
    sareeSkirt.rotation.x = -Math.sin(phaseL) * 0.032 * strideWeight;
    sareeSkirt.rotation.z = Math.cos(phaseL) * 0.022 * strideWeight;
    palluBack.rotation.x = 0.1 + strideWeight * 0.08 + Math.sin(elapsed * 2.1) * 0.025;
    dhutiUpper.rotation.x = Math.sin(phaseL) * 0.03 * strideWeight;
    const fwdLegPitch = Math.min(groomLeftLeg.hipPivot.rotation.x, groomRightLeg.hipPivot.rotation.x);
    dhutiKochaPivot.rotation.x = -0.05 + fwdLegPitch * 0.48;
    dhutiKochaPivot.rotation.z = -hipRoll * 0.65;

    // Natural opposing arm pendulum (outer arms swing naturally from shoulders + bend at elbow on forward swing)
    const groomOuterSwing = Math.sin(phaseL) * 0.42 * strideWeight;
    groomLeftArm.shoulderPivot.rotation.x = groomOuterSwing;
    groomLeftArm.elbowPivot.rotation.x = -0.16 - Math.max(0, -groomOuterSwing) * 0.62;
    groomLeftArm.handPivot.rotation.x = Math.sin(phaseL - 0.5) * 0.1 * strideWeight;

    // Synchronized inner hand-holding sway (keeps palms clasped together during walk & idle!)
    const claspPitch = Math.sin(phaseL) * 0.055 * strideWeight + Math.sin(elapsed * 1.6) * 0.014;
    const claspElbow = -claspPitch * 0.45;
    groomRightArm.shoulderPivot.rotation.set(-0.15 + claspPitch, 0.08, 0.14);
    groomRightArm.elbowPivot.rotation.set(-0.42 + claspElbow, 0, 0.04);
    groomRightArm.handPivot.rotation.set(0.06, -0.65, -0.18);
    groomRightArm.fingers.forEach((fp) => {
      fp.rotation.x = THREE.MathUtils.lerp(fp.rotation.x, 0.72, 0.16);
    });

    // Subtle periodic mutual eye gaze saccades between partner & aisle ahead
    animState.gazeTimer -= dt;
    if (animState.gazeTimer <= 0) {
      animState.gazeTimer = 1.9 + Math.random() * 2.4;
      animState.gazeYawTarget = Math.random() < 0.62 ? 0.14 : -0.02;
    }

    let groomHeadYaw = 0.13 + Math.sin(elapsed * 0.85) * 0.045;
    let brideHeadYaw = -0.13 - Math.sin(elapsed * 0.85) * 0.045;
    let groomHeadRoll = -hipRoll * 0.3;
    let brideHeadRoll = hipRoll * 0.3;
    let eyeLookFactor = animState.gazeYawTarget;

    if (animState.subhoDrishtiTimer > 0) {
      animState.subhoDrishtiTimer = Math.max(0, animState.subhoDrishtiTimer - dt);
      const t = 4.8 - animState.subhoDrishtiTimer;

      // Release curled hand-hold fingers gracefully while parting Paan Pata
      brideLeftArm.fingers.forEach((fp) => { fp.rotation.x = THREE.MathUtils.lerp(fp.rotation.x, 0.28, 0.2); });
      groomRightArm.fingers.forEach((fp) => { fp.rotation.x = THREE.MathUtils.lerp(fp.rotation.x, 0.25, 0.2); });

      if (t < 1.7) {
        const s = THREE.MathUtils.smoothstep(Math.min(1, t / 0.85), 0, 1);
        brideLeftArm.shoulderPivot.rotation.set(
          THREE.MathUtils.lerp(-0.16, -1.48, s),
          THREE.MathUtils.lerp(-0.08, 0, s),
          THREE.MathUtils.lerp(-0.16, 0.22, s)
        );
        brideLeftArm.elbowPivot.rotation.set(THREE.MathUtils.lerp(-0.48, -1.36, s), 0, -0.12 * s);
        brideLeftArm.handPivot.rotation.set(0.18 * s, THREE.MathUtils.lerp(0.65, 0.15, s), 0.12 * s);

        brideRightArm.shoulderPivot.rotation.set(
          THREE.MathUtils.lerp(0, -1.48, s),
          0,
          THREE.MathUtils.lerp(0.08, -0.22, s)
        );
        brideRightArm.elbowPivot.rotation.set(THREE.MathUtils.lerp(-0.18, -1.36, s), 0, 0.12 * s);
        brideRightArm.handPivot.rotation.set(0.18 * s, -0.15 * s, -0.12 * s);

        groomRightArm.shoulderPivot.rotation.set(THREE.MathUtils.lerp(-0.14, -0.58, s), 0.08, 0.12);
        groomRightArm.elbowPivot.rotation.x = THREE.MathUtils.lerp(-0.44, -0.92, s);
        groomRightArm.handPivot.rotation.set(0.1, THREE.MathUtils.lerp(-0.65, -0.2, s), 0);

        leftPaan.scale.setScalar(THREE.MathUtils.lerp(0.001, 1.05, s));
        rightPaan.scale.setScalar(THREE.MathUtils.lerp(0.001, 1.05, s));
      } else if (t < 3.7) {
        const openP = THREE.MathUtils.smoothstep(Math.min(1, (t - 1.7) / 0.85), 0, 1);
        const gentleSway = Math.sin(elapsed * 3.4) * 0.04;

        brideLeftArm.shoulderPivot.rotation.set(-1.48 + gentleSway, -0.35 * openP, THREE.MathUtils.lerp(0.22, -0.62, openP));
        brideLeftArm.elbowPivot.rotation.set(THREE.MathUtils.lerp(-1.36, -1.04, openP), 0, -0.22 * openP);
        brideLeftArm.handPivot.rotation.set(0.18, THREE.MathUtils.lerp(0.15, 0.45, openP), THREE.MathUtils.lerp(0.12, -0.25, openP));

        brideRightArm.shoulderPivot.rotation.set(-1.48 - gentleSway, 0.35 * openP, THREE.MathUtils.lerp(-0.22, 0.62, openP));
        brideRightArm.elbowPivot.rotation.set(THREE.MathUtils.lerp(-1.36, -1.04, openP), 0, 0.22 * openP);
        brideRightArm.handPivot.rotation.set(0.18, THREE.MathUtils.lerp(-0.15, -0.45, openP), THREE.MathUtils.lerp(-0.12, 0.25, openP));

        groomRightArm.shoulderPivot.rotation.set(-0.58, 0.08, 0.12);
        groomRightArm.elbowPivot.rotation.x = -0.92;
        groomRightArm.handPivot.rotation.set(0.1, -0.2, 0);

        leftPaan.scale.setScalar(1.05);
        rightPaan.scale.setScalar(1.05);
        groomHeadYaw = 0.42;
        brideHeadYaw = -0.42;
        brideHeadRoll = -0.06 * openP;
        eyeLookFactor = 0.22;
      } else {
        const fade = THREE.MathUtils.smoothstep((t - 3.7) / 1.1, 0, 1);
        brideLeftArm.shoulderPivot.rotation.set(
          THREE.MathUtils.lerp(-1.48, -0.16, fade),
          THREE.MathUtils.lerp(-0.35, -0.08, fade),
          THREE.MathUtils.lerp(-0.62, -0.16, fade)
        );
        brideLeftArm.elbowPivot.rotation.set(THREE.MathUtils.lerp(-1.04, -0.48, fade), 0, THREE.MathUtils.lerp(0, -0.04, fade));
        brideLeftArm.handPivot.rotation.set(
          THREE.MathUtils.lerp(0.18, 0.06, fade),
          THREE.MathUtils.lerp(0.45, 0.65, fade),
          THREE.MathUtils.lerp(-0.25, 0.18, fade)
        );

        brideRightArm.shoulderPivot.rotation.set(
          THREE.MathUtils.lerp(-1.48, 0, fade),
          THREE.MathUtils.lerp(0.35, 0, fade),
          THREE.MathUtils.lerp(0.62, 0.08, fade)
        );
        brideRightArm.elbowPivot.rotation.set(THREE.MathUtils.lerp(-1.04, -0.18, fade), 0, 0);
        brideRightArm.handPivot.rotation.set(THREE.MathUtils.lerp(0.18, 0, fade), THREE.MathUtils.lerp(-0.45, 0, fade), THREE.MathUtils.lerp(0.25, 0, fade));

        groomRightArm.shoulderPivot.rotation.set(THREE.MathUtils.lerp(-0.58, -0.14, fade), 0.08, THREE.MathUtils.lerp(0.12, 0.14, fade));
        groomRightArm.elbowPivot.rotation.x = THREE.MathUtils.lerp(-0.92, -0.44, fade);
        groomRightArm.handPivot.rotation.set(0.06, THREE.MathUtils.lerp(-0.2, -0.65, fade), THREE.MathUtils.lerp(0, -0.18, fade));

        leftPaan.scale.setScalar(THREE.MathUtils.lerp(1.05, 0.001, fade));
        rightPaan.scale.setScalar(THREE.MathUtils.lerp(1.05, 0.001, fade));
      }
    } else {
      leftPaan.scale.setScalar(0.001);
      rightPaan.scale.setScalar(0.001);

      const brideOuterSwing = Math.sin(phaseR) * 0.36 * strideWeight;
      brideRightArm.shoulderPivot.rotation.set(brideOuterSwing, 0, 0.08);
      brideRightArm.elbowPivot.rotation.set(-0.18 - Math.max(0, -brideOuterSwing) * 0.55, 0, 0);
      brideRightArm.handPivot.rotation.set(Math.sin(phaseR - 0.5) * 0.08 * strideWeight, 0, 0);

      brideLeftArm.shoulderPivot.rotation.set(-0.16 + claspPitch, -0.08, -0.16);
      brideLeftArm.elbowPivot.rotation.set(-0.48 + claspElbow, 0, -0.04);
      brideLeftArm.handPivot.rotation.set(0.06, 0.65, 0.18);
      brideLeftArm.fingers.forEach((fp) => {
        fp.rotation.x = THREE.MathUtils.lerp(fp.rotation.x, 0.68, 0.16);
      });
    }

    ornaVeil.rotation.x = 0.08 + Math.sin(elapsed * 2.4) * 0.04 + strideWeight * 0.15;
    kodomDrops.forEach((drop, i) => {
      drop.rotation.z = Math.sin(elapsed * 3.5 + i) * 0.05 + Math.sin(phaseL) * 0.095 * strideWeight;
    });
    brideHead.jhumkaPivots.forEach((jp, i) => {
      jp.rotation.z = Math.sin(elapsed * 4.2 + i * 0.5) * 0.05 + Math.sin(phaseL) * 0.085 * strideWeight;
    });

    // Smooth natural blinking & live eyeball tracking
    animState.blinkTimer -= dt;
    if (animState.blinkTimer <= 0) {
      animState.blinkTimer = 2.6 + Math.random() * 2.8;
      animState.blinkProgress = 1.0;
    }
    let blinkShape = 0;
    if (animState.blinkProgress > 0) {
      animState.blinkProgress = Math.max(0, animState.blinkProgress - dt * 5.8);
      blinkShape = Math.sin(animState.blinkProgress * Math.PI);
    }
    const lidAngle = THREE.MathUtils.lerp(-0.84, 0.28, blinkShape);
    groomHead.eyelids.forEach((lid) => { lid.rotation.x = lidAngle; });
    brideHead.eyelids.forEach((lid) => { lid.rotation.x = lidAngle; });

    groomHead.eyeballs.forEach(({ mesh, baseYaw }) => {
      mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, baseYaw + eyeLookFactor, 0.08);
    });
    brideHead.eyeballs.forEach(({ mesh, baseYaw }) => {
      mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, baseYaw - eyeLookFactor, 0.08);
    });

    if (animState.saatPaakTimer > 0) {
      animState.saatPaakTimer = Math.max(0, animState.saatPaakTimer - dt);
      const progress = 1 - animState.saatPaakTimer / 4.5;
      coupleRoot.rotation.y = progress * Math.PI * 2;
    } else {
      coupleRoot.rotation.y = THREE.MathUtils.lerp(coupleRoot.rotation.y, 0, 0.12);
    }

    if (animState.celebrateTimer > 0 && animState.subhoDrishtiTimer <= 0) {
      animState.celebrateTimer = Math.max(0, animState.celebrateTimer - dt);
      const wave = Math.sin(elapsed * 14) * 0.35;
      groomLeftArm.shoulderPivot.rotation.z = -1.9 + wave;
      groomLeftArm.elbowPivot.rotation.x = -0.45;
      brideRightArm.shoulderPivot.rotation.z = 1.9 - wave;
      brideRightArm.elbowPivot.rotation.x = -0.45;
    } else {
      groomLeftArm.shoulderPivot.rotation.z = THREE.MathUtils.lerp(groomLeftArm.shoulderPivot.rotation.z, -0.08, 0.12);
      if (animState.subhoDrishtiTimer <= 0) {
        brideRightArm.shoulderPivot.rotation.z = THREE.MathUtils.lerp(brideRightArm.shoulderPivot.rotation.z, 0.08, 0.12);
      }
    }

    // Vestibular head stabilization (level gaze + gentle stride rhythm nod + shy roll)
    groomNeckGroup.rotation.y = THREE.MathUtils.lerp(groomNeckGroup.rotation.y, groomHeadYaw, 0.1);
    brideNeckGroup.rotation.y = THREE.MathUtils.lerp(brideNeckGroup.rotation.y, brideHeadYaw, 0.1);
    groomNeckGroup.rotation.z = THREE.MathUtils.lerp(groomNeckGroup.rotation.z, groomHeadRoll, 0.1);
    brideNeckGroup.rotation.z = THREE.MathUtils.lerp(brideNeckGroup.rotation.z, brideHeadRoll, 0.1);
    groomNeckGroup.rotation.x = Math.cos(phaseL * 2) * 0.022 * strideWeight - 0.015 * strideWeight;
    brideNeckGroup.rotation.x = Math.cos(phaseL * 2) * 0.02 * strideWeight - 0.012 * strideWeight;
  }

  return {
    root: coupleRoot,
    groom,
    bride,
    update,
    triggerSubhoDrishti,
    triggerSaatPaak,
    triggerCelebrate
  };
}
