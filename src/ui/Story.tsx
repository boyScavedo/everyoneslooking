'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { CAPTIONS, ENDINGS, FINALE, PLACES, THOUGHTS, morning } from '../content/story';
import { door, endTalk, game, onGameEvent, progress, replay, restart, say as reply, strangers, talk } from '../game/run';
import { DOOR } from '../game/sim/map';
import type { Place } from '../shared/types';
import { useLive } from './useLive';
import './story.css';

const nameOf = (id: string | null) => strangers.find((s) => s.id === id)?.name ?? 'Someone';
const Key = ({ children }: { children: ReactNode }) => <kbd className="st-key">{children}</kbd>;

function Title() {
  return (
    <section className="st-title">
      <h1>Everyone&apos;s Looking</h1>
      <div className="st-foot">
        <p className="st-go"><Key>Enter</Key> Wake up</p>
        <p className="st-keys">
          <span><Key>WASD</Key> Walk</span>
          <span><Key>Shift</Key> Run</span>
          <span><Key>Space</Key> Hold to breathe</span>
          <span><Key>M</Key> Sound</span>
        </p>
      </div>
    </section>
  );
}

/** Sita's messages, then the thought he takes with him. */
function Morning() {
  const texts = morning({
    day: progress.day,
    arrivals: progress.classArrivals,
    last: progress.last,
    ranFrom: progress.fledLastRun.map(nameOf),
    met: progress.facesMet.map(nameOf),
  });
  return (
    <section className="st-dim st-morning">
      <div className="st-phone">
        <header>Day {progress.day}, 9:49</header>
        {texts.map((text, i) => <p key={text} className="st-bubble" style={{ animationDelay: 0.25 + i * 0.5 + 's' }}><b>Sita</b>{text}</p>)}
      </div>
      <div className="st-thoughts">
        <h2>At the door, you think:</h2>
        {THOUGHTS.map((t, i) => (
          <button key={t.text} type="button" onClick={() => restart(i)}>
            <Key>{i + 1}</Key>
            <span><b>{t.text}</b><small>{t.effect}</small></span>
          </button>
        ))}
      </div>
    </section>
  );
}

function hint(): string {
  const p = game.player;
  const c = game.staying?.cycle;
  if (c) return c.step === 'out' ? 'Breathe out' : c.progress < 0.02 ? 'Hold Space to breathe in' : c.progress < 0.8 ? 'Keep holding' : 'Let go at the dashed line';
  if (game.phase !== 'street' || talk.id) return '';
  if (game.ghosts.some((g) => g.mode !== 'human' && Math.hypot(g.x - p.x, g.z - p.z) < 2.2)) return game.breath < 30 ? 'Catch your breath first' : 'Hold Space to stay and talk. Or walk around.';
  if (!game.therapistUsed && Math.abs(p.x - DOOR.x) < 1.8 && p.z < -5.6) return 'Press Space to knock';
  return '';
}
const placeAt = (x: number): Place => (x < 40 ? 'lane' : x < 80 ? 'teaShop' : 'college');

/** Three things to say, then the answer. Written for this moment by the AI, or saved. */
function Talking() {
  const { id, pick, live } = useLive(() => ({ id: talk.id, pick: talk.pick, live: talk.live }), 60);
  if (!id) return null;
  const { replies, answers } = talk.lines;
  return (
    <div className="st-talk st-thoughts">
      <small>{nameOf(id)}{live && <em>written live by AI</em>}</small>
      {pick < 0
        ? replies.map((text, i) => <button key={text} type="button" onClick={() => reply(i)}><Key>{i + 1}</Key><b>{text}</b></button>)
        : <>
            <p className="st-said">You: {replies[pick]}</p>
            <p className="st-answer">{answers[pick]}</p>
            <button type="button" onClick={endTalk}><Key>Space</Key><b>Walk on</b></button>
          </>}
    </div>
  );
}

