/* Altavista — carregamento local e via HTTP, sem servidor obrigatório. */
window.Altavista = window.Altavista || {};
(function(A) {
  A.assetURL = function(path) {
    const clean = String(path).replace(/^\.\//, '');
    return (window.AltavistaRecursosLocais && window.AltavistaRecursosLocais[clean]) || './' + clean;
  };
  let pending=null;
  A.releaseEmbeddedHDR=()=>{if(window.AltavistaRecursosLocais?.['assets/env/venice_sunset_1k.hdr'])delete window.AltavistaRecursosLocais['assets/env/venice_sunset_1k.hdr'];pending=null;};
  A.prepareAssets = function() {
    if (location.protocol !== 'file:' || window.AltavistaRecursosLocais?.['assets/env/venice_sunset_1k.hdr']) return Promise.resolve();
    if(pending)return pending;
    pending=new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './js/recursos-hdri.js';
      script.onload = resolve;
      script.onerror = () => {pending=null;script.remove();reject(new Error('HDRI local não encontrado.'));};
      document.head.appendChild(script);
    });
    return pending;
  };
})(window.Altavista);
