// Game policy; counts authoritative completed NPC journeys, never render objects or sold tickets.
export function dispatchStatus(train,riders,now,seatCapacity){
 const ids=[...new Set(train.manifest)].filter(id=>id!=='player'&&riders.some(j=>j.owner===id&&j.trainId===train.id&&j.stage==='aboard'));
 const validSeats=Number.isInteger(seatCapacity)&&seatCapacity>0;
 const elapsed=Number.isFinite(train.waitStartedAt)?Math.max(0,now-train.waitStartedAt):0;
 const loadReady=validSeats&&ids.length*5>seatCapacity*3,timeReady=elapsed>=20;
 return {onboardNpcIds:ids,onboardNpcCount:ids.length,seatCapacity,minimumNpcForEarlyDeparture:validSeats?Math.floor(seatCapacity*3/5)+1:null,
 elapsedGameMinutes:elapsed,waitStartedAtAbsoluteGameMinute:train.waitStartedAt??null,loadReady,timeReady,eligible:loadReady||timeReady,
 configError:validSeats?null:'INVALID_SEAT_CAPACITY',reason:loadReady?'LOAD_GT_60':timeReady?'WAIT_20':'WAIT_DEMAND'};
}
