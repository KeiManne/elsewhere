import fines from './surfaces/fines.jpg';
import {regolith} from './regolith.js';
import {scatterStones} from './surveyStones.js';
import {reliefMap} from './relief.js';
import {surveyGrid} from './surveyGrid.js';
import {surveyTerrain} from './surveyTerrain.js';
import {aerostat} from './aerostat.js';
import {steamWell} from './steamWell.js';
import {solarForge} from './solarForge.js';
import {lunarPitch} from './lunarPitch.js';
import {surveyStation,instruments} from './surveyStation.js';

export function* surveyBasin(T,root,key,sun){
 const {site,goal,height,fieldY}=surveyTerrain(key);
 const grit=reliefMap(T,root,fines);
 const {geometry:g,move,ground}=yield* surveyGrid(T,height);
 const field=new T.Mesh(g,regolith(T,site,key,grit,sun));
 field.renderOrder=-5;field.receiveShadow=field.castShadow=true;field.frustumCulled=false;root.add(field);
 const {stones,obstacles,rock,move:scatter}=scatterStones(T,root,site,key,grit,ground,goal);
 function roll(x,z){
   if(move(x,z))scatter(x,z)
 }
 yield;
 const station=surveyStation(T,root,key,goal);
 yield;
 const kit=instruments(T,root,site.field.x,fieldY,site.field.z);
 const works=({luna:lunarPitch,mars:aerostat,mercury:solarForge,venus:steamWell})[key](T,kit,site,fieldY,height,sun);
 return {soil:field.material,rock,station,goal,site,ground,height,move:roll,fieldY,obstacles,stones,works}
}
