// Local only. The public game has no read endpoint for sessions or postcards.
import {createRequire} from 'node:module';
import {writeFile,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
import {places} from './places.js';
const areaNames={...Object.fromEntries(Object.entries(places).map(([id,p])=>[id,p.name])),
 arcade:'Arcades',shop:'Afterglow Mart',studio:'Fastlane',penthouse:'Volga',cantina:'Cantina',orbit:'In orbit',ice:'Vesper'};
const duration=n=>Math.floor(n/60)+'m '+String(n%60).padStart(2,'0')+'s';
const date=n=>new Date(n).toLocaleString('en-AU',{timeZone:'Australia/Sydney',dateStyle:'medium',timeStyle:'short'});
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function table(heading,columns,rows){
 const row=(items,tag)=>'<tr>'+items.map(v=>'<'+tag+'>'+escape(v)+'</'+tag+'>').join('')+'</tr>';
 return '<h2>'+heading+'</h2><div><table><thead>'+row(columns,'th')+'</thead><tbody>'+rows.map(r=>row(r,'td')).join('')+'</tbody></table></div>'
}
export function report(sessions,postcards=[]){
 const players=new Map(),areas=new Map(),visits=[];
 let total=0;
 for(const s of sessions.sort((a,b)=>b.start-a.start)){
   let p=players.get(s.player);
   if(!p){p={name:s.name,n:0,seconds:0,stamps:new Set(),last:s.start};players.set(s.player,p)}
   p.n++;p.seconds+=s.seconds;total+=s.seconds;
   if(s.answer)p.answer=true;
   if(s.coordinates)p.coordinates=true;
   for(const stamp of s.stamps)p.stamps.add(stamp);
   for(const [area,t] of Object.entries(s.areas)){
     const a=areas.get(area)||{players:new Set(),seconds:0};
     a.players.add(s.player);a.seconds+=t;areas.set(area,a)
   }
   visits.push([date(s.start),s.name,duration(s.seconds),s.initial.stamps.length+' → '+s.stamps.length,
     s.answer&&!s.initial.answer?'Found the answer':s.coordinates&&!s.initial.coordinates?'Got coordinates':'',
     Object.entries(s.areas).map(([k,t])=>areaNames[k]+' '+duration(t)).join(' · ')])
 }
 const people=[...players.values()].sort((a,b)=>b.seconds-a.seconds);
 const finish=people.filter(p=>p.answer).length;
 return '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Elsewhere · Play report</title>'+
 '<style>body{font:17px/1.45 Georgia,serif;color:#291e19;background:#faf6ee;margin:5vw auto;padding:0 5vw;max-width:1350px}h1,h2{font-weight:400;letter-spacing:-.04em}h1{font-size:clamp(38px,6vw,82px);margin:0}h2{margin:1.5em 0 .3em;font-size:32px}p{max-width:68ch}div{overflow-x:auto}table{border-collapse:collapse;text-align:left;width:100%;font-variant-numeric:tabular-nums}th,td{padding:10px 16px 10px 0;border-bottom:1px solid #ddd3c6;min-width:84px}td{overflow-wrap:anywhere;white-space:pre-line}th,small{font:13px/1.35 ui-monospace,monospace;color:#873720}</style>'+
 '<small>KEITH MENEZES &nbsp; / &nbsp; PRIVATE &nbsp; / &nbsp; '+date(Date.now())+' Sydney</small><h1>Elsewhere</h1>'+
 '<p>'+people.length+' player profiles · '+sessions.length+' sessions · '+duration(total)+' active · '+finish+' found the answer</p>'+
 '<p>This includes online sessions with play data enabled. The game counts each browser profile separately, even if two people pick the same name. It pauses the clock in menus, during cutscenes, in hidden tabs and after 30 seconds without input.</p>'+
 (postcards.length?table('Postcards',['Place','Controls','Graphics','Note'],postcards.map(p=>[
   areaNames[p.place],p.touch?'Touch':'Keyboard',p.graphics,p.note
 ])):'<p>No postcards yet.</p>')+
 (people.length?table('Players',['Name','Sessions','Active time','Stamps','Coordinates','Answer','Last played'],people.map(p=>[p.name,p.n,duration(p.seconds),p.stamps.size+'/4',p.coordinates?'Yes':'',''+(p.answer?'Yes':''),date(p.last)]))+
 table('Places',['Place','Players','Active time','Players who earned a stamp'],[...areas].map(([k,a])=>[areaNames[k],a.players.size,duration(a.seconds),['city','valley','circuit','liner'].includes(k)?people.filter(p=>p.stamps.has(k)).length:'']))+
 table('Sessions',['Started in Sydney','Name','Active time','Stamps','Milestone','Time by place'],visits):'<p>No shared sessions yet.</p>')+
 '<p>Online records expire after 60 days. This private snapshot gets replaced each time you run Play report.</p>'
}
export async function records({list,get},prefix){
 const results=[];let cursor;
 do{
   const batch=await list({prefix,cursor,limit:1000});
   for(let i=0;i<batch.blobs.length;i+=8)await Promise.all(batch.blobs.slice(i,i+8).map(async b=>{
     const r=await get(b.pathname,{access:'private',useCache:false});
     if(r)results.push({time:+new Date(b.uploadedAt),data:await new Response(r.stream).json()})
   }));
   cursor=batch.cursor
 }while(cursor);
 return results.sort((a,b)=>b.time-a.time).map(r=>r.data)
}
if(process.argv[1]===import.meta.filename&&process.argv[2]){
 const require=createRequire(new URL('../../../mockups/package.json',import.meta.url));
 const store=require('@vercel/blob');
 const sessions=await records(store,'play/'),postcards=await records(store,'postcards/');
 const path=process.argv[2];
 await mkdir(dirname(path),{recursive:true,mode:0o700});
 await writeFile(path,report(sessions,postcards),{mode:0o600});
 console.log('Saved '+sessions.length+' sessions and '+postcards.length+' postcards to '+path)
}
