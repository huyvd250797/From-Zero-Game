import {COLLECTION} from './vehicle-collection.js';
import {vehicleTypes} from './transport-state.js';

const colors={VEH_BIKE:'#3e8677',VEH_MOTO:'#ae3942',VEH_CAR:'#e2e5e7',VEH_EV:'#6194a4',
  VEH_LUX:'#343f52',VEH_TRUCK:'#b7a38a'};
const groups={private:'Dân dụng',transit:'Giao thông công cộng',service:'Dịch vụ đô thị'};
export const FLEET_GROUPS=Object.freeze(groups);

export const FLEET_PREVIEWS=Object.freeze([
  ...vehicleTypes.map(v=>({key:v.id,id:v.id,name:v.name,color:COLLECTION[v.id]?.color||colors[v.id],group:'private'})),
  {key:'BUS',id:'BUS',name:'Xe buýt An Lạc',color:'#3880bf',line:'BUS_02',group:'transit'},
  {key:'TAXI',id:'TAXI',name:'Taxi An Lạc',color:'#e2b746',group:'transit'},
  {key:'police-bike',id:'VEH_MOTO',name:'Honda CB250P · CSGT',color:'#f4f3ea',group:'service',service:'police'},
  {key:'police-car',id:'VEH_LUX',name:'VinFast Lux A2.0 · Tuần tra',color:'#eef2ef',group:'service',service:'police'},
  {key:'ambulance',id:'VEH_CAR',name:'Xe cấp cứu',color:'#e9efed',group:'service',service:'ambulance'},
  {key:'fire',id:'VEH_TRUCK',name:'Xe chữa cháy An Lạc',color:'#c52d2f',group:'service',service:'fire'},
  {key:'tow',id:'VEH_TRUCK',name:'Xe cứu hộ sàn trượt',color:'#e7b340',group:'service',service:'tow'},
  {key:'military',id:'VEH_TRUCK',name:'Xe vận tải hậu cần',color:'#65734a',group:'service',service:'military'},
].map(Object.freeze));
