/* Altavista Imóveis — JavaScript editável, sem framework. */
(function(A){
"use strict";

const $=id=>document.getElementById(id);
const brl=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(n);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function initModals(base,data,getFloor,toast){
 const modal=$('modal'),content=$('modal-content');const unit=()=>A.getUnit(getFloor());let last='';const contact=data.apartamento?.whatsapp;
 const cat=(data.exemplos_originais||[]).map((m,i)=>({...m,tipo:i===3?'sobrado':'casa',img:'img/imovel'+(i+1)+'.webp'}));
 const exteriorPhotos=[['Fachada — dia','assets/tour/fachada/fachada-dia.jpg'],['Fachada — pôr do sol','assets/tour/fachada/fachada-por-do-sol.jpg'],['Fachada — noite','assets/tour/fachada/fachada-noite.jpg']];
 function show(name,prefill=''){last=name;document.getElementById('menu-pop').hidden=true;document.getElementById('menu').setAttribute('aria-expanded','false');if(!modal.open)modal.showModal();content.scrollTop=0;
  if(name==='contact'){
   content.innerHTML=$('contact-template').innerHTML;const form=$('contact-form');form.mensagem.value=prefill||`Gostaria de saber mais sobre ${unit().name}, apartamento demonstrativo do ${getFloor()}º andar, com ${A.fmtArea(unit().area)}.`;
   form.onsubmit=e=>{e.preventDefault();const text=`Olá, sou ${form.nome.value.trim()}. ${form.mensagem.value.trim()}`;if(contact&&/^\d{10,15}$/.test(contact)){window.open('https://wa.me/'+contact+'?text='+encodeURIComponent(text),'_blank','noopener,noreferrer');$('contact-status').textContent='Solicitação preparada no WhatsApp.'}else{$('contact-status').textContent='WhatsApp comercial não configurado. Nenhuma mensagem foi enviada. Copie sua solicitação:';form.querySelector('[data-message-copy]')?.remove();const out=document.createElement('textarea');out.dataset.messageCopy='';out.readOnly=true;out.value=text;out.rows=3;form.append(out);out.select();}};
  }else if(name==='catalog'){
   content.innerHTML=`<h2>Curadoria de imóveis</h2><p>Exemplos originais do projeto. Valores, imagens e tipologias ilustrativos, sem anúncio ativo.</p><div class="modal-filters"><button data-filter="todos" class="active">Todos</button><button data-filter="casa">Casas</button><button data-filter="sobrado">Sobrados</button></div><div class="catalog-grid">${cat.map((m,i)=>`<article class="property" data-type="${m.tipo}"><button class="gallery-item" data-photo="${i}" aria-label="Ampliar ${safe(m.nome)}"><img src="${base+m.img}" alt="${safe(m.nome)}" loading="lazy" decoding="async"></button><div><h3>${safe(m.nome)}</h3><p>Valor de referência: ${brl(m.preco_brl)}</p><button class="secondary" data-contact="${i}">Consultar visita ↗</button></div></article>`).join('')}</div>`;
   content.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{content.querySelectorAll('[data-filter]').forEach(n=>n.classList.toggle('active',n===b));content.querySelectorAll('.property').forEach(n=>n.hidden=b.dataset.filter!=='todos'&&n.dataset.type!==b.dataset.filter)});
   content.querySelectorAll('[data-contact]').forEach(b=>b.onclick=()=>show('contact','Gostaria de saber mais sobre '+cat[b.dataset.contact].nome+'.'));
   content.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>zoom(cat[b.dataset.photo].nome,cat[b.dataset.photo].img,'catalog'));
  }else if(name==='gallery'){
   const d=unit(),photos=[...exteriorPhotos,['Maquete · '+d.name,d.folder+'/maquete.jpg'],['Planta humanizada',d.plans.human],...d.stageRooms.map(key=>[d.rooms.find(r=>r.id===key).name,d.folder+'/perspectiva-'+key+'.jpg'])];
   content.innerHTML=`<h2>Perspectivas · ${safe(d.name)}</h2><p>${d.floor}º andar · ${A.fmtArea(d.area)}. Perspectivas originais derivadas desta unidade demonstrativa.</p><div class="gallery-grid">${photos.map(([n,p],i)=>`<button class="gallery-item" data-photo="${i}"><img src="${base+p}" alt="${safe(n)}" loading="lazy" decoding="async"><span>${safe(n)}</span></button>`).join('')}</div>`;content.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>zoom(...photos[b.dataset.photo],'gallery'));
  }else if(name==='floorplan'){
   const d=unit();content.innerHTML=`<h2>Planta baixa · ${d.floor}º andar</h2><p>${safe(d.name)} · ${A.fmtArea(d.area)} · ${safe(d.style)}</p><div class="modal-filters"><button class="active" data-plan="technical">Técnica</button><button data-plan="human">Humanizada</button></div><button class="gallery-item" id="plan-zoom" aria-label="Ampliar planta"><img class="plan-img" id="unit-plan" src="${base+d.plans.technical}" alt="Planta técnica do apartamento"></button><p class="note">Área privativa bruta demonstrativa: inclui paredes e varanda pertinente. Cotas e áreas setoriais correspondem à geometria virtual. Não é projeto executivo.</p><button class="secondary" data-to-model>Abrir maquete 3D →</button>`;
   let kind='technical';content.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{kind=b.dataset.plan;content.querySelectorAll('[data-plan]').forEach(n=>n.classList.toggle('active',n===b));$('unit-plan').src=base+d.plans[kind];});$('plan-zoom').onclick=()=>zoom(kind==='technical'?'Planta técnica':'Planta humanizada',d.plans[kind],'floorplan');content.querySelector('[data-to-model]').onclick=()=>{modal.close();document.dispatchEvent(new CustomEvent('altavista:mode',{detail:'model'}))};
  }else if(name==='finance'){
   content.innerHTML=`<h2>Simulador de financiamento</h2><p>Estimativa ilustrativa pela tabela Price. Juros fixos hipotéticos de 11% efetivos ao ano, sem seguros, tarifas ou impostos.</p><div class="finance-grid"><label>Valor do imóvel <output id="fin-value"></output><input id="fin-v" type="range" min="100000" max="2000000" step="10000" value="450000"></label><label>Entrada <output id="fin-entry"></output><input id="fin-e" type="range" min="10" max="80" value="20"></label><label>Prazo <output id="fin-term"></output><input id="fin-t" type="range" min="5" max="35" value="30"></label></div><div class="result" id="fin-result" aria-live="polite"></div><p class="note">Simulação não é proposta de crédito; o valor final depende da instituição financeira.</p>`;
   function calc(){const v=+$('fin-v').value,e=+$('fin-e').value,t=+$('fin-t').value,i=Math.pow(1.11,1/12)-1;const p=v*(1-e/100)*i/(1-Math.pow(1+i,-12*t));$('fin-value').textContent=brl(v);$('fin-entry').textContent=e+'% · '+brl(v*e/100);$('fin-term').textContent=t+' anos';$('fin-result').textContent=brl(p)+' / mês'}['fin-v','fin-e','fin-t'].forEach(id=>$(id).oninput=calc);calc();
  }
 }
 function zoom(n,p,back){content.innerHTML=`<button class="secondary modal-back">← Voltar</button><h2>${safe(n)}</h2><img class="zoom-img" src="${base+p}" alt="${safe(n)}"><p>Imagem ilustrativa de referência.</p>`;content.querySelector('button').onclick=()=>show(back)}
 $('close-modal').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});modal.addEventListener('close',()=>{if(!modal.open)content.replaceChildren();});
 document.querySelectorAll('[data-modal]').forEach(b=>b.onclick=()=>show(b.dataset.modal));return {show,modal};
}

Object.assign(A,{brl,initModals});
})(window.Altavista);
