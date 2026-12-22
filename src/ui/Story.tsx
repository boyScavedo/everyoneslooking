'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { CAPTIONS, ENDINGS, ENDING_LIST, FINALE, INTRO, PLACES, SECRETS, THOUGHTS, morning, type Found } from '../content/story';
import { begin, door, endTalk, forget, found, game, nextIntro, onGameEvent, progress, replay, restart, say as reply, strangers, talk, toMenu } from '../game/run';
import { crowd } from '../game/crowd';
import { DOOR } from '../game/sim/map';
import { corner } from '../game/sim/step';
import { Chat } from './Phone';
import { music, toggleMusic } from './sound';
import { Crowd, Picture, Portrait, type Mood } from './Art';
import { change, settings } from './settings';
import type { Place } from '../shared/types';
import { useLive } from './useLive';
import './story.css';

const nameOf = (id: string | null) => strangers.find((s) => s.id === id)?.name ?? 'Someone';
const Key = ({ children }: { children: ReactNode }) => <kbd className="st-key">{children}</kbd>;

/** The menu: play, what he has found, settings. */
function Menu() {
  const page = useLive(() => door.page, 60);
  if (page === 'book') return <Book />;
  if (page === 'settings') return <Settings />;
  return (
    <section className="st-menu">
      <Crowd />
      <h1>Everyone&apos;s<br />Looking</h1>
      <nav>
        <button type="button" className="st-play" onClick={(e) => { e.currentTarget.blur(); begin(); }}>{progress.last ? `Day ${progress.day}` : 'Play'}</button>
        <button type="button" onClick={() => { door.page = 'book'; }}>Endings <small>{found.length} of {ENDING_LIST.length + SECRETS.length}</small></button>
        <button type="button" onClick={() => { door.page = 'settings'; }}>Settings</button>
      </nav>
    </section>
  );
}

const Back = () => <button type="button" className="st-back" onClick={() => { door.page = ''; }}><Key>Esc</Key>Back</button>;
function Shelf({ title, items }: { title: string; items: Found[] }) {
  return (
    <>
      <h2>{title}</h2>
      <ul className="st-cards">{items.map((f) => {
        const has = found.includes(f.id);
        return <li key={f.id} className={has ? 'st-has' : undefined}><div>{has ? <Picture id={f.id} /> : '?'}</div><b>{has ? f.name : 'Not yet'}</b><span>{has ? f.text : f.hint}</span></li>;
      })}</ul>
    </>
  );
}
const Book = () => <section className="st-book"><Back /><Shelf title="Endings" items={ENDING_LIST} /><Shelf title="Secrets" items={SECRETS} /></section>;

function Settings() {
  const now = useLive(() => ({ ...settings, on: music.on }), 60);
  const [sure, setSure] = useState(false);
  const slide = (name: string, value: number, set: (v: number) => void, min = 0, max = 1) => (
    <label>{name}<input type="range" min={min} max={max} step={0.05} value={value} onChange={(e) => set(Number(e.target.value))} /></label>
  );
  return (
    <section className="st-book st-settings">
      <Back />
      <h2>Settings</h2>
      {slide('Music', now.on ? now.music : 0, (v) => { if (v > 0 !== music.on) toggleMusic(); change({ music: v }); })}
      {slide('Sounds', now.sound, (sound) => change({ sound }))}
      {slide('Text and button size', now.size, (size) => change({ size }), 0.8, 1.3)}
      {slide('Camera shake', now.shake, (shake) => change({ shake }))}
      <p className="st-keys"><Key>WASD</Key> walk <Key>Shift</Key> run <Key>Space</Key> talk <Key>E</Key> say hi <Key>Tab</Key> phone</p>
      <button type="button" className="st-erase" onClick={() => { if (sure) forget(); setSure(!sure); }}>{sure ? 'Really erase every day and ending?' : 'Erase progress'}</button>
    </section>
  );
}

const FACES: Mood[] = ['sad', 'scared', 'worried', 'hopeful'];
const THINKS: Mood[] = ['worried', 'shy', 'hopeful'];
function Intro() {
  const at = useLive(() => door.intro, 40);
  return (
    <section className="st-intro">
      <div key={'face' + at} className="st-face"><Portrait mood={FACES[at] ?? 'worried'} /></div>
      <p key={at}>{INTRO[at]}</p>
      <button type="button" onClick={(e) => { e.currentTarget.blur(); nextIntro(); }}><Key>Space</Key>{at === INTRO.length - 1 ? 'Pick up the phone' : 'Go on'}</button>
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
    <section className="st-morning">
      <div className="ph"><Chat stagger title="Sita" sub={`Day ${progress.day}`} time="9:49" messages={texts.map((text) => ({ from: 'Sita', text }))} /></div>
      <div className="st-thoughts">
        <h2>What do you tell yourself?</h2>
        {THOUGHTS.map((t, i) => (
          <button key={t.text} type="button" onClick={() => restart(i)}>
            <Portrait mood={THINKS[i]} />
            <span><b>{t.text}</b><small>{t.effect}</small></span>
          </button>
        ))}
      </div>
    </section>
  );
}

