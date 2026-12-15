// One leaf seen from the pavement and from the stairs. +Z faces the street.
export const pivot=1.237, swing=1.41, setback=4.04;
export function clubDoor(side,box,bronze,wine){
 const centre=-side*.614;
 for(const offset of [-1,1]){
   box(centre+.548*offset,1.384,0,.13,2.733,.124,0x602029);
   box(centre+.481*offset,1.659,.061,.042,1.752,.052,bronze);
   box(centre+.59*offset,1.376,.068,.02,2.68,.027,0x9b5a3c)
 }
 for(const [y,h,edge] of [[.418,.799,.807],[2.637,.229,2.522]]){
   box(centre,y,0,1.018,h,.12,wine);
   box(centre,edge,.069,.987,.056,.052,bronze)
 }
 box(centre,.141,.075,1.15,.188,.044,bronze);
 box(centre,1.982,.036,1.08,.053,.068,bronze);
 for(const y of [.197,.593])box(centre,y,.077,.932,.061,.048,bronze);
 const grip=-side*1.129;
 for(const y of [.918,1.51])box(grip,y,.099,.054,.055,.129,bronze);
 box(grip,1.216,.15,.051,.704,.054,bronze);
 box(grip,1.216,-.066,.099,.566,.017,bronze);
 for(const y of [.977,1.455])box(grip,y,-.076,.009,.009,.005,0x361a1a);
 return centre
}
