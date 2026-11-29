import {roundedShell,panel,detailBox,tube,lampModule} from './fleet-shapes.js';
import {lensPosition} from './vehicle-lights.js';
import {vehicleDimensions} from './vehicle-design.js';

const paint='paint',glass='glass',chrome='chrome',trim='trim',lamp='lamp';
const dark='#212d34', window='#355367', rubber='#202529', aluminum='#afbfc9', white='#f0f3ee';
const shell=roundedShell, box=detailBox;

export function drawTwoWheeler(mesh,id,color,lod,phase,steer,braking,night,lights,police) {
  const bike=id==='VEH_BIKE';
  const roll=lod===0,near=lod<2;
  const bar=(a,b,r1,r2,role,col)=>tube(mesh,a,b,r1,r2,role,col,lod);
  const forkHead=[0,bike?.79:.89,.47];
  for(const s of [-1,1]){
    const fork=s*(bike?.048:.091), tip=[fork+Math.sin(steer)*.11,.325,.681];
    bar(tip,[fork,.58,.58],bike?.015:.038,bike?.016:.035,chrome,aluminum);
    bar([fork,.58,.58],[fork,forkHead[1],forkHead[2]],bike?.019:.041,bike?.016:.040,trim,dark);
    bar([0,bike?.87:1.03,.44],[s*(bike?.27:.33),bike?.90:1.025,.38],.022,.019,chrome,aluminum);
    bar([s*.21,bike?.90:1.02,.385],[s*(bike?.31:.37),bike?.90:1.025,.37],.028,.028,trim,rubber);
  }
  if(bike){
    const crank=[0,.32,-.045], front=[0,.735,.48], seat=[0,.77,-.25], axle=[0,.32,-.68];
    for(const [a,b,r] of [[seat,front,.029],[front,crank,.035],[crank,seat,.025]])bar(a,b,r,r*.90,paint,color);
    for(const s of [-1,1]){
      const hub=[s*.052,.32,-.68],pedal=[s*.135,.32+Math.cos(phase+(s<0?Math.PI:0))*.115,-.045+Math.sin(phase+(s<0?Math.PI:0))*.115];
      bar(hub,[s*.038,.716,-.225],.014,.014,paint,color);
      bar(hub,[s*.039,.32,-.045],.017,.016,paint,color);
      bar(crank,pedal,.016,.020,chrome,aluminum);
      if(near)box(mesh,trim,...pedal,.106,.029,.078,rubber);
    }
    shell(mesh,[[-.39,.086,.786,.834,.019],[-.26,.081,.794,.842,.020],[-.105,.024,.789,.838,.016]],trim,'#303337',lod);
    if(near){
      bar(seat,[0,.81,-.25],.018,.018,chrome,aluminum);
      bar([.061,.285,-.675],[.064,.287,-.06],.009,.009,trim,'#5b6569');
      bar([.061,.350,-.675],[.064,.386,-.06],.009,.009,trim,'#5b6569');
      box(mesh,trim,0,.41,.058,.051,.16,.081,'#637864');
    }
  }else{
    shell(mesh,[[-.68,.12,.39,.64,.06],[-.50,.20,.32,.75,.09],[-.24,.211,.29,.82,.11],
      [.08,.172,.32,.85,.08],[.31,.208,.38,.88,.095],[.53,.151,.447,.774,.067],[.62,.093,.47,.72,.042]],paint,color,lod);
    shell(mesh,[[-.59,.12,.724,.815,.029],[-.39,.18,.730,.856,.037],[-.14,.17,.748,.808,.026],[.07,.095,.74,.794,.023]],trim,'#242832',lod);
    shell(mesh,[[-.19,.168,.282,.537,.063],[.18,.166,.288,.534,.068],[.31,.08,.315,.485,.047]],chrome,'#65747b',lod);
    shell(mesh,[[-.57,.080,.565,.655,.032],[-.38,.124,.575,.691,.047],[-.22,.09,.583,.654,.031]],trim,'#232b31',lod);
    for(const s of [-1,1]){
      if(!police&&near){
        panel(mesh,trim,'#313d45',[s*.208,.51,-.46],[s*.216,.56,-.20],[s*.179,.68,.17],[s*.162,.64,.21],[s*.180,.52,.02]);
        bar([s*.285,1.155,.34],[s*.251,1.022,.42],.015,.014,chrome,aluminum);
        box(mesh,trim,s*.281,1.132,.329,.109,.055,.053,'#37464e');
        box(mesh,glass,s*.281,1.145,.315,.091,.041,.035,'#4d6c7d');
      }
      bar([s*.136,.37,.27],[s*.235,.378,-.24],.028,.037,chrome,'#a2aeb6');
    }
    bar([.225,.378,-.22],[.225,.41,-.67],.066,.051,chrome,'#839099');
    if(roll)for(let i=0;i<4;i++)box(mesh,trim,0,.329+i*.038,.245,.329,.013,.041,'#3e4a52');
  }
  const [headX,headY,headZ]=lensPosition(id,1,0,police?'police':undefined);
  const [tailX,tailY,tailZ]=lensPosition(id,-1,0);
  lampModule(mesh,{x:headX,y:headY,z:headZ-.012,width:bike?.083:.247,height:bike?.053:.091,active:lights&&night,
    color:lights?(night?'#fff0cc':'#b8cbd5'):'#353f44',lod});
  lampModule(mesh,{x:tailX,y:tailY,z:tailZ+.012,width:bike?.076:.234,height:bike?.04:.070,active:lights&&(braking||night),
    color:lights?(braking?'#ff493b':night?'#e93429':'#9b2e32'):'#472930',sign:-1,kind:'tail',lod});
}

