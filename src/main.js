import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createBengaliCouple, loadRiggedGLBCouple } from './scene/couple.js';
import { createBengaliEnvironment } from './scene/environment.js';
import { createWeddingParticles } from './scene/particles.js';
import { createWeddingAudio } from './audio/weddingAudio.js';
import { getTranslations } from './i18n/translations.js';

const isBrideEdition =
  document.documentElement.dataset.edition === 'bride' ||
  /\/mistu\/?$/i.test(window.location.pathname);
const assetPrefix =
  document.documentElement.dataset.assetPrefix ?? (isBrideEdition ? '../' : '');
const TRANSLATIONS = getTranslations(isBrideEdition ? 'bride' : 'groom');

// =========================================================
// SCENE, CAMERA, STUDIO ENVIRONMENT & POST-PROCESSING
// =========================================================
const canvas = document.getElementById('wedding-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x330813);
scene.fog = new THREE.FogExp2(0x330813, 0.03);

// Studio PMREM Environment for Pixar-grade eye catchlights, skin sheen & metallic gold luster
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const studioEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = studioEnv;
scene.environmentIntensity = 0.52;

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 140);

// Filmic Post-Processing (Subtle Golden Mandap Bloom)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.14, // subtle crisp glow without washing out character detail
  0.45,
  0.9
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Lighting (Warm Mandap Key Light + Soft Studio & Floor Bounce Fill)
const hemiLight = new THREE.HemisphereLight(0xffe7c4, 0xa85546, 1.25);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffdba8, 2.0);
keyLight.position.set(4, 8, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 30;
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -6;
scene.add(keyLight);
scene.add(keyLight.target);

const couplePointLight = new THREE.PointLight(0xffe4be, 1.55, 12, 1.4);
couplePointLight.position.set(0, 2.4, -22);
scene.add(couplePointLight);

// Soft warm lower fill light to illuminate saree zari hem & dhoti pleats cleanly
const lowerDressFillLight = new THREE.PointLight(0xffe5c2, 0.72, 8, 1.4);
lowerDressFillLight.position.set(0, 0.45, -22);
scene.add(lowerDressFillLight);

// =========================================================
// WORLD, COUPLE, PARTICLES & AUDIO
// =========================================================
const environment = createBengaliEnvironment(scene, assetPrefix);
let couple = createBengaliCouple();
couple.root.position.set(0, 0, -24);
scene.add(couple.root);

// Optional plug-and-play external rigged .glb characters via public/models/manifest.json
fetch(`${assetPrefix}models/manifest.json`)
  .then((r) => (r.ok ? r.json() : null))
  .then(async (manifest) => {
    if (manifest && manifest.useExternalGLB && manifest.groom && manifest.bride) {
      const glbCouple = await loadRiggedGLBCouple(
        `${assetPrefix}${manifest.groom}`,
        `${assetPrefix}${manifest.bride}`
      );
      glbCouple.root.position.copy(couple.root.position);
      scene.remove(couple.root);
      couple = glbCouple;
      scene.add(couple.root);
    }
  })
  .catch(() => {
    // Keep built-in 3D couple when no external .glb manifest is configured
  });

const particles = createWeddingParticles(scene);
const audio = createWeddingAudio();

// =========================================================
// UI ELEMENTS & TOAST HELPER
// =========================================================
const curtainOverlay = document.getElementById('curtain-overlay');
const openCurtainBtn = document.getElementById('open-curtain-btn');
const toggleCurtainBtn = document.getElementById('toggle-curtain-btn');
const curtainLangBtn = document.getElementById('curtain-lang-btn');
const langToggleBtn = document.getElementById('lang-toggle-btn');
const langToggleLabel = document.getElementById('lang-toggle-label');
const audioToggleBtn = document.getElementById('audio-toggle-btn');
const audioIcon = document.getElementById('audio-icon');
const autoWalkBtn = document.getElementById('toggle-autowalk-btn');
const autoWalkLabel = document.getElementById('autowalk-label');
const petalBurstBtn = document.getElementById('petal-burst-btn');
const subhoDrishtiBtn = document.getElementById('subho-drishti-btn');
const heroSubhoBtn = document.getElementById('hero-subho-btn');
const saatPaakBtn = document.getElementById('saat-paak-btn');
const startWalkBtn = document.getElementById('start-walk-btn');
const chapterPills = Array.from(document.querySelectorAll('.chapter-pill'));
const mobileChapterBadge = document.getElementById('mobile-chapter-badge');
const mobileCardToggleBtn = document.getElementById('mobile-card-toggle-btn');
const toastEl = document.getElementById('ritual-toast');
const portraitFrames = Array.from(document.querySelectorAll('#chapter-4 .portrait-frame'));
const portraitLightbox = document.getElementById('portrait-lightbox');
const lightboxImage = document.getElementById('lightbox-image');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxCloseBtn = document.getElementById('lightbox-close-btn');
const lightboxPrevBtn = document.getElementById('lightbox-prev-btn');
const lightboxNextBtn = document.getElementById('lightbox-next-btn');

let activeLightboxIndex = -1;
let lastFocusedFrame = null;

const LANG_STORAGE_KEY = 'shubham_anamika_lang_v1';
let currentLang = (() => {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
})();

let mobileCardsHidden = false;
if (mobileCardToggleBtn) {
  mobileCardToggleBtn.addEventListener('click', () => {
    mobileCardsHidden = !mobileCardsHidden;
    document.body.classList.toggle('mobile-cards-hidden', mobileCardsHidden);
    mobileCardToggleBtn.classList.toggle('is-hidden-mode', mobileCardsHidden);
    mobileCardToggleBtn.setAttribute('aria-pressed', String(mobileCardsHidden));
    const t = TRANSLATIONS[currentLang];
    mobileCardToggleBtn.textContent = mobileCardsHidden ? t.hud.showCard : t.hud.hideCard;
  });
}

let toastTimer = null;
function showToast(message, duration = 2600) {
  toastEl.textContent = message;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), duration);
}

