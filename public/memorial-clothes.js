import * as T from './three.module.js';
import {shirtProfile} from './memorial-fit.js?v=101';
const v=(x,y,z)=>new T.Vector3(x,y,z);
// Smooth connected rings provide an unbroken silhouette from elbow to wrist.
function surface(parent,material,rows,tile=0){
 const positions=[],uv=[],indices=[],cols=32;
 for(let j=0;j<rows.length;j++){
  for(let i=0;i<=cols;i++){const a=i/cols*2*Math.PI;positions.push(...rows[j](a).toArray());uv.push((tile+i/cols)/3,1-j/(rows.length-1));}
 }
 for(let j=1;j<rows.length;j++)for(let i=0;i<cols;i++){
  const a=(j-1)*(cols+1)+i,b=a+cols+1;indices.push(a,b,a+1,a+1,b,b+1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,material);parent.add(mesh);return mesh;
}
export function shirt(parent,mat){
 const rows=Array.from({length:37},(_,i)=>{
  const y=.525+.268*i/36;let j=1;while(j<shirtProfile.length-1&&shirtProfile[j][0]<y)j++;
  const a=shirtProfile[j-1],b=shirtProfile[j],t=(y-a[0])/(b[0]-a[0]),get=k=>a[k]+(b[k]-a[k])*t;
  return angle=>v(get(1)+get(3)*.99*Math.cos(angle),y-.455,get(2)+.045+get(4)*.99*Math.sin(angle));
 });
 return surface(parent,mat,rows);
}
export function sleeve(upper,rest,side,mat){
 const axis=rest.clone().normalize(),across=axis.clone().cross(v(0,0,1)).normalize(),depth=axis.clone().cross(across);
 const sections=[[-.08,.002],[-.05,.022],[0,.034],[.07,.042],[.15,.047],[.3,.05],[.52,.046],[.7,.042],[.82,.038],[.9,.041],[.96,.040],[1.02,.036],[1.025,.027]];
 const rows=sections.map(([k,r])=>a=>rest.clone().multiplyScalar(k).addScaledVector(across,r*Math.cos(a)).addScaledVector(depth,r*.93*Math.sin(a)));
 return surface(upper,mat,rows,side<0?1:2);
}
export function handArm(elbow,side){
 const group=new T.Group();elbow.add(group);
 const skin=new T.MeshStandardMaterial({color:0xeab392,roughness:.88,side:T.DoubleSide});
 const arm=[[.023,.006,.006],[.016,.024,.022],[.002,.031,.028],[-.018,.032,.027],[-.045,.029,.025],[-.074,.023,.020],[-.097,.016,.015],[-.106,.015,.013],[-.117,.020,.012],[-.13,.022,.011],[-.141,.020,.009],[-.146,.016,.006],[-.147,.002,.002]];
 surface(group,skin,arm.map(([y,rx,rz])=>a=>v(rx*Math.cos(a),y,rz*Math.sin(a))));
 function finger(start,joint,tip,r){
  const curve=new T.QuadraticBezierCurve3(start,joint,tip);
  const rings=[[0,.74],[.12,1],[.40,.94],[.56,.90],[.72,.79],[.90,.68],[.975,.41],[1,.04]];
  surface(group,skin,rings.map(([k,width])=>{
   const center=curve.getPoint(k),axis=curve.getTangent(k);
   const across=axis.clone().cross(v(0,0,1)).normalize(),depth=axis.clone().cross(across);
   return a=>center.clone().addScaledVector(across,r*width*Math.cos(a)).addScaledVector(depth,r*width*.92*Math.sin(a));
  }));
 }
 // Index to little finger, mirrored for the two palms.
 const lengths=[.029,.033,.030,.024];
 for(let i=0;i<4;i++){
  const x=side*(1.5-i)*.0096;
  finger(v(x,-.139,0),v(x*1.15,-.152,-.001),v(x*1.23,-.139-lengths[i],.006+i*.0008),.0051-i*.00015);
 }
 finger(v(side*.011,-.116,.002),v(side*.026,-.122,.006),v(side*.029,-.140,.012),.0074);
 return group;
}
