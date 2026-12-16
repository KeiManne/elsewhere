// Put the web game's textures and speech beside the page. The two portable
// builds stay self-contained. Pass the website wrapper to keep its bridge.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {gzipSync}=require('node:zlib');
const page=path.resolve(process.argv[2]||path.join(__dirname,'../dist/elsewhere.html'));
const root=path.dirname(page),source=process.argv[2]?page:path.join(__dirname,'index.html');
if(['index.html','inline.html'].some(file=>path.resolve(__dirname,file)===page))throw Error('Choose a separate destination for the web game');
const urls=new Set();
function store(file,bytes){
 const url='assets/elsewhere/'+file,target=path.join(root,url);
 if(!urls.has(url)){
   fs.mkdirSync(path.dirname(target),{recursive:true});
   fs.writeFileSync(target,bytes);
   urls.add(url)
 }
 return (process.argv[2]?'/':'./')+url
}
const src=fs.readFileSync(source,'utf8');
const speech=/(<script\b[^>]*\bid=["']voice-bank["'][^>]*>)([\s\S]*?)(?=<\/script>)/i;
if(!speech.test(src)||!src.includes('id="world"'))throw Error('Expected a built Elsewhere page');
// These are already on screen when the player makes the first choice.
// Keep all four prints together even on a slow connection.
const first=new Set(['surfaces/lroc_1k.jpg','ldem_3_8bit.jpg',
 ...['city','liner','valley','circuit'].map(place=>'departures/'+place+'.webp')
].map(file=>fs.readFileSync(path.join(__dirname,file),'base64')));
const lines=require('./voices/lines.json');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const html=src.replace(speech,(_,tag,current)=>{
 const bank=JSON.parse(current);
 for(const line of Object.keys(bank)){
   const id=lines[line];
   if(!id)throw Error('The game and voice list differ. Rebuild the game.');
   const bytes=fs.readFileSync(path.join(__dirname,'voices',id+'.mp3'));
   bank[line]=store('voices/'+digest(bytes).slice(0,12)+'.mp3',bytes)
 }
 return tag+JSON.stringify(bank).replaceAll('<','\\u003c')
}).replace(/data:(?:image|audio|video)\/(webp|jpeg|png|mpeg|mp4);base64,([A-Za-z0-9+/=]+)/g,(url,type,encoded)=>{
 // A lower bound on the regex repeat exhausts V8's stack on a whole film.
 if(encoded.length<2048||first.has(encoded))return url;
 const bytes=Buffer.from(encoded,'base64');
 const id=digest(bytes).slice(0,16);
 if(type==='mpeg')return store('music/'+id+'.mp3',bytes);
 return store('surfaces/'+id+'.'+(type==='jpeg'?'jpg':type),bytes)
});
for(const encoded of first)if(!html.includes(encoded))throw Error('Missing the opening sky or a destination print');
fs.writeFileSync(page,html);
console.log(page, gzipSync(html).length,'bytes with gzip.',urls.size,'files written.')
