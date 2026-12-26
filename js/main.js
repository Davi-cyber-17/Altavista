/* Altavista Imóveis — JavaScript editável, sem framework. */
(async function(A){
"use strict";
const T=AltavistaThree.THREE; const {RGBELoader}=AltavistaThree; const {createWorld,createApartment,clamp,smooth,V,initModals,assetURL}=A;
const $=id=>document.getElementById(id),base='./';
const exp=$('experience'),host=$('scene'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const state={mode:'facade',floor:clamp(Math.trunc(+new URLSearchParams(location.search).get('andar'))||18,1,18),progress:0,target:0,step:-1,ready:false,fallback:false,cardClosed:false,quality:'auto',light:'sunset',pano:'living',hoverFloor:null};
let renderer,scene,camera,world,apartment,panoMesh,panoTex,panoSerial=0,modalApi,toastTimer,rendering=true,ratio=1,orbitAz=.65,orbitPolar=.88,orbitDist=19,yaw=0,pitch=0,walkPos=new T.Vector3(),keys=new Set(),lastMode='facade',last=performance.now(),screenWidth=innerWidth,orbitTarget=new T.Vector3(0,.3,0);
let rafId=null,dirty=true,settleUntil=0,lastDraw=-Infinity,lastShadowAt=-Infinity,shadowDirty=true,forceShadow=true,contextLost=false,destroyed=false,autoTier='balanced',autoRatio=null,lastResizeW=0,lastResizeH=0,appliedRatio=0,lastSceneKind='',lastCut=null,envScheduled=false,envLoading=false,envFailed=false,hdrTexture=null,envGeneration=0,journeyToken=0,lastFallbackPath='';
const metrics={renderedFrames:0,shadowFrames:0,scheduledFrames:0,apartmentBuildMs:0,apartmentLoads:0,apartmentDisposals:0,frameEMA:0,renderCPUms:0,qualityChanges:0};
let sampleStart=0,sampleCount=0,sampleBad=0,sampleSum=0,stableWindows=0;
const tier=()=>state.quality==='auto'?autoTier:state.quality;
const mobile=()=>Math.min(screenWidth,innerHeight)<600;
// enquadramento: considera largura, altura e proporção da cena
function frame(){const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight,a=w/h;return {h,tall:a<.65,low:a>1&&h<540,k:Math.max(1,.46/a)}}
const frameInterval=()=>tier()==='low'||mobile()&&tier()!=='high'?1000/30:1000/60;
function canDraw(){return renderer&&!destroyed&&!contextLost&&!state.fallback&&rendering&&!document.hidden&&!modalApi?.modal.open;}
function schedule(){if(rafId===null&&canDraw()){metrics.scheduledFrames++;rafId=requestAnimationFrame(animate);}}
function stopFrame(){if(rafId!==null){if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(rafId);rafId=null;}}
function invalidate(duration=0,shadows=false){dirty=true;if(duration)settleUntil=Math.max(settleUntil,performance.now()+duration);if(shadows){shadowDirty=true;forceShadow=true;}
 if(state.fallback){if(state.mode==='tour'){state.progress=state.target;cardStep(Math.round(state.progress));$('progress').value=Math.round(state.progress/endStage()*1000);$('percent').textContent=Math.round(state.progress/endStage()*100)+'%';}updateFallback();return;}
 schedule();
}
function disposePanorama(){panoSerial++;customPano=false;if(panoTex){if(panoMesh){panoMesh.material.map=null;panoMesh.material.needsUpdate=true;}panoTex.dispose();panoTex=null;}}
function releaseApartment(){if(!apartment)return;apartment.dispose();apartment=null;metrics.apartmentDisposals++;renderer?.renderLists?.dispose?.();lastSceneKind='';lastCut=null;}
let journey=null,stages=A.staticStages(A.getUnit(state.floor)),livePano=null,customPano=false;
const endStage=()=>stages.length-1;
const unit=()=>A.getUnit(state.floor);
const orbitLimit=()=>Math.max(18,Math.hypot(unit().width,unit().depth)*2.9);
function rebuildStages(){
 const wrap=$('steps');wrap.replaceChildren();
 stages.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s.name;b.title=s.title;b.setAttribute('aria-label',s.name);b.onclick=()=>setMode('tour',i);wrap.append(b)});
 const sel=$('pano-select');sel.replaceChildren();
 for(const s of stages.filter(s=>s.room)){const opt=document.createElement('option');opt.value=s.key;opt.textContent=s.name;sel.append(opt);}
 state.pano=stages[4].key;sel.value=state.pano;state.step=-1;
}
function ensureApartment(){
 if(state.fallback||!scene||!renderer)return false;
 if(apartment?.data.floor===state.floor)return true;
 releaseApartment();
 try{const start=performance.now();apartment=createApartment(scene,renderer,base,state.floor);metrics.apartmentBuildMs=performance.now()-start;metrics.apartmentLoads++;lastSceneKind='';lastCut=null;stages=apartment.stages;rebuildStages();state.ready=true;document.documentElement.dataset.model='ready';return true;}
 catch(err){console.error('Falha no apartamento',err);toast('Não foi possível preparar a unidade. Use a planta e a galeria.');return false;}
}

const qA=new T.Quaternion(),qB=new T.Quaternion(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0),tmp=new T.Vector3(),tmp2=new T.Vector3(),ray=new T.Raycaster(),mouse=new T.Vector2();
const lightLabels={dawn:'Amanhecer',day:'Dia',sunset:'Pôr do sol',night:'Noite'};
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2900)}
const commercial=window.AltavistaDados || {apartamento:{},exemplos_originais:[]};
modalApi=initModals(base,commercial,()=>state.floor,toast);modalApi.modal.addEventListener('close',()=>invalidate());
function selectFloor(n){
 const previous=state.floor;state.floor=clamp(Math.round(n),1,18);
 if(previous!==state.floor){releaseApartment();disposePanorama();state.hoverFloor=null;journeyToken++;stages=A.staticStages(unit());journey=null;state.progress=state.target=0;state.step=-1;livePano=null;customPano=false;}
 $('floor').value=state.floor;$('floor-num').value=String(state.floor).padStart(2,'0');$('floor-minus').disabled=state.floor===1;$('floor-plus').disabled=state.floor===18;
 const d=unit();$('floor-identity').textContent=d.name;$('floor-area').textContent=A.fmtArea(d.area);
 $('floor-meta').textContent=(d.studio?'Studio':d.bedrooms+' dorm.')+(d.suites?' · '+d.suites+' suíte'+(d.suites>1?'s':''):'')+' · '+d.bathrooms+' banh.';
 if(world){world.selectFloor(state.floor);warmApartment();}
 if(previous!==state.floor||state.step<0){rebuildStages();if(state.mode!=='facade'){state.mode='facade';scrollStep(0,true);updateUI();}cardStep(0);updateFallback();}
 invalidate(previous!==state.floor?160:0);
}
$('floor').oninput=e=>selectFloor(+e.target.value);$('floor-minus').onclick=()=>selectFloor(state.floor-1);$('floor-plus').onclick=()=>selectFloor(state.floor+1);selectFloor(state.floor);
if('scrollRestoration' in history)history.scrollRestoration='manual';
function maxScroll(){return Math.max(1,document.documentElement.scrollHeight-innerHeight)}
function scrollStep(n,instant=false){state.target=clamp(n,0,endStage());window.scrollTo({top:state.target/endStage()*maxScroll(),behavior:instant||reduce?'instant':'smooth'});if(instant||reduce)state.progress=state.target;invalidate();}
function cardStep(n){if(n===state.step)return;state.step=n;const s=stages[n];$('room-kicker').textContent=String(state.floor).padStart(2,'0')+'º ANDAR · '+unit().name+' · '+A.fmtArea(unit().area);$('room-title').textContent=s.title;$('room-desc').textContent=s.desc;$('room-action').innerHTML=n===endStage()?'Agendar visita <span>↗</span>':n<=3?'Entrar no apartamento <span>→</span>':'Explorar livremente <span>→</span>';$('room-action').onclick=()=>n===endStage()?modalApi.show('contact'):n<=3?setMode('tour',4):setMode('free',n);$('step-label').textContent=String(n+1).padStart(2,'0')+' / '+s.name;$('steps').querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===n);b.setAttribute('aria-current',i===n?'step':'false')});$('prev').disabled=n===0;$('next').disabled=n===endStage();}