/** What he reads while walking: where he is, what to press, one line after something happened. */
function Walking() {
  const live = useLive(() => ({ hint: hint(), place: placeAt(game.player.x), fear: Math.round(Math.max(0, game.anxiety - 45) / 5.5) / 10, tense: game.anxiety >= 70 }), 60);
  const [caption, setCaption] = useState({ text: '', id: 0 });
  const say = (text: string) => setCaption((c) => ({ text, id: c.id + 1 }));
  useEffect(() => onGameEvent((e) => {
    if (e.type === 'breath' && !e.good) say(CAPTIONS.missed);
    else if (e.type === 'fled') say(CAPTIONS.fled);
    else if (e.type === 'revealed') say(strangers.find((s) => s.id === e.strangerId)?.kind === 'rude' ? CAPTIONS.revealedRude : CAPTIONS.revealed);
    else if (e.type === 'therapist') say(e.skill ? CAPTIONS.therapist + ' ' + CAPTIONS.skill : CAPTIONS.therapist);
  }), []);
  useEffect(() => { if (live.tense) say(CAPTIONS.tense); }, [live.tense]);
  return (
    <>
      <div className="st-vignette" style={{ opacity: live.fear * 0.8 }} />
      <div key={live.place} className="st-place"><b>{PLACES[live.place].name}</b><i>{PLACES[live.place].thought}</i></div>
      {caption.text && <p key={caption.id} className="st-caption">{caption.text}</p>}
      {live.hint && <p className="st-hint">{live.hint}</p>}
      <Talking />
    </>
  );
}

function Ended() {
  return (
    <section className="st-dim st-ended">
      <h2>{ENDINGS[game.outcome ?? 'home']}</h2>
      <p><Key>Space</Key> See what really happened</p>
      <p className="st-soft"><Key>R</Key> Try again</p>
    </section>
  );
}

/** Three clips by daylight. First what he heard, then what was said. */
function Replay() {
  const { index, late } = useLive(() => ({ index: replay.index, late: replay.time > 1.9 }));
  const moment = replay.moments[index];
  const who = strangers.find((s) => s.id === moment?.strangerId);
  if (!moment) return null;
  return (
    <>
      <div key={index} className="st-flash" />
      <p className="st-rec">What really happened <span>{index + 1} of {replay.moments.length}</span></p>
      {who && (
        <div key={'words' + index} className="st-words">
          {moment.reason === 'revealed' ? <small>He stayed. {who.name} said:</small> : <small>He heard: <s>{who.lines[0]}</s></small>}
          {(late || moment.reason === 'revealed') && <p>{moment.reason !== 'revealed' && who.name + ': '}{who.lines[3]}</p>}
        </div>
      )}
      <p className="st-skip"><Key>Space</Key> Skip</p>
    </>
  );
}

function Results() {
  return (
    <section className="st-results">
      <div className="st-card">
        <small>Day {progress.day - 1}</small>
        <h2>{ENDINGS[replay.outcome]}</h2>
        <p className="st-quiet">{replay.quiet}</p>
        {replay.finale
          ? FINALE.map((line) => <p key={line} className="st-finale">{line}</p>)
          : <p>You have talked to {replay.faces} of the {strangers.length} people on this street.</p>}
        <p className="st-next"><Key>Enter</Key> Next morning</p>
        <p className="st-soft"><Key>R</Key> Walk again</p>
      </div>
      <div className="st-phone">
        <header>Class group chat</header>
        {replay.chat.map((m, i) => <p key={i} className="st-bubble" style={{ animationDelay: 0.3 + i * 0.45 + 's' }}><b>{m.from}</b>{m.text}</p>)}
      </div>
    </section>
  );
}

/** Every screen that tells the story. The numbers live in Prachi's HUD, not here. */
export default function Story() {
  const { phase, open, seed } = useLive(() => ({ phase: game.phase, open: door.open, seed: game.seed }), 60);
  return (
    <div className="st" aria-live="polite">
      {phase === 'title' && (open ? <Morning /> : <Title />)}
      {(phase === 'street' || phase === 'stay' || phase === 'therapist') && <Walking key={seed} />}
      {phase === 'ended' && <Ended />}
      {phase === 'replay' && <Replay />}
      {phase === 'results' && <Results />}
    </div>
  );
}
