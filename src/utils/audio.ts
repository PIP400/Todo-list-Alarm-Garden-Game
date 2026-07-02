/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

let audioCtx: AudioContext | null = null;
let activeAlarmSource: { oscs: OscillatorNode[]; gains: GainNode[]; timer?: any } | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTickSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(1200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.05);

  gain.gain.setValueAtTime(0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + 0.05);
}

export function playDojoBong() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = "sine";
  osc1.frequency.setValueAtTime(180, ctx.currentTime);
  osc1.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.8);

  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(270, ctx.currentTime);
  osc2.frequency.linearRampToValueAtTime(220, ctx.currentTime + 0.6);

  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);

  osc1.start();
  osc2.start();
  osc1.stop(ctx.currentTime + 1.2);
  osc2.stop(ctx.currentTime + 1.2);
}

/**
 * Plays an ongoing alarm sound sequence based on selected preset
 */
export function startAlarmSound(style: string) {
  stopAlarmSound(); // Safety stop

  const ctx = getAudioContext();
  if (!ctx) return;

  const oscs: OscillatorNode[] = [];
  const gains: GainNode[] = [];

  const triggerBeep = () => {
    const now = ctx.currentTime;

    if (style === "digital") {
      // Classic digital alarm "beep-beep-beep-beep"
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(2048, now);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.setValueAtTime(0.0, now + 0.12);
      gain.gain.setValueAtTime(0.15, now + 0.18);
      gain.gain.setValueAtTime(0.0, now + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.55);
    } else if (style === "retro") {
      // 8-bit chip alarm sweeping up and down
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.15);
      osc.frequency.linearRampToValueAtTime(440, now + 0.3);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.45);
    } else if (style === "zen") {
      // Warm, relaxing Buddhist temple bell chime
      const oscBase = ctx.createOscillator();
      const oscHarmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      oscBase.type = "sine";
      oscBase.frequency.setValueAtTime(220, now); // A3
      oscBase.frequency.exponentialRampToValueAtTime(110, now + 1.8);

      oscHarmonic.type = "sine";
      oscHarmonic.frequency.setValueAtTime(330, now); // E4 (Fifth)
      oscHarmonic.frequency.exponentialRampToValueAtTime(220, now + 1.5);

      gain.gain.setValueAtTime(0.0, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

      oscBase.connect(gain);
      oscHarmonic.connect(gain);
      gain.connect(ctx.destination);

      oscBase.start(now);
      oscHarmonic.start(now);
      oscBase.stop(now + 1.9);
      oscHarmonic.stop(now + 1.9);
    } else if (style === "melodic") {
      // Joyful ringing chime chord
      const freqs = [349.23, 440.00, 523.25, 659.25]; // F major 7 notes (F4, A4, C5, E5)
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.0, now);
        gain.gain.linearRampToValueAtTime(0.1, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.9);
      });
    } else {
      // "heavy" - Intense, high-energy retro synth siren
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.5);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.5);
    }
  };

  // Initial trigger
  triggerBeep();

  // Create an interval timer to loop the sounds
  const intervalMs = style === "zen" ? 2200 : style === "melodic" ? 1200 : 700;
  const timer = setInterval(triggerBeep, intervalMs);

  activeAlarmSource = { oscs, gains, timer };
}

export function stopAlarmSound() {
  if (activeAlarmSource) {
    if (activeAlarmSource.timer) {
      clearInterval(activeAlarmSource.timer);
    }
    activeAlarmSource.oscs.forEach((osc) => {
      try {
        osc.stop();
      } catch (err) {}
    });
    activeAlarmSource = null;
  }
}
