import * as T from './three.module.js';
export function descendingStars(scene,anchor){
 const root=new T.Group();root.position.copy(anchor);scene.add(root);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;const ctx=canvas.getContext('2d');
 const halo=ctx.createRadialGradient(48,48,2,48,48,47);halo.addColorStop(0,'rgba(255,225,132,.85)');halo.addColorStop(.35,'rgba(255,198,69,.20)');halo.addColorStop(1,'rgba(255,181,49,0)');
 ctx.fillStyle=halo;ctx.fillRect(0,0,96,96);ctx.beginPath();
 for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?13:35,x=48+r*Math.cos(a),y=48+r*Math.sin(a);i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
 ctx.closePath();const gold=ctx.createLinearGradient(26,14,66,84);gold.addColorStop(0,'#ffffe2');gold.addColorStop(.47,'#ffe383');gold.addColorStop(1,'#f6ad32');ctx.fillStyle=gold;ctx.fill();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const geometry=new T.PlaneGeometry(1,1),stars=[];
 for(let i=0;i<40;i++){
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
  const m=new T.Mesh(geometry,mat);m.renderOrder=3;root.add(m);stars.push(m);
 }
 return {update(time,reveal,strength,camera){
  const top=3.38-anchor.y,span=2.94*reveal;
  stars.forEach((m,i)=>{
   const depth=(time*(.25+(i%4)*.026)+(i*.618034)%1)%1;
   const a=i*2.39996+time*.17,r=(.22+.58*depth)*(.72+.28*((i*7)%11)/10);
   m.position.set(Math.cos(a)*r,top-depth*span,Math.sin(a)*r);
   camera.getWorldQuaternion(m.quaternion);m.rotateZ(i*.78+time*(i%2?.35:-.28));
   m.scale.setScalar(.065+.095*((i*5)%13)/12);
   m.material.opacity=strength*(.46+.54*Math.sin(i+time*3.7)**2)*Math.min(1,depth*12,(1-depth)*12);
  });
 },dispose(){scene.remove(root);for(const m of stars)m.material.dispose();map.dispose();geometry.dispose();}};
}