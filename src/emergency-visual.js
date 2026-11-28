import {walkable} from './world.js';
import {fireIntensity} from './fire-state.js';

const fract = n => n - Math.floor(n);
const seed = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const clamp = n => Math.max(0, Math.min(1, n));
const fade = (age, start = .12, end = .28) => clamp(age / start) * clamp((1 - age) / end);
export const fireVisualBudget = (quality, mobile) =>
  mobile || quality === 0 ? [3, 3, 12, 8, 6] : quality >= 2 ? [6, 6, 38, 28, 14] : [4, 4, 24, 16, 9];

const offsets = [[-.21, .06], [.12, -.15], [.20, .16], [-.12, -.21], [-.30, .22], [.30, -.22]];
const sprite = (list, kind, x, y, z, w, h, angle, alpha, variation) => {
  list.push({kind, x, y, z, w, h, angle, alpha, variation});
};
function visible(renderer, x, y, z, pad) {
  const p = renderer.project(x, y, z);
  return p.x >= -pad && p.x <= renderer.width + pad && p.y >= -pad && p.y <= renderer.height + pad;
}

export function waterPoint(from, to, k, time) {
  return [
    from[0] + (to[0] - from[0]) * k + Math.sin(time * 6 + k * 7) * Math.sin(Math.PI * k) * .075,
    from[1] + (to[1] - from[1]) * k + 8.6 * k * (1 - k),
    from[2] + (to[2] - from[2]) * k
  ];
}

function findWalkableCrewPositions(origin, door, building) {
  const dx = door[0] - building.x, dz = door[1] - building.z;
  const length = Math.hypot(dx, dz) || 1;
  const ux = dx / length, uz = dz / length;
  const positions = [];
  for (const side of [-1, 1]) {
    for (const [across, away] of [[1.36, .42], [.85, .86], [1.75, 1.12]]) {
      const x = origin.x + side * across * uz + away * ux;
      const z = origin.z - side * across * ux + away * uz;
      if (!walkable(x, z)) continue;
      positions.push({x,z});
      break;
    }
  }
  return positions;
}

