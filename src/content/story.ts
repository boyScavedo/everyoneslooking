import type { Outcome, Place, Stranger } from '../shared/types';
import { TALKS } from './talks.ts';

/**
 * The story, in words. lines[0] is what fear hears, lines[3] is what was really said.
 * Each sentence turns true step by step and keeps its words. The last stranger is always Sita at the gate.
 */
export const strangers: Stranger[] = [
  { id: 'ram', name: 'Ram', place: 'lane', modelId: 'character-male-b', kind: 'kind', lines: TALKS.ram[0].lines },
  { id: 'bishnu', name: 'Bishnu', place: 'lane', modelId: 'character-male-c', kind: 'rude', lines: TALKS.bishnu[0].lines },
  { id: 'gita', name: 'Gita', place: 'lane', modelId: 'character-female-b', kind: 'kind', lines: TALKS.gita[0].lines },
  { id: 'anita', name: 'Anita', place: 'teaShop', modelId: 'character-female-d', kind: 'kind', lines: TALKS.anita[0].lines },
  { id: 'hari', name: 'Hari', place: 'teaShop', modelId: 'character-male-d', kind: 'rude', lines: TALKS.hari[0].lines },
  { id: 'maya', name: 'Maya', place: 'college', modelId: 'character-female-c', kind: 'kind', lines: TALKS.maya[0].lines },
  { id: 'suman', name: 'Suman', place: 'college', modelId: 'character-male-e', kind: 'kind', lines: TALKS.suman[0].lines },
  { id: 'sita', name: 'Sita', place: 'college', modelId: 'character-female-a', kind: 'judge', lines: TALKS.sita[0].lines },
];

export const PLACES: Record<Place, { name: string; thought: string }> = {
  lane: { name: 'The park', thought: 'Walk to class. Just that. Nobody has to notice.' },
  teaShop: { name: 'The tea yard', thought: 'They looked up. Did they look up at me?' },
  college: { name: 'The college', thought: 'So close. This is where I usually turn back.' },
};

/** The inner voice at the door. None is the right one, each changes the walk a little. */
export const THOUGHTS = [
  { text: 'Everyone will stare.', effect: 'You start tense, but running costs less breath.' },
  { text: "Head down. Don't look up.", effect: 'People notice you later, but honest words help less.' },
  { text: "I'm scared. I'm going anyway.", effect: 'You start a little tense, but honest words help more.' },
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
  quiet: 'No one can see me here. Breathe.',
  quietDone: 'Class will not come to me. Go.',
  revealed: 'Oh. They were being nice. I heard it all wrong.',
  revealedRude: "They're grumpy. That is not the same as hating me.",
  fled: 'I got away. So why does it feel worse?',
  missed: 'That came out wrong. Now it feels worse.',
  therapist: 'Come back whenever you want.',
  skill: 'You can run longer now.',
  tense: 'My face is hot. Everyone can tell.',
};