function updateUI(){const mode=state.mode;exp.className=mode;host.className=mode;$('hero').hidden=mode!=='facade';$('floor-panel').hidden=mode!=='facade';$('intro-footer').hidden=mode!=='facade';$('timeline').hidden=mode==='facade'||mode==='panorama';$('room-card').hidden=!(mode==='tour'||mode==='model')||state.cardClosed;$('show-card').hidden=!(mode==='tour'||mode==='model')||!state.cardClosed;$('floor-marker').hidden=mode!=='facade'||state.fallback;$('walk-hint').hidden=mode!=='free';$('mobile-move').hidden=mode!=='free';$('panorama-tools').hidden=mode!=='panorama';$('free-btn').classList.toggle('active',mode==='free');document.querySelectorAll('#menu-pop button[data-mode]').forEach(b=>b.classList.toggle('current',mode===b.dataset.mode));$('menu-pop').hidden=true;$('menu').setAttribute('aria-expanded','false');if(state.fallback&&mode==='free')toast('Exploração livre requer WebGL. Use as imagens e a galeria.');}
function setMode(mode,step){journey=null;journeyToken++;if(!['facade','tour','model','free','panorama'].includes(mode))return;
 if(mode!=='facade'&&!state.fallback&&!ensureApartment())return; 
 lastMode=state.mode;if(mode!=='panorama'&&lastMode==='panorama')disposePanorama();state.mode=mode;state.cardClosed=false;keys.clear();
 if(mode==='facade'){scrollStep(0,true);state.progress=state.target=0;cardStep(0)}
 if(mode==='tour'){let n=step??(state.progress<2?2:state.progress);if(lastMode==='facade'&&n>3)state.progress=0;scrollStep(n,reduce);cardStep(Math.round(n))}
 if(mode==='model'){orbitAz=.62;orbitPolar=.81;orbitDist=modelPose(false).pos.length();scrollStep(3,true);cardStep(3)}
 if(mode==='free'&&apartment){const s=stages[clamp(Math.round(step??state.target),4,endStage()-1)];walkPos.copy(s.actual);const d=V(s.look).sub(walkPos).normalize();yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);cardStep(stages.indexOf(s));}
 if(mode==='panorama')loadPanorama(stages.some(s=>s.key===state.pano&&s.room)?state.pano:stages[4].key);
 updateUI();updateFallback();invalidate(1800,true);}
