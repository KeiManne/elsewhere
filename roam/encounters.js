// Only completed exchanges count. Event replies stay true after a reload.
// Each cue distinguishes one subject, so a callback can't replace a different quest.
export const receiptKey='km.afterglow.receipt';
export const replies=[
 ["Idris","I’m practising","They let me back on the pier. I have to use a tennis ball."],
 ["Jude","I’ve spent","Found my cab. I was leaning on it."],
 ["Pia","You got a pass","They punched my ticket today. Seven years and he finally looked."],
 ["Noor","I took a towel","Did you take a towel? Good. What did the paper say?","answer"],
 ["Sol","A bloke","You’re from Minecraft too? Just leave the lemon tree alone.","valley-block"],
 ["Mira","If you’re off","What was the answer? Hang on, let me get a pen.","answer"],
 ["Ari","I asked the pianist","He knows the first four bars of my song. I know the last four. We’re getting there."],
 ["Luka","Please tell me","I watched it back. The seagull’s in focus. I’m not."],
 ["Eli","Boris gave","You know what he paid me to fix that dent? A little pink cooler."],
 ["Clerk","Keep the receipt","Oh, come on. That’s your third receipt. You doing your taxes?"],
 ["Boris Orlov","Do me a favour","Mum came by. I did six trips up and down in that lift."],
 ["Zia","The express left","The next one’s at six. I’ve stopped asking which day."],
 ["Zia","You found Chiefs","I gave Ren my ferry ticket. He put it up behind the bar."],
 ["Phil","Easy round, yeah?","Go easy on me this time.","phil-spar"],
 ["Rafi","She made","I’ve got my own flask now. She tied it to my belt."],
 ["Tali","I carry","You took that flask back? That was half my post.","water-run"],
 ["Nim","One turn","I’ve been waiting for a breeze since breakfast. These are my last clean socks."],
 ["Stilgar","Stand here","You heard it too. Everyone at Saltwell thinks I’m humming.","sand-song"],
 ["Yui","Oh, listen.","He sleeps at the foot of my bed now. I get the other end."],
 ["Yui","That fox","He sleeps at the foot of my bed now. I get the other end.","grove-fox"],
 ["Taro","I can sell","I redrew your map this morning. There goes the wind.","km.taro.map"],
 ["Vell","The purple","You were here tomorrow. You asked for a refund.","km.vell.fruit"],
 ["Rook","If customs","The socks have eaten through the crate.","km.rook.crate"],
 ["Nila","The ramp’s open","They signed for the ice. Funny, they’ve put it down as water.","liner-blade"],
 // Keep the old save topic when a new recording shares its first words.
 ["Lookout","You didn’t see us","Good news. They moved the gate.",null,"You didn’t"],
 ["Pianist","We’re doing","He asked for a lullaby. We’re on the ninth verse."],
 ["Kit","I told him my flight","They’re sending a bus."],
 ["Red twin","Three swings","You got my good arm. Can we swap ends?","liner-pin"],
 ["Blue twin","My brother","I swapped helmets with him. Mum still knew."],
 ["Milo","It’s my first","Second landing. I’m keeping my eyes open for this one."],
 ["Bram","I’ve been keeping","I started counting in plates. Pax keeps washing them."],
 ["Tove","I wrote a poem","I can see my window from here. I really should go and turn that light off."],
 ["Pax","You win.","You win again. Can we at least let the pans soak?"],
 ["Pax","You’re on dishes","You missed a bit. Same pan as last time."],
 ["Drummer","Gale’s finally","Another encore? All right. This time I’ll use brushes."],
 ["Moss","I do the forecast","I saw you leave. You’re taller through the telescope."],
 ["Clove","I’m on cloud","It’s split in two. I’ve asked for help."],
 ["Rupert","I asked for a transfer","I can see the kettle from here."],
 ["Beacon","He only wanted","I gave him my earplugs. Now I can hear the band."],
 ["Dot","Follow me. If anyone asks","This way. The twins want to know if you do weddings.","liner-dance"],
 ["Zip","If you see","I brought soup today. I don’t know why I did that."],
 ["Race control","Final lap","Last lap. Bring it home.","podium"]
];

// These are the two things Yui can actually have heard back about the cup.
// Only finish() hands the answer to her memory after her reply plays.
export const teaReply={
 full:'You did? Oh, that’s lovely. I’ll go round. There’s a door.',
 empty:'Good. I made that in March.'
};

export const lunchKey='km.broadway.lunch';
export const lunch={
 offer:'You going up to the red steps? My brother Lou’s got the other cart. Can you take him his lunch?',
 directions:'He’s just before the red steps. Same umbrella. Much worse pretzels.',
 before:'You want a pretzel? Go see my sister down on Forty-second. Mine are terrible.',
 bag:'My sister sent this? Please don’t be a hot dog. Please don’t be a hot dog.',
 open:'Oh, thank God. Sushi. Tell her I love her.',
 again:'You didn’t tell her I said that, did you?',
 message:'He said that? Hang on. Say it again. I wanna get it on my phone.',
 saved:'I play it for him every time we have a fight.'
};
export const coffee={
 first:'I’ve been coming here eight years. He still spells Mae with a Y.',
 thanks:'There. With an E. Thanks, love.',
 again:'He got it right today. Mind you, I brought my own cup.'
};

export function recall(storage,found,name,line){
 if(name==='Lou'&&line===lunch.open)return {line,heard:()=>storage.setItem(lunchKey,'message')};
 if(name==='Rita'&&line===lunch.message)return {line,heard:()=>storage.setItem(lunchKey,'saved')};
 if(name==='Mae'&&line===coffee.thanks)return {line,heard:()=>storage.setItem('km.mae.cup','1')};
 if(name==='Yui'&&(line===teaReply.full||line===teaReply.empty)){
   return {line,heard:()=>storage.setItem('km.yui.tea',line===teaReply.full?'full':'empty')}
 }
 const row=replies.find(([actor,cue])=>name===actor&&line.startsWith(cue));
 if(!row)return {line};
 const [,cue,after,event,topic=cue]=row;
 if(event){
   const done=event.startsWith('km.')?storage.getItem(event)==='1':found.has(event);
   return {line:done?after:line}
 }
 const key='km.talk.'+name+'.'+topic;
 if(storage.getItem(key)==='1'||name==='Clerk'&&storage.getItem(receiptKey))return {line:after};
 return {line,heard:()=>storage.setItem(key,'1')}
}
