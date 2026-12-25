'use client';

import { daylight, door, game, pause, replay, view, onGameEvent } from '../game/run';
import { settings } from './settings';

const MASTER = 0.7;
const WALK = 2.6;
const SEE = 10;
const WHISPER_GAP = 2.5;
const FILES = [
  'fog-wind-loop.mp3',
  'street-night-traffic.mp3',
  'footsteps-stone.mp3',
  'therapist-door-chime.mp3',
  'ui-click.mp3',
  'reveal-confirm.ogg',
  'replay-birds.mp3',
  'whisper-1.ogg',
  'whisper-2.ogg',
  'whisper-3.ogg',
  'whisper-4.ogg',
];
/** The music button. A slow piece made of plain tones, so there is no file to load. */
export const music = { on: true };
export function toggleMusic(): void {
  music.on = !music.on;
  try { localStorage.setItem('everyoneslooking:music', music.on ? 'on' : 'off'); } catch { /* private window */ }
}
const BAR = 4.4; // seconds
const CHORDS = [[110, 164.8, 261.6, 329.6], [87.3, 174.6, 220, 329.6], [130.8, 196, 246.9, 329.6], [98, 146.8, 246.9, 293.7]];
/** The menu has its own tune: a small music box in three, brighter than the street. Notes per eighth, 0 is a rest. */
const MENU_BAR = 2.1; // seconds
const MENU: [number, number[]][] = [
  [130.8, [523.3, 659.3, 784, 1046.5, 784, 659.3]], [110, [440, 523.3, 659.3, 880, 659.3, 523.3]],
  [174.6, [698.5, 880, 1046.5, 880, 0, 698.5]], [196, [587.3, 784, 987.8, 784, 587.3, 0]],
  [130.8, [784, 0, 1046.5, 1318.5, 1046.5, 784]], [164.8, [659.3, 784, 987.8, 0, 784, 659.3]],
  [174.6, [880, 1046.5, 0, 880, 698.5, 0]], [196, [784, 0, 587.3, 659.3, 0, 0]],
];
const GOOD_NOTES = [392, 494, 587];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Native Web Audio. Starts on the first key or pointer press; missing files stay silent. Returns cleanup. */
export function startSound(): () => void {
  const AC = typeof window === 'undefined' ? undefined : window.AudioContext;
  if (!AC) return () => {};
  try { music.on = localStorage.getItem('everyoneslooking:music') !== 'off'; } catch { /* private window */ }

  let ctx: AudioContext | null = null;
  let out: {
    master: GainNode;
    bus: GainNode; // wind, traffic, whispers, heartbeat: ducked on reveal
    sfx: GainNode;
    foot: GainNode;
    footSrc: AudioBufferSourceNode | null;
    birds: GainNode;
    tune: GainNode;
    menu: GainNode; // the music box, only on the menu
    air: GainNode; // everything the fear makes louder, quiet by daylight
  } | null = null;
  const buffers = new Map<string, AudioBuffer>();
  const near = new Set<number>();
  const unsubs: (() => void)[] = [];
  let raf = 0;
  let muted = false;
  let closed = false;
  let lastWhisper = -Infinity;
  let lastPhase = game.phase;
  let lastClip = 0;
  let goods = 0;
  let nextBeat = 0;
  let nextBar = 0;
  let bar = 0;
  let menuBar = 0;
  let onMenu = false;

  const load = async (c: AudioContext, name: string) => {
    try {
      const res = await fetch(`/sounds/${name}`);
      if (!res.ok) return;
      buffers.set(name, await c.decodeAudioData(await res.arrayBuffer()));
    } catch {
      // Missing or undecodable: this file stays silent.
    }
  };

  const play = (name: string, gain: number, to: AudioNode, pan = 0) => {
    const buf = buffers.get(name);
    if (!ctx || !buf) return;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buf;
    g.gain.value = gain;
    src.connect(g);
    if (pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p);
      p.connect(to);
    } else {
      g.connect(to);
    }
    src.start();
  };

  const loop = (name: string, gain: number, to: AudioNode) => {
    const buf = buffers.get(name);
    if (!ctx || !buf) return null;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    g.gain.value = gain;
    src.connect(g);
    g.connect(to);
    src.start();
    return { src, g };
  };

  // Soft synth note at an absolute audio time.
  const tone = (freq: number, dur: number, gain: number, to: AudioNode, t: number, type: OscillatorType = 'sine') => {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(to);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  const duck = () => {
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const b = out.bus.gain;
    b.cancelScheduledValues(t);
    b.setValueAtTime(b.value, t);
    b.linearRampToValueAtTime(0.2, t + 0.15);
    b.setValueAtTime(0.2, t + 1.2);
    b.linearRampToValueAtTime(1, t + 2);
  };

  const frame = () => {
    if (closed) return;
    raf = requestAnimationFrame(frame);
    const p = view.player;
    const ph = pause.on ? 'title' : game.phase;
    const day = !pause.on && daylight();
    const page = ph === 'title' || ph === 'results'; // a full page covers the street, so the street is silent
    const clip = replay.index * 2 + (replay.felt ? 0 : 1);
    if ((ph === 'replay' || day) && out && (ph !== lastPhase || clip !== lastClip)) play('ui-click.mp3', 0.4, out.sfx);
    lastClip = clip;
    if (ph === 'street' && lastPhase !== 'street' && lastPhase !== 'stay' && lastPhase !== 'therapist') {
      goods = 0;
      if (out) play('ui-click.mp3', 0.5, out.sfx);
    }
    lastPhase = ph;
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    const menu = ph === 'title' && door.intro < 0 && !door.open;
    if (menu !== onMenu) { onMenu = menu; nextBar = now + (menu ? 0.1 : 0.6); menuBar = 0; }
    out.tune.gain.setTargetAtTime(music.on && !menu ? (page || day ? 1 : 0.55) * settings.music : 0, now, 0.25);
    out.menu.gain.setTargetAtTime(music.on && menu ? settings.music : 0, now, 0.15);
    if (now >= nextBar && menu) {
      const [bass, notes] = MENU[menuBar++ % MENU.length], at = now + 0.03, eighth = MENU_BAR / 6;
      tone(bass, 0.9, 0.16, out.menu, at, 'triangle');
      for (const beat of [2, 4]) for (const n of [2, 3]) tone(bass * n, 0.35, 0.035, out.menu, at + beat * eighth, 'triangle');
      notes.forEach((f, i) => { if (f) { tone(f, 0.8, 0.075, out!.menu, at + i * eighth, 'triangle'); tone(f * 2, 0.4, 0.018, out!.menu, at + i * eighth); } });
      nextBar = at - 0.03 + MENU_BAR;
    } else if (now >= nextBar) {
      const chord = CHORDS[bar % 4], at = Math.max(now, nextBar) + 0.05;
      chord.forEach((f, i) => tone(f, BAR * 1.15, i ? 0.035 : 0.07, out!.tune, at + i * 0.05));
      [3, 2, 1, 2, 3, 1].forEach((n, i) => { if ((bar + i * 2) % 5) tone(chord[n] * 2, 0.9, 0.028, out!.tune, at + (i * BAR) / 6); });
      nextBar = at - 0.05 + BAR;
      bar += 1;
    }
    out.sfx.gain.setTargetAtTime(settings.sound, now, 0.05);
    out.birds.gain.setTargetAtTime(ph === 'replay' && day ? 0.5 : 0, now, 0.15);
    out.air.gain.setTargetAtTime((page ? 0 : day ? 0.1 : 1) * settings.sound, now, page ? 0.12 : 0.4);

    const footTarget = ph === 'street' || ph === 'replay' ? clamp(p.speed / WALK, 0, 1) * 0.5 : 0;
    out.foot.gain.setTargetAtTime(footTarget, now, 0.05);
    if (out.footSrc) out.footSrc.playbackRate.value = game.player.running ? 1.6 : 1;

    if (page) near.clear();
    for (let i = 0; !page && i < game.ghosts.length; i++) {
      const g = game.ghosts[i];
      const d = Math.hypot(g.x - game.player.x, g.z - game.player.z);
      if (d > SEE * 1.5) near.delete(i);
      else if (d < SEE && !near.has(i) && g.mode !== 'human') {
        near.add(i);
        if (now - lastWhisper >= WHISPER_GAP) {
          lastWhisper = now;
          const n = 1 + Math.floor(Math.random() * 4);
          play(`whisper-${n}.ogg`, 0.5, out.bus, (g.x - game.player.x) / SEE);
        }
      }
    }

    if (day || page || game.anxiety < 30) {
      nextBeat = now;
    } else if (now >= nextBeat) {
      const bpm = 60 + ((game.anxiety - 30) / 70) * 80;
      tone(55, 0.12, 0.5, out.bus, now);
      tone(55, 0.1, 0.35, out.bus, now + 0.16);
      nextBeat = now + 60 / bpm;
    }
  };

  const start = async () => {
    const c = new AC();
    ctx = c;
    const master = c.createGain();
    master.gain.value = muted ? 0 : MASTER;
    master.connect(c.destination);
    const bus = c.createGain();
    const air = c.createGain();
    air.gain.value = 0;
    bus.connect(air);
    air.connect(master);
    const tune = c.createGain();
    tune.gain.value = 0;
    tune.connect(master);
    const sfx = c.createGain();
    sfx.connect(master);
    const menu = c.createGain();
    menu.gain.value = 0;
    menu.connect(master);
    await Promise.all(FILES.map((f) => load(c, f)));
    if (closed) return;
    loop('fog-wind-loop.mp3', 0.25, bus);
    loop('street-night-traffic.mp3', 0.12, bus);
    const birds = loop('replay-birds.mp3', 0, sfx);
    const foot = loop('footsteps-stone.mp3', 0, sfx);
    out = { master, bus, tune, menu, sfx, foot: foot?.g ?? c.createGain(), footSrc: foot?.src ?? null, birds: birds?.g ?? c.createGain(), air };
    raf = requestAnimationFrame(frame);
  };

  const onGesture = () => {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    void start();
  };

  const onKey = (e: KeyboardEvent) => {
    onGesture();
    if (e.code === 'KeyN' && !e.repeat) toggleMusic();
    if (e.code !== 'KeyM' || e.repeat) return;
    muted = !muted;
    if (ctx && out) out.master.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.05);
  };

  unsubs.push(
    onGameEvent((e) => {
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      if (e.type === 'breath') {
        if (e.good) {
          goods += 1;
          tone(GOOD_NOTES[Math.min(goods, 3) - 1], 0.6, 0.12, out.sfx, t);
        } else {
          tone(110, 0.5, 0.1, out.sfx, t);
        }
      }
      if (e.type === 'revealed') {
        goods = 0;
        duck();
        play('reveal-confirm.ogg', 0.6, out.sfx);
      }
      if (e.type === 'therapist') play('therapist-door-chime.mp3', 0.6, out.sfx);
    }),
  );

  // Another tab in front: no sound at all.
  const onHide = () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()); };

  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', onGesture);
  document.addEventListener('visibilitychange', onHide);

  return () => {
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pointerdown', onGesture);
    document.removeEventListener('visibilitychange', onHide);
    unsubs.forEach((f) => f());
    ctx?.close().catch(() => {});
    ctx = null;
    out = null;
  };
}
