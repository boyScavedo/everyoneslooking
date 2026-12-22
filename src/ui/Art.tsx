import { useEffect, useRef, type ReactNode } from 'react';

const INK = '#1d2833', SKIN = '#e3ac82', SHADE = '#c98f66', PINK = '#ff2e7e', SUN = '#ffb93c', LEAF = '#2f8f83', CREAM = '#f3ecdf';
export type Mood = 'scared' | 'worried' | 'sad' | 'shy' | 'hopeful' | 'happy' | 'proud';
// brow: how far the inner ends rise. eye: height of the white. look: where the pupils sit.
const MOODS: Record<Mood, { brow: number; eye: number; look: [number, number]; mouth: string; blush?: boolean; sweat?: boolean }> = {
  scared: { brow: 9, eye: 15, look: [0, 0], mouth: 'M82 128q6 -8 12 0t12 0t12 0', sweat: true },
  worried: { brow: 7, eye: 11, look: [5, 1], mouth: 'M86 130q14 -9 28 0', sweat: true },
  sad: { brow: 8, eye: 8, look: [0, 4], mouth: 'M84 132q16 -13 32 0' },
  shy: { brow: 3, eye: 9, look: [-5, 4], mouth: 'M90 127q10 6 19 -1', blush: true },
  hopeful: { brow: 3, eye: 12, look: [3, -3], mouth: 'M86 125q14 11 28 0', blush: true },
  happy: { brow: -1, eye: 0, look: [0, 0], mouth: 'M80 120q20 30 40 0z', blush: true },
  proud: { brow: -2, eye: 11, look: [0, -1], mouth: 'M82 122q18 20 37 -3', blush: true },
};
const Flower = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} r="4" cy="-5" fill="#ffe3ee" transform={`rotate(${a})`} />)}<circle r="3" fill={SUN} /></g>;

/** The student in the pink flower shirt. Drawn in a 200 by 220 box. */
export function Boy({ mood }: { mood: Mood }) {
  const m = MOODS[mood];
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 220q2 -54 50 -62h64q48 8 50 62z" fill={PINK} />
      <path d="M84 138h32v24q-16 16 -32 0z" fill={SHADE} />
      <path d="M68 158l32 24l32 -24l8 10l-26 26l-14 -12l-14 12l-26 -26z" fill="#d81863" />
      <Flower x={46} y={194} /><Flower x={154} y={190} /><Flower x={78} y={208} /><Flower x={126} y={210} />
      <path d="M52 162q-8 26 -5 58M148 162q8 26 5 58" stroke={INK} strokeWidth="9" fill="none" />
      <circle cx="50" cy="98" r="11" fill={SHADE} /><circle cx="150" cy="98" r="11" fill={SHADE} />
      <path d="M52 84q0 -50 48 -50t48 50v16q-2 50 -48 50t-48 -50z" fill={SKIN} />
      <path d="M46 92q-8 -72 56 -72q62 0 52 72q-7 -8 -9 -24q-14 -2 -22 -14q-24 18 -62 14q-6 12 -15 24z" fill={INK} />
      {m.blush && <><ellipse cx="68" cy="116" rx="9" ry="5" fill={PINK} opacity="0.45" /><ellipse cx="132" cy="116" rx="9" ry="5" fill={PINK} opacity="0.45" /></>}
      {[78, 122].map((x) => m.eye
        ? <g key={x}><ellipse cx={x} cy="98" rx="11" ry={m.eye} fill="#fff" /><circle cx={x + m.look[0]} cy={98 + m.look[1]} r={mood === 'scared' ? 3.5 : 5.5} fill={INK} /></g>
        : <path key={x} d={`M${x - 10} 101q10 -13 20 0`} fill="none" stroke={INK} strokeWidth="5" />)}
      <path d={`M66 ${82 + m.brow / 2}L90 ${82 - m.brow}M134 ${82 + m.brow / 2}L110 ${82 - m.brow}`} stroke={INK} strokeWidth="5" fill="none" />
      <path d={m.mouth} fill={mood === 'happy' ? '#fff' : 'none'} stroke={INK} strokeWidth="4.5" />
      {m.sweat && <path className="art-sweat" d="M154 58q9 13 0 17q-9 -4 0 -17z" fill="#9fdcf5" />}
    </g>
  );
}

