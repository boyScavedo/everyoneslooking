'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CAPTIONS, ENDINGS, ENDING_LIST, FINALE, PLACES, SECRETS, THOUGHTS, morning, type Found } from '../content/story';
import { BEAT, ai, beat, begin, door, endTalk, forget, found, game, nextIntro, nextMorning, onGameEvent, pause, pride, progress, replay, restart, say as reply, sayOwn, nextMoment, showResults, spoken, startReplay, strangers, talk, toMenu } from '../game/run';
import { TYPED } from '../ai/talk';
import { crowd } from '../game/crowd';
import { Chat } from './Phone';
import { music, toggleMusic } from './sound';
import { Crowd, Head, Oo, Eyes, Leaves, Leaving, Morningscape, Picture, Resting, Portrait, type Mood } from './Art';
import { change, settings } from './settings';
import type { Place } from '../shared/types';
import { Touch, offer } from './Touch';
import { useLive } from './useLive';
import './story.css';

const nameOf = (id: string | null) => strangers.find((s) => s.id === id)?.name ?? 'Someone';
const Key = ({ children }: { children: ReactNode }) => <kbd className="st-key">{children}</kbd>;

const uiScale = () => Number(document.documentElement.style.getPropertyValue('--ui')) || 1;
/** The menu is the game in small: grey students stare and say what he fears. Point at one, and it is a person who says something else. */
function Menu() {
  const page = useLive(() => door.page, 60), friends = useLive(() => progress.facesMet.slice(), 200);
  const [met, setMet] = useState<string[]>([]);
  const [say, setSay] = useState<{ who: string; real: boolean; x: number; y: number } | null>(null);
  const [near, setNear] = useState(false);
  const busy = useRef(0), flip = useRef<ReturnType<typeof setTimeout>>(undefined);
  const known = [...new Set([...friends, ...met])], proud = pride();
  const speak = (who: string, el: Element, real: boolean) => {
    const r = el.getBoundingClientRect(), ui = uiScale();
    setSay({ who, real, x: Math.min(innerWidth / ui - 140, Math.max(140, (r.x + r.width / 2) / ui)), y: Math.max(76, r.y / ui - 4) });
  };
  const meet = (who: string, el: Element) => {
    clearTimeout(flip.current);
    busy.current = performance.now();
    const learn = () => { speak(who, el, true); setMet((m) => (m.includes(who) ? m : [...m, who])); };
    if (known.includes(who)) return learn();
    speak(who, el, false);
    flip.current = setTimeout(learn, 900);
  };
  const grey = strangers.filter((s) => !known.includes(s.id)).map((s) => s.id).join();
  useEffect(() => {
    if (page) return;
    const id = setInterval(() => {
      if (performance.now() - busy.current < 4500) return;
      const list = grey.split(',').filter(Boolean), who = list[Math.floor(Math.random() * list.length)], el = who && document.querySelector(`[data-who="${who}"]`);
      if (el) speak(who, el, false); else setSay(null);
    }, 3300);
    return () => { clearInterval(id); clearTimeout(flip.current); };
  }, [page, grey]);
  if (page === 'book') return <Book />;
  if (page === 'settings') return <Settings />;
  const line = say && strangers.find((s) => s.id === say.who);
  return (
    <section className="st-menu">
      <Crowd known={known} mood={near ? 'hopeful' : known.length > 5 || proud >= 0.7 ? 'proud' : known.length > 2 ? 'shy' : 'worried'} onMeet={meet} />
      {say && line && <p key={say.who + say.real} className={'st-bubble wh-say ' + (say.real ? 'wh-real' : 'wh-mind')} style={{ left: say.x, top: say.y }}>{say.real && <b>{line.name}</b>}{line.lines[say.real ? 3 : 0]}</p>}
      <h1 aria-label="Everyone's Looking"><span aria-hidden="true">Everyone&apos;s<br />L<Oo />king{proud >= 0.7 ? '!' : proud >= 0.35 ? '?' : ''}</span></h1>
      <p className="st-hook">All you have to do is walk to class.</p>
      <nav>
        <button type="button" className="st-play" onPointerEnter={() => setNear(true)} onPointerLeave={() => setNear(false)} onClick={(e) => { e.currentTarget.blur(); begin(); }}>Play<small>Day {progress.day}</small></button>
        <button type="button" className="st-shelf" onClick={() => { door.page = 'book'; }}>
          <i aria-hidden="true">{[...found.slice(-2), ''].map((id, n) => <s key={n}>{id ? <Picture id={id} /> : '?'}</s>)}</i>Endings <small>{found.length} of {ENDING_LIST.length + SECRETS.length}</small>
        </button>
        <button type="button" className="st-plain" onClick={() => { door.page = 'settings'; }}>Settings</button>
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
      <p className="st-keys"><Key>WASD</Key> walk <Key>Shift</Key> run <Key>Space</Key> talk <Key>E</Key> say hi <Key>Tab</Key> phone <Key>Esc</Key> pause</p>
      <p className="st-thumbs">Drag anywhere to walk, pull further to run. Tap the phone in the corner to open it.</p>
      <button type="button" className="st-erase" onClick={() => { if (sure) forget(); setSure(!sure); }}>{sure ? 'Really erase every day and ending?' : 'Erase progress'}</button>
    </section>
  );
}

