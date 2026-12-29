import {dateKey} from './theme';
import {hours} from './roster';

export const dailyRate=90000;
export const money=n=>Math.round(n).toLocaleString('en-US')+' ₮';
export function payPeriod(today){
  const year=today.getFullYear(),month=today.getMonth(),first=today.getDate()<=15;
  const start=dateKey(new Date(year,month,first?1:16));
  const end=dateKey(first?new Date(year,month,15):new Date(year,month+1,0));
  return {start,end,label:start.slice(5).replace('-','.')+' – '+end.slice(5).replace('-','.')};
}
export function paySummary(entries,today){
  const period=payPeriod(today);
  const totals=new Map();
  for(const entry of entries){
    if(entry.status && entry.status!=='approved')continue;
    const day=dateKey(entry.workDate?.toDate?.()||entry.workDate);
    if(day<period.start||day>period.end)continue;
    totals.set(day,(totals.get(day)||0)+entry.hours);
  }
  const days=Array.from(totals,([day,worked])=>{
    const [open,close]=hours(day).split(' – ').map(t=>parseInt(t,10));
    const duration=close-open;
    return {day,worked,duration,pay:Math.round(dailyRate*worked/duration)};
  }).sort((a,b)=>b.day.localeCompare(a.day));
  return {period,days,total:days.reduce((sum,d)=>sum+d.pay,0)};
}
