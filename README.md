# Shubham & Anamika — Bengali Wedding Portfolio (শুভ বিবাহ)

An interactive Three.js wedding portfolio featuring **Shubham & Anamika** walking together along a sacred *Alpona* pathway through five traditional wedding chapters, unveiled behind a crimson-and-gold Benarasi curtain.

## Features

- **Grand Benarasi Curtain Reveal:** Crimson velvet and *zari* wedding curtain with couple cameo portrait and smooth opening animation.
- **Interactive Couple Walk:** Scroll-driven or Auto-Walk progression across five wedding milestones (*Subho Drishti*, *Gaye Holud*, *Saat Paak*, *Sindoor Daan*, and *Forever & Blessings*).
- **Cultural Rituals & Effects:**
  - **Subho Drishti:** Parting heart-shaped *Paan Pata* betel leaves for the auspicious first glance.
  - **Saat Paak:** Celebratory ceremonial turn together.
  - **Pushpa Brishti:** Interactive rose and marigold petal shower.
  - **Mandap Environment:** Procedural *Alpona* mandalas, marigold *Toran* arches, brass *Mangal Ghat*, flickering earthen *Diyas*, floating *Fanush* sky lanterns, and framed couple portraits.
- **Ashirbad Guestbook Wall & Web Audio Chimes:** Local-storage wedding wishes wall with petal burst feedback and optional pentatonic ambient chimes.

## Prerequisites

- [Node.js](https://nodejs.org/) v18+ (tested on Node v22)

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

   > **Windows PowerShell note:** If PowerShell execution policy blocks `npm.ps1`, run `npm.cmd install` and `npm.cmd run dev` instead (or run inside Command Prompt / Git Bash).

3. Build for production:

   ```bash
   npm run build
   ```

   Preview the production bundle locally:

   ```bash
   npm run preview
   ```

## Project Structure

```text
├── index.html                  # Curtain overlay, wedding chapters, and control dock
├── package.json                # Vite + Three.js dependencies and npm scripts
├── vite.config.js              # Vite dev server and build configuration
├── public/
│   ├── assets/                 # Couple 3D portraits & cutout references
│   └── models/                 # Optional external .glb character models + manifest.json
└── src/
    ├── main.js                 # Entry point: Three.js scene, lighting, bloom & controls
    ├── styles/
    │   └── main.css            # Responsive desktop/mobile Bengali wedding UI & curtain CSS
    ├── scene/
    │   ├── couple.js           # 3D Group pivot rig, Subho Drishti & GLTFLoader hook
    │   ├── environment.js      # Alpona walkway, floral arches, diyas, lanterns & stands
    │   ├── particles.js        # Pushpa Brishti petals and golden firefly sparkles
    │   └── textures.js         # Procedural Alpona, Benarasi, Panjabi & Paan Pata textures
    └── audio/
        └── weddingAudio.js     # Procedural Web Audio API pentatonic wedding chimes
```

## Switching to Sculpted & Auto-Rigged `.glb` Characters

The built-in `src/scene/couple.js` rig uses procedural Three.js `THREE.Group` shoulder/hip pivots and painted textures. To use true Pixar-sculpted, skeletal-rigged `.glb` 3D characters matching your exact character designs:

1. Generate full 3D `.glb` meshes from the clean isolated character references already included in this repo:
   - `public/assets/groom-3d.png`
   - `public/assets/bride-3d.png`
   using an image-to-3D + auto-rigging tool (such as **Tripo AI**, **Meshy**, **Rodin**, or **Blender + Mixamo**) with a `"Walking"` skeletal animation exported into the `.glb`.
2. Save the exported files as:
   - `public/models/groom.glb`
   - `public/models/bride.glb`
3. Open `public/models/manifest.json` and set `"useExternalGLB": true`.
   - `src/main.js` automatically loads both `.glb` files via `GLTFLoader` and drives their skeletal animations with `THREE.AnimationMixer`.
