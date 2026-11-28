import {roundedShell,panel,tube} from './fleet-shapes.js';
import {withSurface} from './vehicle-design.js';
import {emergencyPulse,FIRE_BEACON} from './emergency-visual.js';

const rgb = (r,g,b) => [r/255,g/255,b/255];
const white = '#f0e7ce';
const red = '#bd2631';
const metal = '#bdc7cd';
const trim = '#344047';

export function drawFireApparatus(mesh, w, d, lod, beaconsActive, time) {
  const box = (role, ...args) => withSurface(mesh, role, () => mesh.box(...args));
  const nose = d * .49, rear = -d * .497;
  const windscreen = rgb(78, 117, 140);
  const darkGlass = rgb(48, 71, 85);
  roundedShell(mesh,[[d*.103,.725,.393,1.567,.089],[d*.16,.802,.366,1.615,.103],
    [d*.375,.809,.358,1.607,.090],[d*.464,.744,.366,1.540,.111],[nose,.691,.405,1.488,.093]],'paint',red,lod);
  roundedShell(mesh,[[d*.145,.748,1.565,1.615,.025],[d*.19,.779,1.573,1.629,.028],
    [d*.404,.773,1.57,1.628,.029],[d*.456,.70,1.566,1.605,.019]],'trim',white,lod);
  roundedShell(mesh,[[rear,.734,.496,1.531,.081],[-d*.454,.809,.456,1.604,.075],[d*.149,.807,.459,1.604,.079],
    [d*.173,.736,.495,1.542,.077]],'paint',red,lod);
  box('trim', 0,1.60,-d*.16,w*.89,.045,d*.57,trim);
  box('chrome', 0,.26,rear,w*.93,.13,.115,metal);
  box('chrome', 0,.23,nose,w*.96,.12,.15,metal);
  box('trim', 0,.43,nose+.025,w*.58,.19,.035,'#2d373d');
  box('chrome', 0,.56,nose+.05,w*.58,.042,.028,metal);
  panel(mesh,'glass','#486b80',[-.634,1.072,nose+.015],[.634,1.072,nose+.015],
    [.603,1.468,nose+.022],[-.603,1.468,nose+.022]);
  box('trim', 0,1.10,nose+.014,.047,.39,.025,trim);
  box('trim', 0,.84,rear-.034,w*.53,.63,.06,'#4a5357');

  for (const side of [-1,1]) {
    const edge = side*w*.491;
    box('glass',side*w*.483,1.08,d*.30,.023,.42,d*.27,'#45677a');
    box('trim',side*w*.51,.78,d*.34,.038,.028,.19,trim);
    box('chrome',side*w*.52,.35,d*.31,.15,.065,.53,metal);
    box('trim',edge,.66,-d*.15,.038,.80,d*.59,trim);
    for (let j = -1; j <= 1; j++) {
      const z = -d*.16 + j*d*.178;
      box('chrome',side*w*.506,.81,z,.033,.63,d*.155,metal);
      box('trim',side*w*.520,.85,z,.020,.025,.17,trim);
      if (lod < 2) for (let k = 0; k < 7; k++) {
        box('trim',side*w*.518,.91+k*.073,z,.015,.015,d*.149,'#78878e');
      }
    }
    box('trim',side*w*.522,.61,-d*.012,.024,.105,d*.895,white);
    box('trim',side*w*.517,.56,-d*.012,.024,.045,d*.895,'#e8b43c');
    box('chrome',side*.29,1.65,-d*.16,.064,.055,d*.57,metal);
    box('lamp',side*w*.397,.97,rear-.055,.14,.31,.036,'#b72332');
    const tail = rear-.072;
    for (let j = 0; j < (lod === 2 ? 2 : 4); j++) {
      const pitch = lod === 2 ? .21 : .111, y = .83 + j*pitch;
      const color = j%2 === 0 ? rgb(250,204,75) : rgb(180,35,43);
      mesh.quad([0,y,tail],[side*.65,y-.15,tail],[side*.65,y-.15+pitch,tail],[0,y+pitch,tail],color);
    }
    if (lod < 2) {
      box('trim',side*w*.565,1.13,d*.39,.15,.19,.13,trim);
      box('glass',side*w*.57,1.17,d*.37,.098,.11,.08,'#86a3b1');
      tube(mesh,[side*.397,1.105,nose+.036],[side*.111,1.232,nose+.046],.010,.007,'trim','#27373f',lod);
      tube(mesh,[side*.697,1.652,-d*.398],[side*.697,1.652,d*.081],.018,.018,'chrome',metal,lod);
      const x = side*w*.51, z = d*.46;
      mesh.quad([x,1.10,z-.18],[x,1.10,z-.27],[x,1.45,z-.57],[x,1.45,z-.46],windscreen);
      mesh.quad([side*.07,1.13,nose+.015],[side*.65,1.13,nose+.015],
        [side*.60,1.21,nose+.015],[side*.12,1.21,nose+.015],darkGlass);
    }
  }
  const rungs = lod === 2 ? 4 : 10;
  for (let j = 0; j < rungs; j++) box('chrome',0,1.655,-d*.41+j*d*.50/(rungs-1),.58,.038,.05,metal);
  box('trim', .53,1.645,-d*.18,.14,.10,d*.40,'#56656c');
  box('trim', -.52,1.646,-d*.27,.17,.12,d*.24,'#e1ad55');
  box('trim',0,1.635,FIRE_BEACON.z,.97,.071,.225,trim);
  const pulse = emergencyPulse(time);
  for (const [side, active, lit, off] of [[-1,pulse.red,'#ff433c','#85252c'],[1,pulse.blue,'#409fff','#274e8c']]) {
    const bright = beaconsActive && active;
    box(bright?'emissive':'lamp',side*FIRE_BEACON.x,1.702,FIRE_BEACON.z,.31,.12,.20,bright?lit:off);
    box(bright?'emissive':'lamp',side*.61,.97,rear-.085,.14,.07,.03,bright?lit:off);
  }
}
