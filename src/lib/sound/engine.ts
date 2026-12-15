import * as Tone from "tone";
import { chordAt, degreeToMidi, parts, rng, type Score } from "./score";
import type { Preset } from "../genre";
import { encodeWav } from "./wav";

type Transport = ReturnType<typeof Tone.getTransport>;

type Groove = { kick: number[]; snare: number[]; hat: number[]; open: number[]; bass: number[]; kickFloor: number };

const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
const OFFBEATS = [2, 6, 10, 14];

export const GROOVES: Record<Preset, Groove> = {
  synthwave: { kick: [0, 8], snare: [4, 12], hat: EIGHTHS, open: [], bass: EIGHTHS, kickFloor: 0.12 },
  techno: { kick: [0, 4, 8, 12], snare: [4, 12], hat: OFFBEATS, open: [], bass: OFFBEATS, kickFloor: 0.1 },
  house: { kick: [0, 4, 8, 12], snare: [4, 12], hat: EIGHTHS, open: OFFBEATS, bass: OFFBEATS, kickFloor: 0.1 },
  dnb: { kick: [0, 10], snare: [4, 12], hat: Array.from({ length: 16 }, (_, i) => i), open: [], bass: [0, 6, 10], kickFloor: 0.12 },
  chiptune: { kick: [0, 8], snare: [4, 12], hat: EIGHTHS, open: [], bass: [0, 4, 8, 12], kickFloor: 0.1 },
  lofi: { kick: [0, 7, 10], snare: [4, 12], hat: EIGHTHS, open: [], bass: [0, 10], kickFloor: 0.12 },
  jazz: { kick: [0], snare: [6, 14], hat: [0, 3, 4, 7, 8, 11, 12, 15], open: [], bass: [0, 4, 8, 12], kickFloor: 0.2 },
  dreampop: { kick: [0, 6], snare: [8], hat: [0, 4, 8, 12], open: [14], bass: [0, 8], kickFloor: 0.15 },
  ambient: { kick: [], snare: [], hat: [0], open: [], bass: [0], kickFloor: 0.6 },
};

const TIMBRES = {
  arp: { oscillator: { type: "triangle" }, envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.08 } },
  pluck: { oscillator: { type: "sine" }, envelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.1 } },
  keys: { oscillator: { type: "fmsine" }, envelope: { attack: 0.004, decay: 0.3, sustain: 0.05, release: 0.2 } },
  bell: { oscillator: { type: "amsine" }, envelope: { attack: 0.001, decay: 0.5, sustain: 0, release: 0.4 } },
} as const;

const CHIME = [0, 4, 7];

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

  const clickFilter = keep(new Tone.Filter({ frequency: 3500, type: "bandpass", Q: 4 }));
  const click = keep(
    new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.012, sustain: 0 }, volume: soft ? -20 : -16 }),
  );
  click.connect(clickFilter);
  out(clickFilter, 0.05);

  return { kick, snare, hat, bass, pad, padFilter, lead, arp, bell, click };
}

