(() => {
  const $ = selector => document.querySelector(selector);
  const search = $('.search input');
  const cards = $('.stages');
  const filter = $('#case-stage');
  const done = $('#done');
  let active = 0;
  cards.innerHTML = stages.map((s, i) => `
    <button class="phase" data-id="${i}" aria-controls="weeks">
      <img src="${s.cases[[0,2,1,0][i]].img}" alt="">
      <b>0${i+1}</b>
      <strong>${s.short}</strong>
      <small>第 ${s.weeks[0].week}–${s.weeks.at(-1).week} 周</small>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fa5c1c"/><path d="m7 12 3 3 7-7" stroke="white" stroke-width="2" fill="none"/></svg>
    </button>`).join('');
  function refresh() {
    const query = search.value.trim();
    for (const card of cards.children) card.setAttribute('aria-pressed', !query && Number(card.dataset.id) === active);
    drawWeeks(active, query);
  }
  cards.addEventListener('click', e => {
    const card = e.target.closest('.phase');
    if (!card) return;
    active = Number(card.dataset.id);
    filter.value = active;
    filter.dispatchEvent(new Event('change'));
    search.value = '';
    refresh();
  });
  search.addEventListener('input', refresh);
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.target === search || $('dialog[open]')) return;
    e.preventDefault();
    $('#schedule').scrollIntoView();
    search.focus({preventScroll:true});
  });
  document.querySelectorAll('.model button').forEach(b => b.onclick = () => showCase(3,0));
  const progress = () => $('.progress').style.setProperty('--pct', (Number(done.textContent)/63*100)+'%');
  new MutationObserver(progress).observe(done,{childList:true});
  refresh();
  const links = [...document.querySelectorAll('nav a')];
  function syncNav() {
    const atEnd = window.scrollY+innerHeight >= document.documentElement.scrollHeight - 3;
    const index = atEnd ? 2 : links.findLastIndex(a => $(a.hash).getBoundingClientRect().top < $('header').offsetHeight + 80);
    links.forEach((a,i) => a.classList.toggle('active', i === index));
  }
  window.addEventListener('scroll', syncNav, {passive:true});
  syncNav();
})();
