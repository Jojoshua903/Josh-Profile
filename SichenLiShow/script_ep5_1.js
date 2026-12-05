// THE SICHEN LI SHOW: S1E5 "Full Court" (part 1)
// new fx: ball:x,y;x,y;... (basketball flight path) | swish (net) | unprop:NAME
const EPISODE5 = [];

EPISODE5.push({
  title:'Cold Open', bg:'hallway',
  cast:[['N',420],['E',660,1]],
  lines:[
    ['', 'Monday. 8:00 AM. The east hallway. Smiling is still prohibited.', 'hold:E:ball', 'ALL:n'],
    ['E', 'Nathan. Big problem. Our point guard tripped over Thomas\'s backpack and sprained his ankle.', '', 'E:sad,N:o'],
    ['N', 'Thomas\'s backpack has taken down more people than the flu.', '', 'N:s,E:sad'],
    ['E', 'Tryouts for his spot are today. Fourth period. I need someone I trust. You\'re tall-ish and you yell a lot.', '', 'E:s'],
    ['N', 'Eldgie. Buddy. I\'m a baseball guy.', 'hold:N:glove', 'N:c'],
    ['E', 'It\'s basically the same. There\'s a ball. You throw it. People cheer.', '', 'E:h'],
    ['N', 'That\'s... exactly what I told Fyon about baseball.', '', 'N:o'],
    ['E', 'See? You\'re a natural.', '', 'E:h'],
    ['N', 'Is there a pitcher\'s mound?', '', 'N:c'],
    ['E', 'No.', '', 'E:n'],
    ['N', 'Is there a seventh-inning stretch?', '', 'N:c'],
    ['E', 'No.', '', 'E:sad'],
    ['N', 'Is there a mascot?', '', 'N:c'],
    ['E', 'Yes. The Wombat. Nobody knows who\'s inside it.', 'sfx:noir', 'E:s,N:o'],
    ['N', '...I\'m in.', 'jump:N', 'N:h,E:h'],
    ['E', 'Great. Leave the glove at home.', '', 'E:s'],
    ['N', 'I will not be leaving the glove at home.', '', 'N:s,E:sad'],
  ]
});

EPISODE5.push({ title:'TITLE', bg:'title', cast:[], lines:[['TITLE','THE SICHEN LI SHOW'],['TITLE','Episode 5: "Full Court"']] });

EPISODE5.push({
  title:'Detention', bg:'detention',
  cast:[['D',330],['T',620],['P',900,1]],
  props:[['schooldesk',330],['schooldesk2',620],['tank',1110]],
  lines:[
    ['', 'Meanwhile. Detention. Daniel is here because of the stapler. Thomas is here because of the backpack.', 'sfx:tick', 'D:a,T:h,P:s'],
    ['P', 'Welcome to detention. I am the detention monitor. This is Bronia. She is also the detention monitor.', '', 'P:s,T:o'],
    ['T', 'Can I touch the tank?', '', 'T:h'],
    ['P', 'No.', '', 'P:a'],
    ['T', 'Can I touch it a little?', '', 'T:h,P:a'],
    ['P', 'NIE!', 'shake', 'P:a,T:o,D:o'],
    ['', '[Translation: "NO!"]', '', 'P:a'],
    ['P', 'Rules. No talking. No phones. No asking about the tank. One hour.', '', 'P:s'],
    ['T', 'What happens if we break the rules?', '', 'T:c'],
    ['P', 'Then I tell you about the tank. For ninety minutes.', '', 'P:s,T:o,D:o'],
    ['', 'Maciej sits down and opens a book called "Tanks of the World, Volume Nine."', 'sfx:rustle', 'P:h'],
    ['', 'Thomas taps his pencil. Tap. Tap. Tap.', 'sfx:tick', 'T:h,D:n'],
    ['D', '(whispering) Stop.', '', 'D:a'],
    ['', 'Thomas hums. It is not a song. It is just a noise.', '', 'T:h,D:a'],
    ['D', '(whispering) Thomas. I am trying to have inner peace.', '', 'D:a'],
    ['T', '(whispering) What\'s inner peace?', '', 'T:c'],
    ['D', '(whispering) I don\'t KNOW yet! That\'s why I\'m TRYING!', 'shake', 'D:a,T:o'],
    ['P', 'SILENCE.', '', 'P:a,D:o,T:o'],
    ['', 'Daniel closes his eyes. Breathe. Like Deniz said. Breathe.', 'sfx:gong', 'D:sad'],
    ['T', '(whispering) Are you asleep?', '', 'T:c'],
    ['D', '(whispering) No.', '', 'D:a'],
    ['T', '(whispering) Are you asleep now?', '', 'T:c'],
    ['D', '(whispering) Thomas, I swear on my pretzels—', '', 'D:a'],
    ['T', '(whispering) Why do you guys always let me sit with you?', '', 'T:c,D:o'],
    ['', 'Daniel opens his eyes.', 'sfx:scratch', 'D:o'],
    ['D', '(whispering) We don\'t. You just sit.', '', 'D:n,T:o'],
    ['T', '(whispering) Oh. Yeah. I guess I just sit.', '', 'T:sad,D:sad'],
    ['', 'The clock ticks. Fifty-one minutes to go.', 'sfx:tick', 'D:c,T:sad'],
  ]
});