// =========================================================
// CURTAIN ("CURTONE") REVEAL CONTROLS
// =========================================================
function setCurtainOpen(shouldOpen) {
  const t = TRANSLATIONS[currentLang];
  if (shouldOpen) {
    curtainOverlay.classList.add('is-open');
    particles.triggerPetalBurst(couple.root.position.z);
    couple.triggerCelebrate();
    audio.playCelebrationChime();
    showToast(t.toasts.welcome, 4200);
  } else {
    if (autoWalkActive) setAutoWalk(false);
    curtainOverlay.classList.remove('is-open');
    showToast(t.toasts.closingCurtain);
  }
}

openCurtainBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setCurtainOpen(true);
});
curtainOverlay.addEventListener('click', () => {
  if (!curtainOverlay.classList.contains('is-open')) {
    setCurtainOpen(true);
  }
});
toggleCurtainBtn.addEventListener('click', () => {
  const currentlyOpen = curtainOverlay.classList.contains('is-open');
  setCurtainOpen(!currentlyOpen);
});

// =========================================================
// SCROLL CHOREOGRAPHY & AUTO-WALK
// =========================================================
const START_Z = -24;
const END_Z = 24;
let scrollProgress = 0;
let currentCoupleZ = START_Z;
let autoWalkActive = false;

function getScrollProgress() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  return THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
}

function updateActiveChapterNav(progress) {
  const idx = Math.min(4, Math.floor(progress * 4.99));
  chapterPills.forEach((pill, i) => {
    const isActive = i === idx;
    pill.classList.toggle('active', isActive);
    if (isActive && mobileChapterBadge) {
      mobileChapterBadge.textContent = pill.textContent;
    }
  });
}

window.addEventListener(
  'scroll',
  () => {
    scrollProgress = getScrollProgress();
    updateActiveChapterNav(scrollProgress);
  },
  { passive: true }
);

