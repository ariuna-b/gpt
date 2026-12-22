export function validZone(z){
 return !!z && Number.isFinite(z.latitude)&&Math.abs(z.latitude)<=90&&Number.isFinite(z.longitude)&&Math.abs(z.longitude)<=180&&Number.isSafeInteger(z.radiusMeters)&&z.radiusMeters>0;
}
export function distance(z,p){
 if(!validZone(z)||!p||!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude))return Infinity;
 const r=Math.PI/180;
 const a=Math.sin((p.latitude-z.latitude)*r/2)**2+Math.cos(p.latitude*r)*Math.cos(z.latitude*r)*Math.sin((p.longitude-z.longitude)*r/2)**2;
 return 12742000*Math.asin(Math.sqrt(Math.min(1,a)));
}
