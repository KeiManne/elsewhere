// Small block rigs share one geometry and a palette of dyed timber and wool.
export function creatures(T,scene,api,get,liquid){
 const {PI,sin,cos,hypot,floor,atan2,min,max,exp}=Math;
 const cube=new T.BoxGeometry(),paints=new Map();
 function joint(parent,x,y,z){
   const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 function add(root,c,x,y,z,w,h,d){
   if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c}));
   const o=new T.Mesh(cube,paints.get(c));o.castShadow=true;o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o
 }
 // Cool skylight under the boughs. Keep the long sun shadows aligned
 // with the bright opening above the western bank.
 scene.add(new T.HemisphereLight(0xb5d7ff,0xffc397,1.41));
 const sun=new T.DirectionalLight(0xffebc5,3.96);sun.position.set(-45,48,19);sun.castShadow=true;
 const resolution=api.mobile()?1536:2048;
 sun.shadow.mapSize.set(resolution,resolution);
 Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:132});
 sun.shadow.bias=-.00012;sun.shadow.normalBias=.023;scene.add(sun);
 const blue=0x1b424c,ink=0x2c2022,ochre=0xcc8449,rust=0xb53119,gold=0xf2ac37,cream=0xffefd4;
 // Keep one draw per joint, including embroidery and individual whiskers.
 const material=new T.MeshLambertMaterial();
 function bind(...nodes){
   for(const node of nodes){
     const parts=node.children.filter(b=>b.isMesh);
     const mesh=new T.InstancedMesh(cube,material,parts.length);
     parts.forEach((b,i)=>{
       b.updateMatrix();mesh.setMatrixAt(i,b.matrix);mesh.setColorAt(i,b.material.color);
       node.remove(b)
     });
     mesh.castShadow=mesh.receiveShadow=true;node.add(mesh)
   }
 }
 function person(coat,hood,keith=false){
   const root=joint(scene,0,0,0),head=joint(root,0,1.55,0);
   add(root,coat,0,1.004,0,.55,.68,.33);add(root,ink,0,.78,0,.59,.096,.34);
   add(root,gold,0,.78,-.181,.125,.096,.026);
   const skin=keith?0xbe7950:ochre;
   add(head,skin,0,.05,-.017,.497,.49,.483);
   if(keith){
     // A stepped wool cuff, close beard, folded collar and dotted KM.
     add(head,hood,0,.259,0,.531,.121,.535);
     add(head,0x141416,0,.332,0,.446,.047,.456);
     add(head,0x25252a,0,.206,0,.556,.082,.556);
     for(let i=-5;i<=5;i++){
       add(head,hood,i*.048,.206,-.279,.017,.073,.005);
       add(head,hood,i*.048,.206,.279,.017,.073,.005)
     }
     add(head,hood,0,.036,.216,.498,.27,.095);
     add(head,hood,0,-.168,-.205,.222,.063,.12);
     add(head,hood,0,-.071,-.265,.177,.025,.025);
     add(head,cream,0,-.1,-.263,.12,.022,.018);
     add(head,hood,0,.047,-.284,.044,.016,.019);
     add(root,0xfff9e8,0,1.064,-.167,.134,.542,.018);
     for(const side of [-1,1]){
       add(root,0x83868b,side*.074,1.032,-.174,.012,.464,.018);
       add(root,0x40434b,side*.104,1.274,-.176,.095,.126,.041);
       add(head,skin,side*.261,-.003,-.117,.061,.111,.092);
       // Octagonal glasses keep the timber silhouette and round wire profile.
       const x=side*.11;
       for(let j=0;j<8;j++){
         const a=j*Math.PI/4;
         add(head,ink,x+.083*sin(a),.038+.083*cos(a),-.287,.081,.016,.017).rotation.z=-a
       }
       add(head,ink,side*.214,.048,-.287,.058,.016,.017);
       add(head,ink,side*.256,.048,-.201,.017,.016,.189);
       add(head,ink,side*.095,-.086,-.267,.027,.035,.023);
       add(head,ink,side*.103,.145,-.261,.114,.022,.017)
     }
     add(head,gold,.273,-.073,-.151,.019,.065,.023);
     add(head,gold,.315,-.073,-.12,.019,.065,.023);
     for(const y of [-.048,-.098])add(head,gold,.294,y,-.135,.068,.018,.021).rotation.y=-.60;
     for(const [x,y] of [[0,0],[0,1],[0,2],[1,1],[2,0],[2,2],[2,3],[2,4],[3,3],[4,2],[4,3],[4,4]])
       add(root,cream,(x-2)*.059,1.105-y*.059,.168,.029,.029,.013)
   }else{
     add(head,hood,0,.271,.012,.548,.157,.538);
     add(head,hood,0,.046,.169,.556,.37,.229);
     add(head,hood,-.16,.152,-.244,.17,.119,.041);
     add(head,rust,0,-.185,-.029,.59,.126,.542);
     // Straw brim with a stitched edge and a cherry pinned to the ribbon.
     add(head,0xc4812c,0,.284,0,.919,.063,.799);
     add(head,0xf0b84b,0,.33,0,.84,.063,.71);
     add(head,0xe4a139,0,.411,0,.621,.14,.566);
     add(head,rust,0,.383,0,.642,.072,.582);
     for(let i=-6;i<=6;i++)add(head,cream,i*.067,.285,-.401,.037,.014,.009);
     add(head,0xffb4b8,-.307,.391,-.319,.185,.077,.052);
     add(head,0xffadc1,-.307,.391,-.32,.076,.171,.062);
     add(head,gold,-.307,.392,-.351,.056,.056,.025);
     for(const side of [-1,1]){
       add(head,hood,side*.235,.04,-.213,.056,.222,.124);
       add(head,ink,side*.124,.118,-.263,.095,.017,.022);
       add(head,0xea8a60,side*.167,-.03,-.257,.084,.044,.016);
       add(root,0xf9c585,side*.181,1.064,-.175,.027,.446,.021);
       add(root,0x4c8082,side*.149,.884,-.187,.09,.037,.026)
     }
     add(root,0x264553,0,1.076,-.176,.332,.36,.019);
     add(root,rust,-.081,1.279,-.203,.123,.218,.042).rotation.z=-.35;
     add(root,gold,0,1.093,-.211,.052,.052,.029);
     add(root,cream,0,1.093,-.198,.106,.023,.03);
     add(root,cream,0,1.093,-.198,.023,.106,.03);
     add(root,0x804126,0,1.08,.21,.414,.412,.162);add(root,ochre,0,1.186,.298,.435,.181,.081);
     add(root,gold,0,1.107,.344,.06,.108,.036);
   }
   const legs=[],arms=[];
   for(const side of [-1,1]){
     add(head,cream,side*(keith?.11:.126),.041,-.264,keith?.077:.104,.079,.035);
     add(head,ink,side*.104,.041,-.282,keith?.045:.052,.079,.013);
     add(head,cream,side*.104-.009,.066,-.291,.018,.019,.009);
     const arm=joint(root,.36*side,1.298,0),leg=joint(root,side*.139,.712,0);
     add(arm,coat,0,-.235,0,.188,.51,.25);
     add(arm,skin,0,-.56,0,.19,.179,.222);
     add(arm,keith?0x323842:blue,0,-.465,0,.195,.061,.26);
     add(leg,keith?0x303c52:blue,0,-.33,0,.237,.646,.27);
     add(leg,ink,0,-.614,-.029,.254,.192,.345);legs.push(leg);arms.push(arm)
   }
   bind(root,head,...arms,...legs);
   function gait(time,step,jump,swipe){
     legs.forEach((el,i)=>{
       const a=(i?-1:1)*(step*sin(time)*.76+jump*.4);
       el.rotation.x=a;arms[i].rotation.x=-a+(i?swipe*1.25:0)
     })
   }
   return {root,head,arms,gait}
 }
 const hero=person(0x1b202a,0x17171a,true),keeper=person(0xb96831,0x512b25);
 const pin=joint(hero.root,.201,1.165,-.177);
 add(pin,0xffa5b7,0,0,0,.086,.034,.021);
 add(pin,0xf88aa7,0,0,0,.035,.087,.022);
 add(pin,gold,0,0,-.016,.025,.025,.017);
 bind(pin);
 keeper.root.position.set(2.78,6,12.35);keeper.root.rotation.y=Math.PI;
 const mouth=add(keeper.head,ink,0,-.069,-.265,.111,.016,.019);
 const board=joint(keeper.arms[1],0,-.61,0);
 add(board,0x205863,0,-.11,.037,.32,.084,.306);
 add(board,0x60dca6,0,-.115,.044,.299,.104,.284);
 for(const s of [-1,1])add(board,cream,s*.052,-.174,.035,.117,.018,.032).rotation.y=-s*.57;
 bind(board);
 const pets=[];
 for(const [i,x,z] of [[0,-2.7,16],[1,-4.9,19],[2,4.7,-3],[3,1.77,-15],[4,-11.7,10.4]]){
   const root=joint(scene,x,6,z),head=joint(root,0,.562,-.256),tone=i%2?cream:0xe3731c;
   add(root,tone,0,.34,0,.45,.405,.659);add(head,tone,0,0,0,.497,.419,.386);
   add(root,cream,0,.242,-.286,.32,.226,.125);
   add(head,cream,0,-.098,-.19,.33,.161,.175);add(head,ink,0,-.04,-.274,.09,.061,.053);
   const legs=[];
   for(const side of [-1,1]){
     add(head,tone,side*.169,.257,0,.142,.181,.15);
     add(head,ink,side*.17,.361,0,.091,.076,.117);
     add(head,0xffb39a,side*.169,.264,-.076,.069,.086,.016);
     add(head,cream,side*.203,-.081,-.132,.122,.119,.152);
     add(head,ink,side*.14,.031,-.202,.051,.069,.033);
     add(head,cream,side*.14+.009,.049,-.223,.015,.021,.011);
     for(const j of [-1,1]){
       const leg=joint(root,side*.151,.215,j*.209);
       add(leg,ink,0,-.091,0,.132,.248,.132);
       add(leg,tone,0,-.011,0,.141,.139,.141);
       add(leg,ink,0,-.171,-.046,.136,.086,.113);legs.push(leg)
     }
   }
   const tail=joint(root,0,.393,.242);
   add(tail,tone,0,.025,.213,.197,.207,.45);
   add(tail,tone,0,.025,.343,.233,.233,.241);
   add(tail,cream,0,.025,.509,.19,.193,.121);
   add(tail,cream,0,.025,.594,.12,.125,.061);
   bind(root,head,tail,...legs);
   const collar=!i&&add(root,rust,0,.413,-.251,.471,.072,.251);
   pets.push({root,head,legs,tail,collar,x,z,i,stroke:0,stride:0,pace:0})
 }
 // A stepped contact patch pins each moving figure to the voxel below it.
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x241522,transparent:true,opacity:.18,depthWrite:false,toneMapped:false}),24);
 shadows.frustumCulled=false;scene.add(shadows);
 const stub=new T.Object3D();stub.rotation.x=-Math.PI/2;
 function contact(pos,width){
   let y=floor(pos.y+.04);
   while(y>0&&!get(floor(pos.x),y-1,floor(pos.z)))y--;
   if(y<5.74||pos.y-y>4)return;
   const size=width/(1+max(0,pos.y-y)*.31);
   stub.position.set(pos.x+.08,y+.014,pos.z-.035);
   for(let i=0;i<3;i++){
     stub.scale.set(size*(1-i*.26),size*(.46+i*.21),1);
     stub.updateMatrix();shadows.setMatrixAt(shadows.count++,stub.matrix)
   }
 }
 let offer=0,closest=null,tame=api.has('grove-fox'),fed=api.storage.getItem('km.yui.gift')==='yes';
 function update(dt,t,p,yaw,pitch,bob,step,jumping,swing,third){
   shadows.count=0;
   hero.root.visible=third;
   pin.visible=api.has('valley-letter');
   if(third){
     contact(p,1.02);hero.root.position.copy(p);hero.root.rotation.y=yaw;hero.head.rotation.x=pitch;
     hero.gait(bob,step,jumping,swing)
   }
   const dx=2.78-p.x,dz=12.35-p.z,near=hypot(dx,dz),d=atan2(dx,dz)-keeper.root.rotation.y;
   keeper.root.rotation.y+=atan2(sin(d),cos(d))*(1-exp(-dt*8));
   offer+=((!fed&&near<3.2?1:0)-offer)*(1-exp(-dt*9));
   board.visible=!fed;
   keeper.arms[1].rotation.x=.14+offer*1.19;
   keeper.arms[0].rotation.x=.065+(api.reduced?0:.05*sin(t*2));
   keeper.head.rotation.x=api.reduced?0:.039*sin(t*2)+offer*.028;
   mouth.scale.y=.018+.051*api.mouth('Yui');
   let floorY=floor(keeper.root.position.y);
   while(floorY>0&&!get(2,floorY-1,12))floorY--;
   while(get(2,floorY,12))floorY++;
   keeper.root.position.y=floorY;
   contact(keeper.root.position,.92);
   closest=null;let best=2.57;
   for(const pet of pets){
     const {root,head,legs,tail,collar,x,z,i}=pet;
     const pos=root.position,dist=hypot(pos.x-p.x,pos.z-p.z),follow=!i&&tame;
     const flee=dist<4&&step>.92&&!follow,curious=dist<2.52&&!flee;
     const tx=follow?p.x-1.18*cos(yaw):flee?pos.x+(pos.x-p.x)*1.63:x+1.97*cos(t*.51+i),
       tz=follow?p.z+1.18*sin(yaw):flee?pos.z+(pos.z-p.z)*1.63:z+1.25*sin(t*.79+i);
     const a=atan2(pos.x-tx,pos.z-tz),dr=hypot(pos.x-tx,pos.z-tz);
     pet.stroke=max(0,pet.stroke-dt);
     const pause=pet.stroke>0||curious&&!follow&&dist>.9;
     const goal=pause?0:min(dr*2.3,follow?6.4:flee?4.3:1.54);
     pet.pace+=(goal-pet.pace)*(1-exp(-dt*11));
     const speed=pet.pace;
     const u=pos.x-speed*dt*sin(a),v=pos.z-speed*dt*cos(a);
     let ground=floor(pos.y+.02);
     while(ground>0&&!get(floor(u),ground-1,floor(v)))ground--;
     while(get(floor(u),ground,floor(v)))ground++;
     const water=liquid(u,v)&&ground<6;
     const moving=!water&&ground>=1&&ground<=pos.y+1.1&&max(Math.abs(u),Math.abs(v))<39;
     if(moving){
       pos.x=u;pos.z=v;pos.y+=(ground-pos.y)*(1-exp(-dt*18));
       pet.stride+=speed*dt*7
     }else if(follow&&dist>8&&!jumping&&!liquid(p.x,p.z)){
       // Catch up on solid ground behind the player when a channel cuts the route.
       const bx=p.x+1.8*sin(yaw),bz=p.z+1.8*cos(yaw),ix=floor(bx),iz=floor(bz),iy=floor(p.y);
       if(get(ix,iy-1,iz)&&!get(ix,iy,iz))pos.set(bx,iy,bz)
     }
     contact(pos,.91);
     const desired=curious||pet.stroke?atan2(pos.x-p.x,pos.z-p.z):a,d=desired-root.rotation.y;
     root.rotation.y+=atan2(sin(d),cos(d))*(1-exp(-dt*8));
     const lean=sin(PI*pet.stroke),slow=api.reduced?.21:1;
     head.rotation.x+=((curious?.29:.067*sin(t*2.8+i))-head.rotation.x)*(1-exp(-dt*8));
     head.rotation.z=lean*.35*slow;
     head.position.z=-.256-.091*lean*slow;
     tail.rotation.x=-.4-.423*lean*slow;
     tail.rotation.y=sin(t*(curious?11:4)+i)*(.32+lean*.39)*slow;
     if(collar)collar.visible=tame;
     legs.forEach((o,j)=>o.rotation.x=(j===0||j===3?1:-1)*sin(pet.stride)*min(.58,speed*.47)*(moving?1:0));
     // A companion trotting beside the player shouldn't hide the mining hint.
     const ahead=(p.x-pos.x)*sin(yaw)+(p.z-pos.z)*cos(yaw);
     if(dist<best&&Math.abs(p.y-pos.y)<2.35&&(!follow||ahead>dist*.22||pet.stroke>0)){best=dist;closest=i}
   }
   shadows.instanceMatrix.needsUpdate=true;
   if(near<2.47&&Math.abs(p.y-floorY)<3)return 'Talk to Yui';
   if(closest!==null)return !closest&&!tame?'Befriend the fox':'Pet the fox';
   return ''
 }
 function use(prompt){
   if(prompt==='Talk to Yui'){
     api.speak('Yui',fed?'“That fox stole my bed. I tried to sleep outside, but apparently there are monsters nearby.”':'“Tea is at the little house on the other side of the river. Take a springboard. I usually go in through the roof.”',fed?null:'Take the springboard',()=>{fed=true;api.gift();api.storage.setItem('km.yui.gift','yes')});
   }else if(closest!==null){
     if(!closest&&!tame){tame=true;api.discover('grove-fox','The little fox will follow you around the grove.')}
     else api.note('The fox leans into your hand.',1.7);
     pets[closest].stroke=1;api.foley('grass',.35);api.beep(786,.13)
   }
 }
 return {update,use,model:hero.root,preview(on){hero.root.visible=!on;shadows.visible=!on}}
}
