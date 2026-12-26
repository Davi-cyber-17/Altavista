/* Rotas e colisões derivadas da geometria de cada unidade AltaVista. */
(function(A){"use strict";
const T=AltavistaThree.THREE;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>x*x*(3-2*x),V=a=>new T.Vector3(...a);
class NavGrid{
 constructor(blocks,bounds){this.blocks=blocks;this.step=.12;this.bounds=bounds;this.minX=bounds.minX+.15;this.minZ=bounds.minZ+.15;this.nx=Math.floor((bounds.maxX-this.minX-.15)/this.step)+1;this.nz=Math.floor((bounds.maxZ-this.minZ-.15)/this.step)+1;this.free=new Uint8Array(this.nx*this.nz);
 for(let z=0;z<this.nz;z++)for(let x=0;x<this.nx;x++)this.free[z*this.nx+x]=this.valid(this.minX+x*this.step,this.minZ+z*this.step)?1:0;
 }
 valid(x,z,r=.107){const b=this.bounds;if(x<=b.minX+r||x>=b.maxX-r||z<=b.minZ+r||z>=b.maxZ-r)return false;for(const v of this.blocks)if(x>v.min.x-r&&x<v.max.x+r&&z>v.min.z-r&&z<v.max.z+r)return false;return true;}
 point(i){return new T.Vector3(this.minX+(i%this.nx)*this.step,1.53,this.minZ+Math.floor(i/this.nx)*this.step)}
 nearest(p,predicate=()=>true){let k=-1,d=Infinity;for(let i=0;i<this.free.length;i++)if(this.free[i]){const v=this.point(i);if(!predicate(v,i))continue;const q=v.distanceToSquared(p);if(q<d){d=q;k=i}}return k}
 clear(a,b){if(!this.valid(a.x,a.z)||!this.valid(b.x,b.z))return false;const dx=b.x-a.x,dz=b.z-a.z,r=.107;
  for(const o of this.blocks){let lo=0,hi=1;const minX=o.min.x-r,maxX=o.max.x+r,minZ=o.min.z-r,maxZ=o.max.z+r;
   if(Math.max(a.x,b.x)<=minX||Math.min(a.x,b.x)>=maxX||Math.max(a.z,b.z)<=minZ||Math.min(a.z,b.z)>=maxZ)continue;
   if(Math.abs(dx)>=1e-10){const u=(minX-a.x)/dx,v=(maxX-a.x)/dx;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>=hi)continue;}
   if(Math.abs(dz)>=1e-10){const u=(minZ-a.z)/dz,v=(maxZ-a.z)/dz;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));}
   if(lo<hi&&hi>0&&lo<1)return false;}return true;}
 neighbors(i){const x=i%this.nx,z=Math.floor(i/this.nx),out=[];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const X=x+dx,Z=z+dz,j=X+Z*this.nx;if(X<0||X>=this.nx||Z<0||Z>=this.nz||!this.free[j])continue;if(dx&&dz&&(!this.free[x+dx+z*this.nx]||!this.free[x+(z+dz)*this.nx]))continue;if(!this.clear(this.point(i),this.point(j)))continue;out.push(j)}return out}
 reachable(s){const visited=new Uint8Array(this.free.length);if(s<0)return visited;const queue=[s];visited[s]=1;for(let i=0;i<queue.length;i++)for(const j of this.neighbors(queue[i]))if(!visited[j]){visited[j]=1;queue.push(j)}return visited;}
 path(a,b){const s=this.nearest(a),e=this.nearest(b);if(s<0||e<0)return null;const prev=new Int32Array(this.free.length).fill(-1),queue=[s];prev[s]=s;
 for(let i=0;i<queue.length;i++){const j=queue[i];if(j===e)break;for(const k of this.neighbors(j)){if(prev[k]!==-1)continue;prev[k]=j;queue.push(k)}}if(prev[e]===-1)return null;
 const p=[];for(let j=e;;j=prev[j]){p.unshift(this.point(j));if(j===s)break}if(this.clear(a,p[0]))p.unshift(a.clone());if(this.clear(p.at(-1),b))p.push(b.clone());
 const result=[p[0]];for(let k=0;k<p.length-1;){let j=p.length-1;while(j>k+1&&!this.clear(p[k],p[j]))j--;result.push(p[j]);k=j}return result;}
}
function routeCurve(points){const c=new T.CurvePath();for(let i=1;i<points.length;i++)if(points[i-1].distanceToSquared(points[i])>1e-12)c.add(new T.LineCurve3(points[i-1],points[i]));if(!c.curves.length)c.add(new T.LineCurve3(points[0],points[0].clone().addScalar(.000001)));return c;}
Object.assign(A,{clamp,smooth,V,NavGrid,routeCurve});
})(window.Altavista);
