import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {
 IMPACT_TIME,SWING_WINDOW,SWEET_SPOT,BOUNDARY_METRES,
 classifySwing,driveBall,ovalProfile,lunarPitch
} from './lunarPitch.js';
import {surveyTerrain} from './surveyTerrain.js';
import {ringNearMiss} from './ringIce.js';
import {cometPosition,convoyBeaconPosition,detectDeepSpaceTarget} from './spaceComet.js';
import {neighbours,earth} from './ephemeris.js';

function memoryStorage(){
 const map=new Map();
 return {
   getItem:k=>map.has(k)?map.get(k):null,
   setItem:(k,v)=>map.set(k,String(v))
 }
}

test('classifySwing separates sweet spot, clean strikes, edges and misses',()=>{
 assert.equal(classifySwing(IMPACT_TIME-SWING_WINDOW*1.2).grade,'tooEarly');
 assert.equal(classifySwing(IMPACT_TIME-SWING_WINDOW*1.2).contact,false);
 assert.equal(classifySwing(IMPACT_TIME+SWING_WINDOW*1.2).grade,'tooLate');
 assert.equal(classifySwing(IMPACT_TIME+SWING_WINDOW*1.2).contact,false);

 const sweet=classifySwing(IMPACT_TIME);
 assert.equal(sweet.contact,true);
 assert.equal(sweet.grade,'sweet');
 assert.equal(sweet.label,'Middled');

 const edgeSweet=classifySwing(IMPACT_TIME+SWING_WINDOW*SWEET_SPOT*.95);
 assert.equal(edgeSweet.grade,'sweet');

 assert.equal(classifySwing(IMPACT_TIME-SWING_WINDOW*.42).grade,'clean');
 assert.equal(classifySwing(IMPACT_TIME-SWING_WINDOW*.68).grade,'early');
 assert.equal(classifySwing(IMPACT_TIME+SWING_WINDOW*.68).grade,'late');
 assert.equal(classifySwing(IMPACT_TIME+SWING_WINDOW*.92).grade,'edge')
});

test('driveBall launches a middled lunar slog past 180 m while thick edges stay inside the rope',()=>{
 const {site,height,fieldY}=surveyTerrain('luna');
 const middled=driveBall(IMPACT_TIME,height,site,fieldY);
 assert.ok(middled,'expected contact at impact');
 assert.equal(middled.sweet,true);
 assert.equal(middled.six,true);
 assert.ok(middled.carry>=180,'middled carry should exceed 180 m, got '+middled.carry);
 assert.ok(middled.peak>20,'lunar arc apex should climb high in 1/6 g');
 assert.ok(Math.abs(middled.vx)<1e-6,'dead-centre timing drives straight down the ground');
 const groundAtLand=height(site.field.x+middled.landX,site.field.z+middled.landZ);
 assert.ok(Math.abs(middled.arc(middled.span)-groundAtLand)<.5,'ball lands on the crater surface');

 const clean=driveBall(IMPACT_TIME+SWING_WINDOW*.45,height,site,fieldY);
 assert.ok(clean.six&&clean.carry<middled.carry&&clean.vx>0,'late clean strike goes to third man with shorter carry');

 const earlyPull=driveBall(IMPACT_TIME-SWING_WINDOW*.66,height,site,fieldY);
 assert.ok(earlyPull.vx<0,'early shot pulls through midwicket');

 const thickEdge=driveBall(IMPACT_TIME+SWING_WINDOW*.95,height,site,fieldY);
 assert.ok(thickEdge&&thickEdge.grade==='edge');
 assert.equal(thickEdge.six,false,'outer thick edge drops short of the boundary rope');
 assert.ok(thickEdge.carry<BOUNDARY_METRES);

 assert.equal(driveBall(IMPACT_TIME-SWING_WINDOW*1.1,height,site,fieldY),null);
 assert.equal(driveBall(IMPACT_TIME+SWING_WINDOW*1.1,height,site,fieldY),null)
});

test('ovalProfile persists best distance and sixes streak per profile',()=>{
 const profileA=memoryStorage(),profileB=memoryStorage();
 const a=ovalProfile(profileA),b=ovalProfile(profileB);
 assert.equal(a.best,0);assert.equal(a.streak,0);assert.equal(a.bestStreak,0);

 const first=a.recordHit(214);
 assert.equal(first.six,true);assert.equal(first.newBest,true);
 assert.equal(first.best,214);assert.equal(first.streak,1);assert.equal(first.bestStreak,1);

 const second=a.recordHit(195);
 assert.equal(second.newBest,false);assert.equal(second.streak,2);assert.equal(second.bestStreak,2);

 // Profile B remains completely isolated from profile A.
 assert.equal(b.best,0);assert.equal(b.streak,0);

 // A fresh instance reading profileA restores best distance and streak.
 const reloaded=ovalProfile(profileA);
 assert.equal(reloaded.best,214);
 assert.equal(reloaded.streak,2);
 assert.equal(reloaded.bestStreak,2);

 // Non-six hit resets live streak but preserves best distance and best streak.
 const edge=reloaded.recordHit(14);
 assert.equal(edge.six,false);assert.equal(edge.streak,0);
 assert.equal(edge.best,214);assert.equal(edge.bestStreak,2);

 // Missed delivery also resets live streak.
 reloaded.recordHit(260);
 assert.equal(reloaded.streak,1);assert.equal(reloaded.best,260);
 const miss=reloaded.recordMiss();
 assert.equal(miss.streak,0);assert.equal(miss.best,260);assert.equal(miss.bestStreak,2)
});

