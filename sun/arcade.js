// Two self-contained machines. Both live inside the current game session.
const arrow = '<svg viewBox="0 0 26 20" width="24" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M11 2l-8 8 8 8M3 10h22"/></svg>';
const sunburst = Array.from({length:24},(_,i)=>'<path transform="rotate('+i*15+')" d="M0 12L1.2 10 0 '+(i%2?21:29)+' -1.2 10Z"/>').join('');
const seal = '<svg viewBox="-33 -33 66 66" fill="currentColor" aria-hidden="true">'+sunburst+'<circle r="8"/></svg>';
const bot = `<svg class="sa-bot" viewBox="0 0 64 58" fill="none" stroke="#271e22" stroke-width="2.2" aria-hidden="true">
 <path d="M12 53q2-9 20-9t20 9M32 19V5"/><circle cx="32" cy="5" r="3" fill="#ef673b" />
 <rect x="4" y="23" width="56" height="16" rx="3" fill="#925e45"/>
 <rect x="9" y="14" width="46" height="34" rx="10" fill="#e2ac75"/><path stroke="#faebba" d="M13 22q1-5 9-5h18"/>
 <rect x="14" y="22" width="36" height="17" rx="6" fill="#1b2223"/>
 <g class="sa-lids" stroke="#ffcb70" stroke-width="3.5"><path d="M24 27v7M40 27v7"/></g>
 <path d="M27 43h10"/></svg>`;