function setAutoWalk(active) {
  autoWalkActive = active;
  autoWalkBtn.classList.toggle('is-active', active);
  autoWalkBtn.setAttribute('aria-pressed', String(active));
  const t = TRANSLATIONS[currentLang];
  autoWalkLabel.textContent = active ? t.dock.walking : t.dock.autoWalk;
  if (active) {
    showToast(t.toasts.walking);
  }
}

autoWalkBtn.addEventListener('click', () => {
  if (!autoWalkActive && getScrollProgress() > 0.98) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  setAutoWalk(!autoWalkActive);
});

// Stop auto-walk gently if user uses wheel or touch scroll manually
window.addEventListener('wheel', () => {
  if (autoWalkActive) setAutoWalk(false);
}, { passive: true });
window.addEventListener('touchstart', (e) => {
  if (autoWalkActive && !e.target.closest('.control-dock')) setAutoWalk(false);
}, { passive: true });

startWalkBtn.addEventListener('click', () => {
  setAutoWalk(true);
});

// =========================================================
// RITUAL ACTION BUTTONS
// =========================================================
petalBurstBtn.addEventListener('click', () => {
  particles.triggerPetalBurst(currentCoupleZ);
  couple.triggerCelebrate();
  audio.playCelebrationChime();
  showToast(TRANSLATIONS[currentLang].toasts.petals);
});

function playSubhoDrishti() {
  couple.triggerSubhoDrishti();
  particles.triggerPetalBurst(currentCoupleZ);
  audio.playCelebrationChime();
  showToast(TRANSLATIONS[currentLang].toasts.subhoDrishti);
}

subhoDrishtiBtn.addEventListener('click', playSubhoDrishti);
heroSubhoBtn.addEventListener('click', playSubhoDrishti);

saatPaakBtn.addEventListener('click', () => {
  couple.triggerSaatPaak();
  particles.triggerPetalBurst(currentCoupleZ);
  audio.playCelebrationChime();
  showToast(TRANSLATIONS[currentLang].toasts.saatPaak);
});

audioToggleBtn.addEventListener('click', () => {
  const isOn = audio.toggle();
  audioIcon.textContent = isOn ? '🔊' : '🔇';
  audioToggleBtn.setAttribute('aria-pressed', String(isOn));
  const { toasts } = TRANSLATIONS[currentLang];
  showToast(isOn ? toasts.shehnaiOn : toasts.shehnaiOff);
});

// =========================================================
// INTERACTIVE POINTER DRAG ORBIT & RAYCAST CLICK ON COUPLE
// =========================================================
let isDragging = false;
let pointerDownPos = { x: 0, y: 0 };
let prevPointer = { x: 0, y: 0 };
let targetOrbitYaw = 0;
let targetOrbitPitch = 0;
let currentOrbitYaw = 0;
let currentOrbitPitch = 0;

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

canvas.addEventListener('pointerdown', (e) => {
  isDragging = true;
  pointerDownPos = { x: e.clientX, y: e.clientY };
  prevPointer = { x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - prevPointer.x;
  const dy = e.clientY - prevPointer.y;
  prevPointer = { x: e.clientX, y: e.clientY };

  targetOrbitYaw = THREE.MathUtils.clamp(targetOrbitYaw - dx * 0.0055, -1.15, 1.15);
  targetOrbitPitch = THREE.MathUtils.clamp(targetOrbitPitch + dy * 0.0035, -0.25, 0.45);
});

window.addEventListener('pointerup', (e) => {
  if (!isDragging) return;
  isDragging = false;

  // Detect tap/click on the 3D couple
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist < 6) {
    pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(couple.root, true);
    if (hits.length > 0) {
      couple.triggerCelebrate();
      particles.triggerPetalBurst(currentCoupleZ);
      audio.playCelebrationChime();
      showToast(TRANSLATIONS[currentLang].toasts.coupleTap);
    }
  }
});

