// THE SICHEN LI SHOW: S1E8 "Sichen Gets a Line" (season finale, part 1)
// A-plot: Sichen is drawn to say the Closing Words at the End-of-Term Assembly. One line. Ten seconds.
// B-plot: Fyon and Anna are forced to co-host and keep eating the clock. C-plot: Nathan coaches Josh to ask Lina to sit with him.
// Everything converges at the assembly. new: bg assembly | props lectern, award | fx clock:H:M | sfx bigbell | music finale, summer
const EPISODE8 = [];

EPISODE8.push({
  title:'Cold Open', bg:'hallway',
  cast:[['S',300],['R',540],['L',760,1]],
  lines:[
    ['', "The last day of term. 8:30 AM.", 'sfx:bell', 'ALL:n'],
    ['PA', "Good morning, Wombats. This is Principal Hare. Today is the final day of term."],
    ['PA', "This afternoon's assembly will end, as always, with the Closing Words. One student, chosen at random. One line. Ten seconds."],
    ['PA', "I have drawn this year's name from my hat. Our closing speaker is...", 'sfx:drumroll', 'ALL:o'],
    ['PA', "...Sichen Li.", 'sfx:gong', 'S:o,R:o,L:o'],
    ['S', "...Me?", '', 'S:o'],
    ['', "For the first time all year, the entire hallway turns to look at Sichen.", 'sfx:shimmer', 'S:o'],
    ['S', "ME! I GOT A LINE! I FINALLY GOT A LINE!", 'jump:S|confetti', 'S:h,R:h'],
    ['R', "Bro. This is like when the background guy in a movie says one line and the internet makes him a legend.", 'phone:R:Background extra trends for 3 weeks straight', 'R:l'],
    ['L', "Or when the background guy says one line, and it's so bad they cut him from the sequel.", '', 'L:s,S:sad'],
    ['S', "Lars. Why.", '', 'S:a'],
    ['L', "I'm preparing you.", '', 'L:s'],
    ['PA', "Remember, Mr. Li. One line. Ten seconds. School appropriate. And no zoo stories."],
    ['S', "How does he know about the zoo?", '', 'S:o'],
    ['R', "Everybody knows about the zoo, bro. Nobody knows what HAPPENED. But everybody knows.", 'rim', 'R:s,S:c'],
  ]
});

EPISODE8.push({ title:'TITLE', bg:'title', cast:[], lines:[['TITLE','THE SICHEN LI SHOW'],['TITLE','The Season Finale'],['TITLE','Episode 8: "Sichen Gets a Line"']] });

EPISODE8.push({
  title:"The Writers' Room", bg:'garage',
  cast:[['S',320],['R',560],['L',780,1]],
  props:[['chair',320]],
  lines:[
    ['', "Lunch break. Milo's studio. Sichen has hired two writers. Neither of them is being paid.", '', 'S:s,R:h,L:s'],
    ['S', "Okay. Ten seconds. I need the perfect line. Something the whole school remembers forever.", '', 'S:s'],
    ['R', "Every legend has a catchphrase. Open with a catchphrase.", '', 'R:h'],
    ['S', "Like what?", '', 'S:c'],
    ['R', "Like... “It's Sichen time!”", 'sfx:sparkle', 'R:h'],
    ['L', "Mid.", 'sfx:wrong', 'L:s'],
    ['S', "“Did somebody order... a Sichen?”", '', 'S:s'],
    ['L', "Mid. And confusing.", 'sfx:wrong', 'L:s'],
    ['S', "Okay, okay. Knock knock.", '', 'S:s'],
    ['L', "Who's there?", '', 'L:n'],
    ['S', "Sichen.", '', 'S:s'],
    ['L', "Sichen who?", '', 'L:n'],
    ['S', "Sichen your seats, everybody, the assembly's starting!", 'rim', 'S:h'],
    ['L', "That's the worst thing I have ever heard.", '', 'L:a'],
    ['R', "I kind of liked it.", '', 'R:h'],
    ['L', "You like everything. Yesterday you laughed at a microwave.", '', 'L:s'],
    ['R', "It beeped at the PERFECT moment, bro.", '', 'R:l'],
    ['S', "Fine. Then I'm doing my best one. The zoo story.", 'sfx:noir', 'S:s,R:o,L:o'],
    ['R', "Bro, Hare literally banned the zoo story.", '', 'R:o'],
    ['S', "He banned it because it's too powerful. Okay. So I walk into the zoo, right? And there's a sign that says...", '', 'S:h'],
    ['', "Milo walks in with his headphones on.", 'enter:M:1080', 'M:s,S:o'],
    ['M', "Guys. Out. I need the studio. I'm mixing the music for the assembly slideshow.", '', 'M:s'],
    ['S', "Milo, I'm in the middle of...", '', 'S:o'],
    ['M', "Not now, Sichen.", 'sfx:wahwah', 'M:n,S:sad'],
    ['S', "Why does everybody keep SAYING that?!", 'shake', 'S:a'],
    ['L', "Maybe it's a sign.", '', 'L:s'],
    ['S', "It's NOT a sign!", '', 'S:a'],
    ['L', "The zoo had a sign.", 'rim', 'L:l,R:l'],
  ]
});

