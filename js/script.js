// main script
(function(){
  function qs(s){return document.querySelector(s)}
  function qsa(s){return document.querySelectorAll(s)}

  // Theme toggle
  const themeBtn = qs('#theme-toggle');
  if(themeBtn){
    const icon = themeBtn.querySelector('i');
    themeBtn.addEventListener('click', ()=>{
      document.body.classList.toggle('dark');
      if(document.body.classList.contains('dark')) icon.className='fa-regular fa-sun';
      else icon.className='fa-regular fa-moon';
    });
  }

  // Newsletter (simulation)
  const nform = qs('#newsletter-form');
  if(nform){
    nform.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(nform);
      const email = fd.get('email');
      const msg = qs('#newsletter-msg');
      msg.textContent = 'Obrigado! Verifique seu e-mail para confirmar.';
      nform.reset();
    });
  }

  // Basic stats update
  function updateStats(){
    if(window.getData){
      const data = getData();
      const elP = qs('#stat-points');
      const elC = qs('#stat-cities');
      if(elP) elP.textContent = data.length;
      if(elC) elC.textContent = [...new Set(data.map(x=> (x.cidade||'').toLowerCase()))].length;
    }
  }
  document.addEventListener('DOMContentLoaded', updateStats);
  window.updateStats = updateStats;

  // Simple accessibility: focus outlines on keyboard nav
  document.addEventListener('keyup', e=>{
    if(e.key === 'Tab') document.body.classList.add('show-focus');
  });
})();
