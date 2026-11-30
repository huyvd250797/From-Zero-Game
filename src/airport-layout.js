export const AIR_CARGO_GATE=Object.freeze({x:208,z:704});
export const ALX={id:'ALX',name:'Sân bay quốc tế An Lạc',x:141,z:708,door:[141,708],w:32,d:18,type:'BTY_AIRPORT',icon:'✈',hours:[0,1440],district:'REG_7_4'};
export const AIRFIELD={y:6.3,runway:{id:'ALX-R1',x1:26,x2:244,z:750,width:11},taxiZ:737,metro:{x:117,z:708},stands:[100,128,161,191].map((x,i)=>({id:'A'+(i+1),x,z:726})),terminal:{x:141,z:715}};
export const DESTINATION={id:'HMT',name:'Hải Minh',fare:275000,layover:65};
export const AIRCRAFT=[
 {id:'ALX-N01',airline:'An Lạc Airways',code:'AL',kind:'Thân hẹp',name:'Sen 210',size:8.8,span:7.7,seats:18,color:0x16868c,pace:1},
 {id:'ALX-W02',airline:'An Lạc Airways',code:'AL',kind:'Thân rộng',name:'Sen 780',size:11.8,span:11.4,seats:30,color:0x24596d,pace:.85},
 {id:'ALX-P03',airline:'Gió Việt',code:'GV',kind:'Cánh quạt',name:'Tre 72',size:7.1,span:8.1,seats:12,color:0x6879b2,pace:.78},
 {id:'ALX-C04',airline:'An Lạc Cargo',code:'AC',kind:'Hàng hóa',name:'Long 700F',size:10.9,span:10.5,seats:0,color:0xb47243,pace:.87}
];
const y=AIRFIELD.y;
export const point=(x,z,h=y)=>({x,y:h,z});
export const insideAirport=(x,z)=>x>=26&&x<=246&&z>=706&&z<=757;
export const groundRoutes=i=>{
 const x=AIRFIELD.stands[i].x,h=55+i*11;
 return {
  taxiOut:[point(x,726),point(x,732),point(x-5,737),point(35,737),point(29,742),point(29,747),point(34,750)],
  takeoff:[point(34,750),point(100,750),point(160,750),point(190,750,y+3),point(244,750,18)],
  climb:[point(244,750,18),point(324,753,h),point(520,756,h),point(766,755,h)],
  approach:[point(766,755,h),point(660,754,h),point(490,754,h-5),point(330,750,35),point(251,750,13)],
  landing:[point(251,750,13),point(232,750,9),point(205,750,y),point(123,750),point(46,750),point(34,750)],
  taxiIn:[point(34,750),point(28,745),point(30,740),point(41,737),point(x-6,737),point(x,732),point(x,726)]
 };
};
// Each threshold marks a walkable landing along the terminal's continuous ramp.
export const floorRoute=[
 {...point(141,708,4.7),floor:1},{...point(141,710),floor:1},
 {...point(137,715,y+1.4),floor:2},{...point(141,718,y+2.8),floor:3},
 {...point(147,714,y+4.2),floor:4},{...point(150,718,y+4.2),floor:4},
 {...point(144,720,y+2.8),floor:3}
];
export const gateWalk=i=>{
 const x=AIRFIELD.stands[i].x;
 return [floorRoute.at(-1),{...point(x,721,y+1.4),floor:2},{...point(x-2,725,y+.35),floor:1},{...point(x,726,y+1.45),floor:1}];
};
export const onAirportDoor=pos=>Math.hypot(pos.x-ALX.x,pos.z-ALX.z)<2.8;
