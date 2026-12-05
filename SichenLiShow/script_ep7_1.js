// THE SICHEN LI SHOW: S1E7 "Bronia Has Gone Missing" (part 1)
// A-plot: Julie + Chemmy (reluctant partner) hunt for Bronia, with Maciej as client and Raaf on cameras.
// B-plot: Reshman + Lars launch a true-crime podcast and invent theories. Sichen cameo: unplugged mic.
// new: bg primary | props tape, outline, mics | monitor tiny, tiny2 | sfx siren, xylo, kids, plug, unplug, clue, sneeze | music case, pod, tiny | scene.music override
const EPISODE7 = [];

EPISODE7.push({
  title:'Cold Open', bg:'detention', music:'drone',
  cast:[],
  props:[['schooldesk',330],['schooldesk2',620]],
  lines:[
    ['', "Friday morning. 7:58 AM. Detention.", 'sfx:tick', 'ALL:n'],
    ['', "Maciej arrives early, like every day, to say good morning to Bronia.", 'enter:P:200', 'P:h'],
    ['P', "Dzień dobry, Bronia! Good morning, my beautiful girl. Today we polish your...", '', 'P:h'],
    ['', "Bronia is not there.", 'sfx:cricket', 'P:o'],
    ['P', "...treads?", '', 'P:o'],
    ['P', "Bronia?", 'move:P:760', 'P:o'],
    ['', "There is only a clean, tank-shaped patch on the dusty floor.", 'sfx:wind', 'P:o'],
    ['P', "GDZIE JEST BRONIA?! KTOŚ UKRADŁ MÓJ CZOŁG!", 'shake|sfx:roar', 'P:a'],
    ['', "[Translation: “Where is Bronia?! Someone stole my tank!”]", '', 'P:a'],
    ['', "Mr. Hare passes the door holding a coffee.", 'enter:K:1120', 'K:n,P:a'],
    ['K', "Why is a student shouting in the detention room at eight in the morning?", '', 'K:c'],
    ['P', "Bronia is gone, sir. Someone has taken her.", '', 'P:sad'],
    ['K', "Is Bronia a student?", '', 'K:c'],
    ['P', "She is a one-to-sixteen scale model of a Polish 7TP light tank.", '', 'P:s'],
    ['K', "Then it is not a school matter. Fill out a lost property form.", '', 'K:n'],
    ['P', "LOST PROPERTY?! She is not a GLOVE!", 'shake', 'P:a,K:o'],
    ['K', "Form B-7. The blue one.", 'exit:K', 'K:n'],
    ['P', "...Fine. If the school will not help me, I know someone who will.", '', 'P:s'],
    ['', "Maciej takes out a crumpled business card. It smells like pears.", 'note:JULIE INVESTIGATES • cases solved: 1 (probably) • payment in pears', 'P:s'],
  ]
});

EPISODE7.push({ title:'TITLE', bg:'title', cast:[], lines:[['TITLE','THE SICHEN LI SHOW'],['TITLE','Episode 7: "Bronia Has Gone Missing"']] });

EPISODE7.push({
  title:'The Detective', bg:'hallway',
  cast:[['U',760]],
  lines:[
    ['', "The East Hall. Julie is eating a pear and staring at a locker for no reason.", 'sfx:crunch', 'U:s'],
    ['U', "Every locker tells a story. This one says: somebody in here owns too many socks.", '', 'U:s'],
    ['', "Maciej approaches, holding the business card like a prayer.", 'enter:P:320', 'P:sad,U:o'],
    ['P', "Julie. I need a detective.", '', 'P:sad'],
    ['U', "You need THE detective. Who's missing? Brother? Hamster? Homework?", '', 'U:h'],
    ['P', "My tank.", '', 'P:sad'],
    ['U', "...The big green one that shoots confetti?", '', 'U:o'],
    ['P', "She is a 7TP. The confetti was a modification. For Talent Night.", '', 'P:s'],
    ['U', "I'll take the case. My fee is three pears a day, plus expenses.", 'sfx:clue', 'U:s'],
    ['P', "What are the expenses?", '', 'P:c'],
    ['U', "More pears.", '', 'U:s'],
    ['', "Chemmy walks past, sees them, and stops. He can't help himself.", 'enter:C:1100', 'C:c'],
    ['C', "You're hiring JULIE? Last month she arrested a vending machine.", '', 'C:s,U:a'],
    ['U', "It knew what it did.", '', 'U:a'],
    ['C', "It ate a coin. That's its whole job.", '', 'C:s'],
    ['U', "Every great detective needs a partner. Someone to doubt them. Someone to be wrong out loud.", '', 'U:s'],
    ['C', "I'm not your partner.", '', 'C:a'],
    ['U', "Too late. You've been deputized.", 'note:DEPUTY BADGE (cardboard, slightly pear-sticky)', 'U:h,C:o'],
    ['C', "I didn't say yes!", '', 'C:a'],
    ['U', "Neither did any sidekick, ever. To the scene of the crime!", 'exit:U', 'U:h'],
    ['P', "Thank you, Chemmy. You are a good friend.", '', 'P:h,C:o'],
    ['C', "Ugh. FINE. But only because she's going to get it wrong, and someone has to be there to say so.", '', 'C:a'],
    ['P', "That is what friends are for.", '', 'P:h,C:c'],
  ]
});

