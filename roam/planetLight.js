// Let the weather drift independently of the ground. The two cloud
// shells have their own parallax and cast shadows towards the night side.
export const planetLight=`
vec2 tangent(vec3 n,vec3 v){
  vec3 east=normalize(vec3(-n.z,.00001,n.x));
  vec3 north=cross(east,n);
  return vec2(dot(v,east)/max(.114,length(n.xz)),dot(v,north)*2.)/(2.*pi);
}
vec2 ordinate(vec2 v){return vec2(fract(v.x),1.-clamp(v.y,.001,.999));}
float humidity(vec2 p){
  float cloud=largeMap(p,1024.,0.).r;
  if(detail>0.)cloud=mix(cloud,texture2D(weather,ordinate(p)).g,detail);
  return cloud;
}
vec3 home(vec2 uv,vec3 n,vec3 eye,vec3 sun,float d){
  float light=dot(n,sun),view=max(0.,dot(n,eye));
  float close=1.-smoothstep(1.24,4.73,d);
  vec3 base=largeMap(uv,0.,0.);
  float coast=1.-smoothstep(.044,.152,base.b-base.r);
  float city=largeMap(uv,1024.,0.).b;
  if(detail>0.){
    vec3 local=texture2D(weather,ordinate(uv)).rgb;
    float a=dot(base,vec3(.24,.61,.15));
    base+=vec3(clamp((local.r-a)*detail,-.105,.16));
    city=mix(city,local.b,detail);
  }
  vec2 texel=uv*vec2(6144.,3072.);
  float relief=(noise(texel)+.44*noise(texel*3.7)-.72)*close;
  float clouds=0.,depth=0.;
  // Height above the ground at the intersection with a shell. Remains
  // finite at grazing angles, unlike the usual height / cosine estimate.
  float path=sqrt(.012+view*view)-view;
  vec2 wind=vec2(clock*.00017,0.);
  vec2 e=tangent(n,eye),s=tangent(n,sun);
  vec2 drift=uv+wind+e*path;
  vec2 eddy=(vec2(noise(drift*147.),noise(drift*299.+5.7))-.5)*.0023;
  float low=humidity(drift+eddy);
  float high=humidity(uv+1.62*wind+e*path*1.54+eddy*.7);
  float bright=humidity(drift+eddy+s*.0026);
  float cover=clamp(low*.91+.092*relief,0.,1.);
  float wisps=.6*noise(drift*vec2(2948.,3415.))+.4*noise(drift*vec2(8104.,2741.));
  clouds=smoothstep(.044,.854,cover+low*(wisps-.46)*.53)+.3*smoothstep(.16,.82,high);
  depth=clamp((low-bright)*.92,-.43,.38);
  float shadow=humidity(uv+wind+s*(sqrt(.012+light*light)-light)+eddy);
  float sea=1.-coast;
  float glint=pow(max(0.,dot(reflect(-sun,n),eye)),97.);
  vec3 ocean=mix(vec3(.032,.099,.184),vec3(.081,.29,.415),smoothstep(.09,.32,base.g-base.r));
  base=mix(base*vec3(1.12,1.045,.943)+relief*.093,ocean,sea*.754);
  base+=vec3(1.09,.879,.537)*sea*glint*(.912+.31*relief);
  base*=1.-.65*shadow;
  vec3 coverTint=mix(vec3(.48,.61,.806),vec3(1.08,1.065,1.039),clamp(.47+depth+low*.5,0.,1.));
  float density=clamp(clouds*.986,0.,1.);
  float turn=smoothstep(-.162,.092,light),day=sqrt(max(0.,light));
  vec3 sky=vec3(.102,.397,.844);
  vec3 land=base*(vec3(.079,.109,.167)+day*vec3(1.28,1.16,1.062));
  float solar=pow(max(0.,1.-abs(light+.039)),15.);
  vec3 amber=vec3(1.,.438,.108);
  float terminator=clamp(.033+.32*turn+.027*relief,0.,1.);
  vec3 vapour=coverTint*(vec3(.041,.073,.122)+vec3(day*.865+terminator));
  vapour+=amber*solar*.46;
  // Retain connected lights along small towns and coast roads. The
  // pinpricks become a glow when they go behind the first cloud layer.
  float lamps=pow(max(0.,city-.042),1.46);
  float windows=1.+close*.47*(noise(texel*1.95)-.5);
  float night=1.-smoothstep(-.146,.038,light);
  vec3 lights=vec3(1.89,1.119,.454)*night*lamps;
  // From orbit the night plate is a single glow. Low down, resolve it
  // into neighbourhoods, curved arterial roads and rows of street lamps.
  float lowPass=1.-smoothstep(.015,.139,(d-1.)/max(.1,view));
  if(lowPass>0.&&night*lamps>.0004){
    vec2 p=mat2(.934,.357,-.357,.934)*texel;
    float blocks=noise(p*.41);
    vec2 district=mat2(.817,-.576,.576,.817)*p;
    vec2 plan=mix(p,district,step(.48,blocks));
    plan+=vec2(noise(p*.73),noise(p*.53+16.1))*.095;
    vec2 grid=plan*vec2(5.4,7.9);
    vec2 lane=abs(fract(grid)-.5);
    float streets=1.-smoothstep(.017,.13,min(lane.x,lane.y));
    vec2 route=p*vec2(.178,.304)+vec2(.32,.48)*noise(p*.31)+.075*noise(p*.811+8.1);
    vec2 road=abs(fract(route)-.5);
    float litRoad=1.-smoothstep(.001,.008,min(road.x,road.y));
    float ring=abs(noise(p*.237+9.3)-.516);
    float junction=1.-smoothstep(.0009,.005,ring);
    float suburb=smoothstep(.21,.77,noise(p*.91)+.51*noise(district*1.87)-.107);
    float glimmer=hash(floor(grid*3.));
    float lampsAlong=streets*suburb*(.31+2.34*glimmer);
    float traffic=(litRoad+.96*junction)*(.43+suburb*1.79)*(1.3+glimmer);
    vec3 windowsBelow=vec3(.098+.66*suburb+glimmer*.39)+vec3(1.,.9,.7)*lampsAlong+vec3(.9,1.18,1.69)*traffic;
    lights*=mix(vec3(1.),windowsBelow,lowPass);
  }
  land+=lights*windows;
  vec3 col=mix(land,vapour+.26*lights,density);
  float limb=pow(1.-view,2.81);
  col=mix(col,sky,.262*limb*turn);
  col+=sky*(.045+.21*limb+.068*close)*(.125+.875*turn);
  col+=amber*solar*(.13+.51*limb);
  return col;
}
vec2 lips(vec2 site){
  vec2 cell=floor(site);
  float size=hash(cell+11.2);
  vec2 v=fract(site)-.5+.53*(vec2(hash(cell),hash(cell+42.73))-.5);
  float r=length(v),d=r/(.054+.129*size*size);
  float slope=.43*smoothstep(.03,.84,d)*(1.-smoothstep(.78,1.02,d))
             -.31*smoothstep(.94,1.11,d)*(1.-smoothstep(1.12,1.34,d));
  return slope*v/max(.0001,r)*smoothstep(.032,.39,size);
}
vec3 vacuum(vec2 uv,vec3 n,vec3 eye,vec3 sun,float d,bool luna){
  vec2 st=vec2(uv.x,1.-uv.y),dx=vec2(.000977,0.),dy=vec2(0.,.00195);
  vec3 colour;
  vec2 slope;
  vec2 site=uv*vec2(206.,103.);
  if(luna){
    vec3 paint=texture2D(moon,st).rgb;
    colour=paint*vec3(1.325,1.32,1.34);
    slope=vec2(texture2D(altimeter,st+dx).r-texture2D(altimeter,st-dx).r,
               texture2D(altimeter,st+dy).r-texture2D(altimeter,st-dy).r)*2.36;
  }else{
    colour=smallMap(uv,0.,1024.)*vec3(1.13,1.,.93);
    slope=(vec2(noise(site*.615),noise(site*.623+3.31))-.5)*.24;
  }
  float close=1.-smoothstep(1.22,4.134,d);
  float dust=noise(site*7.2)+.49*noise(site*21.54)-.745;
  vec3 east=normalize(vec3(-n.z,.00001,n.x)),north=cross(east,n);
  site+=vec2(dust,noise(site*12.)-.5)*.055;
  if(close>.01)slope+=close*(lips(site)+.76*lips(site*2.39)+.534*lips(site*6.31)+.168*vec2(dust,noise(site*3.4)-.5));
  vec3 rock=normalize(n-east*slope.x-north*slope.y);
  float incidence=dot(n,sun);
  float facing=smoothstep(-.04,.03,incidence);
  float daylight=sqrt(max(0.,dot(rock,sun)))*facing;
  colour*=1.+close*dust*.31;
  vec3 shade=luna?vec3(.102,.145,.21):vec3(.077,.057,.05);
  float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  return colour*(shade+daylight*(.972+.264*rim))+.044*rim*(.4+.6*facing);
}
`;
