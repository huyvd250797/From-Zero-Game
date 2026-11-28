// Authored cross sections in the avatar's bind pose. The long axis is Y and the face points +Z.
const channel = (hex, i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255;
const rgb = hex => [1, 3, 5].map(i => channel(hex, i));
export const tint = (color, reference, amount) => '#' + rgb(color).map((c, i) =>
  Math.round(255 * (c + (rgb(reference)[i] - c) * amount)).toString(16).padStart(2, '0')).join('');

function shell(bone, sections, color, sides, detail) {
  const base = rgb(color), vertices = [];
  const rings = sections.map(([y, xRadius, forward, back, x = 0, z = 0], row) =>
    Array.from({length: sides}, (_, i) => {
      const angle = i * 2 * Math.PI / sides, front = Math.sin(angle), side = Math.cos(angle);
      const p = [x + side * xRadius, y, z + front * (front > 0 ? forward : back)];
      return detail ? detail(p, front, side, row) : [...p, .91 + .09 * (front + 1) / 2];
    }));
  const put = ([x, y, z, shade]) => vertices.push(x, y, z, ...base.map(value => Math.min(1, value * shade)));
  const tri = (a,b,c) => { put(a); put(b); put(c); };
  for (let level = 1; level < rings.length; level++) {
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides, lower = rings[level - 1], upper = rings[level];
      tri(lower[i], upper[i], upper[next]);
      tri(lower[i], upper[next], lower[next]);
    }
  }
  for (let i = 1; i < sides - 1; i++) {
    tri(rings[0][0], rings[0][i], rings[0][i + 1]);
    const top = rings.at(-1);
    tri(top[0], top[i + 1], top[i]);
  }
  return {bone, v: new Float32Array(vertices)};
}

export const childStage = age => age < 8 ? 'small-child' : age < 13 ? 'child' : age < 18 ? 'teen' : null;
export const characterScale = age => age < 18 ? .56 + Math.max(0, age) * .024 : 1;
const gaussian = (v, center, width) => Math.exp(-Math.pow((v - center) / width, 2));

