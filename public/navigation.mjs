import {isBlocked} from './core.mjs';
// Cached static walkability, with an A* heap. Doors are negotiated by each walker.
export function createNavigator(obstacles,{step=.5,radius=.33,minX=-36,maxX=36,minZ=-65,maxZ=44,walkable=null}={}){
 const width=Math.round((maxX-minX)/step)+1,height=Math.round((maxZ-minZ)/step)+1,cache=new Map();
 const point=id=>({x:minX+(id%width)*step,z:minZ+Math.floor(id/width)*step});
 const idAt=p=>Math.round((p.z-minZ)/step)*width+Math.round((p.x-minX)/step);
 function free(id){if(id<0||id>=width*height)return false;if(!cache.has(id)){const p=point(id);cache.set(id,!isBlocked(p.x,p.z,obstacles,radius)&&(!walkable||walkable(p.x,p.z)));}return cache.get(id);}
 function nearest(p){const first=idAt(p);if(free(first))return first;for(let r=1;r<=4;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){const id=first+dz*width+dx;if(free(id)&&Math.abs(point(id).x-p.x)<r*step+.1)return id;}return null;}
 function path(start,end){const a=nearest(start),b=nearest(end);if(a===null||b===null)return [];const heap=[],cost=new Map([[a,0]]),prev=new Map();const dest=point(b);const heuristic=id=>{const p=point(id);return Math.hypot(p.x-dest.x,p.z-dest.z)/step;};
 const push=item=>{heap.push(item);let i=heap.length-1;while(i){const parent=(i-1)>>1;if(heap[parent].f<=item.f)break;heap[i]=heap[parent];i=parent;}heap[i]=item;};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c;}heap[i]=last;}return top;};push({id:a,f:heuristic(a),g:0});
 while(heap.length){const {id,g}=pop();if(g!==cost.get(id))continue;if(id===b){const route=[];for(let n=b;n!==a;n=prev.get(n))route.push(point(n));route.reverse();if(!isBlocked(end.x,end.z,obstacles,radius))route.push({...end});return route;}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const x=id%width+dx,z=Math.floor(id/width)+dz;if(x<0||x>=width||z<0||z>=height)continue;const next=z*width+x;if(!free(next)||(dx&&dz&&(!free(id+dx)||!free(id+dz*width))))continue;const ng=g+(dx&&dz?Math.SQRT2:1);if(ng>=(cost.get(next)??Infinity))continue;cost.set(next,ng);prev.set(next,id);push({id:next,g:ng,f:ng+heuristic(next)});}}return [];
 }
 return {path};
}