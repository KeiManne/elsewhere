// Streets follow the same 30 x 40 m blocks as the town. The title holds
// briefly at a junction so it doesn't flicker as a car turns the corner.
function address({x,z}){
 if(x<-8&&z>=24)return x> -22&&z>=32&&z<53?['South Beach','Public parking']:['South Beach','Lifeguard station 07'];
 if(x<-8&&z<=-22&&z>=-54)return ['North Beach','Lifeguard station 12'];
 if(x<-8)return z< -40?['North Ferry','Harbour landing']:['Pier Eight','The promenade'];
 const lane=x<15?0:x<45?1:2;
 const block=z< -50?0:z< -19?1:z<19?2:z<50?3:4;
 const district=[
   ['North Pier','North Beach','Oceanfront','Palm Beach','South Gate'],
   ['North Pier','Low Orbit','Sunset Strip','South Market','Salt Flats'],
   ['East Docks','East Docks','Little Nami','Glassworks','Salt Flats']
 ][lane][block];
 const road=['Ocean Drive','Mercury Ave','Canal Road'][lane];
 const street=['Ferry Street','Luna Street','Sunset Blvd','South Road'][Math.max(0,Math.min(3,Math.round((z+60)/40)))];
 return [district,Math.abs(x-30*lane)<7?road:street]
}