// =========================================================
// ASHIRBAD BLESSINGS WALL (LOCAL STORAGE)
// =========================================================
const STORAGE_KEY = isBrideEdition
  ? 'shubham_anamika_blessings_mistu_v1'
  : 'shubham_anamika_blessings_v1';
const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xjyrjkaj';

const blessingForm = document.getElementById('blessing-form');
const guestNameInput = document.getElementById('guest-name');
const guestMsgInput = document.getElementById('guest-message');
const blessingSubmitBtn = document.getElementById('blessing-submit-btn');
const blessingThankYou = document.getElementById('blessing-thank-you');
const blessingThankTitle = document.getElementById('blessing-thank-title');
const blessingThankText = document.getElementById('blessing-thank-text');
const sendAnotherBlessingBtn = document.getElementById('send-another-blessing-btn');
const blessingsWall = document.getElementById('blessings-wall');

let submittedBlessingName = '';

function updateThankYouMessage() {
  if (!submittedBlessingName || !blessingThankTitle || !blessingThankText) return;
  const { ch5 } = TRANSLATIONS[currentLang];
  blessingThankTitle.textContent = ch5.thankYouTitle;
  blessingThankText.textContent = ch5.thankYouBody(submittedBlessingName);
}

function loadBlessings() {
  const fallback = TRANSLATIONS[currentLang].ch5.defaultBlessings;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function renderBlessings() {
  const list = loadBlessings();
  blessingsWall.innerHTML = '';
  list.forEach((item) => {
    const note = document.createElement('div');
    note.className = 'blessing-note';
    const strong = document.createElement('strong');
    strong.textContent = item.name;
    const p = document.createElement('span');
    p.textContent = item.message;
    note.append(strong, p);
    blessingsWall.appendChild(note);
  });
}

function resolveI18nPath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function applyLanguage(lang) {
  currentLang = lang === 'en' ? 'en' : 'bn';
  try {
    localStorage.setItem(LANG_STORAGE_KEY, currentLang);
  } catch {
    // Ignore storage errors
  }

  const t = TRANSLATIONS[currentLang];
  document.documentElement.lang = currentLang;
  document.title = t.pageTitle;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const val = resolveI18nPath(t, el.dataset.i18n);
    if (typeof val === 'string') el.textContent = val;
  });

  document.querySelectorAll('[data-i18n-chapter]').forEach((el) => {
    const idx = Number(el.dataset.i18nChapter);
    if (t.chapters[idx]) el.textContent = t.chapters[idx];
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const val = resolveI18nPath(t, el.dataset.i18nPlaceholder);
    if (typeof val === 'string') el.placeholder = val;
  });

  if (curtainLangBtn) {
    curtainLangBtn.textContent = t.langBtn;
    curtainLangBtn.title = t.langBtnTitle;
  }
  if (langToggleLabel) {
    langToggleLabel.textContent = t.langBtn;
  }
  if (langToggleBtn) {
    langToggleBtn.title = t.langBtnTitle;
  }
  if (mobileCardToggleBtn) {
    mobileCardToggleBtn.textContent = mobileCardsHidden ? t.hud.showCard : t.hud.hideCard;
  }
  autoWalkLabel.textContent = autoWalkActive ? t.dock.walking : t.dock.autoWalk;

  updateActiveChapterNav(scrollProgress);
  renderBlessings();
  updateThankYouMessage();

  if (activeLightboxIndex >= 0 && portraitFrames[activeLightboxIndex] && lightboxCaption) {
    const cap = portraitFrames[activeLightboxIndex].querySelector('figcaption');
    if (cap) lightboxCaption.textContent = cap.textContent;
  }
}

function toggleLanguage() {
  applyLanguage(currentLang === 'bn' ? 'en' : 'bn');
}

if (curtainLangBtn) {
  curtainLangBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleLanguage();
  });
}
if (langToggleBtn) {
  langToggleBtn.addEventListener('click', toggleLanguage);
}