const THINKS: Mood[] = ['worried', 'shy', 'hopeful'];
function Intro() {
  const at = useLive(() => door.intro, 40), line = door.lines[at];
  if (!line) return null;
  return (
    <section className="st-intro">
      <Morningscape day={progress.day} />
      <div key={'face' + at} className="st-face"><Portrait mood={line.mood} /></div>
      {progress.last && <small>Day {progress.day}</small>}
      <p key={at}>{line.text}</p>
      <button type="button" onClick={(e) => { e.currentTarget.blur(); nextIntro(); }}><Key>Space</Key>{at === door.lines.length - 1 ? 'Pick up the phone' : 'Go on'}</button>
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

const placeAt = (x: number): Place => (x < 40 ? 'lane' : x < 80 ? 'teaShop' : 'college');

/** What the person said. While he is too scared he hears it wrong, and holding still brings the real words in one by one. */
function Heard() {
  const { line, twisted, calm } = useLive(() => ({ line: talk.line, twisted: talk.twisted, calm: talk.calm }), 40);
  if (!twisted) return <p key={line} className="st-answer">{line}</p>;
  const real = line.split(' '), wrong = twisted.split(' '), n = Math.floor(calm * real.length);
  const hold = (on: boolean) => () => { talk.hold = on; };
  return (
    <button type="button" className="st-listen" aria-live="off" onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerLeave={hold(false)}>
      <span className="st-answer"><b>{real.slice(0, n).join(' ')}</b> <i style={{ filter: `blur(${(0.6 + calm * 2.4).toFixed(1)}px)` }}>{wrong.slice(Math.round(calm * wrong.length)).join(' ')}</i></span>
      <small><Key>Space</Key>Hold still and listen. That may not be what they said.<s style={{ transform: `scaleX(${calm})` }} /></small>
    </button>
  );
}

/** His own words. Only there while the AI answers. */
function OwnWords() {
  const typed = useLive(() => talk.typed, 40);
  if (typed === 'none') return <p className="st-said">You open your mouth. Nothing comes out.</p>;
  if (typed === 'wait') return <p className="st-said">You said it. You wait...</p>;
  if (typed !== 'open') return <button type="button" onClick={() => { talk.typed = 'open'; }}><Key>4</Key><b>Say it in your own words</b></button>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); sayOwn(String(new FormData(e.currentTarget).get('words') ?? '')); }}>
      <input name="words" type="text" aria-label="Your own words" autoFocus autoComplete="off" maxLength={TYPED} placeholder="Say something" onKeyDown={(e) => { if (e.key === 'Escape') talk.typed = ''; }} />
      <button type="submit">Say it</button>
    </form>
  );
}

