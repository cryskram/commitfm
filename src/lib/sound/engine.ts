import * as Tone from "tone";
import { chordAt, degreeToMidi, rng, type Score } from "./score";
import type { Preset } from "../genre";
import { encodeWav } from "./wav";

type Transport = ReturnType<typeof Tone.getTransport>;

type Pattern = { kick: number[]; snare: number[]; bass: number[]; kickFloor: number };

const PATTERNS: Record<Preset, Pattern> = {
  synthwave: { kick: [0, 4], snare: [2, 6], bass: [0, 1, 2, 3, 4, 5, 6, 7], kickFloor: 0.12 },
  techno: { kick: [0, 2, 4, 6], snare: [2, 6], bass: [1, 3, 5, 7], kickFloor: 0.1 },
  house: { kick: [0, 2, 4, 6], snare: [2, 6], bass: [1, 3, 5, 7], kickFloor: 0.1 },
  dnb: { kick: [0, 5], snare: [2, 6], bass: [0, 3, 5], kickFloor: 0.12 },
  chiptune: { kick: [0, 4], snare: [2, 6], bass: [0, 2, 4, 6], kickFloor: 0.1 },
  lofi: { kick: [0, 5], snare: [4], bass: [0, 6], kickFloor: 0.12 },
  jazz: { kick: [0], snare: [4], bass: [0, 2, 4, 6], kickFloor: 0.2 },
  dreampop: { kick: [0, 3], snare: [4], bass: [0, 4], kickFloor: 0.15 },
  ambient: { kick: [0], snare: [], bass: [0], kickFloor: 0.6 },
};

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function instruments(preset: Preset, dry: Tone.ToneAudioNode, send: Tone.ToneAudioNode, keep: <T extends Tone.ToneAudioNode>(n: T) => T) {
  const out = (node: Tone.ToneAudioNode, sendLevel: number) => {
    node.connect(dry);
    const g = keep(new Tone.Gain(sendLevel));
    node.connect(g);
    g.connect(send);
    return node;
  };

  const chip = preset === "chiptune";
  const soft = preset === "lofi" || preset === "jazz" || preset === "dreampop" || preset === "ambient";

  const kick = keep(
    new Tone.MembraneSynth({
      pitchDecay: chip ? 0.02 : 0.05,
      octaves: chip ? 4 : 6,
      oscillator: { type: chip ? "square" : "sine" },
      envelope: { attack: 0.001, decay: soft ? 0.3 : 0.45, sustain: 0, release: 0.1 },
      volume: soft ? -8 : -3,
    }),
  );
  out(kick, 0.05);

  const snareFilter = keep(new Tone.Filter(soft ? 900 : 1600, preset === "house" || preset === "techno" ? "bandpass" : "highpass"));
  const snare = keep(
    new Tone.NoiseSynth({
      noise: { type: soft ? "pink" : "white" },
      envelope: { attack: 0.001, decay: soft ? 0.12 : 0.18, sustain: 0 },
      volume: soft ? -16 : -10,
    }),
  );
  snare.connect(snareFilter);
  out(snareFilter, 0.25);

  const hatFilter = keep(new Tone.Filter(soft ? 5000 : 7500, "highpass"));
  const hat = keep(
    new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: soft ? 0.05 : 0.03, sustain: 0 },
      volume: soft ? -24 : -19,
    }),
  );
  hat.connect(hatFilter);
  out(hatFilter, 0.1);

  const bass = keep(
    new Tone.MonoSynth({
      oscillator: { type: chip ? "square" : preset === "dnb" ? "fatsawtooth" : soft ? "triangle" : "sawtooth" },
      filter: { Q: 2, type: "lowpass", rolloff: -24 },
      filterEnvelope: { attack: 0.005, decay: 0.2, sustain: 0.3, release: 0.2, baseFrequency: soft ? 120 : 80, octaves: soft ? 2 : 3.2 },
      envelope: { attack: 0.005, decay: 0.2, sustain: 0.6, release: 0.12 },
      volume: chip ? -16 : -10,
    }),
  );
  out(bass, 0.05);

  const padFilter = keep(new Tone.Filter(soft ? 1400 : 2200, "lowpass"));
  const pad =
    preset === "lofi" || preset === "jazz"
      ? keep(
          new Tone.PolySynth(Tone.FMSynth, {
            harmonicity: 3,
            modulationIndex: 8,
            envelope: { attack: 0.01, decay: 1.4, sustain: 0.25, release: 1.4 },
            modulationEnvelope: { attack: 0.01, decay: 0.6, sustain: 0.1, release: 0.6 },
            volume: -15,
          }),
        )
      : keep(
          new Tone.PolySynth(Tone.Synth, {
            oscillator: chip ? { type: "square" } : { type: "fatsawtooth", count: 3, spread: 24 },
            envelope: chip
              ? { attack: 0.005, decay: 0.1, sustain: 0.2, release: 0.05 }
              : { attack: preset === "ambient" ? 1.6 : 0.5, decay: 0.4, sustain: 0.7, release: 1.8 },
            volume: chip ? -22 : -21,
          }),
        );
  pad.connect(padFilter);
  out(padFilter, 0.45);

  const lead = keep(
    preset === "lofi" || preset === "jazz" || preset === "ambient"
      ? new Tone.FMSynth({
          harmonicity: 2,
          modulationIndex: 3,
          envelope: { attack: 0.01, decay: 0.5, sustain: 0.2, release: 0.8 },
          volume: -16,
        })
      : new Tone.Synth({
          oscillator: { type: chip ? "square" : "sawtooth" },
          envelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.3 },
          portamento: preset === "synthwave" ? 0.03 : 0,
          volume: chip ? -20 : -19,
        }),
  );
  const leadFilter = keep(new Tone.Filter(chip ? 6000 : 3200, "lowpass"));
  lead.connect(leadFilter);
  out(leadFilter, 0.35);

  const arp = keep(
    new Tone.Synth({
      oscillator: { type: chip ? "pulse" : "triangle" },
      envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.08 },
      volume: -18,
    }),
  );
  out(arp, 0.3);

  const bell = keep(
    new Tone.FMSynth({
      harmonicity: 5.07,
      modulationIndex: 12,
      envelope: { attack: 0.001, decay: 1.2, sustain: 0, release: 1.2 },
      modulationEnvelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.4 },
      volume: -24,
    }),
  );
  out(bell, 0.5);

  return { kick, snare, hat, bass, pad, lead, arp, bell };
}

