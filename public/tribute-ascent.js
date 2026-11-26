// Choose the shoulder and the point of ascent together, before the embrace.
export function directAscent(start,player,face,edgeDepth,halfWidth,toLocal,point,blocked){
 const right=face.clone().set(face.z,0,-face.x);
 let best=null;
 for(const angle of [0,.24,-.24,.48,-.48,.72,-.72]){
  const facing=face.clone().multiplyScalar(Math.cos(angle)).addScaledVector(right,Math.sin(angle));
  const across=facing.clone().set(facing.z,0,-facing.x);
  for(const side of [1,-1]){
   const hug=player.clone().addScaledVector(facing,-.44).addScaledVector(across,side*.49);hug.y=0;
   const h=toLocal(hug),edgeLane=Math.max(-halfWidth,Math.min(halfWidth,h.u));
   for(let j=0;j<=40;j++){
    const lane=Math.max(-halfWidth,Math.min(halfWidth,edgeLane+(j%2?1:-1)*Math.ceil(j/2)*.14));
    const goal=point(lane,edgeDepth,0);
    const dx=goal.x-hug.x,dz=goal.z-hug.z,len=Math.hypot(dx,dz);
    const fraction=Math.max(0,Math.min(1,((player.x-hug.x)*dx+(player.z-hug.z)*dz)/(len*len||1)));
    const clearance=Math.hypot(hug.x+dx*fraction-player.x,hug.z+dz*fraction-player.z);
    const approachX=hug.x-start.x,approachZ=hug.z-start.z;
    const f=Math.max(0,Math.min(1,((player.x-start.x)*approachX+(player.z-start.z)*approachZ)/(approachX**2+approachZ**2||1)));
    const entryGap=Math.hypot(start.x+approachX*f-player.x,start.z+approachZ*f-player.z);
    let score=len+.12*Math.hypot(approachX,approachZ)+.08*Math.abs(angle)
       +900*Math.max(0,.64-clearance)+600*Math.max(0,Math.min(.57,start.distanceTo(player))-entryGap)
       +800*Math.max(0,h.v-edgeDepth-.06);
    if(best&&score>=best.score)continue;
    const n=Math.max(1,Math.ceil(len/.13));
    for(let k=0;k<=n;k++)if(blocked(hug.x+dx*k/n,hug.z+dz*k/n))score+=10;
    if(!best||score<best.score)best={score,hug,lane,yaw:Math.atan2(facing.x,facing.z),side};
   }
  }
 }
 return best;
}
export function straightWalk(from,to){
 return {length:Math.hypot(to.x-from.x,to.z-from.z),at(t,out){return out.lerpVectors(from,to,Math.max(0,Math.min(1,t)));}};
}