function softClip(x: number) {
  const v = Math.abs(x * 2);
  return Math.sign(x) * (v < 0.8 ? v : 0.8 + 0.2 * Math.tanh((v - 0.8) / 0.2));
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
  const trim = keep(new Tone.Gain(score.makeup));
  master.connect(comp);
  comp.connect(trim);
  const headroom = keep(new Tone.Gain(0.5));
  const clipper = keep(new Tone.WaveShaper(softClip, 4096));
  trim.connect(limiter);
  limiter.connect(headroom);
  headroom.connect(clipper);
  clipper.toDestination();
  const meter = keep(new Tone.Meter({ channelCount: 2, smoothing: 0.55 }));
  clipper.connect(meter);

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
  const voice = score.voicesByLanguage[0]?.voice;
  if (voice && score.preset !== "chiptune") kit.arp.set(TIMBRES[voice]);

  const groove = GROOVES[score.preset];
  const padOpen = kit.padFilter.frequency.value as number;
  const stepSeconds = score.barSeconds / 8;
  const perBar = score.beatsPerBar * 4;
  const sixteenth = score.barSeconds / perBar;
  const ticksPerStep = Tone.Time("16n").toTicks();
  const total = score.bars * perBar;
  const draw = hooks.draw ? Tone.getDraw() : null;

  transport.bpm.value = score.bpm;
  transport.swing = score.swing;
  transport.swingSubdivision = "16n";

  const id = transport.scheduleRepeat((time) => {
    const index = Math.floor(transport.getTicksAtTime(time) / ticksPerStep + 0.1);
    if (index >= total) return;
    const bar = Math.floor(index / perBar);
    const inBar = index % perBar;
    const at = index % 16;
    const step = perBar === 16 ? (inBar % 2 ? -1 : inBar / 2) : inBar;
    const day = Math.min(7, Math.floor((inBar * 8) / perBar));
    const e = score.energy[bar] ?? 0;
    const hit = score.hits[bar]?.[day] ?? 0;
    const future = score.future[bar];
    const chord = chordAt(score, bar);
    const roll = rng(score.seed + index * 7919);
    const section = score.sections[score.sectionOf[bar]];
    const play = parts(section.role, e, bar - section.startBar, section.endBar - section.startBar);
    const motif = section.motif;
    const report = () => {
      if (!hooks.onStep || step < 0) return;
      if (draw) draw.schedule(() => hooks.onStep!(bar, step), time);
      else hooks.onStep(bar, step);
    };

    if (inBar === 0) kit.padFilter.frequency.setValueAtTime(play.closed ? padOpen * 0.35 : padOpen, time);
    if (step === 0 && bar % 2 === 0) {
      const velocity = future ? 0.25 : play.closed ? 0.25 + e * 0.2 : section.role === "drop" ? 0.85 : 0.35 + e * 0.45;
      if (score.preset !== "chiptune") {
        const voiced = score.voices > 3 ? [...chord, chord[0] + 12] : chord;
        kit.pad.triggerAttackRelease(voiced.map(hz), score.barSeconds * 1.9, time, velocity);
      }
    }
    if (score.preset === "chiptune" && step >= 0 && !future && e > 0.05) {
      kit.pad.triggerAttackRelease(hz(chord[step % chord.length] + 12), stepSeconds * 0.8, time, 0.4 + e * 0.4);
    }

    if (future) return report();

    if (play.kick && e > groove.kickFloor && groove.kick.includes(at)) {
      kit.kick.triggerAttackRelease(hz(score.rootMidi - 12), "8n", time, 0.7 + e * 0.3);
    }
    const slot = perBar / 8;
    if (inBar % slot === 0 && day < 7 && hit > 0 && section.role !== "outro") {
      kit.click.triggerAttackRelease(0.012, time, Math.min(1, 0.3 + hit * 0.5));
    }
    if (score.stutter[score.sectionOf[bar]] && bar % 4 === 3 && inBar >= perBar - 2) {
      for (let k = 0; k < 3; k++) kit.snare.triggerAttackRelease(sixteenth / 4, time + (k * sixteenth) / 3, 0.25 + k * 0.1);
    } else if (play.roll && inBar >= perBar / 2) {
      kit.snare.triggerAttackRelease(sixteenth * 0.8, time, 0.2 + (inBar / perBar) * 0.7);
    } else if (play.snare && e > 0.3 && groove.snare.includes(at)) {
      kit.snare.triggerAttackRelease(sixteenth * 1.6, time, 0.5 + e * 0.5);
    }
    if (play.hat && hit > 0 && (groove.hat.includes(at) || groove.open.includes(at))) {
      const open = groove.open.includes(at);
      kit.hat.triggerAttackRelease(sixteenth * (open ? 2 : 1), time, Math.min(1, hit * (0.35 + e * 0.6) * (open ? 1.5 : 1)));
      if (roll() < score.glitch * 0.4) {
        kit.hat.triggerAttackRelease(sixteenth * 0.5, time + sixteenth / 2, hit * 0.4);
      }
    }
    if (play.bass && e > 0.06 && groove.bass.includes(at)) {
      const root = score.progression[Math.floor(bar / 2) % score.progression.length];
      const note = degreeToMidi(score, root) + (at === 14 && roll() < 0.3 ? 12 : 0);
      kit.bass.triggerAttackRelease(hz(note), sixteenth * 1.8, time, 0.55 + e * 0.4);
    }
    if (step >= 0 && play.arp && layer(1) > 0 && step % 2 === 1) {
      kit.arp.triggerAttackRelease(hz(chord[(step + bar) % chord.length] + 12), stepSeconds * 0.5, time, (0.3 + e * 0.4) * layer(1));
    }
    if (step >= 0 && play.lead && motif[step] >= 0) {
      const root = score.progression[Math.floor(bar / 2) % score.progression.length];
      const note = degreeToMidi(score, motif[step] + root, 1);
      kit.lead.triggerAttackRelease(hz(note), stepSeconds * 0.9, time, play.leadVelocity);
      if (play.double && step % 2 === 0) kit.arp.triggerAttackRelease(hz(note + 12), stepSeconds * 0.6, time, play.leadVelocity * 0.6);
    }
    const chime = bar === score.streakBar && step >= 0 && step < CHIME.length;
    if (chime) kit.bell.triggerAttackRelease(hz(score.rootMidi + 24 + CHIME[step]), score.barSeconds, time, 0.5);
    if (!chime && bar !== score.streakBar && play.bell && layer(2) > 0 && (step === 0 || step === 4)) {
      const degree = motif[7 - step] >= 0 ? motif[7 - step] : 0;
      kit.bell.triggerAttackRelease(hz(degreeToMidi(score, degree, 2)), score.barSeconds, time, 0.3 * layer(2));
    }

    report();
  }, "16n", 0);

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