export function openArcade(type,host,{onWin,onExit,speak,beep=()=>{}}){
  const orbit=type==='orbit';
  const root=document.createElement('section');
  const title=orbit?'Low Orbit':'Sunjack';
  root.className='sa-root sa-'+type;
  root.setAttribute('aria-label',title);
  root.innerHTML='<header class="sa-bar"><button class="sa-leave">'+arrow+'Leave</button><h2>'+title+'</h2><div class="sa-meter"></div></header>';
  host.replaceChildren(root);
  const $=query=>root.querySelector(query);
  const abort=new AbortController();
  const signal=abort.signal;
  const timed=new Set();
  function delay(fn,ms){
    const id=setTimeout(()=>{timed.delete(id);if(!signal.aborted)fn()},ms);
    timed.add(id)
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const button=(text,key,css='')=>'<button class="'+css+'">'+text+(key?'<kbd>'+key+'</kbd>':'')+'</button>';
  const done=(bar,replay)=>{
    bar.innerHTML=button('Play again','R','sa-strong')+button('Leave',null,'sa-back');
    bar.firstChild.onclick=replay;
    bar.lastChild.onclick=()=>onExit();
    bar.firstChild.focus({preventScroll:true})
  };
  $('.sa-leave').onclick=()=>onExit();
  const cleanup=(orbit?lowOrbit:sunjack)({$,root,button,done,delay,reduced,signal,onWin,beep,speak});
  return ()=>{
    abort.abort();timed.forEach(clearTimeout);cleanup?.();root.remove()
  }
}

function sunjack({$,root,button,done,delay,reduced,signal,onWin,beep,speak}){
  $('.sa-meter').textContent='Target 11';
  root.insertAdjacentHTML('beforeend',`
    <div class="sa-dealer">${bot}<p aria-live="polite"></p></div>
    <div class="sa-table">
      <div class="sa-row"><div class="sa-who">Mox <b></b></div><div class="sa-hand"></div></div>
      <div class="sa-line">${seal}</div>
      <div class="sa-row"><div class="sa-who">You <b></b></div><div class="sa-hand"></div></div>
    </div>
    <footer class="sa-foot"><p class="sa-rule" aria-live="polite"></p><div class="sa-keys"></div></footer>`);
  const say=text=>{$('.sa-dealer p').textContent='“'+text+'”';speak?.('Mox',text)};
  const rule=text=>$('.sa-rule').textContent=text;
  const deal=()=>Math.floor(Math.random()*5)+1;
  const sum=cards=>cards.reduce((total,v)=>total+v,0);
  const bar=$('.sa-keys'),hands=root.querySelectorAll('.sa-hand'),scores=root.querySelectorAll('.sa-who b');
  let dealer,you,swapped,stage,game=0;
  function hand(n,cards){
    const row=hands[n],length=cards.length;
    row.style.setProperty('--count',length);
    const concealed=!n&&stage==='play';
    const tally=concealed?dealer[0]:sum(cards);
    scores[n].textContent=tally+(concealed?' + ?':'');
    row.setAttribute('aria-label',(n?'Your cards are ':'Mox has ')+(concealed?dealer[0]+' and a hidden card':cards.join(', ')));
    for(let i=0;i<length;i++){
      const rank=concealed&&i===1?0:cards[i];
      let face=row.children[i];
      if(!face||face.dataset.rank!==String(rank)){
        const el=document.createElement('span');
        el.className='sa-card '+(rank?'sa-suit'+rank%2:'sa-obverse');
        el.setAttribute('aria-hidden','true');
        el.dataset.rank=rank;
        el.innerHTML=rank?'<b>'+rank+'</b>'+seal+'<b>'+rank+'</b>':seal;
        if(face)face.replaceWith(el);else row.appendChild(el);
        face=el;
        if(!reduced)face.animate([{transform:'translate(15px,-22px) rotate(6deg)',opacity:.2},{transform:'none',opacity:1}],{duration:215,easing:'cubic-bezier(.2,1,.3,1)'})
      }
      const offset=i-(length-1)/2;
      face.style.rotate=(offset*Math.min(7,25/length))+'deg';
      face.style.top=(offset*offset/(length*length)*14)+'%';
    }
  }
  const paint=()=>{hand(0,dealer);hand(1,you)};
  const hint='Get closest to 11 without going over. Cards run from 1 to 5. You win ties.';
  function reset(){
    stage='play';swapped=false;
    you=[deal(),deal()];dealer=[deal(),deal()];
    hands.forEach(el=>el.replaceChildren());
    say(['I’ll trade my first card for your last. Once.','My offer stands. My first card for your last.','One swap. I’ve already lost the fridge.'][game++%3]);
    rule(hint);paint();
    bar.innerHTML=button('Draw','D','sa-strong')+button('Swap','S','sa-swap')+button('Hold','H','sa-stay');
    bar.firstChild.onclick=draw;$('.sa-swap').onclick=swap;$('.sa-stay').onclick=hold;
    bar.firstChild.focus({preventScroll:true})
  }
  function finish(){
    stage='done';
    const a=sum(you),b=sum(dealer),won=a<=11&&(a>=b||b>11);
    say(a>11?'That’s a very impressive '+a+'. Wrong game.':b>11?'I knew I should’ve stayed in accounting.':a===b?'Ties go to you. I’ll be speaking to management.':won?'Take it. Tell them I put up a fight.':'I’ve played this hand for 400 years.');
    rule(won?'You won. Mirror key earned.':a>11?'You went over 11. Mox wins.':'Mox wins with '+b+' to your '+a+'.');
    done(bar,reset);
    beep(won?660:155,.14);
    if(won)onWin(a)
  }
  function house(){
    if(sum(dealer)>=9||sum(you)>11){finish();return}
    dealer.push(deal());hand(0,dealer);beep(260,.06);delay(house,reduced?65:450)
  }
  function hold(){
    if(stage!=='play')return;
    stage='house';bar.querySelectorAll('button').forEach(b=>b.disabled=true);
    paint();rule('Mox draws until he has at least 9.');beep(225,.07);
    delay(house,reduced?60:375)
  }
  function check(){
    paint();beep(350,.07);
    if(sum(you)>=11)hold()
  }
  function draw(){if(stage!=='play')return;you.push(deal());check()}
  function swap(){
    if(stage!=='play'||swapped)return;
    const i=you.length-1;
    [dealer[0],you[i]]=[you[i],dealer[0]];
    swapped=true;$('.sa-swap').disabled=true;
    say('I was emotionally attached to that '+you[i]+'.');
    check()
  }
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
    if(stage==='done'&&e.code==='KeyR')reset();
    else if(stage==='play')({KeyD:draw,KeyS:swap,KeyH:hold})[e.code]?.()
  },{signal});
  reset()
}

