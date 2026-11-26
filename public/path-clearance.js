import * as T from './three.module.js';
// Move a perimeter path outward around trunk bases, retaining a continuous closed loop.
export function avoidTreePath(curve,solids,radius){
 const length=curve.getLength(),points=[],n=Math.ceil(length/.24);
 const trunks=solids.filter(o=>o.kind==='tree');
 for(let i=0;i<n;i++){
  const p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n);
  const normal=new T.Vector3(t.z,0,-t.x);
  // Outer side of the property is consistently away from its center.
  if(normal.x*p.x+normal.z*(p.z+11)<0)normal.negate();
  let offset=0;
  for(const o of trunks){
   const dx=o.x-p.x,dz=o.z-p.z,along=dx*t.x+dz*t.z,lateral=dx*normal.x+dz*normal.z;
   const clearance=radius+Math.hypot(o.w,o.d)/2+.13;
   const range=clearance+1.25;
   if(Math.abs(along)>=range||Math.abs(lateral)>clearance)continue;
   const taper=.5+.5*Math.cos(Math.PI*along/range);
   offset=Math.max(offset,(lateral+clearance+.25)*taper);
  }
  p.addScaledVector(normal,offset);points.push(p);
 }
 const result=new T.CatmullRomCurve3(points,true,'centripetal');result.arcLengthDivisions=points.length*2;result.updateArcLengths();return result;
}
export function segmentDistance(a,b,p){
 const dx=b.x-a.x,dz=b.z-a.z;
 const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z);
}