// A small reader for the embedded game, which has no access to file URLs.
const fs=require('node:fs');
const local=f=>require('node:path').join(__dirname,f);
const read=name=>fs.readFileSync(local('../../journey/'+name+'.html'),'utf8');
const pages=fs.existsSync(local('../../journey/writing.html'))?fromSite():require('../assets/reader.json');
function fromSite(){
 const pages={},writing=read('writing');
 const entries=Array.from(writing.matchAll(/href="\.\/(essay-[\w-]+)\.html"><span class="t">([^<]+)/g));
 for(const [,id] of entries)pages[id]=read(id).match(/<article\b[\s\S]*?<\/article>/)[0];
 const links=entries.map(([,id,title])=>'<p><a href="./'+id+'.html">'+title+'</a></p>').join('');
 pages.writing='<h1>Writing</h1>'+links;
 const home=read('index'),letters=read('letters');
 const copy=(doc,klass)=>doc.match(new RegExp('<p class="'+klass+'">[\\s\\S]*?</p>'))[0];
 pages.index=home.match(/<h1 class="statement"[\s\S]*?<\/h1>/)[0]+copy(letters,'about-line')+'<h2>Writing</h2>'+links;
 pages.letters='<h1>The Lived Experiment</h1>'+copy(letters,'get-line')+'<h2>About</h2>'+copy(letters,'about-line')+links;
 return pages
}
pages.gallery='<h1>Gallery</h1><div class="prints">'+Array.from({length:15},(_,i)=>{
 const src='../assets/photos/thumb/p'+String(i+1).padStart(2,'0')+'.jpg';
 return '<img alt="Print '+(i+1)+'" src="data:image/jpeg;base64,'+fs.readFileSync(local(src)).toString('base64')+'">'
}).join('')+'</div>';
module.exports=pages;
