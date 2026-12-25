import * as THREE from 'three';

/**
 * Creates a circular Bengali Alpona (rice-paste folk art) texture for mandap floors.
 */
export function createAlponaMandalaTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle crimson ceremonial base disc
  const grad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(130, 18, 36, 0.92)');
  grad.addColorStop(0.7, 'rgba(92, 11, 24, 0.88)');
  grad.addColorStop(1, 'rgba(65, 6, 16, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  const drawRingDots = (radius, count, dotRadius, color) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawLotusRing = (innerR, outerR, petals, fill, stroke) => {
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -innerR);
      ctx.quadraticCurveTo(outerR * 0.22, -(innerR + outerR) * 0.55, 0, -outerR);
      ctx.quadraticCurveTo(-outerR * 0.22, -(innerR + outerR) * 0.55, 0, -innerR);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  };

  // Concentric Alpona rings
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.92)';
  ctx.lineWidth = 5;
  [0.44, 0.41, 0.29, 0.16].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Gold accent ring
  ctx.strokeStyle = 'rgba(244, 207, 122, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.31, 0, Math.PI * 2);
  ctx.stroke();

  // Outer scalloped petals
  drawLotusRing(size * 0.31, size * 0.41, 24, 'rgba(255, 248, 235, 0.18)', 'rgba(255, 248, 235, 0.92)');
  // Middle lotus
  drawLotusRing(size * 0.16, size * 0.29, 16, 'rgba(244, 207, 122, 0.26)', 'rgba(255, 248, 235, 0.95)');
  // Inner core lotus
  drawLotusRing(size * 0.04, size * 0.15, 10, 'rgba(255, 245, 224, 0.85)', 'rgba(212, 166, 86, 0.95)');

  drawRingDots(size * 0.455, 48, 4.5, '#fff7e6');
  drawRingDots(size * 0.30, 32, 4, '#f4cf7a');
  drawRingDots(size * 0.175, 20, 3.5, '#fff7e6');

  // Center bindu
  ctx.fillStyle = '#f4cf7a';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.04, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates a long crimson & gold Benarasi walkway runner with Alpona side motifs.
 */
