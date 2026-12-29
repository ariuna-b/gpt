import {startOfWeek,addDays} from './theme';

export function fiveWeeks(today) {
  const monday=startOfWeek(today);
  return Array.from({length:35},(_,i)=>addDays(monday,i));
}

export function hours(day) {
  return day.endsWith('-12-31') ? '10:00 – 18:00' : '10:00 – 21:00';
}

export function defaults(day) {
  const roles = ['Cashier', 'MM'];
  if (new Date(day + 'T12:00:00').getDay() % 6 === 0) roles.push('Ariu');
  return roles.map(role => ({role, uid:''}));
}

export function personal(day, uid, records, legacy) {
  const slots = records[day];
  if (!slots) return legacy || 'Товлоогүй';
  return slots.flatMap(s=>parts(day,s)).filter(p=>p.uid===uid)
    .sort((a,b)=>a.start.localeCompare(b.start)).map(p=>p.start+' – '+p.end).join('\n') || 'Амралт';
}

export function parts(day,s) {
  const [start,end]=hours(day).split(' – ');
  return s.split ? [
    {start,end:s.split,uid:s.uid,field:'uid',role:s.role},
    {start:s.split,end,uid:s.secondUid,field:'secondUid',role:s.role}
  ] : [{start,end,uid:s.uid,field:'uid',role:s.role}];
}

export function conflict(day,slots,index,next) {
  const others=slots.flatMap((s,i)=>i===index?[]:parts(day,s));
  return parts(day,next).some(p=>p.uid && others.some(q=>
    p.uid===q.uid && p.start<q.end && q.start<p.end));
}

export function splitAt(day,slot,time) {
  const [start,end]=hours(day).split(' – ');
  if(!/^[0-2][0-9]:[0-5][0-9]$/.test(time)||time<=start||time>=end)return null;
  return {...slot,split:time,secondUid:slot.secondUid||''};
}

export function assign(slots, index, uid, field='uid') {
  return slots.map((s,i) => i === index ? {...s,[field]:uid} : s);
}