/** Real help. The words he typed were not sent and are not kept. */
const Care = () => (
  <div className="st-talk st-thoughts" role="alertdialog" aria-label="Real help">
    <h2>This sounds heavier than a game.</h2>
    <p>If it is about you, please talk to a person today. What you typed was not sent anywhere.</p>
    <p><b>Nepal: call 1166</b> (suicide prevention helpline) or <b>1145</b> (call or text, day and night). In danger right now: <b>102</b>.</p>
    <p>Anywhere else: <a href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a></p>
    <button type="button" onClick={() => { talk.care = false; }}><b>Back to the street</b></button>
  </div>
);

/** Two choices, each one leads somewhere else. Written ahead by the AI, or saved. */
function Talking() {
  const { id, round, live, over, care, own } = useLive(() => ({ id: talk.id, round: talk.round, live: talk.live, over: talk.over, care: talk.care, own: ai.ok }), 40);
  if (!id) return null;
  if (care) return <Care />;
  const replies = talk.node?.replies ?? talk.tree.replies, lines = strangers.find((s) => s.id === id)?.lines;
  return (
    <div className="st-talk st-thoughts">
      <small><Head who={id} />{nameOf(id)}{live && <em>written live by AI</em>}<i aria-label={`${round} of 2`}>{[0, 1].map((n) => <s key={n} className={n < round ? 'st-on' : undefined} />)}</i></small>
      {round === 0
        ? <p className="st-answer st-heard">{lines?.[0]}</p>
        : <div key={round}><p className="st-said">You: {talk.you} <b className={talk.kind === 2 ? 'st-worse' : 'st-better'}>{talk.half ? 'Barely easier. You answered your fear.' : ['Easier to breathe', 'A little easier', 'Anxiety up'][talk.kind]}</b></p><Heard />{over && <p className="st-truth">At the start, {nameOf(id)} really said: <b>{lines?.[3]}</b></p>}</div>}
      {over
        ? <button type="button" onClick={endTalk}><Key>Space</Key><b>Walk on</b></button>
        : <>{talk.order.map((kind, i) => <button key={round + replies[kind]} type="button" onClick={() => reply(i)}><Key>{i + 1}</Key><b>{replies[kind]}</b></button>)}{own && <OwnWords />}</>}
    </div>
  );
}

