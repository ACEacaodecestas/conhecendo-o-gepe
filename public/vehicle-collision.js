// Separating-axis test for the complete vehicle footprint, including rotated gates.
export function vehicleOverlap(x,z,yaw,width,length,o,padding=.05){
 if(o.enabled===false)return false;
 let ox=o.x,oz=o.z,ow=o.w,ol=o.d,oa=o.yaw||0;
 if(o.kind==='door'&&Number.isFinite(o.doorAx)){
  ox=(o.doorAx+o.doorBx)/2;oz=(o.doorAz+o.doorBz)/2;
  ow=2*(o.doorHalfThickness||.1);ol=Math.hypot(o.doorBx-o.doorAx,o.doorBz-o.doorAz);
  oa=Math.atan2(o.doorBx-o.doorAx,o.doorBz-o.doorAz);
 }else if(o.halfWidth){ow=2*o.halfWidth;ol=2*o.halfLength;}
 const a=[[Math.cos(yaw),-Math.sin(yaw)],[Math.sin(yaw),Math.cos(yaw)]];
 const b=[[Math.cos(oa),-Math.sin(oa)],[Math.sin(oa),Math.cos(oa)]];
 const dot=(v,w)=>v[0]*w[0]+v[1]*w[1];
 for(const axis of [...a,...b]){
  const ra=(width/2+padding)*Math.abs(dot(axis,a[0]))+(length/2+padding)*Math.abs(dot(axis,a[1]));
  const rb=ow/2*Math.abs(dot(axis,b[0]))+ol/2*Math.abs(dot(axis,b[1]));
  if(Math.abs((ox-x)*axis[0]+(oz-z)*axis[1])>=ra+rb)return false;
 }
 return true;
}
export function withinBounds(x,z,yaw,width,length,bounds){
 const ex=Math.abs(Math.cos(yaw))*width/2+Math.abs(Math.sin(yaw))*length/2;
 const ez=Math.abs(Math.sin(yaw))*width/2+Math.abs(Math.cos(yaw))*length/2;
 return x-ex>=bounds[0]&&x+ex<=bounds[1]&&z-ez>=bounds[2]&&z+ez<=bounds[3];
}
export function recoverySpot(car,obstacles,bounds){
 const spots=[];
 for(const z of [-45,-52,-56])for(const x of [-8,0,8,16,24])spots.push({x,z,yaw:Math.PI});
 spots.sort((a,b)=>Math.hypot(a.x-car.col.x,a.z-car.col.z)-Math.hypot(b.x-car.col.x,b.z-car.col.z));
 return spots.find(p=>withinBounds(p.x,p.z,p.yaw,car.col.halfWidth*2,car.col.halfLength*2,bounds)&&!obstacles.some(o=>o!==car.col&&vehicleOverlap(p.x,p.z,p.yaw,car.col.halfWidth*2,car.col.halfLength*2,o,.7)));
}
export function moveVehicle(car,dt,obstacles,bounds){
 const startYaw=car.group.rotation.y,dist=car.speed*dt;
 const change=Math.tan(car.steer)*dist/2.65;
 const count=Math.max(1,Math.ceil((Math.abs(dist)+Math.abs(change)*car.col.halfLength)/.065));
 let travelled=0;
 for(let i=0;i<count;i++){
  const yaw=car.group.rotation.y+change/count;
  const x=car.group.position.x+Math.sin(yaw)*dist/count,z=car.group.position.z+Math.cos(yaw)*dist/count;
  if(!withinBounds(x,z,yaw,car.col.halfWidth*2,car.col.halfLength*2,bounds)||obstacles.some(o=>o!==car.col&&vehicleOverlap(x,z,yaw,car.col.halfWidth*2,car.col.halfLength*2,o))){
   car.speed=0;break;
  }
  car.group.position.set(x,0,z);car.group.rotation.y=yaw;travelled+=dist/count;
 }
 const yaw=car.group.rotation.y;
 Object.assign(car.col,{x:car.group.position.x,z:car.group.position.z,yaw,
  w:Math.abs(Math.cos(yaw))*car.col.halfWidth*2+Math.abs(Math.sin(yaw))*car.col.halfLength*2,
  d:Math.abs(Math.sin(yaw))*car.col.halfWidth*2+Math.abs(Math.cos(yaw))*car.col.halfLength*2});
 return travelled;
}