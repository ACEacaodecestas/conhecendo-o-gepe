// Plan in the floor plane. The hug starts inside normal walking clearance.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function segmentGap(a,b,p){
 const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z);
}
export function tributeRoute(start,requested,player,blocked=()=>false){
 const radius=1.04,ring=1.12,make=(x,z)=>start.clone().set(x,start.y,z);
 const startGap=distance(start,player),endGap=distance(requested,player);
 const polar=(a,r)=>make(player.x+r*Math.cos(a),player.z+r*Math.sin(a));
 const startAngle=Math.atan2(start.z-player.z,start.x-player.x);
 const end=requested.clone();
 if(endGap<ring){
  const heading=endGap>.01?Math.atan2(end.z-player.z,end.x-player.x):startAngle;
  const alternatives=Array.from({length:32},(_,i)=>polar(heading+2*Math.PI*i/32,ring+.03)).filter(p=>!blocked(p));
  const chosen=alternatives.sort((a,b)=>distance(a,end)-distance(b,end))[0]||polar(heading,ring+.03);
  end.x=chosen.x;end.z=chosen.z;
 }
 let best=null;
 function consider(points){
  let cost=0,total=0;const lengths=[0];
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],len=distance(a,b);
   // The first step may leave an embrace, but may never cut in toward Aislan.
   if(segmentGap(a,b,player)<Math.min(i===1?startGap:radius,radius)-.0002)return;
   total+=len;lengths.push(total);
   const samples=Math.max(1,Math.ceil(len/.14));
   for(let j=1;j<=samples;j++){const t=j/samples;if(blocked({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}))cost+=4;}
  }
  cost+=total;
  if(!best||cost<best.cost)best={points,lengths,total,cost};
 }
 consider([start,end]);
 if(!best||best.cost>best.total){
  // Try a short lateral release on both sides, then follow the outside of the circle.
  const count=32,step=2*Math.PI/count;
  for(let offset=-7;offset<=7;offset++){
   const first=startAngle+offset*step,entry=polar(first,ring);
   if(segmentGap(start,entry,player)<Math.min(startGap,radius)-.0002)continue;
   for(const sign of [-1,1]){
    const chain=[start,entry];
    for(let j=0;j<count;j++){
     if(j)chain.push(polar(first+sign*j*step,ring));
     const last=chain[chain.length-1];
     if(segmentGap(last,end,player)>=radius)consider([...chain,end]);
    }
   }
  }
 }
 if(!best)throw Error('Percurso da homenagem sem saída');
 return {length:best.total,at(t,out){
  const d=Math.min(1,Math.max(0,t))*best.total;let i=1;
  while(i<best.points.length-1&&best.lengths[i]<d)i++;
  const frac=(d-best.lengths[i-1])/(best.lengths[i]-best.lengths[i-1]||1);
  out.lerpVectors(best.points[i-1],best.points[i],frac);out.y=start.y+(end.y-start.y)*t;
  return out;
 }};
}
