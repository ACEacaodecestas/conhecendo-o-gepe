import * as T from './three.module.js';
export const DRIVE_BOUNDS=[-55,55,-82,83];
export function roadLoop(r,reverse=false){
 const seg=[[-33,-60-r,33,-60-r,66],[33,-60,-Math.PI/2,0,r*Math.PI/2,1],[33+r,-60,33+r,38,98],[33,38,0,Math.PI/2,r*Math.PI/2,1],[33,38+r,-33,38+r,66],[-33,38,Math.PI/2,Math.PI,r*Math.PI/2,1],[-33-r,38,-33-r,-60,98],[-33,-60,Math.PI,Math.PI*1.5,r*Math.PI/2,1]],length=328+2*Math.PI*r;
 return new class extends T.Curve{
 getPoint(t,v=new T.Vector3()){let d=(((reverse?1-t:t)%1+1)%1)*length;for(const s of seg){if(d<=s[4]+1e-8){const f=d/s[4];if(s[5]){const a=T.MathUtils.lerp(s[2],s[3],f);return v.set(s[0]+r*Math.cos(a),0,s[1]+r*Math.sin(a));}return v.set(T.MathUtils.lerp(s[0],s[2],f),0,T.MathUtils.lerp(s[1],s[3],f));}d-=s[4];}return this.getPoint(0,v);}
 getPointAt(t,v){return this.getPoint(t,v);}getLength(){return length;}getTangentAt(t,v){const a=this.getPoint(t-.00001),b=this.getPoint(t+.00001);return (v||new T.Vector3()).subVectors(b,a).normalize();}
 }();
}
export function buildRoadSurface(root){
 const pos=[],idx=[],a=roadLoop(4),b=roadLoop(20),n=400;
 for(let i=0;i<=n;i++)for(const c of [a,b]){const p=c.getPointAt(i/n);pos.push(p.x,-.012,p.z);}
 for(let i=0;i<n;i++){const j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#343c45',side:T.DoubleSide,roughness:1}));m.userData.fountainSurface=true;root.add(m);
 const lineGeo=new T.BoxGeometry(.12,.012,1),white=new T.MeshBasicMaterial({color:'#e9ebdf'}),yellow=new T.MeshBasicMaterial({color:'#e8c85d'});
 for(const r of [4.2,12,19.8]){const c=roadLoop(r),steps=Math.ceil(c.getLength());for(let i=0;i<steps;i++){if(r===12&&i%6>2)continue;const p=c.getPointAt(i/steps),q=c.getPointAt((i+1)/steps),m=new T.Mesh(lineGeo,r===12?yellow:white);m.position.copy(p).lerp(q,.5);m.position.y=.006;m.scale.z=p.distanceTo(q)+.025;m.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);root.add(m);}}
}