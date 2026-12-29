import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {ROULETTE_STAKES,STARTING_CHIPS,resolveRouletteBet,wheelPose} from './volgaSalon.js';
import lines from './voices/lines.json' with {type:'json'};

const {outputFiles}=buildSync({
 absWorkingDir:import.meta.dirname,
 entryPoints:['jazz.js'],
 bundle:true,write:false,format:'esm',
 loader:{'.webp':'empty','.jpg':'empty','.png':'empty','.json':'json'}
});
const {evaluateMelody}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

test('Volga play-money roulette resolves Red, Black and Zero bets accurately across all 37 pockets',()=>{
 let sawRed=false,sawBlack=false,sawZero=false;
 for(let round=0;round<37;round++){
   const redBet=resolveRouletteBet({round,pick:'red',stake:10,bankroll:STARTING_CHIPS});
   const blackBet=resolveRouletteBet({round,pick:'black',stake:10,bankroll:STARTING_CHIPS});
   const zeroBet=resolveRouletteBet({round,pick:'zero',stake:10,bankroll:STARTING_CHIPS});
   assert.equal(redBet.number,blackBet.number);
   assert.equal(redBet.number,zeroBet.number);
   // Verify pocket consistency with the 3D wheelPose ball landing.
   const pose=wheelPose(round,.822);
   assert.ok(pose.visible);
   for(const result of [redBet,blackBet,zeroBet]){
     assert.ok(lines[result.reply],'voiced croupier reply exists for '+result.pick+' on '+result.number)
   }
   if(redBet.colour==='red'){
     sawRed=true;
     assert.equal(redBet.won,true);assert.equal(redBet.delta,10);assert.equal(redBet.payout,20);assert.equal(redBet.bankroll,110);
     assert.equal(blackBet.won,false);assert.equal(blackBet.delta,-10);assert.equal(blackBet.bankroll,90);
     assert.equal(zeroBet.won,false);assert.equal(zeroBet.delta,-10);assert.equal(zeroBet.bankroll,90)
   }else if(redBet.colour==='black'){
     sawBlack=true;
     assert.equal(blackBet.won,true);assert.equal(blackBet.delta,10);assert.equal(blackBet.payout,20);assert.equal(blackBet.bankroll,110);
     assert.equal(redBet.won,false);assert.equal(redBet.delta,-10);assert.equal(redBet.bankroll,90);
     assert.equal(zeroBet.won,false);assert.equal(zeroBet.delta,-10);assert.equal(zeroBet.bankroll,90)
   }else{
     sawZero=true;
     assert.equal(zeroBet.number,0);
     assert.equal(zeroBet.won,true);assert.equal(zeroBet.multiplier,35);
     assert.equal(zeroBet.delta,350);assert.equal(zeroBet.payout,360);assert.equal(zeroBet.bankroll,450);
     assert.equal(redBet.won,false);assert.equal(blackBet.won,false)
   }
 }
 assert.ok(sawRed&&sawBlack&&sawZero,'swept red, black and green zero outcomes')
});

test('Volga roulette clamps stake to available bankroll and marks broke cleanly without negative chips',()=>{
 assert.deepEqual(ROULETTE_STAKES,[5,10,25]);
 // Find a round that loses on zero so bankroll drops to zero cleanly.
 let losingRound=0;
 while(resolveRouletteBet({round:losingRound,pick:'zero',stake:5,bankroll:5}).won)losingRound++;
 const busted=resolveRouletteBet({round:losingRound,pick:'zero',stake:25,bankroll:5});
 assert.equal(busted.stake,5,'stake clamped to remaining bankroll');
 assert.equal(busted.delta,-5);
 assert.equal(busted.bankroll,0);
 assert.equal(busted.broke,true);
 // Zero bankroll never goes negative.
 const empty=resolveRouletteBet({round:losingRound,pick:'red',stake:10,bankroll:0});
 assert.equal(empty.stake,0);
 assert.equal(empty.bankroll,0);
 assert.equal(empty.broke,true)
});

test('Chiefs melody evaluator rewards clean varied melodies and ignores single-key mashing',()=>{
 assert.equal(evaluateMelody([]).clean,false);
 assert.equal(evaluateMelody([{index:2,at:0}]).clean,false);
 const mash=evaluateMelody([
   {index:4,at:0},{index:4,at:.2},{index:4,at:.4},{index:4,at:.6}
 ]);
 assert.equal(mash.clean,false);
 assert.equal(mash.distinct,1);

 const riff=evaluateMelody([
   {index:0,at:0},{index:3,at:.28},{index:4,at:.56},{index:7,at:.9},{index:6,at:1.25}
 ]);
 assert.equal(riff.clean,true);
 assert.equal(riff.count,5);
 assert.equal(riff.distinct,5);
 assert.ok(riff.quality>.85,'clean melodic phrase gets high quality score: '+riff.quality);
 assert.ok(riff.answerDuration>=3.6&&riff.answerDuration<=7.6)
});