export function wire(
  score: Score,
  transport: Transport,
  hooks: { onStep?: (bar: number, step: number) => void; onEnd?: () => void; draw?: boolean } = {},
) {
  const nodes: Tone.ToneAudioNode[] = [];
  const keep = <T extends Tone.ToneAudioNode>(n: T) => {
    nodes.push(n);
    return n;
  };

  const master = keep(new Tone.Gain(1));
  const limiter = keep(new Tone.Limiter(-1));
  const comp = keep(new Tone.Compressor({ threshold: -20, ratio: 3, attack: 0.01, release: 0.2 }));
  master.connect(comp);
  comp.connect(limiter);
  limiter.toDestination();
  const meter = keep(new Tone.Meter({ channelCount: 2, smoothing: 0.55 }));
  limiter.connect(meter);

  const reverb = keep(new Tone.Reverb({ decay: score.reverbDecay, preDelay: 0.02, wet: 1 }));
  const reverbReturn = keep(new Tone.Gain(score.reverbWet));
  reverb.connect(reverbReturn);
  reverbReturn.connect(master);

  const glitchBus = keep(new Tone.Gain(1));
  const glitchDry = keep(new Tone.Gain(1 - score.glitch * 0.5));
  const crushed = keep(new Tone.Distortion({ distortion: 0.8, wet: 1 }));
  const crushedLevel = keep(new Tone.Gain(score.glitch * 0.35));
  glitchBus.connect(glitchDry);
  glitchDry.connect(master);
  glitchBus.connect(crushed);
  crushed.connect(crushedLevel);
  crushedLevel.connect(master);

  const kit = instruments(score.preset, glitchBus, reverb, keep);
  const layer = (i: number) => score.layers[i]?.gain ?? 0;
  kit.arp.volume.value += Tone.gainToDb(Math.max(layer(1), 0.001));
  kit.bell.volume.value += Tone.gainToDb(Math.max(layer(2), 0.001));

  const pattern = PATTERNS[score.preset];
  const stepSeconds = score.barSeconds / 8;
  const ticksPerStep = Tone.Time(score.stepNote).toTicks();
  const total = score.bars * 8;
  const draw = hooks.draw ? Tone.getDraw() : null;

  transport.bpm.value = score.bpm;
  transport.swing = score.swing;
  transport.swingSubdivision = score.stepNote;

  const id = transport.scheduleRepeat((time) => {
    const index = Math.round(transport.getTicksAtTime(time) / ticksPerStep);
    if (index >= total) return;
    const bar = Math.floor(index / 8);
    const step = index % 8;
    const e = score.energy[bar] ?? 0;
    const hit = score.hits[bar]?.[step] ?? 0;
    const future = score.future[bar];
    const chord = chordAt(score, bar);
    const roll = rng(score.seed + index * 7919);

    if (step === 0 && bar % 2 === 0) {
      const velocity = future ? 0.25 : 0.35 + e * 0.45;
      if (score.preset !== "chiptune") {
        const voiced = score.voices > 3 ? [...chord, chord[0] + 12] : chord;
        kit.pad.triggerAttackRelease(voiced.map(hz), score.barSeconds * 1.9, time, velocity);
      }
    }
    if (score.preset === "chiptune" && !future && e > 0.05) {
      kit.pad.triggerAttackRelease(hz(chord[step % chord.length] + 12), stepSeconds * 0.8, time, 0.4 + e * 0.4);
    }

    if (future) {
      if (draw && hooks.onStep) draw.schedule(() => hooks.onStep!(bar, step), time);
      return;
    }

    if (e > pattern.kickFloor && pattern.kick.includes(step)) {
      kit.kick.triggerAttackRelease(hz(score.rootMidi - 12), "8n", time, 0.7 + e * 0.3);
    }
    if (e > 0.3 && pattern.snare.includes(step)) {
      kit.snare.triggerAttackRelease(stepSeconds * 0.8, time, 0.5 + e * 0.5);
    }
    if (hit > 0) {
      kit.hat.triggerAttackRelease(stepSeconds * 0.5, time, hit * (0.35 + e * 0.6));
      if (roll() < score.glitch * 0.4) {
        kit.hat.triggerAttackRelease(stepSeconds * 0.25, time + stepSeconds / 2, hit * 0.4);
      }
    }
    if (e > 0.06 && pattern.bass.includes(step)) {
      const root = score.progression[Math.floor(bar / 2) % score.progression.length];
      const note = degreeToMidi(score, root) + (step === 7 && roll() < 0.3 ? 12 : 0);
      kit.bass.triggerAttackRelease(hz(note), stepSeconds * 0.9, time, 0.55 + e * 0.4);
    }
    if (e > 0.4 && layer(1) > 0 && step % 2 === 1) {
      kit.arp.triggerAttackRelease(hz(chord[(step + bar) % chord.length] + 12), stepSeconds * 0.5, time, 0.3 + e * 0.4);
    }
    if (e > 0.55) {
      const degree = score.motif[step];
      if (degree >= 0) {
        const root = score.progression[Math.floor(bar / 2) % score.progression.length];
        kit.lead.triggerAttackRelease(hz(degreeToMidi(score, degree + root, 1)), stepSeconds * 0.9, time, 0.45 + e * 0.4);
      }
    }
    if (e > 0.7 && layer(2) > 0 && (step === 0 || step === 4)) {
      const degree = score.motif[7 - step] >= 0 ? score.motif[7 - step] : 0;
      kit.bell.triggerAttackRelease(hz(degreeToMidi(score, degree, 2)), score.barSeconds, time, 0.3);
    }

    if (draw && hooks.onStep) draw.schedule(() => hooks.onStep!(bar, step), time);
  }, score.stepNote, 0);

  const end = score.bars * score.barSeconds;
  const fadeId = transport.scheduleOnce((time) => {
    master.gain.cancelScheduledValues(time);
    master.gain.setValueAtTime(master.gain.value, time);
    master.gain.linearRampToValueAtTime(0.0001, time + 3.5);
  }, Math.max(0, end - 0.5));
  const endId = transport.scheduleOnce((time) => {
    if (hooks.onEnd) {
      if (draw) draw.schedule(hooks.onEnd, time);
      else hooks.onEnd();
    }
  }, end + 3.5);

  return {
    ready: reverb.ready,
    master,
    meter,
    dispose() {
      transport.clear(id);
      transport.clear(fadeId);
      transport.clear(endId);
      nodes.forEach((n) => n.dispose());
    },
  };
}

