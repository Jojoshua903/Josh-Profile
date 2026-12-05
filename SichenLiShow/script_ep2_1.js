// THE SICHEN LI SHOW: S1E2 "The Duke Smiles" (part 1)
// line: [speaker, text, fx, moods]   moods e.g. 'ALL:o,Z:h' set faces explicitly
// new fx: shirt:ID:TEXT | faint:ID | unfaint:ID | monitor:off|static|blur|blur2|clear | sfx:name
const EPISODE2 = [];

EPISODE2.push({
  title:'Cold Open', bg:'hallway',
  cast:[['C',420],['F',600,1]],
  lines:[
    ['', 'Tuesday. 8:01 AM. The east hallway.', '', 'ALL:n'],
    ['C', 'That clock is four minutes slow. I timed it.', '', 'C:s,F:c'],
    ['F', 'Impossible. It is synced to the atomic clock in Colorado.', '', 'F:s'],
    ['C', 'Then Colorado is four minutes slow.', '', 'C:s,F:o'],
    ['F', 'You can\'t just... challenge Colorado.', '', 'F:a'],
    ['C', 'I challenge everything. That\'s my whole thing.', 'jump:C', 'C:h,F:sad'],
    ['', 'Deniz walks past. He stops. He looks at his phone.', 'enter:Z:880', 'ALL:n'],
    ['', 'And then...', 'sfx:scratch', 'ALL:n'],
    ['', 'Deniz smiles.', 'sfx:shimmer|shake', 'Z:h,C:o,F:o'],
    ['F', 'AAAAAAAAH!', 'jump:F', 'F:o,C:o,Z:n'],
    ['C', 'AAAAAAAAH!', 'jump:C', 'C:o,F:o,Z:n'],
    ['', 'When they look again, Deniz is walking away. Face neutral. Like nothing happened.', 'exit:Z', 'C:o,F:o'],
    ['F', 'Chemmy. Tell me you saw that.', '', 'F:o,C:o'],
    ['C', 'I saw it. I want to unsee it.', '', 'C:sad'],
    ['F', 'The Duke of Ice... smiled.', 'sfx:noir', 'F:o,C:o'],
    ['S', 'Did anyone else see that?', 'enter:S:1150', 'S:o,C:c,F:c'],
    ['C', 'Sichen? How long have you been standing there?', '', 'C:c,S:n'],
    ['S', 'Don\'t mind me. I\'m barely in this one either.', 'rim', 'S:s,C:c,F:c'],
  ]
});

EPISODE2.push({ title:'TITLE', bg:'title', cast:[], lines:[['TITLE','THE SICHEN LI SHOW'],['TITLE','Episode 2: "The Duke Smiles"']] });