/** What he reads while walking: where he is, what to press, one line after something happened. */
function Walking() {
  const live = useLive(() => ({ hint: offer(), place: placeAt(game.player.x), fear: Math.round(Math.max(0, game.anxiety - 30) / 7) / 10, tense: game.anxiety >= 70, talking: talk.id !== null, known: game.ghosts.filter((g) => g.mode === 'human').length, hello: crowd.time > 0 ? crowd.text : '' }), 60);
  const [caption, setCaption] = useState({ text: '', id: 0 });
  const say = (text: string) => setCaption((c) => ({ text, id: c.id + 1 }));
  useEffect(() => onGameEvent((e) => {
    if (e.type === 'breath' && !e.good) say(CAPTIONS.missed);
    else if (e.type === 'fled') say(CAPTIONS.fled);
    else if (e.type === 'revealed') say(strangers.find((s) => s.id === e.strangerId)?.kind === 'rude' ? CAPTIONS.revealedRude : CAPTIONS.revealed);
    else if (e.type === 'therapist') say(e.skill ? CAPTIONS.therapist + ' ' + CAPTIONS.skill : CAPTIONS.therapist);
  }), []);
  // The title, said three ways: a fear, a question, something he is proud of.
  const [title, setTitle] = useState({ text: '', kind: '' });
  const seen = useRef('');
  const call = (kind: string, text: string) => { if (!seen.current.includes(kind)) { seen.current += kind; setTitle({ kind, text }); } };
  useEffect(() => { if (live.fear >= 0.3 && !live.talking) call('fear', "Everyone's looking."); }, [live.fear, live.talking]);
  useEffect(() => {
    if (live.talking || !live.known) return;
    if (progress.day < 4 || live.known < 3) return;
    // After the last person's real sentence has gone, and only once he has walked this street for days.
    const id = setTimeout(() => progress.day >= 5 ? call('pride', "Everyone's looking!") : call('doubt', "Everyone's looking?"), 4200);
    return () => clearTimeout(id);
  }, [live.known, live.talking]);
  useEffect(() => {
    if (!title.text) return;
    const id = setTimeout(() => setTitle((t) => ({ ...t, text: '' })), 3400);
    return () => clearTimeout(id);
  }, [title]);
  useEffect(() => { if (live.tense) say(CAPTIONS.tense); }, [live.tense]);
  return (
    <>
      <Touch />
      <div className={'st-vignette' + (live.fear > 0.3 ? ' st-beat' : '')} style={{ opacity: live.fear * 0.55 }} />
      {title.kind === 'pride' ? <div key="proud" className="st-glow"><Eyes level={1} proud /></div> : <Eyes level={live.talking ? 0 : live.fear} />}
      {title.text && !live.talking && <p key={title.kind} className={'st-title st-' + title.kind}>{title.text}</p>}
      <div key={live.place} className="st-place"><b>{PLACES[live.place].name}</b><i>{PLACES[live.place].thought}</i></div>
      {live.hello && !live.talking && <p className="st-hello">{live.hello}</p>}
      {caption.text && !live.talking && !live.hello && <p key={caption.id} className="st-caption">{caption.text}</p>}
      {live.hint.text && <p key={live.hint.text} className={'st-hint' + (live.hint.act ? ' st-act' : '')}>{live.hint.key && <Key>{live.hint.key}</Key>}{live.hint.text}</p>}
      <Talking />
    </>
  );
}

/** Esc: he sits down for a moment and the street waits. */
function Paused() {
  const page = useLive(() => door.page, 60);
  const level = game.anxiety >= 70 ? 2 : game.anxiety >= 30 ? 1 : 0;
  if (page === 'settings') return <Settings />;
  return (
    <section className={'st-end st-pause st-pause-' + level} role="dialog" aria-label="Paused">
      <Resting level={level} />
      <h2>{['Take your time.', 'Sit down for a minute.', 'Breathe. The street can wait.'][level]}</h2>
      <button type="button" onClick={(e) => { e.currentTarget.blur(); pause.on = false; }}><Key>Esc</Key>Walk on</button>
      <button type="button" className="st-again" onClick={() => { door.page = 'settings'; }}>Settings</button>
      <button type="button" className="st-again" onClick={(e) => { e.currentTarget.blur(); restart(); }}>Start this day again</button>
      <button type="button" className="st-again" onClick={toMenu}>Main menu</button>
    </section>
  );
}

function Ended() {
  const outcome = game.outcome ?? 'home';
  return (
    <section className={'st-end st-end-' + outcome}>
      <Leaving outcome={outcome} />
      <h2>{ENDINGS[outcome]}</h2>
      <button type="button" onClick={(e) => { e.currentTarget.blur(); startReplay(); }}><Key>Space</Key>See what really happened</button>
      <button type="button" className="st-again" onClick={(e) => { e.currentTarget.blur(); restart(); }}><Key>R</Key>Try again</button>
    </section>
  );
}

