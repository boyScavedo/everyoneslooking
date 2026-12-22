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
  { id: 'sita', name: 'Sita', place: 'college', modelId: 'character-female-a', kind: 'judge', lines: ['IS THAT REALLY YOU?!', 'Is that... really you?', 'It really is you.', "It really is you! I saved you a seat."] },
];

/** What Sita says at the gate, by the number of times he already reached class. */
export const GATE_LINES: Stranger['lines'][] = [
  strangers[7].lines,
  ['YOU?! AGAIN?!', 'You? Again?', 'You again!', 'You again! I hoped you would come.'],
  ['IS THAT YOUR PROJECT?!', 'Is that... your project?', 'That is your project!', "That's your project! So, what did you make?"],
];

export interface Round { replies: [string, string, string]; answers: [string, string, string] }
/** Saved talks, three rounds each, used when no AI answer came in time. Reply 1 is honest, 2 is light, 3 is short. */
export const TALKS: Record<string, { rounds: [Round, Round, Round] }> = {
  ram: { rounds: [
    { replies: ["Is it that bad?", "A shirt. Allegedly.", "Clothes."], answers: ["Bad? No! I had to stop walking.", "Ha! Allegedly the best one here.", "Ha. Yes, I can see that."] },
    { replies: ["I nearly changed it four times.", "It glows in the dark. Probably.", "It is new."], answers: ["Glad you lost that fight with yourself.", "Then we will find you in the fog.", "New and loud. I like it."] },
    { replies: ["Sorry, I thought you were angry.", "My aunt picked it. I blame her.", "Uh. Thanks."], answers: ["Angry? I have wanted that shirt since you turned the corner!", "Then your aunt has better taste than both of us.", "Any time. Walk proud, pink shirt."] },
  ] },
  bishnu: { rounds: [
    { replies: ["I did not see you, sorry.", "This street has two sides, you know.", "Oh."], answers: ["Nobody sees anybody at ten to ten.", "And I like this one.", "Yes, oh. Bus."] },
    { replies: ["I get stuck when people shout.", "Do buses wait for angry people?", "I will move."], answers: ["I was not shouting. This is my face.", "They have not so far.", "Thanks. Seriously."] },
    { replies: ["I froze. I do that.", "After you, boss.", "Sorry."], answers: ["Happens. Bus leaves in two minutes, so.", "Ha. Fine. That one was good.", "Yeah, yeah. Go on, you have places to be too."] },
  ] },
  gita: { rounds: [
    { replies: ["Yes. I am scared of company.", "My friends are invisible.", "Mostly."], answers: ["Me too, before nine. After nine I like it.", "Tell them hi from me.", "Mostly alone, or mostly walking?"] },
    { replies: ["I practise sentences while I walk.", "I was racing that pigeon.", "I like quiet."], answers: ["What did you practise for today?", "The pigeon is winning, sorry.", "Then we skip the small talk."] },
    { replies: ["I walk alone because it is easier.", "Only if you walk slowly.", "Okay."], answers: ["Same. We can be quiet together.", "I am the slowest person in this town. Perfect.", "Okay! See you on this path, then."] },
  ] },
  anita: { rounds: [
    { replies: ["Did I do something wrong?", "Is this chair famous?", "Sorry."], answers: ["No, no. That one has a broken leg.", "Three people fell off it. So, yes.", "For what? You saved the chair."] },
    { replies: ["Everyone looks when I sit down.", "I will stand like a lamp.", "I can stand."], answers: ["They look at the tea, dear. It is hot.", "We have a lamp. Sit.", "You can. But why would you?"] },
    { replies: ["I never know where to sit.", "Is the tea a trap?", "I have class."], answers: ["Nobody does. We all just pick a chair and pretend.", "Yes. You will come back every day. It works on everyone.", "Then tomorrow. This chair stays warm."] },
  ] },
  hari: { rounds: [
    { replies: ["I was not staring, I was lost.", "At greatness, obviously.", "Nothing."], answers: ["Lost at a menu. Been there.", "Then look at the samosas.", "Nothing costs nothing. Read the menu."] },
    { replies: ["Ordering out loud scares me.", "Do you guard this menu?", "I am going."], answers: ["Just point. I point every day.", "Somebody has to.", "Go, go. No, left. LEFT."] },
    { replies: ["I was looking at the ground.", "What is good here?", "Oh. Moving."], answers: ["Well, the ground is not on the menu.", "The samosa. Do not tell the others, they run out.", "Good. See? Easy."] },
  ] },
  maya: { rounds: [
    { replies: ["Please tell me it is not about me.", "I charge for being laughed at.", "Okay."], answers: ["You? No. Come here and look.", "What do you charge? I have ten rupees.", "Not okay! Come and look at this."] },
    { replies: ["Laughing people make me want to run.", "Let me see the evidence.", "Who is that?"], answers: ["Run after this photo. It is worth it.", "Prepare yourself.", "That is ME. In class five."] },
    { replies: ["I thought you laughed at me.", "Is that a real haircut?", "Nice photo."], answers: ["At you? No! Look at my hair in this. LOOK at it.", "My cousin did it. With kitchen scissors.", "You are too kind. It is a terrible photo."] },
  ] },
  suman: { rounds: [
    { replies: ["I think so too, every day.", "Thanks, fortune teller.", "Maybe."], answers: ["Wait, really? You too?", "I was talking about myself, sadly.", "Maybe is better than my chances."] },
    { replies: ["I did not sleep because of it.", "We could fail in alphabetical order.", "Is it hard?"], answers: ["Me neither. Three hours, maybe.", "Then I go after you. Good.", "Nobody knows. That is the scary part."] },
    { replies: ["I am scared of it too.", "I studied the first page. Twice.", "A little."], answers: ["Really? You look so calm. I feel better now.", "That is one page more than me!", "A little is a lot today. Sit near me?"] },
  ] },
  sita: { rounds: [
    { replies: ["I think so. I am not sure today.", "Depends. Who is asking?", "Hi Sita."], answers: ["Then I am sure enough for both of us.", "The person who kept your chair.", "Hi! You remembered my name."] },
    { replies: ["I almost turned around at the tea yard.", "I met half the town on the way.", "I came."], answers: ["But look where you are standing.", "I heard. The group told me everything.", "You came. Look at that."] },
    { replies: ["I almost went home.", "Does the seat have snacks?", "Hi."], answers: ["I know. You came anyway. Come in.", "Half a biscuit. I was hungry, you were late.", "Hi. Come on, it is about to start."] },
  ] },
};

