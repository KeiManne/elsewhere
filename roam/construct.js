// The offline lighting tools, startup and immediate crossings use the same
// geometry, in the same order, as a scene built across several frames.
export function buildNow(build){
 let step;
 do{step=build.next()}while(!step.done);
 return step.value
}
