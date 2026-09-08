import {CITY} from './cityData';

export type Footprint={x:number;z:number;w:number;d:number;h:number};
export const LANDMARK_FOOTPRINTS:Footprint[]=[{x:-13,z:5,w:5,d:5,h:42},{x:11,z:-5,w:5,d:5,h:34},{x:4,z:40,w:7,d:7,h:51}];
export function isInsideCity(x:number,z:number){return x>=-27&&x<=27&&z>=-45&&z<=45;}
export function isWalkable(x:number,z:number,buildings:Footprint[]=LANDMARK_FOOTPRINTS){if(!isInsideCity(x,z))return false;return !buildings.some(b=>Math.abs(x-b.x)<b.w/2+.45&&Math.abs(z-b.z)<b.d/2+.45&&b.h>2);}
export function moveOnGrid(pos:{x:number;z:number},dx:number,dz:number,buildings?:Footprint[]){const nx=pos.x+dx,nz=pos.z+dz;return isWalkable(nx,nz,buildings)?{x:nx,z:nz}:{x:pos.x,z:pos.z};}
export function landmarkSpawn(id:string){const spawns:Record<string,[number,number]>={'central-park':[0,-14],empire:[-18,5],chrysler:[17,-5],wtc:[-5,40],brooklyn:[18,43],hudson:[-25,8]};const [x,z]=spawns[id]??[0,38];return {x,z};}
export const STREET_GRID={x:[-24,-16,-8,0,8,16,24],z:[-40,-32,-24,-16,-8,0,8,16,24,32,40]};
