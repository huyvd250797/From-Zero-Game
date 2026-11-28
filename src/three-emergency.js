import * as T from 'three';
import {Mesh} from './renderer.js';
import {linear} from './three-bridge.js';
import {emergencyPulse,fireBeaconsActive,FIRE_BEACON,drawWaterJets,maxWaterJetVertices} from './emergency-visual.js';

const vertexShader = /* glsl */`
attribute vec3 center;
attribute vec4 shape;
attribute vec2 appearance;
varying vec2 vUV;
varying vec3 vStyle;
void main() {
  vUV = position.xy + .5;
  vStyle = vec3(shape.w, appearance);
  vec2 p = position.xy * shape.xy;
  float c = cos(shape.z), s = sin(shape.z);
  vec4 view = modelViewMatrix * vec4(center, 1.);
  view.xy += mat2(c,s,-s,c) * p;
  gl_Position = projectionMatrix * view;
}`;

const fragmentShader = /* glsl */`
uniform float clock;
varying vec2 vUV;
varying vec3 vStyle;
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void main() {
  float kind = vStyle.x, opacity = vStyle.y, salt = vStyle.z*31.;
  vec2 p = vUV*2.-1.;
  vec3 col;
  float a;
  if (kind < .5) {
    float rise = vUV.y;
    float n = noise(vec2(vUV.x*4.+salt, rise*5.-clock*4.2));
    float detail = noise(vec2(vUV.x*9.+salt,rise*11.-clock*7.));
    float bend = .26 * sin(rise*5.+salt+clock*5.) * rise + .22*(n-.5);
    float width = .72*pow(max(0.,1.-rise),.83) + .05;
    float body = 1.-smoothstep(width*.57,width+.08,abs(p.x-bend)+(detail-.46)*.24);
    a = body*smoothstep(0.,.18,rise)*(1.-smoothstep(.71,.99,rise));
    float heat = clamp(1.-rise*1.05-abs(p.x-bend)*.48 + (n-.55)*.52,0.,1.);
    col = mix(vec3(.97,.038,.003),vec3(1.75,.38,.009),smoothstep(.13,.66,heat));
    col = mix(col,vec3(2.4,1.55,.36),smoothstep(.51,.98,heat));
  } else if (kind < 1.5) {
    vec2 q = vUV*4.8 + vec2(salt, clock*.32);
    float n = noise(q)*.68+noise(q*2.31+2.)*.32;
    float r = length(p);
    a = (1.-smoothstep(.30,.94,r+(n-.48)*.45)) * smoothstep(.21,.73,n);
    float shade = clamp(n*.68+vUV.y*.23,0.,1.);
    col = mix(vec3(.035,.031,.033),vec3(.24,.247,.26),shade);
  } else if (kind < 2.5) {
    a = 1.-smoothstep(.04,.87,length(p));
    col = mix(vec3(1.6,.35,.029),vec3(2.6,1.48,.46),a);
  } else if (kind < 3.5) {
    float n = noise(vUV*5.+salt);
    a = (1.-smoothstep(.15,.97,length(p)+(n-.5)*.22)) * (.53+.47*n);
    col = vec3(.53,.86,.99);
  } else {
    a = pow(1.-smoothstep(0.,1.,length(p)), 2.4);
    col = vec3(1.15,.15,.013);
  }
  a *= opacity;
  if (a < .007) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// One sorted, depth-tested batch for transparent particles. Meshes and the city write depth first.
export class ThreeEmergency {
  constructor(scene) {
    this.scene = scene;
    this.geometry = new T.InstancedBufferGeometry();
    this.geometry.setAttribute('position', new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0], 3));
    this.geometry.setIndex([0,1,2,0,2,3]);
    for (const [key, components] of [['center', 3], ['shape', 4], ['appearance', 2]]) {
      this.geometry.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(160 * components), components)
        .setUsage(T.DynamicDrawUsage));
    }
    this.geometry.instanceCount = 0;
    this.material = new T.ShaderMaterial({
      name: 'Emergency particles', vertexShader, fragmentShader,
      uniforms: {clock: {value: 0}}, transparent: true, depthWrite: false
    });
    this.mesh = new T.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 3;
    this.jetMesh = new Mesh();
    this.jetBuffer = new T.InterleavedBuffer(new Float32Array(maxWaterJetVertices * 6), 6)
      .setUsage(T.DynamicDrawUsage);
    const jetGeometry = new T.BufferGeometry();
    jetGeometry.setAttribute('position', new T.InterleavedBufferAttribute(this.jetBuffer, 3, 0));
    jetGeometry.setAttribute('color', new T.InterleavedBufferAttribute(this.jetBuffer, 3, 3));
    this.jets = new T.Mesh(jetGeometry, new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide}));
    this.jets.frustumCulled = false;
    this.jets.visible = false;
    this.flameLight = new T.PointLight(0xff752c, 0, 18, 2);
    this.beaconLight = new T.PointLight(0xff3433, 0, 8, 2);
    this.flameLight.visible = this.beaconLight.visible = false;
    scene.add(this.mesh, this.jets, this.flameLight, this.beaconLight);
  }

  update(frame, truck, renderer, view, clock) {
    const time = Number.isFinite(clock) ? clock : 0;
    this.material.uniforms.clock.value = time % 4096;
    const particles = frame?.particles ?? [];
    const m = view.matrixWorldInverse.elements;
    const depth = p => m[2] * p.x + m[6] * p.y + m[10] * p.z;
    particles.sort((a, b) => depth(a) - depth(b));
    const {center, shape, appearance} = this.geometry.attributes;
    const count = Math.min(center.count, particles.length);
    this.geometry.instanceCount = count;
    this.mesh.visible = count > 0;
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      center.setXYZ(i, p.x, p.y, p.z);
      shape.setXYZW(i, p.w, p.h, p.angle, p.kind);
      appearance.setXY(i, p.alpha, p.variation);
    }
    if (count) for (const attribute of [center, shape, appearance]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * attribute.itemSize);
      attribute.needsUpdate = true;
    }

    this.jets.visible = !!frame?.lines.length;
    if (this.jets.visible) {
      const raw = this.jetMesh.v, data = this.jetBuffer.array;
      raw.length = 0;
      drawWaterJets(this.jetMesh, frame);
      for (let i = 0; i < raw.length; i += 6) {
        data[i] = raw[i];
        data[i+1] = raw[i+1];
        data[i+2] = raw[i+2];
        data[i+3] = linear(raw[i+3]);
        data[i+4] = linear(raw[i+4]);
        data[i+5] = linear(raw[i+5]);
      }
      this.jets.geometry.setDrawRange(0, raw.length / 6);
      this.jetBuffer.clearUpdateRanges();
      this.jetBuffer.addUpdateRange(0, raw.length);
      this.jetBuffer.needsUpdate = true;
    }

    const dynamicLight = renderer.quality > 0 && !renderer.mobileBudget;
    const night = renderer.weather?.night ?? 0;
    this.flameLight.visible = dynamicLight && frame?.strength > 0;
    if (this.flameLight.visible) {
      const [x,y,z] = frame.center;
      this.flameLight.position.set(x,y+1.8,z);
      this.flameLight.intensity = frame.strength * (55 + night * 125) * (1 + Math.sin(time * 17) * .14);
    }
    this.beaconLight.visible = false;
    if (dynamicLight && fireBeaconsActive(truck)) {
      const {x,z} = truck.pos;
      const bounds = {x,y:FIRE_BEACON.y,z,radius:4};
      if (renderer.vehicleVisible(bounds)) {
        const pulse = emergencyPulse(time);
        const yaw = truck.yaw || 0, c = Math.cos(yaw), s = Math.sin(yaw);
        const u = pulse.blue ? FIRE_BEACON.x : -FIRE_BEACON.x, v = FIRE_BEACON.z;
        this.beaconLight.visible = true;
        this.beaconLight.position.set(x + u*c + v*s, FIRE_BEACON.y, z - u*s + v*c);
        this.beaconLight.color.setHex(pulse.blue ? 0x2c79ff : 0xff3335);
        this.beaconLight.intensity = pulse.red || pulse.blue ? 12 + night * 35 : 0;
      }
    }
    return {fireParticles: count, fireLights: Number(this.flameLight.visible) + Number(this.beaconLight.visible)};
  }

  dispose() {
    this.scene.remove(this.mesh, this.jets, this.flameLight, this.beaconLight);
    this.jets.geometry.dispose();
    this.jets.material.dispose();
    this.geometry.dispose();
    this.material.dispose();
    this.flameLight.dispose();
    this.beaconLight.dispose();
  }
}
