// Both edits use the same actions. Move the camera in the scene so the
// phone sees real sky and ground beyond the widescreen frame.
const source=require('./window.cjs');
const shots=[
 'sail','bellow','rollcamera','upwards','skyborne','lapel','flare','waterline','clockface','lanterns',
 'chimes','open','bound','box','skid','airtime','bayflight',
 'fern','cancellation','hull','shelf','rim','find'
];
const wide={
 sail:(t,c,v)=>({...v,fov:49,pitch:v.pitch-.131+.179*t}),
 bellow:(t,c,v)=>({...v,pitch:v.pitch-.051,fov:45+4*t}),
 upwards:(t,c)=>({loc:[4.45-2.77*t,.66+6.58*t*t,22.51-12.54*t],aim:[-9.8-1.55*t,1.92+72*t*t,-38.3+23.3*t],fov:45+9*t,roll:.021-.214*t})
};
const portrait={
 rollcamera:(t,c,v)=>({...v,yaw:.045+.072*t,fov:37+6*t}),
 lapel:(t,c,v)=>({...v,fov:57+15*t}),
 clockface:(t,c,v)=>({...v,fov:61-5*t}),
 chimes:(t,c,v)=>({...v,yaw:.048-.013*t,fov:63+4*t}),
 open:(t,c,v)=>({...v,fov:56-3*t}),
 bound:(t,c,v)=>({...v,yaw:.127-.052*t,fov:68-3*t}),
 airtime:(t,c,v)=>({...v,yaw:.074-.028*t,pitch:.182-.141*t,fov:49+12*t}),
 box:(t,c,v)=>({...v,fov:55+7*t}),
 cancellation:(t,c,v)=>({...v,fov:73-11*t,pitch:-.046}),
 skyborne:(t,c,v)=>({...v,fov:68+5*t,pitch:v.pitch-.032}),
 hull:(t,c,v)=>({...v,fov:58+4*t,pitch:v.pitch-.053}),
 rim:(t,c,v)=>({...v,fov:49+5*t,yaw:-.035,pitch:-.086}),
 find:(t,c,v)=>({...v,fov:47+10*t,pitch:-.063}),
 shelf:(t,c,v)=>({...v,fov:53,yaw:v.yaw+.091,pitch:.088}),
 sail:(t,c,v)=>({...v,fov:52-4*t,pitch:v.pitch-.135+.176*t,yaw:v.yaw-.051}),
 fern:(t,c)=>({fov:75,roll:.022*(1-t)}),
 upwards:(t,c)=>({loc:[4.45-2.77*t,.66+6.58*t*t,22.51-12.54*t],aim:[-9.8-1.55*t,1.92+58*t*t,-38.3+23.3*t],fov:77+22*t,roll:.021-.214*t}),
 bellow:(t,c,v)=>({...v,pitch:v.pitch-.065,fov:49+2*t})
};
module.exports=tall=>shots.map(name=>{
 const shot=source.find(row=>row.name===name);
 if(!shot)throw Error('Missing shot '+name);
 return {...shot,frame:(tall?portrait:wide)[name]}
});