applyLanguage(currentLang);

blessingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = guestNameInput.value.trim();
  const message = guestMsgInput.value.trim();
  if (!name || !message) return;

  const t = TRANSLATIONS[currentLang];
  if (blessingSubmitBtn) {
    blessingSubmitBtn.disabled = true;
    blessingSubmitBtn.textContent = t.ch5.sendingBtn;
  }

  try {
    const response = await fetch(FORMSPREE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        name,
        message,
        language: currentLang,
        edition: isBrideEdition ? 'bride (mistu)' : 'groom',
        _subject: `${isBrideEdition ? 'Bride-Side (Mistu)' : 'Groom-Side'} Wedding Ashirbad from ${name}`
      })
    });

    if (!response.ok) {
      throw new Error(`Formspree error: ${response.status}`);
    }

    const list = loadBlessings();
    list.unshift({ name, message });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }

    guestNameInput.value = '';
    guestMsgInput.value = '';
    renderBlessings();

    submittedBlessingName = name;
    blessingForm.hidden = true;
    updateThankYouMessage();
    if (blessingThankYou) blessingThankYou.hidden = false;

    particles.triggerPetalBurst(currentCoupleZ);
    couple.triggerCelebrate();
    audio.playCelebrationChime();
    showToast(TRANSLATIONS[currentLang].toasts.blessingSent(name));
  } catch {
    showToast(TRANSLATIONS[currentLang].toasts.blessingError);
  } finally {
    if (blessingSubmitBtn) {
      blessingSubmitBtn.disabled = false;
      blessingSubmitBtn.textContent = TRANSLATIONS[currentLang].ch5.submitBtn;
    }
  }
});

if (sendAnotherBlessingBtn) {
  sendAnotherBlessingBtn.addEventListener('click', () => {
    submittedBlessingName = '';
    if (blessingThankYou) blessingThankYou.hidden = true;
    blessingForm.hidden = false;
    guestNameInput.focus();
  });
}

// =========================================================
// CHAPTER IV PORTRAIT LIGHTBOX
// =========================================================
function openLightbox(index) {
  const frame = portraitFrames[index];
  if (!frame || !portraitLightbox || !lightboxImage || !lightboxCaption) return;
  const img = frame.querySelector('img');
  const cap = frame.querySelector('figcaption');
  if (!img) return;

  activeLightboxIndex = index;
  lastFocusedFrame = frame;
  lightboxImage.src = img.src;
  lightboxImage.alt = img.alt;
  lightboxCaption.textContent = cap ? cap.textContent : '';

  portraitLightbox.classList.add('is-open');
  portraitLightbox.setAttribute('aria-hidden', 'false');
  if (lightboxCloseBtn) lightboxCloseBtn.focus();
}

function closeLightbox() {
  if (!portraitLightbox || activeLightboxIndex < 0) return;
  portraitLightbox.classList.remove('is-open');
  portraitLightbox.setAttribute('aria-hidden', 'true');
  activeLightboxIndex = -1;
  if (lastFocusedFrame) {
    lastFocusedFrame.focus();
    lastFocusedFrame = null;
  }
}

function stepLightbox(delta) {
  if (activeLightboxIndex < 0 || portraitFrames.length === 0) return;
  const nextIndex = (activeLightboxIndex + delta + portraitFrames.length) % portraitFrames.length;
  openLightbox(nextIndex);
}

portraitFrames.forEach((frame, index) => {
  frame.tabIndex = 0;
  frame.setAttribute('role', 'button');
  frame.addEventListener('click', () => openLightbox(index));
  frame.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLightbox(index);
    }
  });
});

if (portraitLightbox) {
  portraitLightbox.addEventListener('click', (e) => {
    if (e.target.closest('#lightbox-close-btn')) {
      closeLightbox();
      return;
    }
    if (!e.target.closest('.lightbox-figure') && !e.target.closest('.lightbox-nav-btn')) {
      closeLightbox();
    }
  });
}

