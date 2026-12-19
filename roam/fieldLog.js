const finds={
 luna:['Oval scorecard','Play a ball at Tranquillity Oval.',
   '<rect x="9" y="7" width="46" height="50" rx="4"/><path d="M9 21h46M19 14h26M26 21v36M9 32h46M9 44h46"/><path stroke="#f8bb70" d="M16 25v4m4-4v4m-6 9h9M31 28h16m-16 9h11m-11 13h8"/>'],
 mars:['Flight recorder','Bring back the wind farm’s weather recorder.',
   '<path d="M9 26l14-10 33 4v23L42 54 9 50zm0 0 33 5 14-11M42 31v23M14 23l1-13m32 20v18m5-22v18"/><path fill="#e67338" stroke="none" d="M10 34l31 5v7l-31-4z"/><path d="M18 31l14 2m-15 6 1-2 2 3 2-4 2 4 2-2 2 1"/>'],
 mercury:['Mercury ingot','Pour an ingot at the solar furnace.',
   '<path stroke="#f4be61" fill="#7a451e" d="M5 36l12-19 31-4 9 9 3 16-33 13L4 45z"/><path fill="#e49c48" d="M5 36l12-19 14 9-4 25L4 45z"/><path fill="#ffda88" d="M17 17l31-4 9 9-26 5z"/><path d="M37 33l15-6m-14 11 13-5M11 38l6-13"/>'],
 venus:['Venus cloud vial','Ride the steam through the sampler.',
   '<path d="M25 15h14v8l8 7v22a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V30l8-7z"/><rect x="22" y="7" width="20" height="9" rx="2" fill="#b97331"/><path stroke="#ffce79" d="M22 44c-4-4 2-11 6-8 2-7 11-6 11 2 7-1 7 7 3 7H22m4 5h12M27 11h9M21 32l7-6"/>']
};

export function fieldRecord(key,api){
 const trip=finds[key];
 if(!trip)return '';
 if(!api.has('sol-field-'+key))return trip[1];
 if(key==='luna'){
   const best=Number(api.storage.getItem('km.sol.oval.v1'));
   return best>0&&best<=999?'Your best shot carried '+best+' metres.':'First run on the board at Tranquillity Oval.'
 }
 if(key==='mars')return 'Two years of wind readings, recovered in flight.';
 if(key==='mercury')return 'Forged with twelve mirrors in Caloris Basin.';
 return 'One small cloud, bottled 24 metres above the vent.'
}

export function fieldItems(api){
 const items=[];
 for(const [key,[name,,drawing]] of Object.entries(finds)){
   const id='sol-field-'+key;
   if(!api.has(id))continue;
   const art='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+drawing+'</svg>';
   items.push({id,name,art,description:fieldRecord(key,api)})
 }
 return items
}