// Draw the skyline once at the machine's native pixel scale.
function skyline(w,h){
  const bmp=document.createElement('canvas');bmp.width=w;bmp.height=h;
  const c=bmp.getContext('2d'),{sin,floor,cos,PI}=Math;
  let seed=411;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const box=(x,y,a,b,tint)=>{c.fillStyle=tint;c.fillRect(floor(x),floor(y),a,b)};
  const sky=c.createLinearGradient(0,0,0,h);
  [[0,'#121022'],[.22,'#261942'],[.42,'#7d416e'],[.58,'#e26b49'],[.68,'#ffb96e'],[1,'#21112f']].forEach(([f,colour])=>sky.addColorStop(f,colour));
  box(0,0,w,h,sky);
  for(let i=0;i<w*.82;i++){
    const x=rnd()*w,y=rnd()*h*.45;
    c.globalAlpha=.25+.67*rnd();
    if(i%31===0){box(x-1,y,3,1,'#fff2c0');box(x,y-1,1,3,'#fff2c0')}
    else box(x,y,1,1,'#ffddc3')
  }
  c.globalAlpha=1;
  const x=w*.695,y=h*.454,r=Math.min(h*.291,w*.29);
  const glow=c.createRadialGradient(x,y,r*.35,x,y,r*1.42);
  glow.addColorStop(0,'#ff7555');glow.addColorStop(1,'#f1795700');
  box(x-r*1.5,y-r*1.5,Math.ceil(r*3),Math.ceil(r*3),glow);
  const planet=c.createLinearGradient(0,y-r,0,y+r);
  planet.addColorStop(0,'#ffd58c');planet.addColorStop(.34,'#ef855e');planet.addColorStop(.7,'#cf5d60');planet.addColorStop(1,'#ad5469');
  for(let j=-floor(r);j<=floor(r);j++){
    const width=Math.sqrt(r*r-j*j);
    box(x-width,y+j,floor(2*width),1,planet);
    if(j%4===1||j%9===0)box(x-width,y+j,floor(width*2),1,'#ffb67273');
    const stop=width*(1.49+j/r*.46);
    box(x-width,y+j,floor(stop),1,'#67315c99');
  }
  for(let i=0;i<800;i++){
    const theta=PI*(.93+i/800);
    const a=cos(theta)*r*1.65,b=sin(theta)*r*.152;
    box(x+a,y-a*.178-b,2,1,'#ffe1a4');
    box(x+a*1.09,y-a*.194-b*1.15,2,1,'#ffa069')
  }
  for(let i=0;i<65;i++){
    const z=w*rnd(),t=h*(.34+rnd()*.31);
    box(z,t,floor(4+w*rnd()*.28),rnd()>.75?2:1,'#ffc5a128');
  }
  for(let k=0;k<3;k++){
    const shade=['#ad5061','#6c3760','#4b294f'][k];
    for(let i=0;i<w;i++){
      const d=h*(.53+.051*k+.07*sin(i*.022+k*2)+.025*sin(i*.09+k)+.016*rnd());
      box(i,d,1,h,shade)
    }
  }
  for(let layer=0;layer<3;layer++){
    for(let i=-3;i<w;){
      const size=floor(5+rnd()*(layer+1)*7);
      const top=floor(h*(.55+.12*layer+.16*rnd()-.17*Math.pow(rnd(),5)));
      const wall=['#432542','#291c37','#130f23'][layer];
      box(i,top,size,h,wall);
      box(i,top,1,h,'#fa907237');
      box(i+3,top-3,size>>1,4,wall);
      if(rnd()<.43){
        const mast=7+floor(rnd()*18);
        box(i+3,top-mast,1,mast,wall);box(i+3,top-mast,1,2,'#ff714a');
        if(layer&&rnd()<.55){box(i+1,top-9,7,2,wall);box(i-2,top-7,11,1,wall)}
      }
      for(let j=2;j<size-2;j+=3)for(let l=top+3;l<top+46;l+=4){
        if(rnd()<.22)box(i+j,l,2,2,rnd()<.44?'#c06962':'#f7b968')
      }
      i+=size+floor(3*rnd())
    }
  }
  box(0,h*.865,w,h,'#120f1e');
  const shade=c.createLinearGradient(0,h*.62,0,h*.9);
  shade.addColorStop(0,'#0b091800');shade.addColorStop(1,'#0c0918f0');
  box(0,h*.62,w,h,shade);
  return bmp
}

