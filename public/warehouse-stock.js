import * as T from './three.module.js';

const goods=[
 ['ARROZ','Branco · Tipo 1','#245a82','#e8efdf','1 kg','rice'],
 ['FEIJÃO','Carioca','#833d36','#f7e0bd','1 kg','bean'],
 ['MACARRÃO','Penne de sêmola','#2c6551','#f9e0ae','500 g','pasta'],
 ['FLOCÃO','Milho em flocos','#d69a31','#fff1cf','500 g','corn'],
 ['AÇÚCAR','Cristal','#447e97','#eefafa','1 kg','sugar'],
 ['FARINHA','De mandioca','#985625','#fff1cc','1 kg','flour'],
 ['ÓLEO','De soja','#e7ad31','#fff2be','900 ml','oil'],
 ['MILHO','Em conserva','#33784c','#ffecb7','170 g','can']
];
const models=new Map(),cards=new Map();
function art(item){
 const [name,subtitle,ink,paper,weight,type]=item,c=document.createElement('canvas');c.width=384;c.height=512;
 const g=c.getContext('2d');let seed=718;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const oil=type==='oil',can=type==='can';
 g.fillStyle=oil?'#dfa82a':paper;g.fillRect(0,0,384,512);
 const y=oil?162:60;g.fillStyle=paper;g.fillRect(0,y,384,can?340:225);
 g.fillStyle=ink;g.fillRect(0,y+6,384,102);g.textAlign='center';
 g.fillStyle=type==='corn'||oil?'#503916':'#fff9eb';g.font='bold '+(name.length>7?54:67)+'px sans-serif';g.fillText(name,192,y+81,365);
 g.fillStyle='#342e24';g.font='bold 27px sans-serif';g.fillText(subtitle,192,y+148);
 const top=oil?366:259,bot=oil?430:441;
 g.save();g.beginPath();g.roundRect(15,top,354,bot-top,18);g.clip();
 const colors={rice:['#dbccac','#fffae4','#e9dec5'],bean:['#ad7956','#cd9d74','#936247'],pasta:['#d5a24c','#ffdb85','#dfb55c'],corn:['#e1b047','#ffdb78','#f5c755'],sugar:['#d8d9cf','#fffcf2','#eeeee5'],flour:['#d6b991','#edd6ac','#f5e3bb'],oil:['#ffdf5c','#f6ce44','#ffd85a'],can:['#ffd14b','#f5b932','#ffde65']}[type];
 g.fillStyle=colors[0];g.fillRect(0,top,384,bot-top);
 if(oil){const shine=g.createLinearGradient(0,0,384,0);shine.addColorStop(0,'#c38b1b');shine.addColorStop(.35,'#ffe472');shine.addColorStop(.65,'#f1b827');shine.addColorStop(1,'#d19a1c');g.fillStyle=shine;g.fillRect(0,top,384,bot-top);}
 else for(let i=0;i<(type==='bean'?490:type==='pasta'?220:1100);i++){
  const x=rand()*384,yy=top+rand()*(bot-top),angle=rand()*3.14;
  const length=type==='pasta'?16:type==='bean'?9:type==='rice'?7:4,rad=type==='bean'?5:type==='rice'?2:3;
  g.save();g.translate(x,yy);g.rotate(angle);g.fillStyle=colors[i%3];g.beginPath();g.ellipse(0,0,length,rad,0,0,Math.PI*2);g.fill();
  if(type==='bean'||type==='pasta'){g.fillStyle=type==='bean'?'#795039':'#b7823f';g.fillRect(-length*.50,0,length*.80,1.2);}g.restore();
 }
 g.restore();g.fillStyle=ink;g.fillRect(0,452,384,60);g.fillStyle='#fff8eb';g.font='bold 25px sans-serif';g.fillText(weight,192,489);
 if(!oil&&!can){g.fillStyle='rgba(90,70,40,.2)';for(let i=0;i<384;i+=6){g.fillRect(i,2,2,19);g.fillRect(i,500,2,12);}}
 return c;
}
function profile(type){
 if(type==='oil')return [[0,.135],[.03,.153],[.09,.157],[.13,.146],[.17,.156],[.38,.155],[.42,.149],[.47,.142],[.528,.065],[.55,.051]];
 if(type==='can')return [[0,.136],[.012,.148],[.022,.143],[.252,.143],[.266,.149],[.278,.146]];
 return [[0,.134],[.023,.158],[.072,.184],[.19,.188],[.33,.177],[.413,.164],[.451,.180],[.461,.180]];
}
function build(id){
 if(models.has(id))return models.get(id);
 const item=goods[id],type=item[5],bag=!['oil','can'].includes(type),rows=profile(type),geom=new T.BufferGeometry();
 const xyz=[],uv=[],ix=[],N=32;let H=rows[rows.length-1][0];
 for(let j=0;j<rows.length;j++)for(let i=0;i<=N;i++){
  const theta=(i/N-.5)*2*Math.PI,s=Math.sin(theta),c=Math.cos(theta),[y,r]=rows[j];
  const crimp=bag&&j>=rows.length-2;
  const x=bag?Math.sign(s)*Math.abs(s)**.59*r:s*r;
  const z=bag?Math.sign(c)*Math.abs(c)**.58*(crimp?.013:r*.60)*(1+.025*Math.cos(5*theta+j*.41)):c*r;
  xyz.push(x,y,z);uv.push(i/N,y/H);
  if(j&&i){const k=j*(N+1)+i;ix.push(k-N-2,k-N-1,k,k-N-2,k,k-1);}
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals();
 const face=art(item),atlas=document.createElement('canvas');atlas.width=1024;atlas.height=512;
 const a=atlas.getContext('2d');a.drawImage(face,256,0,512,512);a.drawImage(face,-256,0,512,512);a.drawImage(face,768,0,512,512);
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map,roughness:bag?.62:.45,side:T.DoubleSide});const parts=[[geom,mat,0]];
 if(!bag){
  const cap=new T.MeshStandardMaterial({color:type==='can'?'#c4c6b9':'#33834c',roughness:.40,metalness:type==='can'?.55:0});
  parts.push([new T.CylinderGeometry(type==='can'?.146:.060,type==='can'?.146:.061,type==='can'?.011:.058,24),cap,H+.005]);
  if(type==='can'){const tab=new T.TorusGeometry(.038,.007,5,16);tab.rotateX(Math.PI/2);tab.scale(1,1,.68);parts.push([tab,cap,H+.016]);}
 }else{const seam=new T.MeshStandardMaterial({color:item[2],roughness:.8});parts.push([new T.BoxGeometry(.36,.009,.026),seam,H]);}
 const card=document.createElement('canvas');card.width=256;card.height=320;const b=card.getContext('2d');
 b.beginPath();rows.forEach(([y,r],i)=>{const X=128-r*590,Y=308-y/H*292;i?b.lineTo(X,Y):b.moveTo(X,Y);});
 for(const [y,r] of rows.slice().reverse())b.lineTo(128+r*590,308-y/H*292);b.closePath();b.save();b.clip();b.drawImage(face,14,16,228,292);b.restore();
 if(type==='oil'){b.fillStyle='#398756';b.fillRect(90,3,76,24);}
 const cm=new T.CanvasTexture(card);cm.colorSpace=T.SRGBColorSpace;cards.set(id,new T.MeshBasicMaterial({map:cm,transparent:true,side:T.DoubleSide}));
 models.set(id,parts);return parts;
}
export function stockWarehouse(scene,compat){
 const root=new T.Group();scene.add(root);const batches=new Map();
 function place(id,x,y,z,yaw,scale=1){
  const parts=build(id);
  if(compat){for(const offset of [0,Math.PI/2]){
   const h=(profile(goods[id][5]).at(-1)[0]+.028)*scale;
   const m=new T.Mesh(new T.PlaneGeometry(.42*scale,h),cards.get(id));m.position.set(x,y+h/2,z);m.rotation.y=yaw+offset;root.add(m);
  }return;}
  for(const [geom,mat,dy] of parts){if(!batches.has(geom))batches.set(geom,{mat,transforms:[]});
   const t=new T.Object3D();t.position.set(x,y+dy*scale,z);t.rotation.y=yaw;t.scale.setScalar(scale);t.updateMatrix();batches.get(geom).transforms.push(t.matrix);
  }
 }
 function finish(){for(const [geo,{mat,transforms}] of batches){
  const m=new T.InstancedMesh(geo,mat,transforms.length);transforms.forEach((t,i)=>m.setMatrixAt(i,t));m.instanceMatrix.needsUpdate=true;root.add(m);
 }}
 return {place,finish};
}