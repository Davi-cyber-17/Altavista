/* 18 unidades originais: a geometria das plantas é a fonte única da maquete,
 * mobiliário, navegação, pontos de vista e imagens individuais. */
(function(A){"use strict";
const T=AltavistaThree.THREE,{NavGrid,V,routeCurve}=A;
const all=window.AltavistaApartamentos,VIS=A.visual;
const getUnit=f=>all[Math.max(1,Math.min(18,Math.round(f)))-1],fmtArea=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})+' m²';
const staticStages=d=>[
 {key:'fachada',name:'Fachada',title:'Uma nova perspectiva',desc:'Escolha um dos 18 pavimentos demonstrativos.'},
 {key:'andar',name:'Pavimento',title:d.name,desc:fmtArea(d.area)+' · '+d.style},
 {key:'branca',name:'Maquete',title:'A arquitetura em essência',desc:'Veja a distribuição privativa deste pavimento em escala demonstrativa.'},
 {key:'materiais',name:'Materiais',title:'Materiais e mobiliário',desc:d.style+' · ambientes modelados individualmente.'},
 ...d.stageRooms.map(id=>{const r=d.rooms.find(x=>x.id===id);return {key:id,name:r.name,title:r.name,desc:fmtArea(r.area)+' de área setorial · '+d.style,room:id};}),
 {key:'final',name:'Final',title:'Imagine a sua próxima história',desc:'Explore a planta ou prepare uma solicitação de visita.'}
];
const geometry={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,16),sphere:new T.SphereGeometry(1,16,12),cone:new T.CylinderGeometry(.72,1,1,16),...VIS.shapes};
const detailPlane=new T.PlaneGeometry(1,1);detailPlane.rotateX(-Math.PI/2);
function createApartment(scene,renderer,base,floor=18){
 const data=getUnit(floor),group=new T.Group(),structure=new T.Group(),furniture=new T.Group(),ceil=new T.Group(),details=new T.Group(),wallArt=new T.Group();
 group.name=data.name;group.visible=false;group.add(structure,furniture,ceil,details,wallArt);wallArt.name="Quadros de parede";scene.add(group);
 const reveal={value:1},contactShadows=[],materials=new Set(),wallGroups=[],blocks=[],descriptors=[],lights=[];
 const pal=data.palette,H=data.height;
 const make=(color,rough=.68,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:rough,...extra});
  m.onBeforeCompile=s=>{s.uniforms.uReveal=reveal;s.fragmentShader='uniform float uReveal;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(.71,.70,.67),diffuseColor.rgb,uReveal);');};m.customProgramCacheKey=()=> 'altavista-unit-reveal';materials.add(m);return m;};
 const M={wall:make(pal.wall,.88),trim:make('#f4efe5',.76),wood:make(pal.wood,.65),darkWood:make('#765a44',.58),stone:make('#dedbd4',.38),tile:make('#c5cdd0',.72),balcony:make('#a6a7a0',.86),fabric:make(pal.fabric,.95),accent:make(pal.accent,.83),metal:make(pal.metal,.32,{metalness:.72}),black:make('#30373b',.36,{metalness:.35}),linen:make('#f0ede6',.92),white:make('#f7f5f1',.23),glass:make('#a9c6d0',.13,{transparent:true,opacity:.17,depthWrite:false,metalness:.12}),green:make('#50735b',.95),emissive:make('#f7d9aa',.38,{emissive:'#ffcc8a',emissiveIntensity:1.2}),rug:make('#c2bcb0',1),art:make(pal.accent,.67),leather:make('#967656',.64),mirror:make('#c3d6db',.085,{metalness:.92}),steel:make('#b2b9bd',.28,{metalness:.84}),ceramic:make('#eee8df',.25),drape:make('#ddd5c8',.96,{side:T.DoubleSide}),leaf:make('#638764',.86,{side:T.DoubleSide}),book:make('#cbbb9f',.83),coffee:make('#513324',.73)};
 // PBR maps are shared and generated once per page. No files fetched on floor changes.
 for(const [name,type,strength] of [
  ['wall','plaster',.25],['wood','wood',.48],['darkWood','wood',.52],['stone',floor>=10?'marble':'granite',.25],
  ['tile','porcelain',.15],['balcony','limestone',.58],['fabric',floor>=14?'linen':'fabric',.55],['accent','fabric',.35],
  ['metal','brushed',.22],['steel','brushed',.24],['linen','linen',.46],['white','porcelain',.12],['ceramic','porcelain',.09],
  ['rug','rug',.65],['drape','linen',.40],['leather','leather',.42],['green','foliage',.20]
 ])VIS.finish(M[name],type,strength);
 const tiles={wood:['wood',1.20],stone:[floor>=10?'marble':'granite',1.1],tile:['porcelain',.6],balcony:['limestone',.55]};
 for(const [name,[type,scale]] of Object.entries(tiles)){
  const m=M[name+'Floor']=make(M[name].color.clone(),M[name].roughness);VIS.finish(m,type,m.normalScale.x*.35);
  const previous=m.onBeforeCompile;
  m.onBeforeCompile=shader=>{
   previous(shader);
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',"#include <uv_vertex>\n    vec3 avDim=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));\n    #ifdef USE_INSTANCING\n      avDim*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n    #endif\n    vec2 avTile=(abs(normal.y)>.5?avDim.xz:abs(normal.x)>.5?avDim.zy:avDim.xy)/AV_SCALE;\n    #ifdef USE_MAP\n     vMapUv*=avTile;\n    #endif\n    #ifdef USE_NORMALMAP\n     vNormalMapUv*=avTile;\n    #endif\n    #ifdef USE_ROUGHNESSMAP\n     vRoughnessMapUv*=avTile;\n    #endif".replace('AV_SCALE',scale.toFixed(3)));
  };m.customProgramCacheKey=()=> 'altavista-floor-scale-'+scale;
 }
 const shadowTex=VIS.contact(),shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.36,polygonOffset:true,polygonOffsetFactor:-1});
 // All geometry is retained as a canonical export list. The renderer uses the
 // same primitive coordinates and material selections as the generated GLBs.
 function part(parent,kind,m,w,h,d,x,y,z,angle=0,casts=true){
  const o=new T.Mesh(geometry[kind],M[m]);o.position.set(x,y+h/2,z);const normalized=!['cyl','sphere','cone'].includes(kind);o.scale.set(normalized?w:w/2,kind==='sphere'?h/2:h,normalized?d:d/2);o.rotation.y=angle;o.castShadow=casts;o.receiveShadow=true;
  parent.add(o);descriptors.push({object:o,kind,material:m});return o;
 }
 const B=(p,m,w,h,d,x,y,z,angle=0,casts=true)=>part(p,'box',m,w,h,d,x,y,z,angle,casts);
 const C=(p,m,w,h,d,x,y,z,angle=0)=>part(p,'cyl',m,w,h,d,x,y,z,angle);
 const S=(p,m,w,h,d,x,y,z)=>part(p,'sphere',m,w,h,d,x,y,z);
 const R=(p,m,w,h,d,x,y,z,rot=0)=>part(p,'round',m,w,h,d,x,y,z,rot);
 function block(x,z,w,d){blocks.push(new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,2.72,z+d/2)))}
 // Floor finishes from the room polygons. Delicate seams indicate each board/tile.
 for(const r of data.rooms){
  const x=r.x+r.w/2,z=r.z+r.d/2,m=['bath','powder','laundry'].includes(r.kind)?'tile':r.kind==='balcony'?'balcony':r.kind==='kitchen'&&floor>7?'stone':'wood';
  B(structure,m+'Floor',r.w-.006,.105,r.d-.006,x,-.105,z,0,false);
  if(m==='wood')for(let p=r.x+.21;p<r.x+r.w-.05;p+=.21)B(structure,'darkWood',.006,.003,r.d-.025,p,.001,z,0,false);
  if(m==='tile'||m==='balcony'){
   for(let p=r.z+.60;p<r.z+r.d-.05;p+=.60)B(structure,'trim',r.w-.02,.002,.006,x,.001,p,0,false);
   for(let p=r.x+.60;p<r.x+r.w-.05;p+=.60)B(structure,'trim',.006,.002,r.d-.02,p,.001,z,0,false);
  }
  if(m==='wood')for(let j=0,p=r.x+.105;p<r.x+r.w-.05;p+=.21,j++){for(let z0=r.z+.3+(j%3)*.37;z0<r.z+r.d-.08;z0+=1.15)B(structure,'darkWood',Math.min(.195,r.x+r.w-p),.002,.005,p,.002,z0,0,false);}
  if(r.kind!=='balcony'){
   B(ceil,'trim',r.w-.005,.10,r.d-.005,x,H,z,0,false);
   if(!['hall','vest','storage'].includes(r.kind)){
    const radius=Math.min(.20,r.w*.11);
    C(ceil,'emissive',radius*1.9,.05,radius*1.9,x,H-.055,z);
    if(['living','studio','kitchen','bed','sleep','dining'].includes(r.kind)){
     const l=new T.PointLight('#ffdfbd',4.5,Math.max(4,Math.min(8,r.w+1)),2);l.position.set(x,H-.30,z);lights.push(l);group.add(l);
    }
   }
  }
 }
 function edgeBox(parent,m,e,y,h,t=.12,start=e.a,end=e.b){const length=end-start,center=(start+end)/2;
  return e.axis==='x'?B(parent,m,length,h,t,center,y,e.c):B(parent,m,t,h,length,e.c,y,center);
 }
 function edgeBlock(e,t){const len=e.b-e.a,c=(e.a+e.b)/2;e.axis==='x'?block(c,e.c,len,t):block(e.c,c,t,len)}
 for(const e of data.edges){
  if(e.kind==='open')continue;const t=e.rooms.length===1?.15:.12;
  if(e.kind==='wall'){
   const p=new T.Group();structure.add(p);wallGroups.push(p);edgeBox(p,'wall',e,0,H,t);edgeBox(p,'trim',e,0,.10,t+.018);edgeBox(p,'trim',e,.10,.012,t+.025);
   edgeBlock(e,t);
  }else if(e.kind==='door'||e.kind==='entry'||e.kind==='slider'){
   const p=new T.Group();structure.add(p);wallGroups.push(p);
   // Doorways are physically open. Header and jambs are above/outside collision envelope.
   edgeBox(p,'wall',e,2.13,H-2.13,t);
   edgeBox(p,'darkWood',e,2.08,.06,t+.025);
   for(const x of [e.a,e.b-.032])edgeBox(p,'darkWood',e,0,2.09,t+.02,x,x+.032);
   if(e.kind==='entry'){edgeBox(p,'darkWood',e,0,2.10,.075);edgeBlock(e,.075);}
  }else if(e.kind==='window'||e.kind==='rail'){
   const p=new T.Group();structure.add(p);wallGroups.push(p);
   const top=e.kind==='rail'?1.08:2.62,bot=e.kind==='rail'?.06:.12;
   edgeBox(p,'glass',e,bot,top-bot,.035);
   edgeBox(p,'metal',e,0,.09,.075);edgeBox(p,'metal',e,top,.06,.065);
   if(e.kind==='window'){edgeBox(p,'wall',e,2.68,.04,t);edgeBox(p,'stone',e,.09,.045,.12);}
   const len=e.b-e.a,num=Math.ceil(len/1.20);for(let i=0;i<=num;i++){const v=e.a+len*i/num;edgeBox(p,'metal',e,bot,top-bot,.075,v-.026,v+.026);}
   edgeBlock(e,.075);
  }
 }
 // Original procedural furniture meshes with dimensions tied to the plan footprints.
 for(const item of data.furniture){
  const p=new T.Group();p.name=item.type+'_'+item.room;p.position.set(item.x,0,item.z);p.rotation.y=item.rotation*Math.PI/180;furniture.add(p);
  const w=item.baseW,d=item.baseD,kind=item.type;
  const b=(m,ww,h,dd,x=0,y=0,z=0)=>B(p,m,ww,h,dd,x,y,z),c=(m,ww,h,dd,x=0,y=0,z=0)=>C(p,m,ww,h,dd,x,y,z),s=(m,ww,h,dd,x=0,y=0,z=0)=>S(p,m,ww,h,dd,x,y,z);
  const r=(m,ww,h,dd,x=0,y=0,z=0)=>R(p,m,ww,h,dd,x,y,z),
  q=(m,ww,h,dd,x=0,y=0,z=0,kind='pillow')=>part(p,kind,m,ww,h,dd,x,y,z),
  ring=(m,ww,h,dd,x=0,y=0,z=0)=>{const o=q(m,ww,dd,h,x,y,z,'ring');o.rotation.x=-Math.PI/2;o.position.y=y+h/2;return o;},
  leaf=(ww,h,dd,x,y,z,a)=>part(p,'leaf','leaf',ww,h,dd,x,y,z,a,false);
  if(!['shower','plant'].includes(kind))contactShadows.push({x:item.x,z:item.z,w:item.baseW*1.12,d:item.baseD*1.12,rotation:item.rotation*Math.PI/180});

  function legs(y=.14){for(const x of [-w*.41,w*.41])for(const z of [-d*.36,d*.36])b('darkWood',.055,y,.055,x,0,z)}
  if(kind==='bed'){
   legs();r('darkWood',w,.22,d,0,.13);r('linen',w*.97,.20,d*.95,0,.35);r('accent',w*.98,.085,d*.68,0,.55,d*.13);
   r('fabric',w,.73,.105,0,.10,-d/2+.055);
   for(let i=0;i<Math.max(2,Math.floor(w/.34));i++)r('fabric',w/Math.max(2,Math.floor(w/.34))-.016,.48,.065,(i-(Math.max(2,Math.floor(w/.34))-1)/2)*w/Math.max(2,Math.floor(w/.34)),.32,-d/2+.12);
   if(item.storage==='drawer'){for(const z of [-d*.26,d*.26]){b('wood',.035,.17,d*.43,w*.47,.16,z);b('metal',.018,.025,.12,w*.489,.235,z);}}
   const pillows=w>1.25?2:1;for(let i=0;i<pillows;i++){
    const x=(i-(pillows-1)/2)*w/pillows;q('linen',w/(pillows+0.27),.16,.43,x,.55,-d*.31);q('fabric',w/(pillows+1.10),.12,.24,x,.69,-d*.22);}
   for(let i=0;i<5;i++)r('accent',w*.91,.013,d*.019,0,.633,d*.29+i*d*.023);
   if(floor>9)r('linen',w*.92,.048,d*.24,0,.642,d*.33);
  }else if(kind==='sofa'||kind==='outdoor'){
   legs(.12);const upholstery=kind==='outdoor'?'linen':floor>=15?'leather':'fabric';
   r(upholstery,w,.23,d,0,.12);r(upholstery,w,.45,d*.19,0,.35,-d*.405);
   for(const x of [-w*.45,w*.45])r(upholstery,w*.10,.35,d*.86,x,.35,0);
   const count=Math.max(1,Math.round(w/.65));for(let i=0;i<count;i++){const x=(i-(count-1)/2)*w/count;
    r(upholstery,w/count*.90,.13,d*.62,x,.35,d*.045);
    r(upholstery,w/count*.90,.34,d*.19,x,.48,-d*.30);
    q('accent',Math.min(.35,w/count*.72),.29,.15,x,.48,-d*.17);
    r('linen',w/count*.78,.009,.013,x,.473,d*.33);
   }
  }else if(['table','coffee','desk','nightstand','tv','island','kitchen','grill','wardrobe','wine','laundry','vanity'].includes(kind)){
   if(['kitchen','island','grill'].includes(kind)){
    r('wood',w,.80,d*.98,0,.08);b('stone',w+.012,.055,d+.015,0,.88);
    const units=Math.max(2,Math.floor(w/.52));
    for(let i=0;i<units;i++){const x=(i-(units-1)/2)*w/units;r('darkWood',w/units-.018,.63,.025,x,.13,d*.49);r('steel',Math.min(.18,w/units*.40),.021,.029,x,.65,d*.52);}
    if(kind!=='island'){
     const hob=Math.min(.57,w*.29),hx=-w*.25,sx=w*.29;
     r('black',hob,.026,d*.65,hx,.936);for(const x of [-hob*.24,hob*.24])for(const z of [-d*.17,d*.17]){ring('steel',Math.min(.14,hob*.44),.014,Math.min(.14,d*.27),hx+x,.965,z);}
     r('steel',w*.27,.038,d*.53,sx,.936);r('black',w*.22,.017,d*.43,sx,.976);
     b('steel',.025,.22,.025,sx,.965,-d*.27);r('steel',.025,.025,.13,sx,1.16,-d*.20);
     if(w>=1.2){r('black',Math.min(.52,w*.33),.46,.042,hx,.18,d*.505);b('steel',Math.min(.45,w*.28),.04,.045,hx,.64,d*.535);r('black',Math.min(.47,w*.31),.11,.030,hx,.40,d*.533);}
     if(kind==='kitchen'&&w>=1.65){b('wood',w*.58,.51,d*.54,-w*.13,1.75,-d*.21);b('emissive',w*.56,.018,.03,-w*.13,1.72,-d*.022);
      r('steel',Math.min(.65,w*.32),.07,d*.38,hx,1.49,-d*.13);b('steel',.15,.25,.17,hx,1.55,-d*.21);
      if(w>=2.4){r('black',Math.min(.46,w*.17),.25,.095,w*.15,1.8,-d*.01);b('steel',.045,.19,.03,w*.24,1.83,d*.04);}
     }
     if(kind==='kitchen'&&w>=2.35){r('steel',Math.min(.48,w*.20),.62,.043,w*.35,.16,d*.51);b('black',.023,.30,.037,w*.35-.17,.34,d*.54);}
     if(w>=1.6){c('wood',.12,.17,.12,-w*.05,.936,-d*.23);c('ceramic',.10,.12,.10,w*.04,.936,-d*.22);}
    }else{r('stone',w*.23,.022,d*.30,0,.938);q('ceramic',.17,.09,.17,-w*.22,.938,0,'basin');}
   }else if(kind==='wardrobe'||kind==='wine'){
    const hh=kind==='wine'?1.25:2.15;r(kind==='wine'?'darkWood':'wood',w,hh,d);
    const n=Math.max(2,Math.round(w/.54));for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n;r(kind==='wine'?'glass':'trim',w/n-.016,hh-.15,.029,x,.06,d/2+.005);r('steel',.021,.23,.028,x+.06,hh*.46,d/2+.029);}
    if(kind==='wine')for(let y=.22;y<hh-.1;y+=.24)b('darkWood',w*.88,.028,.065,0,y,d*.49);
   }else if(kind==='laundry'){
    r('white',w,.83,d);const o=q('steel',w*.69,w*.69,.055,0,.19,d/2+.012,'ring');r('black',w*.53,w*.46,.030,0,.24,d/2+.023);b('steel',w*.70,.06,.035,0,.75,d/2+.018);
    const dial=c('metal',.05,.026,.05,w*.25,.80,d*.42);
   }else if(kind==='vanity'){
    r('wood',w,.64,d,0,.10);b('stone',w,.06,d,0,.74);
    q('ceramic',w*.60,.15,d*.64,0,.80,0,'basin');r('steel',.025,.19,.025,0,.80,-d*.34);r('steel',.025,.025,.13,0,.965,-d*.23);
    b('metal',w*.88,.60,.042,0,1.17,-d*.46);b('mirror',w*.82,.54,.026,0,1.20,-d*.423);
    c('ceramic',.085,.10,.085,w*.38,.80,d*.08);c('steel',.055,.024,.055,w*.38,.90,d*.08);
   }else if(kind==='tv'){
    r('darkWood',w,.40,d,0,.04);for(let i=0;i<3;i++)r('wood',w/3-.016,.28,.02,(i-1)*w/3,.10,d*.49);
    r('black',w*.86,.55,.055,0,.46,-d*.12);b('mirror',w*.80,.48,.009,0,.495,-d*.12+.030);b('metal',w*.25,.04,.15,0,.43,0);
   }else{
    const height=kind==='coffee'?.40:kind==='nightstand'?.53:.75;legs(height-.055);r(kind==='desk'?'wood':'stone',w,.055,d,0,height-.055);
    if(kind==='nightstand'){r('wood',w,.20,d,0,.12);r('steel',w*.31,.021,.031,0,.21,d*.50);c('metal',.15,.035,.15,0,height,0);c('metal',.033,.25,.033,0,height+.035,0);q('linen',Math.min(.23,w*.76),.17,Math.min(.23,d*.76),0,height+.23,0,'basin');}
    if(kind==='table'){
     // Tucked-in chairs, wholly within the existing collision footprint.
     for(const sign of [-1,1]){const cw=Math.min(.38,w*.39),cd=Math.min(.35,d*.34),z=sign*d*.32;
      if(d>=.68){for(const dx of [-cw*.4,cw*.4])for(const dz of [-cd*.37,cd*.37])b('darkWood',.028,.40,.028,dx,0,z+dz);r('fabric',cw,.075,cd,0,.41,z);r('wood',cw,.25,.043,0,.47,z+sign*cd*.39);}}
     q('ceramic',.19,.085,.19,0,height,0,'basin');}
    if(kind==='coffee'){r('book',Math.min(.28,w*.33),.027,Math.min(.18,d*.38),-w*.18,height,0);r('accent',Math.min(.24,w*.30),.018,Math.min(.17,d*.34),-w*.18,height+.027,.013);c('ceramic',.10,.065,.10,w*.22,height,d*.13);}
    if(kind==='desk'){r('black',w*.45,.28,.04,0,height+.06,-d*.22);b('steel',w*.40,.022,d*.26,0,height,0);r('book',w*.17,.025,d*.31,w*.31,height,0);}
   }
  }else if(kind==='shower'){
   b('tile',w,.035,d);b('glass',w,.10,.04,0,2.02,-d*.48);b('glass',.035,1.98,d,-w*.48,0,0);b('steel',.033,1.92,.033,-w*.46,.05,-d*.45);c('steel',.18,.035,.18,-w*.37,1.92,-d*.32);
   b('steel',.07,.015,.07,w*.23,.039,d*.28);b('steel',.055,.055,.055,-w*.44,1.05,-d*.42);b('stone',.12,.035,d*.26,-w*.42,1.11,0);c('ceramic',.056,.14,.056,-w*.39,1.145,0);
  }else if(kind==='toilet'){
   r('white',w*.82,.68,d*.34,0,0,-d*.30);q('white',w,.43,d*.74,0,.02,d*.10,'basin');ring('white',w*.95,.08,d*.69,0,.43,d*.10);ring('steel',.054,.014,.054,0,.68,-d*.30);
  }else if(kind==='plant'){
   q('ceramic',w*.88,.30,d*.88,0,0,0,'basin');c('coffee',w*.66,.04,d*.66,0,.22,0);
   for(let k=0;k<11;k++){const a=k*2.399;leaf(w*.50,.4,d*.78,Math.sin(a)*w*.17,.25+k*.025,Math.cos(a)*d*.17,a);}
  }
  // Shower remains walkable; all other footprints prevent camera clipping.
  if(kind!=='shower')block(item.x,item.z,item.w,item.d);
 }
 // Window treatments, rugs and wall art only inside their corresponding room.
 for(const r of data.rooms){
  if(!['living','bed','sleep','studio','dining'].includes(r.kind))continue;
  const x=r.x+r.w/2,z=r.z+r.d/2;
  if(r.w>2.3&&r.d>2.3)B(details,'rug',r.w*.44,.006,r.d*.38,x,.006,z);
  // art plaque in neutral geometrical shapes, positioned at a solid wall only
  for(const e of data.edges.filter(e=>e.kind==='window'&&e.rooms.includes(r.id)&&e.b-e.a>.72)){
   const sign=e.axis==='x'?Math.sign(z-e.c):Math.sign(x-e.c),len=e.b-e.a,c=(e.a+e.b)/2,ww=Math.min(.44,len*.28);
   if(e.axis==='x')B(wallArt,'metal',len,.035,.035,c,H-.16,e.c+sign*.10);else B(wallArt,'metal',.035,.035,len,e.c+sign*.10,H-.16,c);
   for(const t of [e.a+ww*.51,e.b-ww*.51])part(wallArt,'drape','drape',ww,H-.26,.14,e.axis==='x'?t:e.c+sign*.105,.11,e.axis==='x'?e.c+sign*.105:t,e.axis==='x'?0:Math.PI/2,false);
  }
  const e=data.edges.find(e=>e.kind==='wall'&&e.rooms.includes(r.id)&&e.b-e.a>.90);
  if(e){const center=(e.a+e.b)/2,len=Math.min(.80,e.b-e.a-.14),sign=e.axis==='x'?Math.sign(z-e.c):Math.sign(x-e.c);
   if(e.axis==='x'){B(wallArt,'darkWood',len,.53,.035,center,1.55,e.c+sign*.09);B(wallArt,'art',len*.88,.45,.015,center,1.59,e.c+sign*.115);}
   else{B(wallArt,'darkWood',.035,.53,len,e.c+sign*.09,1.55,center);B(wallArt,'art',.015,.45,len*.88,e.c+sign*.115,1.59,center);}
  }
 }
 // All walls share the same cutaway scale. Move their static parts into a
 // common reveal group, and instance opaque primitives by material / geometry.
 // Keep transparent pieces individually sortable, with identical transforms.
 const packedWalls=new T.Group();packedWalls.name='Paredes recortáveis';structure.add(packedWalls);
 const sections=[structure,furniture,ceil,details,wallArt,packedWalls],wallSet=new Set(wallGroups);
 group.updateMatrixWorld(true);
 const batchSets=new Map(),instanceMeshes=[],mat4=new T.Matrix4(),inv=new T.Matrix4(),qu=new T.Quaternion(),sc=new T.Vector3(),pos=new T.Vector3();
 for(const desc of descriptors){
  const o=desc.object;let parent=o.parent,owner=structure;
  while(parent&&parent!==group){if(wallSet.has(parent)){owner=packedWalls;break;}if(sections.includes(parent)){owner=parent;break;}parent=parent.parent;}
  inv.copy(owner.matrixWorld).invert();mat4.multiplyMatrices(inv,o.matrixWorld);
  if(o.material.transparent){owner.add(o);mat4.decompose(o.position,o.quaternion,o.scale);continue;}
  const id=owner.uuid+'|'+desc.kind+'|'+desc.material+'|'+o.castShadow+'|'+o.receiveShadow;
  let v=batchSets.get(id);if(!v){v={owner,geometry:o.geometry,material:o.material,casts:o.castShadow,receives:o.receiveShadow,matrices:[]};batchSets.set(id,v);}
  v.matrices.push(mat4.clone());o.removeFromParent();
 }
 for(const v of batchSets.values()){
  const m=new T.InstancedMesh(v.geometry,v.material,v.matrices.length);
  for(let i=0;i<v.matrices.length;i++)m.setMatrixAt(i,v.matrices[i]);
  m.instanceMatrix.needsUpdate=true;m.castShadow=v.casts;m.receiveShadow=v.receives;m.computeBoundingBox();m.computeBoundingSphere();v.owner.add(m);m.userData.detailGeometry=v.geometry;for(const [name,g] of Object.entries(VIS.shapes))if(g===v.geometry&&VIS.lowShapes[name])m.userData.lowGeometry=VIS.lowShapes[name];instanceMeshes.push(m);
 }
 // Drop the original leaf objects (no duplicate geometry or draw objects retained).
 for(const p of wallGroups)p.removeFromParent();
 for(const p of [...furniture.children])if(p.isGroup&&p.children.length===0)p.removeFromParent();
 const contactMesh=new T.InstancedMesh(detailPlane,shadowMat,contactShadows.length),temp=new T.Object3D();
 for(let i=0;i<contactShadows.length;i++){const v=contactShadows[i];temp.position.set(v.x,.009,v.z);temp.scale.set(v.w,1,v.d);temp.rotation.y=v.rotation;temp.updateMatrix();contactMesh.setMatrixAt(i,temp.matrix);}contactMesh.computeBoundingSphere();contactMesh.renderOrder=1;details.add(contactMesh);instanceMeshes.push(contactMesh);
 const primitiveCount=descriptors.length;descriptors.length=0;wallGroups.length=0;wallGroups.push(packedWalls);
 batchSets.clear();
 const key=new T.DirectionalLight('#fff2d9',.9);key.position.set(-3,5,8);group.add(key,key.target);
 const nav=new NavGrid(blocks,{minX:-data.width/2+.02,maxX:data.width/2-.02,minZ:-data.depth/2+.02,maxZ:data.depth/2-.02});
 const stages=staticStages(data),routes={},unreachable=[];
 // Prevalidated floor-specific waypoints are regenerated if model geometry changes.
 // No fetch, no external dependencies, and no repeated BFS at apartment entry.
 let cached=Array.isArray(data.tour)&&data.tour.length===stages.length&&stages.filter(s=>s.room).every(s=>{
   const saved=data.tour.find(v=>v.key===s.key);return saved?.pos&&saved?.look&&nav.valid(saved.pos[0],saved.pos[2]);
 });
 if(cached)for(let i=4;i<stages.length-2;i++){
   const pts=data.routePoints?.[i]?.map(V);
   if(!pts||pts.length<2||pts.some((v,j)=>j&&!nav.clear(pts[j-1],v))||
      pts[0].distanceTo(V(data.tour[i].pos))>.001||pts.at(-1).distanceTo(V(data.tour[i+1].pos))>.001){cached=false;break;}
   routes[i]=routeCurve(pts);
 }
 if(cached){
  for(const s of stages.filter(s=>s.room)){const v=data.tour.find(t=>t.key===s.key);s.pos=v.pos;s.look=v.look;s.actual=V(v.pos);}
 }else{
 // Find all visible-room points on the same traversable component. Prefer a
 // free point well inside each room and looking towards a distinct furnishing.
 const firstRoom=data.rooms.find(r=>r.id===data.stageRooms[0]);
 const candidate=nav.nearest(new T.Vector3(firstRoom.x+firstRoom.w/2,1.53,firstRoom.z+firstRoom.d/2),p=>p.x>firstRoom.x+.12&&p.x<firstRoom.x+firstRoom.w-.12&&p.z>firstRoom.z+.12&&p.z<firstRoom.z+firstRoom.d-.12);
 const reachable=nav.reachable(candidate);
 for(const s of stages.filter(x=>x.room)){
  const r=data.rooms.find(r=>r.id===s.room);const target=data.furniture.find(i=>i.room===r.id&&['sofa','bed','kitchen','table','shower','laundry','outdoor'].includes(i.type));
  const cx=r.x+r.w/2,cz=r.z+r.d/2;let best=-1,bestScore=Infinity;
  for(let i=0;i<nav.free.length;i++)if(reachable[i]){const p=nav.point(i);if(p.x<r.x+.11||p.x>r.x+r.w-.11||p.z<r.z+.11||p.z>r.z+r.d-.11)continue;
   const dx=p.x-(target?.x??cx),dz=p.z-(target?.z??cz),dist=Math.hypot(dx,dz);
   let score=Math.abs(dist-Math.min(1.55,r.w*.48,r.d*.60))+.18*Math.hypot(p.x-cx,p.z-cz);
   if(r.kind==='balcony')score=Math.abs(p.x-cx)+Math.abs(p.z-cz);if(score<bestScore){bestScore=score;best=i;}
  }
  if(best<0){unreachable.push(s.room);best=nav.nearest(new T.Vector3(cx,1.53,cz),(_,i)=>!!reachable[i]);}
  if(best<0)throw new Error('Unidade sem área caminhável: '+floor);
  s.actual=nav.point(best);s.pos=s.actual.toArray();
  const look=r.kind==='balcony'?new T.Vector3(s.actual.x,1.40,30):new T.Vector3(target?.x??cx,1.05,target?.z??cz);
  if(look.distanceTo(s.actual)<.35)look.set(s.actual.x,1.35,s.actual.z+1);
  s.look=look.toArray();
 }
 for(let i=4;i<stages.length-2;i++){const a=stages[i].actual,b=stages[i+1].actual,pts=nav.path(a,b);if(!pts)throw new Error('Rota não conectada '+floor+' '+stages[i].key);routes[i]=routeCurve(pts);}
 }
 function display(cut,col,inside){reveal.value=col;packedWalls.scale.y=1-cut*.82;ceil.visible=inside;details.visible=col>.01;furniture.visible=col>.06;wallArt.visible=inside&&col>.01;}
 let currentInside=false,geometryTier='',lastTier='',lastLightPos=new T.Vector3(Infinity,Infinity,Infinity),disposed=false;
 function setView(position,tier='balanced'){
  if(tier!==geometryTier){geometryTier=tier;for(const m of instanceMeshes)if(m.userData.lowGeometry)m.geometry=(tier==='low'||tier==='balanced')?m.userData.lowGeometry:m.userData.detailGeometry;contactMesh.visible=tier!=='low';}
  if(!currentInside){for(const l of lights)l.visible=false;lastTier='';return;}
  if(tier===lastTier&&lastLightPos.distanceToSquared(position)<.36)return;
  lastTier=tier;lastLightPos.copy(position);
  const limit=tier==='ultra'?lights.length:tier==='high'?Math.min(6,lights.length):tier==='low'?2:4;
  const nearest=lights.slice().sort((a,b)=>a.position.distanceToSquared(position)-b.position.distanceToSquared(position));
  for(let i=0;i<nearest.length;i++)nearest[i].visible=i<limit;
 }
 function update(dt,warmth,inside){if(currentInside!==inside){currentInside=inside;lastTier='';}const a=1-Math.exp(-dt*3);
  for(const l of lights){if(!inside)l.visible=false;l.intensity=T.MathUtils.lerp(l.intensity,inside?2.5+warmth*3.0:0,a);}
  key.intensity=inside?.45:1.15;M.emissive.emissiveIntensity=.6+warmth*.75;
 }
 function dispose(){if(disposed)return;disposed=true;scene.remove(group);for(const m of instanceMeshes)m.dispose();for(const material of materials)material.dispose();shadowTex.dispose();shadowMat.dispose();group.clear();instanceMeshes.length=0;lights.length=0;wallGroups.length=0;}
 return {group,nav,routes,stages,data,descriptors,primitiveCount,materials:M,walls:wallGroups,blocks,lights,reveal,unreachable,setDisplay:display,update,setView,dispose};
}
Object.assign(A,{getUnit,fmtArea,staticStages,createApartment});
})(window.Altavista);
