// Two self-contained machines. Both live inside the current game session.
import {
  createSunjackSession,
  createOrbitSession,
  formatScore,
  ORBIT_RING_RADIUS
} from '../roam/arcadeScore.js';

const arrow = '<svg viewBox="0 0 26 20" width="24" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M11 2l-8 8 8 8M3 10h22"/></svg>';
const sunburst = Array.from({length:24},(_,i)=>'<path transform="rotate('+i*15+')" d="M0 12L1.2 10 0 '+(i%2?21:29)+' -1.2 10Z"/>').join('');
const seal = '<svg viewBox="-33 -33 66 66" fill="currentColor" aria-hidden="true">'+sunburst+'<circle r="8"/></svg>';
// The five plates are printed in two inks. Their silhouettes have to read
// even when only the upper corner of a card is showing on a phone.
const plates=[
  '<path d="M14 48q12-17 25-18 9 7 22 14l22-3-21 14-23-20-7 17-18-1zM9 59q27-12 47 0l34-12-22 18-35-3-9 5z"/><circle cx="61" cy="25" r="10"/><path d="M24 72q16-11 45-3l-15 8-19 1z"/>',
  '<path d="M46 14h8v6h-8zM30 26l20-12 21 12zM35 28h30v14H35zm5 3v8h5v-8zm15 0v8h5v-8zM31 44h38v4H31zm7 6h24l6 24H32zm11 4-2 7h6l-2-7zM18 74h64l-10 5H28z" fill-rule="evenodd"/><path d="M6 28l22 7-22 4zm88 0-22 7 22 4z"/>',
  '<circle cx="50" cy="45" r="22"/><path d="M12 67Q2 52 87 24" fill="none" stroke-width="8" stroke="var(--stock)"/><path d="M25 44q-23 21 10 11t49-26q3-5-10-3 25-6 15 6-13 16-58 29-37 8-6-17zM24 16l2 6 6 2-6 2-2 6-2-6-6-2 6-2zm51 44 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  '<path d="M31 13l5 2-16 63h-5zM37 17c20-7 26 11 48 4l-9 36c-23 8-28-10-48-4z" />'+
    '<path fill="var(--stock)" d="M39 19l10 1-3 10-10-2zm19 5 11 3-3 9-10-3zm-12 6 10 3-2 10-11-3zm21 6 12-2-2 10-12 2zM34 38l9 2-3 10-9-1zm20 5 11 3-3 9-11-3z"/>',
  Array.from({length:5},(_,i)=>'<path d="M50 46C18 29 34 7 45 13L50 19 55 13C66 7 82 29 50 46" transform="rotate('+i*72+' 50 47) scale(.9) translate(5.6 5.2)"/>').join('')+
    '<circle cx="50" cy="47" r="11" fill="var(--stock)"/><circle cx="50" cy="47" r="7"/>'
].map(art=>'<svg viewBox="0 0 100 90" fill="currentColor">'+art+'</svg>');

// The lamps below his eyes are wired to the level of the recording.
const bot=`<svg class="sa-bot" viewBox="0 0 76 72" aria-hidden="true" stroke-width="1.2">
  <defs>
    <linearGradient id="sa-brass" x2=".18" y2="1"><stop stop-color="#fff0b4"/><stop offset=".36" stop-color="#ab6d35"/><stop offset=".72" stop-color="#f8ca77"/><stop offset="1" stop-color="#78381c"/></linearGradient>
    <radialGradient id="sa-glass" cx=".29" cy=".16" r=".8"><stop stop-color="#456156"/><stop offset=".45" stop-color="#15271f"/><stop offset="1" stop-color="#0b1815"/></radialGradient>
  </defs>
  <g fill="url(#sa-brass)" stroke="#351e12">
    <circle cx="38" cy="36" r="35"/><circle cx="38" cy="36" r="31" fill="#251e19"/>
    <circle cx="38" cy="36" r="29" fill="#862e20" stroke="#eac483"/>
    <path d="M15 55q6-5 23-5t23 5q-22 22-46 0zM12 27h52v18H12z"/>
    <rect x="16" y="17" width="44" height="38" rx="11"/><rect x="19" y="24" width="38" height="21" rx="8" fill="url(#sa-glass)"/>
    <path d="M20 23 26 12h24l6 11zM18 24h40v2H18z"/><circle cx="38" cy="18" r="3" fill="#ad3824"/>
    <path d="m29 60 1-6 8 3 8-3 1 6-9-2z" fill="#661d16"/>
  </g>
  <path fill="none" stroke="#fff4ce" d="M5 34Q12 -3 51 5M22 34q1-7 11-6" opacity=".6"/>
  <g class="sa-lids" fill="#ffda83"><ellipse cx="30" cy="34" rx="2.6" ry="5"/><ellipse cx="46" cy="34" rx="2.6" ry="5"/></g>
  <rect x="27" y="46" width="22" height="6" rx="3" fill="#251e19"/>
  <path class="sa-mouth" d="M30 48h2v2h-2zm4-1h2v4h-2zm4 0h2v4h-2zm4 0h2v4h-2zm4 1h1v2h-1z" fill="#ffd378"/>
</svg>`;

