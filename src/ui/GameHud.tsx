'use client';
import { useEffect, useRef } from 'react';
import { game, onGameEvent, strangers } from '../game/run';
import type { GameEvent } from '../shared/types';
import './hud.css';

type Node_ = HTMLElement | SVGElement;

function clockText(elapsed: number) {
  const mins = 590 + Math.min(elapsed / 180, 1) * 10;
  const h = Math.floor(mins / 60);
  const m = Math.floor(mins % 60);
  return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')}`;
}

const ENDINGS: Record<string, string> = {
  class: 'You made it to class.',
  home: 'You went home. Tomorrow is another try.',
  late: 'Class started without you.',
};

const CAPTIONS = {
  revealed: 'You stayed. Just a person.',
  fled: 'Running helps. For now.',
  missed: 'Not yet. Try again.',
  therapist: 'One breath at a time.',
};

const BAND_LO = 0.825;
const BAND_R = 124;
const BAND_W = 12;
// Progress BAND_LO sits on the band's inner edge, progress 1 on its outer edge.
const RING_SPAN = BAND_W / (1 - BAND_LO);
const RING_MIN = BAND_R - BAND_W / 2 - BAND_LO * RING_SPAN;
const RING_MAX = RING_MIN + RING_SPAN;
const STAMINA_C = 2 * Math.PI * 16;
const GATE_X = 118;
const DOOR_X = 60;
const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const ringR = (p: number) => RING_MIN + (RING_MAX - RING_MIN) * p;

/** One heartbeat (lub-dub) for beat phase p. */
function beat(p: number) {
  const f = p - Math.floor(p);
  return 0.85 * Math.exp(-((f / 0.07) ** 2)) + 0.5 * Math.exp(-(((f - 0.22) / 0.07) ** 2));
}

// Last value written per element, so unchanged values never touch the DOM.
const cache = new WeakMap<Element, Map<string, string>>();
function memoFor(node: Element) {
  let m = cache.get(node);
  if (!m) { m = new Map(); cache.set(node, m); }
  return m;
}
function setStyle(node: Node_, prop: string, val: string) {
  const m = memoFor(node);
  if (m.get(prop) === val) return;
  m.set(prop, val);
  (node.style as unknown as Record<string, string>)[prop] = val;
}
function setAttr(node: Node_, name: string, val: string) {
  const m = memoFor(node);
  if (m.get('@' + name) === val) return;
  m.set('@' + name, val);
  node.setAttribute(name, val);
}
function setText(node: Node_, val: string) {
  if (node.textContent !== val) node.textContent = val;
}
function setData(node: Node_, key: string, val: string) {
  if (node.dataset[key] !== val) node.dataset[key] = val;
}
function show(node: Node_, on: boolean) {
  setData(node, 'shown', on ? 'true' : 'false');
}