export function drawTransitBus(mesh,v,color,lod,doorOpen) {
  const {w,d}=vehicleDimensions('BUS'), x=w*.49, front=d*.491, back=-front, near=lod<2;
  shell(mesh,[[back,.67,.30,1.43,.15],[-d*.455,.795,.26,1.52,.14],[-d*.36,.83,.23,1.53,.13],
    [d*.35,.83,.23,1.53,.13],[d*.468,.79,.25,1.51,.14],[front,.68,.29,1.44,.13]],paint,color,lod);
  shell(mesh,[[back-.017,.68,.248,.43,.06],[-d*.437,.81,.229,.439,.045],
    [d*.437,.81,.229,.439,.045],[front+.016,.70,.254,.43,.052]],trim,'#303942',lod);
  const windY=.88, roofY=1.37;
  panel(mesh,trim,'#263740',[-.681,.83,front+.010],[.681,.83,front+.010],[.60,1.39,front+.014],[-.60,1.39,front+.014]);
  panel(mesh,glass,'#41647b',[-.643,windY,front+.020],[.641,windY,front+.020],[.579,roofY,front+.021],[-.579,roofY,front+.021]);
  panel(mesh,glass,'#334d61',[-.568,.92,back-.012],[.568,.92,back-.012],[.532,1.366,back-.019],[-.532,1.366,back-.019]);
  const stopDoorStart=d*.235, stopDoorEnd=d*.414;
  const doors=[[stopDoorStart,stopDoorEnd],[-d*.115,d*.057]];
  // Split the window bays at the door jambs, with a painted gap around each jamb.
  const passengerBays=[[-.409,-.282],[-.268,-.133],[.075,.216]];
  const driverBays=[[-.409,-.282],[-.268,-.137],[-.123,.005],[.019,.145],[.160,.285],[.302,.397]];
  for(const s of [-1,1]){
    const bays=s>0?passengerBays:driverBays;
    for(const [a,b] of bays){
      const side=s*x,start=a*d,end=b*d;
      panel(mesh,glass,'#3a586c',[side,.94,start],[side,.94,end],[side,1.353,end],[side,1.353,start]);
      if(near)panel(mesh,trim,'#202d36',[side,.915,start],[side,.915,end],[side,.928,end],[side,.928,start]);
    }
    box(mesh,trim,s*x,.434,0,.017,.067,d*.867,'#c0c9cb');
    box(mesh,trim,s*x,.446,-d*.16,.018,.028,d*.51,'#edf1ee');
    if(near){
      const nonSlip='#655e46';
      box(mesh,trim,s*x,.711,-d*.214,.020,.029,.33,nonSlip);
      box(mesh,trim,s*x,.708,d*.014,.022,.028,.21,nonSlip);
      tube(mesh,[s*.72,1.30,front-.15],[s*.959,1.24,front-.07],.020,.018,trim,dark,lod);
      box(mesh,glass,s*.934,1.088,front-.086,.128,.179,.086,'#435d6b');
      tube(mesh,[s*.42,.919,front+.031],[s*.16,1.156,front+.032],.010,.008,trim,dark,lod);
    }
  }
  // Two doors on the curb side. The boarding and alighting rows drive the open state.
  for(const [a,b] of doors){
    const side=x+.018, spread=(b-a)*.5, center=(a+b)/2;
    panel(mesh,trim,'#17282d',[side,.46,a],[side,.46,b],[side,1.38,b],[side,1.38,a]);
    const gap=doorOpen?spread*.77:.015;
    for(const s of [-1,1]){
      const inner=center+s*gap, outer=s>0?b-.014:a+.014;
      panel(mesh,glass,'#466277',[side+.012,.495,inner],[side+.012,.495,outer],[side+.012,1.337,outer],[side+.012,1.337,inner]);
      if(near)box(mesh,trim,side+.015,.607,(inner+outer)/2,.016,.036,Math.abs(outer-inner),'#d1b567');
    }
  }
  if(near){
    shell(mesh,[[-d*.28,.39,1.51,1.63,.039],[-d*.21,.44,1.51,1.65,.041],
      [d*.02,.44,1.51,1.65,.041],[d*.08,.37,1.51,1.62,.035]],trim,'#bdc8ce',lod);
    for(let k=0;k<5;k++)box(mesh,trim,0,1.648,-d*.195+k*.14,.64,.011,.019,'#73838e');
  }
  drawBusDisplay(mesh,v.line,front,near);
}