export function incidentVisual(renderer, state, building, clock) {
  const {active} = state.cityServices.fire;
  const dispatch = state.cityServices.dispatch;
  const roof = building.h + (building.style === 'industrial' ? 1.18 : .58);
  const intensity = fireIntensity(active, state.minutes);
  const time = Number.isFinite(clock) ? clock : 0;
  const low = !!renderer.mobileBudget || renderer.quality === 0;
  const [sources, tongues, smokeCount, sparks, mistCount] = fireVisualBudget(renderer.quality, low);
  const yardVisible = active.status === 'responding' && dispatch?.kind === 'fire' &&
    visible(renderer, dispatch.target.x, 1, dispatch.target.z, 100);
  const roofVisible = intensity > 0 && visible(renderer, building.x, roof + 3, building.z, 145);
  const center = [building.x, roof, building.z];
  const particles = [], lines = [], crew = [];
  if (roofVisible) {
    const wind = renderer.weatherEffects === false ? 0 : renderer.weather?.wind ?? 0;
    const strength = Math.sqrt(intensity);
    const hot = .35 + strength * .65;
    const bases = offsets.slice(0, sources).map(([u, v]) => [building.x + u * building.w, building.z + v * building.d]);
    for (const [j, [x, z]] of bases.entries()) {
      sprite(particles, 4, x, roof + .25, z, 4.4 * hot, 2.5 * hot, 0, .24 * strength, seed(j));
      for (let i = 0; i < tongues; i++) {
        const n = j * 11 + i + active.id;
        const age = fract(time * (1.12 + seed(n) * .55) + seed(n + 9));
        const h = (1 + seed(n + 1) * 1.85) * hot;
        sprite(particles, 0, x + (seed(n + 17) - .5) * 1.4 + age * wind * .58,
          roof + h * .42 + age * .68, z + (seed(n + 33) - .5) * .95,
          h * (.52 + seed(n + 4) * .26), h, (seed(n + 31) - .5) * .53,
          fade(age, .19, .38) * strength * .92, seed(n + 77));
      }
    }
    for (let i = 0; i < smokeCount; i++) {
      const n = i + active.id * 43;
      const age = fract(time * (.17 + seed(n + 19) * .075) + i / smokeCount);
      const [x, z] = bases[i % sources];
      const w = (.9 + age * 4.5 + seed(n + 2)) * hot;
      const drift = age ** 1.5 * (2.4 + wind * 8);
      sprite(particles, 1, x + drift + Math.sin(age * 5 + n) * age * .95,
        roof + 1.15 + age * (4.5 + strength * 3.6), z - drift * .38 + (seed(n + 3) - .5) * 2.4 * age,
        w * 1.23, w, seed(n + 5) * 6 + age * .7, fade(age, .17, .38) * strength * .76, seed(n + 7));
    }
    for (let i = 0; i < sparks; i++) {
      const n = i + active.id * 47;
      const age = fract(time * (.45 + seed(n + 16) * .48) + seed(n + 9));
      const [x, z] = bases[i % sources];
      sprite(particles, 2, x + age * (wind * 3 + seed(n + 2) - .4),
        roof + .8 + age * (2 + 4 * seed(n + 4)), z + age * (seed(n + 3) - .5) * 3,
        .10 + seed(n + 7) * .10, .27, (seed(n) - .5) * 1.2, fade(age) * strength, seed(n));
    }
  }
  if (yardVisible) {
    const [doorX, doorZ] = building.door;
    const stand = findWalkableCrewPositions(dispatch.target, building.door, building);
    const forwardX = doorX - building.x, forwardZ = doorZ - building.z;
    const length = Math.hypot(forwardX, forwardZ) || 1;
    for (const [i, p] of stand.entries()) {
      const target = [building.x + (forwardX / length) * building.w * .27 + (i - .5) * 1.3,
        roof + .28, building.z + (forwardZ / length) * building.d * .27];
      const yaw = Math.atan2(target[0] - p.x, target[2] - p.z);
      const from = [p.x + Math.sin(yaw) * .49, 1.20, p.z + Math.cos(yaw) * .49];
      crew.push({...p, yaw, spraying: intensity > 0});
      if (intensity <= 0) continue;
      lines.push({from, to: target, ...p, origin: dispatch.target});
      for (let j = 0; j < mistCount; j++) {
        const age = fract(time * (1.06 + i * .12) + j / mistCount);
        const [x, y, z] = waterPoint(from, target, age, time);
        const spread = age * .19;
        sprite(particles, 3, x + (seed(j + i * 19) - .5) * spread, y, z,
          .15 + age * .26, .18 + age * .25, 0, .32 + age * .29, seed(j + 5));
      }
      for (let j = 0; j < (low ? 2 : 5); j++) {
        const age = fract(time * .92 + j * .29 + i * .19);
        sprite(particles, 3, target[0] + (seed(j + 31) - .45) * age * 2, target[1] + .14 + age * 1.5,
          target[2] + age * (seed(j + 3) - .45) * 2, .35 + age * 1.7, .30 + age * .8,
          seed(j + 8) * 3, fade(age) * .52, seed(j));
      }
    }
  }
  return {particles, lines, crew, center, strength: roofVisible ? intensity : 0, time, low};
}

// A double pulse on each side in sequence. Reduced motion holds one steady color.
export function emergencyPulse(time) {
  const phase = fract(Number.isFinite(time) ? time : 0);
  const on = p => p >= 0 && (p < .10 || p >= .18 && p < .28);
  return {red: on(phase), blue: on(phase - .50)};
}

const rgb = hex => hex.map(n => n / 255);
const hose = rgb([45, 54, 59]);
const water = rgb([112, 203, 223]);
const waterCore = rgb([200, 243, 248]);
function ribbon(mesh, point, steps, spread, sideX, sideZ, color) {
  const offset = (p, d) => [p[0] + sideX * d, p[1], p[2] + sideZ * d];
  let a = point(0);
  for (let i = 1; i <= steps; i++) {
    const b = point(i / steps);
    mesh.quad(offset(a, -spread), offset(a, spread), offset(b, spread), offset(b, -spread), color);
    a = b;
  }
}