EPISODE8.push({
  title:'The Running Order', bg:'classroom',
  cast:[['F',330],['K',640],['Q',950,1]],
  lines:[
    ['', "Meanwhile. Mr. Hare has called in this year's assembly hosts.", '', 'K:n,F:s,Q:s'],
    ['K', "Fyon. Anna. You will host the End-of-Term Assembly. Together.", '', 'K:n'],
    ['F', "Together?!", 'sfx:gasp', 'F:o,Q:o'],
    ['Q', "Together?!", '', 'Q:o'],
    ['K', "The assembly runs sixty minutes. Two o'clock to three. Not one minute more.", '', 'K:s'],
    ['K', "At three, the final bell rings, summer begins, and no force on Earth can keep a student in that hall.", 'sfx:bell', 'K:s'],
    ['K', "The last ten seconds belong to the Closing Words. Mr. Li has waited a long time.", '', 'K:n'],
    ['Q', "Technically, sir, it's “closing remarks.” “Words” is redundant.", '', 'Q:s,K:c'],
    ['K', "...", 'sfx:cricket', 'K:n'],
    ['F', "I've prepared a running order. Welcome, five minutes. Maciej's tank presentation, eight minutes.", 'note:RUNNING ORDER (by Fyon): Welcome 5 · Tank 8 · Awards 6 · Slideshow 4 · Year in review 36 · Closing Words 0:10', 'F:s'],
    ['Q', "Your year in review is thirty-six minutes long.", '', 'Q:o'],
    ['F', "It was a very eventful year.", '', 'F:s'],
    ['Q', "Fyon. Hosting is about teamwork.", '', 'Q:s'],
    ['F', "I know. Nathan explained teamwork to me. I'm the... quarterback pitcher.", '', 'F:s'],
    ['Q', "That's not a position. In any sport.", 'sfx:wrong', 'Q:s,F:o'],
    ['F', "Nathan said it was.", '', 'F:c'],
    ['Q', "Nathan also told you a basketball is “just a big baseball.”", '', 'Q:s'],
    ['K', "Hosts. Listen to me. If you go over time, Sichen loses his line. Understood?", '', 'K:a'],
    ['F', "Understood.", '', 'F:n'],
    ['Q', "Understood. Although technically...", '', 'Q:s'],
    ['F', "Don't.", '', 'F:a'],
    ['K', "...I am going to retire.", 'rim', 'K:sad'],
  ]
});