function drawBusDisplay(mesh,line,z,near) {
  const chars=String(line?.match(/\d+$/)?.[0]||'0').padStart(2,'0').slice(-2);
  const glyphs=['012345','12','01643','01236','5612','05623','056234','012','0123456','012356'];
  const segments=[[0,.031,.081,.008],[.041,.014,.008,.034],[.041,-.014,.008,.034],[0,-.031,.081,.008],[-.041,-.014,.008,.034],[-.041,.014,.008,.034],[0,0,.081,.008]];
  box(mesh,trim,0,1.393,z+.017,.685,.096,.028,'#17232a');
  for(const [j,ch] of [...chars].entries())for(const k of glyphs[Number(ch)]){
    const [dx,dy,w,h]=segments[Number(k)];
    box(mesh,near?'emissive':lamp,dx+(j-.5)*.131,1.436+dy-h/2,z+.038,w,h,.009,'#f1b950');
  }
}

export function drawTruck(mesh,v,color,lod) {
  const {w,d}=vehicleDimensions('VEH_TRUCK'),front=d*.495,near=lod<2;
  const military=v.service==='military',tow=v.service==='tow';
  shell(mesh,[[-d*.455,.50,.25,.457,.05],[-d*.40,.68,.22,.46,.06],[d*.40,.68,.22,.46,.06],[front,.62,.235,.43,.055]],trim,dark,lod);
  shell(mesh,[[d*.09,.70,.38,1.461,.093],[d*.16,.758,.34,1.532,.095],[d*.37,.795,.30,1.503,.12],[d*.47,.735,.35,1.42,.104],[front,.64,.377,1.333,.08]],paint,color,lod);
  panel(mesh,glass,'#547487',[-.598,.932,front+.010],[.598,.932,front+.010],[.555,1.323,front+.010],[-.555,1.323,front+.010]);
  box(mesh,trim,0,.446,front+.014,.76,.221,.043,'#263039');
  if(near)for(let j=0;j<4;j++)box(mesh,chrome,0,.47+j*.043,front+.042,.717,.008,.009,'#8997a1');
  for(const s of [-1,1]){
    // Split the glazing at the widest part of the cab so each pane stays outside the paint.
    const jambs=[[.172,.777,.94,1.398],[.37,.802,.949,1.392],[.423,.775,.951,1.339]];
    const panes=[[.184,.786,.972,1.365],[.37,.811,.977,1.368],[.410,.790,.981,1.314]];
    for(const [role,tint,stations] of [[trim,'#26343d',jambs],[glass,window,panes]]){
      for(let i=1;i<stations.length;i++){
        const [a,ax,ay,topA]=stations[i-1], [b,bx,by,topB]=stations[i];
        panel(mesh,role,tint,[s*ax,ay,d*a],[s*bx,by,d*b],[s*bx,topB,d*b],[s*ax,topA,d*a]);
      }
    }
    box(mesh,trim,s*.797,.363,d*.155,.095,.061,.38,'#333f49');
    if(near){
      box(mesh,trim,s*.801,.873,d*.164,.022,.032,.12,'#252f35');
      tube(mesh,[s*.709,1.29,front-.12],[s*.98,1.213,front-.045],.022,.018,trim,dark,lod);
      box(mesh,glass,s*.963,1.071,front-.073,.13,.196,.083,'#536f80');
    }
  }
  if(tow){
    shell(mesh,[[-d*.523,.671,.376,.49,.049],[-d*.401,.808,.461,.573,.048],[d*.071,.80,.614,.733,.051]],chrome,'#858e96',lod);
    for(const s of [-1,1]){
      tube(mesh,[s*.69,.493,-d*.516],[s*.83,.732,d*.073],.020,.031,trim,'#343f49',lod);
      if(near)for(let k=0;k<6;k++)box(mesh,trim,s*.57,.535+k*.021,-d*.36+k*.238,.18,.021,.042,'#535d62');
    }
    box(mesh,trim,0,.723,d*.041,.39,.14,.20,'#263541');
    tube(mesh,[0,.79,d*.02],[0,.484,-d*.501],.012,.012,chrome,'#555d62',lod);
    return;
  }
  if(military){
    shell(mesh,[[-d*.50,.705,.44,.89,.063],[-d*.43,.81,.44,.96,.054],[d*.067,.80,.45,.96,.051]],paint,'#626d4b',lod);
    shell(mesh,[[-d*.49,.69,.83,1.391,.21],[-d*.44,.754,.83,1.463,.22],[d*.05,.76,.84,1.461,.22]],trim,'#525e43',lod);
    if(near)for(let i=0;i<5;i++)for(const s of [-1,1]){
      const z=-d*.409+i*d*.105;
      tube(mesh,[s*.758,.825,z],[s*.752,1.233,z],.012,.013,trim,'#777e5d',lod);
      box(mesh,trim,s*.808,.63,z,.013,.031,.084,'#313d2a');
    }
    return;
  }
  shell(mesh,[[-d*.498,.745,.45,1.398,.095],[-d*.462,.814,.434,1.477,.075],[d*.064,.811,.438,1.477,.075],[d*.089,.735,.473,1.405,.083]],paint,'#bac3c8',lod);
  for(const s of [-1,1]){
    panel(mesh,trim,'#8798a3',[s*.817,.5,-d*.461],[s*.817,.5,d*.06],[s*.817,.555,d*.06],[s*.817,.555,-d*.461]);
    if(near)for(let i=0;i<8;i++)box(mesh,trim,s*.819,.57+i*.099,-d*.195,.01,.010,d*.496,'#93a0a8');
  }
  if(near){
    box(mesh,trim,0,.508,-d*.507,.036,.851,.021,'#626f77');
    for(const s of [-1,1])box(mesh,chrome,s*.105,.784,-d*.51,.105,.035,.022,'#7f8b90');
  }
}