export const ENDINGS: Record<Outcome, string> = {
  class: 'You made it to class.',
  home: 'You gave up and went home.',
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

type Mood = 'scared' | 'worried' | 'sad' | 'shy' | 'hopeful' | 'happy' | 'proud';
export interface Line { text: string; mood: Mood }
const INTRO_MOODS: Mood[] = ['sad', 'scared', 'worried', 'hopeful'];
const WAKING: Line[] = [
  { text: 'It is raining. The pink shirt is still a bit wet. You put it on.', mood: 'sad' },
  { text: 'You sleep through two alarms and wake up for the third.', mood: 'worried' },
  { text: 'Your aunt says the shirt looks good. Your aunt says that about everything.', mood: 'shy' },
  { text: 'You practise "good morning" in the mirror. The fourth one sounds almost normal.', mood: 'hopeful' },
  { text: 'You are ready ten minutes early, so there are ten minutes left to worry in.', mood: 'worried' },
];
/** What he reads before he leaves. The first morning tells the story, every later one looks back at yesterday. pride is 0 to 1. */
export function opening(o: { day: number; arrivals: number; last: Outcome | null; met: string[]; pride: number }): Line[] {
  if (!o.last) return INTRO.map((text, i) => ({ text, mood: INTRO_MOODS[i] }));
  const back: Line = o.last === 'class'
    ? { text: o.met.length ? `Yesterday you got all the way to class. ${o.met[o.met.length - 1]} knows your name now.` : 'Yesterday you got all the way to class.', mood: 'happy' }
    : o.last === 'late' ? { text: 'Yesterday you stood outside the classroom door and listened. That was further than the day before.', mood: 'sad' }
    : { text: 'Yesterday you turned around. The street does not remember it. Only you do.', mood: 'sad' };
  const look: Line = o.arrivals === 2 ? { text: 'Today you show your project. Everyone will be looking. That is sort of the point.', mood: 'scared' }
    : o.pride >= 0.7 ? { text: "Everyone's looking! Of course they are. Look at this shirt.", mood: 'proud' }
    : o.pride >= 0.35 ? { text: "Everyone's looking? You tried to count them yesterday. It was two people and a dog.", mood: 'hopeful' }
    : { text: "Everyone's looking. You can feel it before you even open the door.", mood: 'scared' };
  return [WAKING[(o.day - 2) % WAKING.length], back, look];
}

export const INTRO = [
  'You went to class once. You sat at the back, said nothing and left early.',
  'That was two weeks ago. Every morning since, you have tied your shoes and untied them again.',
  'It is ten minutes on foot. The park, the tea yard, the gate. All of it full of people.',
  'When you are scared, every voice sounds like it is against you. Today you are going anyway.',
];

export interface Found { id: string; name: string; text: string; hint: string }
export const ENDING_LIST: Found[] = [
  { id: 'street', name: 'The whole street', text: 'You stopped for nearly everyone. Somewhere past the tea yard they turned into people with names, and by the gate three of them were waving.', hint: 'Reach class after talking to seven people.' },
  { id: 'seat', name: 'The saved seat', text: 'The room went quiet for a second when you came in. Then somebody asked for a pen, and that was all.', hint: 'Reach class.' },
  { id: 'around', name: 'The long way around', text: 'You got there, mostly by looking at the ground. Sita was the only one who heard your voice today.', hint: 'Reach class having talked to almost nobody.' },
  { id: 'screen', name: 'Pink shirt on the screen', text: 'It was your turn to show a project. You turned the laptop around and they saw a street, some fog, and a boy in a pink shirt.', hint: 'Reach class on three days.' },
  { id: 'honest', name: 'Said it out loud', text: 'You told people you were scared, one after another, and every one of them nodded. By the gate it was just a thing about you, like the shirt.', hint: 'Reach class and be honest most of the time.' },
  { id: 'jokes', name: 'The funny one', text: 'Someone in the third row repeated your samosa joke. You heard them laugh and for once you knew exactly what about.', hint: 'Reach class with jokes.' },
  { id: 'short', name: 'Arms crossed', text: 'You pushed away half the street and your face was hot the whole way. Sita moved her bag for you anyway.', hint: 'Reach class while pushing people away.' },
  { id: 'gate', name: 'Ten steps short', text: 'You could read the notice board from where you turned around. You know how far it is now. It is not far.', hint: 'Go home from the college yard.' },
  { id: 'home', name: 'Shoes by the door', text: 'You closed the door and stood behind it for a while. The shoes are still on. That is new.', hint: 'Go home before the college.' },
  { id: 'late', name: 'Through the window', text: 'The door was shut. You watched them through the window, and Sita had put her bag on your chair.', hint: 'Run out of time.' },
];
export function endingOf(o: { outcome: Outcome; met: number; arrivals: number; x: number; said: number[] }): string {
  if (o.outcome === 'late') return 'late';
  if (o.outcome === 'home') return o.x >= 80 ? 'gate' : 'home';
  if (o.arrivals === 3) return 'screen';
  const all = o.said[0] + o.said[1] + o.said[2], most = o.said.findIndex((n) => n >= all * 0.6);
  if (all && most === 2) return 'short'; // people he pushed away do not count as met
  if (o.met <= 2) return 'around';
  if (all && most >= 0) return ['honest', 'jokes'][most];
  return o.met >= 7 ? 'street' : 'seat';
}
export const SECRETS: Found[] = [
  { id: 'door', name: 'Somebody was in', text: 'You knocked on the yellow door and it opened.', hint: 'There is a door with a light on.' },
  { id: 'strangers', name: 'Hello, whoever you are', text: 'You said hi to five people you will never meet again.', hint: 'The grey people can hear you.' },
  { id: 'replies', name: 'Typing...', text: 'You answered every question in the group.', hint: 'Leave nobody on read.' },
  { id: 'corners', name: 'Good hiding places', text: 'You know all three quiet corners now.', hint: 'Look behind things.' },
  { id: 'again', name: 'Second try', text: 'You walked around somebody yesterday and talked to them today.', hint: 'Go back to someone you avoided.' },
];
/** What people in the background say when he says hi. */
export const HELLOS = ['Oh! Hi.', 'Hey. Nice shirt.', 'Morning! Cold, no?', 'Hm? Oh, hello.', 'Hi! Do I know you? No? Hi anyway.', 'Is it ten already?', 'Hey, you dropped nothing. Just saying hi back.', 'Hello hello.', 'Sorry, I was miles away. Hi.', 'The tea is good today, go get one.'] as const;

export const FINALE = ['You turn the laptop around and show them this game.', 'Sita points at the pink shirt on the screen. "Is that you?"', "Everyone's looking. You wave."];

/** The class group on his phone. Most of it has nothing to do with him. x is how far he has walked when it arrives. */
export interface PhoneNote { last?: boolean; x: number; from: string; text: string; options?: [string, string, string]; answers?: [string, string, string] }
export const FEED: PhoneNote[] = [
  { x: 5, from: 'Maya', text: 'who has a charger' },
  { x: 17, from: 'Sita', text: 'where are you?', options: ['On my way. Slowly.', 'Thinking of going home.', 'Is my seat free?'], answers: ['slowly is fine, sir is late too', 'come to the tea yard first. then decide', 'yes, my bag is on it'] },
  { x: 28, from: 'Gita', text: 'is it cold outside', options: ['Freezing.', 'I am too nervous to notice.', 'Wear a jacket.'], answers: ['ok two sweaters', 'same, every single day', 'yes mom'] },
  { x: 41, from: 'Hari', text: 'samosas are almost finished btw' },
  { x: 56, from: 'Suman', text: 'did anyone study for today', options: ['No. Not one page.', 'Is there a test??', 'A little.'], answers: ['ok good, that makes two of us', 'there is always a test', 'send notes. please. I am begging'] },
  { x: 74, from: 'Maya', text: 'found a charger, thanks for nothing' },
  { x: 89, from: 'Sita', text: 'I see a pink shirt. is that you?', options: ['Yes, that is me.', 'No, different pink shirt.', 'Please do not wave.'], answers: ['knew it! I am coming down to the gate', 'ok, tell the other pink shirt to hurry', 'too late, I am waving'] },
  { x: 101, from: 'Sita', text: 'sir is here, phones away. I am at the gate, look for me', last: true },
];
/** What each person writes in the group after the first, second and every later talk. */
export const AFTER: Record<string, [string, string, string]> = {
  ram: ['going to buy a pink shirt. do not try to stop me', 'putting the shirt on again. third time today', 'who is bringing cake on friday. asking for two people'],
  bishnu: ['missed my bus. whatever, next one in ten', 'how do you ask if a chair is free', 'puddle at the park gate. you have been told'],
  gita: ['found someone who walks as slowly as me', 'the dog is called MOMO', 'momo says hi. he said it to my shoe'],
  anita: ['the new tea has a first fan', 'pink shirt tea, 20 rupees, ask for the good chair', 'does anyone know a good name for a tea shop'],
  hari: ['finally someone moved so I can read the menu', 'can see all of you now. sorry for you', 'who took the last samosa. it was a trick question, I did'],
  maya: ['showed him The Photo. he was polite about it', 'two likes. TWO. thank you both', 'I need hands for a photo. only hands. do not make it weird'],
  suman: ['at least one other person is scared of this test', 'library at four if anybody wants. no pressure. please', 'chapter five has a duck in it'],
  sita: ['he is here!!', 'here again!! told you', 'project day. everybody sit down'],
};

/** What they write when he pushed them away. */
export const AFTER_COLD = 'I tried to talk to the pink shirt guy. I think I said something wrong';

/** What he thinks each time his thumb is over Send. The message never leaves the phone. */
export const UNSENT = [
  "I can't do it.",
  "They will all read it. I can't do it.",
  "What if nobody answers? I can't do it.",
  "Too long. Too weird. I can't do it.",
  "Tomorrow. I will send it tomorrow.",
  "My thumb said no. I can't do it.",
] as const;