export function humanMesh(a, age, hair, low) {
  const parts = [], sides = low ? 6 : 18, female = a.body === 'female', child = childStage(age);
  const add = (bone, rows, color, n = sides, detail) => parts.push(shell(bone, rows, color, n, detail));
  function volume(bone, x, y, z, rx, ry, rz, color, segments = sides) {
    add(bone, [[y-ry,rx*.34,rz*.48,rz*.48,x,z], [y-ry*.65,rx*.82,rz*.82,rz*.82,x,z],
      [y+ry*.05,rx,rz,rz,x,z], [y+ry*.66,rx*.82,rz*.81,rz*.81,x,z],
      [y+ry,rx*.27,rz*.34,rz*.34,x,z]], color, segments);
  }
  const clothDark = tint(a.shirt, '#172325', .31), clothLight = tint(a.shirt, '#fff1d5', .17);
  const pantsDark = tint(a.pants, '#192128', .35), shoeSole = tint(a.shoe, '#11191f', .50);
  const hips = female ? 1.08 : 1, shoulders = female ? .94 : 1;
  add(0, [[-.106,.162*hips,.105,.100],[-.055,.192*hips,.126,.143],[.07,.212*hips,.141,.155],
    [.143,.182*hips,.126,.128]], a.pants);
  add(1, [[-.025,.185*hips,.123,.124],[.075,.181*hips,.132,.129],[.19,.173*hips,.126,.119],
    [.31,.213*shoulders,.148,.138],[.43,.254*shoulders,.143,.127],[.49,.259*shoulders,.104,.104],
    [.538,.183,.089,.087],[.555,.093,.084,.082]], a.shirt, sides, (p, front, side, row) => {
      const fold = !low && row < 6 ? .004 * Math.cos(side * 18 + row * 1.9) * Math.abs(front) : 0;
      p[2] += front * fold;
      return [...p, .87 + .115 * (front + 1) / 2 + fold * 4];
    });
  add(1, [[.536,.083,.074,.084],[.575,.074,.073,.081],[.681,.066,.071,.077]], a.skin);
  if (!low) {
    add(1, [[.523,.097,.088,.089],[.549,.095,.086,.087],[.557,.080,.078,.080]], clothDark);
    volume(1, -.123,.36,.143,.041,.046,.011,clothLight,8);
  }

  const headWidth = (a.face === 'round' ? 1.065 : a.face === 'angular' ? .93 : 1) * (child ? 1.13 : 1);
  const face = [
    [-.010,.051,.062,.059,0,.034], [.020,.077,.084,.077,0,.024],
    [.055,.101,.107,.093,0,.011], [.087,.116,.116,.110,0,.002],
    [.113,.121,.113,.119], [.146,.118,.108,.127], [.179,.122,.114,.126],
    [.214,.109,.105,.116], [.250,.087,.081,.094], [.274,.041,.039,.049],
  ].map(([y,x,f,b,cx,z]) => [y,x*headWidth,f * (child ? 1.06 : 1),b,cx,z]);
  add(2, low ? face.filter((_, i) => [0,2,4,6,8,9].includes(i)) : face, a.skin, low ? 8 : 30,
    (p, front) => {
      const [x,y,z] = p, weight = Math.max(0, front)**5;
      const nose = .039 * gaussian(x, 0, .027) * gaussian(y, .111, .030);
      const eyes = -.013 * gaussian(Math.abs(x), .050, .031) * gaussian(y, .148, .021);
      const cheeks = .009 * gaussian(Math.abs(x), .077, .035) * gaussian(y, .105, .038);
      return [x,y,z+weight*(nose+eyes+cheeks), .90 + .09 * (front+1)/2 - weight*.06*gaussian(y,.145,.013)];
    });
  const crown = [[.142,.118,.123,.131],[.197,.129,.139,.142],[.237,.117,.129,.127],
    [.275,.089,.090,.100],[.292,.038,.035,.043]]
    .map(([y,x,f,b]) => [y, x*headWidth, f, b, 0, -.009]);
  add(2, crown, hair, sides, (p, front, side, row) => {
    const [x,y,z] = p;
    const hairline = row === 0 ? (a.hair === 'crop' ? .063 : .052) * Math.max(0, front)
      - .059 * Math.max(0,-front) + .014 * side : 0;
    const shade = low ? .93 : .92 + .07*Math.sin(side*26+row*.4)**2;
    return [x,y+hairline,z,shade];
  });
  if (a.hair==='side') volume(2,.051,.199,.071,.075,.041,.051,hair);
  if (a.hair==='long') volume(2,0,.016,-.105,.127,.167,.053,hair);
  if (a.hair==='bun') volume(2,0,.255,-.093,.063,.063,.064,hair);
  if (a.hair==='ponytail') volume(2,0,.087,-.140,.047,.113,.049,hair);
  if (a.hair==='bob') for (const x of [-.105,.105]) volume(2,x,.092,-.014,.044,.091,.080,hair);
  if (a.hair==='wavy') for (const x of [-.063,0,.063]) volume(2,x,.222,.021,.050,.063,.086,hair);
  if (a.hair==='short') volume(2,-.019,.221,.065,.083,.043,.052,hair);
  if (!low) {
    const lipColor = tint(a.skin,'#7e413a',.41);
    for (const side of [-1,1]) {
      const x = side * .051 * headWidth;
      volume(2,side*.120*headWidth,.110,-.001,.023,.036,.022,a.skin,8);
      volume(2,side*.128*headWidth,.108,.016,.011,.022,.009,tint(a.skin,'#734638',.26),6);
      volume(2,x,.144,.104,.027,.009,.012,tint(a.skin,'#594338',.55),10);
      volume(2,x,.144,.111,.020,.006,.008,'#e4d9cd',8);
      volume(2,x+side*.003,.145,.118,.008,.007,.004,'#322924',8);
      volume(2,x,.169,.106,.028,.006,.008,hair,8);
      if (age>=55) volume(2,x,.126,.110,.021,.004,.006,tint(a.skin,'#795846',.20),6);
    }
    volume(2,0,.111,.143,.021,.022,.012,a.skin,9);
    volume(2,0,.058,.119,.031,.006,.006,lipColor,9);
    if (a.accessory==='glasses') {
      for (const x of [-.057,.057]) {
        const frame='#374245';
        for (const y of [.127,.161]) volume(2,x,y,.125,.032,.003,.004,frame,6);
        for (const dx of [-.030,.030]) volume(2,x+dx,.144,.125,.0035,.018,.004,frame,6);
      }
      volume(2,0,.148,.132,.026,.0041,.004,'#374245',6);
    }
  }

  for (const [arm, fore, thigh, shin, foot, sign] of [[3,4,7,8,9,-1],[5,6,10,11,12,1]]) {
    add(arm,[[-.176,.068,.064,.069],[-.124,.077,.073,.076],[-.034,.090,.084,.090,sign*-.012],
      [.018,.074,.070,.070,sign*-.027]], a.shirt);
    add(arm,[[-.318,.054,.055,.054],[-.26,.056,.057,.059],[-.188,.070,.066,.068],[-.149,.067,.063,.064]], a.skin);
    add(fore,[[-.282,.032,.034,.031],[-.22,.041,.044,.040],[-.097,.052,.053,.052],[-.018,.056,.053,.056],
      [.025,.047,.047,.050]], a.skin);
    volume(fore,0,-.277,.011,.040,.048,.030,a.skin,low?6:10);
    if (!low) volume(fore,-sign*.026,-.260,.028,.014,.027,.014,a.skin,7);
    add(thigh,[[-.420,.078,.076,.077],[-.308,.088,.079,.095],[-.193,.100,.103,.107],
      [-.063,.115,.115,.118],[.056,.103,.105,.106]], a.pants);
    add(shin,[[-.402,.055,.054,.061],[-.303,.063,.064,.071],[-.153,.081,.076,.095],[-.036,.081,.079,.080],
      [.025,.072,.076,.078]], a.pants);
    add(foot,[[-.108,.072,.142,.069,0,.040],[-.083,.076,.150,.071,0,.040],[-.050,.074,.141,.070,0,.041],
      [.018,.056,.075,.062,0,.008]], a.shoe);
    if (!low) {
      add(foot,[[-.112,.070,.139,.066,0,.040],[-.100,.074,.146,.070,0,.040]], shoeSole,12);
      volume(shin,sign*.063,-.267,-.002,.005,.112,.015,pantsDark,7);
    }
  }
  if (a.accessory==='bag') {
    volume(1,0,.270,-.190,.158,.208,.074,'#405652');
    if (!low) {
      volume(1,0,.205,-.256,.114,.104,.017,'#556b61',10);
      for (const x of [-.151,.151]) volume(1,x,.321,.126,.020,.184,.016,'#344b46',8);
    }
  }
  return parts;
}