EPISODE8.push({
  title:'Bottom of the Ninth', bg:'courtyard',
  cast:[['J',420],['N',660,1]],
  lines:[
    ['', "The courtyard. Josh has been pacing for nine minutes.", 'sfx:skate', 'J:sad,N:n'],
    ['J', "It's the last day, Nathan. If I don't ask Lina to sit with me at the assembly today, I have to wait a WHOLE summer.", '', 'J:sad'],
    ['N', "Josh. Buddy. This is the bottom of the ninth. Two outs. Bases loaded. You gotta swing.", '', 'N:s'],
    ['J', "What if I strike out?", '', 'J:o'],
    ['N', "Then you strike out swinging. That's the most respected way to strike out.", '', 'N:s'],
    ['J', "That doesn't make me feel better.", '', 'J:sad'],
    ['N', "Okay. Practice. I'll be Lina.", '', 'N:h'],
    ['', "Nathan tucks his hair behind his ear. He does not have hair long enough to tuck.", 'sfx:rustle', 'N:h,J:c'],
    ['N', "(high voice) Oh, hello Josh. I am Lina. I like skateboards and books and... baseball?", '', 'N:h'],
    ['J', "She doesn't like baseball.", '', 'J:c'],
    ['N', "(normal voice) Everybody likes baseball, Josh.", '', 'N:s'],
    ['', "Lina walks into the courtyard.", 'enter:I:1080', 'I:h,J:o'],
    ['N', "(whispering) She's on deck. Here comes the pitch. Eyes on the ball.", 'sfx:whistle', 'N:s'],
    ['', "Nathan gives a series of baseball signals. Touch the cap. Touch the nose. Clap twice.", 'sfx:clap', 'J:o'],
    ['J', "What does that MEAN?", '', 'J:o'],
    ['N', "I don't know. I just like doing it.", '', 'N:h'],
    ['I', "Hi Josh. Hi Nathan.", 'move:I:880', 'I:h'],
    ['J', "Lina. Hi. Do you... want to... assemble? With me?", 'sfx:gulp', 'J:o,I:c'],
    ['I', "...Assemble?", '', 'I:c'],
    ['J', "SIT. At the assembly. Next to me. As a... sitting.", '', 'J:o'],
    ['I', "Josh. I was literally coming over here to ask you that.", 'hearts:J', 'I:h,J:o'],
    ['N', "HOME RUN! HE SWUNG AND IT'S GONE!", 'jump:N|sfx:cheer', 'N:h,J:h'],
    ['A', "(walkie) Josh. This is your mother. I am chaperoning the assembly. I will be sitting in the front row.", 'sfx:radio', 'J:sad'],
    ['', "Josh looks at Lina, already preparing to give up.", '', 'J:sad'],
    ['I', "Front row is fine. I like your mom. She's very... organized.", '', 'I:h'],
    ['J', "You... like my mom?", '', 'J:o'],
    ['N', "Josh, that's a grand slam. Take the base.", '', 'N:h,J:h'],
  ]
});

EPISODE8.push({
  title:'Rehearsal', bg:'rooftop',
  cast:[['S',480],['Z',800,1]],
  lines:[
    ['', "One hour before the assembly. The school roof. Sichen is practicing on the only person who won't interrupt him.", 'sfx:wind', 'S:sad,Z:n'],
    ['S', "Okay. So I walk into the zoo, right? And...", '', 'S:s'],
    ['', "Deniz stares. Deniz does not blink. Deniz does not laugh.", 'sfx:freeze', 'Z:n,S:sad'],
    ['S', "...Yeah. That's what I'm afraid of.", '', 'S:sad'],
    ['S', "Deniz, the whole show is literally named after me. And I'm always in the background. Every time I get close, it's “Not now, Sichen.”", '', 'S:sad'],
    ['S', "What if I finally get my line... and it isn't funny?", 'sfx:sniff', 'S:sad'],
    ['', "A long, cold silence.", 'sfx:wind', 'Z:n'],
    ['Z', "You are funny.", '', 'Z:n,S:o'],
    ['S', "You never laugh.", '', 'S:c'],
    ['Z', "I am the Duke of Ice. I don't laugh outside.", '', 'Z:n'],
    ['Z', "I laugh inside.", '', 'Z:n'],
    ['S', "...Really?", '', 'S:o'],
    ['Z', "Don't tell anyone.", '', 'Z:n'],
    ['Z', "Say it anyway.", 'sfx:shimmer', 'Z:n,S:h'],
    ['S', "...Okay. Okay! I'm saying it anyway!", 'jump:S', 'S:h'],
  ]
});
