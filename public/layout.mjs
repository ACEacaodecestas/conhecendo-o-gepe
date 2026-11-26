// Plan-inspired arrangement: north classrooms, east wing, west hall, south support rooms.
export const layout=[
 ['EDE',-20,-13,10.5,10,0,'#c7a06e'],['ATE',-9,-13,10.5,10,0,'#8eb5c2'],['EAD',2,-13,10.5,10,0,'#ae9dbf'],['ESOB',13,-13,10.5,10,0,'#bdad78'],
 ['DIJ',18,-6.5,12,10,-Math.PI/2,'#d4a087'],['GEM',18,6,12,10,-Math.PI/2,'#9aaaca'],['Atendimento fraterno',18,18,11,10,-Math.PI/2,'#9eb9ac'],
 ['Salão de prece',-11,9,18,14,Math.PI/2,'#9eaf8a'],['APS',10,24,10,9,Math.PI,'#9db396'],['Livraria',-.5,24,10,10,Math.PI,'#b79e7f'],
 ['Banheiro masculino',-9.5,24,7,8,Math.PI,'#a2bbc3'],['Banheiro feminino',-17,24,7,8,Math.PI,'#bea9bf'],['ESDE 3',-11,-6.5,12,14,Math.PI/2,'#849bb4'],['Galpão de alimentos',-27.67,-42,10,14,0,'#17358d']
].map(([name,doorX,doorZ,w,d,theta,color],id)=>({name,doorX,doorZ,w,d,theta,color,id,bath:name.startsWith('Banheiro')}));
export function localToWorld(r,u,v){return {x:r.doorX+u*Math.cos(r.theta)-v*Math.sin(r.theta),z:r.doorZ-u*Math.sin(r.theta)-v*Math.cos(r.theta)};}
export function worldToLocal(r,p){const dx=p.x-r.doorX,dz=p.z-r.doorZ;return {u:dx*Math.cos(r.theta)-dz*Math.sin(r.theta),v:-dx*Math.sin(r.theta)-dz*Math.cos(r.theta)};}
export function roomContains(r,p){const q=worldToLocal(r,p);return Math.abs(q.u+(r.doorOffset||0))<r.w/2-.12&&q.v>.2&&q.v<r.d-.12;}
export function floorHeight(){return 0;}