document.addEventListener('altavista:mode',e=>setMode(e.detail));document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('home').onclick=e=>{e.preventDefault();setMode('facade')};function beginJourney(){if(!state.fallback&&!ensureApartment())return;if(reduce||state.fallback||!apartment){setMode('tour',3);return}if(journey)return;const token=++journeyToken;exp.classList.add('departing');setTimeout(()=>{if(token!==journeyToken||state.mode!=='facade'||destroyed)return;state.mode='tour';state.cardClosed=false;state.progress=state.target=0;updateUI();journey={from:0,to:3,start:performance.now(),duration:2600};invalidate(1800,true);},260)}
$('begin').onclick=$('floor-explore').onclick=$('scroll-start').onclick=beginJourney;
addEventListener('wheel',()=>{if(journey){journey=null;invalidate()}},{passive:true});addEventListener('touchstart',()=>{if(journey){journey=null;invalidate()}},{passive:true});
$('prev').onclick=()=>setMode('tour',Math.max(0,Math.round(state.target)-1));$('next').onclick=()=>setMode('tour',Math.min(endStage(),Math.round(state.target)+1));$('progress').oninput=e=>{state.mode='tour';if(!state.fallback&&!ensureApartment())return;scrollStep(+e.target.value/1000*endStage(),true);updateUI()};
$('menu').onclick=()=>{let open=$('menu-pop').hidden;$('menu-pop').hidden=!open;$('menu').setAttribute('aria-expanded',String(open))};$('hide-card').onclick=()=>{state.cardClosed=true;updateUI()};$('show-card').onclick=()=>{state.cardClosed=false;updateUI()};
$('walk-help').onclick=()=>toast('WASD ou setas: caminhar. Arraste para olhar; no celular use as setas na tela.');$('quality').onchange=e=>{state.quality=e.target.value;autoRatio=null;autoTier='balanced';sampleStart=0;stableWindows=0;resize(true);invalidate(1800,true);toast('Qualidade: '+e.target.selectedOptions[0].text)};
document.querySelectorAll('[data-light]').forEach(b=>b.onclick=()=>{state.light=b.dataset.light;world?.setMood(state.light);document.querySelectorAll('[data-light]').forEach(v=>v.classList.toggle('active',v===b));toast(lightLabels[state.light]);updateFallback();invalidate(2000,true)});
$('pano-select').onchange=e=>loadPanorama(e.target.value);$('pano-file').onchange=e=>{if(e.target.files[0]){const url=URL.createObjectURL(e.target.files[0]);loadPanorama('custom',url);e.target.value='';}};
function stageImage(s){const d=unit();return s?.room?d.folder+'/perspectiva-'+s.key+'.jpg':d.folder+'/maquete.jpg';}
function updateFallback(){if(!state.fallback)return;const d=unit(),s=stages[Math.min(endStage(),Math.round(state.progress))];let path;
 if(state.mode==='facade'||state.mode==='tour'&&state.progress<1.5)path='assets/tour/fachada/fachada-'+({day:'dia',dawn:'dia',sunset:'por-do-sol',night:'noite'}[state.light])+'.jpg';
 else if(state.mode==='panorama')path=d.folder+'/panorama-'+(stages.some(s=>s.room&&s.key===state.pano)?state.pano:stages[4].key)+'.jpg';
 else if(state.mode==='model')path=d.folder+'/maquete.jpg';
 else path=stageImage(s);
 if(path!==lastFallbackPath){lastFallbackPath=path;$('fallback-img').src=base+path;}
}
addEventListener('scroll',()=>{if(['model','panorama','free'].includes(state.mode))return;state.target=clamp(scrollY/maxScroll()*endStage(),0,endStage());if(state.target>.025&&state.mode==='facade'){if(!state.fallback&&!ensureApartment())return;state.mode='tour';updateUI()}if(!journey&&state.target<.025&&state.mode==='tour'&&state.progress<.12){state.mode='facade';updateUI()}invalidate();},{passive:true});
addEventListener('keydown',e=>{if(modalApi.modal.open||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;const k=e.key.toLowerCase();if(k==='escape'){setMode('model');return}if(state.mode==='free'&&['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);invalidate()}else if(state.mode==='tour'&&['arrowright','arrowleft'].includes(k)){e.preventDefault();setMode('tour',clamp(Math.round(state.target)+(k==='arrowright'?1:-1),0,endStage()))}});
addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());invalidate()});addEventListener('blur',()=>{keys.clear();invalidate()});document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);invalidate()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys.delete(b.dataset.key);invalidate()}});
function maxRatio(q=tier()){
 const dpr=typeof devicePixelRatio==='number'?devicePixelRatio:1;
 return Math.min(dpr,q==='ultra'?2:q==='high'?1.75:q==='low'?(mobile()?.72:.82):mobile()?1.75:1.5);
}
function resize(force=false){if(!renderer)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);screenWidth=w;
 if(state.quality==='auto'&&autoRatio===null)autoRatio=maxRatio();
 const desired=state.quality==='auto'?Math.min(autoRatio,maxRatio()):maxRatio();
 ratio=Math.max(.5,Math.min(desired,Math.sqrt((tier()==='ultra'?6000000:3600000)/(w*h))));
 const sizeChanged=w!==lastResizeW||h!==lastResizeH;
 if(Math.abs(ratio-appliedRatio)>.005){renderer.setPixelRatio(ratio);appliedRatio=ratio;}
 if(sizeChanged||force){renderer.setSize(w,h,false);lastResizeW=w;lastResizeH=h;camera.aspect=w/h;camera.updateProjectionMatrix();}
 const q=tier(),size=q==='ultra'?Math.min(3072,renderer.capabilities?.maxTextureSize||3072):q==='high'?2048:q==='low'?512:mobile()?768:1200;
 renderer.shadowMap.enabled=true;
 if(world&&world.sun.shadow.mapSize.x!==size){world.sun.shadow.map?.dispose();world.sun.shadow.map=null;world.sun.shadow.mapSize.set(size,size);world.sun.shadow.needsUpdate=true;shadowDirty=true;forceShadow=true;}
 if(sizeChanged||force)invalidate(160,true);else invalidate();
}
function adapt(now,elapsed,cpu,moving){
 if(moving&&elapsed>0&&elapsed<180)metrics.frameEMA=metrics.frameEMA?metrics.frameEMA*.92+elapsed*.08:elapsed;
 if(state.quality!=='auto'||!moving||elapsed<=0||elapsed>180){sampleStart=0;sampleCount=0;sampleSum=0;sampleBad=0;return;}
 const target30=mobile()||tier()==='low';
 if(!sampleStart){sampleStart=now;sampleCount=0;sampleSum=0;sampleBad=0;return;}
 sampleCount++;sampleSum+=elapsed;if(elapsed>(target30?46:30)||cpu>(target30?25:16))sampleBad++;
 if(now-sampleStart<1800||sampleCount<20)return;
 const mean=sampleSum/sampleCount,poor=sampleBad/sampleCount>.30||mean>(target30?43:25);
 if(poor){stableWindows=0;if(autoRatio>1){autoRatio=Math.max(1,autoRatio-.13);metrics.qualityChanges++;resize();}else if(autoTier!=='low'){autoTier='low';autoRatio=maxRatio('low');metrics.qualityChanges++;resize();invalidate(260,true);}}
 else if(mean<(target30?35.5:19.5)&&sampleBad/sampleCount<.07){if(++stableWindows>=4){stableWindows=0;if(autoTier==='low'){autoTier='balanced';autoRatio=Math.min(maxRatio(),.8);metrics.qualityChanges++;resize();invalidate(260,true);}else if(autoRatio<maxRatio()-.05){autoRatio=Math.min(maxRatio(),autoRatio+.08);metrics.qualityChanges++;resize();}}}
 else stableWindows=0;
 sampleStart=now;sampleCount=0;sampleSum=0;sampleBad=0;
}
addEventListener('resize',()=>resize(true));visualViewport?.addEventListener('resize',()=>resize());new ResizeObserver(()=>{resize();invalidate(600,true)}).observe(host);document.addEventListener('visibilitychange',()=>{rendering=!document.hidden;keys.clear();last=performance.now();lastDraw=-Infinity;if(!rendering)stopFrame();else invalidate(220,true)});
function fallback(reason){stopFrame();state.fallback=true;$('fallback').hidden=false;host.hidden=true;$('loading').hidden=true;if(reason)console.warn(reason);updateFallback();updateUI();}
function pickFloor(e,commit){if(!world||state.mode!=='facade')return;const rect=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects(world.picks,false)[0];if(hit){const f=hit.object.userData.floor;if(commit)selectFloor(f);else if(state.hoverFloor!==f){state.hoverFloor=f;world.selectFloor(f);renderer.domElement.style.cursor='pointer';invalidate()}}else if(state.hoverFloor!==null){state.hoverFloor=null;world.selectFloor(state.floor);renderer.domElement.style.cursor='default';invalidate()}}
function bindCanvas(){const c=renderer.domElement,drag=new Map();let pinch=0;
 c.addEventListener('pointerdown',e=>{if(['model','free','panorama'].includes(state.mode)){e.preventDefault();c.setPointerCapture(e.pointerId);drag.set(e.pointerId,{x:e.clientX,y:e.clientY});if(drag.size===2){const [a,b]=[...drag.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}}});
 c.addEventListener('pointermove',e=>{if(state.mode==='facade'){if(e.pointerType==='mouse')pickFloor(e,false);return}const p=drag.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;drag.set(e.pointerId,{x:e.clientX,y:e.clientY});if(drag.size===2){const [a,b]=[...drag.values()],v=Math.hypot(a.x-b.x,a.y-b.y);if(state.mode==='model')orbitDist=clamp(orbitDist*pinch/v,Math.max(3,unit().width*.48),orbitLimit());if(state.mode==='panorama')camera.fov=clamp(camera.fov*pinch/v,35,90);pinch=v;invalidate();return}if(state.mode==='model'){orbitAz-=dx*.006;orbitPolar=clamp(orbitPolar-dy*.006,.25,1.42)}else if(state.mode==='free'||state.mode==='panorama'){yaw-=dx*.0036;pitch=clamp(pitch+dy*.0036,-1.25,1.25)}invalidate()});
 const end=e=>drag.delete(e.pointerId);c.onpointerup=c.onpointercancel=c.onlostpointercapture=end;c.onclick=e=>pickFloor(e,true);c.onpointerleave=()=>{if(state.mode==='facade'){state.hoverFloor=null;world?.selectFloor(state.floor);invalidate()}};
 c.addEventListener('wheel',e=>{if(state.mode==='model'){e.preventDefault();orbitDist=clamp(orbitDist*Math.exp(e.deltaY*.001),Math.max(3,unit().width*.48),orbitLimit())}else if(state.mode==='panorama'){e.preventDefault();camera.fov=clamp(camera.fov+e.deltaY*.035,35,90)}else if(state.mode==='free'){e.preventDefault();if(apartment){const forward=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)).multiplyScalar(-e.deltaY*.002);moveWalk(forward)}}invalidate();},{passive:false});
}
const walkTest=new T.Vector3();
function moveWalk(d){if(!apartment)return;const n=Math.max(1,Math.ceil(d.length()/.055)),dx=d.x/n,dz=d.z/n;for(let i=0;i<n;i++){walkTest.set(walkPos.x+dx,walkPos.y,walkPos.z);if(apartment.nav.clear(walkPos,walkTest))walkPos.x=walkTest.x;walkTest.set(walkPos.x,walkPos.y,walkPos.z+dz);if(apartment.nav.clear(walkPos,walkTest))walkPos.z=walkTest.z;}invalidate();}
async function loadPanorama(name,custom){
 const serial=++panoSerial;state.pano=name;customPano=!!custom;
 if(!renderer||state.fallback){if(custom){state.pano=stages[4].key;customPano=false;URL.revokeObjectURL(custom);toast('Foto 360° personalizada requer WebGL.');}updateFallback();invalidate();return;}
 if(!custom){if(!ensureApartment())return;const st=stages.find(s=>s.key===name&&s.room)||stages[4];state.pano=st.key;$('pano-select').value=st.key;livePano=st.actual.clone();const d=V(st.look).sub(livePano).normalize();yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);camera.fov=70;if(panoTex){panoMesh.material.map=null;panoMesh.material.needsUpdate=true;panoTex.dispose();panoTex=null;}toast('Vista 360° da unidade · '+st.name);invalidate();return;}
 try{const tex=await new T.TextureLoader().loadAsync(custom);if(serial!==panoSerial||destroyed||state.mode!=='panorama'){tex.dispose();return;}tex.colorSpace=T.SRGBColorSpace;if(panoTex)panoTex.dispose();panoTex=tex;panoMesh.material.map=tex;panoMesh.material.color.set('#fff');panoMesh.material.needsUpdate=true;yaw=pitch=0;camera.fov=70;toast('Foto 360° personalizada');invalidate();}
 catch{if(serial===panoSerial&&state.mode==='panorama'&&!destroyed){customPano=false;loadPanorama(stages[4].key);toast('Não foi possível carregar a foto.');}}
 finally{URL.revokeObjectURL(custom);}
}
function orient(pos,look){matrix.lookAt(pos,look,up);return new T.Quaternion().setFromRotationMatrix(matrix)}
function pose(pos,look,fov){camera.position.copy(pos);camera.quaternion.copy(orient(pos,look));camera.fov=fov;camera.updateProjectionMatrix()}
function poseMix(a,b,t){camera.position.copy(a.pos).lerp(b.pos,t);qA.copy(orient(a.pos,a.look));qB.copy(orient(b.pos,b.look));camera.quaternion.slerpQuaternions(qA,qB,t);camera.fov=T.MathUtils.lerp(a.fov,b.fov,t);camera.updateProjectionMatrix();}
// Encaixa os 18 andares na área livre: abaixo do topo e fora do que cobre o prédio.
function fitFacade(){const r=host.getBoundingClientRect(),w=r.width,h=r.height;camera.zoom=1;camera.clearViewOffset();camera.updateMatrixWorld(true);
 const project=(x,y)=>{tmp.set(x,y,world.facade.front).project(camera);return {x:(tmp.x+1)*w/2,y:(1-tmp.y)*h/2}};
 const roof=project(0,world.height(18)+2.4).y,ground=project(0,world.height(1)-1.6).y,half=project(12,world.height(9)).x-w/2;
 const panel=$('floor-panel').getBoundingClientRect(),begin=$('begin').getBoundingClientRect();
 const docked=panel.height&&panel.left-r.left<w/2&&panel.right-r.left>w/2;
 const bottom=docked?panel.top-r.top-8:h-44;
 const zoomFor=top=>Math.min(3,(bottom-top)/(ground-roof),w*.62/(2*half));
 let top=document.querySelector('.topbar').getBoundingClientRect().bottom-r.top+10,z=zoomFor(top);
 if(begin.width&&begin.right-r.left>w/2-half*z){top=Math.max(top,begin.bottom-r.top+10);z=zoomFor(top);}
 if(bottom-top<120)return;
 camera.zoom=z;camera.setViewOffset(w,h,0,-(top-(h/2+(roof-h/2)*z)),w,h);camera.updateMatrixWorld(true);}