const openers=[
  "Good evening. I’ll swap my first card for your last. Just once.",
  "Same deal. My first card for your last.",
  "You can have one swap. I’ve already lost the fridge."
];
const trades=[
  "You took the one?",
  "Ah, I needed that two.",
  "I was keeping that three.",
  "Careful. That four sticks.",
  "My five. Of course."
];
const over=[
  "Twelve. One too many.",
  "Thirteen. Unlucky.",
  "Fourteen? We’re playing to eleven.",
  "Fifteen. Fancy a game of darts?"
];

function memoryStorage(){
  const map=new Map();
  return {
    getItem:k=>map.has(k)?map.get(k):null,
    setItem:(k,v)=>{map.set(k,String(v))}
  }
}

function pipMarkup(medal){
  const label=medal.name
    ?(medal.nextName?medal.name+' earned, '+medal.nextName+' at '+formatScore(medal.nextTarget):'Gold earned')
    :(medal.nextName?medal.nextName+' at '+formatScore(medal.nextTarget):'');
  return '<i class="sa-pip sa-tier'+medal.tier+'" title="'+label+'" aria-label="'+label+'"></i>'
}

export function openArcade(type,host,{onWin,onExit,onScore,storage,speak,foley=()=>{},returning=false}={}){
  const orbit=type==='orbit';
  const root=document.createElement('section');
  const title=orbit?'Low Orbit':'Sunjack';
  const store=storage||memoryStorage();
  root.className='sa-root sa-'+type;
  root.setAttribute('aria-label',title);
  root.innerHTML='<header class="sa-bar"><button class="sa-leave" type="button">'+arrow+'Leave</button><h2>'+title+'</h2><div class="sa-meter" aria-live="off"></div></header>';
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
  const button=(text,key,css='')=>'<button type="button" class="'+css+'">'+text+(key?'<kbd>'+key+'</kbd>':'')+'</button>';
  const done=(bar,replay)=>{
    bar.innerHTML=button('Play again','R','sa-strong')+button('Leave',null,'sa-back');
    bar.firstChild.onclick=replay;
    bar.lastChild.onclick=()=>onExit?.();
    bar.firstChild.focus({preventScroll:true})
  };
  $('.sa-leave').onclick=()=>onExit?.();
  const cleanup=(orbit?lowOrbit:sunjack)({$,root,button,done,delay,reduced,signal,onWin,onScore,store,speak,returning,foley});
  const leave=()=>{
    abort.abort();timed.forEach(clearTimeout);cleanup?.();root.remove()
  };
  if(!orbit&&!reduced){
    const lamps=$('.sa-mouth');
    let last=-1;
    leave.mouth=amount=>{
      const level=Math.round(amount*5);
      if(level===last)return;
      lamps.style.transform='scaleY('+(.19+level*.17)+')';
      last=level
    }
  }
  return leave
}

