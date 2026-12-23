// ============================================================
//  SCRIPT — everything people say while you skate: the radio, the tapes,
//  the citizens, the drones, the notices. (The scenes are in cutscene.js
//  and story.js.) *word* is stressed.
//
//  The story in one breath: in 2009 the whole city came to a party for the
//  last train on Line 88. Somebody pulled the power. In the dark, a station
//  man with a torch counted four hundred people up the stairs, one step a
//  second, hand on the rail. He has been counting them ever since. He is the
//  Minister, and he is also the one who pulled the switch. The singer that
//  night was Lull; out of guilt she lent the city her voice, and now every
//  drone and door speaks with it. The pirate who had invited everybody was
//  Juno's nana. She stopped broadcasting. The Ministry kept her slot and put
//  a man called Gary in it. And everything the relays hear goes to the Mood
//  Engine, which has started to have favourites.
// ============================================================
const SCRIPT = {
  park: {
    voice: 'DJ STATIC',
    lines: [
      ['UNLOCKED: KEYS', 'Oh, that’s *lovely*. Hear the piano? That’s been stuck in the pipes since 2009.'],
      ['UNLOCKED: BONGOS', 'Bongos! Decree 88, section four: “drums that sound like somebody at the door.” That’s bongos.'],
      ['UNLOCKED: HORNS', 'Three! Look at these people, kid. That lady hasn’t lifted her feet in years. This is terrific engagement. I mean *energy*.'],
      ['UNLOCKED: THE WHISTLE', 'There’s the whistle! One more and we’ve got full coverage. Of *joy*. Full coverage of joy.'],
      ['', '']
    ],
    done: 'THE WHOLE PARK CAN HEAR ITSELF',
    tapes: [
      ['PARK RULES, 1974', 'Rule one: “Have fun.” Somebody has crossed it out, very neatly, with a ruler.'],
      ['MIDNIGHT SHOW', 'A woman, close to the microphone: “Ten past midnight, and you’re in the gap between two stations. The trams are in B flat. This next one’s too fast for you.”'],
      ['INAUGURATION SPEECH', 'Minister Glee: “I will get every one of you home safe.” Huge applause. The applause repeats every nine seconds.'],
      ['SCREEN MAINTENANCE LOG', '“Pirate signal came through 08:04, as scheduled. Left the back door open, as instructed.” Scheduled?', 'Those technicians! So sloppy. Such… neat handwriting. Moving on.'],
      ['BEATS TO NOT GET ARRESTED TO', 'Bolt’s first mixtape. Side B is him whispering “sorry” over a drum loop.']
    ],
    talk: {
      keeper: ['PARK KEEPER', ['Keep off the grass. Keep off the path. Ideally, just *keep*.', 'That statue’s hat is the highest point in the park. Not that anybody would.'], ['I’ve mown the whole north lawn in four-four. Don’t tell the roses.', 'Somebody’s on the hedge rail! Nobody’s been on the hedge rail since I had *hair*.']],
      pfister: ['MR. PFISTER', ['I’ve reported eleven people today. Two of them were me.', 'Do you have a permit for those wheels? Do you have a permit for that *face*?'], ['I am not dancing. My leg is making a complaint.', 'I’d report this, but I’d have to stop.']],
      tomasz: ['TOMASZ, JOGGER', ['I’m a jogger. This is as fast as it goes.', 'Personal best this morning. Two hours, once round the pond.'], ['I’M JOGGING! LOOK! I’M *ACTUALLY* JOGGING!', 'My knees have questions and I’m not answering any of them!']],
      anouk: ['ANOUK, 7', ['We did *running* in history class.', 'My teacher says music is when the fridge is broken.'], ['What’s that called? What everybody’s doing?', 'I’m going to do it again tomorrow. I’ve decided.']],
      ducks: ['DUCK WARDEN', ['All the ducks are licensed. That one’s been suspended.', 'They’re only allowed clockwise.'], ['He’s going *anticlockwise!* He looks so happy!', 'I’ve torn up the licences. They ate them.']],
      orchid: ['ORCHID GROWER', ['Orchids only open for anything over a hundred beats. I haven’t seen a flower since I was twenty.', 'There’s a rail goes round that tree. I’ve always said it’s a trellis.'], ['Look at them! Look at them *go!*', 'That tree has been waiting for you, I think. Go round it again.']],
      chess: ['CHESS PLAYER', ['We’re playing at the legal pace. He opened in March.', 'It’s his move. It’s been his move since Thursday.'], ['Speed chess! I’ve lost nine times! It’s *wonderful!*']]
    }
  },
  roof: {
    voice: 'DJ STATIC',
    lines: [
      ['UNLOCKED: KEYS', 'Keys are in. Feel the whole skyline lean? That isn’t the wind.'],
      ['UNLOCKED: PERCUSSION', 'Shakers! Somebody on the fourth floor just opened a window. First time in years, according to my… according to my *heart*.'],
      ['UNLOCKED: HORNS', 'Three! If a drone stops you, do something flashy in its spotlight. They’re suckers for it. Don’t ask how I know.'],
      ['UNLOCKED: THE TUNE', 'There’s the tune! One more and we’ve got the set. My supervisor… my *spirit* is soaring.'],
      ['', '']
    ],
    done: 'EVERY ROOF IN THE CITY CAN HEAR IT',
    tapes: [
      ['EVIDENCE LABEL', '“Midnight show. Presenter unknown: female, gives no name, big yellow headphones. Confiscated for excessive saxophone.”'],
      ['LIFT RECORDING', 'Minister Glee, alone, humming. Eleven seconds of it. He stops, says “sorry” to nobody, and starts counting the floors.'],
      ['MINISTRY MEMO', '“Pirate broadcasts up 300%. Excellent. Continue as planned.”', 'They write those to confuse us. Are you confused? Good. Stay confused.'],
      ['PHONE CALL', 'A voice exactly like DJ Static’s, very tired: “Yes, Minister. No, Minister. With respect, Minister, nobody says *groovy* any more.”', 'Where did you find THAT? That’s satire. I do impressions. I do an excellent *me*.'],
      ['DO NOT LISTEN', 'Bolt’s demo. It is ninety percent kazoo. It’s actually really good.']
    ],
    talk: {
      pigeons: ['PIGEON KEEPER', ['They fly in a square now. I don’t know who taught them that.', 'Pigeon number six did a loop in 2011. We don’t discuss it.'], ['A *loop!* Did you see that? A LOOP!', 'They’re doing a figure of eight! They’re showing *off!*']],
      haru: ['HARU, NOODLES', ['Flavour’s capped at two. I can do you a two.', 'I’ve got a second stand down in the Lantern Market. Same soup, more lanterns.'], ['That’s a *nine*. Get that down you before somebody comes.', 'On the house. On the actual house, look, we’re on the roof.']],
      aerials: ['AERIAL POLISHER', ['I only polish them. I don’t ask what they’re pointed at.', 'That tallest one isn’t ours. It goes down to somebody’s *kitchen*.'], ['They’re pointed at *us*. Did you know they’re pointed at us?', 'I’ve stopped polishing. Let them squint.']],
      sunset: ['DELPHINE', ['I’m booked in for the sunset until ten past.', 'Please don’t stand in my sunset.'], ['I’ve missed my slot, and I don’t care! Is that allowed, not caring?', 'I’m staying for the *next* one!']],
      painter: ['OLA, SIGN PAINTER', ['I’ve painted that smile four hundred times. Want to know a secret? It’s my ex-husband.', 'Mind the wet ones. They come off on you.'], ['I’ve started doing the teeth differently. Look closely.', 'Today I painted a *frown*. Up there, behind the tank. Nobody’s noticed.']],
      nurse: ['NIGHT NURSE', ['We prescribe sixty. If sixty doesn’t work, we prescribe it again.', 'Pulse check. Yours is illegal, love.'], ['Everybody’s pulse is *up*. I’ve written “good” on all the forms.']]
    }
  },
  streets: {
    voice: 'BOLT',
    lines: [
      ['THE MINISTRY NOW HEARS: ONE WHALE', 'It works! The street gets the music, the Ministry gets a whale. Sorry, whale.'],
      ['THE MINISTRY NOW HEARS: TWO WHALES', 'Two. Static’s gone very quiet. Normally he can’t do a minute without shouting.'],
      ['THE MINISTRY NOW HEARS: A POD', 'Three. Funny thing, I keep getting a message from no number. It just says WHY. I’ve blocked it twice.'],
      ['THE MINISTRY NOW HEARS: A CHOIR', 'Four. Juno, something answered. Through the scrambler, from the *other side*. It says THE WHALES ARE GOOD.'],
      ['', '']
    ],
    done: 'THE MINISTRY NOW HEARS ONLY WHALES',
    tapes: [
      ['GNN RAW FOOTAGE', '“And… boom. Lovely. Can we go again? More smoke, and somebody move the chef.”'],
      ['LANTERN SELLER, WHISPERING', '“They pay us by the lantern. There’s a little eye in each one. They blink, if you’re quick.”'],
      ['DAY NINE WITH KEVIN', '“How do we feel, Kevin?” “Level.” “And what do we do when a tune comes on?” “Ask it to leave.”'],
      ['NO LABEL', 'A woman singing in a station, and hundreds of people stamping along. Then one heavy switch. Then nothing.', 'Leave that one alone, kid. Please. That one’s not mine to joke about.', 'DJ STATIC'],
      ['BOLT, TO HIMSELF', '“There’s a back door in my scrambler, and I didn’t write it. There’s a note in the code. It just says *hello*.”']
    ],
    talk: {
      haru: ['HARU, NOODLES', ['They blew it up *twice*. The second time was for the smoke.', 'They asked me to look sadder. I said, it’s my *stand*.'], ['I’m reopening tonight. Stand three. Nobody tell the news.', 'I named a soup after you. It’s called “Suspect Still At Large.”']],
      lanterns: ['LANTERN SELLER', ['Don’t lean in close. They lean in *back*.', 'You’re on this one. And this one. That’s your good side.'], ['I’ve turned a few round to face the wall. They’re sulking.', 'They’re only lanterns tonight. Look how pretty they are when they’re only lanterns.']],
      commuter: ['COMMUTER', ['I’ve caught the 7:15 every day for eleven years. I don’t know where it *goes*.', 'I’m not waiting for anything. I’m just early.'], ['I missed it. On *purpose!* First one I ever missed!']],
      karaoke: ['QUIET KARAOKE HOST', ['Lip sync only. Tonight’s winner was very, very still.', 'Two drinks minimum. One tune maximum. The maximum is zero.'], ['Somebody *SANG*. We’ve had to give out an actual prize.']],
      records: ['LEGAL TEMPO RECORDS', ['Everything’s sixty. This one’s sixty as well, but it’s got a nice sleeve.', 'Yellow headphones. Haven’t seen a pair of those since… no. Never seen a pair of those.'], ['There’s a box under the counter. There’s *always* been a box under the counter.', 'Tell her Station Road Records still has her saxophone. She’ll know.']],
      snitch: ['0800-SNITCH, OPERATOR', ['0800-SNITCH, how may I disappoint you?', 'I’m on my break. I report people for pleasure on my break.'], ['I’ve stopped writing the names down. I’ve been doing little drawings.']],
      docker: ['DOCKER', ['That ship hasn’t left in years. It’s decorative.', 'The crane rides the beat. Always has. Nobody’s been up it to complain.'], ['We’re *casting off!* We’re not going anywhere, but we’re casting off!']]
    }
  },
  subway: {
    voice: 'BOLT',
    lines: [
      ['SIGNAL TRACED', 'One. The signal goes *both* ways, Juno. That’s not a broadcast, that’s a conversation. With what?'],
      ['SIGNAL TRACED', 'Two. The cable gets fatter the further it goes. Like it’s eating something.'],
      ['SIGNAL TRACED', 'Three. Those servers are full of dancing. Ours. The park, the roofs, sorted by *face*. There’s one file it can’t sort. It’s called KEVIN.'],
      ['SIGNAL TRACED', 'Four. It ends at Old Gleam Central. That’s been shut since 2009, same as everything. Hang on, sorry, there’s somebody at the door.'],
      ['', '']
    ],
    done: 'THE CABLE ENDS HERE',
    tapes: [
      ['PLATFORM ANNOUNCEMENT', '“Smiling is now mandatory on platform two. Platform one remains smile-optional until the paperwork is done.”'],
      ['SERVER LOG', '“Dancers classified: twelve thousand. Rebellious: 97%. Unclassified: one. Male, humming, refrigerator-like. *Keep him.*”'],
      ['A BUILDER, YEARS AGO', '“They had us put a radio studio in the old station master’s office. For a pirate. With a *carpet*.”'],
      ['STATIC, REHEARSING', '“Yo yo yo, it’s your pirate fr… no. Yo! Yo. Hello. It’s me. *No.*”', 'Everybody rehearses. *Everybody* rehearses.', 'DJ STATIC'],
      ['STATION LOG, LAST NIGHT OF LINE 88', '“23:41, power off at the main switch. 23:43, someone with a torch, counting out loud.” There’s no name next to either.']
    ],
    talk: {
      inspector: ['TICKET INSPECTOR', ['Smile, please. That’s a *zone one* smile. This is zone two.', 'Skates are luggage. Luggage needs a ticket. You need a ticket. The ticket needs a ticket.'], ['Go through. Everybody go through. I’ve eaten the tickets.']],
      lost: ['LOST PROPERTY', ['Umbrellas, gloves, one trombone. Nobody ever comes for the trombone.', 'If you’ve lost your sense of rhythm, that’s form nine.'], ['Somebody came for the trombone! Somebody came for the *TROMBONE!*']],
      busker: ['BUSKER', ['I’m a busker. I’m allowed the hat.', 'I play the accordion. I’m allowed to *say* I play the accordion.'], ['They gave me it back. My hands remembered before I did.']],
      cleaner: ['CLEANER', ['Thirty-one lamps. Somebody lights them every night. It isn’t me. I just don’t sweep there.', 'You’re standing where the stage was. Mind your feet.'], ['I saw who lights them. That tall fella off the telly. He was crying, and he was *still smiling*.']],
      labeller: ['DANCE LABELLER', ['I label dances. That one’s “elbows”. That one’s “more elbows”.', 'You’re very popular in here. You’ve got your own *rack*.'], ['I’ve put everybody down as “happy”. It isn’t a lie any more.']]
    }
  },
  sewers: {
    voice: 'GARY',
    lines: [
      ['ENGINE PRESSURE +20%', 'One valve! It skipped a beat. So did I, I’m standing next to the boiler.'],
      ['ENGINE PRESSURE +40%', 'Two. They’ve stopped walking in step up here. They keep bumping into each other and *apologising*. It’s beautiful.'],
      ['ENGINE PRESSURE +60%', 'Three. I played my demo to the night guard. He said it was “fine”. *Fine!* Thirty years I’ve waited for a review.'],
      ['ENGINE PRESSURE +80%', 'Juno? It’s me! Sorry! I’m talking into the *toaster*. They took my phone and my shoelaces and left me the toaster. Nobody ever suspects a toaster.', 'BOLT'],
      ['', '']
    ],
    done: 'THE MOOD ENGINE IS SHAKING',
    tapes: [
      ['CITY ENGINEER', '“We built the Engine to pace the escalators. Then they asked if it could pace the people *on* them.”'],
      ['A CONTRACT, READ ALOUD', '“Four hundred phrases, one afternoon, forty crowns and a sandwich. Clause nine: *and all other words*.”'],
      ['GARY, ALONE WITH HIS TAPE', '“Forty-one minutes. I don’t need them to like it. That’s a lie. I need them to like it.”'],
      ['MINISTER GLEE, OFF AIR', '“Nobody ever asks who pulled the switch. I’d tell them. I’ve been waiting all these years for somebody to ask.”'],
      ['THE LAST MIDNIGHT SHOW', '“That’s all from the gap between the stations. If you’ve got the headphones on: they’re *meant* to be too big. You grow.”']
    ],
    talk: {
      sluice: ['SLUICE KEEPER', ['Everything the city isn’t allowed to say ends up down here. You should hear it after a wedding.', 'Don’t mind the echo. It’s nosy.'], ['The water’s going *round*. It hasn’t gone round in years!']],
      oiler: ['ENGINE OILER', ['I oil it. Once I oiled it on the offbeat, and three people fell over in the high street.', 'It asks questions now, at night. Little ones. What’s a *whale*?'], ['It’s wobbling! I’ve never seen it wobble! I’m not going to fix it!']],
      guard: ['PUMP ROOM GUARD', ['The one in there won’t stop humming. I’ve started to like it. Don’t tell anyone.', 'The other one’s named all the pipes. That one’s Susan.'], ['The door’s fallen off. I’m putting that down as *weather*.']]
    }
  }
};