function facadePose(){const f=frame(),d=f.tall?T.MathUtils.clamp(140+(800-f.h)*.10,130,175)*f.k:f.low?112:95;return {pos:V([f.tall?12:13,32,d]),look:V([0,f.tall?31:30,0]),fov:46}}
function floorPose(){const y=world.height(state.floor),z=world.facade.front;return {pos:V([5,y+1.4,z+18]),look:V([0,y,z-1.1]),fov:44}}
function modelPose(white=false){const d=unit(),scale=Math.max(d.width,d.depth)*(.95+(frame().tall?.52*frame().k:frame().low?.12:0));return {pos:V([scale*.75,scale*1.12,scale*.90]),look:V([0,.35,0]),fov:frame().tall?49:44};}
function stagePose(i){const s=stages[i],pos=s.actual||V(s.pos),look=V(s.look);look.y=pos.y;/* horizonte reto */return {pos,look,fov:frame().tall?(frame().k>1?82:78):frame().low?68:72}}
function revealSet(cut,col,inside){if(lastCut===null||Math.abs(cut-lastCut)>.025||(cut===0||cut===1)&&lastCut!==cut){shadowDirty=true;lastCut=cut;}apartment?.setDisplay(cut,col,inside)}
function sceneMode(kind){const exterior=kind==='exterior',model=kind==='model',interior=kind==='inside',pano=kind==='pano';if(lastSceneKind!==kind){lastSceneKind=kind;world.root.visible=exterior||interior;world.tower.visible=exterior;world.city.visible=exterior||interior;world.sky.visible=exterior||interior;scene.background.set(model?'#b6b5b0':'#10232e');panoMesh.visible=pano;forceShadow=true;shadowDirty=true;settleUntil=Math.max(settleUntil,performance.now()+1800);}if(apartment)apartment.group.visible=model||interior;return interior;}
// Clarão curto: só cobre o instante da troca de cena.
function flash(f){return smooth(clamp((.16-Math.abs(f-.5))/.11))}
// Monta a unidade e compila os shaders enquanto a fachada está parada, antes de o usuário rolar.
let warmTimer=0;
function warmApartment(delay=1200){clearTimeout(warmTimer);warmTimer=setTimeout(()=>{const run=()=>{if(state.mode!=='facade'||journey||destroyed||contextLost||state.fallback||apartment?.data.floor===state.floor)return;if(!ensureApartment())return;try{renderer.compileAsync?.(scene,camera)?.catch(()=>{})}catch(e){}invalidate()};if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1500});else run()},delay)}
function tourFrame(p){const final=endStage(),last=final-1,i=Math.min(last,Math.floor(p)),t=smooth(clamp(p-i)),w=$('wash');w.style.opacity='0';w.style.background='';let kind='exterior';
 if(p<1){sceneMode(kind);poseMix(facadePose(),floorPose(),t);}
 else if(p<2){const a=clamp((p-1)*2);if(p<1.5){sceneMode(kind);const y=world.height(state.floor);poseMix(floorPose(),{pos:V([1.8,y,world.facade.front+2.2]),look:V([0,y,world.facade.front-2.3]),fov:35},smooth(a));w.style.opacity=String(flash(p-1));}else{kind='model';sceneMode(kind);pose(...Object.values(modelPose(true)));revealSet(1,0,false);w.style.opacity=String(flash(p-1));}}
 else if(p<3){kind='model';sceneMode(kind);poseMix(modelPose(true),modelPose(false),t);revealSet(1,t,false);}
 else if(p<4){const f=clamp(p-3);if(f<.5){kind='model';sceneMode(kind);pose(...Object.values(modelPose(false)));revealSet(1,1,false);w.style.opacity=String(flash(f));}else{kind='inside';sceneMode(kind);pose(...Object.values(stagePose(4)));revealSet(0,1,true);w.style.opacity=String(flash(f));}}
 else if(p<last){kind='inside';sceneMode(kind);revealSet(0,1,true);const a=stagePose(i),b=stagePose(i+1),route=apartment.routes[i];
  // Caminha pela rota com o horizonte reto; o giro é só na horizontal, no meio do percurso.
  const at=route&&route.getPointAt(t);
  if(at){camera.position.copy(at);camera.position.y=T.MathUtils.lerp(a.pos.y,b.pos.y,t);qA.copy(orient(a.pos,a.look));qB.copy(orient(b.pos,b.look));camera.quaternion.slerpQuaternions(qA,qB,smooth(clamp((t-.2)/.6)));camera.fov=T.MathUtils.lerp(a.fov,b.fov,t);camera.updateProjectionMatrix();}
  else{pose(...Object.values(t<.5?a:b));w.style.background='#071923';w.style.opacity=String(flash(t));}}
 else{const f=clamp(p-last);if(f<.5){kind='inside';sceneMode(kind);pose(...Object.values(stagePose(last)));revealSet(0,1,true);w.style.opacity=String(flash(f));}
  else{kind='model';sceneMode(kind);pose(...Object.values(modelPose(false)));revealSet(1,1,false);w.style.opacity=String(flash(f));}}
 return kind==='inside';
}
function animate(now){
 rafId=null;if(!canDraw())return;
 const walking=state.mode==='free'&&keys.size>0,travelling=!!journey||Math.abs(state.progress-state.target)>.0004,active=walking||travelling||now<settleUntil;
 if(!dirty&&!active&&!shadowDirty&&!world.sun.shadow.needsUpdate)return;
 const elapsed=now-lastDraw;
 if(elapsed<frameInterval()-1){schedule();return;}
 const dt=Math.min(.10,Math.max(.001,(now-last)/1000));last=now;lastDraw=now;const wasDirty=dirty;dirty=false;
 const timeStart=performance.now();
 if(journey){const t=clamp((now-journey.start)/journey.duration);state.target=T.MathUtils.lerp(journey.from,journey.to,smooth(t));window.scrollTo({top:state.target/endStage()*maxScroll(),behavior:'instant'});if(t===1)journey=null;}
 let inside=false;const mode=state.mode;state.progress=reduce?state.target:T.MathUtils.lerp(state.progress,state.target,1-Math.exp(-dt*7));if(Math.abs(state.progress-state.target)<.0004)state.progress=state.target;
 if(mode!=='facade'&&(camera.view?.enabled||camera.zoom!==1)){camera.zoom=1;camera.clearViewOffset();}
 if(mode==='facade'){sceneMode('exterior');pose(...Object.values(facadePose()));fitFacade();$('wash').style.opacity='0';const n=state.hoverFloor||state.floor;camera.updateMatrixWorld(true);tmp.set(world.facade.markerX,world.height(n),world.facade.front).project(camera);const r=host.getBoundingClientRect();$('floor-marker').style.left=clamp((tmp.x+1)*r.width/2,0,r.width-85)+'px';$('floor-marker').style.top=clamp((1-tmp.y)*r.height/2,90,r.height-120)+'px';$('floor-marker').querySelector('b').textContent=String(n).padStart(2,'0')+'º';}
 else if(mode==='tour'&&apartment){inside=tourFrame(state.progress);const s=Math.round(state.progress);cardStep(s);$('progress').value=Math.round(state.progress/endStage()*1000);$('percent').textContent=Math.round(state.progress/endStage()*100)+'%';if(!journey&&state.target===0&&state.progress<.025){state.mode='facade';updateUI()}}
 else if(mode==='model'){sceneMode('model');revealSet(1,1,false);camera.position.setFromSphericalCoords(orbitDist,orbitPolar,orbitAz).add(orbitTarget);camera.lookAt(orbitTarget);camera.fov=frame().tall?48:44;camera.updateProjectionMatrix();$('wash').style.opacity='0';$('progress').value=250;$('percent').textContent='Maquete';}
 else if(mode==='free'&&apartment){inside=sceneMode('inside');revealSet(0,1,true);const x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),z=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);if(x||z){const d=new T.Vector3(Math.sin(yaw)*z+Math.cos(yaw)*x,0,-Math.cos(yaw)*z+Math.sin(yaw)*x).normalize().multiplyScalar(dt*1.75);moveWalk(d)}tmp.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));pose(walkPos,walkPos.clone().add(tmp),screenWidth<720?72:65);$('wash').style.opacity='0';$('percent').textContent='Livre';}
 else if(mode==='panorama'){
  tmp.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  if(customPano){sceneMode('pano');camera.position.set(0,0,0);camera.lookAt(tmp);camera.updateProjectionMatrix();}
  else if(apartment&&livePano){inside=sceneMode('inside');revealSet(0,1,true);pose(livePano,livePano.clone().add(tmp),camera.fov||70);}
  $('wash').style.opacity='0';
 }
 else {sceneMode('exterior');pose(...Object.values(facadePose()))}
 if(mode!=='panorama'||!customPano){
  world.update(dt,inside,camera.position.y,state.floor);
  if(world.root.visible)world.setQuality?.(tier(),camera);
  if(apartment?.group.visible){apartment.update(dt,world.warmth,inside);apartment.setView?.(camera.position,tier());}
 }
 // In custom photos no geometry shadows are visible. Retain invalidation
 // until returning to real 3D; avoid monopolising the scheduler.
 const shadowVisible=!(mode==='panorama'&&customPano);
 const redo=shadowVisible&&renderer.shadowMap.enabled&&(forceShadow||(shadowDirty||world.sun.shadow.needsUpdate)&&now-lastShadowAt>=120);
 renderer.shadowMap.needsUpdate=!!redo;
 if(redo){world.sun.shadow.needsUpdate=true;lastShadowAt=now;metrics.shadowFrames++;}
 renderer.render(scene,camera);
 if(redo){shadowDirty=false;forceShadow=false;world.sun.shadow.needsUpdate=false;}
 if(metrics.renderedFrames===0)$('loading').hidden=true;metrics.renderedFrames++;metrics.renderCPUms=performance.now()-timeStart;
 adapt(now,elapsed,metrics.renderCPUms,walking||travelling||wasDirty);
 if(!envScheduled&&!envLoading&&!envFailed&&!hdrTexture&&!scene.environment){envScheduled=true;const task=()=>{envScheduled=false;loadEnvironment()};if(typeof requestIdleCallback==='function')requestIdleCallback(task,{timeout:1200});else setTimeout(task,32);}
 if(dirty||journey||Math.abs(state.progress-state.target)>.0004||state.mode==='free'&&keys.size||now<settleUntil||shadowVisible&&(shadowDirty||world.sun.shadow.needsUpdate))schedule();
}
async function loadEnvironment(){
 if(destroyed||contextLost||!rendering||document.hidden||envLoading||hdrTexture||scene.environment)return;
 envLoading=true;const generation=++envGeneration;
 try{await A.prepareAssets();const tex=await new RGBELoader().loadAsync(assetURL('assets/env/venice_sunset_1k.hdr'));
  if(destroyed||generation!==envGeneration){tex.dispose();return;}
  tex.mapping=T.EquirectangularReflectionMapping;hdrTexture=tex;A.releaseEmbeddedHDR?.();if(!contextLost){world.disposeEnvironment?.();scene.environment=tex;document.documentElement.dataset.hdri='ready';invalidate(300);}
 }catch(e){if(!destroyed&&!contextLost&&generation===envGeneration){try{scene.environment=world.fallbackEnvironment();invalidate(300);}catch{envFailed=true;document.documentElement.dataset.hdri='unavailable';}}}
 finally{envLoading=false;}
}

