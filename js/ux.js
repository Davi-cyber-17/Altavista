(()=>{const $=id=>document.getElementById(id),g=$('guia'),d=$('dica');
$('ajuda').onclick=()=>g.showModal();g.addEventListener('keydown',e=>e.stopPropagation());
const on=id=>$(id)&&!$(id).hidden;
setInterval(()=>{const t=on('walk-hint')?'Arraste para olhar. Ande com W A S D ou com as setas.':on('panorama-tools')?'Arraste para olhar ao redor e escolha o ambiente na lista.':on('timeline')?($('percent').textContent==='Maquete'?'Arraste para girar a maquete.':'Role a página ou use ← → para passar pelos ambientes.'):'Escolha um andar e toque em “Explorar apartamento”.';if(d.textContent!==t){d.textContent=t;d.classList.toggle('nova')}},400)})();

// Mede rodapé e utilitários para que os painéis se empilhem sem sobreposição.
{const exp=document.getElementById('experience'),foot=exp.querySelector('.bottom'),util=document.getElementById('utilities');
const medir=()=>{exp.style.setProperty('--foot',foot.offsetHeight+'px');exp.style.setProperty('--util',util.offsetHeight+'px')};
const ro=new ResizeObserver(medir);ro.observe(foot);ro.observe(util);new MutationObserver(medir).observe(exp,{attributes:true,subtree:true,attributeFilter:["class","hidden"]});addEventListener("resize",medir);medir()}
