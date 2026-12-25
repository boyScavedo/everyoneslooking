import type { Talk } from '../shared/types';

/**
 * Saved talks, used when no AI talk came in time. Three meetings per person: first, second, friend.
 * Everybody wants one small thing, and it goes on from meeting to meeting.
 * Reply 0 is honest, 1 is light, 2 pushes the person away and ends the talk.
 * heard is what fear makes of said: the same words, turned against him.
 */
export const TALKS: Record<string, [Talk, Talk, Talk]> = {
  // Needs something to wear to his sister's wedding.
  ram: [
    {
      lines: ['WHAT ARE YOU WEARING?!', 'What are you wearing?', 'You are wearing... that shirt.', 'I love that shirt! Where is it from?'],
      topic: "Ram wants a pink shirt for his sister's wedding.",
      replies: ['Is it that bad?', 'It came with the fog.', "What's it to you?"],
      next: [
        { said: 'Bad? I crossed the road for it! My sister marries on Saturday and I own one grey suit.', heard: 'BAD! I crossed the road to see it. My sister will laugh until Saturday.', replies: ['My aunt sells them. I was scared to wear it.', 'Grey is fine. For a door.', 'Then wear the grey suit.'], then: ["Scared? You're the only colour on this street. Tell her Ram is coming!", 'Ha! My mother said the same. Right. One pink shirt.', 'Oh. The grey suit, then.'] },
        { said: 'Then I need more fog. My sister marries on Saturday. Do they make it in large?', heard: 'Then go back in the fog. Who made that? Why so large?', replies: ["My aunt sews them. She'd like the company.", 'They make it in loud and louder.', 'There is only one. Mine.'], then: ["Warn her that I talk a lot. Actually, don't. I'll warn her.", 'Louder! My sister will cry. Perfect.', "Fine, fine. I'll look somewhere else."] },
        'Nothing. I just liked it. Sorry I asked.',
      ],
    },
    {
      lines: ['YOU! THIS IS YOUR FAULT!', 'This is your fault.', 'This is your... aunt.', "Your aunt made me one! It's your fault I look this good."],
      topic: 'Ram bought the shirt and is afraid to wear it to the wedding.',
      replies: ['Did I do something wrong?', 'Oh no. There are two of us.', "I don't know what you mean."],
      next: [
        { said: "Wrong? No! But it's in the bag. I put it on, saw the mirror and took it off again.", heard: "WRONG. I saw you, I saw the mirror, and I put it back in the bag.", replies: ['I took mine off four times the first day.', 'Mirrors are rude before noon.', 'Maybe leave it in the bag.'], then: ['Four? I did two. So I have two more and then I go out?', "Ha! Then I'll dress in the dark, like a brave man.", 'Yeah. You are probably right.'] },
        { said: 'Two! We could stand at the door and scare the guests. How do you stand all the looks?', heard: 'Two? Stand at the door. You scare the guests. Look at the looks you get.', replies: ["I don't. My heart is going right now.", 'I count them. I am up to nine.', 'I ignore everybody. Like now.'], then: ["Mine too! Look at us. Two pink cowards.", 'Nine! At a wedding I could get three hundred.', 'Right. Message received.'] },
        'The shirt. Your aunt. Never mind.',
      ],
    },
    {
      lines: ['EVERYBODY SAW THE PHOTOS!', 'Everybody saw the photos.', 'Everybody liked the photos.', 'Everybody liked the wedding photos! You have to see them.'],
      topic: 'Ram danced at the wedding in the pink shirt and wants him at the next party.',
      replies: ["I'd like to. Were you nervous?", 'Did the shirt survive?', "I'm busy."],
      next: [
        { said: 'I hid behind the cake for an hour. Then my grandmother pulled me out to dance.', heard: 'You should hide. An hour behind the cake, and nobody would pull you out.', replies: ['I would have stayed behind the cake.', 'Your grandmother sounds dangerous.', 'Sounds embarrassing.'], then: ["Next time I'll hide with you. We'll take the whole cake.", "She's eighty and she asked who sold me the shirt.", 'It was. A bit. I still liked it.'] },
        { said: 'It has curry on it. That means it was a good party. Come to the next one?', heard: 'You had curry on it. Was that a party? Not the next one.', replies: ["I'm bad at parties. Can I leave early?", 'Only if we match.', 'No, thanks.'], then: ["Leave after ten minutes, I'll still say you came.", 'We match, or nobody goes in. Deal.', 'Okay. The door is open anyway.'] },
        'Sure. Some other day, then.',
      ],
    },
  ],
  // Rude because he is late and afraid of his new job.
  bishnu: [
    {
      lines: ['GET OUT OF MY WAY!', 'Get out of... my way.', "I'm... on my way.", "Move, I'm late. It's not about you."],
      topic: 'Bishnu is late for the first day of a new job.',
      replies: ['Sorry. I froze.', 'The path has two sides, you know.', "Don't shout at me!"],
      next: [
        { said: "Then unfreeze, one of us has to. It's my first day at a new job and I can't feel my hands.", heard: "Then freeze. It's one of your jobs. I can't stand here all day.", replies: ['I get that too. I hold my bag straps.', 'Wave them. People will think you are friendly.', 'Not my problem.'], then: ["Bag straps. Huh. That... helps. Don't tell anyone.", "I'm not friendly. But fine. I'll wave at the bus.", 'Nope. It never is.'] },
        { said: 'And I am late on both of them. First day at the new job. Do I look calm?', heard: 'And you are on both of them. Look at you. Calm down.', replies: ["No. But I don't either.", 'Like a man fighting a bus.', 'You look awful.'], then: ['Hm. Two of us, then. I was shouting at the clock, not at you.', "I'll tell them the bus started it. Now move!", 'Great. Just what I needed.'] },
        "I'm not shouting. This is my face. Move.",
      ],
    },
    {
      lines: ['NOT YOU AGAIN!', 'Not you again.', 'You again.', "You again. Good. I'm early for once."],
      topic: 'Bishnu kept the job but eats his lunch alone.',
      replies: ['I nearly turned around when I saw you.', 'Who are you and where is Bishnu?', 'I was just leaving.'],
      next: [
        { said: 'People do. At work they eat lunch at one table and I eat at the other one.', heard: 'People do turn around. They eat at one table. You eat at the other one.', replies: ['I know that table. I sit there too.', 'Is the food better at yours?', 'Maybe stop shouting at them.'], then: ['Then you know. Tomorrow I ask if the chair is free. Once. That is all.', "It's the same food. It just tastes of wall.", 'Yeah. Thanks for the tip.'] },
        { said: "Ha. He got up at five. The boss said my work was good and I didn't know what to say.", heard: "Ha. Get up earlier. Your work isn't good. I don't know what to say.", replies: ["I never know either. I just go red.", 'Try "I know". Very loud.', 'You could try being nice.'], then: ['I went red too! I said "bus" and walked away.', 'He would throw me out. Ha. Maybe on Friday.', 'I was being nice. This was it.'] },
        'Fine. Leave. I was only saying hello.',
      ],
    },
    {
      lines: ['STAND STILL!', 'Stand still.', 'Stand still a second.', "Stand still, there's a puddle. You're welcome."],
      topic: 'Bishnu asked for the free chair at lunch and it worked.',
      replies: ['Thanks. I was looking at my feet.', 'My shoes owe you their life.', 'I saw it myself.'],
      next: [
        { said: 'I look at mine too. But I asked about that chair yesterday. They said "sure".', heard: 'Look at you. They asked who you were yesterday. Nobody was sure.', replies: ['Was it scary?', 'One "sure"! Alert the newspapers.', 'So? It is a chair.'], then: ['Worse than the bus. Then somebody passed me the pickle and it was over.', "Ha! Front page. Man sits down.", "It's a chair. Right. Forget it."] },
        { said: 'Shoes first, then you. I have a lunch table now. They laugh a lot. It is awful. I like it.', heard: 'Your shoes, and then you. They laugh a lot at my table. It is awful.', replies: ['I hope I get a table one day.', 'Careful, you almost smiled.', 'Good for you, I suppose.'], then: ["You will. Ask about one chair. Not the table. One chair.", "I did not. It's the sun. There's no sun? Then it's gas.", 'Hm. Yes. Good for me.'] },
        'Then swim next time.',
      ],
    },
  ],
  // Afraid of the dog at the tea yard.
  gita: [
    {
      lines: ['LOOK AT YOU. ALONE AGAIN.', 'Look at you... alone.', 'You walk alone?', 'You walk alone? I go that way too.'],
      topic: 'Gita is afraid of the dog at the tea yard.',
      replies: ["Yes. It's easier than talking.", 'Me? Alone? I have my bag.', 'So what? Stop watching me.'],
      next: [
        { said: "I do it too. Only the dog at the tea yard scares me. I go round the whole block for it.", heard: 'Only you do it. The dog at the tea yard would go round the block to miss you.', replies: ['I go the long way too. Because of people.', 'Maybe the dog goes round the block for you.', "It's only a dog."], then: ['Then you take the people and I take... no, you take the dog too.', 'Ha! We keep missing each other. How sad.', 'I know it is. That does not help.'] },
        { said: 'Good bag. Mine is a bad guard. There is a dog at the tea yard and it just hangs there.', heard: 'Bad bag. Even the dog at the tea yard would not hang around with you.', replies: ['I could walk past it with you. Slowly.', 'We throw the bags and run.', 'Then go another way.'], then: ['Slowly is good. If I grab your sleeve, say nothing.', 'My lunch is in there. The dog would love me for ever!', 'I do. Every day. It is a long way.'] },
        "I wasn't watching. I only thought we could... okay.",
      ],
    },
    {
      lines: ['IT KNOWS YOUR NAME!', 'It knows your name.', 'It has a name.', 'The dog has a name! It is called Momo.'],
      topic: 'Gita found out that the dog is called Momo and wants to feed it.',
      replies: ['That makes it less scary. A bit.', 'Named after its favourite food?', 'Great. A dog. With a name.'],
      next: [
        { said: "I thought so too. So I bought it a biscuit. That was three days ago. It's still in my pocket.", heard: 'I thought it was you. Three days ago you said nothing. It is still the same.', replies: ['I have a message like that. Never sent it.', 'By now the biscuit is afraid of you.', 'Just throw it.'], then: ['Then today: I give the biscuit and you press send. Or we both run.', 'Poor biscuit. It has heard me practise the whole speech.', 'If I could just do it, I would have.'] },
        { said: 'Its favourite food is shoes. The tea man told me. I actually asked him. Me!', heard: 'It hates your shoes. The tea man told me. Everybody asked him.', replies: ['You asked a stranger? How?', 'I am wearing my second best shoes. Lucky.', 'You could have asked weeks ago.'], then: ['I counted to three and my mouth did it at two.', "Then walk on the outside. I'll cover you.", 'Yes. I could have. Thank you.'] },
        'It was funnier in my head.',
      ],
    },
    {
      lines: ["EVERYONE HEARD YOU!", 'Everyone heard you.', 'Everyone heard me.', 'Everyone heard me read in class! Well, the first row did.'],
      topic: 'Gita read out loud in class and Momo now follows her around.',
      replies: ['I could never do that. How was it?', 'The first row is the best row.', "I wasn't there."],
      next: [
        { said: 'My knees made more noise than I did. But then it was over and I was still there.', heard: 'You make more noise than my knees. When is it over? You are still there.', replies: ['Still there. I should remember that.', 'Your knees should get their own microphone.', 'So it went badly.'], then: ["Write it on your hand. I did. Look, it's still a bit blue.", 'They would talk about you. They like you.', "No! It... did it? I thought it went well."] },
        { said: 'One of them clapped. By mistake, I think. Momo waits for me at the gate now, you know?', heard: 'One of them clapped by mistake. Nobody waits for you at the gate, you know.', replies: ['I walked here faster because I knew you would be here.', 'So you have a guard with bad breath.', 'I still do not like dogs.'], then: ['Really? Then I have two people. One of them is a dog.', 'The worst breath. I love him so much.', 'He knows. He is trying.'] },
        'I know. I would have told you about it. Now I did.',
      ],
    },
  ],
  // Makes tea at the yard and wants to open her own place.
  anita: [
    {
      lines: ["DON'T YOU DARE SIT HERE!", "Don't... sit there.", 'Sit here.', "Sit here, it's warmer. Tea is on me."],
      topic: 'Anita has a new tea recipe and is afraid that nobody will like it.',
      replies: ['Sorry. Did I do something wrong?', 'Is this seat for important people?', "Fine. I didn't want to sit anyway."],
      next: [
        { said: 'No! That chair has three legs. Your hands are shaking. Hold this cup, it is a new recipe.', heard: 'No! Look, your hands are shaking. Even the chair wants you off. Hold still.', replies: ['They do that around people. This is really good.', 'I taste ginger. And more ginger.', "I've had better."], then: ['Really? I was scared to put it on the menu! Drink. Slowly.', 'Too much? I knew it! No, wait, you are smiling.', 'Ah. I was up all night with it.'] },
        { said: 'Today that is you. But not that chair, it bites. Will you test something for me? Honestly?', heard: 'Not you. Not today. Not that chair. Honestly, who asked you?', replies: ['I will try. I am bad at saying bad things.', 'Is it legal?', 'Test it yourself.'], then: ['Then your face will tell me. There! It said "more sugar".', 'It is tea. Mostly. Ha! You drank it all!', 'I did. Eleven cups. I cannot feel my tongue.'] },
        'Wait, no, the chair is broken! Oh. He is gone.',
      ],
    },
    {
      lines: ['I TOLD EVERYBODY ABOUT YOU!', 'I told everybody about you.', 'I told everybody about your tea.', 'I told everybody about your tea! It is on the board now.'],
      topic: 'Anita put his tea on the menu and wants to open her own place.',
      replies: ['Everybody? I need to sit down.', 'Do I get a percentage?', 'Take it off the board.'],
      next: [
        { said: 'The good chair. There. I only wrote "Pink Shirt, 20 rupees". Three people ordered it.', heard: 'Not the good chair. Three people saw a pink shirt and ordered you out.', replies: ['Three people. That is a lot of people.', 'Only twenty? I feel cheap.', 'You should have asked me.'], then: ['One of them asked if you were real. I said on good days.', 'Fine, twenty-five. With a biscuit you are thirty.', 'I should have. I will wipe it off.'] },
        { said: 'One free cup in ten. I am saving, you know. For my own place. Four tables. Is that silly?', heard: 'You? Free? I am saving that for my own people. Four of them. You look silly.', replies: ['No. I would come. Early, when it is empty.', 'Four tables, twelve legs. Knowing your chairs.', 'There are enough tea shops.'], then: ['Then the first table is yours. In the corner, back to the wall.', 'Eleven! One always goes missing. Ha!', 'That is what my father says.'] },
        'Okay. I will take it off. It was meant kindly.',
      ],
    },
    {
      lines: ['YOU ARE THE PROBLEM!', 'You are the problem.', 'You have... a problem?', 'You look like you have a problem. I have two chairs.'],
      topic: 'Anita found a small room for her tea shop and signs for it next week.',
      replies: ['Just a loud morning in my head.', 'My problem is that I have no tea.', 'I am fine.'],
      next: [
        { said: 'Mine too. I found a room for the shop. I sign next week. I have not slept since.', heard: 'Too loud. I found no room for you. I have not slept since you came.', replies: ['Are you happy or scared? I mix them up.', 'Tea people cannot sleep. It is the tea.', 'Then do not sign.'], then: ['Both! Is there one word for both? There should be.', 'It is the tea! Why did nobody tell me?', 'I might not. You sound like my head.'] },
        { said: 'Solved. Now mine: the new shop needs a name and I only have bad ones.', heard: 'Not solved. You need a new name. I only have bad ones for you.', replies: ['Call it The Good Chair. I felt safe in it.', 'Three Legs. Everyone will come to look.', 'Nobody reads the name.'], then: ['The Good Chair. Oh. I have to go and look at the wall for a minute.', 'Three Legs! They will think it is about the dog!', 'I will. Every morning.'] },
        'You always say that. The chair stays here.',
      ],
    },
  ],
  // Lost without his glasses, too proud to say so.
  hari: [
    {
      lines: ['WHAT ARE YOU STARING AT?!', 'What are you staring at?', 'Are you staring at... the menu?', "You're blocking the menu. Two steps left."],
      topic: 'Hari forgot his glasses and cannot read the menu.',
      replies: ['Nothing. I got lost in my head.', 'I was admiring your moustache.', 'I can look where I like.'],
      next: [
        { said: 'Well, your head is in front of the menu. Read it to me. My glasses are at home.', heard: 'Well, your head is the problem. I can read you without my glasses.', replies: ['Samosas, twenty. Ordering out loud scares me.', 'Samosas. Samosas. And, new, samosas.', 'Read it yourself.'], then: ["Then point at it. I always point. Get one before they're gone.", 'My kind of menu. Give me the third one.', "I can't, that is the... oh, go away."] },
        { said: 'I have no moustache. That is how bad... no, I am the one without glasses. What does it say?', heard: 'You have no manners. That is how bad it is. I can see it without glasses.', replies: ['Samosas. And I am sorry, I talk rubbish when I panic.', 'It says "Hari pays for two".', 'It says nothing.'], then: ['I shout when I cannot see. So. We both got one wrong.', 'It does not! Does it? I cannot check! Fine. Two.', 'Very funny. I will starve, then.'] },
        'Then look. But not in front of the samosas.',
      ],
    },
    {
      lines: ['I SEE YOU!', 'I see you.', 'I see... you!', 'I see you! New glasses. So that is your face.'],
      topic: 'Hari has new glasses and is unsure about them.',
      replies: ['Oh no. Is it okay?', 'Sorry. It is the only one I have.', 'Stop looking at it.'],
      next: [
        { said: 'It is a normal face. You looked much angrier when you were blurry. Everybody did.', heard: 'It is not a normal face. You look angry. Everybody says so.', replies: ['People look angry to me too. Without the blur.', 'I should stay blurry. It has style.', 'You look angrier.'], then: ['Then you need glasses for the inside. If I find a shop, I will tell you.', 'You had more authority, I admit it.', 'Ha. That one I earned.'] },
        { said: 'It will do. But these. Be honest. My wife says owl. My son only laughed.', heard: 'It will not do. Be honest. My wife and son laughed when you came.', replies: ['They suit you. I would be scared to choose too.', 'A respected owl. With a pension.', 'Your son is right.'], then: ['I took an hour. The man closed the shop around me.', 'With a pension! I will tell her that. Hoo.', 'Hm. He usually is.'] },
        'Fine. I will look at the samosas. They like it.',
      ],
    },
    {
      lines: ['YOU ARE LATE! AGAIN!', 'You are late again.', 'You are late. I waited.', 'You are late. I kept you the last samosa.'],
      topic: 'Hari keeps a samosa for him and is learning to read poems out loud.',
      replies: ['You waited? For me?', 'Is it still warm or is it history?', "I'm not hungry."],
      next: [
        { said: 'For the samosa. You were near it. Sit. I can read again, so I read poems. Do not laugh.', heard: 'Not for you. You were near it. Sit down, read this, and they will laugh.', replies: ['I will not. I write things and hide them.', 'Do they rhyme with samosa?', 'Poems? You?'], then: ['Then we trade. One of mine, one of yours. No faces.', 'One does. It is the best one. Mimosa. Do not tell.', 'Me. Yes. Forget I said it.'] },
        { said: 'It is a historic samosa. Eat it. You look less like a ghost than last week, you know.', heard: 'You are history. You look like a ghost. Everybody knew it last week.', replies: ['I feel a bit less like one. Some days.', 'You should have seen me blurry.', 'And you look older.'], then: ['Some days is how it starts. With knees it goes the other way.', 'Ha! I did! Terrible!', 'I am older. That is how I got the samosa.'] },
        'It is not about hunger. Never mind. I will eat it.',
      ],
    },
  ],
  // Laughs at herself first, so nobody else can.
  maya: [
    {
      lines: ['WE ARE ALL LAUGHING AT YOU!', 'We are all laughing.', 'We are laughing at... a photo.', "We're laughing at my old photo. Look!"],
      topic: 'Maya wants to post a terrible childhood photo of herself.',
      replies: ['At me? Please say no.', "If it's my face, I want a share.", "Laugh, then. I don't care."],
      next: [
        { said: 'At you? No! At this. Me in class five. My cousin cut my hair. Should I post it?', heard: 'At you! No? Look at this. It is you. Should I post it?', replies: ["I couldn't. You're braver than me.", 'Yes. People need to see that fringe.', 'Only if you want to be laughed at.'], then: ["I'm not brave, I'm sweating. Okay. Three, two... you press it.", "Posting! If it goes wrong, I'll say you made me.", "Oh. Then maybe I won't."] },
        { said: 'Your face is fine! Mine is the disaster. Look. Guess what this is. I was ten.', heard: 'Your face is a disaster. Look. Guess who was fine until you came.', replies: ['Is it you? I am scared to guess wrong.', 'A mushroom in a school uniform.', 'No idea. It looks awful.'], then: ["Correct! And look, you were scared and right.", 'That is my caption! Can I use it? I am using it.', "It's me. But yes. Okay."] },
        'Nobody was... hey, it was not about you!',
      ],
    },
    {
      lines: ['NOBODY LIKES YOU!', 'Nobody likes you.', 'Nobody liked... it.', 'Nobody liked my photo! Only you and my mother.'],
      topic: 'Maya posted the photo and it got two likes.',
      replies: ['I stared at the button for ten minutes.', 'Your mother has great taste.', 'What did you expect?'],
      next: [
        { said: 'Ten? I looked every two minutes all night. I pretend that I do not care. I am good at it.', heard: 'Ten minutes? Nobody looked. They pretend to care. They are good at it.', replies: ['You are. I thought you were never scared.', 'You should win a prize. Out of ten likes, two.', 'It is only a photo.'], then: ['All the time! I just do it louder than you.', 'Rude! And funny. Mostly rude. Say it again.', 'That is what I keep telling myself.'] },
        { said: 'She wrote "who cut that". She cut it! She forgot! So, do I delete it?', heard: 'She said "who is that". We all forgot you. So, do we delete you?', replies: ['Leave it. It made my morning less heavy.', 'No. Frame it. Send her the bill.', 'Yes, delete it.'], then: ['Oh. Okay. Then it was for one person. That is enough people.', 'With interest since class five!', 'Okay. Done. Gone.'] },
        "I don't know. A bit more than two. Forget it.",
      ],
    },
    {
      lines: ['DO NOT MOVE!', 'Do not move.', 'Do not move, please.', 'Do not move! The light on you is so good.'],
      topic: 'Maya takes photos of people and wants to show them at college.',
      replies: ['Please, I hate being in photos.', 'Get my good side. It is the back.', 'Put that away.'],
      next: [
        { said: 'Then I will not. Promise. I only take people who say yes. It is for the college wall.', heard: 'Then I will. I only take people like you. The whole college will see it.', replies: ['Maybe my hands. Not my face. Not yet.', 'Take my shirt. It has always wanted this.', 'Nobody will look at that wall.'], then: ['Hands are perfect. Look, they are not even shaking.', 'The shirt says yes! It never even asked you!', 'You might. That would be one.'] },
        { said: 'Click. It is honestly nice. You look like you are going somewhere. Do you want to see?', heard: 'Click. Honestly? You look like you should be going. Do you want to see?', replies: ['Okay. Quickly. Before I change my mind.', 'Is that me? Who let him out?', 'Delete it.'], then: ['See? That is what we see. All of us. All the time.', 'You did! You let him out! Every morning!', 'Deleted. Look, it is gone. I should have asked.'] },
        'Okay. Sorry. It is away.',
      ],
    },
  ],
  // Sure he will fail, too shy to ask the teacher.
  suman: [
    {
      lines: ["YOU'RE GOING TO FAIL!", 'Going to fail.', "I'm going to fail.", "I'm going to fail. Did you study?"],
      topic: 'Suman does not understand chapter four and is afraid to ask.',
      replies: ['I know. I think so too.', 'Great, we can fail as a team.', "You don't know anything about me."],
      next: [
        { said: 'You too? I meant me! I read chapter four until the letters moved. Do you get it?', heard: 'You too. I meant you! Even the letters moved away. You will never get it.', replies: ['No. I was too scared to ask in class.', 'I understood the page number.', 'Of course. It was easy.'], then: ["Same! If I ask, will you stand next to me? You don't have to talk.", 'It is page ninety! I got that too! We are not hopeless.', 'Oh. So it is only me.'] },
        { said: 'You would be captain. But listen, sir answers questions after class. I never dare to go.', heard: 'You as captain? Listen, nobody answers you after class. Do not dare to go.', replies: ['I never went either. I practised it, though.', 'We go in back to back, like in films.', 'So go. Who is stopping you?'], then: ['You practised? I have it on a card! Look! Two cards!', 'And if he asks us something, we jump out of the window. Ground floor.', 'Me. I am. That is the whole problem.'] },
        'No, me! I meant me! Oh, great. Now this too.',
      ],
    },
    {
      lines: ['HE ASKED ABOUT YOU!', 'He asked about you.', 'He asked about... us.', 'Sir asked about us! He said our question was good.'],
      topic: 'Suman asked the teacher a question and wants to study together.',
      replies: ['Good? My stomach still hurts from it.', 'Our question? You mean your two cards.', 'Leave me out of it.'],
      next: [
        { said: 'Mine too! But half the class wrote the answer down. They did not get it either!', heard: 'You hurt mine too. Half the class wrote it down. They get it. You do not.', replies: ['All this time I thought it was only me.', 'We are heroes of the back row.', 'That does not help me.'], then: ['Everyone thinks that! We should put up a sign!', 'They should name chapter four after us.', 'No. I suppose not.'] },
        { said: 'You held the second card! Listen, I sit in the library at four. It is very quiet there. So.', heard: 'You held us back. Listen, it is quiet in the library when you are not there.', replies: ['I would like that. I may not talk much.', 'Was that an invitation or a weather report?', 'I study better alone.'], then: ['You should hear how much I do not talk. Four o clock.', 'I do not know! I have never done one! Four?', 'Sure. Everybody does. It was just an idea.'] },
        'Right. Sorry. I said "we". I will say "I".',
      ],
    },
    {
      lines: ['DID YOU SEE YOUR MARK?!', 'Did you see your mark?', 'Did you see my mark?', 'Did you see my mark? I passed! By one point!'],
      topic: 'Suman passed by one point and wants to help the new students.',
      replies: ['I am so happy for you. And a bit jealous.', 'One point! Do not spend it all at once.', 'Only one?'],
      next: [
        { said: 'Be jealous of this: sir wants me to help the first years. Me. In front of people.', heard: 'Be jealous. Sir wants people to help you. In front of the first years.', replies: ['You helped me already. I did not notice you were scared.', 'Take the cards. Take forty cards.', 'Poor first years.'], then: ['I was terrified! You really did not see it? Really?', 'I have made sixty. They are in colours.', 'That is what I thought too.'] },
        { said: 'I am keeping it. In a frame. You and I should do chapter five. It has pictures.', heard: 'Keep it. You and I should not do chapter five. You are not in the picture.', replies: ['Yes. I like it more when it is two of us.', 'Pictures? They have gone soft.', 'Do it without me.'], then: ['Me too. I read louder in my head when you are there.', 'One of them is a duck. I do not know why. We will find out.', 'Okay. I will tell you about the pictures.'] },
        'One is the number between fail and not. I like it.',
      ],
    },
  ],
  // Keeps the seat. Which talk it is follows the days he reached class, not the talks.
  sita: [
    {
      lines: ['IS THAT REALLY YOU?!', 'Is that... really you?', 'It really is you.', 'It really is you! I saved you a seat.'],
      topic: 'Sita saved him a seat and waited at the gate.',
      replies: ['Yes. Is that bad?', 'Depends. Who is asking?', 'Why is everyone asking me things?'],
      next: [
        { said: 'Bad? I have been watching this gate since half past nine. Was it hard to come?', heard: 'Bad. Everyone has been watching you since half past nine. Was it hard to come?', replies: ['Yes. I nearly went home. More than once.', 'Ten minutes. It felt like a year.', 'Why do you care?'], then: ['But here are your shoes, at the gate. Come. Be nervous next to me.', 'Then happy new year. Your chair is by the window.', 'Because it is a nice chair, and it was empty. Come in.'] },
        { said: 'The person who guards your chair. Someone wanted it. I put my bag on it and looked angry.', heard: 'The person in your chair. Everyone wanted it. We looked at your empty place and were angry.', replies: ['You did that? You do not even know me.', 'Show me the angry look.', 'I did not ask for that.'], then: ['You lent me a pen on the first day. I still have it. Sorry.', 'Like this. No? It worked on Suman!', 'I know. You can sit anywhere. I will keep it free anyway.'] },
        'Sorry. I am just happy to see you. Door is open.',
      ],
    },
    {
      lines: ['YOU?! AGAIN?!', 'You? Again?', 'You again!', 'You again! I hoped you would come.'],
      topic: 'Sita gave him his pen back and asked him to eat lunch with her.',
      replies: ['I was not sure until the last corner.', 'I left my chair here.', 'I can go home again.'],
      next: [
        { said: 'I saw you stop there. I wanted to shout something nice and then I did not dare.', heard: 'I saw you stop there. We all did. Someone wanted to shout something.', replies: ['You did not dare? You?', 'What would you have shouted?', 'Good that you did not.'], then: ['Me! I practise too, you know. On the stairs. The stairs like me.', '"Nice shirt!" Terrible. The whole street says that.', 'Yes. That is what I thought. Come on.'] },
        { said: 'It missed you. It has a dent now. Will you eat lunch with us, or do you need quiet?', heard: 'Nobody missed you. We eat lunch. You need to be quiet.', replies: ['Ten minutes with you, then quiet. Is that okay?', 'Does the chair come too?', 'I need everybody to stop asking.'], then: ['That is the best plan anybody ever made about lunch.', 'The chair is family now.', 'Okay. No more questions. After this one: coming?'] },
        'You can. But you are here now, and it is starting.',
      ],
    },
    {
      lines: ['IS THAT YOUR PROJECT?!', 'Is that... your project?', 'That is your project!', "That's your project! So, what did you make?"],
      topic: 'Sita wants to see the game he made about the walk to class.',
      replies: ['A game. About this street. About being scared.', 'A walking simulator. With tea.', 'Nothing. It is nothing.'],
      next: [
        { said: 'About being scared? And you will show that to everybody? Is there somebody like me in it?', heard: 'You are scared. And everybody will see that. Nobody would like to be in it.', replies: ['You stand at the gate. You are why he gets there.', 'You are the final boss.', 'No.'], then: ['Oh. No, I am fine. There is fog in my eye. Go in, go in.', 'Ha! What is my special move? The bag on the chair?', 'Liar. Go and show them.'] },
        { said: 'I would play that. Does he get there, in the end? Do not tell me. No, tell me.', heard: 'I would not play that. He never gets there in the end. Do not tell them.', replies: ['Not every day. But he goes again.', 'Only if you talk to everybody.', 'Play it yourself.'], then: ['Then it is a good game. Come. They are waiting, and it is okay.', 'Everybody? Even Bishnu? That is hard mode.', 'I will. I am first in the line.'] },
        'I saw the pink shirt on the screen. It is not nothing.',
      ],
    },
  ],
};
