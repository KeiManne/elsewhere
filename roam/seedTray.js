const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));

// Withdraw the whole packet past the lip of the worktop before the leaf
// can rise. A single travel parameter lets the player reverse at any point.
export function seedTray(slide){
 const travel=ease(slide/.65);
 const lift=ease((slide-.64)/.36);
 const z=78.955-.923*travel;
 const pitch=1.29*lift;
 return {z,pitch}
}