export function unlockAudio() {
  return Tone.start();
}

export class Player {
  private rig: ReturnType<typeof wire> | null = null;
  private score: Score | null = null;

  async load(score: Score, hooks: { onStep: (bar: number, step: number) => void; onEnd: () => void }) {
    await Tone.start();
    this.unload();
    const transport = Tone.getTransport();
    transport.stop();
    transport.cancel();
    transport.position = 0;
    this.score = score;
    this.rig = wire(score, transport, { ...hooks, draw: true });
    await this.rig.ready;
  }

  play(fromSeconds?: number) {
    const transport = Tone.getTransport();
    if (fromSeconds !== undefined) transport.seconds = fromSeconds;
    if (this.rig) {
      this.rig.master.gain.cancelScheduledValues(Tone.now());
      this.rig.master.gain.setValueAtTime(1, Tone.now());
    }
    transport.start("+0.05");
  }

  pause() {
    Tone.getTransport().pause();
  }

  seek(seconds: number) {
    const transport = Tone.getTransport();
    transport.seconds = Math.max(0, Math.min(seconds, this.score ? this.score.duration : seconds));
  }

  get seconds() {
    return Tone.getTransport().seconds;
  }

  levels(): [number, number] {
    const value = this.rig?.meter.getValue();
    const norm = (db: number) => (Number.isFinite(db) ? Math.min(1, Math.max(0, (db + 36) / 36)) : 0);
    if (Array.isArray(value)) return [norm(value[0]), norm(value[1] ?? value[0])];
    if (typeof value === "number") return [norm(value), norm(value)];
    return [0, 0];
  }

  get state() {
    return Tone.getTransport().state;
  }

  unload() {
    const transport = Tone.getTransport();
    transport.stop();
    this.rig?.dispose();
    this.rig = null;
    transport.cancel();
  }
}

export async function renderWav(score: Score) {
  const buffer = await Tone.Offline(async ({ transport }) => {
    const rig = wire(score, transport);
    await rig.ready;
    transport.start(0);
  }, score.duration, 1, 32000);
  const audio = buffer.get();
  if (!audio) throw new Error("Render produced no audio");
  return encodeWav(audio);
}
