#include <metal_stdlib>
#include <metal_raytracing>
using namespace metal;
using namespace metal::raytracing;

// Mirror bounce.cpp's mapped jobs (14, 15 and 16). The CPU builds the
// charts, camera-independent bounce volume and packed material table.
struct Surface {packed_float3 p,n;};
struct Material {packed_float3 n,colour;};
struct Lamp {packed_float3 p,rgb;};
struct Config {uint room,count,spp,first; packed_float3 sun;};

struct Seeds{
 uint state;
 float unit(){
   state^=state<<13;state^=state>>17;state^=state<<5;
   return (state>>8)*(1.f/16777216);
 }
 float3 sphere(){
   float y=2*unit()-1,r=sqrt(max(0.f,1-y*y)),angle=unit()*6.2831853f;
   return float3(r*cos(angle),y,r*sin(angle));
 }
};
float3 norm(float3 a){return a*rsqrt(max(dot(a,a),1e-16f));}

bool clearPath(primitive_acceleration_structure tree,float3 p,float3 d,float distance){
 intersector<triangle_data> test;
 test.assume_geometry_type(geometry_type::triangle);
 test.accept_any_intersection(true);
 return distance<=.0004f||test.intersect(ray(p,d,.0004f,distance),tree).type==intersection_type::none;
}

float3 sampleLights(primitive_acceleration_structure tree,constant Config& job,device const Lamp* lights,
                    float3 p,float3 n,thread Seeds& rng,bool secondary){
 float3 sum=0;
 uint stride=job.room==16&&secondary?4:1;
 uint i=stride==1?0:uint(rng.unit()*stride);
 for(;i<job.count;i+=stride){
   float3 delta=float3(lights[i].p)-p+rng.sphere()*.11f;
   float3 d=norm(delta);
   float nd=dot(n,d);
   if(nd<=0)continue;
   float d2=dot(delta,delta);
   if(clearPath(tree,p,d,sqrt(d2)-.024f))sum+=float3(lights[i].rgb)*(nd/(.16f+d2));
 }
 if(job.room==14){
   for(int j=0;j<2;j++){
     float3 direction=j?norm(float3(-.392f,.635f,1)):float3(job.sun);
     float3 d=norm(direction+rng.sphere()*(j?.043f:.014f));
     if(dot(n,d)>0&&clearPath(tree,p,d,30)){
       sum+=(j?float3(4.1f,2.76f,1.64f):float3(2.43f,1.47f,.82f))*dot(n,d);
     }
   }
 }
 return sum*float(stride);
}

kernel void bake(primitive_acceleration_structure tree [[buffer(0)]],
                 device const Surface* texels [[buffer(1)]],
                 device const Material* materials [[buffer(2)]],
                 device const Lamp* lights [[buffer(3)]],
                 device packed_float3* diffuse [[buffer(4)]],
                 device packed_float3* beam [[buffer(5)]],
                 constant Config& job [[buffer(6)]],uint offset [[thread_position_in_grid]]){
 uint id=job.first+offset;
 float3 source=texels[id].p,normal=texels[id].n;
 if(dot(normal,normal)<.5f){diffuse[id]=beam[id]=float3(0);return;}
 float3 total=0;
 Seeds rng{0x13573219u+id*0x9e3779b9u};
 intersector<triangle_data> test;
 test.assume_geometry_type(geometry_type::triangle);
 for(uint i=0;i<job.spp;i++){
   float3 p=source,d=norm(rng.sphere()+normal),weight=1;
   for(uint bounce=0;bounce<(job.room==16?5u:3u);bounce++){
     auto hit=test.intersect(ray(p,d,.0004f,30.f),tree);
     if(hit.type==intersection_type::none){
       total+=weight*(job.room==14?float3(.44f,.529f,.699f):float3(.036f,.083f,.162f));
       break;
     }
     Material mat=materials[hit.primitive_id];
     float3 n=mat.n;
     if(dot(n,d)>=0)n=-n;
     p=p+d*hit.distance+n*.0025f;
     weight*=float3(mat.colour);
     total+=weight*sampleLights(tree,job,lights,p,n,rng,true);
     if(max(weight.x,max(weight.y,weight.z))<.014f)break;
     d=norm(n+rng.sphere());
   }
 }
 diffuse[id]=total/float(job.spp);
 rng.state=id*0x9e3779b9u+0x4321fedau;
 uint taps=clamp(job.spp/3,job.room==16?2u:8u,64u);
 float3 local=0;
 for(uint j=0;j<taps;j++)local+=sampleLights(tree,job,lights,source,normal,rng,false);
 beam[id]=local/float(taps);
}