export const PLACES: Record<Place, { name: string; thought: string }> = {
  lane: { name: 'The park', thought: 'Just walk. Like a person who walks.' },
  teaShop: { name: 'The tea yard', thought: 'Did they stop talking because of me?' },
  college: { name: 'The college', thought: 'Everybody here already has a group.' },
};

/** The inner voice at the door. None is the right one, each changes the walk a little. */
export const THOUGHTS = [
  { text: 'Everyone will stare.', effect: 'You start tense, but running costs less breath.' },
  { text: "Head down. Don't look up.", effect: 'People notice you later, but honest words cost more.' },
  { text: "I'm scared. I'm going anyway.", effect: 'You start a little tense, but honest words cost less.' },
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
  quiet: 'Nobody here. I can breathe for a second.',
  quietDone: 'Okay. I have hidden here long enough.',
  revealed: 'Oh. That was a nice thing to say.',
  revealedRude: "Okay, rude. I'm still standing though.",
  fled: 'I walked around them and now I feel worse.',
  missed: 'Lost it. Try the next breath.',
  therapist: 'Come back whenever you want.',
  skill: 'You can run longer now.',
  tense: 'My face is hot. Everybody can see it.',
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
  'You went to college once. You sat at the back, said nothing and left early.',
  'That was two weeks ago. Every morning since, you have put your shoes on and taken them off again.',
  'It is a ten minute walk. Past the park, past the tea yard, through the gate.',
  'From far away, every person on that street sounds angry with you. Today you put on the pink shirt.',
];

export interface Found { id: string; name: string; text: string; hint: string }
export const ENDING_LIST: Found[] = [
  { id: 'street', name: 'The whole street', text: 'You stopped for nearly everyone. Somewhere past the tea yard they turned into people with names, and by the gate three of them were waving.', hint: 'Reach class after talking to seven people.' },
  { id: 'seat', name: 'The saved seat', text: 'The room went quiet for a second when you came in. Then somebody asked for a pen, and that was all.', hint: 'Reach class.' },
  { id: 'around', name: 'The long way around', text: 'You got there, mostly by looking at the ground. Sita was the only one who heard your voice today.', hint: 'Reach class having talked to almost nobody.' },
  { id: 'screen', name: 'Pink shirt on the screen', text: 'It was your turn to show a project. You turned the laptop around and they saw a street, some fog, and a boy in a pink shirt.', hint: 'Reach class on three days.' },
  { id: 'honest', name: 'Said it out loud', text: 'You told people you were scared, one after another, and every one of them nodded. By the gate it was just a thing about you, like the shirt.', hint: 'Reach class and be honest most of the time.' },
  { id: 'jokes', name: 'The funny one', text: 'Someone in the third row repeated your samosa joke. You heard them laugh and for once you knew exactly what about.', hint: 'Reach class with jokes.' },
  { id: 'short', name: 'Few words', text: 'Okay. Hi. Thanks. That was the whole speech, spread over the whole street, and it got you all the way to a chair.', hint: 'Reach class saying as little as you can.' },
  { id: 'gate', name: 'Ten steps short', text: 'You could read the notice board from where you turned around. You know how far it is now. It is not far.', hint: 'Go home from the college yard.' },
  { id: 'home', name: 'Shoes by the door', text: 'You closed the door and stood behind it for a while. The shoes are still on. That is new.', hint: 'Go home before the college.' },
  { id: 'late', name: 'Through the window', text: 'The door was shut. You watched them through the window, and Sita had put her bag on your chair.', hint: 'Run out of time.' },
];
export function endingOf(o: { outcome: Outcome; met: number; arrivals: number; x: number; said: number[] }): string {
  if (o.outcome === 'late') return 'late';
  if (o.outcome === 'home') return o.x >= 80 ? 'gate' : 'home';
  if (o.arrivals === 3) return 'screen';
  if (o.met <= 2) return 'around';
  const all = o.said[0] + o.said[1] + o.said[2], most = o.said.findIndex((n) => n >= all * 0.6);
  if (all && most >= 0) return ['honest', 'jokes', 'short'][most];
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

/** What he thinks each time his thumb is over Send. The message never leaves the phone. */
export const UNSENT = [
  "I can't do it.",
  "They will all read it. I can't do it.",
  "What if nobody answers? I can't do it.",
  "Too long. Too weird. I can't do it.",
  "Tomorrow. I will send it tomorrow.",
  "My thumb said no. I can't do it.",
] as const;
