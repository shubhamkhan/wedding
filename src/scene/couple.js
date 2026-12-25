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
  material.customProgramCacheKey = () => `wedding_cloth_${key}_v3`;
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
 * Injects warm Fresnel subsurface wrap glow & soft wrap-diffuse terminators into skin
 * materials in linear light space for genuine film-style human skin realism.
 */
function applySkinSubsurfaceShader(material, { tint = 0xff6b47, strength = 0.2 } = {}) {
  const sssColor = new THREE.Color(tint);
  material.customProgramCacheKey = () => 'wedding_skin_sss_v2';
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
        float ndv = saturate(dot(geometryNormal, geometryViewDir));
        float sssFresnel = pow(max(0.0001, 1.0 - ndv), 2.35);
        float wrapBand = smoothstep(0.04, 0.58, 1.0 - ndv) * 0.42 + sssFresnel * 0.85;
        reflectedLight.indirectDiffuse += uSssTint * wrapBand * uSssStrength;
        reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.028, 0.986, 0.962), 1.0 - ndv);`
      );
  };
  return material;
}

/**
 * Generates a variable-radius tapered tube along any 3D curve using Frenet frames
 * so eyebrows, lips, and eyelid folds taper naturally rather than looking like uniform pipes.
 */
function createTaperedTubeGeo(curve, radiusFn, tubularSegs = 20, radialSegs = 10) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const vert = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = Math.max(0.0008, radiusFn(t));

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      vert.copy(p).addScaledVector(N, r * cos).addScaledVector(B, r * sin);
      positions.push(vert.x, vert.y, vert.z);
      uvs.push(t, j / radialSegs);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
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
 * Sculpts an authentic animated-film human head mesh with true cranial depth,
 * brow ridge, deep orbital sockets, cheekbones, subtle buccal hollow, integrated
 * nasal root, defined jaw angle, and tapered chin (phiStart = -PI/2 faces +Z).
 */
function createMoviePixarHeadGeo({ isBride = false }) {
  const geo = new THREE.SphereGeometry(0.305, 80, 60, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    v.y *= isBride ? 1.05 : 1.09;
    v.x *= isBride ? 0.87 : 0.90;
    v.z *= v.z < 0 ? 1.04 : 0.94; // Realistic posterior cranium depth

    // Subtle temple narrowing above cheekbones
    if (v.y > 0.035 && v.y < 0.21 && v.z > -0.02) {
      const templeW = Math.sin(Math.min(1, (v.y - 0.035) / 0.175) * Math.PI);
      v.x *= 1 - 0.068 * templeW;
    }

    // Anatomical orbital eye-socket recess so eyes nestle naturally beneath brow
    if (v.z > 0.13 && v.y > -0.028 && v.y < 0.088) {
      const ex = Math.abs(v.x) - 0.094;
      const ey = v.y - 0.024;
      const eyeDist = Math.hypot(ex, ey);
      if (eyeDist < 0.084) {
        const recess = Math.cos((eyeDist / 0.084) * (Math.PI * 0.5));
        v.z -= recess * 0.022;
      }
    }

    // Sculpted superciliary brow arch & glabella above eye sockets
    if (v.z > 0.15 && v.y >= 0.068 && v.y < 0.135) {
      const bx = Math.abs(v.x) - 0.088;
      if (Math.abs(bx) < 0.088) {
        const arch = (1 - Math.abs(bx) / 0.088) * Math.sin(((v.y - 0.068) / 0.067) * Math.PI);
        v.z += arch * (isBride ? 0.007 : 0.01);
      }
    }

    // Subtle integrated glabella-to-nasal root bridge transition
    if (v.z > 0.2 && v.y > -0.025 && v.y < 0.072 && Math.abs(v.x) < 0.032) {
      const nx = 1 - Math.abs(v.x) / 0.032;
      const ny = Math.sin(Math.min(1, (0.072 - v.y) / 0.097) * Math.PI);
      v.z += nx * nx * ny * 0.01;
    }

    // Soft Pixar jawline & cute rounded chin taper
    if (v.y < -0.035) {
      const chinT = Math.min(1, (-0.035 - v.y) / 0.295);
      const jawCorner = Math.exp(-Math.pow((v.y + 0.125) / 0.048, 2)) * (isBride ? 0.012 : 0.026);
      const taper = (isBride ? 1 - chinT * 0.31 : 1 - chinT * 0.22) + jawCorner;
      v.x *= taper;
      if (v.z > 0) v.z *= 1 - chinT * 0.11;
    }

    // Appealing warm Pixar apple cheeks below eyes framing the smile cleanly
    if (v.z > 0.11 && v.y > -0.095 && v.y < 0.01) {
      const cx = Math.abs(v.x) - 0.124;
      const cy = v.y + 0.038;
      const cheekDist = Math.hypot(cx, cy);
      if (cheekDist < 0.086) {
        const swell = Math.cos((cheekDist / 0.086) * (Math.PI * 0.5));
        v.z += swell * 0.02;
        v.x += Math.sign(v.x) * swell * 0.008;
      }
    }

    // Anatomical mouth/philtrum shelf & sculpted chin tip projection
    if (v.z > 0.17 && v.y > -0.145 && v.y < -0.045 && Math.abs(v.x) < 0.075) {
      const mDist = Math.hypot(v.x / 0.075, (v.y + 0.088) / 0.052);
      if (mDist < 1) {
        v.z += Math.cos(mDist * Math.PI * 0.5) * 0.011;
      }
    }
    if (v.z > 0.14 && v.y < -0.155 && v.y > -0.255 && Math.abs(v.x) < 0.06) {
      const chDist = Math.hypot(v.x / 0.06, (v.y + 0.195) / 0.05);
      if (chDist < 1) {
        v.z += Math.cos(chDist * Math.PI * 0.5) * (isBride ? 0.01 : 0.014);
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a continuous anatomical 3D nose with flared nasal root, contoured dorsum ridge,
 * rounded tip, and delicate nostril wings (alae) instead of primitive stacked capsules/spheres.
 */
function createSculptedNoseGeo(isBride = false) {
  const geo = new THREE.SphereGeometry(0.036, 32, 24);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yn = THREE.MathUtils.clamp((v.y + 0.036) / 0.072, 0, 1); // 0=base, 1=bridge top

    // Narrow bridge tapering smoothly backward at top, widening into nostril wings near base
    const widthProfile =
      yn > 0.35 ? THREE.MathUtils.lerp(0.62, 0.44, (yn - 0.35) / 0.65) : THREE.MathUtils.lerp(0.92, 0.62, yn / 0.35);
    v.x *= widthProfile * (isBride ? 0.92 : 1.04);
    v.y *= 1.18;

    // Dorsum bridge curve: slimmer/higher at middle, proud rounded tip at yNorm~0.24, recessed base
    const tipMask = Math.exp(-Math.pow((yn - 0.24) / 0.19, 2));
    const backFade = v.z < 0 ? 0.55 : 1.0;
    v.z *= (0.58 + 0.45 * tipMask) * backFade * (isBride ? 0.94 : 1.04);
    if (yn > 0.65) v.z -= (yn - 0.65) * 0.028; // Tuck upper root seamlessly into glabella

    // Subtle nostril alae flare on left/right sides near base
    if (yn < 0.34 && Math.abs(v.x) > 0.011 && v.z > -0.008) {
      const ala = Math.sin((yn / 0.34) * Math.PI);
      v.x += Math.sign(v.x) * ala * (isBride ? 0.0045 : 0.006);
      v.z += ala * 0.003;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a human ear pinna with recessed inner concha hollow, helix curve, and earlobe.
 */
function createSculptedEarGeo(side = 1) {
  const geo = new THREE.SphereGeometry(0.048, 22, 18);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yn = v.y / 0.048;
    const zn = v.z / 0.048;
    // Slight upper flare and soft rounded lower lobe
    const widthScale = yn > 0 ? 0.78 : 0.64;
    v.z *= widthScale;
    v.y *= 1.08;
    v.x *= 0.38;

    // Carve subtle inner concha depression facing outward (+side)
    const radialFace = Math.hypot(zn * 0.9, yn * 0.85);
    if (v.x * side > 0 && radialFace < 0.72) {
      const hollow = Math.cos((radialFace / 0.72) * (Math.PI * 0.5));
      v.x -= side * hollow * 0.008;
    } else if (v.x * side > 0 && radialFace >= 0.72) {
      // Gentle helix outer ridge
      v.x += side * 0.003;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createShubhamSculptedHair(hairMat) {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.314, 64, 44, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    // Clear ONLY the front face oval & chin/jaw below temples; keep smooth continuous temple hair behind ears!
    const faceWidthAtY = 0.215 * (v.y < 0.04 ? 0.92 : 1.0);
    const hairlineY = 0.145 + Math.cos(v.x * 5.6) * 0.022;
    const inFrontFace = v.z > 0.04 && Math.abs(v.x) < faceWidthAtY && v.y < hairlineY;
    const isLowerJawSide = v.y < -0.02 && v.z > -0.1;
    const isNapeBottom = v.y < -0.14 && v.z <= -0.1;
    if (inFrontFace || isLowerJawSide || isNapeBottom) {
      v.multiplyScalar(0.68);
    } else {
      // Sculpted wavy Pixar crown & tapered short sides seamlessly meeting behind the ears
      if (v.y > 0.1 && v.z > -0.09) {
        const topFactor = Math.min(1, (v.y - 0.1) / 0.21);
        const waveRipple = Math.sin(v.x * 16 + v.z * 8) * 0.012 * topFactor;
        v.y += topFactor * 0.072 + waveRipple;
        v.z += topFactor * 0.036 * Math.max(0, v.z);
        v.x *= 0.95 + topFactor * 0.02;
      } else {
        v.x *= 0.955;
      }
      v.z *= v.z < 0 ? 1.03 : 0.97;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const hairMesh = new THREE.Mesh(geo, hairMat);
  hairMesh.castShadow = true;
  group.add(hairMesh);

  // Clean sculpted front quiff wave peeking under Topor
  const frontSwoop = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 14), hairMat);
  frontSwoop.scale.set(1.42, 0.5, 0.72);
  frontSwoop.position.set(0.018, 0.214, 0.205);
  frontSwoop.rotation.set(0.32, 0, -0.14);
  group.add(frontSwoop);

  // Neat tapered sideburns tucked smoothly in front of the ears
  [-1, 1].forEach((side) => {
    const sb = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.075, 6, 10), hairMat);
    sb.position.set(side * 0.246, 0.045, 0.025);
    sb.rotation.z = side * 0.08;
    group.add(sb);
  });

  return group;
}

function createAnamikaSculptedHair(hairMat) {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.312, 64, 44, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    const partArch = 0.135 + Math.abs(v.x) * 0.28;
    const inFaceFront = v.z > 0.04 && v.y < partArch && Math.abs(v.x) < 0.215;
    if (inFaceFront) {
      v.multiplyScalar(0.68);
    } else {
      v.x *= 0.96;
      v.z *= v.z < 0 ? 1.04 : 0.96;
      if (v.y > 0.14 && v.z > 0.05 && Math.abs(v.x) < 0.028) {
        v.y -= 0.011;
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const hairShell = new THREE.Mesh(geo, hairMat);
  hairShell.castShadow = true;
  group.add(hairShell);

  // Soft cascading layered hair locks flowing down back & shoulders
  const backGeo = new THREE.CylinderGeometry(0.215, 0.305, 0.74, 32, 14, false, Math.PI * 0.58, Math.PI * 0.84);
  const bPos = backGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    const bz = bPos.getZ(i);
    const wave = Math.sin(bx * 24 + by * 10) * 0.01;
    bPos.setXYZ(i, bx, by, bz + wave);
  }
  backGeo.computeVertexNormals();
  const backFlow = new THREE.Mesh(backGeo, hairMat);
  backFlow.position.set(0, -0.26, -0.095);
  group.add(backFlow);

  // Soft romantic side locks curving delicately past temples/ears
  [-1, 1].forEach((side) => {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.16, 8, 12), hairMat);
    lock.position.set(side * 0.228, -0.05, 0.025);
    lock.rotation.set(0.08, 0, side * 0.16);
    group.add(lock);
  });

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), hairMat);
  bun.position.set(0, -0.01, -0.27);
  group.add(bun);

  const gajraMat = new THREE.MeshStandardMaterial({
    color: 0xfff9ed,
    emissive: 0x3b2c1a,
    emissiveIntensity: 0.12,
    roughness: 0.4
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), gajraMat);
    pearl.position.set(Math.cos(a) * 0.14, -0.01 + Math.sin(a) * 0.14, -0.22);
    group.add(pearl);
  }

  return group;
}

function buildPixarEyesAndBrows(skinMat, hairMat, isBride = false) {
  const eyesGroup = new THREE.Group();
  const eyeTex = createPixarEyeTexture();
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03
  });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: 0.45 });
  const eyelids = [];
  const eyeballs = [];

  [-1, 1].forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.094, 0.025, 0.246);

    // Expressive Disney almond eye contour (balanced width > height, bright clear sclera corners)
    const eyeball = new THREE.Mesh(
      new THREE.SphereGeometry(isBride ? 0.055 : 0.051, 28, 22, -Math.PI / 2, Math.PI * 2),
      eyeMat
    );
    eyeball.scale.set(1.06, isBride ? 0.96 : 0.89, 0.70);
    eyeball.rotation.y = -side * 0.04;
    eyePivot.add(eyeball);
    eyeballs.push({ mesh: eyeball, baseYaw: -side * 0.04 });

    // Delicate lower eyelid rim hugging eyeball cleanly
    const lowerLidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.051 * side, -0.01, 0.018),
      new THREE.Vector3(0, -0.036, 0.034),
      new THREE.Vector3(0.053 * side, -0.009, 0.017)
    ]);
    eyePivot.add(
      new THREE.Mesh(
        createTaperedTubeGeo(lowerLidCurve, (t) => 0.0016 + Math.sin(t * Math.PI) * 0.0028, 16, 8),
        skinMat
      )
    );

    const lidPivot = new THREE.Group();
    const upperLidShell = new THREE.Mesh(
      new THREE.SphereGeometry(isBride ? 0.056 : 0.052, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      skinMat
    );
    upperLidShell.scale.set(1.07, isBride ? 0.95 : 0.89, 0.73);
    lidPivot.add(upperLidShell);
    lidPivot.rotation.x = -1.04;
    eyePivot.add(lidPivot);
    eyelids.push(lidPivot);

    // Sweeping Disney upper lashline & subtle eyelid crease
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052 * side, 0.004, 0.018),
      new THREE.Vector3(0, 0.039, 0.036),
      new THREE.Vector3(0.055 * side, 0.011, 0.017)
    ]);
    eyePivot.add(
      new THREE.Mesh(
        createTaperedTubeGeo(
          lashCurve,
          (t) => (isBride ? 0.0024 : 0.0016) + Math.sin(t * Math.PI) * (isBride ? 0.0046 : 0.0028),
          16,
          8
        ),
        lashMat
      )
    );

    const creaseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.045 * side, 0.018, 0.02),
      new THREE.Vector3(0, 0.048, 0.034),
      new THREE.Vector3(0.048 * side, 0.022, 0.018)
    ]);
    eyePivot.add(
      new THREE.Mesh(
        createTaperedTubeGeo(creaseCurve, (t) => 0.0014 + Math.sin(t * Math.PI) * 0.0024, 14, 8),
        skinMat
      )
    );

    if (isBride) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.024, 6), lashMat);
      wing.position.set(side * 0.056, 0.015, 0.019);
      wing.rotation.z = -side * 1.12;
      eyePivot.add(wing);
    }

    // Expressive soft-arched Pixar eyebrows seated flush & proud on brow ridge
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.036, 0.102, 0.282),
      new THREE.Vector3(side * 0.095, isBride ? 0.124 : 0.116, 0.278),
      new THREE.Vector3(side * 0.152, isBride ? 0.098 : 0.098, 0.249)
    ]);
    eyesGroup.add(
      new THREE.Mesh(
        createTaperedTubeGeo(
          browCurve,
          (t) => {
            const base = isBride ? 0.0085 : 0.0124;
            return base * Math.pow(1 - t * 0.62, 1.1) * (0.55 + 0.45 * Math.sin(Math.min(1, t * 2.5) * Math.PI * 0.5));
          },
          18,
          8
        ),
        hairMat
      )
    );

    eyesGroup.add(eyePivot);
  });

  return { eyesGroup, eyelids, eyeballs };
}

function buildSculptedSmile(isBride = false) {
  const smileGroup = new THREE.Group();
  // Positioned cleanly on anterior mouth shelf (+0.287) so full smiling corners sit proud of cheeks
  smileGroup.position.set(0, -0.088, 0.287);

  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x621c22, roughness: 0.65 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.2 });

  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), cavityMat);
  cavity.scale.set(1.22, 0.22, 0.14);
  cavity.position.set(0, 0, -0.002);

  const teethCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.008, -0.007),
    new THREE.Vector3(-0.018, 0.001, 0.002),
    new THREE.Vector3(0, -0.001, 0.005),
    new THREE.Vector3(0.018, 0.001, 0.002),
    new THREE.Vector3(0.04, 0.008, -0.007)
  ]);
  const teethArc = new THREE.Mesh(
    createTaperedTubeGeo(teethCurve, (t) => 0.0022 + Math.sin(t * Math.PI) * 0.0044, 16, 8),
    teethMat
  );

  if (isBride) {
    const lipMat = new THREE.MeshPhysicalMaterial({ color: 0xc93b4b, roughness: 0.26, clearcoat: 0.35 });

    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052, 0.015, -0.009),
      new THREE.Vector3(-0.016, 0.009, 0.006),
      new THREE.Vector3(0, 0.005, 0.009),
      new THREE.Vector3(0.016, 0.009, 0.006),
      new THREE.Vector3(0.052, 0.015, -0.009)
    ]);
    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048, 0.013, -0.008),
      new THREE.Vector3(-0.02, -0.008, 0.004),
      new THREE.Vector3(0, -0.012, 0.008),
      new THREE.Vector3(0.02, -0.008, 0.004),
      new THREE.Vector3(0.048, 0.013, -0.008)
    ]);

    smileGroup.add(
      cavity,
      teethArc,
      new THREE.Mesh(
        createTaperedTubeGeo(upperCurve, (t) => 0.0015 + Math.pow(Math.sin(t * Math.PI), 0.72) * 0.005, 22, 10),
        lipMat
      ),
      new THREE.Mesh(
        createTaperedTubeGeo(lowerCurve, (t) => 0.0017 + Math.pow(Math.sin(t * Math.PI), 0.68) * 0.0062, 22, 10),
        lipMat
      )
    );
  } else {
    const lipMat = new THREE.MeshStandardMaterial({ color: 0xac534b, roughness: 0.44 });

    const upperLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.056, 0.015, -0.01),
      new THREE.Vector3(-0.016, 0.008, 0.006),
      new THREE.Vector3(0, 0.005, 0.008),
      new THREE.Vector3(0.016, 0.008, 0.006),
      new THREE.Vector3(0.056, 0.015, -0.01)
    ]);
    const lowerLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052, 0.013, -0.009),
      new THREE.Vector3(-0.02, -0.009, 0.003),
      new THREE.Vector3(0, -0.013, 0.007),
      new THREE.Vector3(0.02, -0.009, 0.003),
      new THREE.Vector3(0.052, 0.013, -0.009)
    ]);

    smileGroup.add(
      cavity,
      teethArc,
      new THREE.Mesh(
        createTaperedTubeGeo(upperLipCurve, (t) => 0.0014 + Math.pow(Math.sin(t * Math.PI), 0.75) * 0.0046, 20, 10),
        lipMat
      ),
      new THREE.Mesh(
        createTaperedTubeGeo(lowerLipCurve, (t) => 0.0017 + Math.pow(Math.sin(t * Math.PI), 0.7) * 0.0058, 20, 10),
        lipMat
      )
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
      color: isBride ? 0xe5a67c : 0xd89062,
      roughness: 0.45,
      sheen: 0.34,
      sheenColor: new THREE.Color(0xffbfa3)
    }),
    { tint: 0xff6b47, strength: 0.2 }
  );

  const hairTex = createHairStrandTexture();
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairTex,
    color: 0x241a16,
    roughness: 0.38,
    metalness: 0.08,
    sheen: 0.42,
    sheenColor: new THREE.Color(0x6b5344)
  });

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c354, metalness: 0.82, roughness: 0.2 });

  const headMesh = new THREE.Mesh(createMoviePixarHeadGeo({ isBride }), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Soft Pixar-contoured 3D Nose nestled harmoniously into face
  const sculptedNose = new THREE.Mesh(createSculptedNoseGeo(isBride), baseSkinMat);
  sculptedNose.scale.set(0.95, 0.94, 0.82);
  sculptedNose.position.set(0, -0.024, 0.275);
  sculptedNose.rotation.x = -0.15;
  headGroup.add(sculptedNose);

  if (isBride) {
    const nath = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.004, 8, 16), goldMat);
    nath.position.set(0.02, -0.047, 0.289);
    nath.rotation.y = Math.PI / 2.5;
    headGroup.add(nath);
  }

  const { eyesGroup, eyelids, eyeballs } = buildPixarEyesAndBrows(baseSkinMat, hairMat, isBride);
  headGroup.add(eyesGroup);
  headGroup.add(buildSculptedSmile(isBride));

  // 3D Sculpted Ears with outer helix rim, inner concha hollow & Pivoted Jhumkas
  const jhumkaPivots = [];
  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.268, -0.022, -0.012);
    earGroup.rotation.y = -side * 0.24;
    const ear = new THREE.Mesh(createSculptedEarGeo(side), baseSkinMat);
    earGroup.add(ear);
    headGroup.add(earGroup);

    if (isBride) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), goldMat);
      stud.position.set(side * 0.288, -0.056, 0.014);
      const jhumkaPivot = new THREE.Group();
      jhumkaPivot.position.set(side * 0.292, -0.066, 0.014);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.058, 14), goldMat);
      bell.position.y = -0.042;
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
 * Sculpts a genuine asymmetric Bengali Dhoti thigh wrap with ballooning kaccha folds,
 * diagonal hip-to-knee pleats, and natural overlapping drape (side = -1 left / +1 right).
 */
function createDhotiThighGeo(thighLen, side = 1) {
  const pts = [
    new THREE.Vector2(0.068, -thighLen),
    new THREE.Vector2(0.076, -thighLen * 0.85),
    new THREE.Vector2(0.094, -thighLen * 0.62),
    new THREE.Vector2(0.106, -thighLen * 0.36),
    new THREE.Vector2(0.102, -thighLen * 0.14),
    new THREE.Vector2(0.09, 0)
  ];
  const geo = new THREE.LatheGeometry(pts, 44);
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

    // Rounded U-shaped Bengali kaccha billow on outer hip/front while tucking inner thigh cleanly
    const asymScale = 1 + (outerDot * 0.18 + frontDot * 0.14 - innerDot * 0.18) * midWeight;
    v.x *= asymScale;
    v.z *= asymScale * 0.94;

    // Sweeping diagonal Dhoti pleats curving from outer waist toward inner knee
    const diagPhase = yNorm * Math.PI * 3.1 - angle * side * 2.4;
    const pleat = Math.sin(diagPhase) * 0.0085 * midWeight * (0.35 + outerDot * 0.65 + frontDot * 0.55);
    const r = Math.hypot(v.x, v.z);
    if (r > 0.01) {
      v.x += (v.x / r) * pleat;
      v.z += (v.z / r) * pleat;
    }

    // Softly draped knee-cap fabric overhang near thigh bottom
    if (yNorm > 0.78 && frontDot > 0.15) {
      v.z += Math.sin(((yNorm - 0.78) / 0.22) * Math.PI) * frontDot * 0.012;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts an authentic Bengali Dhoti lower-leg wrap (calf -> ankle) with an overlapping
 * vertical front fold seam, diagonal calf pleats, and a naturally slanted cloth hem.
 */
function createDhotiShinDrapeGeo(shinLen, side = 1) {
  const pts = [
    new THREE.Vector2(0.044, -shinLen + 0.024),
    new THREE.Vector2(0.052, -shinLen * 0.74),
    new THREE.Vector2(0.064, -shinLen * 0.44),
    new THREE.Vector2(0.072, -shinLen * 0.18),
    new THREE.Vector2(0.07, 0.01)
  ];
  const geo = new THREE.LatheGeometry(pts, 44);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yNorm = THREE.MathUtils.clamp(-v.y / shinLen, 0, 1);
    const angle = Math.atan2(v.x, v.z); // 0 = front
    const outerDot = Math.max(0, Math.sin(angle) * side);
    const backDot = Math.max(0, -Math.cos(angle));
    const frontDot = Math.max(0, Math.cos(angle));

    // Gently looser behind calf & outer ankle, cleaner tapered front
    const calfMask = Math.exp(-Math.pow((yNorm - 0.36) / 0.26, 2));
    v.z *= 0.96 + calfMask * backDot * 0.12;
    v.x *= 0.98 + calfMask * outerDot * 0.12;

    // Vertical overlapping Bengali dhoti crease down anterior-outer shin
    const seamAngle = side * 0.28;
    const seamDist = Math.abs(angle - seamAngle);
    if (seamDist < 0.35) {
      const seamStep = (1 - seamDist / 0.35) * (0.0085 + 0.003 * Math.sin(yNorm * Math.PI));
      const r = Math.hypot(v.x, v.z);
      if (r > 0.01) {
        v.x += (v.x / r) * seamStep;
        v.z += (v.z / r) * seamStep;
      }
    }

    // Soft diagonal cloth ripples tapering neatly to ankle hem
    const pleat = Math.sin(angle * 7 + yNorm * 4.5 * side) * 0.004 * (0.35 + yNorm * 0.55);
    const r = Math.hypot(v.x, v.z);
    if (r > 0.01) {
      v.x += (v.x / r) * pleat;
      v.z += (v.z / r) * pleat;
    }

    // Natural slanted hem around ankle (higher at inner ankle, slightly draped down at outer heel)
    if (yNorm > 0.72) {
      const hemT = (yNorm - 0.72) / 0.28;
      v.y += (frontDot * 0.006 - outerDot * 0.007 - backDot * 0.008) * hemT;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a genuine cascading zig-zag pleated Bengali Dhuti Kocha fan panel
 * tapering from a tucked waist bundle at top to crisp layered accordion folds at ankle.
 */
function createDhutiKochaGeo(height = 0.54) {
  const segX = 48;
  const segY = 28;
  const geo = new THREE.PlaneGeometry(0.18, height, segX, segY);
  geo.translate(0, -height * 0.5, 0);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const xRaw = pos.getX(i); // -0.09 .. +0.09
    const y = pos.getY(i);
    const u = xRaw / 0.18 + 0.5; // 0 .. 1 across width
    const yNorm = THREE.MathUtils.clamp(-y / height, 0, 1);

    // Narrow gathered waist knot fanning gracefully into wide fluted lower Kocha pleats
    const fanSpread = THREE.MathUtils.lerp(0.32, 1.18, Math.pow(yNorm, 0.78));
    let x = xRaw * fanSpread;

    // 5 crisp accordion zig-zag pleats (deep Z relief + subtle lateral fan tuck)
    const pleatPhase = u * Math.PI * 5;
    const pleatWave = Math.sin(pleatPhase);
    const depthScale = THREE.MathUtils.lerp(0.007, 0.022, Math.pow(yNorm, 0.75));
    const archCurve = Math.cos((u - 0.5) * Math.PI) * 0.022;
    const drapeSway = Math.sin(yNorm * Math.PI * 0.72) * 0.024 - yNorm * 0.012;

    const z = archCurve + pleatWave * depthScale + drapeSway;
    // Slight central V-drape and gentle asymmetric cascading bottom corners
    const cornerV = (1 - Math.abs(u - 0.5) * 1.4) * 0.022 * yNorm + (u - 0.5) * 0.014 * yNorm;
    const yFinal = y - cornerV;

    pos.setXYZ(i, x, yFinal, z);
    // Map v=0 near bottom border so Dhuti Paar runs naturally along bottom edge
    uv.setXY(i, u * 1.4, 1 - yNorm);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a curved traditional Bengali Nagra / Mojari shoe with contoured heel,
 * open vamp collar showing foot arch/instep, and gentle upturned Mojari toe tip.
 */
function createMojariFootGeo({ isBride = false, length = 0.148, width = 0.044 } = {}) {
  const geo = new THREE.SphereGeometry(0.05, 28, 20);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const zn = v.z / 0.05; // -1 heel .. +1 toe
    const yn = v.y / 0.05; // -1 sole .. +1 upper
    const xn = v.x / 0.05;

    // Lengthwise Mojari silhouette: slim midfoot arch, slightly fuller ball, pointed tapered toe
    let wScale = width / 0.05;
    if (zn > 0.35) {
      wScale *= Math.max(0.24, 1 - ((zn - 0.35) / 0.65) * 0.74);
    } else if (zn < -0.25) {
      wScale *= 0.82;
    } else if (zn > -0.25 && zn < 0.15) {
      wScale *= 0.88; // Slim waist arch
    }
    if (isBride) wScale *= 0.88;

    v.x = xn * 0.05 * wScale;
    v.z = zn * (length * 0.5) + length * 0.16;

    // Flatten sole cleanly & curve delicate Nagra toe tip upward
    if (yn < -0.2) {
      v.y = THREE.MathUtils.lerp(-0.022, -0.028, Math.max(0, -zn));
    } else {
      v.y *= 0.56;
      // Carve low instep opening so human ankle/top-of-foot sits naturally inside shoe
      if (zn > -0.5 && zn < 0.25 && yn > 0.15) {
        v.y -= 0.008 * Math.cos(((zn + 0.12) / 0.38) * (Math.PI * 0.5));
      }
    }

    // Signature gentle upturned Mojari toe curl
    if (zn > 0.52) {
      const curlT = (zn - 0.52) / 0.48;
      v.y += Math.pow(curlT, 1.7) * (isBride ? 0.015 : 0.024);
    }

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
 * Sculpts an anatomical neck geometry with a flared trapezius-clavicle base, gentle concave
 * waist, and natural forward posture rather than a rigid uniform cylinder.
 */
function createAnatomicalNeckGeo({
  topR = 0.058,
  midR = 0.054,
  baseR = 0.082,
  height = 0.135,
  scaleX = 1.06,
  scaleZ = 0.92,
  forwardTilt = 0.01
} = {}) {
  const pts = [
    new THREE.Vector2(baseR * 1.12, -0.025),
    new THREE.Vector2(baseR, 0.0),
    new THREE.Vector2(midR * 1.1, height * 0.28),
    new THREE.Vector2(midR, height * 0.56),
    new THREE.Vector2(topR * 0.98, height * 0.82),
    new THREE.Vector2(topR, height)
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, y / height));
    x *= scaleX + (1 - t) * 0.08;
    z *= scaleZ;
    z += forwardTilt * t;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Transforms a circular LatheGeometry torso profile into a natural elliptical human figure
 * with realistic ribcage/chest or bust contour, waist pinch, and lumbar spine curve.
 */
function createAnatomicalBodyGeo(
  points,
  radialSegments = 56,
  {
    scaleX = 1.05,
    scaleZ = 0.83,
    rotateY = 0,
    chestY = 0.25,
    chestSpan = 0.14,
    chestFront = 0.018,
    bustSide = 0,
    waistY = 0.1,
    waistPinch = 0.0,
    backHollow = 0.012,
    hipY = -0.08,
    hipSpan = 0.15,
    hipBack = 0.0,
    clavicleY = 0.365,
    clavicleStrength = 0.0
  } = {}
) {
  const geo = new THREE.LatheGeometry(points, radialSegments);
  if (rotateY) geo.rotateY(rotateY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.015) {
      const poleFade = Math.min(1, (r - 0.015) / 0.035);
      const nx = x / r;
      const nz = z / r;
      const wWaist = Math.exp(-Math.pow((y - waistY) / 0.12, 2));
      const wChest = Math.exp(-Math.pow((y - chestY) / chestSpan, 2));
      const wHip = Math.exp(-Math.pow((y - hipY) / hipSpan, 2));

      x *= scaleX * (1 - waistPinch * wWaist * poleFade);
      z *= scaleZ;

      if (nz > 0) {
        const frontMask = Math.pow(nz, 1.28) * wChest * poleFade;
        const lobe = bustSide > 0 ? 0.55 + 0.45 * Math.sin(Math.min(1, Math.abs(nx) * 2.15) * Math.PI) : 1.0;
        z += (chestFront + bustSide * lobe) * frontMask;

        // Subtle anatomical clavicle collarbone ridges & suprasternal notch
        if (clavicleStrength > 0) {
          const wClav = Math.exp(-Math.pow((y - clavicleY) / 0.025, 2)) * Math.pow(nz, 1.4) * poleFade;
          const notchDip = Math.exp(-Math.pow(Math.abs(nx) / 0.18, 2));
          const boneRidge = Math.sin(Math.min(1, Math.abs(nx) * 1.45) * Math.PI);
          z += clavicleStrength * wClav * (boneRidge - notchDip * 0.75);
        }
      } else {
        const backMask = Math.pow(-nz, 1.35) * poleFade;
        z += backHollow * wWaist * backMask;
        z -= hipBack * wHip * backMask;
      }
      pos.setXYZ(i, x, y, z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reshapes skirt/dhoti cloth vertices from a circular waist into a realistic elliptical
 * human pelvis cross-section that flares smoothly round toward the walking hemline.
 */
function deformClothElliptical(
  geo,
  { topY = 0.1, botY = -0.58, topScaleX = 1.04, topScaleZ = 0.84, botScaleX = 1.02, botScaleZ = 0.94 } = {}
) {
  const pos = geo.attributes.position;
  const span = Math.max(0.05, topY - botY);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (topY - y) / span));
    const sx = topScaleX + (botScaleX - topScaleX) * t;
    const sz = topScaleZ + (botScaleZ - topScaleZ) * t;
    pos.setXYZ(i, x * sx, y, z * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Wraps each arm inside a shoulder THREE.Group pivot and offsets all child meshes downward
 * with tapered human deltoid-bicep-forearm-wrist anatomy and oval cross-section.
 */
function createShoulderPivotedArm(
  skinMat,
  sleeveMat,
  { isBride = false, fullSleeve = false, side = 1, upperLen = 0.2, foreLen = 0.195, radius = 0.05 } = {}
) {
  const shoulderPivot = new THREE.Group();

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.94, 18, 14), sleeveMat);
  shoulderCap.scale.set(0.88, 1.04, 0.88);
  shoulderPivot.add(shoulderCap);

  // Sculpted upper arm: rounded deltoid -> gentle bicep swell -> tapered elbow
  const upperArmPts = [
    new THREE.Vector2(0.008, -upperLen),
    new THREE.Vector2(radius * 0.78, -upperLen * 0.96),
    new THREE.Vector2(radius * 0.84, -upperLen * 0.72),
    new THREE.Vector2(radius * 0.98, -upperLen * 0.42),
    new THREE.Vector2(radius * 1.02, -upperLen * 0.16),
    new THREE.Vector2(radius * 0.96, 0.0)
  ];
  const upperArmGeo = new THREE.LatheGeometry(upperArmPts, 24);
  upperArmGeo.scale(1.04, 1, 0.88);
  upperArmGeo.computeVertexNormals();
  const upperArm = new THREE.Mesh(upperArmGeo, sleeveMat);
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
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.0085, 8, 22), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.scale.set(1.04, 0.88, 1);
    cuff.position.y = -upperLen * 0.85;
    shoulderPivot.add(cuff);
  }

  // Elbow pivot positioned at bottom of upper arm with smooth spherical cap
  const elbowPivot = new THREE.Group();
  elbowPivot.position.y = -upperLen;
  shoulderPivot.add(elbowPivot);

  const elbowMat = fullSleeve ? sleeveMat : skinMat;
  const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.78, 14, 12), elbowMat);
  elbowCap.scale.set(1.02, 0.92, 0.88);
  elbowPivot.add(elbowCap);

  const foreTopR = fullSleeve ? radius * 0.88 : radius * 0.82;
  const foreTipR = fullSleeve ? radius * 0.66 : radius * 0.54;
  // Anatomical forearm tapering naturally from fleshy brachioradialis toward sleek wrist
  const forearmPts = [
    new THREE.Vector2(0.006, -foreLen),
    new THREE.Vector2(foreTipR, -foreLen * 0.94),
    new THREE.Vector2(foreTipR * 1.12, -foreLen * 0.65),
    new THREE.Vector2(foreTopR * 0.96, -foreLen * 0.26),
    new THREE.Vector2(foreTopR * 0.86, 0.0)
  ];
  const forearmGeo = new THREE.LatheGeometry(forearmPts, 24);
  forearmGeo.scale(1.02, 1, 0.86);
  forearmGeo.computeVertexNormals();
  const forearm = new THREE.Mesh(forearmGeo, elbowMat);
  forearm.castShadow = true;
  elbowPivot.add(forearm);

  if (fullSleeve) {
    // Groom's long-sleeve Kurta embroidered maroon & gold wrist cuffs (like groom-3d.png)
    const cuffR = foreTipR * 1.16;
    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(cuffR, cuffR * 1.04, 0.036, 20), cuffMat);
    wristCuff.scale.set(1.02, 1, 0.88);
    wristCuff.position.y = -foreLen + 0.025;
    const goldEdge = new THREE.Mesh(new THREE.TorusGeometry(cuffR * 1.01, 0.005, 8, 22), goldTrimMat);
    goldEdge.rotation.x = Math.PI / 2;
    goldEdge.scale.set(1.02, 0.88, 1);
    goldEdge.position.y = -foreLen + 0.043;
    elbowPivot.add(wristCuff, goldEdge);
  }

  if (isBride) {
    const shankhaMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.28 });
    const polaMat = new THREE.MeshStandardMaterial({ color: 0xd41c2c, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c752, metalness: 0.8, roughness: 0.2 });
    const bangleR = foreTipR * 1.18;

    [
      { y: -foreLen + 0.088, mat: goldMat, s: 1.16 },
      { y: -foreLen + 0.068, mat: shankhaMat, s: 1.1 },
      { y: -foreLen + 0.048, mat: polaMat, s: 1.06 },
      { y: -foreLen + 0.028, mat: shankhaMat, s: 1.02 },
      { y: -foreLen + 0.01, mat: goldMat, s: 1.0 }
    ].forEach(({ y, mat, s }) => {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(bangleR * s, 0.007, 8, 22), mat);
      bangle.rotation.x = Math.PI / 2;
      bangle.scale.set(1.02, 0.88, 1);
      bangle.position.y = y;
      elbowPivot.add(bangle);
    });
  }

  // Hand pivot offset downward at wrist with wrist joint sphere & sculpted human hand/fingers
  const handPivot = new THREE.Group();
  handPivot.position.y = -foreLen;

  const wristCap = new THREE.Mesh(new THREE.SphereGeometry(foreTipR * 0.9, 12, 10), skinMat);
  wristCap.scale.set(1.05, 0.9, 0.78);
  handPivot.add(wristCap);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), skinMat);
  palm.scale.set(0.9, 1.14, 0.56);
  palm.position.y = -0.02;
  handPivot.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.024, 6, 10), skinMat);
  thumb.position.set(-side * 0.028, -0.012, 0.013);
  thumb.rotation.z = side * 0.52;
  handPivot.add(thumb);

  const fingerGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0038, -0.032),
      new THREE.Vector2(0.0062, -0.018),
      new THREE.Vector2(0.0074, 0.0)
    ],
    10
  );
  const fingers = [];
  for (let f = 0; f < 4; f++) {
    const fingerPivot = new THREE.Group();
    fingerPivot.position.set((f - 1.5) * 0.0125, -0.04, 0.004);
    const finger = new THREE.Mesh(fingerGeo, skinMat);
    const lengthScale = f === 0 || f === 3 ? 0.86 : f === 1 ? 1.05 : 0.98;
    finger.scale.set(1, lengthScale, 0.88);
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
  {
    skinMat = null,
    isBride = false,
    thighLen = 0.3,
    shinLen = 0.3,
    thighRadius = 0.072,
    shinRadius = 0.056,
    dhotiDrape = false,
    side = 1
  } = {}
) {
  const hipPivot = new THREE.Group();

  let thigh;
  if (dhotiDrape) {
    thigh = new THREE.Mesh(createDhotiThighGeo(thighLen, side), pantMat);
  } else {
    // Tapered human thigh (hips -> slender knee)
    const legSkinMat = skinMat || pantMat;
    const thighPts = [
      new THREE.Vector2(thighRadius * 0.78, -thighLen),
      new THREE.Vector2(thighRadius * 0.88, -thighLen * 0.65),
      new THREE.Vector2(thighRadius * 1.04, -thighLen * 0.2),
      new THREE.Vector2(thighRadius * 0.96, 0)
    ];
    thigh = new THREE.Mesh(new THREE.LatheGeometry(thighPts, 18), legSkinMat);
  }
  thigh.castShadow = true;
  hipPivot.add(thigh);

  const kneePivot = new THREE.Group();
  kneePivot.position.y = -thighLen;
  hipPivot.add(kneePivot);

  const kneeMat = dhotiDrape ? pantMat : skinMat || pantMat;
  const kneeCap = new THREE.Mesh(
    new THREE.SphereGeometry(dhotiDrape ? 0.068 : thighRadius * 0.78, 14, 12),
    kneeMat
  );
  kneeCap.scale.set(0.98, 0.9, 1.02);
  kneePivot.add(kneeCap);

  let shin;
  const calfSkinMat = skinMat || pantMat;
  if (dhotiDrape) {
    // Genuine draped Bengali Dhoti lower leg with overlapping crease & slanted cloth hem
    shin = new THREE.Mesh(createDhotiShinDrapeGeo(shinLen, side), pantMat);

    // Subtle delicate slanted golden zari cord hugging the draped Dhoti bottom edge (no bulky donut ring)
    const hemBorderCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(side * 0.044, -shinLen + 0.02, 0.0),
        new THREE.Vector3(0.0, -shinLen + 0.029, 0.045),
        new THREE.Vector3(-side * 0.042, -shinLen + 0.027, 0.0),
        new THREE.Vector3(0.0, -shinLen + 0.019, -0.044)
      ],
      true
    );
    const hemBorder = new THREE.Mesh(
      new THREE.TubeGeometry(hemBorderCurve, 26, 0.0036, 8, true),
      new THREE.MeshStandardMaterial({ color: 0xc99c54, metalness: 0.45, roughness: 0.35 })
    );
    kneePivot.add(hemBorder);

    // Visible warm human ankle peeking naturally between Dhoti hem & Mojari collar
    const ankleSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.042, 16), calfSkinMat);
    ankleSkin.position.y = -shinLen + 0.014;
    kneePivot.add(ankleSkin);
  } else {
    // Anatomically sculpted human calf tapering gently toward delicate ankle
    const calfPts = [
      new THREE.Vector2(shinRadius * 0.62, -shinLen + 0.008),
      new THREE.Vector2(shinRadius * 0.72, -shinLen * 0.76),
      new THREE.Vector2(shinRadius * 1.06, -shinLen * 0.36),
      new THREE.Vector2(shinRadius * 0.94, 0)
    ];
    shin = new THREE.Mesh(new THREE.LatheGeometry(calfPts, 18), calfSkinMat);

    if (isBride) {
      // Delicate gold Nupur / Payel anklet around Anamika's ankle
      const payel = new THREE.Mesh(
        new THREE.TorusGeometry(shinRadius * 0.68, 0.0035, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0xf4c752, metalness: 0.85, roughness: 0.2 })
      );
      payel.rotation.x = Math.PI / 2 + 0.12;
      payel.position.y = -shinLen + 0.022;
      kneePivot.add(payel);
    }
  }
  shin.castShadow = true;
  kneePivot.add(shin);

  const anklePivot = new THREE.Group();
  anklePivot.position.y = -shinLen;
  kneePivot.add(anklePivot);

  // Subtle ankle instep skin peeking smoothly above Mojari vamp
  if (skinMat) {
    const instep = new THREE.Mesh(new THREE.SphereGeometry(0.031, 12, 10), skinMat);
    instep.scale.set(0.88, 0.72, 1.25);
    instep.position.set(0, -0.006, 0.014);
    anklePivot.add(instep);
  }

  const mojari = new THREE.Mesh(
    createMojariFootGeo({ isBride, length: isBride ? 0.132 : 0.15, width: isBride ? 0.039 : 0.045 }),
    shoeMat
  );
  mojari.position.set(0, -0.022, 0.018);
  mojari.castShadow = true;
  anklePivot.add(mojari);

  // Delicate golden embroidery trim across Mojari toe vamp
  const zariRim = new THREE.Mesh(
    new THREE.TorusGeometry(isBride ? 0.023 : 0.026, 0.0028, 6, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xd9a84c, metalness: 0.72, roughness: 0.24 })
  );
  zariRim.rotation.set(Math.PI * 0.38, 0, 0);
  zariRim.position.set(0, -0.014, 0.056);
  anklePivot.add(zariRim);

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
  // GROOM (SHUBHAM) — Graceful Disney Prince Human Proportions, Silk Panjabi & Bengali Dhoti
  // =========================================================
  const groom = new THREE.Group();
  groom.position.set(-0.23, 0, 0);
  groom.rotation.y = 0.08;

  const groomPelvis = new THREE.Group();
  groomPelvis.position.y = 0.77;
  groom.add(groomPelvis);

  const groomChest = new THREE.Group();
  groomChest.position.y = 0.08;
  groomPelvis.add(groomChest);

  const groomHead = createPixarHead({ isBride: false });
  const groomNeckGroup = new THREE.Group();
  groomNeckGroup.position.y = 0.455;
  groomChest.add(groomNeckGroup);

  const groomNeck = new THREE.Mesh(
    createAnatomicalNeckGeo({
      topR: 0.062,
      midR: 0.058,
      baseR: 0.088,
      height: 0.1,
      scaleX: 1.05,
      scaleZ: 0.9,
      forwardTilt: 0.006
    }),
    groomHead.baseSkinMat
  );
  groomNeck.position.y = 0.022;
  groomNeckGroup.add(groomNeck);

  groomHead.headGroup.position.y = 0.222;
  groomHead.headGroup.scale.setScalar(0.69);
  const { topor, kodomDrops } = buildBengaliTopor();
  topor.position.set(0, 0.265, -0.02);
  topor.rotation.x = -0.08;
  groomHead.headGroup.add(topor);
  groomNeckGroup.add(groomHead.headGroup);

  // Tailored straight-cut luminous ivory-cream Silk Panjabi (bright across all angles, never dark)
  const panjabiTex = createPanjabiTexture();
  const panjabiMat = applyClothFlutterShader(
    new THREE.MeshPhysicalMaterial({
      map: panjabiTex,
      color: 0xffffff,
      emissive: new THREE.Color(0x22170c),
      emissiveIntensity: 0.1,
      bumpMap: silkBump,
      bumpScale: 0.005,
      roughness: 0.44,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xfff8e6),
      side: THREE.FrontSide
    }),
    clothUniforms,
    { topY: 0.1, bottomY: -0.22, ampZ: 0.009, ampRadial: 0.004, phaseOffset: 0.2, key: 'panjabi' }
  );

  const panjabiPts = [
    new THREE.Vector2(0.202, -0.23),
    new THREE.Vector2(0.188, -0.06),
    new THREE.Vector2(0.174, 0.1),
    new THREE.Vector2(0.202, 0.28),
    new THREE.Vector2(0.208, 0.38),
    new THREE.Vector2(0.15, 0.43),
    new THREE.Vector2(0.088, 0.455)
  ];
  const panjabiGeo = createAnatomicalBodyGeo(panjabiPts, 56, {
    scaleX: 1.06,
    scaleZ: 0.84,
    rotateY: Math.PI,
    chestY: 0.27,
    chestSpan: 0.15,
    chestFront: 0.018,
    waistY: 0.09,
    backHollow: 0.012,
    hipY: -0.1,
    hipSpan: 0.14,
    hipBack: 0.01
  });
  const groomTorso = new THREE.Mesh(panjabiGeo, panjabiMat);
  groomTorso.castShadow = true;
  groomChest.add(groomTorso);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.094, 0.015, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x7d1422, roughness: 0.42 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.06, 0.85, 1);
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
    new THREE.Vector2(0.23, -0.225),
    new THREE.Vector2(0.228, -0.07),
    new THREE.Vector2(0.19, 0.1)
  ];
  const dhutiUpper = new THREE.Mesh(
    deformClothElliptical(createFlutedClothGeo(dhutiPts, 52, 18, 0.01), {
      topY: 0.1,
      botY: -0.225,
      topScaleX: 1.05,
      topScaleZ: 0.85,
      botScaleX: 1.04,
      botScaleZ: 0.89
    }),
    dhutiClothMat
  );
  dhutiUpper.castShadow = true;
  groomPelvis.add(dhutiUpper);

  // Authentic zig-zag fan-pleated Bengali Dhuti Kocha tucked at center front
  const dhutiKochaPivot = new THREE.Group();
  dhutiKochaPivot.position.set(0, -0.01, 0.092);
  const kochaMesh = new THREE.Mesh(createDhutiKochaGeo(0.62), dhutiClothMat);
  kochaMesh.castShadow = true;
  dhutiKochaPivot.add(kochaMesh);
  groomPelvis.add(dhutiKochaPivot);

  // Authentic draped Bengali Dhoti thighs, wrapped calves, ankle cuffs & curved Mojari shoes
  const groomLeftLeg = createHipPivotedLeg(dhutiMat, mojariMat, {
    skinMat: groomHead.baseSkinMat,
    thighLen: 0.355,
    shinLen: 0.345,
    dhotiDrape: true,
    side: -1
  });
  groomLeftLeg.hipPivot.position.set(-0.092, -0.01, 0);
  const groomRightLeg = createHipPivotedLeg(dhutiMat, mojariMat, {
    skinMat: groomHead.baseSkinMat,
    thighLen: 0.355,
    shinLen: 0.345,
    dhotiDrape: true,
    side: 1
  });
  groomRightLeg.hipPivot.position.set(0.092, -0.01, 0);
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
    upperLen: 0.24,
    foreLen: 0.225,
    radius: 0.048
  });
  groomLeftArm.shoulderPivot.position.set(-0.2, 0.368, 0);
  const groomRightArm = createShoulderPivotedArm(groomHead.baseSkinMat, sleeveCreamMat, {
    fullSleeve: true,
    side: 1,
    upperLen: 0.24,
    foreLen: 0.225,
    radius: 0.048
  });
  groomRightArm.shoulderPivot.position.set(0.186, 0.368, 0);
  groomRightArm.shoulderPivot.rotation.set(-0.15, 0.08, 0.15);
  groomRightArm.elbowPivot.rotation.set(-0.42, 0, 0.04);
  groomChest.add(groomLeftArm.shoulderPivot, groomRightArm.shoulderPivot);

  // =========================================================
  // BRIDE (ANAMIKA) — Graceful Disney Princess Proportions, Benarasi Saree & Fairytale Veil
  // =========================================================
  const bride = new THREE.Group();
  bride.position.set(0.23, 0, 0);
  bride.rotation.y = -0.11;

  const bridePelvis = new THREE.Group();
  bridePelvis.position.y = 0.73;
  bride.add(bridePelvis);

  const brideChest = new THREE.Group();
  brideChest.position.y = 0.07;
  bridePelvis.add(brideChest);

  const brideHead = createPixarHead({ isBride: true });
  const brideNeckGroup = new THREE.Group();
  brideNeckGroup.position.y = 0.41;
  brideChest.add(brideNeckGroup);

  const brideNeck = new THREE.Mesh(
    createAnatomicalNeckGeo({
      topR: 0.052,
      midR: 0.048,
      baseR: 0.074,
      height: 0.094,
      scaleX: 1.04,
      scaleZ: 0.9,
      forwardTilt: 0.005
    }),
    brideHead.baseSkinMat
  );
  brideNeck.position.y = 0.022;
  brideNeckGroup.add(brideNeck);

  brideHead.headGroup.position.y = 0.212;
  brideHead.headGroup.scale.setScalar(0.65);
  const mukut = buildBengaliMukut();
  mukut.position.set(0, 0.18, 0.01);
  brideHead.headGroup.add(mukut);

  const ornaTex = createOrnaVeilTexture();
  const ornaMat = applyClothFlutterShader(
    new THREE.MeshPhysicalMaterial({
      map: ornaTex,
      emissive: new THREE.Color(0x3b0816),
      emissiveIntensity: 0.2,
      bumpMap: silkBump,
      bumpScale: 0.005,
      roughness: 0.36,
      transparent: true,
      alphaTest: 0.05,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xffd98a),
      side: THREE.DoubleSide
    }),
    clothUniforms,
    { topY: 0.45, bottomY: -0.75, ampZ: 0.024, ampRadial: 0.015, phaseOffset: 1.4, key: 'orna' }
  );
  const ornaVeil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.45, 1.38, 32, 16, true, Math.PI * 0.44, Math.PI * 1.12),
    ornaMat
  );
  ornaVeil.position.set(0, -0.44, -0.055);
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
    new THREE.Vector2(0.13, 0.02),
    new THREE.Vector2(0.118, 0.125),
    new THREE.Vector2(0.154, 0.245),
    new THREE.Vector2(0.152, 0.31),
    new THREE.Vector2(0.01, 0.31)
  ];
  const brideTorso = new THREE.Mesh(
    createAnatomicalBodyGeo(brideTorsoPts, 56, {
      scaleX: 1.04,
      scaleZ: 0.82,
      chestY: 0.24,
      chestSpan: 0.1,
      chestFront: 0.02,
      bustSide: 0.014,
      waistY: 0.115,
      waistPinch: 0.03,
      backHollow: 0.014
    }),
    blouseMat
  );
  brideTorso.castShadow = true;
  brideChest.add(brideTorso);

  // Warm sculpted upper chest / clavicle skin blending smoothly into neck under her Chik & Rani Haar
  const brideSkinChestPts = [
    new THREE.Vector2(0.01, 0.26),
    new THREE.Vector2(0.146, 0.28),
    new THREE.Vector2(0.144, 0.365),
    new THREE.Vector2(0.098, 0.405),
    new THREE.Vector2(0.056, 0.425)
  ];
  const brideSkinChest = new THREE.Mesh(
    createAnatomicalBodyGeo(brideSkinChestPts, 48, {
      scaleX: 1.04,
      scaleZ: 0.82,
      chestY: 0.26,
      chestSpan: 0.09,
      chestFront: 0.016,
      bustSide: 0.008,
      waistY: 0.28,
      backHollow: 0.01,
      clavicleY: 0.365,
      clavicleStrength: 0.0085
    }),
    brideHead.baseSkinMat
  );
  brideSkinChest.castShadow = true;
  brideChest.add(brideSkinChest);

  // Crimson blouse shoulder panels framing her scoop neckline like bride-3d.png
  [-1, 1].forEach((side) => {
    const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 8, 12), blouseMat);
    strap.position.set(side * 0.128, 0.34, 0.015);
    strap.rotation.set(0.32, 0, -side * 0.35);
    brideChest.add(strap);
  });

  // Wide flat gold-bordered Benarasi Saree Pallu sweeping diagonally across chest over left shoulder
  const palluFrontCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.124, 0.035, 0.058),
    new THREE.Vector3(-0.022, 0.15, 0.136),
    new THREE.Vector3(0.066, 0.275, 0.138),
    new THREE.Vector3(0.118, 0.4, 0.015),
    new THREE.Vector3(0.11, 0.388, -0.095)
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
  palluBack.position.set(0.102, 0.386, -0.102);
  palluBack.rotation.set(0.1, 0.18, 0.04);
  palluBack.castShadow = true;
  brideChest.add(palluBack);

  const kamarbandh = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.017, 10, 28), goldMat);
  kamarbandh.rotation.x = Math.PI / 2;
  kamarbandh.scale.set(1.04, 0.83, 1);
  kamarbandh.position.y = 0.035;
  const beltBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 16), goldMat);
  beltBuckle.rotation.x = Math.PI / 2;
  beltBuckle.position.set(0, 0.035, 0.116);
  brideChest.add(kamarbandh, beltBuckle);

  // Crisp gold Chik & 2-strand Rani Haar clearly visible like bride-3d.png
  const chik = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.013, 8, 22), goldMat);
  chik.rotation.x = Math.PI / 2 + 0.2;
  chik.scale.set(1.04, 0.86, 1);
  chik.position.set(0, 0.37, 0.032);
  const raniHaar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 8, 24), goldMat);
  raniHaar.rotation.x = Math.PI / 2 + 0.55;
  raniHaar.scale.set(1.02, 0.84, 1);
  raniHaar.position.set(0, 0.288, 0.068);
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), goldMat);
  pendant.scale.set(1, 1.2, 0.45);
  pendant.position.set(0, 0.19, 0.142);
  brideChest.add(chik, raniHaar, pendant);

  const blouseSleeveMat = blouseMat;

  // Full floor-grazing Benarasi Saree skirt with continuous sculpted front Kuchi pleats
  const skirtPts = [
    new THREE.Vector2(0.305, -0.645),
    new THREE.Vector2(0.272, -0.39),
    new THREE.Vector2(0.236, -0.16),
    new THREE.Vector2(0.184, 0.01),
    new THREE.Vector2(0.136, 0.12)
  ];
  const sareeSkirt = new THREE.Mesh(
    deformClothElliptical(createBenarasiSkirtWithKuchiGeo(skirtPts, 72), {
      topY: 0.12,
      botY: -0.645,
      topScaleX: 1.03,
      topScaleZ: 0.84,
      botScaleX: 1.02,
      botScaleZ: 0.94
    }),
    sareeSkirtMat
  );
  sareeSkirt.castShadow = true;

  // Signature diagonal gold-bordered hip sari wrap hovering cleanly +0.016m outside the skirt
  const hipWrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.17, 0.075, 0.035),
    new THREE.Vector3(-0.146, -0.03, 0.15),
    new THREE.Vector3(-0.055, -0.15, 0.222),
    new THREE.Vector3(0.012, -0.25, 0.246)
  ]);
  const hipWrap = new THREE.Mesh(
    createDrapedSareeRibbon(hipWrapCurve, { width: 0.092, segments: 24, yPivot: 0.2, repeatV: 1.4 }),
    sareeHipWrapMat
  );
  sareeSkirt.add(hipWrap);
  bridePelvis.add(sareeSkirt);

  const brideLeftLeg = createHipPivotedLeg(sareeMat, goldMat, {
    skinMat: brideHead.baseSkinMat,
    isBride: true,
    thighLen: 0.335,
    shinLen: 0.325,
    thighRadius: 0.05,
    shinRadius: 0.039
  });
  brideLeftLeg.hipPivot.position.set(-0.068, -0.01, 0);
  const brideRightLeg = createHipPivotedLeg(sareeMat, goldMat, {
    skinMat: brideHead.baseSkinMat,
    isBride: true,
    thighLen: 0.335,
    shinLen: 0.325,
    thighRadius: 0.05,
    shinRadius: 0.039
  });
  brideRightLeg.hipPivot.position.set(0.068, -0.01, 0);
  bridePelvis.add(brideLeftLeg.hipPivot, brideRightLeg.hipPivot);

  const brideLeftArm = createShoulderPivotedArm(brideHead.baseSkinMat, blouseSleeveMat, {
    isBride: true,
    side: -1,
    upperLen: 0.225,
    foreLen: 0.21,
    radius: 0.04
  });
  brideLeftArm.shoulderPivot.position.set(-0.154, 0.354, 0);
  brideLeftArm.shoulderPivot.rotation.set(-0.17, -0.08, -0.18);
  brideLeftArm.elbowPivot.rotation.set(-0.48, 0, -0.04);
  const brideRightArm = createShoulderPivotedArm(brideHead.baseSkinMat, blouseSleeveMat, {
    isBride: true,
    side: 1,
    upperLen: 0.225,
    foreLen: 0.21,
    radius: 0.04
  });
  brideRightArm.shoulderPivot.position.set(0.156, 0.354, 0);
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

    groomPelvis.position.set(latSway, 0.77 + bounce + breath, 0);
    groomPelvis.rotation.set(0.032 * strideWeight, hipYaw, hipRoll);
    groomChest.rotation.x = 0.02 * strideWeight + Math.sin(elapsed * 2.05) * 0.015;
    groomChest.rotation.y = -hipYaw * 1.15;
    groomChest.rotation.z = -hipRoll * 0.7;
    groomChest.scale.set(1 + breath * 0.55, 1, 1 + breath * 1.15);

    bridePelvis.position.set(-latSway * 0.85, 0.73 + bounce * 0.9 + breath, 0);
    bridePelvis.rotation.set(0.025 * strideWeight, -hipYaw * 0.85, -hipRoll * 0.85);
    brideChest.rotation.x = 0.016 * strideWeight + Math.sin(elapsed * 2.05 + 0.4) * 0.015;
    brideChest.rotation.y = hipYaw * 1.05;
    brideChest.rotation.z = hipRoll * 0.65;
    brideChest.scale.set(1 + breath * 0.5, 1, 1 + breath * 1.25);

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

    let groomHeadYaw = 0.17 + Math.sin(elapsed * 0.85) * 0.04;
    let brideHeadYaw = -0.19 - Math.sin(elapsed * 0.85) * 0.04;
    let groomHeadRoll = 0.03 - hipRoll * 0.28;
    let brideHeadRoll = -0.055 + hipRoll * 0.28;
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
    const lidAngle = THREE.MathUtils.lerp(-1.04, 0.28, blinkShape);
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
      const wave = Math.sin(elapsed * 11) * 0.2;
      groomLeftArm.shoulderPivot.rotation.set(-0.65, 0, -0.58 + wave);
      groomLeftArm.elbowPivot.rotation.set(-1.35, 0, -0.35);
      brideRightArm.shoulderPivot.rotation.set(-0.65, 0, 0.58 - wave);
      brideRightArm.elbowPivot.rotation.set(-1.35, 0, 0.35);
    } else {
      groomLeftArm.shoulderPivot.rotation.z = THREE.MathUtils.lerp(groomLeftArm.shoulderPivot.rotation.z, -0.08, 0.12);
      if (animState.subhoDrishtiTimer <= 0) {
        brideRightArm.shoulderPivot.rotation.z = THREE.MathUtils.lerp(brideRightArm.shoulderPivot.rotation.z, 0.08, 0.12);
        brideRightArm.elbowPivot.rotation.z = THREE.MathUtils.lerp(brideRightArm.elbowPivot.rotation.z, 0, 0.12);
      }
      groomLeftArm.elbowPivot.rotation.z = THREE.MathUtils.lerp(groomLeftArm.elbowPivot.rotation.z, 0, 0.12);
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
