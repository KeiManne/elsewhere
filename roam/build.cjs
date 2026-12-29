const fs=require('node:fs'),es=require('esbuild');
const local=f=>require('node:path').join(__dirname,f);
const read=f=>fs.readFileSync(local(f),'utf8'),asset=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(local('../assets/'+f)).toString('base64');
const html=read('view.html');
const wrap=(d,n)=>'<svg class="ic '+n+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const paths={
 gym:'M4 15V8a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v4l1-2a2 2 0 0 1 4 1l-2 5-3 2H6ZM6 18v3h11v-3M9 4v3m4-3v3',
 mail:'M2 5h20v14H2ZM2 5l10 8 10-8M2 19l7-8m13 8-7-8',
 computer:'M3 3h18v14H3ZM12 17v4m-5 0h10M6 6h12v8H6Z',
 bag:'M9 5V3h6v2M4 10q0-5 5-5h6q5 0 5 5v11H4ZM4 13h16M8 16h8m-4-3v4M2 12v6m20-6v6',
 blade:'M4 20 18 3l4-1-1 4L6 21l-3 1ZM5 14l6 5M2 18l4 4',
 robot:'M5 7h14v12H5ZM9 2h6M12 2v5M2 10v6m20-6v6M9 12v1m6-1v1M8 19v3m8-3v3',
 seeds:'M12 22V10M12 14Q1 14 2 4q10 1 10 10Zm0 4q0-9 10-10 1 10-10 10ZM6 22h12',
 radio:'M4 7 20 2M2 7h20v14H2ZM6 11h4v6H6Zm8 0h5m-5 3h5m-5 3h3',
 car:'M2 18V9l3-5h14l3 5v9ZM2 10h20M5 14h3m8 0h3M4 18v3m16-3v3',
 ticket:'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4ZM15 6v2m0 3v2m0 3v2M6 9h5m-5 4h3',
 wheel:'M21 11a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 2v9m-9 0h18M7 22l5-11 5 11M5 5l7 6 7-6',
 shop:'M2 10l3-7h14l3 7M4 11v10h16V11M9 21v-6h6v6M2 10q2 4 5 0 3 4 5 0 2 4 5 0 2 4 5 0',
 scope:'M2 14 6 4h4l1 11M22 14 18 4h-4l-1 11M10 10h4M2 15a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0M13 15a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0',
 
 blocks:'M12 2L2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10M7 5l10 5',city:'M2 21h20M4 21V8h6v13m0-17h5v17m0-10h5v10M7 12v1m6-6v1m4 7v1',vinyl:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-7 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 12a7 7 0 0 1 7-7',house:'M2 11l10-9 10 9m-17-3v13h14V8M10 21v-7h4v7',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6',audio:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
 out:'M4 20 20 4M5 4h15v15', arrow:'M1 12h21M14 4l8 8-8 8',close:'M4 4l16 16M4 20 20 4',
 rocket:'M12 2c-3 3-4 5-4 10l-4 5v3l5-2h6l5 2v-3l-4-5c0-5-1-7-4-10ZM12 20v2M12 8v2',
 ride:'M1 14h4l3-6h5l4 6h5M3 17h18M11 11h3M10 5h4',walk:'M13 8l-3 6-1 5-4 2M10 14l5 2 2 5M5 14l2-4 6-2 2 4 4 1M14 3a1.6 1.6 0 1 0 .01 0',
 key:'M8 12a5 5 0 1 1 4 4l-6 6H2v-4ZM15 8h.15',sun:'M12 1 20 12 12 23 4 12ZM12 5v14',
 reset:'M3 12a9 9 0 1 0 2-6M3 2v6h6',boost:'M4 16l8-8 8 8M4 10l8-8 8 8M12 22V9',
 jump:'M5 11l7-7 7 7M12 4v14M4 21h16',
 jack:'M12 2c2 4 9 8 9 12a5 5 0 0 1-9 2 5 5 0 0 1-9-2c0-4 7-8 9-12ZM12 16v5M9 22h6',
 race:'M5 22V3m0 1c4-4 10 4 15 0v10c-6 4-10-4-15 0M10 4v10M15 5v10M5 9c6-4 11 4 15 0',
 relay:'M12 7 8 21M12 7l4 14M9 17h6M7 4a6 6 0 0 0 0 8M17 4a6 6 0 0 1 0 8M4 1a10 10 0 0 0 0 14M20 1a10 10 0 0 1 0 14',
 orbit:'M19 10a7 7 0 1 1-4-4M5 11C-4 19 4 21 14 15S26 2 15 6',
 stash:'M3 7 12 2 21 7v10l-9 5-9-5ZM12 12v10M3 7l9 5 9-5M7 5l9 5v4',
 camera:'M3 8a2 2 0 0 1 2-2h2.5l1.5-2h6l1.5 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 film:'M3 5h18v14H3ZM7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4',
 passport:'M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5ZM8 7h7M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 17h6',
 check:'M4 12l6 6L21 6'
}
const icons=Object.fromEntries(Object.entries(paths).map(([n,d])=>[n,wrap('<path d="'+d+'"/>',n)]));
const photos=[5,8,10,12,13].map(id=>asset('photos/thumb/p'+String(id).padStart(2,'0')+'.jpg','image/jpeg'));
const options={absWorkingDir:__dirname,entryPoints:['main.js'],loader:{'.mp3':'dataurl','.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.mp4':'dataurl'},bundle:true,write:false,format:'iife',target:'es2021',minify:true,legalComments:'none',define:{TRIAL_GRAPHICS:String(process.argv.includes('--trial-graphics')),SITE_FILES:String(fs.existsSync(local('../../journey/writing.html'))),ARCHIVE:JSON.stringify(require('./archive.cjs')),ICONS:JSON.stringify(icons),PHOTOS:JSON.stringify(photos)}};
// Keep long recordings out of the bundler. The site passes a writer for
// streaming files and the portable copy keeps them in its own closure.
function recordings(encode){
 const choice=process.env.EW_SOUNDTRACK,dir=choice||local('music/recordings');
 if(choice==='off'||(!choice&&!fs.existsSync(dir)))return {};
 const result={};
 for(const id of ['dunes','orbit','valley','circuit','liner','cantina','lounge']){
   const file=require('node:path').resolve(dir,id+'.mp3');
   if(!fs.existsSync(file))continue;
   const bytes=fs.readFileSync(file);
   if(!bytes.length)throw Error('Empty recording: '+file);
   result[id]=encode(bytes)
 }
 if(!Object.keys(result).length)throw Error('No room recordings found in '+dir);
 return result
}
function effects(encode){
 const packs=require('./sfx/sprites.json');
 return Object.fromEntries(Object.keys(packs).map(id=>[id,encode(fs.readFileSync(local('sfx/'+id+'.mp3')))]))
}
module.exports={options,recordings,effects};
if(require.main!==module)return;