/** Somebody else. Grey until he knows them. hair 0 short, 1 bun, 2 topi, 3 long. */
function Folk({ x, y, s = 1, tone = '#6f8595', hair = 0, colour, grin }: { x: number; y: number; s?: number; tone?: string; hair?: number; colour?: string; grin?: boolean }) {
  const skin = colour ? ['#c98d62', '#a86f48', '#dba67c'][hair % 3] : tone, dark = colour ? INK : '#3a4d5c';
  return (
    <g data-folk={`${x} ${y} ${s}`} transform={`translate(${x} ${y}) scale(${s})`}>
      {hair === 3 && <path d="M46 150V80q4 -58 54 -58t54 58v70z" fill={dark} />}
      <path d="M4 260q0 -88 62 -100h68q62 12 62 100z" fill={colour ?? '#4b6070'} />
      <path d="M52 84q0 -50 48 -50t48 50v14q-2 56 -48 56t-48 -56z" fill={skin} />
      {hair === 1 && <circle cx="100" cy="16" r="19" fill={dark} />}
      {hair === 2 ? <path d="M48 66l10 -44q42 -16 84 2l10 42q-52 -14 -104 0z" fill={colour ? LEAF : '#2f414f'} /> : <path d="M47 84q-4 -62 53 -62t53 62q-14 -30 -53 -32t-53 32z" fill={dark} />}
      {[78, 122].map((cx) => <g key={cx} className="art-blink" style={{ animationDelay: (x % 7) * 0.6 + 's' }}><ellipse cx={cx} cy="96" rx="14" ry="15" fill="#fff" /><g data-eye=""><circle cx={cx} cy="96" r="6.5" fill={INK} /></g></g>)}
      <path d={grin ? 'M82 124q18 18 36 0' : 'M88 130h24'} stroke={dark} strokeWidth="5" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** The menu picture: a grey crowd whose eyes follow the pointer, and one pink shirt. */
export function Crowd({ pride }: { pride: number }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    // Measured once in drawing units, so a moving pointer never makes the browser lay the page out again.
    const eyes = [...el.querySelectorAll<SVGGElement>('[data-eye]')].map((g) => {
      const c = g.firstElementChild as SVGCircleElement, body = g.closest<SVGGElement>('[data-folk]')!;
      const [ox, oy, s] = body.dataset.folk!.split(' ').map(Number);
      return { g, x: ox + s * Number(c.getAttribute('cx')), y: oy + s * Number(c.getAttribute('cy')), px: 0, py: 0 };
    });
    const at = { x: 1180, y: 720 };
    let raf = 0, last = 0;
    const frame = (now: number) => {
      const k = 1 - Math.exp(-22 * Math.min(0.05, (now - last) / 1000 || 0.016));
      last = now;
      let far = 0;
      for (const e of eyes) {
        const dx = at.x - e.x, dy = at.y - e.y, d = Math.hypot(dx, dy) || 1, r = 8 * Math.min(1, d / 60);
        const mx = (dx / d) * r - e.px, my = (dy / d) * r - e.py;
        e.px += mx * k; e.py += my * k;
        far = Math.max(far, Math.abs(mx), Math.abs(my));
        e.g.setAttribute('transform', `translate(${e.px.toFixed(2)} ${e.py.toFixed(2)})`);
      }
      raf = far > 0.05 ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const move = (e: PointerEvent) => {
      // The same fit as preserveAspectRatio "xMaxYMax slice", from the window size.
      const s = Math.max(innerWidth / 1600, innerHeight / 900);
      at.x = 1600 - (innerWidth - e.clientX) / s;
      at.y = 900 - (innerHeight - e.clientY) / s;
      wake();
    };
    wake();
    addEventListener('pointermove', move);
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <svg ref={svg} className="art-crowd" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <rect width="1600" height="900" fill="#ffd98a" />
      <path d="M0 640L260 470L470 580L760 380L1010 560L1260 400L1600 600V900H0z" fill="#fbc96a" />
      {([[850, 300, 1.5, 2, 1], [1090, 250, 1.6, 0, 1], [1330, 290, 1.6, 3, 1], [720, 520, 1.75, 1, 0], [1300, 510, 1.85, 2, 0]] as const).map(([x, y, s, hair, back], i) => (
        <g key={i} className="art-rise" style={{ animationDelay: i * 0.07 + 's' }}><Folk x={x} y={y} s={s} hair={hair} tone={back ? '#8399a8' : '#6f8595'} colour={i < Math.round(pride * 5) ? [LEAF, '#3a78b5', '#7a4fa3', '#d9682b', '#2d6a8f'][i] : undefined} grin={i < Math.round(pride * 5)} /></g>
      ))}
      <g className="art-rise" style={{ animationDelay: '0.45s' }}><g transform="translate(1010 540) scale(1.7)"><Boy mood={pride >= 0.7 ? 'proud' : pride >= 0.35 ? 'hopeful' : 'worried'} /></g></g>
    </svg>
  );
}

const Sky = ({ c }: { c: string }) => <rect width="400" height="300" fill={c} />;
const him = (mood: Mood, x = 110, y = 100, s = 0.92) => <g transform={`translate(${x} ${y}) scale(${s})`}><Boy mood={mood} /></g>;
const board = <><Sky c="#cfe3d6" /><rect x="40" y="24" width="320" height="130" rx="6" fill="#2d5a4c" stroke="#a8743f" strokeWidth="10" /></>;
/** One picture for every ending and secret, by its id. */
const PICTURES: Record<string, ReactNode> = {
  street: <><Sky c="#ffd98a" /><circle cx="200" cy="96" r="70" fill="#fff3d0" /><Folk x={-20} y={70} s={0.8} colour={LEAF} hair={2} grin /><Folk x={260} y={70} s={0.8} colour="#7a4fa3" hair={1} grin /><Folk x={60} y={40} s={0.7} colour="#d9682b" hair={3} grin /><Folk x={200} y={40} s={0.7} colour="#3a78b5" grin />{him('happy')}</>,
  seat: <>{board}<text x="200" y="104" textAnchor="middle" fontSize="42" fontWeight="700" fill={CREAM}>9:00</text>{him('hopeful', 40)}<path d="M264 180h84v120M264 180v120M264 236h84" stroke="#a8743f" strokeWidth="12" fill="none" /></>,
  around: <><Sky c="#a9bcc8" /><path d="M-10 270C110 270 60 130 180 150S260 40 410 60" stroke={CREAM} strokeWidth="26" strokeDasharray="4 34" strokeLinecap="round" fill="none" /><Folk x={10} y={20} s={0.62} hair={1} /><Folk x={270} y={90} s={0.7} hair={2} />{him('sad', 120, 120, 0.85)}</>,
  screen: <><Sky c="#22303c" /><rect x="118" y="14" width="164" height="290" rx="24" fill="#0f151b" /><rect x="130" y="28" width="140" height="276" rx="14" fill="#dfeaf0" /><rect x="142" y="44" width="84" height="22" rx="11" fill="#fff" /><rect x="176" y="74" width="82" height="22" rx="11" fill={PINK} />{him('shy', 122, 130, 0.78)}</>,
  honest: <><Sky c="#ffc9da" /><path d="M36 24h200q20 0 20 20v44q0 20 -20 20h-60l-26 30l-2 -30H36q-20 0 -20 -20V44q0 -20 20 -20z" fill="#fff" /><path d="M136 88q-42 -26 -24 -44q14 -10 24 6q10 -16 24 -6q18 18 -24 44z" fill={PINK} />{him('shy', 180, 100)}</>,
  jokes: <><Sky c={SUN} /><text x="24" y="90" fontSize="64" fontWeight="800" fill="#d9682b" transform="rotate(-10 40 90)">HA</text><text x="290" y="80" fontSize="52" fontWeight="800" fill="#d9682b" transform="rotate(12 300 80)">HA</text><Folk x={-30} y={110} s={0.75} colour={LEAF} hair={3} grin /><Folk x={280} y={110} s={0.75} colour="#3a78b5" grin />{him('happy')}</>,
  short: <><Sky c="#bfe0e6" /><path d="M230 40h120q18 0 18 18v36q0 18 -18 18h-70l-28 24v-24h-22q-18 0 -18 -18V58q0 -18 18 -18z" fill="#fff" /><text x="290" y="90" textAnchor="middle" fontSize="36" fontWeight="800" fill={INK}>Hi.</text>{him('hopeful', 40)}</>,
  gate: <><Sky c="#d98a5a" /><path d="M50 300V60h36v240M314 300V60h36v240" fill="#8a4a2c" /><path d="M40 60Q200 -30 360 60" stroke="#8a4a2c" strokeWidth="18" fill="none" /><path d="M110 90v210M145 80v220M180 74v226M215 74v226M250 80v220M285 90v210" stroke={INK} strokeWidth="7" />{him('scared', 116, 130, 0.8)}</>,
  home: <><Sky c="#4b5d86" /><circle cx="330" cy="60" r="30" fill="#f6edc9" />{him('sad', 100, 70)}<path d="M0 220q100 -40 200 -8t200 -10v98H0z" fill="#c65f7f" /><path d="M0 252q110 -34 200 -8t200 -12" stroke="#e58fa8" strokeWidth="8" fill="none" /></>,
  late: <><Sky c="#e8b2a0" /><circle cx="270" cy="104" r="82" fill="#fff" stroke={INK} strokeWidth="12" /><path d="M270 104V48M270 104l-34 -34" stroke={INK} strokeWidth="11" strokeLinecap="round" />{him('scared', 10)}</>,
  door: <><Sky c="#bcd9cf" /><rect x="220" y="30" width="130" height="270" fill="#a8743f" /><rect x="238" y="50" width="94" height="90" fill="#ffe7a6" /><circle cx="240" cy="180" r="8" fill={SUN} />{him('hopeful', 20)}</>,
  strangers: <><Sky c="#f2c9a0" /><Folk x={-10} y={60} s={0.9} colour="#7a4fa3" hair={3} grin /><Folk x={230} y={60} s={0.9} colour={LEAF} hair={2} grin />{him('shy', 116, 130, 0.8)}</>,
  replies: <><Sky c="#9ccbe0" /><rect x="24" y="30" width="190" height="44" rx="22" fill="#fff" /><rect x="180" y="86" width="196" height="44" rx="22" fill={PINK} /><rect x="24" y="142" width="130" height="44" rx="22" fill="#fff" />{him('happy', 180, 130, 0.8)}</>,
  corners: <><Sky c="#cfe0b8" /><circle cx="70" cy="80" r="80" fill="#5f9a63" /><circle cx="330" cy="60" r="90" fill="#4b8655" /><path d="M58 130h20v170H58zM322 130h20v170h-20z" fill="#7a5233" />{him('happy')}</>,
  again: <><Sky c={CREAM} /><path d="M200 40a100 100 0 1 1 -96 70" stroke={LEAF} strokeWidth="20" strokeLinecap="round" fill="none" /><path d="M76 122l30 -44l28 44z" fill={LEAF} />{him('hopeful', 114, 110, 0.86)}</>,
};
export const Picture = ({ id }: { id: string }) => <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{PICTURES[id]}</svg>;
export const Portrait = ({ mood }: { mood: Mood }) => <svg className="art-boy" viewBox="0 0 200 220" aria-hidden="true"><Boy mood={mood} /></svg>;

// left and top in percent, width in pixels. They leave the meter and the phone free.
const EYES = [[3, 40, 120], [91, 30, 130], [22, 30, 90], [10, 68, 140], [79, 18, 100], [2, 86, 120], [90, 10, 100], [28, 22, 120], [26, 86, 130], [15, 52, 80], [82, 40, 90], [74, 34, 70]];
/** Eyes that open around the edge of the screen and stare at him. More of them the worse it gets. With pride they smile. */
export function Eyes({ level, proud = false }: { level: number; proud?: boolean }) {
  return (
    <div className="art-eyes" aria-hidden="true">
      {EYES.map(([x, y, w], i) => {
        const a = Math.atan2(50 - y, 50 - x), open = level > (i + 0.5) / EYES.length;
        return (
          <svg key={i} viewBox="0 0 120 60" style={{ left: (x < 50 ? x * 0.5 : 100 - (100 - x) * 0.75) + '%', top: y + '%', width: w * 0.52, transform: `rotate(${(i % 3 - 1) * 9}deg) scaleY(${open ? 1 : 0})` }}>
            {[30, 90].map((cx) => proud
              ? <path key={cx} d={`M${cx - 20} 40q20 -34 40 0`} fill="none" stroke={SUN} strokeWidth="9" strokeLinecap="round" />
              : <g key={cx}><path d={`M${cx - 27} 32q27 -38 54 0q-27 32 -54 0z`} fill="#fff" stroke={INK} strokeWidth="4" /><circle className="art-stare" cx={cx + Math.cos(a) * 11} cy={31 + Math.sin(a) * 6} r="8" fill={INK} /></g>)}
          </svg>
        );
      })}
    </div>
  );
}
/** The page at the end of a walk: going home at night, a clock that is too fast, or a street full of friends. */
export function Leaving({ outcome }: { outcome: 'home' | 'late' | 'class' }) {
  const home = outcome === 'home', late = outcome === 'late';
  return (
    <svg className="art-scape" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <rect width="1600" height="900" fill={home ? '#33436a' : late ? '#e8b2a0' : SUN} />
      {home && <>
        <circle cx="820" cy="150" r="62" fill="#f6edc9" />
        <path d="M0 900V640l150 -90l150 90v-60h170v80l130 -100l130 100V900z" fill="#2a3757" />
        <path d="M1150 900V330l230 -170l230 170v570z" fill="#59413f" /><path d="M1110 350l270 -205l270 205" stroke="#a5485b" strokeWidth="44" fill="none" strokeLinejoin="round" />
        <rect x="1390" y="520" width="170" height="380" fill="#ffd98a" /><path d="M1390 520l-92 46v334h92z" fill="#8a5a3c" /><circle cx="1312" cy="730" r="9" fill="#ffd98a" />
        <path d="M1390 900h170l-60 0H1000z" fill="#ffd98a" opacity="0.5" />
        <rect y="850" width="1600" height="50" fill="#222d49" />
      </>}
      {late && <><circle cx="1330" cy="290" r="210" fill="#fff" stroke={INK} strokeWidth="26" /><path d="M1330 290V140M1330 290l64 60" stroke={INK} strokeWidth="24" strokeLinecap="round" /><rect y="820" width="1600" height="80" fill="#c98b78" /></>}
      {!home && !late && <><path d="M700 900L980 560L1180 700L1420 430L1600 600V900z" fill="#fbc96a" /><Folk x={820} y={420} s={1.5} colour={LEAF} hair={2} grin /><Folk x={1330} y={400} s={1.5} colour="#7a4fa3" hair={1} grin /></>}
      <g className="art-rise"><g transform={home ? 'translate(860 470) scale(2)' : 'translate(960 420) scale(2.25)'}><Boy mood={home ? 'sad' : late ? 'scared' : 'proud'} /></g></g>
    </svg>
  );
}
/** Behind the Esc menu: a bench under a tree. Calm, it is a sunny park. The more anxious he is, the darker it gets and the more of them stand around him. */
export function Resting({ level }: { level: 0 | 1 | 2 }) {
  const [sky, sun, hill, leaf, light] = [['#bfe0d4', '#fff3d0', '#8fc3a0', '#4b8655', '#5f9a63'], ['#a9b9c4', '#d5dde1', '#7f9a96', '#4d6f64', '#5e8075'], ['#33344f', '#a5485b', '#26283d', '#1f3038', '#2a3f45']][level];
  return (
    <svg className="art-scape" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <rect width="1600" height="900" fill={sky} />
      <circle cx="800" cy="190" r="78" fill={sun} />
      <path d="M0 900V700Q420 560 860 660T1600 590V900z" fill={hill} />
      <path d="M1390 900V380h64v520z" fill="#7a5233" /><circle cx="1420" cy="230" r="230" fill={leaf} /><circle cx="1250" cy="300" r="140" fill={light} /><circle cx="1560" cy="330" r="150" fill={light} />
      {level === 0 && <path d="M700 230q22 -24 44 0q22 -24 44 0M900 120q16 -18 32 0q16 -18 32 0" stroke={INK} strokeWidth="7" strokeLinecap="round" fill="none" />}
      {level === 1 && <path d="M690 250a50 50 0 0 1 60 -60a70 70 0 0 1 130 10a46 46 0 0 1 20 90H720a30 30 0 0 1 -30 -40z" fill="#e6ecef" />}
      {level === 1 && <><Folk x={610} y={430} s={1.9} hair={2} tone="#6f8595" /><Folk x={1270} y={420} s={1.95} hair={1} tone="#6f8595" /></>}
      {level > 1 && <><Folk x={930} y={210} s={1.65} hair={1} tone="#4a5a6d" /><Folk x={540} y={370} s={2.15} hair={3} tone="#55667a" /><Folk x={1240} y={350} s={2.2} tone="#55667a" /></>}
      <path d="M800 900V600M1420 900V600" stroke="#5e3d25" strokeWidth="26" />
      {[610, 690, 770].map((y) => <rect key={y} x="750" y={y} width="720" height="56" rx="12" fill={level > 1 ? '#7a5540' : '#a8743f'} />)}
      <g className="art-rise"><g transform="translate(910 460) scale(2)"><Boy mood={level === 0 ? 'happy' : level === 1 ? 'worried' : 'scared'} /></g></g>
    </svg>
  );
}
/** What stands behind him on the intro page, another one every day. */
export function Morningscape({ day }: { day: number }) {
  const k = (day - 1) % 5;
  return (
    <svg className="art-scape" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="1600" height="900" fill={['#ffd98a', '#a9cbd6', '#ffc3b0', '#cbe0b4', '#f0d2ec'][k]} />
      {k === 0 && <path d="M700 900L980 560L1180 700L1420 430L1600 600V900z" fill="#fbc96a" />}
      {k === 1 && <g stroke="#eaf5f8" strokeWidth="7" strokeLinecap="round" className="art-rain">{Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${(i * 271) % 1600} ${(i * 173) % 860 - 60}l-16 58`} />)}</g>}
      {k === 2 && <circle cx="1230" cy="470" r="390" fill="#ffe0c2" />}
      {k === 3 && <g fill="#a5c98c"><circle cx="840" cy="720" r="200" /><circle cx="1560" cy="640" r="260" /><path d="M640 900q500 -150 960 0z" /></g>}
      {k === 4 && <path d="M760 900V560l110 -90l110 90v-150h170v110l130 -100l130 100v-190h190v570z" fill="#dfb4da" />}
    </svg>
  );
}