const DRONE_LINES = ['LOITERING IS A PRIVILEGE.', 'MIND THE STEP. ♪', 'SMILE CHECK IN PROGRESS.', 'YOUR POSTURE HAS BEEN NOTED.', 'FUN DETECTED. ANALYSING…', 'ONE STEP. ONE SECOND. ♪', 'HAVE YOU TRIED SITTING DOWN?', 'PLEASE STOP BEING INTERESTING.'];
const DRONE_GRIND = ['HAND ON THE RAIL. NOT *FEET*.', 'THAT IS NOT WHAT THE RAIL IS FOR.', 'THE RAIL IS FOR HANDS, CITIZEN.'];
const NOTICES = {
  net: [['SAFETY NET DEPLOYED', 'Nobody falls in Gleam City. You’re welcome.'], ['SAFETY NET DEPLOYED', 'That’s the comfortable one. Ask for it by name.'], ['CAUGHT YOU', 'Falling is a form of running. Please take the stairs.']],
  re: [['RE-EDUCATION COMPLETE', 'You feel a level amount of good. Returning you to an approved location.'], ['RE-EDUCATION COMPLETE', 'Kevin says hello. Kevin isn’t humming.'], ['THANK YOU FOR CALMING DOWN', 'Your file has been updated. Your file is getting quite long.']],
  soaked: ['FISHED OUT BY THE MINISTRY', 'Swimming without a permit. This has been noted, in waterproof ink.']
};
const pickOne = (a) => a[Math.random() * a.length | 0];