/** Everybody he met, twice: grey, with the words he heard, then by daylight with the words they said. The words hang over their heads. */
function Replay() {
  const { index, felt } = useLive(() => ({ index: replay.index, felt: replay.felt }), 40);
  const moment = replay.moments[index];
  const who = strangers.find((s) => s.id === moment?.strangerId);
  if (!moment) return null;
  const how = moment.reason === 'revealed' ? 'You stopped for' : moment.reason === 'home' ? 'You went home past' : who && spoken[who.id] ? 'You pushed away' : 'You walked around';
  const half = (on: boolean, text: string) => <button type="button" aria-pressed={felt === on} onClick={(e) => { e.currentTarget.blur(); beat(on); }}>{text}</button>;
  return (
    <div className={'rp ' + (felt ? 'rp-felt' : 'rp-true')}>
      <div className="st-vignette" style={{ opacity: felt ? 0.7 : 0 }} /><Eyes level={felt ? 0.75 : 0} />
      <p className="rp-top">What really happened<i aria-label={`${index + 1} of ${replay.moments.length}`}>{replay.moments.map((_, n) => <s key={n} className={n <= index ? 'st-on' : undefined} />)}</i></p>
      <button type="button" className="rp-skip" onClick={(e) => { e.currentTarget.blur(); showResults(); }}><Key>Esc</Key>Skip all</button>
      <div className="rp-strip">
        <p>{who && <small>{how} {who.name}</small>}<b key={String(felt)}>{felt ? 'What you heard' : `What ${who?.name ?? 'they'} really said`}</b></p>
        <div className="rp-switch" role="group" aria-label="Which side to watch">{half(true, 'In your head')}{half(false, 'For real')}<i key={index + String(felt)} style={{ animationDuration: (felt ? BEAT.felt : BEAT.real) + 's' }} /></div>
        <button type="button" className="rp-next" onClick={(e) => { e.currentTarget.blur(); nextMoment(); }}><Key>Space</Key>{felt ? 'Next' : index + 1 < replay.moments.length ? 'Next person' : 'Finish'}</button>
      </div>
    </div>
  );
}

const NIGHT = ['home', 'screen'], DUSK = ['late', 'gate', 'around'];
/** How it ended today, and what the group writes about it. */
function Results() {
  const end = ENDING_LIST.find((e) => e.id === replay.ending) ?? ENDING_LIST[1];
  const secret = SECRETS.find((s) => replay.fresh.includes(s.id));
  return (
    <section className={'rs' + (NIGHT.includes(end.id) ? ' rs-night' : DUSK.includes(end.id) ? ' rs-dusk' : '')}>
      <Leaves />
      <figure className="rs-photo">
        <div><Picture id={end.id} /></div>
        <figcaption>Day {progress.day - 1}</figcaption>
        {replay.fresh.includes(end.id) && <b className="rs-stamp">New ending</b>}
      </figure>
      <div className="rs-tale">
        <h2>{end.name}</h2>
        {replay.finale ? FINALE.map((line) => <p key={line}>{line}</p>) : <p>{end.text}</p>}
        {secret && <p className="rs-secret">Secret found: {secret.name}</p>}
        <nav>
          <button type="button" className="st-play" onClick={(e) => { e.currentTarget.blur(); nextMorning(); }}>Next morning</button>
          <button type="button" onClick={toMenu}>Menu</button>
        </nav>
        <ul aria-label="Class group">{replay.chat.slice(-2).map((m) => <li key={m.text}><b>{m.from}</b>{m.text}</li>)}</ul>
      </div>
    </section>
  );
}

/** Every screen that tells the story. The numbers live in Prachi's HUD, not here. */
export default function Story() {
  const { phase, open, intro, seed, paused } = useLive(() => ({ paused: pause.on, phase: game.phase, open: door.open, intro: door.intro >= 0, seed: game.seed }), 60);
  return (
    <div className="st" aria-live="polite">
      {phase === 'title' && (open ? <Morning /> : intro ? <Intro /> : <Menu />)}
      {(phase === 'street' || phase === 'stay' || phase === 'therapist') && <Walking key={seed} />}
      {paused && <Paused />}
      {phase === 'ended' && <Ended />}
      {phase === 'replay' && <Replay />}
      {phase === 'results' && <Results />}
    </div>
  );
}