const logo=read('../assets/brand/icon-condensed.svg').replace(/^[\s\S]*?<svg/,'<svg').replace('id="Layer_1"','aria-hidden="true" fill="currentColor"');
const lines=JSON.parse(read('voices/lines.json'));
const voices=Object.fromEntries(Object.entries(lines).map(([line,id])=>[line,'data:audio/mpeg;base64,'+fs.readFileSync(local('voices/'+id+'.mp3')).toString('base64')]));
const styles=(read('style.css')+read('atlas.css')+read('orbits.css')+read('departures.css')+read('loadout.css')+read('weaponWheel.css')+read('gym.css')+read('fieldCamera.css')+read('passport.css')+read('../sun/arcade.css')).replaceAll('@@GRAIN@@',asset('paper/grain-1.webp','image/webp')).replace('@@PAPER@@',asset('paper/clouds-1.jpg','image/jpeg'));
const audio=bytes=>'data:audio/mpeg;base64,'+bytes.toString('base64');
const music=recordings(audio),sfx=effects(audio);
const code='(()=>{const SOUNDTRACK='+JSON.stringify(music)+',SFX='+JSON.stringify(sfx)+';'+es.buildSync(options).outputFiles[0].text+'})();';
for(const embed of [false,true]){
 const subst={...icons,VOICES:JSON.stringify(voices),MODE:embed?'embedded':'',LOGO:logo,FAVICON:asset('brand/icon-condensed.svg','image/svg+xml'),CSS:styles.replace('@@HEIGHT@@',embed?'552px':'100dvh'),BUNDLE:code.replace(/<\/script/gi,'<\\/script')};
 fs.writeFileSync(local(embed?'inline.html':'index.html'),html.replace(/@@(\w+)@@/g,(_,k)=>subst[k]))
}
