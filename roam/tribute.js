// Credits are plain local text. A connection is only needed to visit a creator.
const sources=[
 ['dunes','Dune: Part Two','Frank Herbert, Denis Villeneuve and the film crew','https://www.legendary.com/film/dune-part-two/'],
 ['liner','LEGO Star Wars II: The Original Trilogy','Traveller’s Tales, LucasArts and the artists of Star Wars','https://www.ttgames.com/'],
 ['valley','Minecraft','Mojang Studios','https://www.minecraft.net/en-us/about-minecraft'],
 ['circuit','Mario Kart Wii','Nintendo','https://www.nintendo.com/en-gb/Games/Wii/Mario-Kart-Wii-281848.html'],
 ['city','Grand Theft Auto V & VI','Rockstar Games','https://www.rockstargames.com/games'],
 ['moon','The Hitchhiker’s Guide to the Galaxy','Douglas Adams','https://www.penguinrandomhouse.com/series/HGG/hitchhikers-guide-to-the-galaxy/']
];
export function tribute($,api,page,close,begin,stats){
 const seen=new Set();
 const credit=document.createElement('button');
 credit.id='inspired';credit.hidden=true;credit.title='See the credits';
 $('#where').after(credit);
 let timer;
 // Leave all links available in the full credits, even with motion turned off.
 const intro=$('#dedication em'),opening=['Dune: Part Two','LEGO Star Wars II','Mario Kart Wii','Minecraft','Grand Theft Auto V & VI'];
 let index=0;
 const reel=api.reduced?null:setInterval(()=>{
   if(!api.cover){clearInterval(reel);return}
   if(document.hidden||$('#book').open)return;
   intro.textContent=opening[++index%opening.length];
   intro.animate([{opacity:.1},{opacity:1}],{duration:315})
 },3100);
 function show(){
   const list=sources.map(([,name,author,url])=>'<a href="'+url+'" target="_blank" rel="noopener"><span>'+name+'<small>'+author+'</small></span>'+api.icons.out+'</a>').join('');
   page('Elsewhere  /  Credits','<h2 id="heading">With thanks</h2><p>I love these games and these films.</p>'+
     '<div class="credits">'+list+'</div><a class="nasa" href="https://svs.gsfc.nasa.gov/4720/" target="_blank" rel="noopener">Lunar maps by NASA’s Scientific Visualization Studio '+api.icons.out+'</a>'+
     '<footer>Adapted planet and star maps from <a class="nasa" href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope by INOVE</a> under <a class="nasa" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Resized and packed into a single texture.</footer>'+
     '<footer>Melbourne uses adapted <a class="nasa" href="https://data.melbourne.vic.gov.au/explore/dataset/2023-building-footprints/" target="_blank" rel="noopener">building outlines</a> and <a class="nasa" href="https://data.melbourne.vic.gov.au/explore/dataset/road-segment/" target="_blank" rel="noopener">street measurements</a> from the City of Melbourne under <a class="nasa" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</footer>'+
     '<footer>Times Square follows the <a class="nasa" href="https://data.cityofnewyork.us/City-Government/BUILDING/5zhs-2jue" target="_blank" rel="noopener">buildings</a>, <a class="nasa" href="https://data.cityofnewyork.us/Transportation/NYC-Planimetric-Database-Roadbed/i36f-5ih7" target="_blank" rel="noopener">streets</a> and <a class="nasa" href="https://data.cityofnewyork.us/Transportation/NYC-DOT-Pedestrian-Plazas-Polygon/k5k6-6jex" target="_blank" rel="noopener">plazas</a> in NYC Open Data.</footer>'+
     '<footer>I made character voices with <a class="nasa" href="https://github.com/QwenLM/Qwen3-TTS" target="_blank" rel="noopener">Qwen3 VoiceDesign</a>.</footer>'+
     '<footer>Made by Keith Menezes as an independent tribute. None of these creators sponsored this game.</footer>'+
     (stats.enabled?'<details class="stats"><summary>Play data</summary>'+
       (stats.blocked?'<p>'+stats.blocked+' This browser won’t share play data.</p>':
        '<p>I keep your player name, time in each place and progress for 60 days to see where people get stuck. You can play as Guest. Your save stays on this device.</p><label><input type="checkbox" autocomplete="off"> Share play data on this device</label>')+
       '</details>':'')+
     (api.cover?'<button class="action">Play Elsewhere '+api.icons.arrow+'</button>':''),'tribute');
   if(stats.enabled&&!stats.blocked)stats.preference($('.stats input'));
   const play=$('.tribute .action');if(play)play.onclick=()=>{close();begin()}
 }
 credit.onclick=show;
 function arrive(id){
   clearTimeout(timer);credit.hidden=true;
   const entry=sources.find(s=>s[0]===id);
   if(!entry||seen.has(id)||id==='moon'&&!api.has('answer'))return;
   seen.add(id);
   const text=id==='liner'?'LEGO Star Wars II':id==='city'?'Grand Theft Auto V & VI':id==='moon'?'Douglas Adams':entry[1];
   credit.textContent=id==='valley'?'A tribute to '+entry[2]:'Inspired by '+text;credit.hidden=false;
   for(const a of credit.getAnimations())a.cancel();
   if(!api.reduced)credit.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.85},{opacity:0}],{duration:5300,fill:'forwards'});
   timer=setTimeout(()=>credit.hidden=true,5300)
 }
 return {show,arrive}
}
