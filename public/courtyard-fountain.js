import * as T from './three.module.js';

export function createCourtyardFountain(scene,compat){
 const root=new T.Group();root.position.set(5,0,10);scene.add(root);
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 function mesh(geo,color,extra={}){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.78,...extra}));
  m.userData.fountainSurface=true;root.add(m);return m;
 }
 function turned(profile,color,count=compat?24:56,extra={}){
  return mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),count),color,{side:T.DoubleSide,...extra});
 }
 // Travertine plinth, shadow line and rounded coping share a circular footprint.
 turned([[.02,.02],[4.01,.02],[4.13,.09],[4.13,.16],[4,.22],[3.98,.46],[4.14,.49],[4.17,.55],[4.12,.61],[3.88,.61],[3.82,.55],[3.80,.25],[.02,.25]],'#c5b79e');
 turned([[4.007,.22],[4.012,.25],[4.006,.29]],'#a5957e');
 turned([[.52,.27],[.59,.36],[.59,.48],[.49,.55],[.42,.57],[.34,.70],[.29,.99],[.31,1.22],[.44,1.31],[.50,1.36]],'#b8a58a');
 turned([[.25,1.26],[.48,1.30],[.72,1.41],[.96,1.58],[1.14,1.65],[1.17,1.72],[1.12,1.77],[1.02,1.74],[.78,1.56],[.34,1.43]],'#d6c6ac');
 turned([[.29,1.49],[.22,1.78],[.18,1.96],[.10,2.06],[.08,2.12]],'#b2a085');
 const tiles=compat?24:48,rings=compat?5:15,geo=new T.BufferGeometry(),pts=[],colors=[],idx=[];
 for(let j=0;j<=rings;j++)for(let i=0;i<=tiles;i++){
  const a=2*Math.PI*i/tiles,r=.006+3.85*j/rings;
  pts.push(r*Math.cos(a),.49,r*Math.sin(a));
  const c=new T.Color('#338e93').lerp(new T.Color('#93cebc'),.66*(j/rings)**2+.11*(1+Math.cos(a*3))*.5);
  colors.push(c.r,c.g,c.b);
  if(i&&j){let k=j*(tiles+1)+i;idx.push(k-tiles-2,k-1,k,k-tiles-2,k,k-tiles-1);}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
 const water=mesh(geo,'#ffffff',{vertexColors:true,side:T.DoubleSide,metalness:.18,roughness:.20});
 turned([[.02,1.699],[1.055,1.699]],'#68b8b0',32,{roughness:.2});
 const arcCount=8,streams=[],ripples=[];
 const liquid={transparent:true,opacity:.71,roughness:.13,metalness:.10,depthWrite:false};
 for(let i=0;i<arcCount;i++){
  const a=i*2*Math.PI/arcCount,dx=Math.cos(a),dz=Math.sin(a);
  const arc=new T.QuadraticBezierCurve3(vec(.105*dx,2.07,.105*dz),vec(1.35*dx,3.06,1.35*dz),vec(2.18*dx,.51,2.18*dz));
  mesh(new T.TubeGeometry(arc,compat?9:24,.020,compat?3:6,false),'#98dcd9',liquid);
  const bead=mesh(new T.SphereGeometry(.029,6,4),'#dcf9ed',{roughness:.15});streams.push({arc,bead});
  for(let j=0;j<2;j++){
   const ring=mesh(new T.RingGeometry(.90,1,compat?12:32),'#a6dfd4',{side:T.DoubleSide,transparent:true,depthWrite:false});
   ring.rotation.x=-Math.PI/2;ring.position.set(2.18*dx,.521+j*.002,2.18*dz);
   ripples.push({ring,phase:i*.17+j*.5});
  }
 }
 let last=-1;
 return t=>{
  if(t-last<1/(compat?12:24))return;last=t;
  const pos=water.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){const x=pts[i*3],z=pts[i*3+2];pos.setY(i,.49+.013*Math.sin(6*Math.hypot(x,z)-t*3)+.009*Math.sin(4*x+2*z+t*2));}
  pos.needsUpdate=true;geo.computeVertexNormals();
  streams.forEach(({arc,bead},i)=>arc.getPoint((t*.91+i*.177)%1,bead.position));
  for(const {ring,phase} of ripples){const k=(t*.71+phase)%1;ring.scale.setScalar(.045+.45*k);ring.material.opacity=.55*(1-k);}
 };
}