// Apple silicon path for the offline lightmaps. Geometry, chart seams,
// filtering and bytes on disk are shared with the portable renderer.
#import <Metal/Metal.h>
#import <Foundation/Foundation.h>

static bool traceSurfaces(const vector<Sample>& samples, vector<V>& diffuse, vector<V>& beam,
                          int scene, int rays, V sun){
 using Buffer=id<MTLBuffer>;
 id<MTLDevice> gpu=MTLCreateSystemDefaultDevice();
 if(!gpu.supportsRaytracing){fprintf(stderr,"Hardware ray queries unavailable\n");return false;}
 auto error=[](NSError* e){
   fprintf(stderr,"Metal bake: %s\n",e?e.localizedDescription.UTF8String:"allocation failed");
   return false;
 };
 const char* file=getenv("EW_KERNEL");
 if(!file){fprintf(stderr,"Pass the Metal source in EW_KERNEL\n");return false;}
 NSError* e=nil;
 NSString* code=[NSString stringWithContentsOfFile:@(file) encoding:NSUTF8StringEncoding error:&e];
 if(!code)return error(e);
 MTLCompileOptions* options=[MTLCompileOptions new];
 options.mathMode=MTLMathModeSafe;
 id<MTLLibrary> library=[gpu newLibraryWithSource:code options:options error:&e];
 if(!library)return error(e);
 auto trace=[gpu newComputePipelineStateWithFunction:[library newFunctionWithName:@"bake"] error:&e];
 if(!trace)return error(e);
 auto queue=[gpu newCommandQueue];
 if(!queue)return error(nil);

 struct Config{unsigned room,count,spp,first; V sun;} config{unsigned(scene),unsigned(lamps.size()),unsigned(rays),0,sun};
 struct Material{V n,colour;};
 static_assert(sizeof(Sample)==24 && sizeof(Material)==24 && sizeof(Lamp)==24 && sizeof(Config)==28);
 auto allocate=[&](size_t bytes){
    return [gpu newBufferWithLength:max<size_t>(16,bytes) options:MTLResourceStorageModeShared];
 };
 auto vertices=allocate(mesh.size()*3*sizeof(V)),paint=allocate(mesh.size()*sizeof(Material));
 auto light=allocate(lamps.size()*sizeof(Lamp)),surfaces=allocate(samples.size()*sizeof(Sample));
 auto indirect=allocate(samples.size()*sizeof(V)),direct=allocate(samples.size()*sizeof(V));
 if(!vertices||!paint||!light||!surfaces||!indirect||!direct)return error(nil);
 auto* p=(V*)vertices.contents;
 auto* m=(Material*)paint.contents;
 for(const auto& tri:mesh){
   *p++=tri.p;*p++=tri.p+tri.u;*p++=tri.p+tri.v;
   *m++={tri.normal,tri.colour};
 }
 if(!lamps.empty())memcpy(light.contents,lamps.data(),lamps.size()*sizeof(Lamp));
 memcpy(surfaces.contents,samples.data(),samples.size()*sizeof(Sample));
 auto geo=[MTLAccelerationStructureTriangleGeometryDescriptor descriptor];
 geo.vertexBuffer=vertices;geo.vertexStride=sizeof(V);
 geo.vertexFormat=MTLAttributeFormatFloat3;
 geo.triangleCount=mesh.size();geo.opaque=YES;
 auto shape=[MTLPrimitiveAccelerationStructureDescriptor descriptor];
 shape.geometryDescriptors=@[geo];
 auto bytes=[gpu accelerationStructureSizesWithDescriptor:shape];
 auto tree=[gpu newAccelerationStructureWithSize:bytes.accelerationStructureSize];
 auto temp=[gpu newBufferWithLength:bytes.buildScratchBufferSize options:MTLResourceStorageModePrivate];
 if(!tree||!temp)return error(nil);
 auto build=[queue commandBuffer];
 auto encoder=[build accelerationStructureCommandEncoder];
 [encoder buildAccelerationStructure:tree descriptor:shape scratchBuffer:temp scratchBufferOffset:0];
 [encoder endEncoding];[build commit];
 // Keep work submissions short, even on high ray counts. Separate command
 // buffers let other apps schedule a frame between stripes of the atlas.
 const unsigned stripe=clamp<unsigned>((1<<22)/rays,2048,262144);
 id<MTLCommandBuffer> previous=build;
 for(size_t first=0;first<samples.size();first+=stripe){
   @autoreleasepool{
     auto cmd=[queue commandBuffer];
     auto task=[cmd computeCommandEncoder];
     config.first=unsigned(first);
     [task setComputePipelineState:trace];
     [task setAccelerationStructure:tree atBufferIndex:0];
     [task setBuffer:surfaces offset:0 atIndex:1];[task setBuffer:paint offset:0 atIndex:2];
     [task setBuffer:light offset:0 atIndex:3];[task setBuffer:indirect offset:0 atIndex:4];
     [task setBuffer:direct offset:0 atIndex:5];[task setBytes:&config length:sizeof(config) atIndex:6];
     [task dispatchThreads:MTLSizeMake(min<size_t>(stripe,samples.size()-first),1,1)
       threadsPerThreadgroup:MTLSizeMake(trace.threadExecutionWidth*2,1,1)];
     [task endEncoding];[cmd commit];
     [previous waitUntilCompleted];if(previous.status!=MTLCommandBufferStatusCompleted)return error(previous.error);
     previous=cmd;
   }
 }
 [previous waitUntilCompleted];if(previous.status!=MTLCommandBufferStatusCompleted)return error(previous.error);
 memcpy(diffuse.data(),indirect.contents,diffuse.size()*sizeof(V));
 memcpy(beam.data(),direct.contents,beam.size()*sizeof(V));
 fprintf(stderr,"%s, %d paths per texel\n",gpu.name.UTF8String,rays);
 return true;
}
