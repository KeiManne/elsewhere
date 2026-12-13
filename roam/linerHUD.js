// Render a pair of portraits once from the actual articulated figures, with a separate studio light.
let portraits;
function photograph(T,renderer,knight,pip){
 const size=288,studio=new T.Scene(),buffer=new T.WebGLRenderTarget(size,size);
 buffer.texture.colorSpace=T.SRGBColorSpace;
 const before=renderer.getRenderTarget(),background=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 const paint=new T.MeshPhongMaterial({shininess:48,specular:0x565965});
 const key=new T.DirectionalLight(0xffdfc2,2.21),rim=new T.DirectionalLight(0x7feeff,3.16);
 key.position.set(-4,7,4);rim.position.set(3,2,-3);
 studio.add(key,rim,new T.HemisphereLight(0xffefff,0xd07a9c,1.31));
 const image=(model,angle,y,r)=>{
   const subject=model.clone();subject.visible=true;subject.position.set(0,0,0);
   subject.scale.setScalar(1);subject.rotation.set(0,angle,0);
   subject.traverse(m=>{if(m.isMesh&&m.material.isMeshPhongMaterial&&m.isInstancedMesh)m.material=paint});
   studio.add(subject);
   const lens=new T.OrthographicCamera(-r,r,r,-r,.01,18);
   lens.position.set(0,y+.75,5);lens.lookAt(0,y,0);
   renderer.setRenderTarget(buffer);renderer.clear();renderer.render(studio,lens);
   const pixels=new Uint8Array(size*size*4);
   renderer.readRenderTargetPixels(buffer,0,0,size,size,pixels);
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d'),data=ctx.createImageData(size,size);
   data.data.set(pixels);ctx.putImageData(data,0,0);
   studio.remove(subject);
   subject.traverse(m=>{if(m.isInstancedMesh)m.dispose()});
   return canvas
 };
 try{
   renderer.setClearColor(0,0);
   return [image(knight,Math.PI-.29,1.704,.649),image(pip,-Math.PI/2-.47,.566,1.123)]
 }finally{
   renderer.setRenderTarget(before);renderer.setClearColor(background,alpha);paint.dispose();buffer.dispose()
 }
}
const style=`
#stage[data-place=liner]:has(.linerCrew:not(.visor)) #reticle{display:none}
.linerCrew{--edge:#1c1120;--hot:#ffda8a;--beam:#6cf2ff;position:absolute;right:var(--pad);bottom:calc(var(--low) + 65px);display:flex;align-items:center;gap:0;font:600 clamp(13px,1.16cqw,17px)/1 'Courier New',monospace;filter:drop-shadow(0 .2em .19em #10071385);isolation:isolate}
.linerCrew .rack{display:grid;justify-content:end;position:relative;margin-right:-1.13em;min-width:9.38em;row-gap:.44em;padding:.58em 1.87em .54em 1em;background:linear-gradient(#3c3343,#241e30 42%,#17172b 62%,#252036);border:.13em solid #ffdda5;border-right:0;border-radius:1.22em 0 0 1.22em;box-shadow:inset 0 .16em 0 #fff3,0 0 0 .16em var(--edge),0 .16em 0 .13em #21121c}
.linerCrew .count{display:flex;align-items:center;justify-content:flex-end;gap:.35em;font-weight:900;color:#fff5cc;letter-spacing:-.09em;min-width:6.3em;text-shadow:0 .12em 0 #03040d}
.linerCrew .count strong{font-size:1.72em;letter-spacing:-.07em}
.linerCrew .count small{font-size:1em;color:#f9d499;margin-left:-.12em;letter-spacing:-.05em}
.linerCrew .count svg{width:1.98em;height:1.98em;filter:drop-shadow(0 .12em 0 #0006);margin-right:.04em}
.linerCrew .meter{background:#0b0a18;overflow:hidden;height:.34em;border-radius:.14em;box-shadow:0 .06em #fff4}
.linerCrew .meter b{display:block;transform-origin:left;height:100%;background:linear-gradient(#fff4b4,#f3970b);transition:transform .18s ease-out}
.linerCrew .saber{display:flex;align-items:center;justify-content:flex-end;gap:.4em;font-size:.85em;color:#fff7ef;white-space:nowrap;line-height:1.1;letter-spacing:-.03em}
.linerCrew .saber i{width:2.23em;height:.21em;display:block;border-radius:4px;background:white;box-shadow:0 0 0 .08em var(--beam),0 0 .55em .08em var(--beam);position:relative;margin-left:.8em}
.linerCrew .saber i:before{content:'';position:absolute;left:-.88em;top:-.095em;width:.85em;height:.4em;background:repeating-linear-gradient(90deg,#ffcc78 0 14%,#262331 14% 32%,#ffe9c0 33% 51%);border-radius:.12em}
.linerCrew .saber.off{color:#c1bbc3}
.linerCrew .saber.off i{box-shadow:none;background:#656779}
.linerCrew .crewSwitch{position:relative;display:block;width:6.12em;height:6.12em;border-radius:50%;isolation:isolate;min-height:0}
.linerCrew .medal{position:absolute;inset:0;display:block;border-radius:50%;background:conic-gradient(from 30deg,#f89a2d,#fff4c2 11%,#cd6327 24%,#f6b057 37%,#773518 50%,#e38a24 62%,#fff4b9 83%,#f89a2d);box-shadow:inset 0 0 0 .09em #fff7c990,0 0 0 .18em #1a101d,0 .14em 0 .15em #1a101d;transition:scale .16s ease-out}
.linerCrew .medal>span{display:block;position:absolute;inset:6%;border-radius:100%;background:radial-gradient(circle at 36% 75%,#70dff0,#21578b 58%,#181937 92%);overflow:hidden;box-shadow:0 0 0 .107em #271421,inset .14em .24em .31em #0d122288}
.linerCrew .medal canvas{width:100%;height:100%;display:block;transform:scaleY(-1);filter:drop-shadow(.043em -.137em .037em #0a081971)}
.linerCrew .standby{inset:auto -.17em -.23em auto;width:2.65em;height:2.65em;z-index:1;box-shadow:0 0 0 .125em #1c1120,0 .12em 0 .1em #1c1120}
.linerCrew .standby>span{background:radial-gradient(#f9b352,#a63e1d)}
.linerCrew .standby>span canvas{transform:scale(-1,-1)}
.linerCrew .crewSwitch:after{content:'F';font-size:.74em;position:absolute;right:-.26em;bottom:-.57em;background:#191320;border:1px solid #ffeac0;border-radius:.27em;color:#ffeac0;min-width:1.35em;line-height:1.2;z-index:2}
.linerCrew .seeking .standby{background:#e0c391}
.linerCrew .seeking .standby>span{background:#393042}
.linerCrew .seeking .standby canvas{opacity:.43;filter:grayscale(1)}
.linerCrew .seeking:after{content:'?';font-size:1.21em;right:.37em;bottom:.36em;color:#ffebbd;border:0;background:transparent;text-shadow:0 .09em 0 #201219}
@media(hover:hover) and (pointer:fine){.linerCrew .crewSwitch:hover .standby{scale:1.12}}
@media(prefers-reduced-motion:reduce){.linerCrew .meter b,.linerCrew .medal{transition:none}}
@container(max-width:860px){.linerCrew{font-size:12px}}
@media(pointer:coarse),(max-width:660px){
 .linerCrew{font-size:10px;bottom:auto;top:calc(var(--top) + 43px);right:calc(var(--pad) + 4px)}
 .linerCrew .rack{grid-template-columns:auto auto;gap:.26em .81em;align-items:center;padding:.42em 1.66em .45em .8em;margin-right:-.87em}
 .linerCrew .count{min-width:0}.linerCrew .count strong{font-size:1.75em}.linerCrew .count small{font-size:1.2em}
 .linerCrew .saber{font-size:1em;grid-column:2;grid-row:1}.linerCrew .saber span{display:none}
 .linerCrew .meter{grid-column:1/3;height:.41em}
 .linerCrew .crewSwitch{width:4.5em;height:4.5em}.linerCrew .standby{width:2.42em;height:2.42em;bottom:-.07em;right:-.36em}
 .linerCrew .crewSwitch:not(.seeking):after{display:none}.linerCrew .seeking:after{right:.11em;bottom:.24em}
}
@container (min-width:661px) and (max-width:750px){#stage[data-place=liner] #interact{max-width:38%}}
@media(pointer:coarse),(max-width:660px){
 @container(max-height:465px){
   #stage[data-place=liner] #radar:not([hidden])~#toast{left:calc(50% - 41px);translate:-50% 0;right:auto;max-width:calc(100% - 349px);top:calc(var(--top) + 42px)}
 }
 @container(max-height:465px) and (max-width:520px){
   #stage[data-place=liner] #radar:not([hidden])~#toast{left:auto;right:var(--pad);max-width:calc(100% - 134px);translate:0;top:calc(var(--top) + 95px)}
 }
}
@media(max-height:490px) and (pointer:fine) and (min-width:661px){.linerCrew{font-size:11px;bottom:calc(var(--low) + 44px)}}
`;
export function shipHUD(T,scene,api,actor,bar,nuts,toggle){
 if(!api.hud)return;
 const hud=document.createElement('div');
 hud.className='linerCrew';
 hud.innerHTML='<style>'+style+'</style><div class="rack"><div class="count"><svg viewBox="0 0 36 36" aria-hidden="true"><path fill="#be5f19" d="M3 11 17 3 31 9 34 24 21 34 6 29Z"/><path fill="#ffbf39" stroke="#fff1ae" stroke-width="1.8" d="M3 10 16 2 30 8 32 23 20 32 6 26Z"/><path fill="#ffe89d" d="M4 11 16 3 29 8 23 14 11 17Z"/><path fill="#ff931c" d="M7 25 14 20 24 19 31 23 20 31Z"/><circle cx="17" cy="17" r="8" fill="#853d0d" stroke="#fff3b2" stroke-width="1.5"/><circle cx="18" cy="18" r="5.8" fill="#191320"/></svg><strong></strong><small>/ '+nuts.total+'</small></div><div class="meter"><b></b></div><div class="saber"><i></i><span></span></div></div><button class="crewSwitch"><span class="medal"><span></span></span><span class="medal standby"><span></span></span></button>';
 api.hud.append(hud);
 const find=s=>hud.querySelector(s),count=find('strong'),meter=find('.meter b'),saber=find('.saber'),label=find('.saber span'),button=find('button');
 const slots=[...hud.querySelectorAll('.medal>span')];
 button.onclick=()=>{toggle();api.root?.querySelector('#world')?.focus({preventScroll:true})};
 function fill(){
   slots.forEach((el,i)=>{
     const im=portraits[bar.playing?1-i:i],canvas=document.createElement('canvas');
     canvas.width=im.width;canvas.height=im.height;
     canvas.getContext('2d').drawImage(im,0,0);el.replaceChildren(canvas)
   })
 }
 // A short approach can skip part of the warm-up. Keep a one-shot fallback.
 const prev=scene.onBeforeRender;
 function prepare(renderer){
   if(scene.onBeforeRender===onDeck)scene.onBeforeRender=prev;
   portraits??=photograph(T,renderer,actor.model,bar.model);
   fill()
 }
 function onDeck(renderer,...args){
   scene.onBeforeRender=prev;prev.call(scene,renderer,...args);
   prepare(renderer)
 }
 if(!portraits)scene.onBeforeRender=onDeck;
 let old=-1,known,playing,last;
 return {
   prepare:portraits?null:prepare,
   update(first,on,amber,owned){
     hud.classList.toggle('visor',first);
     if(nuts.count!==old){
       count.textContent=String(nuts.count).padStart(2,'0');
       meter.style.transform='scaleX('+nuts.count/nuts.total+')';
       if(old>=0&&!api.reduced)find('.count').animate([{transform:'scale(1.15)'},{transform:'scale(1)'}],{duration:185,easing:'ease-out'});
       old=nuts.count
     }
     if(known!==bar.met||playing!==bar.playing){
       if(portraits)fill();
       button.classList.toggle('seeking',!bar.met);
       button.title=!bar.met?'Find Pip':bar.playing?'Play as the knight':'Play as Pip';
       button.setAttribute('aria-label',button.title);
       if(known!=null&&!api.reduced)button.animate([{transform:'rotate(-17deg) scale(.87)'},{transform:'rotate(5deg) scale(1.08)',offset:.7},{transform:'none'}],{duration:260,easing:'ease-out'});
       known=bar.met;playing=bar.playing
     }
     const title=on?(amber?'Amber':'Blue'):owned?'Stowed':'No saber';
     if(last!==title){
       last=title;label.textContent=title;saber.classList.toggle('off',!on);
       saber.title=on?title+' saber':title;saber.setAttribute('aria-label',saber.title);
       hud.style.setProperty('--beam',amber?'#ff9526':'#38ddff')
     }
   },
   dispose(){hud.remove()}
 }
}