EPISODE7.push({
  title:'The Scene of the Crime', bg:'detention', music:'case',
  cast:[['P',140],['C',300],['U',460]],
  props:[['outline',900],['tape',980]],
  lines:[
    ['', "Detention. Ten minutes later. Julie has already put up tape.", '', 'U:s,C:c,P:sad'],
    ['C', "Why is there a chalk outline? It's a tank. Nobody died.", '', 'C:c'],
    ['U', "Procedure.", '', 'U:s'],
    ['C', "Who drew it?", '', 'C:c'],
    ['U', "Me. Just now. From memory.", '', 'U:s'],
    ['P', "It is very accurate. Even the cannon. Thank you.", 'sfx:sniff', 'P:sad'],
    ['', "Julie ducks under the tape and takes out her magnifying glass.", 'move:U:860|sfx:whoosh', 'U:s'],
    ['U', "Clue number one. Tread marks. Tiny ones. Leading out the door.", 'sfx:clue', 'U:o'],
    ['C', "Because Bronia has treads. Somebody drove her out.", '', 'C:s'],
    ['U', "Or... somebody WANTED us to think she was driven out.", 'sfx:noir', 'U:s'],
    ['C', "That's the same thing!", '', 'C:a'],
    ['U', "Clue number two.", 'sfx:clue', 'U:o'],
    ['', "Julie holds up a tiny gold star sticker.", 'note:EVIDENCE #2: one (1) gold star sticker', 'ALL:o'],
    ['U', "A gold star. Our thief is someone who has recently been praised.", '', 'U:s'],
    ['C', "Or someone who has a sticker.", '', 'C:s'],
    ['U', "Clue number three.", 'sfx:clue', 'U:o'],
    ['', "An empty apple juice box. The straw has been chewed completely flat.", 'note:EVIDENCE #3: juice box (apple, empty, straw chewed flat)', 'U:o'],
    ['U', "Apple juice. In a world full of pears. Our thief is clearly... unwell.", '', 'U:s'],
    ['C', "So we're looking for someone with a sticker who likes juice.", '', 'C:c'],
    ['U', "Exactly. Who is also left-handed, afraid of geese, and owns a cat.", '', 'U:s'],
    ['C', "How could you POSSIBLY know that?", '', 'C:a'],
    ['U', "Hunches.", '', 'U:s'],
    ['C', "That's not a clue! That's a horoscope!", 'shake', 'C:a,U:a'],
    ['P', "Please. Stop fighting. Find her. She has never spent a night away from me.", 'sfx:sniff', 'P:sad,ALL:sad'],
    ['U', "Then there's no time to lose. Suspect number one: anyone who has ever asked to touch the tank.", '', 'U:s'],
    ['C', "That's Thomas.", '', 'C:n'],
    ['P', "That is only Thomas.", 'rim', 'P:n'],
  ]
});

EPISODE7.push({
  title:'Tank You For Listening', bg:'garage', music:'pod',
  cast:[['R',520],['L',760,1]],
  props:[['mics',640]],
  lines:[
    ['', "Meanwhile. Milo's studio, which Reshman and Lars have borrowed without asking.", 'sfx:plug', 'R:h,L:s'],
    ['R', "Welcome, welcome, welcome to “Tank You For Listening,” the true crime podcast about one tank!", 'sfx:jingle', 'R:h'],
    ['L', "I'm Lars. I don't care about the tank. I just think everyone else is wrong about it.", '', 'L:s'],
    ['R', "Bro, true crime is huge right now. Any podcast with a mystery and a sad piano gets a documentary.", 'phone:R:Teen podcast gets documentary deal after 3 episodes', 'R:l'],
    ['L', "Sad piano, Reshman.", '', 'L:s'],
    ['', "Reshman plays a sad piano sound on his phone.", 'sfx:noir', 'R:s'],
    ['R', "Theory number one. Who had the motive, the means, and the opportunity?", '', 'R:s'],
    ['L', "Maciej did it himself.", '', 'L:s,R:o'],
    ['R', "WHAT?", 'sfx:gasp', 'R:o'],
    ['L', "Think about it. Nobody talked to him all week. Now everybody's talking about him. Classic insurance fraud.", '', 'L:s'],
    ['R', "Does Maciej even have tank insurance?", '', 'R:c'],
    ['L', "Probably. Read the comments.", '', 'L:l'],
    ['', "Reshman checks the live chat. Three viewers.", "phone:R:LIVE • 3 watching • Thomas: “this is mean”", 'R:o'],
    ['R', "Thomas says, “this is mean.”", '', 'R:c'],
    ['L', "Ban him.", '', 'L:s'],
    ['R', "He's a third of our audience!", '', 'R:o'],
    ['L', "Fine. Theory number two. Let's bring in our first guest.", '', 'L:s'],
    ['', "Sichen walks in and sits at the spare microphone.", 'enter:S:960', 'S:h'],
    ['R', "Sichen! A source says you were near detention on Thursday. Where were you at four o'clock?", '', 'R:s,S:h'],
    ['S', "Okay, okay. So I walk into detention, right? And the tank looks at me. And I look at the tank. And I go...", '', 'S:h'],
    ['', "[Sichen's microphone is not plugged in. None of this is being recorded.]", 'sfx:unplug', 'S:h,R:n,L:n'],
    ['S', "...and THAT'S why I'm not allowed back at the zoo!", '', 'S:l,R:o'],
    ['R', "BRO. That was the funniest thing I've ever heard in my life.", 'laugh', 'R:l'],
    ['L', "Shame nobody else will ever hear it.", '', 'L:s'],
    ['S', "Wait. What?", '', 'S:o'],
    ['L', "Thanks for coming, Sichen. We're out of time.", 'exit:S', 'L:s'],
    ['R', "We have SO much time.", '', 'R:c'],
    ['L', "Not for him.", 'rim', 'L:l,R:o'],
  ]
});
