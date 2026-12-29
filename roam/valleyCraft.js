import {B,block,depth} from './seams.js';
import {validSupply,worn,recipes,owns,ready as canMake} from './provisions.js';

// Two new craftable blocks live past B.bat (43) so existing item IDs,
// mineral tables and older saves stay untouched. Their textures sit in
// unused atlas slots 28 and 29 (out of 32).
export const EXTRA={lantern:44,chime:45};
export const STOCK_LENGTH=EXTRA.chime+1;
export const EXTRA_TILES={[EXTRA.lantern]:28,[EXTRA.chime]:29};
export const EXTRA_COLOURS={[EXTRA.lantern]:0xffcf82,[EXTRA.chime]:0xc27b43};
export const EXTRA_NAMES={[EXTRA.lantern]:'Paper lantern',[EXTRA.chime]:'Cedar chime'};

export function isExtraBlock(b){
 return b===EXTRA.lantern||b===EXTRA.chime
}
export function isPlaceable(b){
 return block(b)||isExtraBlock(b)
}
export function isSupply(b){
 return validSupply(b)||isExtraBlock(b)
}
export function isValidBag(q){
 return !!(q&&[q.x,q.y,q.z].every(Number.isFinite)&&q.y>-depth&&q.y<48&&Math.abs(q.x)<40&&Math.abs(q.z)<40&&
  Array.isArray(q.loot)&&q.loot.length>0&&q.loot.every(item=>Array.isArray(item)&&item.length===2&&
  isSupply(item[0])&&!worn.includes(item[0])&&Number.isSafeInteger(item[1])&&item[1]>0))
}
export function tileSlot(b){
 return EXTRA_TILES[b]??b
}
export function extraName(b){
 return EXTRA_NAMES[b]||''
}
export function amberPower(b){
 return b===6?255:b===EXTRA.lantern?242:b===B.cap?186:0
}
export function isWarmLight(b){
 return b===6||b===B.cap||b===EXTRA.lantern
}
export function extraInstruction(b,touch){
 const key=(k,v)=>touch?'Tap '+v:'Press '+k;
 if(b===EXTRA.lantern)return key('G','Place')+' for a warm paper glow in the garden or mine.';
 if(b===EXTRA.chime)return key('G','Place')+' to build. Walk over or '+(touch?'tap the prompt':'press F')+' to ring a pentatonic note.';
 return ''
}

const extraPlans=[
 [EXTRA.lantern,[2,5,6],2,'Combine cedar planks, cherry blossom and glowing amber.',false,0],
 [EXTRA.chime,[2,11,12],2,'Carve a cedar log with planks and sandstone.',false,0]
];
export const extraRecipes=extraPlans.map(([product,pattern,count,tip,needsBench,category])=>{
 const cost=Array.from(new Set(pattern),id=>[id,pattern.filter(b=>b===id).length]);
 return {product,pattern,cost,count,tip,needsBench,category}
});
export const allRecipes=[...recipes,...extraRecipes];
export function matchAll(table){
 const ids=table.filter(Boolean);
 return allRecipes.find(r=>r.pattern.length===ids.length&&r.cost.every(([b,n])=>ids.filter(v=>v===b).length===n))
}
export function readyAny(stock,r){
 return canMake(stock,r)
}
export {owns};