const css=`
#nami-hud{position:absolute;inset:0;--diameter:clamp(134px,min(15.2cqw,20.3cqh),182px);color:#fff4d9;pointer-events:none}
#nami-dial{display:block;position:absolute;bottom:calc(var(--low) + 61px);right:var(--pad);width:var(--diameter);height:var(--diameter);filter:drop-shadow(0 3px 9px #10061280)}
#nami-dial text{text-anchor:middle;fill:currentColor}
#nami-dial .digits{font:italic 700 47px/1 'Arial Narrow','Helvetica Neue',Arial,sans-serif;letter-spacing:-2px;font-variant-numeric:tabular-nums}
#nami-dial .measure{font:600 11px/1 'Courier New',monospace;letter-spacing:1px}
#nami-dial .model{font:italic 19px var(--italic);letter-spacing:-.25px}
#nami-dial .selector{font:bold 14px/1 'Courier New',monospace;fill:#201326}
#nami-dial .state{font:bold 11px/1 'Courier New',monospace;letter-spacing:1.55px;fill:#ffd48f}
#nami-dial[data-mode=brake] .state{fill:#ff8064}
#nami-dial[data-mode=brake] .track,#nami-dial[data-mode=brake] .rim{stroke:#ff6656}
#nami-dial[data-mode=drift] .state{fill:#ffb85c}
#nami-dial[data-mode=drift] .track,#nami-dial[data-mode=drift] .rim{stroke:#ffaa4d}
#nami-dial[data-mode=reverse] .track{stroke:#85f0ed}
#stage[data-place=city] #playing:has(#conversation:not([hidden])) #nami-place{display:none}
@media(max-width:750px),(pointer:coarse){
 #stage[data-place=city] #playing.choosing #radar{visibility:hidden}
}
@container (max-width:750px) and (min-height:501px) and (max-height:690px){
 #stage[data-place=city] #playing.choosing #footer{visibility:hidden}
 #stage[data-place=city] #playing.choosing #conversation{top:calc(var(--top) + 51px);gap:4px}
 #stage[data-place=city] #playing.choosing #subtitles{padding:3px 8px;font-size:16px}
}
@container(max-width:374px){
 #stage[data-place=city] #reply svg{display:none}
 #stage[data-place=city] #reply{font-size:18px;padding-inline:12px}
}
@container(max-height:500px){
 #stage[data-place=city] #playing #conversation{top:auto;bottom:max(9px,env(safe-area-inset-bottom))!important;gap:4px}
 #stage[data-place=city] #playing #subtitles{padding:3px 6px}
}
#nami-place{position:absolute;bottom:calc(var(--low) + 79px + var(--diameter));left:var(--pad);width:max-content;max-width:37cqw;filter:drop-shadow(1px 2px 4px #120818cf);text-shadow:1px 1px 0 #180e1e,0 0 9px #1e0c14}
#nami-place em{display:block;transform:rotate(-3deg) skewX(-9deg);transform-origin:0 100%;font:italic 400 clamp(33px,3.8cqw,58px)/.98 var(--italic);letter-spacing:-.04em;text-shadow:1.5px 1.5px #c5543d,2px 3px #271325,0 0 10px #120814}
#nami-place span{display:flex;align-items:center;gap:8px;letter-spacing:.6px;line-height:1.2;font-size:clamp(12px,1.1cqw,15px);margin-top:.3em}
#nami-place span:before{content:'';width:22px;height:2px;box-shadow:0 1px 1px #140919;background:#ff9461}
@media(max-width:660px),(pointer:coarse){
 #nami-hud{--diameter:clamp(88px,24vw,106px)}
 #stage[data-place=city] #playing:has(#conversation:not([hidden]) #subtitles:not([hidden])) #nami-dial{visibility:hidden}
 #nami-dial{top:calc(var(--top) + 94px);right:calc(var(--pad) - 3px);bottom:auto}
 #nami-dial .digits{font-size:52px}
 #nami-dial .measure{font-size:14px;letter-spacing:.35px}
 #nami-dial .selector{font-size:17px}
 #nami-dial .model{font-size:22px}
 #nami-dial .state{font-size:14px}
 #nami-dial .scale{display:none}
 #nami-place{text-align:center;top:calc(var(--top) + 119px);bottom:auto;left:50%;translate:-50% 0;max-width:calc(100cqw - 215px)}
 #nami-place em{font-size:clamp(20px,6.65cqw,32px);transform-origin:center;line-height:.96}
 #nami-place span{justify-content:center;font-size:10px;letter-spacing:.2px}
 #nami-place span:before{display:none}
 #stage[data-place=city] #playing:has(#toast:not([hidden])) #nami-place{display:none}
 #stage[data-place=city] #special:has(.port-route:not([hidden])) #nami-place{display:none}
 #stage[data-place=city] #special .port-route{top:calc(var(--top) + 115px)!important;max-width:calc(100cqw - 198px);width:max-content;font-size:11px;line-height:1.25;padding:7px 6px}
 #stage[data-place=city] #playing:has(#toast:not([hidden])) #nami-hud:not([hidden])~.port-route{visibility:hidden}
 #stage[data-place=city] #special #nami-hud[hidden]~.port-route{top:calc(var(--top) + 51px)!important;max-width:calc(100% - 110px)}
 #stage[data-place=city] #playing:has(#nami-dial:not([hidden])) #toast{right:auto;left:50%;translate:-50% 0;max-width:calc(100% - clamp(218px,58cqw,254px));top:calc(var(--top) + 109px);box-sizing:border-box;padding:5px 6px;font-size:15px;line-height:1.13}
}
@container (max-width: 480px){
 #nami-dial{top:calc(var(--top) + 114px);bottom:auto}
}
@container(max-height:460px){
 #nami-place{top:calc(var(--top) + 51px);bottom:auto;left:50%;text-align:center;translate:-50% 0;max-width:38cqw}
 #nami-place em{font-size:27px;transform-origin:center}
 #nami-place span{justify-content:center;font-size:10px}
 #nami-hud{--diameter:90px}
}
`;