export default function Hud() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const q = (k: string) => host.querySelector('[data-k="' + k + '"]') as Node_;
    const phone = q('phone'), clockTime = q('time'), gate = q('gate');
    const anx = q('anx'), heart = q('heart'), meter = q('meter'), fill = q('fill'), trail = q('trail'), label = q('label');
    const vignette = q('vignette');
    const ring = q('ring'), ringIn = q('ringIn'), grow = q('grow'), band = q('band'), ringText = q('ringText');
    const dots = [q('dot0'), q('dot1'), q('dot2')];
    const wheel = q('wheel'), arc = q('arc');
    const prompt = q('prompt'), promptText = q('promptText');
    const caption = q('caption'), title = q('title'), dim = q('dim');
    const endLines = [q('end0'), q('end1'), q('end2')];

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let fillV = game.anxiety / 100, trailV = fillV;
    let now = 0, last = performance.now(), frame = 0;
    let beatT = 0, pop = 0, shake = 0, shakeT = 0, nudge = 0, lastSec = -1;
    let capUntil = -1;
    let wheelHideAt = Infinity, wasFull = false;
    let seed = game.seed;

    const showCaption = (s: string) => { setText(caption, s); capUntil = now + 2.2; };
    const off = onGameEvent((e: GameEvent) => {
      if (e.type === 'breath') {
        if (e.good) pop = 1;
        else { shake = 1; shakeT = 0; showCaption(CAPTIONS.missed); }
      } else if (e.type === 'fled') showCaption(CAPTIONS.fled);
      else if (e.type === 'revealed') showCaption(CAPTIONS.revealed);
      else if (e.type === 'therapist') showCaption(CAPTIONS.therapist);
    });

    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.1);
      last = t;
      now += dt;
      if (game.seed !== seed) {
        seed = game.seed;
        fillV = trailV = game.anxiety / 100;
        pop = 0; shake = 0; capUntil = -1;
        setText(caption, '');
      }
      const phase = game.phase;
      const inTitle = phase === 'title';
      const inEnd = phase === 'ended';
      const a = game.anxiety;
      if (!reduce) beatT += (dt * (60 + 0.8 * a)) / 60;
      const b = reduce ? 0 : beat(beatT);
      pop *= Math.exp(-dt * 9);
      shake *= Math.exp(-dt * 10);
      shakeT += dt;

      // Phone clock
      show(phone, !inTitle);
      setText(clockTime, clockText(game.elapsed));
      const late = game.elapsed >= 150;
      setData(clockTime, 'warm', late ? 'true' : 'false');
      const sec = Math.floor(game.elapsed);
      if (late && sec !== lastSec) nudge = 1;
      lastSec = sec;
      nudge *= Math.exp(-dt * 8);
      setStyle(clockTime, 'transform', 'scale(' + (1 + (reduce ? 0 : 0.05) * nudge).toFixed(4) + ')');
      setText(gate, 'Gate ' + Math.max(0, Math.round(GATE_X - game.player.x)) + ' m');

      // Anxiety bar and heart
      show(anx, !inTitle);
      fillV += (a / 100 - fillV) * ease(20, dt);
      trailV += (fillV - trailV) * ease(6, dt);
      const col = a < 35 ? 'var(--fog)' : a < 70 ? 'var(--warm)' : 'var(--pink)';
      setStyle(fill, 'transform', 'scaleX(' + fillV.toFixed(4) + ')');
      setStyle(fill, 'backgroundColor', col);
      setStyle(trail, 'transform', 'scaleX(' + Math.max(trailV, fillV).toFixed(4) + ')');
      setStyle(heart, 'transform', 'scale(' + (1 + 0.16 * b).toFixed(4) + ')');
      setStyle(heart, 'color', col);
      setText(label, a < 35 ? 'Calm' : a < 70 ? 'Tense' : 'Overwhelmed');
      setAttr(meter, 'aria-valuenow', String(Math.round(a)));
      const vig = Math.min(1, Math.max(0, (a - 45) / 55)) * 0.75;
      setStyle(vignette, 'opacity', (vig * (reduce ? 1 : 0.8 + 0.2 * b)).toFixed(3));

      // Breathing ring
      const st = game.staying;
      show(ring, phase === 'stay' && st !== null);
      if (st) {
        const c = st.cycle;
        const p = c.progress;
        const inBand = c.step === 'in' && p >= BAND_LO;
        setAttr(grow, 'r', ringR(p).toFixed(1));
        setStyle(band, 'stroke', inBand ? 'var(--warm)' : 'var(--fog)');
        setStyle(band, 'opacity', inBand ? '0.95' : '0.45');
        const sx = reduce ? 0 : 10 * shake * (Math.sin(shakeT * 60) * 0.6 + Math.sin(shakeT * 37) * 0.4);
        const sc = 1 + (reduce ? 0 : 0.12 * pop);
        setStyle(ringIn, 'transform', 'translate(' + sx.toFixed(2) + 'px, 0) scale(' + sc.toFixed(4) + ')');
        setText(ringText, c.step === 'out' ? 'Breathe out' : inBand ? 'Let go' : c.good === 0 && p < 0.02 ? 'Hold Space' : 'Breathe in');
        dots.forEach((d, i) => setStyle(d, 'fill', c.good > i ? 'var(--paper)' : 'transparent'));
      }

      // Stamina wheel: leaves 0.5 s after it is full
      if (game.breath >= 100) {
        if (!wasFull) { wheelHideAt = now + 0.5; wasFull = true; }
      } else { wasFull = false; wheelHideAt = Infinity; }
      const onStreet = phase === 'street' || phase === 'stay' || phase === 'therapist';
      show(wheel, onStreet && (game.breath < 100 || now < wheelHideAt));
      setAttr(arc, 'stroke-dashoffset', (STAMINA_C * (1 - game.breath / 100)).toFixed(2));
      setStyle(arc, 'stroke', game.breath < 30 ? 'var(--warm)' : 'var(--paper)');

      // Prompt: ghost first, then the therapist's door
      let hint = '';
      if (phase === 'street') {
        const p = game.player;
        const near = game.ghosts.some((g) => g.mode !== 'human' && Math.hypot(g.x - p.x, g.z - p.z) < 2.2);
        if (near) hint = game.breath < 30 ? 'Catch your breath first' : 'Stay and breathe';
        else if (Math.abs(p.x - DOOR_X) < 1.6 && p.z < -2.2 && !game.therapistUsed) hint = 'Knock on the door';
      }
      show(prompt, hint !== '');
      if (hint) setText(promptText, hint);

      show(caption, capUntil > now && !inTitle && !inEnd);
      show(title, inTitle);
      show(dim, inEnd);
      if (inEnd) {
        setText(endLines[0], ENDINGS[game.outcome ?? 'home'] ?? '');
        setText(endLines[1], game.ghosts.filter((g) => g.mode === 'human').length + ' of ' + strangers.length + ' people met');
      }
      endLines.forEach((n) => show(n, inEnd));
    };

    const loop = (t: number) => {
      tick(t);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      off();
    };
  }, []);

  return (
    <div className="hud" ref={root}>
      <div className="hud-vignette" data-k="vignette" />

      <div className="hud-el hud-phone" data-k="phone" data-shown="false">
        <div className="hud-time" data-k="time">9:50</div>
        <div className="hud-phone-sub">Class at 10:00</div>
        <div className="hud-phone-sub" data-k="gate">Gate 118 m</div>
      </div>

      <div className="hud-el hud-title" data-k="title" data-shown="true">
        <div className="hud-title-name">Everyone&apos;s Looking</div>
        <div className="hud-title-foot">
          <div className="hud-title-cta"><kbd className="hud-key hud-key-lg">Enter</kbd> Walk to class</div>
          <div className="hud-title-keys">
            <span><kbd className="hud-key hud-key-sm">WASD</kbd> Walk</span>
            <span><kbd className="hud-key hud-key-sm">Shift</kbd> Run</span>
            <span><kbd className="hud-key hud-key-sm">Space</kbd> Breathe</span>
            <span><kbd className="hud-key hud-key-sm">M</kbd> Sound</span>
          </div>
        </div>
      </div>

      <div className="hud-el hud-ring" data-k="ring" data-shown="false">
        <svg className="hud-ring-svg" viewBox="0 0 300 300" width="300" height="300" aria-hidden="true">
          <g className="hud-ring-in" data-k="ringIn">
            <circle className="hud-ring-target" cx="150" cy="150" r="130" />
            <circle className="hud-ring-band" data-k="band" cx="150" cy="150" r="124" strokeWidth="12" />
            <circle className="hud-ring-grow" data-k="grow" cx="150" cy="150" r="60" />
            <circle className="hud-ring-dot" data-k="dot0" cx="126" cy="292" r="5" />
            <circle className="hud-ring-dot" data-k="dot1" cx="150" cy="292" r="5" />
            <circle className="hud-ring-dot" data-k="dot2" cx="174" cy="292" r="5" />
          </g>
        </svg>
        <div className="hud-ring-text" data-k="ringText">Hold Space</div>
      </div>

      <div className="hud-el hud-prompt" data-k="prompt" data-shown="false">
        <kbd className="hud-key">Space</kbd>
        <span className="hud-prompt-text" data-k="promptText" />
      </div>

      <div className="hud-el hud-caption" data-k="caption" data-shown="false" />

      <div className="hud-anx-wrap">
        <div className="hud-el hud-anx" data-k="anx" data-shown="false">
          <svg className="hud-heart" data-k="heart" width="28" height="26" viewBox="0 0 24 22" aria-hidden="true">
            <path fill="currentColor" d="M12 21 3.4 12.9C1.2 10.8 0.8 8.7 1.4 6.9 2.3 4.2 5 2.6 7.6 3.2 9.2 3.6 10.9 4.8 12 6.4 13.1 4.8 14.8 3.6 16.4 3.2 19 2.6 21.7 4.2 22.6 6.9 23.2 8.7 22.8 10.8 20.6 12.9Z" />
          </svg>
          <div className="hud-bar" data-k="meter" role="meter" aria-label="Anxiety" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
            <div className="hud-bar-trail" data-k="trail" />
            <div className="hud-bar-fill" data-k="fill" />
          </div>
          <span className="hud-anx-label" data-k="label">Calm</span>
          <div className="hud-el hud-wheel" data-k="wheel" data-shown="false">
            <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
              <circle className="hud-wheel-track" cx="20" cy="20" r="16" />
              <circle className="hud-wheel-arc" data-k="arc" cx="20" cy="20" r="16" transform="rotate(-90 20 20)" strokeDasharray={STAMINA_C.toFixed(2)} strokeDashoffset="0" />
            </svg>
          </div>
        </div>
      </div>

      <div className="hud-el hud-dim" data-k="dim" data-shown="false" />
      <div className="hud-end">
        <div className="hud-el hud-end-line hud-end-main" data-k="end0" data-shown="false" />
        <div className="hud-el hud-end-line hud-end-people hud-d1" data-k="end1" data-shown="false" />
        <div className="hud-el hud-end-line hud-end-retry hud-d2" data-k="end2" data-shown="false"><kbd className="hud-key">R</kbd> to try again</div>
      </div>
    </div>
  );
}
