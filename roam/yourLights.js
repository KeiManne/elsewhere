import {readPrint} from './prints.js';

const {atan2,cos,sin,hypot,max,min,exp}=Math;
const smooth=x=>(x=min(1,max(0,x)),x*x*(3-2*x));

// The contact sheet and the cabinet at home both resolve this same local
// print. Nothing in the Times Square display sends an image off the device.
export function yourLights(api,light,view){
 const {postcard,ratio,change}=light.shared;
 let ticket=0,ref=api.storage.getItem('km.print.'+view.id),age=0;
 let focus=false,pending=false,prepared=false,active=false;
 let yaw,tilt,heading,pitch,zoom=0;
 function cancelled(){
   if(!pending&&!active)return false;
   ticket++;pending=active=prepared=focus=false;change.value=0;
   return true
 }
 function offer(p){
   if(pending||active)return '';
   if(ref&&view.near(p))return 'Show your photo on Broadway';
   return ''
 }
 async function play(p,angle,rise){
   if(!offer(p))return;
   const request=++ticket;
   api.clear();api.note('');
   pending=focus=true;heading=angle;pitch=rise;age=0;
   try{
     const file=await readPrint(ref);
     if(request!==ticket)return;
     if(!file)throw Error('No photograph');
     const url=URL.createObjectURL(file);
     const image=new Image();
     try{
       image.src=url;await image.decode();
       if(request!==ticket)return;
       if(!image.naturalWidth)throw Error('Empty print');
       const previous=postcard.value.image;
       // WebGL 2 allocates each mip chain at its first exposure size.
       if(previous&&(image.width!==previous.width||image.height!==previous.height))postcard.value.dispose();
       ratio.value=image.width/image.height;
       postcard.value.image=image;postcard.value.needsUpdate=true
     }finally{URL.revokeObjectURL(url)}
     const portrait=ratio.value<.93;
     const x=p.x-12,z=p.z+(portrait?124.73:116.27);
     const turn=atan2(x,z)-heading;
     yaw=atan2(sin(turn),cos(turn));tilt=atan2(29.49-p.y-1.638,hypot(x,z));
     pending=false;prepared=true;active=true;age=0;ref=''
   }catch{
     if(request!==ticket)return;
     pending=focus=false;ref='';
     api.note('That print is missing. Take a new photo here.')
   }
 }
 function update(dt,p,input){
   if(focus&&(input.lookX||input.lookY||input.x||input.z||input.jump)){
     if(pending)cancelled();else focus=false
   }
   if(pending&&(age+=dt)>6){cancelled();api.note('The photo is taking a while to load. Try again.')}
   if(active){
     age+=dt;
     if(age>15){active=focus=false;change.value=0}
     else{
       const hold=api.reduced||!api.motion.amount;
       change.value=hold?1:smooth((age-.51)/.468)*smooth((15-age)/.633);
       if(prepared&&change.value>.79){
         prepared=false;api.foley('shutter',.373);api.remember('broadway-print')
       }
       if(focus){
         const f=hold?1:smooth(age/1.278);
         zoom=f;
         return [heading+f*yaw,pitch+f*(tilt-pitch)]
       }
     }
   }
   zoom*=exp(-6.18*dt)
 }
 return {update,play,offer,cancel:cancelled,
   fresh(key){if(key)ref=key},
   get running(){return pending||active},
   get zoom(){return zoom},
   get watching(){return focus},
   get stop(){return pending&&age>.39?'Cancel':active&&age>.9?'End the show':''}
 }
}
