// Distances for the feet are in world units, relative to their scanned rest pose.
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
export const approachGap=.52;
export const landingGap=.61;
export function stairPose(t){
 const travel=approachGap+landingGap;
 const body=travel*(.47*ease(.15,.53,t)+.53*ease(.53,.96,t));
 const height=.4*ease(.36,.80,t);
 const lead=travel*ease(.15,.44,t),trail=travel*ease(.69,.96,t);
 const lift=(a,b,c,d,t)=>.48*ease(a,b,t)-.08*ease(c,d,t);
 return {body,height,crouch:.036*Math.sin(Math.PI*t)**2,
  feet:[{forward:lead-body,up:lift(.01,.15,.42,.51,t)-height},
        {forward:trail-body,up:lift(.51,.69,.94,1,t)-height}]};
}
// A measured departure and arrival with a constant cruising speed between them.
export function walkingPace(distance){
 const speed=.94;
 const ramp=Math.min(.68,distance/speed);
 const duration=distance/speed+ramp;
 // Integral of the smoothstep velocity curve. Both joins have zero acceleration.
 const rampDistance=u=>speed*ramp*(u*u*u-.5*u*u*u*u);
 return {duration,progress(time){
  if(distance<.00001)return 1;
  const t=Math.max(0,Math.min(duration,time));
  if(t<ramp)return rampDistance(t/ramp)/distance;
  if(t>duration-ramp)return 1-rampDistance((duration-t)/ramp)/distance;
  return (speed*(t-ramp*.5))/distance;
 }};
}
export const strideLength=1.18;
export function walkFoot(cycle){
 const t=((cycle%1)+1)%1,stance=.60;
 const reach=strideLength*stance*.5;
 if(t<stance)return {forward:reach-strideLength*t,up:0,pitch:0};
 const f=(t-stance)/(1-stance),arc=Math.sin(Math.PI*f);
 const lift=arc*arc;
 return {forward:-reach-strideLength*(1-stance)*f+strideLength*ease(0,1,f),
  up:.105*lift*(1+.23*Math.cos(Math.PI*f)),pitch:.21*lift*Math.cos(Math.PI*f)};
}
// Two-link sagittal IK. Ankle counterrotation keeps the scanned shoes level.
export function aimLeg(leg,forward,up){
 const a=leg.knee.position,b=leg.ankle.position;
 const len1=Math.hypot(a.y,a.z),len2=Math.hypot(b.y,b.z);
 const z=a.z+b.z+forward,y=a.y+b.y+up;
 const d=Math.max(.001,Math.min(len1+len2-.000001,Math.hypot(y,z)));
 const acos=x=>Math.acos(Math.max(-1,Math.min(1,x)));
 const upper=Math.atan2(z,-y)+acos((len1*len1+d*d-len2*len2)/(2*len1*d));
 const lower=upper-(Math.PI-acos((len1*len1+len2*len2-d*d)/(2*len1*len2)));
 leg.thigh.rotation.x=Math.atan2(a.z,-a.y)-upper;
 leg.knee.rotation.x=Math.atan2(b.z,-b.y)-lower-leg.thigh.rotation.x;
 leg.ankle.rotation.x=-leg.thigh.rotation.x-leg.knee.rotation.x;
}