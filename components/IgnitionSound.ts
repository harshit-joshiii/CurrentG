"use client";

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    return null;
  }

  if (!sharedAudioContext || sharedAudioContext.state === "closed") {
    sharedAudioContext = new AudioCtx();
  }

  return sharedAudioContext;
}

/**
 * Synthesizes a short (~1.2s) supercar-to-EV ignition rumble and
 * high-tech electric power-up chime using the Web Audio API.
 */
export function playIgnitionSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }

    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const duration = 1.2;

    // Master output bus with gentle headroom
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.75, now + 0.04);
    masterGain.gain.setValueAtTime(0.72, now + 0.92);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    masterGain.connect(ctx.destination);

    // 1. Deep supercar low-end ignition rumble (0.0s - 0.85s)
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = "lowpass";
    rumbleFilter.frequency.setValueAtTime(140, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    rumbleFilter.frequency.exponentialRampToValueAtTime(150, now + 0.85);
    rumbleFilter.Q.setValueAtTime(3.2, now);

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, now);
    rumbleGain.gain.linearRampToValueAtTime(0.45, now + 0.06);
    rumbleGain.gain.exponentialRampToValueAtTime(0.28, now + 0.35);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(masterGain);

    const sawOsc = ctx.createOscillator();
    sawOsc.type = "sawtooth";
    sawOsc.frequency.setValueAtTime(44, now);
    sawOsc.frequency.exponentialRampToValueAtTime(98, now + 0.24);
    sawOsc.frequency.exponentialRampToValueAtTime(56, now + 0.85);
    sawOsc.connect(rumbleFilter);

    const subOsc = ctx.createOscillator();
    subOsc.type = "triangle";
    subOsc.frequency.setValueAtTime(36, now);
    subOsc.frequency.exponentialRampToValueAtTime(66, now + 0.26);
    subOsc.frequency.exponentialRampToValueAtTime(42, now + 0.85);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.5, now + 0.07);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    subOsc.connect(subGain);
    subGain.connect(masterGain);

    // Ignition transient noise burst for mechanical bite
    const noiseLength = Math.floor(ctx.sampleRate * 0.28);
    const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) {
      noiseData[i] = (Math.random() * 2 - 1) * (1 - i / noiseLength);
    }
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(220, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(680, now + 0.22);
    noiseFilter.Q.setValueAtTime(1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.22, now + 0.025);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    // 2. EV electric turbine power-up sweep (0.14s - 1.05s)
    const evOsc = ctx.createOscillator();
    evOsc.type = "sine";
    evOsc.frequency.setValueAtTime(210, now + 0.14);
    evOsc.frequency.exponentialRampToValueAtTime(920, now + 0.72);
    evOsc.frequency.exponentialRampToValueAtTime(1320, now + 1.02);

    const evGain = ctx.createGain();
    evGain.gain.setValueAtTime(0.0001, now + 0.14);
    evGain.gain.linearRampToValueAtTime(0.11, now + 0.45);
    evGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.06);
    evOsc.connect(evGain);
    evGain.connect(masterGain);

    // 3. High-tech electric confirmation chime (0.58s - 1.2s)
    const chimeNotes = [
      { freq: 1046.5, start: 0.58, peak: 0.11 }, // C6
      { freq: 1567.98, start: 0.64, peak: 0.09 }, // G6
      { freq: 2093.0, start: 0.7, peak: 0.05 }, // C7
    ];

    for (const note of chimeNotes) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.linearRampToValueAtTime(note.peak, now + note.start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + note.start);
      osc.stop(now + duration + 0.02);
    }

    sawOsc.start(now);
    subOsc.start(now);
    noiseSource.start(now);
    evOsc.start(now + 0.14);

    sawOsc.stop(now + 0.9);
    subOsc.stop(now + 0.92);
    noiseSource.stop(now + 0.3);
    evOsc.stop(now + 1.08);
  } catch {
    // Gracefully ignore Web Audio API restrictions or unsupported browsers
  }
}
