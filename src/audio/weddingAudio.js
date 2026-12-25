/**
 * Authentic Web Audio Bengali Marriage Sanai (Shehnai) & Sur-Sanai Drone Synthesizer.
 * Models a quadruple-reed conical woodwind via custom harmonic PeriodicWave + multi-formant
 * vocal/wood resonance, breath transients, Kan-swar/Murki grace ornaments, Meend glides,
 * and traditional Bengali Bibaho Raag Desh / Khamaj melodies.
 */
export function createWeddingAudio() {
  let ctx = null;
  let enabled = false;
  let phraseTimer = null;
  let masterGain = null;
  let reverbNode = null;
  let dryGain = null;
  let wetGain = null;
  let reedWave = null;
  let droneNodes = [];
  let activeVoices = [];
  let phraseIndex = 0;

  // Classic D4 acoustic Shehnai tuning (Raag Desh / Khamaj with shuddha & komal swars)
  const NOTES = {
    SaLow: 146.83,
    PaLow: 220.0,
    DhaLow: 246.94,
    NiKomalLow: 261.63,
    NiLow: 277.18,
    Sa: 293.66,
    Re: 329.63,
    GaKomal: 349.23,
    Ga: 369.99,
    Ma: 392.0,
    MaTivra: 415.3,
    Pa: 440.0,
    Dha: 493.88,
    NiKomal: 523.25,
    Ni: 554.37,
    SaHigh: 587.33,
    ReHigh: 659.25
  };

  // Authentic Bengali Biyer Sanai phrases: [noteKey, durationSec, slideSec, kanSwarKey?]
  const PHRASES = [
    // 1. Biye-Bari Swagatam Alap (Nostalgic Raag Desh opening)
    [
      ['PaLow', 0.45, 0.08],
      ['NiKomalLow', 0.42, 0.1],
      ['Sa', 0.95, 0.14],
      ['Re', 0.55, 0.1],
      ['Ma', 0.72, 0.12],
      ['Pa', 1.15, 0.14, 'Dha'],
      ['Ma', 0.48, 0.1],
      ['Ga', 0.58, 0.12, 'Ma'],
      ['Re', 0.62, 0.12],
      ['Sa', 1.35, 0.18]
    ],
    // 2. Classic Bengali Wedding Murki & Joyful Turn
    [
      ['Re', 0.42, 0.08],
      ['Ma', 0.48, 0.1],
      ['Pa', 0.78, 0.12, 'Dha'],
      ['NiKomal', 0.68, 0.12],
      ['Dha', 0.72, 0.12, 'SaHigh'],
      ['Pa', 0.95, 0.14],
      ['Ma', 0.36, 0.08],
      ['Ga', 0.42, 0.09],
      ['Re', 0.48, 0.1, 'Ga'],
      ['Sa', 1.25, 0.16]
    ],
    // 3. Upper Octave Expressive Sanai Peak (Subho Drishti & Mala Badal mood)
    [
      ['Pa', 0.52, 0.1],
      ['Dha', 0.45, 0.09],
      ['Ni', 0.5, 0.1],
      ['SaHigh', 1.15, 0.16, 'ReHigh'],
      ['ReHigh', 0.72, 0.12],
      ['SaHigh', 0.95, 0.14, 'ReHigh'],
      ['NiKomal', 0.52, 0.1],
      ['Dha', 0.58, 0.11],
      ['Pa', 0.85, 0.13, 'Dha'],
      ['Ma', 0.48, 0.1],
      ['Ga', 0.55, 0.11],
      ['Re', 0.95, 0.15]
    ],
    // 4. Soulful Bengali Khamaj Folk Wedding Refrain (Ni(k)-Sa-Re-Sa homeward cadence)
    [
      ['Ga', 0.52, 0.1],
      ['Ma', 0.58, 0.11],
      ['Dha', 0.65, 0.12],
      ['Pa', 0.92, 0.14, 'Dha'],
      ['Ma', 0.45, 0.09],
      ['Ga', 0.48, 0.1, 'Ma'],
      ['Re', 0.52, 0.1],
      ['Sa', 0.65, 0.12],
      ['NiKomalLow', 0.44, 0.09],
      ['Sa', 0.48, 0.1],
      ['Re', 0.45, 0.09],
      ['Sa', 1.45, 0.18]
    ]
  ];

  /**
   * Generates a custom PeriodicWave calibrated to a conical quadruple-reed Shehnai spectrum:
   * strong 2nd–5th harmonics for nasal reed singing quality with gentle high roll-off.
   */
  function getShehnaiReedWave(audioCtx) {
    if (reedWave) return reedWave;
    const harmonics = [
      0, // DC
      0.56, // 1st (fundamental)
      0.88, // 2nd (strong reed body)
      0.96, // 3rd (characteristic Shehnai singing resonance)
      0.76, // 4th
      0.54, // 5th
      0.34, // 6th
      0.21, // 7th
      0.13, // 8th
      0.08, // 9th
      0.045, // 10th
      0.025, // 11th
      0.015, // 12th
      0.008 // 13th
    ];
    const real = new Float32Array(harmonics.length);
    const imag = new Float32Array(harmonics.length);
    for (let i = 1; i < harmonics.length; i++) {
      imag[i] = harmonics[i];
    }
    reedWave = audioCtx.createPeriodicWave(real, imag, { disableNormalization: false });
    return reedWave;
  }

  /**
   * Builds a warm damped courtyard reverb impulse response suitable for Mandap acoustics.
   */
  function createWarmReverbIR(audioCtx, duration = 2.2, decay = 2.7) {
    const length = Math.floor(audioCtx.sampleRate * duration);
    const impulse = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = (Math.random() * 2 - 1) * env;
        lp = lp * 0.74 + white * 0.26;
        data[i] = lp;
      }
    }
    return impulse;
  }

  function createBreathNoiseBuffer(audioCtx, duration = 0.08) {
    const length = Math.floor(audioCtx.sampleRate * duration);
    const buf = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / length) * Math.PI);
    }
    return buf;
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 3;
      compressor.connect(masterGain);

      dryGain = ctx.createGain();
      dryGain.gain.value = 0.65;
      dryGain.connect(compressor);

      reverbNode = ctx.createConvolver();
      reverbNode.buffer = createWarmReverbIR(ctx);

      wetGain = ctx.createGain();
      wetGain.gain.value = 0.45;
      reverbNode.connect(wetGain);
      wetGain.connect(compressor);
    }

    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    return ctx;
  }

  function stopAllActiveAudio() {
    if (phraseTimer) {
      clearTimeout(phraseTimer);
      phraseTimer = null;
    }

    if (!ctx) return;
    const now = ctx.currentTime;

    if (masterGain) {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    }

    activeVoices.forEach((voice) => {
      try {
        voice.env.gain.cancelScheduledValues(now);
        voice.env.gain.setValueAtTime(Math.max(0.0001, voice.env.gain.value), now);
        voice.env.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        voice.sources.forEach((s) => s.stop(now + 0.06));
      } catch {
        // Ignore already ended voices
      }
    });
    activeVoices = [];

    droneNodes.forEach(({ osc, gain }) => {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        osc.stop(now + 0.07);
      } catch {
        // Ignore already ended drone sources
      }
    });
    droneNodes = [];
  }

  /**
   * Starts the traditional companion Sur-Sanai drone (reedy Sa3, Pa3, Sa4 bed).
   */
  function startSurDrone() {
    if (!ctx || !dryGain || droneNodes.length > 0) return;
    const now = ctx.currentTime;
    const wave = getShehnaiReedWave(ctx);

    [
      { freq: NOTES.SaLow, cutoff: 720, vol: 0.032 },
      { freq: NOTES.PaLow, cutoff: 880, vol: 0.022 },
      { freq: NOTES.Sa, cutoff: 1050, vol: 0.016 }
    ].forEach(({ freq, cutoff, vol }, idx) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(wave);
      osc.frequency.setValueAtTime(freq, now);

      // Gentle reed warmth formant for companion Sur drone
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = 820 + idx * 140;
      formant.Q.value = 1.6;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cutoff, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.9);

      osc.connect(formant);
      formant.connect(lp);
      lp.connect(gain);
      gain.connect(dryGain);
      if (reverbNode) gain.connect(reverbNode);
      osc.start(now);

      droneNodes.push({ osc, gain });
    });
  }

  function playShehnaiPhrase(sequence, volume = 0.095) {
    if (!enabled || !ctx || !dryGain || !reverbNode || sequence.length === 0) return 0;

    const now = ctx.currentTime;
    const totalDuration = sequence.reduce((acc, item) => acc + item[1], 0);

    // Lead Shehnai reed oscillator using quadruple-reed harmonic wave
    const leadOsc = ctx.createOscillator();
    leadOsc.setPeriodicWave(getShehnaiReedWave(ctx));

    // Expressive Indian Andolan vibrato (5.1 Hz gentle pitch swell after initial attack)
    const vibrato = ctx.createOscillator();
    const vibratoGain = ctx.createGain();
    vibrato.frequency.value = 5.1;
    vibratoGain.gain.setValueAtTime(0.0, now);
    vibratoGain.gain.linearRampToValueAtTime(2.3, now + 0.45);
    vibrato.connect(vibratoGain);
    vibratoGain.connect(leadOsc.frequency);

    // Parallel Acoustic Wood-Bore & Nasal Shehnai Formant Bank
    const formantSum = ctx.createGain();
    formantSum.gain.value = 1.0;

    const fBody = ctx.createBiquadFilter();
    fBody.type = 'lowpass';
    fBody.frequency.value = 1480;
    const fBodyGain = ctx.createGain();
    fBodyGain.gain.value = 0.42;

    const fWood = ctx.createBiquadFilter();
    fWood.type = 'bandpass';
    fWood.frequency.value = 860;
    fWood.Q.value = 2.5;
    const fWoodGain = ctx.createGain();
    fWoodGain.gain.value = 0.58;

    const fNasal = ctx.createBiquadFilter();
    fNasal.type = 'bandpass';
    fNasal.frequency.value = 1520;
    fNasal.Q.value = 3.1;
    const fNasalGain = ctx.createGain();
    fNasalGain.gain.value = 0.78;

    const fSparkle = ctx.createBiquadFilter();
    fSparkle.type = 'bandpass';
    fSparkle.frequency.value = 2350;
    fSparkle.Q.value = 2.8;
    const fSparkleGain = ctx.createGain();
    fSparkleGain.gain.value = 0.24;

    leadOsc.connect(fBody);
    leadOsc.connect(fWood);
    leadOsc.connect(fNasal);
    leadOsc.connect(fSparkle);

    fBody.connect(fBodyGain);
    fWood.connect(fWoodGain);
    fNasal.connect(fNasalGain);
    fSparkle.connect(fSparkleGain);

    fBodyGain.connect(formantSum);
    fWoodGain.connect(formantSum);
    fNasalGain.connect(formantSum);
    fSparkleGain.connect(formantSum);

    // Final velvet roll-off to avoid digital edge
    const finalLp = ctx.createBiquadFilter();
    finalLp.type = 'lowpass';
    finalLp.frequency.value = 3100;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(volume, now + 0.14);

    // Subtle reed breath puff at phrase start
    const breathSrc = ctx.createBufferSource();
    breathSrc.buffer = createBreathNoiseBuffer(ctx, 0.08);
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.value = 1480;
    breathFilter.Q.value = 2.2;
    const breathGain = ctx.createGain();
    breathGain.gain.value = volume * 0.22;
    breathSrc.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(dryGain);
    breathGain.connect(reverbNode);

    // Program authentic Meend glides + crisp Kan-Swar grace-note ornaments
    let cursor = now;
    const firstFreq = NOTES[sequence[0][0]];
    leadOsc.frequency.setValueAtTime(firstFreq * 0.94, now);

    sequence.forEach(([noteKey, dur, slide, kanKey], idx) => {
      const freq = NOTES[noteKey];
      const glideEnd = cursor + Math.min(slide, dur * 0.45);

      if (idx === 0) {
        leadOsc.frequency.exponentialRampToValueAtTime(freq, cursor + 0.12);
      } else {
        const prevFreq = NOTES[sequence[idx - 1][0]];
        leadOsc.frequency.setValueAtTime(prevFreq, cursor);
        if (kanKey && NOTES[kanKey]) {
          // Quick 55ms Kan-Swar grace flick up before settling smoothly on target note
          const kanTime = cursor + Math.min(0.055, dur * 0.15);
          leadOsc.frequency.exponentialRampToValueAtTime(NOTES[kanKey], kanTime);
          leadOsc.frequency.exponentialRampToValueAtTime(freq, Math.max(kanTime + 0.03, glideEnd + 0.04));
        } else {
          leadOsc.frequency.exponentialRampToValueAtTime(freq, glideEnd);
        }
      }

      // Expressive breath dip between long notes so phrasing feels sung
      if (dur >= 0.85 && idx < sequence.length - 1) {
        env.gain.setValueAtTime(volume, cursor + dur - 0.1);
        env.gain.linearRampToValueAtTime(volume * 0.78, cursor + dur - 0.02);
        env.gain.linearRampToValueAtTime(volume, cursor + dur + 0.04);
      }

      cursor += dur;
    });

    env.gain.setValueAtTime(volume, now + Math.max(0.25, totalDuration - 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, now + totalDuration);

    formantSum.connect(finalLp);
    finalLp.connect(env);
    env.connect(dryGain);
    env.connect(reverbNode);

    const sources = [leadOsc, vibrato, breathSrc];
    const voiceRecord = { sources, env };
    activeVoices.push(voiceRecord);

    leadOsc.onended = () => {
      activeVoices = activeVoices.filter((v) => v !== voiceRecord);
    };

    leadOsc.start(now);
    vibrato.start(now);
    breathSrc.start(now);

    leadOsc.stop(now + totalDuration + 0.08);
    vibrato.stop(now + totalDuration + 0.08);
    breathSrc.stop(now + 0.09);

    return totalDuration;
  }

  function scheduleNextPhrase() {
    if (!enabled) return;
    const seq = PHRASES[phraseIndex % PHRASES.length];
    phraseIndex++;
    const dur = playShehnaiPhrase(seq, 0.095) || 6.0;
    phraseTimer = window.setTimeout(scheduleNextPhrase, (dur + 0.65) * 1000);
  }

  function playCelebrationChime() {
    if (!enabled) return;
    ensureContext();
    playShehnaiPhrase(
      [
        ['Sa', 0.3, 0.07],
        ['Re', 0.32, 0.07],
        ['Ma', 0.34, 0.08],
        ['Pa', 0.42, 0.09, 'Dha'],
        ['SaHigh', 1.05, 0.14, 'ReHigh']
      ],
      0.1
    );
  }

  function toggle() {
    enabled = !enabled;
    if (enabled) {
      ensureContext();
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.exponentialRampToValueAtTime(0.92, now + 0.18);
      }
      startSurDrone();
      scheduleNextPhrase();
    } else {
      stopAllActiveAudio();
    }
    return enabled;
  }

  return {
    toggle,
    playCelebrationChime,
    isEnabled: () => enabled
  };
}