try{
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;renderer.setClearColor('#e0dacf');host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Visualização tridimensional Altavista');
 scene=new T.Scene();scene.background=new T.Color('#10242f');camera=new T.PerspectiveCamera(45,1,.065,550);world=createWorld(renderer,scene);
 panoMesh=new T.Mesh(new T.SphereGeometry(20,48,32).scale(-1,1,1),new T.MeshBasicMaterial({color:'#142c3a',toneMapped:false}));panoMesh.visible=false;scene.add(panoMesh);
 world.selectFloor(state.floor);resize(true);bindCanvas();warmApartment(600);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;keys.clear();journey=null;journeyToken++;fallback('Contexto WebGL perdido; aguardando recuperação')});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{if(destroyed)return;contextLost=false;state.fallback=false;envFailed=false;host.hidden=false;$('fallback').hidden=true;lastSceneKind='';lastCut=null;world.sun.shadow.map?.dispose();world.sun.shadow.map=null;world.disposeEnvironment?.();if(hdrTexture){hdrTexture.needsUpdate=true;scene.environment=hdrTexture;}else scene.environment=null;lastDraw=-Infinity;last=performance.now();rendering=!document.hidden;if(state.mode!=='facade'){const current=state.mode;setMode(current,current==='tour'?state.target:undefined);}updateUI();resize(true);invalidate(1000,true)});
 updateUI();cardStep(0);invalidate(1800,true);
 state.ready=true;
 if(location.hash==='#maquete')setMode('model');else if(location.hash==='#panorama')setMode('panorama');
 // Runtime diagnostics for test suite.
 window.__altavista={state,world,get apartment(){return apartment},get stages(){return stages},camera,renderer,scene,setMode,selectFloor,scrollStep,moveWalk,walkPos,invalidate,get performance(){return {...metrics,estimatedMotionFPS:metrics.frameEMA?1000/metrics.frameEMA:null,rafPending:rafId!==null,qualityTier:tier(),pixelRatio:ratio,info:renderer.info?{render:{...renderer.info.render},memory:{...renderer.info.memory},programs:renderer.info.programs?.length}:null};}};
}catch(err){fallback(err);state.ready=true;}
if(state.fallback)invalidate();
addEventListener('pageshow',e=>{if(e.persisted&&!destroyed){rendering=!document.hidden;lastDraw=-Infinity;last=performance.now();invalidate(200,true)}});
addEventListener('pagehide',e=>{keys.clear();stopFrame();if(e.persisted){rendering=false;return;}destroyed=true;envGeneration++;journeyToken++;clearTimeout(toastTimer);disposePanorama();releaseApartment();A.visual?.dispose();
 if(renderer){renderer.setAnimationLoop?.(null);const disposed=new Set(world?.disposeExtras?.()||[]);if(hdrTexture){hdrTexture.dispose();disposed.add(hdrTexture);hdrTexture=null;}scene?.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isMesh){for(const r of [o.geometry,...(Array.isArray(o.material)?o.material:[o.material])])if(r&&!disposed.has(r)){r.dispose();disposed.add(r);}}});if(scene)scene.environment=null;renderer.renderLists?.dispose?.();renderer.dispose();}}
);

})(window.Altavista);
