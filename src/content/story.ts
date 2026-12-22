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

/** Saved talks, used when no AI answer came in time. Reply 1 is honest, 2 is light, 3 is short. */
export const TALKS: Record<string, { replies: [string, string, string]; answers: [string, string, string] }> = {
  ram: { replies: ['Sorry, I thought you were angry.', 'My aunt picked it. I blame her.', 'Uh. Thanks.'], answers: ['Angry? I have wanted that shirt since you turned the corner!', 'Then your aunt has better taste than both of us.', 'Any time. Walk proud, pink shirt.'] },
  bishnu: { replies: ['I froze. I do that.', 'After you, boss.', 'Sorry.'], answers: ['Happens. Bus leaves in two minutes, so.', 'Ha. Fine. That one was good.', 'Yeah, yeah. Go on, you have places to be too.'] },
  gita: { replies: ['I walk alone because it is easier.', 'Only if you walk slowly.', 'Okay.'], answers: ['Same. We can be quiet together.', 'I am the slowest person in this town. Perfect.', 'Okay! See you on this path, then.'] },
  anita: { replies: ['I never know where to sit.', 'Is the tea a trap?', 'I have class.'], answers: ['Nobody does. We all just pick a chair and pretend.', 'Yes. You will come back every day. It works on everyone.', 'Then tomorrow. This chair stays warm.'] },
  hari: { replies: ['I was looking at the ground.', 'What is good here?', 'Oh. Moving.'], answers: ['Well, the ground is not on the menu.', 'The samosa. Do not tell the others, they run out.', 'Good. See? Easy.'] },
  maya: { replies: ['I thought you laughed at me.', 'Is that a real haircut?', 'Nice photo.'], answers: ['At you? No! Look at my hair in this. LOOK at it.', 'My cousin did it. With kitchen scissors.', 'You are too kind. It is a terrible photo.'] },
  suman: { replies: ['I am scared of it too.', 'I studied the first page. Twice.', 'A little.'], answers: ['Really? You look so calm. I feel better now.', 'That is one page more than me!', 'A little is a lot today. Sit near me?'] },
  sita: { replies: ['I almost went home.', 'Does the seat have snacks?', 'Hi.'], answers: ['I know. You came anyway. Come in.', 'Half a biscuit. I was hungry, you were late.', 'Hi. Come on, it is about to start.'] },
};

export const PLACES: Record<Place, { name: string; thought: string }> = {
  lane: { name: 'The park', thought: 'Just walk. Like a person who walks.' },
  teaShop: { name: 'The tea yard', thought: 'Did they stop talking because of me?' },
  college: { name: 'The college', thought: 'Everybody here already has a group.' },
};

/** The inner voice at the door. None is the right one, each changes the walk a little. */
export const THOUGHTS = [
  { text: 'Everyone will stare.', effect: 'You start tense, but running costs less breath.' },
  { text: "Head down. Don't look up.", effect: 'People notice you later, but the breath is harder to time.' },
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
  revealed: 'Oh. That was a nice thing to say.',
  revealedRude: "Okay, rude. I'm still standing though.",
  fled: 'I walked around them and now I feel worse.',
  missed: 'Lost it. Try the next breath.',
  therapist: 'Come back whenever you want.',
  skill: 'You learned to breathe longer.',
  tense: 'My face is hot. Everybody can see it.',
};

export const ENDINGS: Record<Outcome, string> = {
  class: 'You made it to class.',
  home: 'You went home.',
  late: 'Class started without you.',
};

/** One true line about today, with names and places from the walk. Never a score. */
export function quiet(o: { outcome: Outcome; met: string[]; back: string | undefined; helped: boolean; place: Place }): string {
  const others = o.met.filter((n) => n !== 'Sita');
  const names = others.length > 2 ? `${others.length} people` : others.join(' and ');
  if (o.back) return `Yesterday you walked around ${o.back}. Today you two talked.`;
  if (o.outcome === 'class') return names ? `You talked to ${names}, then sat down next to Sita.` : 'Sita moved her bag and you sat down.';
  if (names) return `You talked to ${names} on the way.`;
  if (o.helped) return 'You knocked on the door and talked to someone.';
  return { lane: 'You got out of the house and into the park.', teaShop: 'You got as far as the tea yard.', college: 'You could see the college gate from where you stopped.' }[o.place];
}

export const FINALE = ['You turn the laptop around and show them this game.', 'Sita points at the pink shirt on the screen. "Is that you?"'];

/** The class group on his phone. Most of it has nothing to do with him. x is how far he has walked when it arrives. */
export interface PhoneNote { x: number; from: string; text: string; options?: [string, string, string]; answers?: [string, string, string] }
export const FEED: PhoneNote[] = [
  { x: 5, from: 'Maya', text: 'who has a charger' },
  { x: 17, from: 'Sita', text: 'where are you?', options: ['On my way. Slowly.', 'Thinking of going home.', 'Is my seat free?'], answers: ['slowly is fine, sir is late too', 'come to the tea yard first. then decide', 'yes, my bag is on it'] },
  { x: 41, from: 'Hari', text: 'samosas are almost finished btw' },
  { x: 56, from: 'Suman', text: 'did anyone study for today', options: ['No. Not one page.', 'Is there a test??', 'A little.'], answers: ['ok good, that makes two of us', 'there is always a test', 'send notes. please. I am begging'] },
  { x: 74, from: 'Maya', text: 'found a charger, thanks for nothing' },
  { x: 89, from: 'Sita', text: 'I see a pink shirt. is that you?', options: ['Yes, that is me.', 'No, different pink shirt.', 'Please do not wave.'], answers: ['knew it. I am at the gate', 'ok, tell the other pink shirt to hurry', 'too late, I am waving'] },
];
/** What each person writes in the group after he talked to them. */
export const AFTER: Record<string, string> = {
  ram: 'I need that pink shirt. he told me where it is from',
  bishnu: 'missed my bus. whatever, next one in ten',
  gita: 'found someone who walks as slowly as me',
  anita: 'one more tea on my tab please',
  hari: 'finally someone moved so I can read the menu',
  maya: 'showed him The Photo. he was polite about it',
  suman: 'at least one other person is scared of this test',
  sita: 'he is here!!',
};