export function createWalkwayRunnerTexture(width = 512, height = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Rich crimson velvet base
  const bg = ctx.createLinearGradient(0, 0, width, 0);
  bg.addColorStop(0, '#5a0815');
  bg.addColorStop(0.5, '#861024');
  bg.addColorStop(1, '#5a0815');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Gold zari borders along left & right edges
  ctx.fillStyle = '#d9a74e';
  ctx.fillRect(16, 0, 14, height);
  ctx.fillRect(width - 30, 0, 14, height);

  ctx.strokeStyle = '#fff5dc';
  ctx.lineWidth = 3;
  ctx.strokeRect(40, -4, width - 80, height + 8);

  // Repeating Alpona lotus diamonds down the center
  const step = 128;
  for (let y = step / 2; y < height; y += step) {
    ctx.save();
    ctx.translate(width / 2, y);

    ctx.strokeStyle = 'rgba(255, 245, 224, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(34, 0);
    ctx.lineTo(0, 34);
    ctx.lineTo(-34, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 207, 122, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // Side border scallops
    [-1, 1].forEach((side) => {
      ctx.fillStyle = 'rgba(255, 246, 228, 0.65)';
      ctx.beginPath();
      ctx.arc(side * (width / 2 - 58), 0, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates a shimmering crimson Benarasi silk texture with golden zari kalka motifs and border.
 */
export function createBenarasiSareeTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich Benarasi crimson gradient
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#960c20');
  bg.addColorStop(0.6, '#b51229');
  bg.addColorStop(1, '#8c0a1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven silk sheen lines
  ctx.strokeStyle = 'rgba(255, 195, 130, 0.08)';
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // Golden zari kalka / teardrop motifs (like couple-mandap.jpg)
  for (let y = 28; y < size - 90; y += 54) {
    for (let x = 28; x < size; x += 54) {
      const ox = (y / 54) % 2 === 0 ? 0 : 27;
      const px = (x + ox) % size;
      ctx.save();
      ctx.translate(px, y);
      ctx.fillStyle = 'rgba(244, 204, 114, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.bezierCurveTo(8, -2, 7, 9, 0, 11);
      ctx.bezierCurveTo(-7, 9, -8, -2, 0, -10);
      ctx.fill();
      ctx.restore();
    }
  }

  // Wide ornate golden zari hem border at bottom (v=0)
  const borderTop = size - 82;
  const borderGrad = ctx.createLinearGradient(0, borderTop, 0, size);
  borderGrad.addColorStop(0, '#c98e2f');
  borderGrad.addColorStop(0.25, '#fae098');
  borderGrad.addColorStop(0.5, '#e3aa42');
  borderGrad.addColorStop(0.75, '#fae098');
  borderGrad.addColorStop(1, '#c48324');
  ctx.fillStyle = borderGrad;
  ctx.fillRect(0, borderTop, size, 82);

  // Crimson inner temple band on zari border
  ctx.fillStyle = '#9c1125';
  ctx.fillRect(0, borderTop + 14, size, 12);
  ctx.fillRect(0, size - 14, size, 14);

  ctx.strokeStyle = '#9c1125';
  ctx.lineWidth = 2.5;
  for (let x = 16; x < size; x += 32) {
    ctx.beginPath();
    ctx.arc(x, borderTop + 46, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates a natural heart-rimmed velvet flower petal texture with delicate botanical
 * venation and pale claw shading so Pushpa Brishti petals look original and organic.
 */
export function createPetalTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);

  // Broad natural rose-petal contour (tapered claw bottom, gently notched rounded rim at top)
  const definePetal = () => {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.42);
    ctx.bezierCurveTo(-size * 0.24, size * 0.34, -size * 0.44, -size * 0.04, -size * 0.34, -size * 0.32);
    ctx.bezierCurveTo(-size * 0.22, -size * 0.45, -size * 0.05, -size * 0.41, 0, -size * 0.36);
    ctx.bezierCurveTo(size * 0.05, -size * 0.41, size * 0.22, -size * 0.45, size * 0.34, -size * 0.32);
    ctx.bezierCurveTo(size * 0.44, -size * 0.04, size * 0.24, size * 0.34, 0, size * 0.42);
    ctx.closePath();
  };

  ctx.save();
  definePetal();
  ctx.clip();

  // Natural cream-yellowish petal claw blending into rich velvet outer petal body
  const grad = ctx.createRadialGradient(0, size * 0.35, 4, 0, 0, size * 0.56);
  grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
  grad.addColorStop(0.28, 'rgba(255, 245, 245, 0.98)');
  grad.addColorStop(0.85, 'rgba(235, 225, 228, 0.96)');
  grad.addColorStop(1, 'rgba(205, 190, 195, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(-size / 2, -size / 2, size, size);

  // Subtle radiating botanical petal veins
  ctx.strokeStyle = 'rgba(175, 145, 150, 0.28)';
  ctx.lineWidth = 1.6;
  for (let v = -5; v <= 5; v++) {
    ctx.beginPath();
    ctx.moveTo(v * 3, size * 0.38);
    ctx.quadraticCurveTo(v * 14, 0, v * 19, -size * 0.36);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a detailed multi-layered blooming Marigold / Jasmine flower blossom texture
 * with ruffled concentric petal crowns and a natural golden pollen center.
 */
export function createBlossomTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.clearRect(0, 0, size, size);

  const drawPetalRing = (count, outerR, innerR, widthAng, colorOuter, colorInner, phase = 0) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + phase;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const grad = ctx.createLinearGradient(0, -innerR, 0, -outerR);
      grad.addColorStop(0, colorInner);
      grad.addColorStop(0.75, colorOuter);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.98)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -innerR);
      const hw = outerR * widthAng;
      ctx.bezierCurveTo(-hw, -outerR * 0.55, -hw * 0.9, -outerR * 0.96, 0, -outerR);
      ctx.bezierCurveTo(hw * 0.9, -outerR * 0.96, hw, -outerR * 0.55, 0, -innerR);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 95, 65, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  };

  drawPetalRing(14, size * 0.45, size * 0.1, 0.28, 'rgba(244, 240, 236, 0.98)', 'rgba(218, 205, 190, 0.95)', 0);
  drawPetalRing(10, size * 0.31, size * 0.06, 0.34, 'rgba(255, 252, 246, 0.99)', 'rgba(232, 218, 198, 0.96)', 0.25);

  // Textured warm saffron-gold center stamens
  const centerGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, size * 0.12);
  centerGrad.addColorStop(0, '#ffd452');
  centerGrad.addColorStop(0.65, '#e89c24');
  centerGrad.addColorStop(1, 'rgba(205, 120, 20, 0)');
  ctx.fillStyle = centerGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a full-bleed 100% opaque ruffled floral petal texture for 3D spherical
 * gate blossoms so the sides & backs of flowers never show transparent-black corners.
 */
export function createSolidMarigoldTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm bright petal base covering 100% of canvas (no black/transparent pixels anywhere)
  ctx.fillStyle = '#fff5e2';
  ctx.fillRect(0, 0, size, size);

  // Overlapping ruffled petal bands across equirectangular UVs
  for (let row = 0; row < 10; row++) {
    const y = (row / 10) * size + 12;
    const cols = 12;
    for (let col = 0; col < cols; col++) {
      const x = ((col + (row % 2) * 0.5) / cols) * size;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 26);
      g.addColorStop(0, 'rgba(255, 252, 240, 0.96)');
      g.addColorStop(0.62, 'rgba(246, 224, 184, 0.72)');
      g.addColorStop(1, 'rgba(222, 182, 128, 0.35)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a Pixar-style glossy iris & pupil eye texture.
 * With phiStart = -Math.PI/2 on the eyeball sphere, center front (+Z) is at (0.5, 0.5).
 */
export function createPixarEyeTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  // Natural warm sclera with soft orbital ambient vignette
  ctx.fillStyle = '#fbf7f2';
  ctx.fillRect(0, 0, size, size);

  const scleraShadow = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.44);
  scleraShadow.addColorStop(0, 'rgba(255,255,255,0)');
  scleraShadow.addColorStop(0.7, 'rgba(218, 196, 188, 0.18)');
  scleraShadow.addColorStop(1, 'rgba(182, 148, 138, 0.46)');
  ctx.fillStyle = scleraShadow;
  ctx.fillRect(0, 0, size, size);

  // Subtle upper eyelid cast shadow across top of eye globe
  const upperShade = ctx.createLinearGradient(0, cy - size * 0.24, 0, cy);
  upperShade.addColorStop(0, 'rgba(115, 78, 70, 0.34)');
  upperShade.addColorStop(1, 'rgba(115, 78, 70, 0)');
  ctx.fillStyle = upperShade;
  ctx.fillRect(0, 0, size, size * 0.55);

  // Disney-inspired soulful almond eye iris proportion showing crisp bright sclera corners
  const irisR = size * 0.196;
  const irisGrad = ctx.createRadialGradient(cx, cy, irisR * 0.16, cx, cy, irisR);
  irisGrad.addColorStop(0, '#160a05');
  irisGrad.addColorStop(0.48, '#663419');
  irisGrad.addColorStop(0.76, '#3e1c0c');
  irisGrad.addColorStop(0.92, '#1f0d06');
  irisGrad.addColorStop(1, '#0c0503');

  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  const amberBounce = ctx.createRadialGradient(cx - irisR * 0.12, cy + irisR * 0.35, 2, cx, cy + irisR * 0.32, irisR * 0.72);
  amberBounce.addColorStop(0, 'rgba(222, 146, 68, 0.72)');
  amberBounce.addColorStop(1, 'rgba(222, 146, 68, 0)');
  ctx.fillStyle = amberBounce;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.88, 0, Math.PI * 2);
  ctx.fill();

  // Fine multi-layered iris radial fibers
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(182, 114, 62, 0.38)' : 'rgba(65, 32, 16, 0.36)';
    ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * irisR * 0.44, cy + Math.sin(a) * irisR * 0.44);
    ctx.lineTo(cx + Math.cos(a) * irisR * 0.88, cy + Math.sin(a) * irisR * 0.88);
    ctx.stroke();
  }

  // Deep glossy pupil
  ctx.fillStyle = '#070404';
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // Crisp romantic dual catchlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.beginPath();
  ctx.ellipse(cx + irisR * 0.32, cy - irisR * 0.32, irisR * 0.2, irisR * 0.15, -0.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.arc(cx - irisR * 0.26, cy + irisR * 0.27, irisR * 0.08, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a natural sculpted UV face skin texture tailored to Shubham's clean-shaven likeness
 * with cheekbone/jaw tonal contouring, philtrum subtle depth, and warm Chandan tilak.
 */
export function createGroomFaceTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Warm caramel-wheatish Pixar skin base (rich healthy tone without chalky wash)
  ctx.fillStyle = '#d89062';
  ctx.fillRect(0, 0, size, size);

  // Forehead, nose-bridge & mid-face warm key highlight
  const faceGlow = ctx.createRadialGradient(cx, cy * 0.92, size * 0.02, cx, cy, size * 0.23);
  faceGlow.addColorStop(0, 'rgba(242, 186, 148, 0.56)');
  faceGlow.addColorStop(1, 'rgba(216, 144, 98, 0)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, size, size);

  // Subtle nasal bridge & tip light highlight
  const noseGlow = ctx.createLinearGradient(cx, cy - size * 0.03, cx, cy + size * 0.05);
  noseGlow.addColorStop(0, 'rgba(244, 198, 162, 0.45)');
  noseGlow.addColorStop(1, 'rgba(232, 174, 134, 0.3)');
  ctx.fillStyle = noseGlow;
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.012, size * 0.012, size * 0.036, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm cheekbone blush + subtle hollow below cheekbones for realistic bone structure
  [-1, 1].forEach((side) => {
    const cheek = ctx.createRadialGradient(
      cx + side * size * 0.068,
      cy + size * 0.038,
      2,
      cx + side * size * 0.068,
      cy + size * 0.038,
      size * 0.042
    );
    cheek.addColorStop(0, 'rgba(214, 108, 86, 0.3)');
    cheek.addColorStop(1, 'rgba(214, 108, 86, 0)');
    ctx.fillStyle = cheek;
    ctx.fillRect(0, 0, size, size);

    const hollow = ctx.createRadialGradient(
      cx + side * size * 0.088,
      cy + size * 0.088,
      2,
      cx + side * size * 0.088,
      cy + size * 0.088,
      size * 0.048
    );
    hollow.addColorStop(0, 'rgba(154, 92, 62, 0.22)');
    hollow.addColorStop(1, 'rgba(154, 92, 62, 0)');
    ctx.fillStyle = hollow;
    ctx.fillRect(0, 0, size, size);
  });

  // Under-eye / orbital crease & brow contour
  [-1, 1].forEach((side) => {
    const socket = ctx.createRadialGradient(
      cx + side * size * 0.045,
      cy - size * 0.008,
      4,
      cx + side * size * 0.045,
      cy - size * 0.008,
      size * 0.038
    );
    socket.addColorStop(0, 'rgba(122, 68, 44, 0.34)');
    socket.addColorStop(1, 'rgba(122, 68, 44, 0)');
    ctx.fillStyle = socket;
    ctx.fillRect(0, 0, size, size);
  });

  // Philtrum dip & clean-shaven warm jawline shadow
  const philtrum = ctx.createLinearGradient(cx, cy + size * 0.048, cx, cy + size * 0.072);
  philtrum.addColorStop(0, 'rgba(165, 102, 70, 0.28)');
  philtrum.addColorStop(1, 'rgba(165, 102, 70, 0)');
  ctx.fillStyle = philtrum;
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.06, size * 0.008, size * 0.015, 0, 0, Math.PI * 2);
  ctx.fill();

  const chinShade = ctx.createRadialGradient(cx, cy + size * 0.145, 4, cx, cy + size * 0.165, size * 0.115);
  chinShade.addColorStop(0, 'rgba(164, 98, 66, 0.24)');
  chinShade.addColorStop(1, 'rgba(164, 98, 66, 0)');
  ctx.fillStyle = chinShade;
  ctx.fillRect(0, 0, size, size);

  // Subtle Chandan tilak dot on forehead
  ctx.fillStyle = '#f8ebd1';
  ctx.beginPath();
  ctx.ellipse(cx, cy - size * 0.076, size * 0.005, size * 0.011, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates a natural sculpted UV face skin texture tailored to Anamika's likeness
 * with luminous skin warmth, sculpted cheekbone glow, orbital depth, bindi & Chandan kalka.
 */
export function createBrideFaceTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Rich luminous warm peach-wheatish skin
  ctx.fillStyle = '#e5a67c';
  ctx.fillRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(cx, cy * 0.92, size * 0.02, cx, cy, size * 0.24);
  glow.addColorStop(0, 'rgba(247, 200, 168, 0.58)');
  glow.addColorStop(1, 'rgba(229, 166, 124, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Delicate nasal bridge sheen
  ctx.fillStyle = 'rgba(255, 224, 198, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.012, size * 0.01, size * 0.032, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy peach-pink cheeks & soft jawline sculpt
  [-1, 1].forEach((side) => {
    const cheek = ctx.createRadialGradient(
      cx + side * size * 0.064,
      cy + size * 0.038,
      2,
      cx + side * size * 0.064,
      cy + size * 0.038,
      size * 0.04
    );
    cheek.addColorStop(0, 'rgba(236, 108, 118, 0.36)');
    cheek.addColorStop(1, 'rgba(236, 108, 118, 0)');
    ctx.fillStyle = cheek;
    ctx.fillRect(0, 0, size, size);

    const jaw = ctx.createRadialGradient(
      cx + side * size * 0.086,
      cy + size * 0.095,
      2,
      cx + side * size * 0.086,
      cy + size * 0.095,
      size * 0.045
    );
    jaw.addColorStop(0, 'rgba(186, 114, 88, 0.16)');
    jaw.addColorStop(1, 'rgba(186, 114, 88, 0)');
    ctx.fillStyle = jaw;
    ctx.fillRect(0, 0, size, size);
  });

  // Soft winged kohl/liner shadow & romantic rose-gold eyelid shimmer around eye sockets
  [-1, 1].forEach((side) => {
    const lid = ctx.createRadialGradient(
      cx + side * size * 0.043,
      cy - size * 0.008,
      3,
      cx + side * size * 0.043,
      cy - size * 0.008,
      size * 0.036
    );
    lid.addColorStop(0, 'rgba(85, 36, 32, 0.28)');
    lid.addColorStop(1, 'rgba(85, 36, 32, 0)');
    ctx.fillStyle = lid;
    ctx.fillRect(0, 0, size, size);

    const shimmer = ctx.createRadialGradient(
      cx + side * size * 0.043,
      cy - size * 0.022,
      2,
      cx + side * size * 0.043,
      cy - size * 0.022,
      size * 0.024
    );
    shimmer.addColorStop(0, 'rgba(244, 174, 148, 0.38)');
    shimmer.addColorStop(1, 'rgba(244, 174, 148, 0)');
    ctx.fillStyle = shimmer;
    ctx.fillRect(0, 0, size, size);
  });

  // Subtle smile-corner & chin contour warmth
  const mouthSoft = ctx.createRadialGradient(cx, cy + size * 0.078, 3, cx, cy + size * 0.078, size * 0.04);
  mouthSoft.addColorStop(0, 'rgba(195, 108, 88, 0.24)');
  mouthSoft.addColorStop(1, 'rgba(195, 108, 88, 0)');
  ctx.fillStyle = mouthSoft;
  ctx.fillRect(0, 0, size, size);

  // Traditional Bengali Crimson Bindi
  ctx.fillStyle = '#c91426';
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.056, size * 0.011, 0, Math.PI * 2);
  ctx.fill();

  // Delicate Bengali Chandan Kalka curving vines above eyebrows
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.92)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + side * size * 0.018, cy - size * 0.068);
    ctx.quadraticCurveTo(cx + side * size * 0.045, cy - size * 0.076, cx + side * size * 0.074, cy - size * 0.062);
    ctx.stroke();

    for (let d = 1; d <= 5; d++) {
      const t = d / 5;
      const dx = cx + side * size * (0.016 + t * 0.06);
      const dy = cy - size * (0.068 + Math.sin(t * Math.PI) * 0.008 - t * 0.005);
      ctx.fillStyle = d % 2 === 0 ? '#fff9ee' : '#e53844';
      ctx.beginPath();
      ctx.arc(dx, dy, size * (0.0046 - t * 0.0014), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates Shubham's cream silk Bengali Panjabi texture with crimson & gold embroidery
 * (inspired by the screenshot reference).
 */
export function createPanjabiTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Luminous ivory-champagne silk base matching groom-3d.png (bright & crisp)
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#fcf3e0');
  grad.addColorStop(0.6, '#f6e7c8');
  grad.addColorStop(1, '#f0dbb5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle tone-on-tone jacquard silk buti motifs (like groom-3d.png)
  for (let y = 32; y < size - 24; y += 44) {
    for (let x = 24; x < size; x += 44) {
      const ox = (y / 44) % 2 === 0 ? 0 : 22;
      ctx.fillStyle = 'rgba(182, 132, 68, 0.36)';
      ctx.beginPath();
      ctx.ellipse((x + ox) % size, y, 4.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Intricate deep maroon & antique gold embroidered chest placket (like groom-3d.png)
  const cx = size * 0.5;
  ctx.strokeStyle = '#7d1422';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(cx - 20, 4);
  ctx.lineTo(cx - 20, size * 0.34);
  ctx.lineTo(cx, size * 0.4);
  ctx.lineTo(cx + 20, size * 0.34);
  ctx.lineTo(cx + 20, 4);
  ctx.stroke();

  ctx.strokeStyle = '#dca642';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner cream button strip & 4 cream-gold buttons
  ctx.fillStyle = '#fcf3e0';
  ctx.fillRect(cx - 10, 4, 20, size * 0.33);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#c89238';
    ctx.beginPath();
    ctx.arc(cx, 38 + i * 32, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp antique-gold double-stitched silk Kurta hem
  ctx.fillStyle = 'rgba(176, 128, 62, 0.6)';
  ctx.fillRect(0, size - 14, size, 4);
  ctx.fillStyle = 'rgba(125, 20, 34, 0.5)';
  ctx.fillRect(0, size - 8, size, 2.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates Shubham's traditional cream silk Bengali Dhuti texture matching groom-3d.png
 * with soft pleat shading and gold-tan woven border along the ankle/hem edge.
 */
export function createDhutiTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Luminous ivory-cream fine handloom silk base
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#f7ebd1');
  grad.addColorStop(0.6, '#f1dfc0');
  grad.addColorStop(1, '#ebd4ad');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Crisp alternating vertical accordion pleat highlights & shadow crevices
  for (let x = 0; x < size; x += 24) {
    const fold = ctx.createLinearGradient(x, 0, x + 24, 0);
    fold.addColorStop(0, 'rgba(255, 252, 245, 0.34)');
    fold.addColorStop(0.45, 'rgba(182, 146, 98, 0.18)');
    fold.addColorStop(0.55, 'rgba(165, 128, 82, 0.22)');
    fold.addColorStop(1, 'rgba(255, 252, 245, 0.34)');
    ctx.fillStyle = fold;
    ctx.fillRect(x, 0, 24, size);
  }

  // Traditional Bengali Dhuti Maroon & Gold Zari Paar (border along hem / kocha edge)
  ctx.fillStyle = '#8d2026';
  ctx.fillRect(0, size - 36, size, 4);
  ctx.fillStyle = '#c8984a';
  ctx.fillRect(0, size - 32, size, 4);
  ctx.fillStyle = '#e5c686';
  ctx.fillRect(0, size - 28, size, 16);
  ctx.fillStyle = '#8d2026';
  for (let x = 10; x < size; x += 20) {
    ctx.beginPath();
    ctx.arc(x, size - 20, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c8984a';
  ctx.fillRect(0, size - 12, size, 4);
  ctx.fillStyle = '#8d2026';
  ctx.fillRect(0, size - 8, size, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates Anamika's wide Benarasi Pallu & diagonal waist wrap texture (crimson silk
 * framed on both edges with broad golden zari borders like bride-3d.png).
 */
export function createPalluSareeRibbonTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich crimson silk core
  ctx.fillStyle = '#b41229';
  ctx.fillRect(0, 0, size, size);

  // Subtle golden kalka teardrops along center strip
  for (let y = 26; y < size; y += 52) {
    ctx.fillStyle = 'rgba(245, 206, 118, 0.86)';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, y - 9);
    ctx.bezierCurveTo(size * 0.54, y - 2, size * 0.53, y + 8, size * 0.5, y + 10);
    ctx.bezierCurveTo(size * 0.47, y + 8, size * 0.46, y - 2, size * 0.5, y - 9);
    ctx.fill();
  }

  // Broad golden zari borders along BOTH left and right edges (u=0..0.22 and u=0.78..1.0)
  const borderW = size * 0.22;
  [0, size - borderW].forEach((bx) => {
    const g = ctx.createLinearGradient(bx, 0, bx + borderW, 0);
    g.addColorStop(0, '#c28325');
    g.addColorStop(0.28, '#f8dc8c');
    g.addColorStop(0.55, '#dca038');
    g.addColorStop(0.8, '#fae096');
    g.addColorStop(1, '#b8761c');
    ctx.fillStyle = g;
    ctx.fillRect(bx, 0, borderW, size);

    ctx.strokeStyle = '#9c1125';
    ctx.lineWidth = 3;
    for (let y = 16; y < size; y += 32) {
      ctx.beginPath();
      ctx.arc(bx + borderW * 0.5, y, borderW * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates Anamika's sheer crimson Orna veil texture with golden zari edge borders (like bride-3d.png).
 */
export function createOrnaVeilTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(154, 22, 42, 0.72)';
  ctx.fillRect(0, 0, size, size);

  // Delicate scattered gold veil stars
  ctx.fillStyle = 'rgba(248, 212, 126, 0.65)';
  for (let y = 32; y < size - 48; y += 58) {
    for (let x = 52; x < size - 52; x += 64) {
      const ox = (y / 58) % 2 === 0 ? 0 : 32;
      ctx.beginPath();
      ctx.arc(x + ox, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ornate golden zari border on left, right, and bottom edges
  const sideW = 30;
  const botH = 34;
  const drawBorder = (x, y, w, h) => {
    ctx.fillStyle = 'rgba(232, 178, 72, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(140, 16, 32, 0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, y + 4, Math.max(2, w - 8), Math.max(2, h - 8));
  };
  drawBorder(0, 0, sideW, size);
  drawBorder(size - sideW, 0, sideW, size);
  drawBorder(0, size - botH, size, botH);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a fine woven silk micro-bump texture for Panjabi, Dhuti, and Benarasi Saree.
 */
export function createSilkBumpTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, 0, 1, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Generates a soft dark glossy hair strand texture so sculpted hair catches natural anisotropic highlights.
 */
export function createHairStrandTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#17110f';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2) {
    const lum = 18 + Math.floor(Math.random() * 24);
    ctx.strokeStyle = `rgb(${lum + 4}, ${lum}, ${lum - 2})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates realistic heart-shaped Paan Pata (betel leaf) diffuse & bump textures
 * with characteristic arcuate leaf veins and glossy midrib shading.
 */
export function createPaanLeafTextures(size = 1024) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Authentic cordate Indian Paan Pata heart-leaf path (rounded basal lobes + pointed acuminate tip)
  const defineLeafPath = (c) => {
    c.beginPath();
    c.moveTo(size * 0.5, size * 0.8); // Petiole attachment notch
    // Left rounded basal lobe sweeping up to acuminate tip
    c.bezierCurveTo(size * 0.36, size * 0.96, size * 0.08, size * 0.84, size * 0.1, size * 0.56);
    c.bezierCurveTo(size * 0.12, size * 0.32, size * 0.36, size * 0.18, size * 0.5, size * 0.04);
    // Right rounded basal lobe mirror
    c.bezierCurveTo(size * 0.64, size * 0.18, size * 0.88, size * 0.32, size * 0.9, size * 0.56);
    c.bezierCurveTo(size * 0.92, size * 0.84, size * 0.64, size * 0.96, size * 0.5, size * 0.8);
    c.closePath();
  };

  ctx.save();
  defineLeafPath(ctx);
  ctx.clip();

  // Rich botanical betel-leaf green gradient
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.56, size * 0.04, size * 0.5, size * 0.5, size * 0.48);
  grad.addColorStop(0, '#4ba830');
  grad.addColorStop(0.55, '#2f7f1e');
  grad.addColorStop(0.88, '#1e5d13');
  grad.addColorStop(1, '#14410c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle natural leaf mottling
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(118, 200, 74, 0.06)' : 'rgba(14, 48, 8, 0.07)';
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 8 + Math.random() * 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawVein = (c, x1, y1, cx1, cy1, x2, y2, w, color) => {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(cx1, cy1, x2, y2);
    c.stroke();
  };

  // Raised pale-green central midrib
  drawVein(ctx, size * 0.5, size * 0.81, size * 0.5, size * 0.44, size * 0.5, size * 0.06, 9, '#95d966');
  drawVein(bctx, size * 0.5, size * 0.81, size * 0.5, size * 0.44, size * 0.5, size * 0.06, 11, '#efefef');

  // Sweeping arcuate betel-leaf veins originating from petiole base & midrib
  const veinConfigs = [
    { sy: 0.79, cx: 0.24, cy: 0.9, ex: 0.14, ey: 0.56, w: 5.5 },
    { sy: 0.77, cx: 0.22, cy: 0.72, ex: 0.16, ey: 0.4, w: 5.0 },
    { sy: 0.7, cx: 0.28, cy: 0.52, ex: 0.26, ey: 0.26, w: 4.5 },
    { sy: 0.54, cx: 0.36, cy: 0.38, ex: 0.37, ey: 0.17, w: 3.8 },
    { sy: 0.38, cx: 0.42, cy: 0.25, ex: 0.44, ey: 0.11, w: 3.0 }
  ];

  veinConfigs.forEach((vc) => {
    [-1, 1].forEach((side) => {
      const mx = (u) => (side < 0 ? size * u : size * (1 - u));
      drawVein(ctx, size * 0.5, size * vc.sy, mx(vc.cx), size * vc.cy, mx(vc.ex), size * vc.ey, vc.w, 'rgba(155, 220, 102, 0.85)');
      drawVein(bctx, size * 0.5, size * vc.sy, mx(vc.cx), size * vc.cy, mx(vc.ex), size * vc.ey, vc.w + 1.5, '#cccccc');

      // Delicate tertiary veinlets
      for (let t = 0.32; t <= 0.78; t += 0.22) {
        const bx = (1 - t) * (1 - t) * size * 0.5 + 2 * (1 - t) * t * mx(vc.cx) + t * t * mx(vc.ex);
        const by = (1 - t) * (1 - t) * size * vc.sy + 2 * (1 - t) * t * size * vc.cy + t * t * size * vc.ey;
        drawVein(ctx, bx, by, bx + side * size * 0.04, by - size * 0.02, bx + side * size * 0.065, by - size * 0.06, 1.8, 'rgba(145, 210, 95, 0.48)');
        drawVein(bctx, bx, by, bx + side * size * 0.04, by - size * 0.02, bx + side * size * 0.065, by - size * 0.06, 2.2, '#a8a8a8');
      }
    });
  });

  // Subtle dark outer leaf rim
  defineLeafPath(ctx);
  ctx.strokeStyle = 'rgba(18, 55, 12, 0.85)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Traditional tiny auspicious Chandan dot near leaf base (Bengali Subho Drishti touch)
  ctx.fillStyle = 'rgba(255, 244, 214, 0.88)';
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.74, size * 0.014, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}

/**
 * Projects a softly feathered face crop from a standalone Pixar PNG onto a seamless 3D head UV canvas
 * with aspect-corrected proportions and zero dark seams.
 */
export function createProjectedFaceSkinTexture(imgSrc, { crop, baseSkinHex, stamp }) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseSkinHex;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const sx = img.width * crop.x;
    const sy = img.height * crop.y;
    const sw = img.width * crop.w;
    const sh = img.height * crop.h;

    const dw = size * stamp.w;
    const dh = size * stamp.h;
    const dx = size * 0.5 - dw * 0.5;
    const dy = size * stamp.y;

    const temp = document.createElement('canvas');
    temp.width = Math.round(dw);
    temp.height = Math.round(dh);
    const tctx = temp.getContext('2d');
    tctx.drawImage(img, sx, sy, sw, sh, 0, 0, temp.width, temp.height);

    tctx.globalCompositeOperation = 'destination-in';
    const mask = tctx.createRadialGradient(
      temp.width * 0.5,
      temp.height * 0.5,
      temp.width * 0.34,
      temp.width * 0.5,
      temp.height * 0.5,
      temp.width * 0.52
    );
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.72, 'rgba(0,0,0,0.95)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = mask;
    tctx.fillRect(0, 0, temp.width, temp.height);

    ctx.drawImage(temp, dx, dy);
    tex.needsUpdate = true;
  };
  img.src = imgSrc;

  return tex;
}

/**
 * Projects front garment & jewelry embroidery from a Pixar PNG onto a seamless 3D torso UV canvas.
 */
export function createProjectedTorsoTexture(imgSrc, { crop, baseClothHex, stamp }) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseClothHex;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const sx = img.width * crop.x;
    const sy = img.height * crop.y;
    const sw = img.width * crop.w;
    const sh = img.height * crop.h;

    const dw = size * stamp.w;
    const dh = size * stamp.h;
    const dx = size * 0.5 - dw * 0.5;
    const dy = size * stamp.y;

    const temp = document.createElement('canvas');
    temp.width = Math.round(dw);
    temp.height = Math.round(dh);
    const tctx = temp.getContext('2d');
    tctx.drawImage(img, sx, sy, sw, sh, 0, 0, temp.width, temp.height);

    tctx.globalCompositeOperation = 'destination-in';
    const hMask = tctx.createLinearGradient(0, 0, temp.width, 0);
    hMask.addColorStop(0, 'rgba(0,0,0,0)');
    hMask.addColorStop(0.16, 'rgba(0,0,0,1)');
    hMask.addColorStop(0.84, 'rgba(0,0,0,1)');
    hMask.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = hMask;
    tctx.fillRect(0, 0, temp.width, temp.height);

    ctx.drawImage(temp, dx, dy);
    tex.needsUpdate = true;
  };
  img.src = imgSrc;

  return tex;
}


/**
 * Generates a soft luminous radial fairy-starlight orb alpha texture for magical bokeh sparkles.
 */
export function createSparkleGlowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.24, 'rgba(255, 232, 175, 0.92)');
  grad.addColorStop(0.55, 'rgba(255, 196, 118, 0.32)');
  grad.addColorStop(1, 'rgba(255, 175, 100, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate 4-point fairytale star glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, size * 0.34, size * 0.025, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy, size * 0.025, size * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a realistic Golden-Hour Heavenly sky dome texture:
 * crisp atmospheric azure upper sky melting smoothly into warm sunlit apricot-gold horizon mist
 * with multi-layered natural cumulus & cirrus clouds (no blurry polka-dot stars).
 */
export function createFairytaleSkyTexture(width = 2048, height = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Atmospheric gradient: deep cobalt-azure zenith -> serene sky blue -> warm sunlit horizon mist
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0f2b66');
  sky.addColorStop(0.36, '#1f53a2');
  sky.addColorStop(0.45, '#3b79c9');
  sky.addColorStop(0.49, '#7db2eb');
  sky.addColorStop(0.51, '#ede8e2');
  sky.addColorStop(0.56, '#d4e2f5');
  sky.addColorStop(1, '#b5cae6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Natural golden-hour low sun disc & atmospheric scattering halo behind the mandap horizon
  const sunX = width * 0.48;
  const sunY = height * 0.475;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, width * 0.34);
  sunGlow.addColorStop(0, 'rgba(255, 250, 232, 0.78)');
  sunGlow.addColorStop(0.18, 'rgba(255, 232, 192, 0.42)');
  sunGlow.addColorStop(0.55, 'rgba(255, 214, 178, 0.16)');
  sunGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  // High wispy sunlit cirrus streaks
  for (let i = 0; i < 28; i++) {
    const cx = Math.random() * width;
    const cy = height * (0.36 + Math.random() * 0.09);
    const rx = 120 + Math.random() * 220;
    const ry = 8 + Math.random() * 16;
    const wisp = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    wisp.addColorStop(0, 'rgba(255, 252, 248, 0.34)');
    wisp.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((Math.random() - 0.5) * 0.14);
    ctx.scale(1, ry / rx);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = wisp;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Natural horizon cumulus bands: cool blue-lavender shadow base + sunlit warm cream crest
  for (let c = 0; c < 42; c++) {
    const cx = Math.random() * width;
    const cy = height * (0.455 + Math.random() * 0.05);
    const rx = 70 + Math.random() * 140;
    const ry = 18 + Math.random() * 34;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.translate(-cx, -cy);
    const base = ctx.createRadialGradient(cx, cy + rx * 0.18, 4, cx, cy + rx * 0.18, rx);
    base.addColorStop(0, 'rgba(150, 178, 218, 0.48)');
    base.addColorStop(1, 'rgba(150, 178, 218, 0)');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();

    const crest = ctx.createRadialGradient(cx, cy - rx * 0.15, 4, cx, cy - rx * 0.15, rx * 0.92);
    crest.addColorStop(0, 'rgba(255, 252, 246, 0.72)');
    crest.addColorStop(0.55, 'rgba(248, 249, 255, 0.3)');
    crest.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = crest;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crisp 1px high-altitude celestial star pinpricks at the very upper zenith only
  for (let i = 0; i < 180; i++) {
    const sx = Math.random() * width;
    const sy = height * (0.14 + Math.random() * 0.24);
    ctx.fillStyle = `rgba(255, 252, 240, ${0.35 + Math.random() * 0.45})`;
    ctx.fillRect(sx, sy, 1.3, 1.3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a natural multi-depth atmospheric cloud-sea floor texture with cool blue-slate cloud
 * troughs and sunlit ivory-white cloud ridges so depth below the walkway reads naturally.
 */
export function createHeavenCloudFloorTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c2d5ee';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const cx = Math.random() * size;
    const cy = Math.random() * size;
    const r = 55 + Math.random() * 145;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    if (i % 3 === 0) {
      g.addColorStop(0, 'rgba(255, 252, 248, 0.72)');
      g.addColorStop(0.55, 'rgba(244, 248, 255, 0.34)');
      g.addColorStop(1, 'rgba(244, 248, 255, 0)');
    } else if (i % 3 === 1) {
      g.addColorStop(0, 'rgba(162, 188, 224, 0.45)');
      g.addColorStop(1, 'rgba(162, 188, 224, 0)');
    } else {
      g.addColorStop(0, 'rgba(252, 240, 234, 0.42)');
      g.addColorStop(1, 'rgba(252, 240, 234, 0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a natural cream-ivory carved marble courtyard stone texture with delicate golden mineral veins.
 */
export function createMarbleDeckTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f2e9da';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(196, 174, 142, 0.24)' : 'rgba(255, 252, 245, 0.38)';
    ctx.lineWidth = 1 + Math.random() * 2.2;
    ctx.beginPath();
    const x0 = Math.random() * size;
    const y0 = Math.random() * size;
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(
      x0 + (Math.random() - 0.5) * 140,
      y0 + (Math.random() - 0.5) * 140,
      x0 + (Math.random() - 0.5) * 180,
      y0 + (Math.random() - 0.5) * 180,
      Math.random() * size,
      Math.random() * size
    );
    ctx.stroke();
  }

  // Subtle coursed marble tile grid lines
  ctx.strokeStyle = 'rgba(176, 152, 118, 0.25)';
  ctx.lineWidth = 2;
  for (let g = 0; g < size; g += 128) {
    ctx.strokeRect(g, 0, 128, size);
    ctx.strokeRect(0, g, size, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


/**
 * Creates a natural carved royal sandstone-limestone texture with organic travertine
 * bands and subtle architectural relief grain for the King-Dynasty Heaven Gate.
 */
export function createRoyalSandstoneTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm heritage Rajasthan/Vishnupur cream-ochre sandstone base for sculpted contrast against sky & clouds
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#e8cda4');
  grad.addColorStop(0.5, '#dcc094');
  grad.addColorStop(1, '#cead7d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal sedimentary travertine bands & mineral grain
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255, 248, 234, 0.16)' : 'rgba(132, 92, 48, 0.11)';
    ctx.fillRect(0, y, size, 3);
  }
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(116, 78, 38, 0.1)' : 'rgba(255, 250, 240, 0.1)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 4, 2);
  }

  // Carved masonry block joints
  ctx.strokeStyle = 'rgba(128, 92, 48, 0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    const offset = (y / 64) % 2 === 0 ? 0 : 64;
    for (let x = offset; x < size; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
