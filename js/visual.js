/* Recursos originais AltaVista: mapas PBR procedurais, sem rede/Canvas,
 * e malhas reutilizáveis. Cache por página; nenhuma textura por apartamento.
 * As imagens são dados de material, nunca substitutos de modelos. */
(function(A){"use strict";
const T=AltavistaThree.THREE,N=256,TAU=Math.PI*2,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const cache=new Map();
function hash(x,y,s){let v=Math.imul(x+91,374761393)^Math.imul(y+137,668265263)^Math.imul(s+3,1274126177);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;}
function noise(x,y,nx,ny,s){x*=nx;y*=ny;const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy,u=a*a*(3-2*a),v=b*b*(3-2*b),w=(i,n)=>((i%n)+n)%n;const h=(i,j)=>hash(w(i,nx),w(j,ny),s);return (h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v;}
function sample(type,x,y,i,j){
 const k=hash(i,j,11),n=noise(x,y,8,8,4),f=noise(x,y,29,29,8),m=noise(x,y,4,4,19);
 let c=0,h=0,r=.85;
 switch(type){
 case 'wood':{const wave=TAU*(x*15+noise(x,y,5,2,9)*.95+noise(x,y,7,4,2)*.26);const grain=Math.pow(.5+.5*Math.sin(wave),5);c=.82+.15*n-.22*grain+.045*f;h=.49+.14*grain+.08*f;r=.66+.16*f;break;}
 case 'marble':{const bend=x*2+y+1.1*noise(x,y,5,5,13)+.25*f;const vein=Math.pow(Math.abs(Math.sin(TAU*bend)),28),minor=Math.pow(Math.abs(Math.sin(TAU*(bend*2+.15*n))),42);c=.95-.32*vein-.13*minor+.038*n;h=.50-.015*vein;r=.58+.20*n;break;}
 case 'granite':c=.75+.21*n+.13*f-.22*Math.pow(k,7);h=.43+.25*f+.1*k;r=.79+.15*n;break;
 case 'limestone':{const fine=noise(x,y,10,17,7),pores=Math.pow(k,11);c=.87+.14*m+.08*f-.21*pores;h=.51+.08*f-.27*pores;r=.86+.12*f;break;}
 case 'fabric':{const weave=(Math.sin(TAU*x*64)*Math.sin(TAU*y*64));c=.87+.065*weave+.07*n+.04*k;h=.5+.17*weave+.07*f;r=.92+.06*n;break;}
 case 'linen':{const weave=(Math.cos(TAU*x*43)+Math.sin(TAU*y*57))*.5;c=.92+.045*weave+.035*n;h=.5+.18*weave+.055*k;r=.94+.04*f;break;}
 case 'leather':{const pore=Math.pow(.5+.5*Math.sin(TAU*(x*22+y*17+f*.45)),10);c=.89+.12*n-.08*pore;h=.48+.12*f-.20*pore;r=.56+.24*f;break;}
 case 'rug':{const tuft=(Math.sin(TAU*x*52)+Math.cos(TAU*y*42))*.5;c=.82+.10*n+.08*tuft+.07*k;h=.5+.20*tuft+.09*k;r=.95;break;}
 case 'brushed':{const line=Math.sin(TAU*(x*88+.05*f));c=.92+.05*line+.025*n;h=.5+.055*line;r=.71+.16*line;break;}
 case 'porcelain':c=.94+.06*n+.018*f;h=.5+.025*f;r=.79+.14*n;break;
 case 'asphalt':c=.73+.16*f+.18*k+.09*m;h=.4+.26*k+.13*f;r=.91+.08*f;break;
 case 'grass':{const blades=Math.sin(TAU*(x*37+y*16+f));c=.76+.15*n+.08*blades+.15*k;h=.44+.12*blades+.15*k;r=.94;break;}
 case 'bark':{const l=Math.pow(.5+.5*Math.sin(TAU*(x*17+noise(x,y,7,3,9)*.65)),6);c=.77+.19*n-.25*l;h=.53-.25*l+.07*k;r=.94;break;}
 case 'foliage':c=.79+.19*n+.07*f;h=.5+.07*n;r=.89;break;
 default:c=.92+.08*n+.045*f+.04*k;h=.5+.08*f+.07*k;r=.87+.10*n;
 }
 return [cl(c),cl(h),cl(r)];
}
function dataTexture(bytes,color,size=N){const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t;}
function maps(type){if(cache.has(type))return cache.get(type);
 const stored=window.AltavistaMaterialMaps?.[type];if(stored){const [size,str]=stored,raw=atob(str),base=new Uint8Array(raw.length),normal=new Uint8Array(raw.length),rough=new Uint8Array(raw.length);for(let i=0;i<raw.length;i+=4){const c=raw.charCodeAt(i),x=raw.charCodeAt(i+1),y=raw.charCodeAt(i+2),r=raw.charCodeAt(i+3),nx=(x-128)/127,ny=(y-128)/127;const z=Math.round(128+127*Math.sqrt(Math.max(0,1-nx*nx-ny*ny)));base[i]=base[i+1]=base[i+2]=c;base[i+3]=255;normal[i]=x;normal[i+1]=y;normal[i+2]=z;normal[i+3]=255;rough[i]=rough[i+1]=rough[i+2]=r;rough[i+3]=255;}const out={map:dataTexture(base,true,size),normalMap:dataTexture(normal,false,size),roughnessMap:dataTexture(rough,false,size)};for(const [key,t] of Object.entries(out))t.name='AV '+type+' '+key;cache.set(type,out);return out;}
 const base=new Uint8Array(N*N*4),normal=new Uint8Array(base.length),rough=new Uint8Array(base.length),height=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const [c,h,r]=sample(type,x/N,y/N,x,y),i=(y*N+x)*4,b=Math.round(c*255);base.set([b,b,b,255],i);const rr=Math.round(r*255);rough.set([rr,rr,rr,255],i);height[y*N+x]=h;}
 const H=(x,y)=>height[((y+N)%N)*N+(x+N)%N];const scale=['wood','fabric','linen','rug','bark','asphalt','grass'].includes(type)?1.45:1;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let nx=(H(x-1,y)-H(x+1,y))*scale,ny=(H(x,y-1)-H(x,y+1))*scale,nz=1,ln=Math.hypot(nx,ny,nz);normal.set([128+127*nx/ln,128+127*ny/ln,128+127*nz/ln,255],(y*N+x)*4);}
 const result={map:dataTexture(base,true),normalMap:dataTexture(normal,false),roughnessMap:dataTexture(rough,false)};for(const [key,t] of Object.entries(result))t.name='AV '+type+' '+key;cache.set(type,result);return result;
}
function finish(material,type,strength=.45){Object.assign(material,maps(type));material.normalScale.set(strength,strength);material.needsUpdate=true;return material;}
// Rounded normalized solid with analytic smooth normals, UVs from the cube.
function rounded(rad=.13,seg=4){const g=new T.BoxGeometry(1,1,1,seg,seg,seg),p=g.attributes.position,n=g.attributes.normal,q=new T.Vector3(),v=new T.Vector3(),lim=.5-rad;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(cl(v.x,-lim,lim),cl(v.y,-lim,lim),cl(v.z,-lim,lim));v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,rad);p.setXYZ(i,q.x,q.y,q.z);}g.computeBoundingBox();g.computeBoundingSphere();return g;}
function cushion(){const g=new T.SphereGeometry(.5,12,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*Math.pow(Math.abs(v)*2,.52)*.5;p.setXYZ(i,f(p.getX(i)),f(p.getY(i)),f(p.getZ(i)));}g.computeVertexNormals();return g;}
function drape(){const g=new T.PlaneGeometry(1,1,18,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*(1+.025*(.5-y)),y,.13*Math.sin(TAU*x*4)+.025*Math.sin(TAU*(x*2+y*.45)));}g.computeVertexNormals();return g;}
function basin(){return new T.LatheGeometry([new T.Vector2(0,-.42),new T.Vector2(.23,-.42),new T.Vector2(.42,-.19),new T.Vector2(.5,.32),new T.Vector2(.49,.47),new T.Vector2(.43,.47),new T.Vector2(.38,.27),new T.Vector2(.22,-.18),new T.Vector2(0,-.20)],20);}
function leaf(){const g=new T.BufferGeometry(),p=[],uv=[],ind=[];for(let i=0;i<=7;i++){const t=i/7,w=Math.sin(t*Math.PI)*.5;for(let j=-1;j<=1;j++){p.push(w*j,(.5-t)*.55+Math.sin(t*Math.PI)*.24,t-.5-.07*Math.abs(j));uv.push((j+1)/2,t);}if(i<7){let k=i*3;ind.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);}}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;}
const shapes={round:rounded(),soft:rounded(.20,3),pillow:cushion(),drape:drape(),basin:basin(),leaf:leaf(),ring:new T.TorusGeometry(.37,.085,6,16)};
const lowShapes={round:rounded(.13,2),soft:rounded(.20,2),pillow:rounded(.24,2),ring:new T.TorusGeometry(.37,.085,4,10)};
function contact(){const n=64,b=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2)),a=cl((1-r*r)*1.15);b.set([15,14,12,Math.round(a*a*160)],(y*n+x)*4);}const t=new T.DataTexture(b,n,n,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;}
Object.assign(A,{visual:{finish,shapes,lowShapes,contact,cache,dispose(){for(const m of cache.values())for(const t of Object.values(m))t.dispose();cache.clear();}}});
})(window.Altavista);
