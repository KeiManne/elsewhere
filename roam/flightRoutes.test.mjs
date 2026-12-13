import test from 'node:test';
import {buildSync} from 'esbuild';
import {execFileSync} from 'node:child_process';

test('autopilot, fleet shadow and Alba lift-off return to 81 pads at both speeds',()=>{
 // Keep the fake HUD in its own process. No image data is needed for movement.
 const {outputFiles}=buildSync({
   absWorkingDir:import.meta.dirname,entryPoints:['flightRoutes.js'],platform:'node',
   bundle:true,write:false,loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}
 });
 execFileSync(process.execPath,['-'],{input:outputFiles[0].contents,stdio:['pipe','inherit','inherit']})
})
