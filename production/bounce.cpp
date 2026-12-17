// Offline diffuse path tracing for Elsewhere. Bake the floor in texture space
// and the remaining indirect light in a volume. No native code runs in-game.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <thread>
#include <vector>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V b) const { return {x+b.x,y+b.y,z+b.z}; }
 V operator-(V b) const { return {x-b.x,y-b.y,z-b.z}; }
 V operator*(V b) const { return {x*b.x,y*b.y,z*b.z}; }
 V operator*(float k) const { return {x*k,y*k,z*k}; }
 float axis(int d) const {return d==0?x:d==1?y:z;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1.f/sqrtf(max(1.e-16f,dot(a,a))));}
V low(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V high(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Face{V a,b,c,paint;};
struct Triangle{V p,u,v,colour,normal,centre;};
struct Node{
 V lo{1e5f,1e5f,1e5f},hi{-1e5f,-1e5f,-1e5f};
 int left=0,right=0,first=0,count=0;
};
vector<Triangle> mesh;
vector<Node> tree;
int split(int first,int end){
 Node n;
 for(int i=first;i<end;i++){
   const auto &t=mesh[i];
   for(V p:{t.p,t.p+t.u,t.p+t.v}){n.lo=low(n.lo,p);n.hi=high(n.hi,p);}
 }
 int at=tree.size();tree.emplace_back();
 if(end-first<=6){n.first=first;n.count=end-first;}
 else{
   V size=n.hi-n.lo;
   int axis=size.x>size.y?0:1;
   if(size.z>size.axis(axis))axis=2;
   int mid=(first+end)/2;
   nth_element(mesh.begin()+first,mesh.begin()+mid,mesh.begin()+end,[=](const Triangle& a,const Triangle& b){return a.centre.axis(axis)<b.centre.axis(axis);});
   n.left=split(first,mid);n.right=split(mid,end);
 }
 tree[at]=n;return at;
}
struct Ray{
 V o,d,inv;
 float span;
 const Triangle* hit=nullptr;
 Ray(V a,V b,float len=30):o(a),d(b),inv{1/(b.x+1e-16f),1/(b.y+1e-16f),1/(b.z+1e-16f)},span(len){}
 void trace(int i=0,bool any=false,bool floorOnly=false){
   const auto& node=tree[i];
   V a=(node.lo-o)*inv,b=(node.hi-o)*inv,l=low(a,b),h=high(a,b);
   if(max(max(l.x,l.y),max(l.z,0.f))>min(min(h.x,h.y),min(h.z,span)))return;
   if(!node.count){trace(node.left,any,floorOnly);if(!any||!hit)trace(node.right,any,floorOnly);return;}
   for(int j=node.first;j<node.first+node.count;j++){
     const auto& tri=mesh[j];
     if(floorOnly&&tri.colour.x>=0)continue;
     V h=cross(d,tri.v),s=o-tri.p;
     float det=dot(tri.u,h);
     if(fabsf(det)<1e-9f)continue;
     float u=dot(s,h)/det;
     if(u<0||u>1)continue;
     V q=cross(s,tri.u);float v=dot(d,q)/det;
     if(v<0||v+u>1)continue;
     float t=dot(tri.v,q)/det;
     if(t>.0004f&&t<span){hit=&tri;span=t;if(any)return;}
   }
 }
};
struct Seeds{
 uint32_t state;
 float unit(){state^=state<<13;state^=state>>17;state^=state<<5;return (state>>8)*(1.f/16777216);}
 V sphere(){
   float y=2*unit()-1,r=sqrtf(max(0.f,1-y*y)),a=unit()*6.2831853f;
   return {r*cosf(a),y,r*sinf(a)};
 }
};
struct Lamp{V p,rgb;};
vector<Lamp> lamps;
struct Sample{V p,n;};
#ifdef EW_METAL
#include "bounce-metal.h"
#endif
// 8 landscape, 9 hangar, 10 hold, 11 bridge, 12 crew quarters, 13 sea road, 14 studio.
// 1 home, 2 Volga, 3 Afterglow, 4 the vault, 5 Red Steps, 6 Saltwell, 7 Sunport.
int windowLight;
V sun;
float visibleSun(V p,int id){
 Seeds rng{0x21436587u+uint32_t(id)*0x9e3779b9u};
 int visible=0;
 for(int ray=0;ray<32;ray++){
   Ray shadow(p,norm(sun+rng.sphere()*.016f));
   shadow.trace(0,true);
   if(!shadow.hit)visible++;
 }
 return visible/32.f;
}
// Next-event estimation after the first hit only. Direct light and specular
// highlights stay live. The day map fades as the player collects the letter.
V direct(V p,V n,Seeds& rng,bool secondary=false){
 V sum{};
 // Chiefs has a separate bulb behind every bay. On an indirect ray,
 // take a different quarter of the lamps and compensate its weight.
 int stride=windowLight==16&&secondary?4:1;
 for(size_t i=stride==1?0:int(rng.unit()*stride)%stride;i<lamps.size();i+=stride){
   const auto& light=lamps[i];
   V delta=light.p-p+rng.sphere()*.11f;
   V d=norm(delta);
   float nd=dot(n,d);
   if(nd<=0)continue;
   float d2=dot(delta,delta);
   Ray shadow(p,d,sqrtf(d2)-.024f);shadow.trace(0,true);
   if(!shadow.hit)sum=sum+light.rgb*(nd/(.16f+d2));
 }
 if(windowLight==15||windowLight==16)return sum*float(stride);
 if(windowLight==14){
   // Low sun through the high windows, softer light from the ocean.
   for(auto l:{Lamp{sun,{2.43f,1.47f,.82f}},Lamp{norm({-.392f,.635f,1}),{4.1f,2.76f,1.64f}}}){
     V d=norm(l.p+rng.sphere()*(l.p.y<.3f?.014f:.043f));
     if(dot(n,d)<=0)continue;
     Ray beam(p,d);beam.trace(0,true);
     if(!beam.hit)sum=sum+l.rgb*dot(n,d);
   }
   return sum;
 }
 if(windowLight&&windowLight!=10){
   V d=norm(sun+rng.sphere()*.014f);
   if(dot(n,d)>0){
     float reach=30;
     V beam{1.72f,1.11f,.62f};
     if(windowLight>=5&&windowLight<=7)beam=V{3.94f,2.83f,1.78f};
     if(windowLight>=9){reach=112;beam=V{4.32f,4.83f,5.76f};}
     if(windowLight==12)beam=V{4.9f,5.43f,6.2f};
     if(windowLight==13)beam=V{1.67f,1.23f,.73f};
     if(windowLight==4){
       // Match pane() in linerVault.js. Test visibility up to the reveal,
       // since the emissive window behind the plaster is a projected light.
       V w=p+d*((54.f-p.z)/d.z);
       float rib=(w.x+13.8f)*.57f;
       if(p.z>=52.85f||fabsf(w.x+13.8f)>4.05f||fabsf(w.y-11.82f)>.98f||
          fabsf(w.y-11.72f)<.053f||fabsf(rib-floorf(rib)-.5f)<.108f)return sum;
       reach=(52.85f-p.z)/d.z;
       beam={2.85f,2.13f,1.21f};
     }
     Ray shadow(p,d,reach);shadow.trace(0,true);
     if(!shadow.hit)sum=sum+beam*dot(n,d);
   }
 }
 return sum;
}
// A reflected view keeps the first hit distance so a moving pot or a
// bottle reflects the nearby wall from its own position.
constexpr int panoW=128,panoH=64;
V radiance(V source,bool floor,int samples,int id,float &sky,bool panorama=false,V normal={0,1,0}){
 int open=0;
 Seeds rng{0x13573219u+uint32_t(id)*0x9e3779b9u};
 V total{};
 for(int i=0;i<samples;i++){
   V d=rng.sphere(),p=source,weight{1,1,1};
   if(panorama){
     float lon=((id%panoW+rng.unit())/panoW-.5f)*6.2831853f;
     float lat=((id/panoW+rng.unit())/panoH-.5f)*3.14159265f;
     d={cosf(lon)*cosf(lat),sinf(lat),sinf(lon)*cosf(lat)};
   }else if(floor)d=norm(d+normal);
   for(int bounce=0;bounce<(windowLight==16?5:3);bounce++){
     Ray path(p,d);path.trace();
     if(panorama&&!bounce){
       sky+=min(1.f,path.span/24.f);
       for(auto& lamp:lamps){
         V to=lamp.p-source;
         float along=dot(to,d);
         if(along<=0||along>=path.span)continue;
         V offset=to-d*along;
         float core=max(0.f,1.f-dot(offset,offset)/.034f);
         total=total+lamp.rgb*(core*core*7.f);
       }
       if(!path.hit&&windowLight>=5&&windowLight<=7){
         const float horizon=powf(1.f-fabsf(d.y),5.f);
         total=total+V{.57f,.73f,.98f}+V{1.08f,.59f,.17f}*horizon;
         break;
       }
     }
     if(!path.hit){
       if(!bounce)open++;
       if(windowLight==14)total=total+weight*V{.44f,.529f,.699f};
       else total=total+weight*(windowLight==1?V{.23f,.21f,.195f}:V{.036f,.083f,.162f});
       break;
     }
     const auto& hit=*path.hit;
     V n=dot(hit.normal,d)<0?hit.normal:hit.normal*(-1);
     p=p+d*path.span+n*.0025f;
     weight=weight*hit.colour;
     total=total+weight*direct(p,n,rng,true);
     if(max(weight.x,max(weight.y,weight.z))<.014f)break;
     d=norm(n+rng.sphere());
   }
 }
 sky=panorama?sky/samples:float(open)/samples;
 return total*(1.f/samples);
}
// Offline sunlight and shelter for Sirocco. The surface is the rendered
// triangle, including the warp at the crest. Sample the sun disc and the
// visible sky separately. Moving objects still use the local shadow map.
int landscape(int side,int samples,V direction,float extent){
 const int count=side*side;
 vector<unsigned char> pixels(count*3);
 atomic<int> task{0};
 vector<thread> workers;
 for(int t=0;t<6;t++)workers.emplace_back([&]{
   for(;;){
     int i=task++;if(i>=count)break;
     float x=((i%side+.5f)/side-.5f)*extent,z=(.5f-(i/side+.5f)/side)*extent;
     V eye{x,128,z};
     Ray base(eye,{0,-1,0},256);
     base.trace(0,false,true);
     if(!base.hit){pixels[3*i]=pixels[3*i+1]=255;continue;}
     V n=base.hit->normal;
     if(n.y<0)n=n*-1;
     V p=eye+base.d*base.span+n*.045f;
     Seeds rng{0x519e3779u+i*0x73b94129u};
     float beam=0,occlusion=0,reflected=0;
     for(int j=0;j<samples;j++){
       Ray r(p,norm(direction+rng.sphere()*.0092f),288);
       r.trace(0,true);
       beam+=r.hit?0:1;
       Ray near(p,norm(n+rng.sphere()),32);
       near.trace();
       if(near.hit){
         occlusion+=1/(1+.133f*near.span*near.span);
         V sideNormal=near.hit->normal;
         if(dot(sideNormal,near.d)>0)sideNormal=sideNormal*-1;
         float cosine=dot(direction,sideNormal);
         if(cosine>0){
           Ray back(p+near.d*near.span+sideNormal*.043f,direction,223);
           back.trace(0,true);
           if(!back.hit)reflected+=cosine*(near.hit->colour.x<0?.78f:.44f);
         }
       }
     }
     pixels[i*3]=lroundf(beam*255/samples);
     pixels[i*3+1]=lroundf(255*(1-occlusion/samples));
     pixels[i*3+2]=lroundf(reflected*255/samples);
   }
 });
 for(auto& w:workers)w.join();
 fprintf(stderr,"%zu triangles, %d daylight texels at %d samples\n",mesh.size(),count,samples);
 return fwrite(pixels.data(),1,pixels.size(),stdout)==pixels.size()?0:4;
}
int main(int argc,char** argv){
 if(argc!=3&&argc!=6)return 1;
 V eye{};bool panorama=argc==6;
 if(panorama)eye={strtof(argv[3],nullptr),strtof(argv[4],nullptr),strtof(argv[5],nullptr)};
 windowLight=atoi(argv[1]);int rays=atoi(argv[2]);if(rays<1)return 1;
 sun=windowLight==4?norm(V{-.38f,.617f,1}):windowLight==3?V{-.879f,.324f,-.416f}:windowLight==2?V{-.267f,.258f,-.951f}:V{-.429f,.268f,-.86f};
 if(windowLight==5||windowLight==7)sun=norm(V{-38,12,-65});
 if(windowLight==6)sun=norm(V{38,12,65});
 if(windowLight>=9)sun=norm(V{-16,22,-62});
 if(windowLight==12)sun=norm(V{57,14,16});
 V size,origin;int count;
 if(!fread(&origin,sizeof(V),1,stdin)||!fread(&size,sizeof(V),1,stdin)||!fread(&count,sizeof(int),1,stdin)||count<0||count>64)return 2;
 lamps.resize(count);
 if(fread(lamps.data(),sizeof(Lamp),count,stdin)!=size_t(count))return 2;
 // The sea road bends and banks. The producer supplies the surface point
 // and inward normal of each texel instead of an axis-aligned room box.
 vector<Sample> surface;
 const bool mapped=windowLight==14||windowLight==15||(windowLight==16&&!panorama);
 if(windowLight==13||mapped){
   int pixels=int(size.x)*int(size.y);if(pixels<=0||pixels>(windowLight==16?4194304:1048576)||panorama)return 2;
   surface.resize(pixels);sun=norm(origin);
   if(fread(surface.data(),sizeof(Sample),pixels,stdin)!=surface.size())return 2;
 }
 Face f;
 while(fread(&f,sizeof(f),1,stdin)){
   V u=f.b-f.a,v=f.c-f.a;
   mesh.push_back({f.a,u,v,f.paint,norm(cross(u,v)),(f.a+f.b+f.c)*(1.f/3)});
 }
 if(mesh.empty())return 3;
 constexpr int M=96,H=8,N=16,texels=M*M,baked=texels+H*N*N;
 int total=surface.empty()?baked+(panorama?panoW*panoH:0):int(surface.size());
 vector<unsigned char> pixels(total*4);
 vector<V> diffuse(mapped?total:0),beam(diffuse.size());
#ifdef EW_METAL
 if(mapped){
   @autoreleasepool {
     if(!traceSurfaces(surface,diffuse,beam,windowLight,rays,sun))return 5;
   }
 }else
#endif
 {
  split(0,mesh.size());
  if(windowLight==8)return landscape(clamp(int(size.x),64,4096),rays,norm(origin),size.y>0?size.y:704.f);
  atomic<int> task{0};vector<thread> workers;
  for(int t=0;t<6;t++)workers.emplace_back([&]{
    for(;;){
      int i=task++;if(i>=total)break;
      if(!surface.empty()){
        auto sample=surface[i];float sky;
        if(mapped&&dot(sample.n,sample.n)<.5f)continue;
        V c=radiance(sample.p,true,rays,i,sky,false,sample.n);
        if(mapped){
          Seeds rng{uint32_t(i)*0x9e3779b9u+0x4321feda};
          V local{};
          int taps=clamp(rays/3,windowLight==16?2:8,64);
          for(int j=0;j<taps;j++)local=local+direct(sample.p,sample.n,rng);
          diffuse[i]=c;beam[i]=local*(1.f/taps);continue;
        }
        for(int k=0;k<3;k++)pixels[i*4+k]=lroundf(255*sqrtf(clamp(c.axis(k),0.f,1.f)));
        float sunlit=i<int(size.x*size.z)?visibleSun(sample.p,i):sky;
        pixels[i*4+3]=lroundf(255*sunlit);continue;
      }
      if(i>=baked){
        float span=0;
        V c=radiance(eye,false,clamp(rays/3,8,96),i-baked,span,true);
        for(int k=0;k<3;k++)pixels[i*4+k]=lroundf(255*sqrtf(clamp(c.axis(k)/6.f,0.f,1.f)));
        pixels[i*4+3]=lroundf(255*sqrtf(span));
        continue;
      }
      int j=i-texels;
      bool floor=j<0;
      V uv=floor?V{(i%M+.5f)/M,(windowLight>=5?.064f:.012f)/size.y,(i/M+.5f)/M}:V{(j%N+.5f)/N,(j/N%H+.5f)/H,(j/N/H+.5f)/N};
      float sky=0;
      V c=radiance(origin+size*uv,floor,floor?rays:2*rays,i,sky);
      for(int k=0;k<3;k++)pixels[i*4+k]=lroundf(255*sqrtf(clamp(c.axis(k),0.f,1.f)));
      // Courtyards need the fraction of visible sky under the awning.
      // The two shopfronts instead need a shadow mask for the window.
      float exposure=(windowLight==2||windowLight==3||windowLight==9||windowLight==11||windowLight==12)?visibleSun(origin+size*uv,i):windowLight>=5?sky:1.f;
      pixels[i*4+3]=lroundf(255*exposure);
    }
  });
  for(auto& w:workers)w.join();
 }
 // Smooth only indirect irradiance inside a patch. Preserve the slats
 // of direct light on the table and contact shadows at the wall.
 if(mapped){
   int width=int(size.x);
   for(int i=0;i<total;i++){
     auto sample=surface[i];if(dot(sample.n,sample.n)<.5f)continue;
     V indirect{};float mass=0;
     for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){
       int j=i+y*width+x;
       if(j<0||j>=total||dot(sample.n,surface[j].n)<.99f)continue;
       auto d=sample.p-surface[j].p;
       if(dot(d,d)>.034f||fabsf(dot(d,sample.n))>.003f)continue;
       float w=expf(-.22f*(x*x+y*y))/(1.f+6.f*fabsf(diffuse[j].y-diffuse[i].y));
       indirect=indirect+diffuse[j]*w;mass+=w;
     }
     auto tint=beam[i]+indirect*(1.f/mass);
     for(int k=0;k<3;k++)pixels[i*4+k]=lroundf(255*sqrtf(clamp(tint.axis(k)*.2f,0.f,1.f)));
     pixels[i*4+3]=255;
   }
 }
 if(!surface.empty())fprintf(stderr,"%zu triangles, %zu curved texels\n",mesh.size(),surface.size());
 else fprintf(stderr,"%zu triangles, %d floor texels, %d probes\n",mesh.size(),texels,baked-texels);
 return fwrite(pixels.data(),1,pixels.size(),stdout)==pixels.size()?0:4;
}
