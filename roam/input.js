export function controls($,send,status){
  const held=new Set(),view=$('#world'),guide=$('#departures'),stick=$('#joystick'),knob=stick.firstElementChild;
  const thumbs=$('#thumbs'),pressed=new Map();
  let mode='',steering=false,cancelJump=false;
  let drag=null,dx=0,dy=0,x=0,z=0,joy=null,lastForward=-1,sprint=false,repeat=0;
  const match={KeyP:'post',KeyT:'launch',KeyV:'view',KeyX:'swing',KeyI:'bag',KeyB:'bag',KeyG:'tool',KeyM:'map',KeyO:'camera',KeyQ:'exit',Escape:'escape',KeyE:'use',KeyF:'switch',Space:'jump',Enter:'use',KeyR:'reset'};
  const street=()=>['city','melbourne','nyc'].includes(status().id);
  const key=k=>Number(held.has(k));
  function center(){joy=null;x=z=0;knob.style.transform='';delete stick.dataset.down}
  function releaseButtons(){
    for(const button of pressed.keys()){
      held.delete(button.dataset.control);delete button.dataset.down
    }
    pressed.clear();repeat=0
  }
  function clear(){cancelJump=held.has('jump')||held.has('Space');releaseButtons();held.clear();lastForward=-1;sprint=false;repeat=0;drag=null;dx=dy=0;center()}
  function unlock(){
    if(document.pointerLockElement===view)document.exitPointerLock?.();
    held.delete('primary');held.delete('secondary');held.delete('controlClick');held.delete('KeyG');repeat=dx=dy=0;drag=null
  }
  function free(){unlock();clear()}
  function capture(el,pointerId){try{el.setPointerCapture?.(pointerId)}catch{}}
  addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)free();else clear()});
  addEventListener('keyup',e=>{held.delete(e.code);if(e.code==='KeyW')sprint=false});
  addEventListener('keydown',e=>{
    if(!guide.hidden||status().photo||e.target?.matches?.('input,textarea,select'))return;
    const k=e.code||e.key;
    if(status().id==='valley'&&k.startsWith('Control')){held.add(k);return}
    if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.repeat&&k!=='Space'&&!k.startsWith('Arrow'))return;
    if(status().modal){
      if(k==='KeyP'||k==='KeyM'||k==='KeyI'||k==='KeyB'||k==='KeyE'&&status().id==='valley'||k==='Escape'&&status().arcade)send('close');
      return
    }
    if(k==='Tab'&&!status().cover&&!e.shiftKey&&(e.target===view||e.target===document.body||street()&&e.target.closest?.('#ui'))){
      e.preventDefault();send('wheel');return
    }
    if((k==='Space'||k==='Enter')&&e.target.closest?.('button,a'))return;
    if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
    if(e.repeat)return;
    if(k==='KeyW'&&status().id==='valley'){
      const stamp=performance.now();sprint=lastForward>0&&stamp-lastForward<285;lastForward=stamp
    }
    held.add(k);
    if(status().id==='circuit'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k))send(k==='KeyA'||k==='ArrowLeft'?'prevDriver':'nextDriver');
    const valleyKey=status().id==='valley'&&({KeyE:'bag',KeyF:'use',KeyX:'primary',KeyG:'secondary'})[k];
    const cmd=valleyKey||match[k]||(/^Digit[1-9]$/.test(k)||k==='Digit0'&&street()?k.toLowerCase():'');
    if(valleyKey==='secondary')repeat=.32;
    if(cmd)send(cmd)
  });
  view.addEventListener('contextmenu',e=>e.preventDefault());
  view.addEventListener('wheel',e=>{
    if(status().id==='valley'&&!status().modal&&!status().photo){e.preventDefault();send(e.deltaY>0?'next':'prev')}
  },{passive:false});
  // macOS can report a Control-click as either button. Remember the
  // physical button until release, even if Control comes up first.
  function place(e){
    const ctrl=e.button===0&&e.ctrlKey&&status().id==='valley';
    if(!ctrl&&e.button!==2)return false;
    if(status().id==='valley'){held.add(ctrl?'controlClick':'secondary');repeat=.32}
    send('secondary');return true
  }
  view.onpointerdown=e=>{
    if(drag||e.button===1||status().photo||$('#playing').classList.contains('choosing'))return;
    view.focus({preventScroll:true});
    if(document.pointerLockElement===view)return;
    if(place(e))return
    capture(view,e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};
    if(e.pointerType==='touch'){
      // A phone-width sweep turns roughly half a circle in first person.
      drag.gain=Math.max(1.65,Math.min(2.3,870/view.clientWidth))
    }
    if(e.pointerType==='mouse'&&status().auto)drag.auto=0;
    // An unlocked drag turns the view. Only a deliberate hold breaks a block.
    if(status().id==='valley'&&e.pointerType==='mouse')drag.mine=0;
  };
  // Mouse events keep the first click (to capture the pointer) separate from mining.
  view.addEventListener('mousedown',e=>{
    if(document.pointerLockElement!==view||e.button===1||$('#playing').classList.contains('choosing'))return;
    if(place(e))return;
    if(status().id==='valley')held.add('primary');
    send('primary')
  });
  addEventListener('mouseup',e=>{
    if(e.button===0){held.delete('controlClick');held.delete('primary')}
    if(e.button===2)held.delete('secondary')
  });
  document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)unlock()});
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===view){dx+=e.movementX;dy+=e.movementY}});
  view.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||document.pointerLockElement===view)return;
    const u=e.clientX-drag.x,v=e.clientY-drag.y,f=drag.gain||1;
    dx+=u*f;dy+=v*(drag.gain?1.65:1);drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(u)+Math.abs(v);
    if(drag.mine!=null&&(u||v)){
      // A slow pan can take longer than the hold delay to cover five pixels.
      // Count still time, not time since the mouse button went down.
      drag.mine=0;
      if(drag.d>=5)held.delete('primary')
    }
  };
  view.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const tap=drag.d<(drag.gain?10:5)&&!drag.repeated;
    if(drag.mine!=null)held.delete('primary');
    drag=null;
    if(!tap)return;
    const {id,cover}=status();
    if(cover)return send('start');
    if($('#playing').classList.contains('choosing'))return;
    if((id==='valley'||id==='liner')&&e.pointerType==='mouse'&&view.requestPointerLock){
      if(id==='valley')send('inspect');
      const fallback=()=>{if(id!=='valley')send('primary')};
      try{view.requestPointerLock()?.catch(fallback)}catch{fallback()}
    }else if(id==='dunes'){
      const rect=view.getBoundingClientRect();
      send('primary',false,{x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2,
        radius:(e.pointerType==='touch'?21:7)/rect.height})
    }else if(id!=='valley')send('primary')
  };
  view.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.mine!=null)held.delete('primary');
    drag=null
  };
  view.onpointercancel=e=>{
    view.onlostpointercapture(e);
    if(e.pointerType==='mouse'){held.delete('secondary');held.delete('controlClick')}
  };
  stick.onpointerdown=e=>{
    if(joy)return;
    const b=stick.getBoundingClientRect();
    joy={id:e.pointerId,x:b.left+b.width/2,y:b.top+b.height/2};
    capture(stick,joy.id);stick.dataset.down='';stick.onpointermove(e)
  };
  stick.onpointermove=e=>{
    if(joy?.id!==e.pointerId)return;
    const u=e.clientX-joy.x,v=steering?0:e.clientY-joy.y;
    // Preserve full travel at 32 px. The centre is gentle enough for
    // small corrections and the padded outer ring still gives full lock.
    const radius=Math.hypot(u,v),amount=Math.min(1,Math.max(0,(radius-5)/27));
    const gain=amount?amount*(.68+.32*amount)/radius:0;
    x=u*gain;z=-v*gain;knob.style.transform='translate('+x*32+'px,'+-z*32+'px)'
  };
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(joy?.id===e.pointerId)center()
  };
  // With overlapping thumbs a browser can drop the click even when
  // the prompt was touched first. Dispatch once on release inside it.
  $('#stage').addEventListener('touchend',e=>{
    const button=e.target.closest('#interact:not([hidden]),#racehud .gearbox:enabled');
    if(!button)return;
    if(e.cancelable)e.preventDefault();
    for(const tip of e.changedTouches){
      if(!button.contains(document.elementFromPoint(tip.clientX,tip.clientY)))continue;
      // An existing drag shouldn't cancel the shot opened with the
      // other thumb. A fresh drag still hands the camera back.
      const place=status().id;
      if(place==='liner'||place==='dunes'){drag=null;dx=dy=0}
      button.click();
      break
    }
  },{passive:false});
  // Keep the most frequent action in the bottom right, even when
  // neighbouring actions are hidden (for example an empty tool slot).
  const list={
    duel:['jump Guard','tool Kick','swing Punch'],
    chase:['boost Run','jump Jump','tool Kick','swing Punch'],
    gym:['boost Run','jump Guard','tool Kick','swing Punch'],
    moon:['view View','boost Run','jump Jump'],
    valley:['crouch Crouch','jump Jump','secondary Place','primary Break','view View'],
    circuit:['drive Start'],racing:['brake Brake / Reverse','jump Drift'],
    freeride:['jump Drift','brake Brake / Reverse','drive Go'],
    driving:['boost Boost','jump Skid','brake Brake / Reverse','drive Go'],
    liner:['tool Saber','boost Run','jump Jump','swing Swing'],
    city:['boost Sprint','jump Jump'],dunes:['boost Boost','jump Jump'],
    armed:['boost Sprint','jump Jump','swing Fire'],bat:['boost Sprint','jump Jump','swing Swing'],
    fan:['view Spin'],packing:['jump Guard','swing Strike'],lowflight:['jump Rise','boost Boost'],
    ice:['boost Run'],ferry:['view View'],jazz:[],house:[],taqueria:[],stairs:[],boarding:[]
  };
  list.nyc=list.melbourne=['view View','boost Run','jump Jump'];
  list.streetFire=['view View',...list.armed];list.streetBat=['view View',...list.bat];
  function buttons(id){
    releaseButtons();
    const axis=['driving','circuit','racing','freeride'].includes(id);
    if(axis!==steering)center();
    steering=axis;mode=id;cancelJump=false;thumbs.dataset.mode=id;
    stick.dataset.axis=axis?'steer':'move';
    thumbs.replaceChildren();
    for(const str of list[id]){
      const split=str.indexOf(' '),k=str.slice(0,split),label=str.slice(split+1),button=document.createElement('button');
      button.type='button';
      button.textContent=label;button.dataset.control=k;
      button.onpointerdown=e=>{
        if(pressed.has(button))return;
        capture(button,e.pointerId);pressed.set(button,e.pointerId);
        button.dataset.down='';held.add(k);
        if(k==='jump')cancelJump=false;
        if(k==='secondary')repeat=.32;
        send(k)
      };
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
        if(pressed.get(button)!==e.pointerId)return;
        if(k==='jump'&&e.type!=='pointerup')cancelJump=true;
        pressed.delete(button);delete button.dataset.down;held.delete(k)
      };
      thumbs.append(button)
    }
  }
  function read(dt){
    const brake=!!key('brake'),keys=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown');
    // The right thumb can move from Go to Boost or Drift in free ride.
    const gas=key('drive')||mode==='driving'&&key('boost')||mode==='freeride'&&key('jump');
    const throttle=brake?-1:gas||z||keys||Number(mode==='racing');
    const data={x:x||key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft'),z:throttle,brake,
      lookX:dx+dt*520*(key('KeyL')-key('KeyJ')),lookY:dy+dt*340*(key('KeyK')-key('KeyU')),
      boost:!!(key('ShiftLeft')||key('ShiftRight')||key('boost')),jump:!!(key('Space')||key('jump')),crouch:!!(key('KeyC')||key('crouch'))};
    if(cancelJump){
      data.cancelJump=true;
      if(dt)cancelJump=false
    }
    if(street()){
      // Dragging still turns the camera. A stationary mouse hold repeats
      // the arcade action, without adding a second click on release.
      if(drag?.auto!=null&&drag.d<5&&(drag.auto+=dt)>.16)drag.repeated=true;
      data.firing=!$('#playing').classList.contains('choosing')&&(held.has('swing')||held.has('KeyX')||!!drag?.repeated)
    }
    if(status().id==='valley'){
      if($('#playing').classList.contains('choosing')){
        held.delete('primary');held.delete('secondary');held.delete('controlClick');held.delete('KeyG');held.delete('KeyX');drag=null
      }
      if(drag?.mine!=null&&drag.d<5&&!drag.repeated&&(drag.mine+=dt)>.095){
        drag.repeated=true;held.add('primary');send('primary')
      }
      data.crouch=data.crouch||data.boost;
      data.boost=!!(sprint||key('ControlLeft')||key('ControlRight'));
      data.mine=held.has('primary')||held.has('KeyX');
      if((held.has('secondary')||held.has('controlClick')||held.has('KeyG'))&&(repeat-=dt)<=0){
        repeat=.21;send('secondary')
      }
    }
    dx=dy=0;return data
  }
  return {clear,free,unlock,read,buttons}
}
