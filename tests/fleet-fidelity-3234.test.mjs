import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET_PREVIEWS} from '../src/fleet-catalog.js';
import {lampModule, roundedShell} from '../src/fleet-shapes.js';
import {lensPosition, vehicleLampPoints} from '../src/vehicle-lights.js';

test('lamp bevel and lens share an edge with outward-facing optics at every LOD', () => {
  for (const sign of [-1, 1]) for (const lod of [0, 1, 2]) {
    const triangles = [];
    lampModule({tri: (a, b, c) => triangles.push([a, b, c])}, {
      x: 0, y: 0, z: sign, width: .24, height: .12, sign, color: '#cc6677', lod
    });
    const lens = [];
    const bevel = [];
    for (const triangle of triangles) {
      const [a, b, c] = triangle;
      const normalZ = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
      assert(normalZ * sign > 0);
      if (triangle.every(point => point[2] === sign * 1.012)) lens.push(...triangle);
      if (triangle.some(point => point[2] === sign)) bevel.push(...triangle);
    }
    assert(lens.length > 0 && bevel.length > 0);
    assert(lens.every(point => bevel.includes(point)));
  }
});

test('rounded body shell faces out at caps and on every curved side', () => {
  const triangles = [];
  const mesh = {tri: (...points) => triangles.push(points.slice(0, 3)),
    quad: (...points) => triangles.push(points.slice(0, 3))};
  roundedShell(mesh, [[-1, .8, .2, 1.4, .1], [1, .8, .2, 1.4, .1]], 'paint', '#557799', 0);
  for (const [a, b, c] of triangles) {
    const u = b.map((value, i) => value-a[i]);
    const v = c.map((value, i) => value-a[i]);
    const normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const center = a.map((value, i) => (value+b[i]+c[i])/3);
    const dot = normal[0]*center[0] + normal[1]*(center[1]-.8) + normal[2]*center[2];
    assert(dot > 0);
  }
});

test('head and brake light anchors turn with each vehicle and track damaged body depth', () => {
  for (const variant of FLEET_PREVIEWS) {
    const vehicle = {...variant, moving: true, pos: {x: 12, z: 6}, condition: {body: 50, lights: 100}};
    const roll = .09;
    const lights = vehicleLampPoints(vehicle, Math.PI/2, {braking: true, roll}, 1);
    const bike = variant.id === 'VEH_BIKE' || variant.id === 'VEH_MOTO';
    assert.equal(lights.length, bike ? 2 : 4, variant.key);
    for (const [index, light] of lights.entries()) {
      const side = bike ? 0 : index < 2 ? -1 : 1;
      const [x, y, z] = lensPosition(variant.id, light.kind === 'head' ? 1 : -1, side, variant.service);
      const end = Math.abs(z) > .85 && y > .28;
      assert(Math.abs(light.x-(12+z*(end ? .94 : 1))) < 1e-6, variant.key);
      const localX = x*(end ? .9775 : 1);
      const lateral = localX*Math.cos(roll) - y*Math.sin(roll);
      assert(Math.abs(light.z-(6-lateral)) < 1e-6, variant.key);
      assert(Math.abs(light.y-(localX*Math.sin(roll)+y*Math.cos(roll))) < 1e-6, variant.key);
    }
  }
});