function hint(): string {
  const p = game.player;
  if (game.phase !== 'street' || talk.id) return '';
  if (game.ghosts.some((g) => g.mode !== 'human' && Math.hypot(g.x - p.x, g.z - p.z) < 2.2)) return 'Space to talk. Or walk around.';
  if (corner.at >= 0) return corner.left[corner.at] > 1 ? 'Stay here a moment. Nobody can see you.' : CAPTIONS.quietDone;
  if (crowd.near >= 0 && crowd.time <= 0 && !crowd.greeted.has(crowd.near)) return 'E to say hi';
  if (!game.therapistUsed && Math.abs(p.x - DOOR.x) < 1.8 && p.z < -5.6) return 'Press Space to knock';
  return '';
}
const placeAt = (x: number): Place => (x < 40 ? 'lane' : x < 80 ? 'teaShop' : 'college');

/** Three rounds of three things to say. Written for this moment by the AI, or saved. */
function Talking() {
  const { id, round, live } = useLive(() => ({ id: talk.id, round: talk.round, live: talk.live }), 40);
  if (!id) return null;
  const { replies } = talk.lines.rounds[Math.min(round, 2)];
  return (
    <div className="st-talk st-thoughts">
      <small>{nameOf(id)}{live && <em>written live by AI</em>}<i aria-label={`${round} of 3`}>{[0, 1, 2].map((n) => <s key={n} className={n < round ? 'st-on' : undefined} />)}</i></small>
      {round > 0 && <div key={round}><p className="st-said">You: {talk.you}</p><p className="st-answer">{talk.heard}</p></div>}
      {round < 3
        ? talk.order.map((kind, i) => <button key={round + replies[kind]} type="button" onClick={() => reply(i)}><Key>{i + 1}</Key><b>{replies[kind]}</b></button>)
        : <button type="button" onClick={endTalk}><Key>Space</Key><b>Walk on</b></button>}
    </div>
  );
}

/** What he reads while walking: where he is, what to press, one line after something happened. */
function Walking() {
  const live = useLive(() => ({ hint: hint(), place: placeAt(game.player.x), fear: Math.round(Math.max(0, game.anxiety - 45) / 5.5) / 10, tense: game.anxiety >= 70, talking: talk.id !== null, hello: crowd.time > 0 ? crowd.text : '' }), 60);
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
      {live.hello && !live.talking && <p className="st-hello">{live.hello}</p>}
      {caption.text && !live.talking && !live.hello && <p key={caption.id} className="st-caption">{caption.text}</p>}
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

/** How it ended today, what he found, and what the group writes about it. */
function Results() {
  const end = ENDING_LIST.find((e) => e.id === replay.ending) ?? ENDING_LIST[1];
  const secrets = SECRETS.filter((s) => replay.fresh.includes(s.id));
  return (
    <section className="st-results">
      <div className="st-card">
        <div className="st-pic"><Picture id={end.id} /></div>
        <p className="st-day">Day {progress.day - 1}. {ENDINGS[replay.outcome]}</p>
        <h2>{end.name}</h2>
        <p className="st-end">{end.text}</p>
        {replay.finale ? FINALE.map((line) => <p key={line}>{line}</p>) : <p>{replay.quiet} You know {replay.faces} of the {strangers.length} people on this street by name.</p>}
        {replay.fresh.includes(end.id) && <p className="st-new">New ending. {found.filter((id) => ENDING_LIST.some((e) => e.id === id)).length} of {ENDING_LIST.length} found.</p>}
        {secrets.map((s) => <p key={s.id} className="st-new">Secret: {s.name}. {s.text}</p>)}
        <p className="st-next"><Key>Enter</Key>Next morning</p>
        <p className="st-more"><Key>R</Key>Walk again <button type="button" onClick={toMenu}><Key>Esc</Key>Menu</button></p>
      </div>
      <div className="ph"><Chat stagger title="Class group" sub="Sita, Maya, Hari and 6 more" time="10:41" messages={replay.chat} /></div>
    </section>
  );
}

/** Every screen that tells the story. The numbers live in Prachi's HUD, not here. */
export default function Story() {
  const { phase, open, intro, seed } = useLive(() => ({ phase: game.phase, open: door.open, intro: door.intro >= 0, seed: game.seed }), 60);
  return (
    <div className="st" aria-live="polite">
      {phase === 'title' && (open ? <Morning /> : intro ? <Intro /> : <Menu />)}
      {(phase === 'street' || phase === 'stay' || phase === 'therapist') && <Walking key={seed} />}
      {phase === 'ended' && <Ended />}
      {phase === 'replay' && <Replay />}
      {phase === 'results' && <Results />}
    </div>
  );
}