function lowOrbit({$,root,button,done,reduced,signal,onWin,beep}){
  root.insertAdjacentHTML('afterbegin','<canvas class="sa-sky" role="img" aria-label="Fly through five golden hoops over the city. Hold to rise, release to drop."></canvas>');
  root.insertAdjacentHTML('beforeend','<footer class="sa-foot"><p class="sa-rule" aria-live="polite"></p><div class="sa-keys"></div></footer>');
  const canvas=$('.sa-sky'),c=canvas.getContext('2d'),bar=$('.sa-keys'),message=$('.sa-rule'),meter=$('.sa-meter');
  let w,h,bg,frame,then=0,t=0,stage,pressed,score,seconds,y,velocity,clock,hoops,sparks;
  const rnd=Math.random,{round,sin,cos,PI}=Math;
  const colour=['#201933','#ffa943','#ffefbd','#bd311e','#a6e3ff'];
  const ship=[
    '  11               ',
    '  331    00000     ',
    '  0331000442440    ',
    '  033333000000000  ',
    ' 00222222222222220 ',
    ' 033331111111111100',
    '   00000000000000  ',
    '      00   00      '
  ];
  function scale(){
    const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    h=round(Math.min(328,Math.max(184,340/Math.max(1,ratio))));
    w=round(h*ratio);if(w<3)return;
    canvas.width=w;canvas.height=h;c.imageSmoothingEnabled=false;bg=skyline(w,h)
  }
  function rect(x,y,a,b,colour){c.fillStyle=colour;c.fillRect(round(x),round(y),a,b)}
  function ring(x,y,r){
    c.beginPath();c.ellipse(x,y,.48*r,r,-.17,0,PI*2);
    c.lineWidth=5;c.strokeStyle='#612c23';c.stroke();
    c.lineWidth=3;c.strokeStyle='#ffaf1d';c.stroke();
    c.lineWidth=1.5;c.strokeStyle='#fff7b6';c.stroke();
    rect(x-2,y-r-1,6,1,'#fffce3');rect(x,y-r-3,1,6,'#fffce3')
  }
  function draw(){
    if(!bg)return;
    c.drawImage(bg,0,0);
    const truckX=.21*w,truckY=y*h,sz=Math.max(.96,Math.min(w/175,h/166,2));
    if(!reduced){
      for(let i=0;i<19;i++)rect(w*(1-(i*.137+t*(.33+i*.019))%1),h*(.22+(i*.19)%.48),3+i%9,1,'#ffdbc33d');
      for(let k=0;k<3;k++){
        const x=(w*(t*.08+k*.36)%w),v=h*(.644+.031*k);
        rect(x,v,10,2,'#27142c');rect(x-9,v,10,1,'#ff5e33');rect(x+7,v,3,1,'#fff0a7')
      }
    }
    for(const q of hoops){
      if(!q.hit)ring(q.x*w,q.y*h,.071*h);
    }
    for(const p of sparks)rect(p.x*w,p.y*h,p.life>.17?2:1,2,p.c);
    c.save();c.translate(round(truckX),round(truckY));c.rotate(velocity*.32);
    c.scale(sz,sz);c.translate(-10,-4);
    const flicker=reduced?1:Math.sin(t*27);
    rect(-4+flicker,4,6,2,'#ff6827');rect(-1,4,3,1,'#ffde89');
    if(pressed){for(let i=0;i<2;i++){rect(6+i*5,8,2,5,'#60d8fd');rect(6+i*5,7,1,5+round(flicker),'#fff9cd')}}
    ship.forEach((row,i)=>{for(let j=0;j<row.length;j++)if(row[j]!==' ')rect(j,i,1,1,colour[+row[j]])});
    c.restore()
  }
  function hud(){
    const label=score+' / 5 &nbsp; '+Math.ceil(seconds)+'s';
    if(meter.dataset.v===label)return;
    meter.innerHTML=label;meter.dataset.v=label
  }
  function reset(){
    y=.473;velocity=0;score=0;seconds=35;stage='ready';pressed=false;sparks=[];
    hoops=[{x:.58,y:.4},{x:1.03,y:.566}];clock=.09;
    hud();message.textContent='Fly through five gold rings. Release to drop.';
    bar.innerHTML=button('Hold to rise','Space','sa-strong sa-thrust');
    bar.firstChild.focus({preventScroll:true});
    bar.firstChild.addEventListener('pointerdown',down);
    bar.firstChild.onclick=e=>{if(e.detail===0&&stage==='ready'){start();pressed=false;velocity=-.3}};
  }
  function finish(won){
    stage='done';pressed=false;
    const points=won?500+Math.ceil(seconds*10):score*100;
    message.textContent=won?'Mirror key earned. You scored '+points+'.':'Time’s up. You flew through '+score+' of 5 rings.';
    done(bar,reset);beep(won?880:152,.16);
    if(won)onWin(points)
  }
  function start(){
    if(stage==='ready'){stage='fly';beep(350,.06)}
    if(stage==='fly')pressed=true
  }
  let pointer=null;
  function down(e){
    if(e.button!==0||stage==='done')return;
    pointer=e.pointerId;e.currentTarget.setPointerCapture(pointer);start()
  }
  function release(e){if(e.pointerId===pointer){pressed=false;pointer=null}}
  canvas.addEventListener('pointerdown',down,{signal});
  window.addEventListener('pointerup',release,{signal});
  window.addEventListener('pointercancel',release,{signal});
  window.addEventListener('blur',()=>{pressed=false;then=0},{signal});
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(stage==='done'){if(e.code==='KeyR'&&!e.repeat)reset();return}
    if(e.code==='Space'&&e.target===$('.sa-leave'))return;
    if(['Space','KeyW','ArrowUp'].includes(e.code)){e.preventDefault();if(!e.repeat)start()}
  },{signal});
  window.addEventListener('keyup',e=>{
    if(['Space','KeyW','ArrowUp'].includes(e.code))pressed=false
  },{signal});
  function fly(dt){
    seconds=Math.max(0,seconds-dt);
    const speed=.276+score*.009;
    clock+=speed*dt;
    if(clock>=.532){
      clock-=.532;
      const last=hoops[hoops.length-1];
      hoops.push({x:1.12,y:(last?.y>.465?.27:.50)+rnd()*.133})
    }
    velocity=Math.max(-.43,Math.min(.39,velocity+(pressed?-1.86:1.35)*dt));
    y+=velocity*dt;
    if(y<.23||y>.66){y=Math.max(.23,Math.min(.66,y));velocity=0}
    for(const q of hoops){
      q.x-=speed*dt;
      if(!q.hit&&Math.abs(q.x-.21)<.046&&Math.abs(q.y-y)<.079){
        q.hit=true;score++;beep(410+score*78,.12);
        if(!reduced)for(let i=0;i<25;i++){
          const a=rnd()*2*PI;
          sparks.push({x:q.x,y:q.y,vx:cos(a)*rnd()*.17,vy:sin(a)*rnd()*.35,life:.15+rnd()*.45,c:i%2?'#fff6cc':'#fbb137'})
        }
      }
    }
    hoops=hoops.filter(q=>q.x>-.14);
    hud();
    if(score>=5||seconds===0)finish(score>=5)
  }
  function tick(now){
    const dt=then?Math.min(.06,(now-then)*.001):0;then=now;
    if(!document.hidden){
      t+=dt;
      if(stage==='fly')fly(dt);
      for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*.76;p.life-=dt}
      sparks=sparks.filter(p=>p.life>0);
      draw()
    }
    frame=requestAnimationFrame(tick)
  }
  reset();scale();
  const resize=new ResizeObserver(scale);resize.observe(root);
  frame=requestAnimationFrame(tick);
  return ()=>{cancelAnimationFrame(frame);resize.disconnect()}
}
