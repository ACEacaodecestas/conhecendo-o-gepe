// Cross sections measured on the standing scan: height, left/right center (x,z)
// and radii (x,z). Feet and cuffs keep their scanned shape.
const sections=[
 [.074,-.055,-.104,.046,.055,.107,-.006,.046,.055],
 [.110,-.058,-.105,.049,.047,.105,-.010,.049,.050],
 [.155,-.062,-.102,.049,.047,.093,-.006,.050,.047],
 [.198,-.066,-.095,.054,.051,.086,-.003,.053,.052],
 [.234,-.067,-.082,.052,.056,.080,.005,.054,.054],
 [.267,-.066,-.061,.054,.054,.070,.017,.054,.055],
 [.298,-.070,-.063,.058,.057,.063,.009,.057,.062],
 [.332,-.072,-.061,.062,.063,.060,.004,.062,.068],
 [.363,-.073,-.058,.071,.071,.062,.001,.064,.075],
 [.396,-.077,-.056,.075,.077,.068,-.006,.070,.082],
 [.441,-.081,-.064,.083,.099,.073,-.040,.077,.105]
];
const ramp=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u);};
const mix=(a,b,t)=>a+(b-a)*t;
const axisZ=-.045;
function restSection(y,right){
 let i=1;while(i<sections.length-1&&sections[i][0]<y)i++;
 const a=sections[i-1],b=sections[i],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0]))),k=right?5:1;
 return [0,1,2,3].map(j=>mix(a[k+j],b[k+j],t));
}
// Align the legs under the hips before bending them. Smooth the prominent
// scanned folds around each kneecap without changing the hem or the sneakers.
function straightLeg(x,y,z){
 const right=x+.28*(z+.03)>0,sign=right?1:-1;
 const [cx,cz,rx,rz]=restSection(y,right),fade=1-ramp(.335,.448,y);
 const u=(x-cx)/rx,w=(z-cz)/rz,radius=Math.max(.35,Math.hypot(u,w));
 const round=ramp(.105,.173,y)*(1-ramp(.340,.398,y))*.96;
 const thickness=.048+.008*ramp(.12,.255,y)+.018*ramp(.28,.394,y);
 const radiusX=mix(rx,thickness,round),radiusZ=mix(rz,thickness*1.04,round);
 const scale=mix(1,1/radius,round);
 const footAngle=(right?-.18:.28)*(1-ramp(.062,.14,y));
 const dx=u*radiusX*scale,dz=w*radiusZ*scale;
 const alignedX=sign*.083+dx*Math.cos(footAngle)+dz*Math.sin(footAngle);
 const alignedZ=axisZ-dx*Math.sin(footAngle)+dz*Math.cos(footAngle);
 return [mix(x,alignedX,fade),mix(z,alignedZ,fade)];
}
function legCurve(stand){
 const table=new Float32Array(513*4);
 let height=0,depth=0,last=0;
 for(let i=0;i<=512;i++){
  const y=i/512;
  // Spread flexion across the knee rather than pinching a single row of vertices.
  const a=-1.30*(1-stand)*ramp(.171,.274,y)*(1-ramp(.399,.505,y));
  if(i){const mid=(a+last)*.5;height+=Math.cos(mid)/512;depth+=Math.sin(mid)/512;}
  table.set([height,depth,Math.sin(a),Math.cos(a)],i*4);last=a;
 }
 return table;
}
export function fitChair(position,normal){
 const base=position.array.slice(),norm=normal.array.slice(),count=7,poses=[],hips=[];
 const indices=[];
 for(let i=0;i<position.count;i++)if(base[3*i+1]<=.536)indices.push(i);
 const fit=indices.map(i=>straightLeg(base[3*i],base[3*i+1],base[3*i+2]));
 for(let n=0;n<=count;n++){
  const stand=n/count,curve=legCurve(stand),dy=curve[2048]-1,dz=curve[2049];
  hips.push([dy,dz]);const output=new Float32Array(indices.length*6);
  for(let h=0;h<indices.length;h++){
   const j=indices[h]*3,y=base[j+1],k=h*6;
   const releaseAboveAnkle=stand*ramp(.088,.285,y);
   const x=mix(fit[h][0],base[j],releaseAboveAnkle),z=mix(fit[h][1],base[j+2],releaseAboveAnkle);
   const u=y*512,i=Math.min(511,Math.floor(u)),t=u-i;
   const val=k=>mix(curve[i*4+k],curve[(i+1)*4+k],t);
   const sn=val(2),cs=val(3),dep=z-axisZ;
   let nx=norm[j],ny=norm[j+1],nz=norm[j+2];
   const smoothNormal=(1-stand)*ramp(.115,.181,y)*(1-ramp(.33,.395,y))*.94;
   if(smoothNormal){
    const sx=fit[h][0]-(base[j]+.28*(base[j+2]+.03)>0?.083:-.083),sz=fit[h][1]-axisZ;
    const len=Math.hypot(sx,sz)||1;
    nx=mix(nx,sx/len,smoothNormal);ny*=1-smoothNormal;nz=mix(nz,sz/len,smoothNormal);
   }
   output.set([x,val(0)-sn*dep-dy,axisZ+val(1)+cs*dep-dz,nx,cs*ny-sn*nz,sn*ny+cs*nz],k);
  }
  poses.push(output);
 }
 function sample(v){const f=Math.max(0,Math.min(1,v))*count,i=Math.min(count-1,Math.floor(f));return [i,f-i];}
 let previous=-1,previousRelease=-1;
 return {
  advance(v){const [i,t]=sample(v);return mix(hips[i][1],hips[i+1][1],t)-hips[0][1];},
  apply(v,release=0){
   const [i,t]=sample(v);
   if(v!==previous||release!==previousRelease){
    const a=poses[i],b=poses[i+1];
    for(let h=0;h<indices.length;h++){
     const j=3*indices[h],k=h*6;
     for(let axis=0;axis<3;axis++){
      position.array[j+axis]=mix(mix(a[k+axis],b[k+axis],t),base[j+axis],release);
      normal.array[j+axis]=mix(mix(a[k+3+axis],b[k+3+axis],t),norm[j+axis],release);
     }
    }
    position.needsUpdate=normal.needsUpdate=true;previous=v;previousRelease=release;
   }
   return mix(hips[i][0],hips[i+1][0],t);
  }
 };
}