export function drawAmbulance(mesh,color,lod) {
  const {w,d}=vehicleDimensions('VEH_CAR'),front=d*.496,back=-d*.494,near=lod<2;
  shell(mesh,[[back,.58,.24,1.29,.096],[-d*.44,.657,.232,1.40,.09],[-d*.32,.671,.225,1.422,.111],
    [.05,.671,.225,1.422,.111],[d*.22,.648,.223,1.308,.091],[d*.36,.64,.224,1.015,.076],
    [d*.47,.63,.245,.735,.073],[front,.565,.267,.687,.072]],paint,color,lod);
  const windscreen=[ [.234,1.304,.531],[.36,1.039,.532],[.419,.888,.497] ];
  for(let i=1;i<windscreen.length;i++){
    const [za,ya,xa]=windscreen[i-1], [zb,yb,xb]=windscreen[i];
    panel(mesh,glass,i===1?'#3c5d73':'#46697c',[-xa,ya,d*za],[xa,ya,d*za],[xb,yb,d*zb],[-xb,yb,d*zb]);
  }
  if(near)for(const s of [-1,1])tube(mesh,[s*.343,.905,d*.415],[s*.119,1.011,d*.374],.010,.007,trim,'#293843',lod);
  box(mesh,trim,0,.319,front+.028,w*.69,.12,.051,'#37414b');
  box(mesh,trim,0,.49,front+.011,w*.44,.101,.018,'#25323c');
  if(near)for(let i=0;i<3;i++)box(mesh,chrome,0,.512+i*.025,front+.025,w*.4,.005,.011,aluminum);
  for(const s of [-1,1]){
    const x=s*.680;
    panel(mesh,glass,window,[x,.865,.048],[x,.866,d*.329],[x,1.02,d*.336],[x,1.296,d*.208],[x,1.311,.05]);
    panel(mesh,glass,window,[x,.951,-d*.417],[x,.951,-d*.169],[x,1.24,-d*.169],[x,1.24,-d*.417]);
    box(mesh,trim,x,.579,-.155,.015,.121,d*.835,'#b03642');
    const mark=x+s*.013,center=-d*.316;
    panel(mesh,trim,'#ce3d49',[mark,1.009,center-.025],[mark,1.009,center+.025],[mark,1.181,center+.025],[mark,1.181,center-.025]);
    for(const side of [-1,1]){
      const a=center+side*.025,b=center+side*.115;
      panel(mesh,trim,'#ce3d49',[mark,1.069,a],[mark,1.069,b],[mark,1.121,b],[mark,1.121,a]);
    }
    if(near){
      box(mesh,trim,x,.727,-d*.062,.014,.021,.118,'#46545d');
      box(mesh,chrome,x,.433,-d*.184,.014,.020,.88,'#a8b4b9');
      box(mesh,glass,s*.708,1.011,d*.273,.137,.118,.105,'#526f7c');
      panel(mesh,glass,window,[s*.05,.905,back-.010],[s*.47,.905,back-.010],[s*.47,1.234,back-.011],[s*.052,1.234,back-.011]);
    }
  }
  box(mesh,trim,0,.344,back-.023,w*.81,.075,.060,'#3c454a');
  box(mesh,trim,0,.59,back-.011,w*.86,.102,.018,'#ad3c46');
  if(near)box(mesh,trim,0,.758,back-.020,.018,.482,.014,'#5d6466');
}

