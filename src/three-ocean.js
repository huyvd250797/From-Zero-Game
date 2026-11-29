import * as T from 'three';
import {WORLD,terrainHeight} from './regional-world.js';
import {tide,immersion} from './coastal-water.js';

const vertex=`
 varying vec3 world; varying float floorY;
 uniform float clock,level,rough; uniform vec2 wind;
 float waves(vec2 p){
  return sin(dot(p,wind)*.61+clock*2.1)*.10+sin(dot(p,vec2(.38,-.64))*1.9+clock*3.4)*.038+sin(p.x*2.6+p.y*1.7-clock*4.1)*.019;
 }
 attribute float bed;
 void main(){
  world=position; floorY=bed;
  world.y=level+waves(world.xz)*rough*smoothstep(0.,1.35,level-bed);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }
`;
const fragment=`
 varying vec3 world; varying float floorY;
 uniform float clock,level,rough,day,detail,mood;
 uniform vec3 sun;
 uniform vec2 wind, swimmer; uniform float wake;
 void main(){
  float depth=level-floorY;
  if(depth<-.035)discard;
  vec2 p=world.xz;
  float a=dot(p,wind)*.61+clock*2.1;
  float b=dot(p,vec2(.38,-.64))*1.9+clock*3.4;
  vec2 n=wind*cos(a)*.08+vec2(.38,-.64)*cos(b)*.10;
  n+=vec2(.99,.64)*cos(p.x*2.6+p.y*1.7-clock*4.1)*.037*detail;
  vec3 normal=normalize(vec3(-n.x*rough,1.,-n.y*rough));
  vec3 view=normalize(cameraPosition-world);
  float fres=.04+.90*pow(1.-clamp(dot(view,normal),0.,1.),4.);
  vec2 bent=refract(-view,normal,.752).xz*depth*.55;
  vec2 q=p+bent;
  float caustic=pow(.5+.5*sin(q.x*3.8+cos(q.y*2.9+clock)*2.+clock),7.);
  vec3 sand=vec3(.60,.57,.37)+caustic*.16*day*detail;
  vec3 shallow=vec3(.065,.51,.49),deep=vec3(.012,.12,.235);
  vec3 water=mix(sand,shallow,smoothstep(0.,1.7,depth));
  water=mix(water,deep,smoothstep(.7,9.,depth));
  vec3 sky=mix(vec3(.018,.041,.10),mix(vec3(.57,.69,.75),vec3(.46,.36,.32),mood),day);
  float shine=pow(max(0.,dot(reflect(-normalize(sun),normal),view)),86.);
  water=mix(water*(.30+day*.70),sky,fres*.72)+shine*mix(vec3(.20,.24,.38),vec3(1.,.84,.59),day)*.87;
  float coastPhase=sin(p.y*.31+clock*.18)*1.1+sin(p.y*.087-clock*.31)*1.7;
  float breaker=sin(depth*8.4-clock*2.1+coastPhase);
  float spray=.56+.30*sin(p.y*1.53+sin(p.x*1.13)+clock*1.7)
                  +.14*sin(p.x*4.1+p.y*3.6-clock*2.);
  float foam=(1.-smoothstep(.05,1.5,depth))*smoothstep(.70,.99,breaker)*clamp(spray,0.,1.);
  float swell=sin(a+sin(p.y*.13+clock*.16))*.026+sin(b)*.012;
  water+=swell*(.18+day*.5)*smoothstep(.16,2.3,depth);
  float rippleDistance=length(p-swimmer);
  foam=max(foam,wake*(1.-smoothstep(.3,2.4,rippleDistance))*.57*smoothstep(.4,.8,sin(rippleDistance*15.-clock*5.)));
  water=mix(water,vec3(.87,.94,.89)*(.43+day*.57),foam*.86);
  gl_FragColor=vec4(water,clamp(.61+depth*.26+foam*.18,.61,.98));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;
export class OceanSurface {
 constructor(scene){
  this.scene=scene;this.mesh=null;this.triangles=0;
 }
 create(step){
  const cols=Math.round(224/step),rows=Math.round(WORLD.span/step);
  const g=new T.PlaneGeometry(224,WORLD.span,cols,rows);g.rotateX(-Math.PI/2);g.translate(656,0,192);
  const p=g.getAttribute('position'),bed=new Float32Array(p.count);
  for(let i=0;i<p.count;i++)bed[i]=terrainHeight(p.getX(i),p.getZ(i));
  g.setAttribute('bed',new T.BufferAttribute(bed,1));
  return g;
 }
 update(camera,weather,minutes,time,mobile,position){
  const visible=camera.x+170/Math.max(.35,camera.zoom)>532;
  if(!visible){this.dispose();this.triangles=0;return;}
  const step=mobile||camera.zoom<.75?8:4;
  if(!this.mesh){
   const uniforms={clock:{value:0},level:{value:0},rough:{value:1},wind:{value:new T.Vector2()},swimmer:{value:new T.Vector2()},wake:{value:0},day:{value:1},detail:{value:1},mood:{value:0},sun:{value:new T.Vector3()}};
   this.mesh=new T.Mesh(this.create(step),new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,transparent:true,depthWrite:false}));
   this.mesh.renderOrder=4;this.scene.add(this.mesh);this.step=step;
  }else if(this.step!==step){this.mesh.geometry.dispose();this.mesh.geometry=this.create(step);this.step=step;}
  this.mesh.visible=true;
  const u=this.mesh.material.uniforms,h=minutes%1440/60,angle=(h-6)*Math.PI/12;
  const day=Math.max(.03,Math.min(1,(Math.sin(angle)+.24)*1.57));
  const wind=(weather?.wind??.2),dir=.43+Math.sin(minutes/1440)*.42+wind;
  u.wake.value=position&&immersion(position,minutes)>.12?1:0;if(position)u.swimmer.value.set(position.x,position.z);
  u.clock.value=time;u.level.value=tide(minutes);u.wind.value.set(Math.cos(dir),Math.sin(dir));
  u.rough.value=.66+wind*1.1+(weather?.storm??0)*1.8;
  u.day.value=day;u.detail.value=mobile?.35:1;u.mood.value=Math.max(weather?.cloud??0,1-Math.sin(angle)*1.3);
  u.sun.value.set(Math.cos(angle),Math.max(.12,Math.abs(Math.sin(angle))),.6);
  this.triangles=this.mesh.geometry.index.count/3;
 }
 dispose(){if(this.mesh){this.scene.remove(this.mesh);this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh=null;}}
}