test('lunarPitch runs a complete sweet-spot six, dust puff, mirror celebration and bowled reset',()=>{
 const {site,height,fieldY}=surveyTerrain('luna');
 const rig=new T.Group();
 const kit={
   box(){},tube(){},weld(){const m=new T.Group();rig.add(m);return m},
   rig,gold:0xce8735,white:0xece5cc,black:0x1b202b,alloy:0x9da3a8
 };
 const pitch=lunarPitch(T,kit,site,fieldY,height);
 const storage=memoryStorage(),sounds=[],notes=[];
 let completed=0;
 const api={
   storage,reduced:false,
   foley:cue=>sounds.push(cue),
   note:text=>{if(text)notes.push(text)}
 };
 const camera=new T.PerspectiveCamera(60,16/9,.1,2000);
 const game=pitch.begin(api,camera,()=>completed++);

 // Start facing a ball and middle it cleanly at IMPACT_TIME.
 game.act();
 assert.equal(game.playing,true);
 for(let i=0;i<117;i++)game.step(1/60,i/60);
 game.act();
 assert.equal(completed,1);
 assert.ok(sounds.includes('smack')&&sounds.includes('snapRing'),'middled hit uses crisp foley cues');

 // Run until touchdown and automatic exit.
 for(let i=0;i<600&&game.playing;i++)game.step(1/30,2+i/30);
 assert.equal(game.playing,false);
 assert.ok(Number(storage.getItem('km.sol.oval.v1'))>=180);
 assert.equal(Number(storage.getItem('km.sol.oval.streak.v1')),1);
 assert.ok(sounds.includes('survey'),'mirror glint celebration triggers survey chime');
 assert.ok(notes.some(n=>n.includes('Middled')&&n.includes('metres')));

 // Start a second delivery and let it bowl the stumps to reset streak.
 game.act();
 for(let i=0;i<240&&game.playing;i++)game.step(1/30,10+i/30);
 assert.equal(game.playing,false);
 assert.equal(Number(storage.getItem('km.sol.oval.streak.v1')),0);
 assert.ok(sounds.includes('rattle'))
});

test('Saturn ringNearMiss distinguishes Cassini gap crossings from ice-berg close passes',()=>{
 const saturn=neighbours[8-earth];
 const tilt={x:Math.sin(saturn.tilt*Math.PI/180),y:Math.cos(saturn.tilt*Math.PI/180)};
 const inPlane=(r,h=0)=>({
   x:saturn.x+tilt.y*r*saturn.r+tilt.x*h,
   y:saturn.y-tilt.x*r*saturn.r+tilt.y*h,
   z:saturn.z
 });
 // Cassini division at 1.95 Saturn radii registers as a clean gap pass.
 const gap=ringNearMiss(saturn,tilt,inPlane(1.95,5),420);
 assert.equal(gap.inGap,true);assert.equal(gap.near,false);assert.equal(gap.intensity,1);

 // Well outside the ring plane produces no near-miss.
 const far=ringNearMiss(saturn,tilt,inPlane(1.6,200),420);
 assert.equal(far.near,false);assert.equal(far.inGap,false);

 // Sweeping across dense ring cells at speed catches near-miss events on left or right.
 let hits=0;
 for(let i=0;i<80;i++){
   const res=ringNearMiss(saturn,tilt,inPlane(1.52+i*.004,(i%5-2)*6),540);
   if(res.near){hits++;assert.ok(res.side===-1||res.side===1);assert.ok(res.intensity>0&&res.intensity<=1)}
 }
 assert.ok(hits>0,'expected deterministic near-miss passes inside the dense ice ring')
});

test('detectDeepSpaceTarget locks onto both the passing comet and the mail-convoy beacon',()=>{
 const comet=cometPosition(12);
 const eye={x:comet.x-9000,y:comet.y,z:comet.z};
 const ahead={x:1,y:0,z:0};
 const foundComet=detectDeepSpaceTarget(eye,ahead,12);
 assert.ok(foundComet&&foundComet.id==='sol-comet'&&foundComet.sighted);

 const away={x:-1,y:0,z:0};
 assert.equal(detectDeepSpaceTarget(eye,away,12),null);

 const beacon=convoyBeaconPosition(40);
 const nearBeacon={x:beacon.x+2000,y:beacon.y,z:beacon.z};
 const foundBeacon=detectDeepSpaceTarget(nearBeacon,away,40);
 assert.ok(foundBeacon&&foundBeacon.id==='sol-convoy'&&foundBeacon.close)
});