EPISODE2.push({
  title:'Third Period', bg:'classroom',
  cast:[['K',640],['F',330],['C',950,1]],
  props:[['bookshelf',1160]],
  lines:[
    ['K', 'Good morning. Your teacher is sick. I am Principal Hare. I am covering.', '', 'K:n'],
    ['K', 'I do not know what subject this is. Please do not ask me things.', '', 'K:sad'],
    ['F', 'Mr. Hare, what\'s the—', '', 'F:c'],
    ['K', 'What did I just say.', '', 'K:a,F:o'],
    ['', 'Mr. Hare sits down and opens a newspaper. It is upside down.', 'move:K:140', 'K:n,F:c,C:c'],
    ['C', '(whispering) Okay. Theories. Go.', '', 'C:s'],
    ['F', 'A smile is just the zygomaticus major muscle contracting. It can be involuntary.', '', 'F:s,C:c'],
    ['F', 'So. Hypothesis one: gas.', '', 'F:s,C:o'],
    ['C', 'Gas?! He smiled AT HIS PHONE. Somebody texted him something.', '', 'C:a,F:o'],
    ['F', 'Who would text Deniz? He replies with one letter. Sometimes zero.', '', 'F:c'],
    ['C', 'Hypothesis two: he\'s in love.', '', 'C:s,F:o'],
    ['F', 'Deniz? In love? That would require feelings.', '', 'F:o'],
    ['C', 'He has feelings. He keeps them in a freezer.', 'laugh', 'C:s,F:l'],
    ['', 'The bookshelf at the back of the room slowly swings open.', 'sfx:rattle', 'F:o,C:o'],
    ['U', 'You\'ve seen it too.', 'enter:U:1120', 'U:s,F:o,C:o'],
    ['C', 'Why were you INSIDE the bookshelf?!', 'jump:C', 'C:o,U:n'],
    ['U', 'I\'m always inside the bookshelf. Julie. Detective. Self-appointed.', '', 'U:s'],
    ['', 'She hands them each a business card. It smells like pear.', 'sfx:pop', 'U:h,F:c,C:c'],
    ['F', '"Julie Investigates. Payment accepted in pears."', '', 'F:c,U:s'],
    ['U', 'Fourteen students saw the smile this morning. Three fainted. One is still in the nurse\'s office.', '', 'U:n,C:o,F:o'],
    ['U', 'This is the biggest case this school has ever had.', 'sfx:noir', 'U:s'],
    ['C', 'Bigger than the missing casserole?', '', 'C:c'],
    ['U', 'The casserole was never missing. It left.', '', 'U:s,C:o,F:o'],
    ['U', 'Meet me at my office at lunch. Come alone. Well... together. But alone.', '', 'U:h,C:c'],
    ['', 'Julie steps back into the bookshelf. It closes.', 'exit:U|sfx:rattle', 'F:o,C:o'],
    ['K', 'Was someone just in the bookshelf?', 'move:K:640', 'K:c'],
    ['F', 'No.', '', 'F:n,C:n'],
    ['K', 'Good. I did not want to deal with that.', 'rim', 'K:h'],
  ]
});

EPISODE2.push({
  title:'The Tech Closet', bg:'techroom',
  cast:[['W',380]],
  lines:[
    ['', 'Meanwhile. The Student Tech Team closet.', 'monitor:static', 'W:n'],
    ['W', 'Okay, PA system, talk to me. Who\'s a good speaker? You are. Yes you are.', '', 'W:h'],
    ['', 'Josh walks in looking for a charger.', 'enter:J:620', 'J:n,W:n'],
    ['J', 'Hey Raaf, do you have a—', '', 'J:n'],
    ['W', 'Josh! The Joshmeister! Nice to see you. I mean... nice to BYTE you.', '', 'W:h,J:c'],
    ['', 'Raaf points at his shirt. It says BYTE ME.', 'sfx:sparkle', 'W:s,J:c'],
    ['J', 'Is that a pun?', '', 'J:c'],
    ['W', 'Every shirt is a pun if you believe hard enough.', '', 'W:h,J:sad'],
    ['J', 'I just need a USB-C cable.', '', 'J:n'],
    ['W', 'I have forty. I will give you one. If you join the Student Tech Team.', '', 'W:s,J:o'],
    ['J', 'Raaf. I\'m a skater.', '', 'J:s'],
    ['W', 'Are you, though?', '', 'W:c,J:sad'],
    ['J', '...Yes.', '', 'J:a,W:s'],
    ['W', 'Big news. Principal Hare wants the cameras fixed. Something happened in the east hallway at 8:02. Three kids fainted.', '', 'W:n,J:o'],
    ['J', 'Wait. The Deniz thing? Everyone\'s talking about it.', '', 'J:o'],
    ['W', 'The footage is corrupted. I need someone with fast fingers. Skater fingers.', '', 'W:s,J:c'],
    ['J', 'That\'s not a thing.', '', 'J:c'],
    ['W', 'It is now. I\'m putting it on a shirt.', 'shirt:W:SK8 HANDS', 'W:h,J:o'],
    ['J', 'When did you CHANGE?!', 'jump:J', 'J:o,W:s'],
    ['W', 'A tech guy never reveals his methods.', '', 'W:s'],
    ['', 'Josh\'s phone buzzes. The screen says MOM.', 'sfx:phone', 'J:o,W:o'],
    ['J', 'If my mom finds out I\'m in a closet full of cables, she\'ll ban cables.', '', 'J:sad'],
    ['W', 'Then you\'d better fix this fast.', '', 'W:s'],
    ['J', 'Fine. ONE cable. ONE job.', '', 'J:a,W:h'],
  ]
});
