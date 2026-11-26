import * as T from './three.module.js';

const geometries=new Map(),materials=new Map(),textures=new Map();
// Painted pixels sit on the fabric, so hems and seams follow the animated limb.
function textile(kind){
 if(textures.has(kind))return textures.get(kind);
 const n=64,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/(n-1),v=y/(n-1),i=(y*n+x)*4;
  const tile=((Math.floor(x/5)*23+Math.floor(y/6)*19)%13)/13;
  const grain=((x*67+y*37+x*y*3)%19)/19;
  let light=.94+.025*grain;
  if(kind==='jeans'){
   light=.76+.16*tile+.047*grain+.043*((x+y)%4===0);
   light-=.09*Math.exp(-Math.pow((v-.12)/.075,2));
   if(x===4||x===59)light-=.19;
   if((x===6||x===57)&&y%6<3)light+=.15;
  }else if(kind==='shirt'||kind==='sleeve'){
   light=.91+.045*tile+.022*grain+.025*v;
   if(y===3||y===6)light-=.12;
   const fold=v-(.13+.16*u);
   if(Math.abs(fold)<.019&&(u<.29||u>.74))light-=.10;
  }else if(kind==='hair'){
   light=.79+.13*tile+.07*v+.035*grain;
  }else if(kind==='skin'){
   light=.94+.055*v+.008*tile;
  }else if(kind==='shoe'){
   light=.84+.09*v+.05*tile;
  }
  const level=Math.min(255,Math.round(255*light));
  data.set([level,level,level,255],i);
 }
 const map=new T.DataTexture(data,n,n);map.colorSpace=T.SRGBColorSpace;
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;textures.set(kind,map);return map;
}
function surface(color,kind){
 const key=color.getHexString()+kind;
 if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,map:textile(kind),roughness:kind==='hair'?.75:.94}));
 return materials.get(key);
}
// Flat centers and short beveled edges give the blocks a highlight as they turn.
function bevel(w,h,d,kind){
 const key=[w,h,d,kind].join('/');if(geometries.has(key))return geometries.get(key);
 const half=[w/2,h/2,d/2],r=Math.min(w,h,d)*(kind==='skin'?.105:.071);
 const positions=[],normals=[],uv=[],indices=[];
 function point(axis,signs){return signs.map((sign,i)=>sign*(half[i]-(i===axis?0:r)));}
 function face(points,normal,uvAxis){
  const start=positions.length/3,A=new T.Vector3(...points[0]),B=new T.Vector3(...points[1]),C=new T.Vector3(...points[2]);
  if(B.sub(A).cross(C.sub(A)).dot(normal)<0)points.reverse();
  const u=(uvAxis+1)%3,v=(uvAxis+2)%3;
  for(const pt of points){
   const tex=uvAxis===0?[.5+pt[2]/d,.5+pt[1]/h]:uvAxis===2?[.5+pt[0]/w,.5+pt[1]/h]:[.5+pt[u]/(2*half[u]),.5+pt[v]/(2*half[v])];
   if(kind==='skin'&&w>.4&&h>.4)pt[0]*=.91+.09*Math.min(1,(pt[1]/h+.5)*2.6);
   if(kind==='shirt'){const t=pt[1]/h+.5;pt[0]*=.94+.06*t;pt[2]*=.98+.02*t;}
   positions.push(...pt);normals.push(...normal.toArray());uv.push(...tex);
  }
  for(let j=2;j<points.length;j++)indices.push(start,start+j-1,start+j);
 }
 for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
  const b=(axis+1)%3,c=(axis+2)%3,sign=[0,0,0];sign[axis]=side;
  const normal=new T.Vector3(...sign);
  face([[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>{sign[b]=u;sign[c]=v;return point(axis,sign);}),normal,axis);
 }
 for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)for(const s of [-1,1])for(const t of [-1,1]){
  const c=3-a-b,sign=[0,0,0];sign[a]=s;sign[b]=t;const normal=new T.Vector3(...sign).normalize();
  sign[c]=-1;const lo=[point(a,sign),point(b,sign)];sign[c]=1;face([...lo,point(b,sign),point(a,sign)],normal,a);
 }
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
  const sign=[x,y,z];face([0,1,2].map(a=>point(a,sign)),new T.Vector3(x,y,z).normalize(),2);
 }
 const geo=new T.BufferGeometry();geo.parameters={width:w,height:h,depth:d};
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
 geo.userData.voxelShared=true;geometries.set(key,geo);return geo;
}
export function finishBlock(mesh,kind){
 const p=mesh?.geometry?.parameters;
 if(!p?.width||!p.depth||!mesh.material?.color)return;
 mesh.geometry=bevel(p.width,p.height,p.depth,kind);
 mesh.material=surface(mesh.material.color,kind);
}
function fingers(palm,side){
 const p=palm.geometry.parameters;if(!p?.width)return;
 const w=p.width,h=p.height,d=p.depth,skin=palm.material.color;
 // A single indexed mesh carries the four finger tips and the inward thumb.
 const positions=[],normals=[],uv=[],indices=[];
 function digit(x,y,z,width,height,depth,tilt){
  const geo=bevel(width,height,depth,'skin'),attr=geo.attributes;
  const start=positions.length/3,c=Math.cos(tilt),s=Math.sin(tilt);
  for(let i=0;i<attr.position.count;i++){
   const px=attr.position.getX(i),py=attr.position.getY(i);
   positions.push(x+px*c-py*s,y+px*s+py*c,z+attr.position.getZ(i));
   const nx=attr.normal.getX(i),ny=attr.normal.getY(i);
   normals.push(nx*c-ny*s,nx*s+ny*c,attr.normal.getZ(i));uv.push(attr.uv.getX(i),attr.uv.getY(i));
  }
  for(const j of geo.index.array)indices.push(start+j);
 }
 for(let i=0;i<4;i++)digit((i-1.5)*w*.229,-h*.46-w*.123,d*.12,w*.205,w*(.31+[0,.08,.05,-.03][i]),d*.68,(i-1.5)*.026);
 digit(-side*w*.46,-h*.12,d*.31,w*.28,w*.43,d*.46,-side*.34);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
 palm.add(new T.Mesh(geo,surface(skin,'skin')));
}
export function finishPortrait(g,head,eyes){
 if(g.memorialRound)return;
 finishBlock(g.children[0],'shirt');
 const headBase=head.children[0];finishBlock(headBase,'skin');
 for(const m of head.children){
  if(m===headBase||!m.isMesh)continue;
  const p=m.geometry.parameters;
  if(!p?.depth||Math.min(p.width,p.height,p.depth)<.048)continue;
  const isHair=m.position.y>=2.27||m.position.z<-.20||Math.abs(m.position.x)>.31&&m.position.z<.18;
  finishBlock(m,isHair?'hair':'skin');
 }
 for(const mesh of eyes.children)if(mesh.isMesh&&mesh.geometry.parameters?.depth>=.02)finishBlock(mesh,'skin');
 g.arms.forEach((arm,i)=>{
  finishBlock(arm.children[0],'sleeve');finishBlock(arm.children[1],'skin');
  const palm=arm.children.find(m=>m.isMesh&&Math.abs(m.position.y+.63)<.002);
  if(palm){palm.scale.z=.82;finishBlock(palm,'skin');fingers(palm,i?1:-1);}
 });
 g.legs.forEach(leg=>{
  finishBlock(leg.children[0],'jeans');finishBlock(leg.knee.children[0],'jeans');finishBlock(leg.knee.children[1],'shoe');
 });
}
export function finishRunner(torso,arms,legs){
 finishBlock(torso.children[0],'shirt');finishBlock(torso.children[1],'skin');finishBlock(torso.children[2],'hair');
 arms.forEach(({arm,elbow},i)=>{finishBlock(arm.children[0],'sleeve');finishBlock(elbow.children[0],'skin');finishBlock(elbow.children[1],'skin');fingers(elbow.children[1],i?1:-1);});
 legs.forEach(({hip,knee,ankle})=>{finishBlock(hip.children[0],'sleeve');finishBlock(knee.children[0],'skin');ankle.children.forEach(m=>finishBlock(m,'shoe'));});
}
// Join small fixed pieces on the same joint using vertex colors.
function accents(parent,pieces){
 const p=[],n=[],colors=[],idx=[];
 for(const [x,y,z,w,h,d,color,tilt=0] of pieces){
  const geo=bevel(w,h,d,'trim'),a=geo.attributes,base=p.length/3,c=Math.cos(tilt),s=Math.sin(tilt);
  for(let i=0;i<a.position.count;i++){
   const px=a.position.getX(i),py=a.position.getY(i),nx=a.normal.getX(i),ny=a.normal.getY(i);
   p.push(x+c*px-s*py,y+s*px+c*py,z+a.position.getZ(i));n.push(c*nx-s*ny,s*nx+c*ny,a.normal.getZ(i));
   colors.push(color.r,color.g,color.b);
  }
  for(const i of geo.index.array)idx.push(base+i);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);
 const mat=materials.get('accent')||new T.MeshStandardMaterial({vertexColors:true,roughness:.83});materials.set('accent',mat);
 parent.add(new T.Mesh(geo,mat));
}
export function tailor(g,style){
 const torso=g.children[0],cloth=torso.material.color,tone=k=>cloth.clone().multiplyScalar(k);
 const mouth=g.expressionParts?.closed;
 if(mouth){
  const lip=mouth.material.color,smile=[];
  for(const side of [-1,1])smile.push([side*.116,.011,.012,.046,.020,.02,lip,side*.28],[side*.138,.023,.009,.024,.018,.018,lip,side*.32]);
  accents(mouth,smile);
 }
 g.legs.forEach((leg,i)=>{
  const shoe=leg.knee.children[1],side=i?1:-1;
  const edge=new T.Color('#b7c3c5'),sole=new T.Color('#dce2df'),laces=new T.Color('#ebece5');
  accents(shoe,[[side*.14,.012,-.016,.015,.027,.163,edge],[0,.011,-.193,.083,.075,.022,edge],[0,-.046,.008,.286,.023,.395,sole],[-.03,.063,.10,.082,.014,.024,laces,.13],[.031,.064,.12,.082,.014,.024,laces,-.13]]);
 });
 const panel=[
  [-.105,.276,.202,.205,.071,.037,tone(.77),-.36],
  [.105,.276,.202,.205,.071,.037,tone(.91),.36],
  [0,-.325,0,.595,.032,.381,tone(.80)]
 ];
 if(cloth.getHexString()!=='226da6'){
  panel.push([.172,.012,.193,.16,.125,.018,tone(.84)],[.172,.076,.205,.172,.029,.023,tone(.96)]);
 }
 accents(torso,panel);
 if(style==='visitor'){
  const wrist=g.arms[0].children[1];
  accents(wrist,[[0,-.079,0,.199,.051,.267,new T.Color('#48494a')],[-.105,-.079,0,.027,.072,.077,new T.Color('#858c90')],[-.121,-.079,0,.012,.055,.06,new T.Color('#202b31')]]);
 }
}
export function runnerFeatures(torso,index){
 const skin=torso.children[1].material.color,hair=torso.children[2].material.color,shirt=torso.children[0].material.color;
 const pieces=[
  [0,.955,.241,.081,.090,.067,skin.clone().multiplyScalar(.94)],
  [-.242,.99,0,.059,.111,.09,skin],[.242,.99,0,.059,.111,.09,skin],
  [0,1.14,-.202,.462,.19,.072,hair],
  [-.20,.46,.191,.07,.48,.019,shirt.clone().lerp(new T.Color('#ffffff'),.45),-.11],
  [-.141,.46,.193,.023,.47,.018,shirt.clone().multiplyScalar(.62),-.11]
 ];
 for(let i=0;i<5;i++)pieces.push([-.195+i*.096,1.289+.014*((i+index)%3),.042,.112,.12,.40,hair.clone().multiplyScalar(.86+.08*((i+index)%4)),.04]);
 accents(torso,pieces);
}
export function helmetDetails(group,baseColor){
 const stripe=new T.Color(baseColor).lerp(new T.Color('#fff8e4'),.45),vent=new T.Color('#444958'),pieces=[];
 for(const side of [-1,1]){
  pieces.push([side*.123,2.788,.117,.044,.015,.388,stripe],[side*.057,2.791,.099,.027,.016,.217,vent],[side*.243,2.45,.084,.024,.37,.026,vent]);
 }
 accents(group,pieces);
}