export function drawFleetServiceKit(mesh,v,lod,time) {
  const kind=v.service;
  const {w,d}=vehicleDimensions(v.id);
  const near=lod<2,flash=Math.floor(time*4)%2===0;
  const kit=(x,y,z,ww,hh,depth,base,active,lit)=>{
    box(mesh,active?'emissive':lamp,x,y,z,ww,hh,depth,active?lit:base);
    if(near)panel(mesh,chrome,active?lit:'#a4b8c2',
    [x-ww*.405,y+hh*.53,z-depth*.30],[x+ww*.405,y+hh*.53,z-depth*.30],
    [x+ww*.405,y+hh*.53,z+depth*.30],[x-ww*.405,y+hh*.53,z+depth*.30]);
  };
  if(kind==='tow'){
    box(mesh,trim,0,1.488,d*.29,.72,.036,.17,'#27343f');
    kit(0,1.535,d*.29,.644,.052,.145,'#aa7831',v.priority&&flash,'#ffce69');
    return;
  }
  if(kind!=='ambulance'&&kind!=='police')return;
  const emergency=kind==='ambulance',y=emergency?1.405:1.058,z=emergency?-.09:-.115;
  box(mesh,trim,0,y,z,.858,.036,.182,'#263a47');
  kit(-.208,y+.044,z,.379,.063,.151,'#9c3545',v.priority&&flash,'#ff534f');
  kit(.208,y+.044,z,.379,.063,.151,'#476c9d',v.priority&&!flash,'#54b4ff');
  if(emergency){
    for(const s of [-1,1])kit(s*.495,1.263,-d*.501,.194,.063,.025,'#8c3341',v.priority&&((s<0)===flash),'#ff5750');
    return;
  }
  for(const s of [-1,1]){
    const side=s*w*.496;
    panel(mesh,trim,'#245a8a',[side,.42,-d*.34],[side,.405,d*.21],[side,.44,d*.37],[side,.535,d*.29],[side,.532,-d*.34]);
    panel(mesh,trim,'#8cb7c9',[side+s*.003,.415,-d*.235],[side+s*.003,.417,d*.204],
      [side+s*.003,.430,d*.205],[side+s*.003,.427,-d*.233]);
    if(near)panel(mesh,trim,'#e3e7e2',[side+s*.004,.45,-.12],[side+s*.004,.45,.10],[side+s*.004,.493,.10],[side+s*.004,.493,-.12]);
  }
}