function sunjack({$,root,button,done,delay,reduced,signal,onWin,onScore,store,speak,returning,foley}){
  const session=createSunjackSession(store);
  const meter=$('.sa-meter');
  root.insertAdjacentHTML('beforeend',`
    <div class="sa-dealer">${bot}<p aria-live="polite"></p></div>
    <div class="sa-table">
      <div class="sa-row"><div class="sa-who">Mox <b></b></div><div class="sa-hand" role="group"></div></div>
      <div class="sa-line">${seal}<span class="sa-target">Target 11</span>${seal}</div>
      <div class="sa-row"><div class="sa-who">You <b></b></div><div class="sa-hand" role="group"></div></div>
    </div>
    <footer class="sa-foot"><p class="sa-rule" aria-live="polite"></p><div class="sa-keys"></div></footer>`);
  const say=text=>{$('.sa-dealer p').textContent='“'+text+'”';speak?.('Mox',text)};
  const rule=text=>{$('.sa-rule').textContent=text};
  const deal=()=>Math.floor(Math.random()*5)+1;
  const sum=cards=>cards.reduce((total,v)=>total+v,0);
  const bar=$('.sa-keys'),hands=root.querySelectorAll('.sa-hand'),scores=root.querySelectorAll('.sa-who b');
  const moxSvg=$('.sa-bot');
  let dealer,you,swapped,stage,game=0,lastBanked=0,firstWinFired=false;

  function renderHud(){
    const st=session.getState();
    const shownScore=st.pot>0?st.pot:lastBanked;
    const streakText=st.streak>0?st.streak+' ('+st.nextMultiplier+'x)':'0';
    meter.innerHTML=
      '<span class="sa-chip"><em>Score</em><b>'+formatScore(shownScore)+'</b></span>'+
      '<span class="sa-chip'+(st.streak>0?' sa-hot':'')+'"><em>Streak</em><b>'+streakText+'</b></span>'+
      '<span class="sa-chip sa-best"><em>Best</em><b>'+formatScore(st.best)+'</b>'+pipMarkup(st.medal)+'</span>';
  }

  function hand(n,cards,stagger=false){
    const row=hands[n],length=cards.length;
    row.style.setProperty('--count',length);
    const concealed=!n&&stage==='play';
    const tally=concealed?dealer[0]:sum(cards);
    scores[n].textContent=tally;
    scores[n].classList.toggle('sa-hidden',concealed);
    row.setAttribute('aria-label',(n?'Your cards are ':'Mox has ')+(concealed?dealer[0]+' and a hidden card':cards.join(', ')));
    row.classList.toggle('sa-long',length>5);
    for(let i=0;i<length;i++){
      const rank=concealed&&i===1?0:cards[i];
      let face=row.children[i];
      if(!face||face.dataset.rank!==String(rank)){
        const el=document.createElement('span');
        el.className='sa-card '+(rank?'sa-suit'+rank%2:'sa-obverse');
        el.setAttribute('aria-hidden','true');
        el.dataset.rank=rank;
        el.innerHTML=rank?'<b>'+rank+'</b>'+plates[rank-1]+'<b>'+rank+'</b>':seal;
        if(face)face.replaceWith(el);else row.appendChild(el);
        if(!reduced){
          const reveal=face?.dataset.rank==='0';
          const from=reveal?'perspective(350px) rotateY(85deg)':'translate(22%,-27%) rotate(8deg) scale(.92)';
          const waitMs=stagger?(n*2+i)*60:0;
          el.animate([{transform:from,opacity:reveal?1:.15},{transform:'none',opacity:1}],{
            duration:216,delay:waitMs,fill:waitMs?'backwards':'none',easing:'cubic-bezier(.2,1,.3,1)'
          })
        }
        face=el
      }
      const offset=i-(length-1)/2;
      face.style.rotate=(offset*Math.min(7,25/length))+'deg';
      face.style.top=(offset*offset/(length*length)*14)+'%'
    }
  }
  const paint=(stagger=false)=>{hand(0,dealer,stagger);hand(1,you,stagger)};
  const hint='Get closest to 11 without going over. Cards run from 1 to 5. You win ties.';

  function dealHand(pressing=false){
    stage='play';swapped=false;
    if(!pressing)lastBanked=0;
    you=[deal(),deal()];dealer=[deal(),deal()];
    hands.forEach(el=>el.replaceChildren());
    if(!pressing){
      say(game===0&&returning?'You’re back? I see you kept my token.':openers[game%openers.length]);
    }else{
      const st=session.getState();
      say(openers[game%openers.length]);
      rule('Pot '+formatScore(st.pot)+' on the table. Next win pays at '+st.nextMultiplier+'x.');
    }
    game++;
    foley('deal',1);
    if(!pressing)rule(hint);
    paint(true);
    renderHud();
    bar.innerHTML=button('Draw','1','sa-strong')+button('Swap','2','sa-swap')+button('Stick','3','sa-stay');
    bar.firstChild.onclick=draw;$('.sa-swap').onclick=swap;$('.sa-stay').onclick=hold;
    bar.firstChild.focus({preventScroll:true})
  }

  function bankPot(){
    if(stage!=='between')return;
    const res=session.bank();
    lastBanked=res.total;
    stage='done';
    foley('token',.88);
    onScore?.(res.total,{
      game:'sunjack',
      trackId:'arcade_sunjack',
      streak:res.handsWon,
      banked:true,
      exact11Count:res.exact11Count,
      best:res.best
    });
    renderHud();
    rule('Banked '+formatScore(res.total)+' points. Mox looks mildly annoyed.');
    done(bar,()=>dealHand(false))
  }

  function flashSunjack(){
    if(!reduced){
      root.classList.remove('sa-shake');
      void root.offsetWidth;
      root.classList.add('sa-shake');
      delay(()=>root.classList.remove('sa-shake'),160)
    }
    moxSvg.classList.add('sa-mox-gold');
    delay(()=>moxSvg.classList.remove('sa-mox-gold'),600)
  }

  function finish(){
    const a=sum(you),b=sum(dealer),won=a<=11&&(a>=b||b>11);
    const exact11=won&&a===11;

    function resolveOutcome(){
      if(won){
        const res=session.winHand({total:a,swapped});
        stage='between';
        say(b>11?'Too many. Saw that coming.':a===b?'Ties go to you. Who wrote that rule?':'Go on, take it. Tell them I put up a fight.');
        const firstToken=!firstWinFired;
        if(firstToken){
          firstWinFired=true;
          onWin?.(res.pot)
        }
        if(exact11){
          flashSunjack();
          foley('stamp',.88);
          foley('deskBell',.82)
        }else{
          foley('token',.81)
        }
        const tokenBit=firstToken&&!returning?'Mox’s token is in your bag. ':'';
        const streakPrompt='Pot is '+formatScore(res.pot)+'. Press the streak at '+res.nextMultiplier+'x, or bank it clean.';
        rule((exact11?'Sunjack! Exact eleven. ':'')+tokenBit+streakPrompt);
        renderHud();
        bar.innerHTML=button('Press the streak ('+res.nextMultiplier+'x)','Enter','sa-strong sa-press')+button('Bank','B','sa-bank');
        $('.sa-press').onclick=()=>dealHand(true);
        $('.sa-bank').onclick=bankPot;
        $('.sa-press').focus({preventScroll:true});
        return
      }
      stage='done';
      const bust=session.loseHand();
      say(a>11?over[a-12]:'That’s my tea break paid for.');
      if(bust.hadPot){
        lastBanked=bust.salvaged;
        foley('tumble',.76);
        onScore?.(bust.salvaged,{
          game:'sunjack',
          trackId:'arcade_sunjack',
          streak:0,
          banked:false,
          exact11Count:bust.exact11Count,
          best:bust.best
        });
        rule(a>11
          ?'Over eleven. You walk away with half the pot ('+formatScore(bust.salvaged)+').'
          :'Mox wins with '+b+' to your '+a+'. You walk away with half the pot ('+formatScore(bust.salvaged)+').')
      }else{
        foley('card',.81);
        rule(a>11?'You went over 11. Mox wins.':'Mox wins with '+b+' to your '+a+'.')
      }
      renderHud();
      done(bar,()=>dealHand(false))
    }

    if(exact11&&!reduced){
      stage='hitstop';
      delay(resolveOutcome,45)
    }else{
      resolveOutcome()
    }
  }

  function slide(pan){foley('card',1,pan)}
  function house(){
    if(sum(dealer)>=9||sum(you)>11){finish();return}
    dealer.push(deal());hand(0,dealer);slide(-.26);delay(house,reduced?65:450)
  }
  function hold(){
    if(stage!=='play')return;
    stage='house';bar.querySelectorAll('button').forEach(b=>b.disabled=true);
    paint();slide(-.23);rule('Mox draws until he has at least 9.');
    delay(house,reduced?60:375)
  }
  function check(){
    paint();
    if(sum(you)>=11)hold();
    else slide(.22)
  }
  function draw(){if(stage!=='play')return;you.push(deal());check()}
  function swap(){
    if(stage!=='play'||swapped)return;
    const i=you.length-1;
    [dealer[0],you[i]]=[you[i],dealer[0]];
    swapped=true;$('.sa-swap').disabled=true;
    // If the trade ends the hand, leave the next line for the result.
    if(sum(you)<11)say(trades[you[i]-1]);
    check();
    if(reduced)return;
    // Carry the two cards past one another, even if they have the same value.
    const pair=[hands[0].firstElementChild,hands[1].lastElementChild];
    for(const card of pair)for(const anim of card.getAnimations())anim.cancel();
    const [from,to]=pair.map(el=>el.getBoundingClientRect());
    for(const [j,card] of pair.entries()){
      const side=j?-1:1,x=(to.x-from.x)*side,y=(to.y-from.y)*side;
      const anim=card.animate([
        {translate:x+'px '+y+'px'},
        {translate:(x*.48+side*from.width*.6)+'px '+y*.46+'px',scale:1.1},
        {translate:'0 0'}
      ],{duration:355,easing:'cubic-bezier(.32,0,.18,1)'});
      card.style.zIndex=2;
      anim.onfinish=anim.oncancel=()=>{card.style.zIndex=''}
    }
  }

  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
    if(stage==='done'&&e.code==='KeyR'){dealHand(false);return}
    if(stage==='between'){
      if((e.code==='Enter'||e.code==='Space')&&e.target?.closest?.('.sa-bank, .sa-leave'))return;
      if(e.code==='Enter'||e.code==='Space'||e.code==='KeyP'||e.code==='Digit1'){e.preventDefault();dealHand(true)}
      else if(e.code==='KeyB'||e.code==='Digit2'){e.preventDefault();bankPot()}
      return
    }
    if(stage==='play'){
      ({KeyD:draw,Digit1:draw,KeyS:swap,Digit2:swap,KeyH:hold,Digit3:hold})[e.code]?.()
    }
  },{signal});

  dealHand(false);
  return ()=>{
    const st=session.getState();
    if(st.pot<=0)return;
    if(stage==='between'){
      const res=session.bank();
      onScore?.(res.total,{game:'sunjack',trackId:'arcade_sunjack',streak:res.handsWon,banked:true,exact11Count:res.exact11Count,best:res.best})
    }else{
      const bust=session.loseHand();
      if(bust.hadPot){
        onScore?.(bust.salvaged,{game:'sunjack',trackId:'arcade_sunjack',streak:0,banked:false,exact11Count:bust.exact11Count,best:bust.best})
      }
    }
  }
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
    box(x-width,y+j,floor(stop),1,'#67315c99')
  }
  for(let i=0;i<800;i++){
    const theta=PI*(.93+i/800);
    const a=cos(theta)*r*1.65,b=sin(theta)*r*.152;
    box(x+a,y-a*.178-b,2,1,'#ffe1a4');
    box(x+a*1.09,y-a*.194-b*1.15,2,1,'#ffa069')
  }
  for(let i=0;i<65;i++){
    const z=w*rnd(),t=h*(.34+rnd()*.31);
    box(z,t,floor(4+w*rnd()*.28),rnd()>.75?2:1,'#ffc5a128')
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

function lowOrbit({$,root,button,done,reduced,signal,onWin,onScore,store,foley}){
  root.insertAdjacentHTML('afterbegin','<canvas class="sa-sky sa-stage" role="img" aria-label="Fly through golden hoops over the city. Hold anywhere to rise, release to drop."></canvas>');
  root.insertAdjacentHTML('beforeend','<footer class="sa-foot"><p class="sa-rule" aria-live="polite"></p><div class="sa-keys"></div></footer>');
  const canvas=$('.sa-stage'),c=canvas.getContext('2d'),bar=$('.sa-keys'),message=$('.sa-rule'),meter=$('.sa-meter');
  const session=createOrbitSession(store);
  let w,h,bg,frame,then=0,t=0,stage,pressed,y,velocity,clock,hoops;
  let hitstop=0,recoil=0,recoilDir=0,lastGraze=-1,puffClock=0,bannerText='',bannerTimer=0,lastSlalom=false;
  const rnd=Math.random,{round,sin,cos,PI,abs,min,max}=Math;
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

  // Fixed 24-particle thruster puff pool and 32-particle ring spark pool for steady 60 fps.
  const puffs=Array.from({length:24},()=>({life:0,max:.3,x:0,y:0,vx:0,vy:0,c:'#60d8fd'}));
  let puffNext=0;
  const sparks=Array.from({length:32},()=>({life:0,x:0,y:0,vx:0,vy:0,c:'#fff6cc'}));
  let sparkNext=0;
  const shockwaves=[];
  const callouts=[];

  function emitPuff(px,py,vx,vy,tint,maxLife=.26){
    const p=puffs[puffNext];
    puffNext=(puffNext+1)%puffs.length;
    p.x=px;p.y=py;p.vx=vx;p.vy=vy;p.c=tint;p.life=maxLife;p.max=maxLife
  }

  function emitSparks(sx,sy,count,bullseye){
    for(let i=0;i<count;i++){
      const p=sparks[sparkNext];
      sparkNext=(sparkNext+1)%sparks.length;
      const a=rnd()*2*PI,mag=(bullseye?.24:.16)*(0.35+rnd());
      p.x=sx;p.y=sy;p.vx=cos(a)*mag;p.vy=sin(a)*mag*1.85;
      p.life=.18+rnd()*(bullseye?.46:.34);
      p.c=bullseye?(i%3===0?'#ffffff':i%2?'#ffe58a':'#ffaf1d'):(i%2?'#fff6cc':'#fbb137')
    }
  }

  function scale(){
    const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    h=round(Math.min(328,Math.max(184,340/Math.max(1,ratio))));
    w=round(h*ratio);if(w<3)return;
    canvas.width=w;canvas.height=h;c.imageSmoothingEnabled=false;bg=skyline(w,h)
  }

  function rect(x,y,a,b,tint){c.fillStyle=tint;c.fillRect(round(x),round(y),a,b)}

  function ring(x,y,r,slalom){
    c.beginPath();c.ellipse(x,y,.48*r,r,-.17,0,PI*2);
    c.lineWidth=5;c.strokeStyle='#612c23';c.stroke();
    c.lineWidth=3;c.strokeStyle=slalom?'#ff9836':'#ffaf1d';c.stroke();
    c.lineWidth=1.5;c.strokeStyle=slalom?'#fff0c2':'#fff7b6';c.stroke();
    rect(x-2,y-r-1,6,1,'#fffce3');rect(x,y-r-3,1,6,'#fffce3');
    // Subtle centre pip to read bullseye line cleanly.
    rect(x-1,y,2,1,'#fff7b688')
  }

  function draw(){
    if(!bg)return;
    const st=session.getState(),diff=st.difficulty;
    const shakeY=recoil>0&&!reduced?round(sin(recoil*58)*recoil*12)*recoilDir:0;
    c.save();
    if(shakeY)c.translate(0,shakeY);
    c.drawImage(bg,0,0);
    const truckX=.21*w,truckY=y*h,sz=Math.max(.96,Math.min(w/175,h/166,2));

    if(!reduced){
      const driftScale=diff.overdrive?1.45:1;
      for(let i=0;i<19;i++){
        rect(w*(1-(i*.137+t*driftScale*(.33+i*.019))%1),h*(.22+(i*.19)%.48),3+i%9,1,'#ffdbc33d')
      }
      for(let k=0;k<3;k++){
        const tx=(w*(t*.08+k*.36)%w),v=h*(.644+.031*k);
        rect(tx,v,10,2,'#27142c');rect(tx-9,v,10,1,'#ff5e33');rect(tx+7,v,3,1,'#fff0a7')
      }
      // Subtle amber thermal updraft streaks above ring 10.
      if(diff.thermalLift>0){
        for(let i=0;i<10;i++){
          const ux=w*(1-((i*.23+t*.28)%1));
          const uy=h*(.78-((i*.17+t*.34)%.58));
          rect(ux,uy,1,6,'#ffca783b');
          rect(ux+1,uy-2,1,4,'#ffe5a824')
        }
      }
      // Radial speed lines along top and bottom margins above ring 8.
      if(diff.speedLines){
        for(let i=0;i<14;i++){
          const sx=w*(1-((i*.193+t*1.65)%1));
          const top=i%2===0;
          const sy=top?h*(.04+(i%5)*.022):h*(.94-(i%5)*.022);
          const len=10+(i%4)*7;
          rect(sx,sy,len,1,'#ffe9b84a')
        }
      }
    }

    for(const q of hoops){
      if(!q.hit)ring(q.x*w,q.y*h,.078*h,q.slalom)
    }

    // Expanding gold shockwave rings on bullseye passes.
    for(const sw of shockwaves){
      const p=sw.age/sw.max;
      const r=(.078+p*.155)*h;
      c.save();
      c.globalAlpha=max(0,1-p);
      c.beginPath();c.ellipse(sw.x*w,sw.y*h,.52*r,r,-.17,0,PI*2);
      c.lineWidth=3*(1-p)+.8;c.strokeStyle='#ffcf59';c.stroke();
      c.lineWidth=1.2;c.strokeStyle='#fffbe0';c.stroke();
      c.restore()
    }

    // Pooled thruster puffs.
    for(const p of puffs){
      if(p.life<=0)continue;
      c.globalAlpha=max(0,min(1,p.life/p.max));
      const size=p.life>p.max*.45?2:1;
      rect(p.x*w,p.y*h,size,size,p.c)
    }
    c.globalAlpha=1;

    // Pooled ring sparks.
    for(const p of sparks){
      if(p.life<=0)continue;
      rect(p.x*w,p.y*h,p.life>.17?2:1,2,p.c)
    }

    // Ship sprite.
    c.save();c.translate(round(truckX),round(truckY));c.rotate(velocity*.32);
    c.scale(sz,sz);c.translate(-10,-4);
    const flicker=reduced?1:sin(t*27);
    rect(-4+flicker,4,6,2,'#ff6827');rect(-1,4,3,1,'#ffde89');
    if(pressed){
      for(let i=0;i<2;i++){
        rect(6+i*5,8,2,5,'#60d8fd');rect(6+i*5,7,1,5+round(flicker),'#fff9cd')
      }
    }
    ship.forEach((row,i)=>{for(let j=0;j<row.length;j++)if(row[j]!==' ')rect(j,i,1,1,colour[+row[j]])});
    c.restore();

    // Floating score and bullseye callouts.
    if(callouts.length){
      c.save();
      c.textAlign='center';
      c.textBaseline='middle';
      for(const item of callouts){
        const p=item.age/item.max;
        const alpha=p<.18?p/.18:max(0,1-(p-.18)/.82);
        c.globalAlpha=alpha;
        c.font=(item.gold?'bold 10px':'9px')+' monospace';
        const cx=round(item.x*w),cy=round((item.y-p*.085)*h);
        c.fillStyle='#140d1d';
        c.fillText(item.text,cx+1,cy+1);
        c.fillStyle=item.gold?'#ffe58a':'#fff5d8';
        c.fillText(item.text,cx,cy)
      }
      c.restore()
    }

    // In-flight ring-5 Overdrive banner.
    if(bannerTimer>0&&bannerText){
      const fade=min(1,bannerTimer/.45);
      c.save();
      c.globalAlpha=fade;
      c.font='bold 9px monospace';
      const padX=10,tw=c.measureText(bannerText).width;
      const bw=min(w-16,round(tw+padX*2)),bh=18;
      const bx=round((w-bw)/2),by=round(h*.165);
      c.fillStyle='#160f20de';
      c.fillRect(bx,by,bw,bh);
      c.strokeStyle='#ffc074';
      c.lineWidth=1;
      c.strokeRect(bx+.5,by+.5,bw-1,bh-1);
      c.fillStyle='#ffebaa';
      c.textAlign='center';
      c.textBaseline='middle';
      c.fillText(bannerText,round(w/2),by+bh/2+.5,bw-8);
      c.restore()
    }

    c.restore()
  }

  function hud(){
    const st=session.getState();
    const sec=Math.ceil(st.seconds);
    const sig=st.score+'|'+st.combo+'|'+st.best+'|'+sec+'|'+st.medal.tier;
    if(meter.dataset.v===sig)return;
    meter.dataset.v=sig;
    const lowTime=stage==='fly'&&sec<=5;
    meter.innerHTML=
      '<span class="sa-chip"><em>Score</em><b>'+formatScore(st.score)+'</b></span>'+
      '<span class="sa-chip'+(st.combo>1?' sa-hot':'')+'"><em>Combo</em><b>x'+st.combo+'</b></span>'+
      '<span class="sa-chip sa-best"><em>Best</em><b>'+formatScore(st.best)+'</b>'+pipMarkup(st.medal)+'</span>'+
      '<span class="sa-chip sa-clock'+(lowTime?' sa-low':'')+'"><em>Time</em><b>'+sec+'s</b></span>'
  }

  function reset(){
    session.reset();
    y=.473;velocity=0;stage='ready';pressed=false;hitstop=0;recoil=0;recoilDir=0;
    lastGraze=-1;puffClock=0;bannerText='';bannerTimer=0;lastSlalom=false;
    for(const p of puffs)p.life=0;
    for(const p of sparks)p.life=0;
    shockwaves.length=0;callouts.length=0;
    hoops=[
      {x:.58,y:.4,baseY:.4,bobAmp:0,bobSpeed:0,phase:0,slalom:false,hit:false,missed:false},
      {x:1.05,y:.55,baseY:.55,bobAmp:0,bobSpeed:0,phase:1.1,slalom:false,hit:false,missed:false}
    ];
    clock=.09;
    root.classList.remove('sa-done');
    meter.dataset.v='';
    hud();
    message.textContent='Fly through gold rings. Hit centre for Bullseye bonus. Release to drop.';
    bar.innerHTML=button('Hold to thrust','Space','sa-strong sa-thrust');
    const thrustBtn=bar.firstChild;
    thrustBtn.focus({preventScroll:true});
    thrustBtn.addEventListener('pointerdown',down);
    thrustBtn.addEventListener('lostpointercapture',()=>releasePointer(pointer));
    thrustBtn.onclick=e=>{if(e.detail===0&&stage==='ready'){start();pressed=false;velocity=-.3}}
  }

  function finishRun(){
    stage='done';pressed=false;pointer=null;
    root.classList.add('sa-done');
    const res=session.finish();
    onScore?.(res.score,{
      game:'orbit',
      trackId:'arcade_orbit',
      rings:res.rings,
      maxCombo:res.maxCombo,
      bullseyes:res.bullseyes,
      best:res.best
    });
    hud();
    message.textContent=formatScore(res.score)+' points across '+res.rings+' ring'+(res.rings===1?'':'s')+'. Best is '+formatScore(res.best)+'.';
    done(bar,reset);
    foley(res.rings>=5?'token':'tumble',.75)
  }

  function burstIgnite(){
    if(reduced)return;
    for(let i=0;i<4;i++){
      emitPuff(.21+(i%2?-.008:.014),y+.028,-.14-rnd()*.09,.08+rnd()*.14,i%2?'#fff9cd':'#60d8fd',.24+rnd()*.12)
    }
  }

  function start(){
    const wasPressed=pressed;
    if(stage==='ready'){stage='fly';foley('latch',.65)}
    if(stage==='fly'){
      pressed=true;
      if(!wasPressed)burstIgnite()
    }
  }

  let pointer=null;
  function down(e){
    if(e.button!==0&&e.pointerType==='mouse')return;
    if(stage==='done')return;
    e.preventDefault();
    pointer=e.pointerId;
    try{e.currentTarget.setPointerCapture(pointer)}catch{}
    start()
  }
  function releasePointer(id){
    if(id!==null&&id===pointer){pressed=false;pointer=null}
  }
  function release(e){releasePointer(e.pointerId)}

  canvas.addEventListener('pointerdown',down,{signal});
  canvas.addEventListener('lostpointercapture',()=>releasePointer(pointer),{signal});
  window.addEventListener('pointerup',release,{signal});
  window.addEventListener('pointercancel',release,{signal});
  window.addEventListener('blur',()=>{pressed=false;pointer=null;then=0},{signal});
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(stage==='done'){if(e.code==='KeyR'&&!e.repeat)reset();return}
    if(e.code==='Space'&&e.target===$('.sa-leave'))return;
    if(['Space','KeyW','ArrowUp'].includes(e.code)){e.preventDefault();if(!e.repeat)start()}
  },{signal});
  window.addEventListener('keyup',e=>{
    if(['Space','KeyW','ArrowUp'].includes(e.code))pressed=false
  },{signal});

  function spawnHoop(diff){
    const last=hoops[hoops.length-1];
    const doSlalom=diff.slalomChance>0&&!lastSlalom&&rnd()<diff.slalomChance;
    if(doSlalom){
      lastSlalom=true;
      const highFirst=last?last.baseY>.45:rnd()<.5;
      const y1=highFirst?.28+rnd()*.06:.55+rnd()*.06;
      const y2=highFirst?.55+rnd()*.06:.28+rnd()*.06;
      hoops.push({x:1.12,y:y1,baseY:y1,bobAmp:diff.bobAmp*.45,bobSpeed:2.3,phase:rnd()*2*PI,slalom:true,hit:false,missed:false});
      hoops.push({x:1.38,y:y2,baseY:y2,bobAmp:diff.bobAmp*.45,bobSpeed:2.3,phase:rnd()*2*PI,slalom:true,hit:false,missed:false});
      clock-=.28;
      return
    }
    lastSlalom=false;
    const baseY=(last?.baseY>.465?.27:.50)+rnd()*.133;
    hoops.push({
      x:1.12,y:baseY,baseY,
      bobAmp:diff.bobAmp,bobSpeed:2.1+rnd()*.9,phase:rnd()*2*PI,
      slalom:false,hit:false,missed:false
    })
  }

  function fly(dt){
    const clockTick=session.tick(dt);
    const st=session.getState(),diff=st.difficulty;
    const speed=diff.speed;
    clock+=speed*dt;
    const spacing=diff.overdrive?.56:.532;
    if(clock>=spacing){
      clock-=spacing;
      spawnHoop(diff)
    }

    // Apply thruster, gravity, and subtle Overdrive thermal lift.
    const liftForce=diff.thermalLift;
    velocity=max(-.46,min(.42,velocity+((pressed?-1.92:1.36)-liftForce)*dt));
    y+=velocity*dt;

    // Ceiling/floor bounds with tactile recoil bump.
    if(y<.21||y>.67){
      const hitTop=y<.21;
      const impact=abs(velocity);
      y=hitTop?.21:.67;
      if(impact>.06&&t-lastGraze>.45){
        lastGraze=t;
        if(!reduced){recoil=.14;recoilDir=hitTop?1:-1}
        foley('tumble',.28)
      }
      velocity=0
    }

    // Continuous pooled thruster puffs while holding thrust.
    if(pressed&&!reduced){
      puffClock+=dt;
      if(puffClock>=.028){
        puffClock-=.028;
        const nozzle=puffNext%2===0?-.008:.014;
        emitPuff(.21+nozzle,y+.026,-.16-rnd()*.08,.12+rnd()*.1,puffNext%3===0?'#fff9cd':'#60d8fd',.22+rnd()*.1)
      }
    }else{
      puffClock=0
    }

    for(const q of hoops){
      q.x-=speed*dt;
      if(q.bobAmp>0&&!reduced){
        q.y=max(.23,min(.65,q.baseY+sin(t*q.bobSpeed+q.phase)*q.bobAmp))
      }
      if(!q.hit&&abs(q.x-.21)<.048&&abs(q.y-y)<ORBIT_RING_RADIUS){
        q.hit=true;
        const res=session.passRing(abs(y-q.y));
        if(res.bullseye){
          if(!reduced)hitstop=.035;
          shockwaves.push({x:q.x,y:q.y,age:0,max:.42});
          callouts.push({text:'Bullseye x'+res.combo,x:q.x,y:q.y-.035,age:0,max:.88,gold:true});
          foley('deskBell',.65)
        }else{
          callouts.push({text:'+'+res.points,x:q.x,y:q.y-.025,age:0,max:.64,gold:false});
          foley('washer',min(.95,.56+.04*res.combo))
        }
        if(!reduced)emitSparks(q.x,q.y,res.bullseye?22:14,res.bullseye);
        if(res.justUnlockedToken){
          bannerText='Orbit token pocketed. Overdrive open.';
          bannerTimer=3.4;
          onWin?.(res.score);
          message.textContent=bannerText;
          foley('token',.88)
        }
      }else if(!q.hit&&!q.missed&&q.x<.155){
        q.missed=true;
        const miss=session.missRing();
        if(miss.reset){
          callouts.push({text:'Combo x1',x:.21,y:y-.05,age:0,max:.6,gold:false})
        }
      }
    }
    hoops=hoops.filter(q=>q.x>-.14);
    hud();
    if(clockTick.expired)finishRun()
  }

  function tick(now){
    const dt=then?min(.06,(now-then)*.001):0;then=now;
    if(!document.hidden){
      t+=dt;
      if(recoil>0)recoil=max(0,recoil-dt);
      if(bannerTimer>0)bannerTimer=max(0,bannerTimer-dt);
      if(hitstop>0){
        hitstop=max(0,hitstop-dt)
      }else if(stage==='fly'){
        fly(dt)
      }
      for(const p of puffs){
        if(p.life<=0)continue;
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt
      }
      for(const p of sparks){
        if(p.life<=0)continue;
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*.76;p.life-=dt
      }
      for(let i=shockwaves.length-1;i>=0;i--){
        shockwaves[i].age+=dt;
        if(shockwaves[i].age>=shockwaves[i].max)shockwaves.splice(i,1)
      }
      for(let i=callouts.length-1;i>=0;i--){
        callouts[i].age+=dt;
        if(callouts[i].age>=callouts[i].max)callouts.splice(i,1)
      }
      draw()
    }
    frame=requestAnimationFrame(tick)
  }

  reset();scale();
  const resize=new ResizeObserver(scale);resize.observe(root);
  frame=requestAnimationFrame(tick);
  return ()=>{
    cancelAnimationFrame(frame);resize.disconnect();
    if(stage==='fly'&&session.getState().rings>0){
      const res=session.finish();
      onScore?.(res.score,{
        game:'orbit',
        trackId:'arcade_orbit',
        rings:res.rings,
        maxCombo:res.maxCombo,
        bullseyes:res.bullseyes,
        best:res.best
      })
    }
  }
}