if (lightboxPrevBtn) {
  lightboxPrevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stepLightbox(-1);
  });
}

if (lightboxNextBtn) {
  lightboxNextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stepLightbox(1);
  });
}

window.addEventListener('keydown', (e) => {
  if (activeLightboxIndex < 0) return;
  if (e.key === 'Escape') {
    closeLightbox();
  } else if (e.key === 'ArrowLeft') {
    stepLightbox(-1);
  } else if (e.key === 'ArrowRight') {
    stepLightbox(1);
  }
});

// =========================================================
// RESIZE HANDLER & MAIN ANIMATION LOOP
// =========================================================
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

const clock = new THREE.Clock();
const lookTarget = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Auto-walk smooth page scrolling
  if (autoWalkActive) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const nextScroll = window.scrollY + dt * 135;
    if (nextScroll >= maxScroll) {
      window.scrollTo({ top: maxScroll, behavior: 'auto' });
      setAutoWalk(false);
      couple.triggerCelebrate();
      particles.triggerPetalBurst(currentCoupleZ);
      showToast(TRANSLATIONS[currentLang].toasts.arrived);
    } else {
      window.scrollTo({ top: nextScroll, behavior: 'auto' });
    }
  }

  scrollProgress = getScrollProgress();
  const targetZ = THREE.MathUtils.lerp(START_Z, END_Z, scrollProgress);
  const prevZ = currentCoupleZ;
  currentCoupleZ = THREE.MathUtils.lerp(currentCoupleZ, targetZ, 0.09);
  const walkVelocity = (currentCoupleZ - prevZ) / Math.max(dt, 0.001);

  couple.root.position.z = currentCoupleZ;

  // Move studio lights along with the couple so shadows & highlights stay crisp
  keyLight.position.set(4, 8, currentCoupleZ + 6);
  keyLight.target.position.set(0, 1, currentCoupleZ);
  couplePointLight.position.set(0.2, 2.4, currentCoupleZ + 2.2);
  lowerDressFillLight.position.set(0, 0.45, currentCoupleZ + 1.85);

  // Smoothly damp orbit offset back toward zero when not dragging
  if (!isDragging) {
    targetOrbitYaw = THREE.MathUtils.lerp(targetOrbitYaw, 0, 0.035);
    targetOrbitPitch = THREE.MathUtils.lerp(targetOrbitPitch, 0, 0.035);
  }
  currentOrbitYaw = THREE.MathUtils.lerp(currentOrbitYaw, targetOrbitYaw, 0.12);
  currentOrbitPitch = THREE.MathUtils.lerp(currentOrbitPitch, targetOrbitPitch, 0.12);

  // Responsive camera framing so story cards never block the couple
  const isMobile = window.innerWidth <= 960;
  const camRadius = isMobile ? (mobileCardsHidden ? 5.1 : 6.0) : 4.9;
  const baseYaw = isMobile ? 0.0 : -0.22;
  const yaw = baseYaw + currentOrbitYaw;
  const baseHeight = (isMobile ? (mobileCardsHidden ? 1.75 : 1.82) : 1.78) + currentOrbitPitch * 2.2;

  camera.position.set(
    Math.sin(yaw) * camRadius,
    baseHeight,
    currentCoupleZ + Math.cos(yaw) * camRadius
  );

  // On mobile, aim lower when details card is open so entire couple sits cleanly above the card
  const mobileLookY = mobileCardsHidden ? 0.78 : 0.16;
  lookTarget.set(isMobile ? 0 : -0.68, isMobile ? mobileLookY : 0.98, currentCoupleZ);
  camera.lookAt(lookTarget);

  couple.update(dt, elapsed, walkVelocity);
  environment.update(dt, elapsed, scrollProgress, keyLight);
  particles.update(dt, elapsed, currentCoupleZ);

  composer.render();
}

animate();