export function carRoadDetail(mesh,id,w,d,lod,roofHeight) {
  // Details run on or just outside the body surfaces, with reduced parts in the far view.
  const sRange=[-1,1],near=lod<2,tail=-d*.505;
  if(id==='TAXI'){
    shell(mesh,[[-.287,.178,roofHeight-.018,roofHeight+.048,.025],
      [-.246,.204,roofHeight-.02,roofHeight+.107,.031],
      [-.074,.204,roofHeight-.02,roofHeight+.103,.031],[-.043,.159,roofHeight-.018,roofHeight+.044,.023]],trim,'#ede0ae',lod);
    if(near)box(mesh,lamp,0,roofHeight+.047,-.041,.276,.034,.018,'#fff0b6');
    for(const s of sRange)panel(mesh,trim,'#795332',[s*w*.50,.42,-d*.31],[s*w*.50,.42,d*.25],[s*w*.50,.452,d*.25],[s*w*.50,.452,-d*.31]);
  }
  if(!near)return;
  for(const s of sRange){
    const outer=s*w*.487;
    panel(mesh,trim,'#262e35',[outer,.275,-d*.283],[outer,.266,d*.280],[outer,.245,d*.282],[outer,.25,-d*.286]);
    if(id!=='VEH_EV')box(mesh,chrome,s*w*.23,.264,tail,.105,.036,.026,'#87969e');
    else box(mesh,trim,s*w*.26,.303,tail,.111,.031,.021,'#58636c');
  }
  if(id==='VEH_LUX'||id==='VEH_EV')box(mesh,chrome,0,.627,-d*.492,w*.30,.009,.018,'#899daa');
}
