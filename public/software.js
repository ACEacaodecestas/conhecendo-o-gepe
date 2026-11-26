import * as T from './three.module.js';
// CPU fallback: clip every face at the near plane before projecting.
export class SoftwareRenderer{
 constructor(canvas){this.domElement=canvas;this.ctx=canvas.getContext('2d');this.shadowMap={};this.last=0;this.cache=new WeakMap();}
 setPixelRatio(){} setSize(w,h){this.w=w;this.h=h;this.domElement.width=w;this.domElement.height=h;}
 render(scene,camera){const now=performance.now();if(now-this.last<40)return;this.last=now;scene.updateMatrixWorld();camera.updateMatrixWorld();const {ctx,w,h}=this;ctx.fillStyle=scene.background?.getStyle?.()||'#dce7df';ctx.fillRect(0,0,w,h);const draw=[], view=new T.Matrix4(), temp=new T.Vector3();const project=p=>{temp.copy(p).applyMatrix4(camera.projectionMatrix);return [(temp.x+1)*w/2,(1-temp.y)*h/2];};
 const clip=points=>{const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ina=a.z<-.12,inb=b.z<-.12;if(ina)out.push(a);if(ina!==inb){const t=(-.12-a.z)/(b.z-a.z);out.push(a.clone().lerp(b,t));}}return out;};
 scene.traverseVisible(o=>{if(!o.isMesh)return;if(o.userData.memorialRound){
 view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);const ctr=new T.Vector3().setFromMatrixPosition(view);if(ctr.z>=-.15||ctr.z< -32)return;
 const c=project(ctr),radius=150/Math.max(1,-ctr.z);if(c[0]<-radius||c[0]>w+radius||c[1]<-radius||c[1]>h+radius)return;
 const img=o.material.map?.image;
 if(!img){const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>{const q=project(new T.Vector3(...v).applyMatrix4(view));return [q[0]-c[0],q[1]-c[1]];});
 let xx=0,xy=0,yy=0;for(const [a,b] of axes){xx+=a*a;xy+=a*b;yy+=b*b;}const d=Math.hypot(xx-yy,2*xy);
 draw.push({layer:1,depth:-ctr.z,ellipse:[...c,Math.sqrt((xx+yy+d)/2),Math.sqrt(Math.max(.01,(xx+yy-d)/2)),Math.atan2(2*xy,xx-yy)/2],alpha:o.material.opacity,color:o.material.color.getStyle()});return;}
 const geo=o.geometry,idx=geo.index.array,attr=geo.attributes.position,uv=geo.attributes.uv;
 const vs=Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(view));const proj=vs.map(project);
 for(let i=0;i<idx.length;i+=3){const ids=[idx[i],idx[i+1],idx[i+2]],pts=ids.map(j=>proj[j]);if(ids.some(j=>vs[j].z>=-.12))continue;const [a,b,c]=pts;if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue;
 draw.push({layer:1,depth:-ids.reduce((v,j)=>v+vs[j].z,0)/3,texTri:img,pts,uv:ids.map(j=>[uv.getX(j)*img.width,(o.userData.importedCar?uv.getY(j):1-uv.getY(j))*img.height]),alpha:o.material.opacity});}
 }else if(o.userData.fountainSurface||o.geometry.userData.voxelShared){
 view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
 const geo=o.geometry,attr=geo.attributes.position,idx=geo.index,cols=geo.attributes.color;
 if(!geo.boundingSphere)geo.computeBoundingSphere();const sphere=geo.boundingSphere.clone().applyMatrix4(view);if(sphere.center.z-sphere.radius>-.12||sphere.center.z+sphere.radius< -90)return;
 const verts=Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(view));
 if(verts.every(p=>p.z>-.12)||verts.every(p=>p.z< -90))return;
 const count=idx?idx.count:attr.count,c=new T.Color();
 for(let k=0;k<count;k+=3){
  const i=idx?idx.getX(k):k,j=idx?idx.getX(k+1):k+1,l=idx?idx.getX(k+2):k+2;
  const tri=[verts[i],verts[j],verts[l]],face=clip(tri);if(face.length<3)continue;
  const pts=face.map(project);if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>w)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>h))continue;
  const normal=new T.Vector3().subVectors(tri[1],tri[0]).cross(new T.Vector3().subVectors(tri[2],tri[0])).normalize();
  if(o.material.side!==T.DoubleSide&&normal.dot(tri[0])>=0)continue;
  c.copy(o.material.color);if(cols)c.multiply(new T.Color().fromBufferAttribute(cols,i));
  c.multiplyScalar(.71+.29*Math.abs(normal.y*.85+normal.x*.3));
  draw.push({depth:-face.reduce((s,p)=>s+p.z,0)/face.length,layer:1,ps:pts,alpha:o.material.opacity,color:c.getStyle()});
 }
 }else if(o.geometry.type==='BoxGeometry'){
 const p=o.geometry.parameters;let local=this.cache.get(o.geometry);if(!local){const x=p.width/2,y=p.height/2,z=p.depth/2;local=[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]].map(p=>new T.Vector3(...p));this.cache.set(o.geometry,local);}
 view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);const pts=local.map(p=>p.clone().applyMatrix4(view));if(pts.every(p=>p.z>=-.12)||pts.every(p=>p.z< -150))return;
 const col=o.material.color.clone().convertLinearToSRGB();const rgb=[col.r,col.g,col.b].map(v=>Math.round(v*255));
 for(const [ids,light] of [[[3,7,6,2],1.02],[[4,5,6,7],.92],[[1,0,3,2],.82],[[0,4,7,3],.86],[[5,1,2,6],.96],[[0,1,5,4],.7]]){const original=ids.map(i=>pts[i]);const normal=new T.Vector3().subVectors(original[1],original[0]).cross(new T.Vector3().subVectors(original[2],original[0]));if(normal.dot(original[0])>=0)continue;const clipped=clip(original);if(clipped.length<3)continue;const ps=clipped.map(project);if(ps.every(p=>p[0]<0)||ps.every(p=>p[0]>w)||ps.every(p=>p[1]<0)||ps.every(p=>p[1]>h))continue;draw.push({depth:-clipped.reduce((s,p)=>s+p.z,0)/clipped.length,layer:o.userData.floor?(o.userData.floorLayer??0)-100:1,ps,alpha:o.material.opacity,color:`rgb(${rgb.map(n=>Math.min(255,Math.round(n*light*(o.material.emissiveIntensity>0?1:1-(scene.userData.night||0)*.28)))).join(',')})`});}
 }else if(o.geometry.type==='PlaneGeometry'&&o.material.map){view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);const p=o.geometry.parameters;const cs=[[-p.width/2,p.height/2,0],[p.width/2,p.height/2,0],[-p.width/2,-p.height/2,0],[p.width/2,-p.height/2,0]].map(v=>new T.Vector3(...v).applyMatrix4(view));if(cs.some(p=>p.z>=-.12))return;const pts=cs.map(project);draw.push({depth:-cs.reduce((s,p)=>s+p.z,0)/4-.02,layer:1,img:o.material.map.image,pts,alpha:o.material.opacity});}});
 draw.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);for(const d of draw){ctx.globalAlpha=d.alpha??1;if(d.ellipse){ctx.beginPath();ctx.ellipse(...d.ellipse,0,2*Math.PI);ctx.fillStyle=d.color;ctx.fill();}else if(d.texTri){const [a,b,c]=d.pts,[p,q,r]=d.uv;const u=q[0]-p[0],v=q[1]-p[1],j=r[0]-p[0],k=r[1]-p[1],det=u*k-j*v;if(Math.abs(det)<.0001)continue;const A=((b[0]-a[0])*k-(c[0]-a[0])*v)/det,B=((b[1]-a[1])*k-(c[1]-a[1])*v)/det,C=((c[0]-a[0])*u-(b[0]-a[0])*j)/det,D=((c[1]-a[1])*u-(b[1]-a[1])*j)/det;ctx.save();ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();ctx.clip();ctx.transform(A,B,C,D,a[0]-A*p[0]-C*p[1],a[1]-B*p[0]-D*p[1]);ctx.drawImage(d.texTri,0,0);ctx.restore();}else if(d.img){const [a,b,c]=d.pts;ctx.save();ctx.transform((b[0]-a[0])/d.img.width,(b[1]-a[1])/d.img.width,(c[0]-a[0])/d.img.height,(c[1]-a[1])/d.img.height,a[0],a[1]);ctx.drawImage(d.img,0,0);ctx.restore();}else{ctx.beginPath();d.ps.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=d.color;ctx.fill();}}ctx.globalAlpha=1;
 }
}