// Paint atlas tiles 28 and 29 deterministically without touching valley.js's terrain RNG.
export function paintExtraTiles(texel){
 // Tile 28: Paper lantern (warm peach-cream washi paper in dark cedar frame with blossom seal).
 const L=EXTRA_TILES[EXTRA.lantern];
 texel(L,0,0,16,16,'#ffe4b5');
 for(let y=2;y<14;y+=2)texel(L,2,y,12,1,y%4===0?'#f7cf92':'#fff1cf');
 texel(L,3,3,10,10,'#fff5d6');
 for(let y=4;y<12;y+=2)texel(L,3,y,10,1,'#f8d39a');
 // Dark cedar rails and corner posts.
 texel(L,0,0,16,2,'#4b2920');texel(L,0,14,16,2,'#4b2920');
 texel(L,0,0,2,16,'#5c3326');texel(L,14,0,2,16,'#5c3326');
 texel(L,1,1,14,1,'#7a4531');texel(L,1,14,14,1,'#3a1f19');
 // Subtle crimson cherry blossom mark in the centre of the paper.
 texel(L,7,6,2,4,'#e3656e');texel(L,6,7,4,2,'#f2848c');texel(L,7,7,2,2,'#ffdf78');

 // Tile 29: Cedar chime (carved cedar sound box with three stepped brass chime bars).
 const C=EXTRA_TILES[EXTRA.chime];
 texel(C,0,0,16,16,'#b3703f');
 for(let y=0;y<16;y+=4){
   texel(C,0,y,16,1,'#7c4627');
   texel(C,0,y+1,16,1,'#cb8750')
 }
 // Dark bevelled sound cavity.
 texel(C,2,2,12,12,'#5e3422');
 texel(C,3,3,10,10,'#3b2019');
 // Three stepped brass chime bars across the resonance box.
 texel(C,4,4,2,8,'#f3b84c');texel(C,4,4,1,8,'#ffe48f');
 texel(C,7,5,2,7,'#e9a83e');texel(C,7,5,1,7,'#ffdf82');
 texel(C,10,6,2,6,'#de9934');texel(C,10,6,1,6,'#ffd874');
 // Small brass corner pins.
 for(const [px,py] of [[1,1],[14,1],[1,14],[14,14]])texel(C,px,py,1,1,'#f6c45c')
}

// D major pentatonic intervals across an octave and a half, played by pitching
// real recorded foley samples from roam/sfx/sprites.json (never api.beep).
export const PENTATONIC_RATIOS=[0.749,0.841,0.944,1.122,1.26,1.498,1.682,1.888];
export function chimeStep(x,y,z){
 const n=Math.floor(x)+Math.floor(z)+Math.floor(y)*2;
 return ((n%PENTATONIC_RATIOS.length)+PENTATONIC_RATIOS.length)%PENTATONIC_RATIOS.length
}
export function chimePitch(x,y,z){
 return PENTATONIC_RATIOS[chimeStep(x,y,z)]
}

// Ring a Cedar chime using real recorded samples from sprites.json ('china'/'brass' + 'knock')
// pitched along the pentatonic scale, falling back to api.foley('deskBell') if audio isn't decoded.
export function ringChime(api,x,y,z,pan=0,volume=.78){
 const step=chimeStep(x,y,z),ratio=PENTATONIC_RATIOS[step];
 if(!api)return step;
 const clampedPan=Math.max(-1,Math.min(1,pan));
 const ctx=api.audible&&api.output?.context;
 const tone=ctx&&api.samples?.hit?.('china')||ctx&&api.samples?.hit?.('brass');
 if(ctx&&tone){
   const now=ctx.currentTime;
   const src=ctx.createBufferSource(),amp=ctx.createGain();
   src.buffer=tone.buffer;
   src.playbackRate.value=ratio;
   const len=Math.min(.62,tone.length/ratio);
   const level=.24*volume;
   amp.gain.setValueAtTime(0,now);
   amp.gain.linearRampToValueAtTime(level,now+.004);
   amp.gain.exponentialRampToValueAtTime(.0005,now+len);
   let panner=null;
   if(clampedPan&&ctx.createStereoPanner){
     panner=ctx.createStereoPanner();panner.pan.value=clampedPan;
     src.connect(amp);amp.connect(panner);panner.connect(api.output)
   }else{
     src.connect(amp);amp.connect(api.output)
   }
   src.onended=()=>{src.disconnect();amp.disconnect();panner?.disconnect()};
   src.start(now,tone.offset);src.stop(now+len+.02);
   // Add a subtle cedar tap underneath via real foley.
   api.foley?.('wood',.18*volume,clampedPan);
   return step
 }
 api.foley?.('deskBell',.46*volume,clampedPan);
 return step
}
