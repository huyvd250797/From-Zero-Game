import {maritimeReport} from './maritime.js';
import {tide,waterMode,flag} from './coastal-water.js';
import {WORLD,CORE_SIZE,regionalDistricts,regionalRoads,regionalSites} from './regional-world.js';
import {regionalChunkCount} from './regional-terrain.js';
import {regionalRouteCacheSize} from './regional-navigation.js';
import {regionalJourneyCacheSize,regionalRoster} from './regional-population.js';
import {districtAt,routeCacheSize} from './world.js';

export function worldReport(state,renderer,frames){
 const m=renderer.metrics||{};
 return {
  version:'4.3.0', seed:WORLD.seed,position:{...state.pos},district:districtAt(state.pos.x,state.pos.z)?.name??null,
  world:{span:WORLD.span,regionalDistricts:regionalDistricts.length,regionalRoads:regionalRoads.length,regionalSites:regionalSites.length},
  performance:{fps:frames.fps,cpuMs:frames.ms,p95FrameMs:frames.p95,drawCalls:m.drawCalls??null,triangles:m.triangles??null,textures:m.textures??null},
  chunks:{total:(CORE_SIZE/32)**2+regionalChunkCount,visible:m.visible??null,cached:m.loaded??null,cacheCapacity:m.cacheLimit??null,queue:m.pending??null,prefetched:m.preloaded??null,released:m.releasedChunks??null},
  maritime:state.maritime?{...maritimeReport(state.maritime),render:{ships:m.ships??null,wakes:m.wakes??null,ports:m.portMeshes??null}}:null,
  ocean:{triangles:m.oceanTriangles??null,tide:tide(state.minutes),safety:flag(renderer.weather||{}),playerMode:waterMode(state.pos,state.minutes,state.energy),rescues:state.coastal?.rescues??0},
  simulation:{regionalResidents:regionalRoster().length,existingResidents:renderer.populationMetrics?.total??null,
   renderedActors:m.actors??null,regionalRendered:renderer.populationMetrics?.regional??0,vehicles:renderer.collisionActors?.filter(v=>v.kind==='vehicle').length??null,
   traffic:m.trafficAI??null,coreRoutes:routeCacheSize(),regionalRoutes:regionalRouteCacheSize(),residentRoutes:regionalJourneyCacheSize()}
 };
}
