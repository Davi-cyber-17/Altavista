/* Fecha o menu ao clicar fora ou apertar Esc */
(()=>{const menu=document.getElementById('menu-pop'),botao=document.getElementById('menu');
const fechar=()=>{menu.hidden=true;botao.setAttribute('aria-expanded','false')};
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!botao.contains(e.target))fechar()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){fechar();botao.focus()}});
})();
