import type { Outcome, Place, Stranger } from '../shared/types';

/**
 * The story, in words. lines[0] is what fear hears, lines[3] is what was really said.
 * Each sentence turns true step by step and keeps its words. The last stranger is always Sita at the gate.
 */
export const strangers: Stranger[] = [
  { id: 'ram', name: 'Ram', place: 'lane', modelId: 'character-male-b', kind: 'kind', lines: ['WHAT ARE YOU WEARING?!', 'What are you wearing?', 'You are wearing... that shirt.', 'I love that shirt! Where is it from?'] },
  { id: 'bishnu', name: 'Bishnu', place: 'lane', modelId: 'character-male-c', kind: 'rude', lines: ['GET OUT OF MY WAY!', 'Get out of... my way.', "I'm... on my way.", "Move, I'm late. It's not about you."] },
  { id: 'gita', name: 'Gita', place: 'lane', modelId: 'character-female-b', kind: 'kind', lines: ['LOOK AT YOU. ALONE AGAIN.', 'Look at you... alone.', 'You walk alone?', 'You walk alone? I go that way too.'] },
  { id: 'anita', name: 'Anita', place: 'teaShop', modelId: 'character-female-d', kind: 'kind', lines: ["DON'T YOU DARE SIT HERE!", "Don't... sit there.", 'Sit here.', "Sit here, it's warmer. Tea is on me."] },
  { id: 'hari', name: 'Hari', place: 'teaShop', modelId: 'character-male-d', kind: 'rude', lines: ['WHAT ARE YOU STARING AT?!', 'What are you staring at?', 'Are you staring at... the menu?', "You're blocking the menu. Two steps left."] },
  { id: 'maya', name: 'Maya', place: 'college', modelId: 'character-female-c', kind: 'kind', lines: ['WE ARE ALL LAUGHING AT YOU!', 'We are all laughing.', 'We are laughing at... a photo.', "We're laughing at my old photo. Look!"] },
  { id: 'suman', name: 'Suman', place: 'college', modelId: 'character-male-e', kind: 'kind', lines: ["YOU'RE GOING TO FAIL!", 'Going to fail.', "I'm going to fail.", "I'm going to fail. Did you study?"] },
  { id: 'sita', name: 'Sita', place: 'college', modelId: 'character-female-a', kind: 'judge', lines: ["YOU DON'T BELONG HERE!", "You don't... belong here?", 'You belong here.', 'You belong here. I saved you a seat.'] },
];

/** What Sita says at the gate, by the number of times he already reached class. */
export const GATE_LINES: Stranger['lines'][] = [
  strangers[7].lines,
  ['OH NO. YOU AGAIN.', 'Oh... you again.', 'You again!', 'You again! I hoped you would come.'],
  ['WHY ARE YOU EVEN HERE?!', 'Why are you here?', 'You are here.', "You're here! So, what did you make?"],
];

export const PLACES: Record<Place, { name: string; thought: string }> = {
  lane: { name: 'The park', thought: 'Just walk. Like a person who walks.' },
  teaShop: { name: 'The tea yard', thought: 'Every cup went quiet. Or was it quiet before?' },
  college: { name: 'The college', thought: 'They all know where to stand. I never do.' },
};

/** The inner voice at the door. None is the right one, each changes the walk a little. */
export const THOUGHTS = [
  { text: 'Everyone will stare.', effect: 'You start tense, but running costs less breath.' },
  { text: "Head down. Don't look up.", effect: 'Ghosts notice you later, but the breath is harder to time.' },
  { text: "I'm scared. I'm going anyway.", effect: 'You start a little tense, but the breath is easier to time.' },
] as const;

/** Sita's messages in the morning. She remembers yesterday. */
export function morning(o: { day: number; arrivals: number; last: Outcome | null; ranFrom: string[]; met: string[] }): string[] {
  if (!o.last) return ["Hi, it's Sita. You sat behind me on the first day.", 'Nobody has seen you since. Class is at ten.', 'I am keeping a seat. No pressure.'];
  const out: string[] = [];
  if (o.last === 'class') out.push(o.arrivals === 1 ? 'You came! You said four words. I counted.' : 'Two days now. Your seat has a dent in it.');
  if (o.last === 'home') out.push('Missed you yesterday. No questions.', 'I kept the seat. It is still yours.');
  if (o.last === 'late') out.push('I saw a pink shirt outside the window yesterday.', 'You were so close.');
  if (o.ranFrom.length) out.push(`${o.ranFrom[0]} asked me if they scared you.`);
  else if (o.met.length) out.push(`${o.met[o.met.length - 1]} says hi, by the way.`);
  if (o.arrivals === 2) out.push('Today we show our projects. Bring yours.');
  return out.slice(0, 3);
}

export const CAPTIONS = {
  revealed: 'Just a person.',
  revealedRude: "That was it? I'm still here.",
  fled: 'Running helps. For now.',
  missed: 'Too early or too late. Again.',
  therapist: 'One breath at a time. You can come back.',
  skill: 'You learned: longer breath.',
  tense: 'My face is hot. Everybody can see it.',
};

export const ENDINGS: Record<Outcome, string> = {
  class: 'You made it to class.',
  home: 'You went home.',
  late: 'Class started without you.',
};

/** Quiet achievements: one small true line, never a score. */
export const QUIET = {
  back: 'You went back to someone you ran from.',
  stayed: 'You stayed. That was the hard part.',
  help: 'You asked for help. That counts.',
  class: 'You showed up for yourself today.',
  home: 'You also went outside today.',
};

export const FINALE = ['You turn the laptop around. It shows this game.', 'Nobody was looking. One person was waiting.'];