EPISODE5.push({
  title:'Tryouts', bg:'gym',
  cast:[['S',120],['E',300],['N',520],['K',900,1]],
  props:[['wombatsuit',120]],
  lines:[
    ['', 'Fourth period. The gym. Tryouts. In the corner, the Wombat mascot watches.', 'hold:K:clipboard|hold:N:glove|sfx:whistle', 'ALL:n'],
    ['K', 'The coach is sick. I am covering. I do not know the rules of basketball.', '', 'K:sad'],
    ['E', 'Mr. Hare, you\'re the principal.', '', 'E:c'],
    ['K', 'Everyone is always sick, Eldgie. I am covering for the entire school.', '', 'K:sad,E:o'],
    ['K', 'Drill one. Dribbling. Show me what you\'ve got.', 'sfx:whistle', 'K:n'],
    ['', 'Eldgie dribbles between his legs, behind his back, and spins the ball on one finger.', 'hold:E:|ball:300,560;360,610;300,610;360,600;330,540|sfx:squeak', 'E:h,N:o,K:o'],
    ['K', 'Good. I assume. Next.', 'hold:E:ball', 'K:n'],
    ['', 'Nathan holds the ball with both hands. He checks the runners on first and third. There are no runners.', 'hold:N:ball', 'N:s,E:c'],
    ['N', 'Okay. Here comes the windup...', '', 'N:s'],
    ['E', 'Nathan, you don\'t wind up in basketball—', '', 'E:o'],
    ['', 'Nathan throws a perfect fastball. Straight across the gym.', 'hold:N:glove|ball:580,520;1240,470|shake|sfx:crash', 'N:h,ALL:o'],
    ['', 'In the corner, the Wombat mascot ducks.', 'sfx:whoosh', 'ALL:o'],
    ['K', 'That was not dribbling.', '', 'K:c'],
    ['N', 'Strike one?', '', 'N:c,E:sad'],
    ['K', 'Drill two. Layups. Run to the basket and put the ball in.', 'sfx:whistle', 'K:n'],
    ['N', 'Run? Oh, I can run.', '', 'N:h'],
    ['', 'Nathan runs. He runs past the basket. He touches the corner. He runs to the next corner.', 'move:N:1120|sfx:squeak', 'N:h,E:o'],
    ['E', 'Nathan! What are you doing?!', '', 'E:o'],
    ['N', 'RUNNING THE BASES!', 'move:N:220|sfx:squeak', 'N:h,K:o'],
    ['', 'Nathan slides into home. Home is Mr. Hare.', 'move:N:800|faint:N|shake|sfx:thud', 'N:h,K:o,E:o'],
    ['N', 'SAFE!', '', 'N:h'],
    ['K', 'You are not safe. You are on my foot.', 'unfaint:N', 'K:a,N:o'],
    ['K', 'Drill three. Free throws. One shot. Just stand there and shoot.', 'move:N:520|sfx:whistle', 'K:n'],
    ['N', 'One shot. Okay. Just like a free throw.', '', 'N:sad'],
    ['E', 'It IS a free throw.', '', 'E:sad'],
    ['', 'Nathan shoots. Rim. Backboard. Rim again. And out.', 'ball:580,540;1120,290;1160,240;1110,300;880,610|sfx:clank', 'N:o,ALL:o'],
    ['K', 'I\'m writing down "enthusiastic."', '', 'K:n,N:sad'],
    ['E', 'Mr. Hare, give him the scrimmage. Last chance. I\'ll pass to him.', '', 'E:s'],
    ['K', 'Fine. Scrimmage after lunch. If he scores, he\'s on the team.', '', 'K:n,N:o,E:h'],
    ['N', 'I won\'t let you down, Eldgie.', '', 'N:h'],
    ['E', 'I know you won\'t. The ball might, though.', '', 'E:s,N:c'],
  ]
});
