// Print the type once per ink strike. Carry a held plate forward without re-rasterising.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const out=process.argv[2],portrait=process.argv.includes('--portrait')
async function plates({type,sloped,seals,portrait}){
 for(const [name,file] of [['Book',type],['Post',sloped]]){
  const font=new FontFace(name,'url(data:font/woff2;base64,'+file+')')
  document.fonts.add(await font.load())
 }
 const paper=document.createElement('canvas')
 paper.width=portrait?1080:1920;paper.height=portrait?1920:816
 const c=paper.getContext('2d',{willReadFrequently:true})
 function clear(){
  c.fillStyle='black';c.fillRect(0,0,paper.width,paper.height)
 }
 function line(text,size,y,tracking,color,face='Book'){
  c.fillStyle=color;c.font=size+'px '+face;c.letterSpacing=tracking+'px'
  c.textBaseline='alphabetic';c.textAlign='left'
  const m=c.measureText(text)
  if(m.actualBoundingBoxLeft+m.actualBoundingBoxRight > paper.width-(portrait?148:240))throw Error('type too wide '+text)
  c.fillText(text,paper.width/2+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y)
 }
 function mark(number,amount,y){
  c.save()
  c.translate(paper.width/2+(number-1.5)*129,y+[3,-3,1,-2][number]);c.rotate([-.147,.05,-.055,.096][number])
  c.lineJoin='round';c.lineCap='round'
  c.scale(amount,amount)
  c.strokeStyle=['#ecb3ab','#c1d7aa','#f9ac81','#9fd0dd'][number]
  c.shadowColor=['#ed82688f','#bdd89693','#ff99688f','#88cddc8f'][number]
  c.shadowBlur=14
  c.lineWidth=3.7;c.beginPath();c.arc(0,0,40.52,0,Math.PI*2);c.stroke()
  c.translate(-29.28,-29.28);c.scale(2.44,2.44);c.lineWidth=1.6;c.stroke(new Path2D(seals[number]));c.restore()
 }
 const inks={},ivory='#fff0d9',ochre='#d8b890'
 const save=name=>inks[name]=paper.toDataURL('image/jpeg',.994).split(',')[1]
 clear();save('black')
 if(portrait){
  line('THE ANSWER’S',83,876,4.31,ivory)
  line('ON THE MOON.',83,1006,4.31,ivory)
 }else line('THE ANSWER’S ON THE MOON.',66,433,4.11,ivory)
 save('question')
 clear()
 if(portrait){
  line('Play in your browser',58,782,-1.25,ochre)
  line('keithjmenezes.com/elsewhere',63.9,954,-2.41,ivory)
  line('In-engine cinematic capture',34,1212,.54,'#ad9d88')
 }else{
  line('Play in your browser',57,328,-1.23,ochre)
  line('keithjmenezes.com/elsewhere',110,473,-4.43,ivory)
  line('In-engine cinematic capture',28.8,724,.54,'#ad9d88')
 }
 save('address')
 for(const long of [false,true]){
  for(let j=0;j<12;j++){
   clear()
   const gold=portrait?c.createLinearGradient(90,817,992,1002):c.createLinearGradient(342,318,1490,546)
   gold.addColorStop(0,'#eac699');gold.addColorStop(.36,'#fff2dc');gold.addColorStop(.67,'#f9e9ce');gold.addColorStop(1,'#dcb086')
   if(portrait){
    line('Elsewhere',182,long?1012:1060,-11.44,gold,'Post')
    if(long)line('A GAME BY KEITH MENEZES',31,1147,5.2,'#e7cfac')
   }else line('Elsewhere',263,long?526:563,-16.63,gold,'Post')
   if(long&&!portrait)line('A GAME BY KEITH MENEZES',35.1,636,6.1,'#e7cfac')
   for(let i=0;i<4;i++){
    const age=j-i*3
    if(age>=0)mark(i,[1.109,.982,1][Math.min(2,age)],portrait?(long?736:786):(long?189:231))
   }
   save((long?'title60':'title30')+'-'+j)
  }
 }
 return inks
}
async function print(){
 const b=await chromium.launch({headless:true})
 try{
  const pg=await b.newPage({offline:true})
  const data=name=>fs.readFileSync('assets/fonts/bonum-'+name+'-regular.woff2','base64')
  const drawings=fs.readFileSync('roam/build.cjs','utf8')
  const seals=['key','blocks','race','blade'].map(s=>drawings.match(new RegExp(s+":'([^']+)'"))[1])
  const lines=await pg.evaluate(plates,{type:data('web'),sloped:data('sloped'),seals,portrait})
  fs.mkdirSync(out,{recursive:true})
  for(const [key,span] of Object.entries({black:45,question:36,title60:90,title30:60,address:96})){
   let previous,file
   for(let j=0;j<span;j++){
    const frame=key.startsWith('title')?key+'-'+Math.min(11,j):key
    const dst=path.join(out,key+'-'+String(j).padStart(3,'0')+'.jpg')
    if(fs.existsSync(dst))fs.unlinkSync(dst)
    if(previous===frame)fs.linkSync(file,dst)
    else fs.writeFileSync(dst,Buffer.from(lines[frame],'base64'))
    file=dst;previous=frame
   }
  }
 } finally{await b.close()}
}
print().catch(err=>{console.error(err);process.exitCode=1})