export function cityHUD(api){
 const root=document.createElement('div');root.id='nami-hud';
 const point=(i,r)=>{
   const a=(i*3.8-133)*Math.PI/180;
   return [(90+r*Math.sin(a)).toFixed(2),(90-r*Math.cos(a)).toFixed(2)]
 };
 let scale='',indices='';
 for(let i=0;i<=70;i++){
   const major=i%10===0,[x,y]=point(i,58);
   if(major)scale+='<text x="'+x+'" y="'+(+y+3.3)+'">'+2*i+'</text>';
   indices+='<path d="M'+point(i,78)+' L'+point(i,major?67:i%5?74:71)+'" stroke="'+(i>54?'#fc815f':'#fff0cf')+'" stroke-width="'+(major?2.3:1)+'"/>'
 }
 const arc='M'+point(0,82)+' A82 82 0 1 1 '+point(70,82);
 root.innerHTML=`<style>${css}</style>
   <div id="nami-place"><em></em><span></span></div>
   <svg id="nami-dial" viewBox="0 0 180 180" role="img" aria-label="Speedometer" hidden>
     <defs><radialGradient id="nami-glass" cx="41%" cy="72%" r="74%"><stop stop-color="#181428" stop-opacity=".86"/><stop offset=".81" stop-color="#24182a" stop-opacity=".94"/><stop offset="1" stop-color="#4f2e3a"/></radialGradient></defs>
     <circle cx="90" cy="90" r="89" fill="#140f20" opacity=".8"/>
     <circle class="rim" cx="90" cy="90" r="86" fill="url(#nami-glass)" stroke="#ffedc8" stroke-width="1.65"/>
     <g fill="none"><path d="${arc}" stroke="#675060" stroke-width="3"/><path class="track" d="${arc}" pathLength="140" stroke-width="3.7" stroke="#ff955a"/>${indices}</g>
     <g class="scale" font-size="10" font-family="Arial,sans-serif" font-weight="600">${scale}</g>
     <path class="needle" d="M86 9L90 29L94 9Z" fill="#ff653d" stroke="#ffcc7c" stroke-width=".65"/>
     <text class="state" x="90" y="58"></text>
     <text class="digits" x="88" y="101">0</text>
     <rect x="55" y="108" width="19" height="17" rx="2.7" fill="#ffc285"/>
     <text class="selector" x="64.5" y="121.4">D</text>
     <text class="measure" x="101" y="121">KM/H</text>
     <text class="model" x="90" y="150"></text>
   </svg>`;
 api.hud.append(root);
 const get=k=>root.querySelector(k);
 const label=get('#nami-place'),district=get('em'),street=get('span'),dial=get('#nami-dial');
 const needle=get('.needle'),track=get('.track'),value=get('.digits'),model=get('.model'),gear=get('.selector'),state=get('.state');
 let place='',pending='',hold=0,elapsed=0,last=-1,mode='';
 function suspend(){
   if(!root.hidden){root.hidden=true;dial.setAttribute('hidden','');place='';elapsed=0}
 }
 function update(dt,p,car,speed,braking,boost,drifting=false){
   root.hidden=false;
   const [name,road]=address(p),key=name+road;
   if(key!==pending){pending=key;hold=0}
   hold+=dt;
   if(!place||place!==key&&hold>.18&&elapsed>1.25){
     place=key;district.textContent=name;street.textContent=road;elapsed=0;
     label.hidden=false;
     if(!api.reduced)label.animate([{opacity:0,transform:'translateX(-12px)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.21,.73,.22,1)'})
   }
   // A toast covers the name on narrow screens. Keep the location
   // current while it is covered, even on a fast drive past two blocks.
   elapsed+=dt;
   if(!label.hidden){
     if(elapsed>3.8)label.hidden=true;
     else label.style.opacity=api.reduced?1:Math.min(1,(3.8-elapsed)*2.3)
   }
   dial.toggleAttribute('hidden',!car);
   if(!car)return;
   const km=Math.round(Math.abs(speed)*3.6);
   if(model.textContent!==car.name)model.textContent=car.name;
   if(last!==km){
     value.textContent=last=km;
     needle.setAttribute('transform','rotate('+(km*1.9-133)+' 90 90)');
     track.setAttribute('stroke-dasharray',km+' 140')
   }
   const next=drifting&&speed>4?'drift':braking?'brake':speed<-.05?'reverse':boost?'boost':'drive';
   if(mode!==next){
     mode=dial.dataset.mode=next;
     state.textContent=mode==='drift'?'DRIFT':braking?'BRAKE':mode==='boost'?'BOOST':''
   }
   const letter=speed<-.05?'R':'D';
   if(gear.textContent!==letter)gear.textContent=letter;
   const message=car.name+', '+km+' kilometres per hour, '+(letter==='R'?'reverse':'drive')+(mode==='drift'?', drifting':braking?', braking':'');
   if(dial.getAttribute('aria-label')!==message)dial.setAttribute('aria-label',message)
 }
 return {suspend,update}
}