export function drawResponse(mesh, frame, includeJets = true) {
  const {crew, lines, low} = frame;
  for (const {x, z, yaw, spraying} of crew) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const pos = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v];
    const block = (u, y, v, w, h, d, color) => {
      const corners = [[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
      const top = corners.map(([a,b]) => pos(a,y+h,b)), bottom = corners.map(([a,b]) => pos(a,y,b));
      const col = rgb(color);
      mesh.quad(...top, col);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        mesh.quad(bottom[i], bottom[j], top[j], top[i], col.map(k => k * (i % 2 ? .8 : .91)));
      }
    };
    for (const side of [-1, 1]) {
      block(side * .105, .03, .08 * side, .16, .17, .27, [39, 45, 49]);
      block(side * .105, .17, .045 * side, .17, .51, .19, [54, 64, 74]);
      block(side * .105, .26, .045 * side, .18, .06, .20, [206, 223, 102]);
      block(side * .24, spraying ? .93 : .76, spraying ? .16 : 0, .13, .31, .17, [64, 72, 80]);
      if (spraying) block(side * .135, 1.07, .29, .14, .14, .26, [84, 92, 98]);
    }
    block(0, .66, 0, .39, .53, .25, [54, 64, 75]);
    block(0, .77, 0, .40, .065, .26, [216, 229, 109]);
    block(0, 1.14, .02, .21, .24, .21, [176, 131, 100]);
    const helmet = pos(0, 1.28, .005);
    mesh.cone(...helmet, .28, .16, '#f5c14f', low ? 6 : 10);
    block(0, 1.27, .05, .30, .045, .30, [228, 167, 55]);
    if (!low) {
      block(0, .78, -.19, .19, .38, .13, [116, 132, 133]);
      block(0, 1.265, .13, .21, .085, .09, [56, 68, 74]);
    }
    if (spraying) block(0, 1.15, .38, .085, .086, .26, [53, 65, 70]);
  }
  for (const {from, to, x, z, origin} of lines) {
    const dx = to[0] - from[0], dz = to[2] - from[2], l = Math.hypot(dx, dz) || 1;
    const sx = dz / l, sz = -dx / l;
    ribbon(mesh, k => [x + (origin.x - x) * k + sx * Math.sin(k * Math.PI) * .28, .125,
      z + (origin.z - z) * k + sz * Math.sin(k * Math.PI) * .28], low ? 4 : 8, .042, sx, sz, hose);
  }
  if (includeJets) drawWaterJets(mesh, frame);
}

const waterSteps = low => low ? 8 : 16;
export const maxWaterJetVertices = 2 * waterSteps(false) * 2 * 6;
export function drawWaterJets(mesh, {lines, time, low}) {
  for (const {from, to} of lines) {
    const dx = to[0] - from[0], dz = to[2] - from[2], length = Math.hypot(dx, dz) || 1;
    const sx = dz / length, sz = -dx / length;
    const jet = k => waterPoint(from, to, k, time);
    ribbon(mesh, jet, waterSteps(low), .064, sx, sz, water);
    ribbon(mesh, k => { const p = jet(k); p[1] += .023; return p; }, waterSteps(low), .030, sx, sz, waterCore);
  }
}

export function drawNativeFire(mesh, frame) {
  for (const {kind, x, y, z, w, h, angle, alpha, variation} of frame.particles) {
    if (alpha < .12 || kind === 4) continue;
    if (kind === 0) {
      const base = y - h * .43, tip = [x + Math.sin(angle) * h, y + h * .56, z];
      const edge = [237/255, (65 + variation * 67)/255, 20/255];
      const core = [1, .76 + variation * .16, .24];
      for (const [u, v] of [[w * .39, 0], [0, w * .39]]) {
        mesh.tri([x-u, base, z-v], [x+u, base, z+v], tip, edge);
        mesh.tri([x-u*.50, base+.01, z-v*.50], [x+u*.50, base+.01, z+v*.50],
          [x + Math.sin(angle) * h * .43, y+h*.15, z], core);
      }
    } else if (kind === 1 && alpha > .21) {
      const col = [.15 + variation * .20, .16 + variation * .20, .18 + variation * .20];
      for (let i = 0; i < 6; i++) {
        const ring = a => [x + Math.cos(a) * w * .40, y, z + Math.sin(a) * w * .40];
        const a = ring(i * Math.PI / 3), b = ring((i + 1) * Math.PI / 3);
        mesh.tri(a, b, [x+w*.12,y+h*.44,z], col.map(c => c * (i % 2 ? 1.12 : .87)));
        mesh.tri(b, a, [x-w*.12,y-h*.32,z], col.map(c => c * .73));
      }
    } else if (kind === 2 || kind === 3) {
      mesh.tri([x-w*.5,y,z], [x+w*.5,y,z], [x,y+h*.6,z], kind === 2 ? [1,.73,.28] : waterCore);
    }
  }
}

export const FIRE_BEACON = Object.freeze({x: .36, y: 1.72, z: 1.17});
export const fireBeaconsActive = vehicle => !!(vehicle?.priority || vehicle?.responding);
