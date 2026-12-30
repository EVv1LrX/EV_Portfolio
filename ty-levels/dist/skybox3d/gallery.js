(() => {
  const filter = document.getElementById('case-stage');
  const grid = document.getElementById('gallery');
  const all = stages.flatMap((stage, index) =>
    stage.cases.map((item, pos) => ({ ...item, index, pos }))
  );
  const stageName = index => '第' + '一二三四'[index] + '阶段';
  const icon = path => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const expand = icon('M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5');
  stages.forEach((stage, i) => filter.add(new Option(stageName(i) + ' · ' + stage.short, i)));
  filter.add(new Option('全部阶段', 'all'));
  const filtered = () => filter.value === 'all' ? all : all.filter(item => item.index === Number(filter.value));
  function render() {
    const items = filtered();
    grid.dataset.count = items.length;
    grid.innerHTML = items.map(item => `
      <button type="button" class="case-card" data-stage="${item.index}" data-pos="${item.pos}" aria-haspopup="dialog">
        <span class="case-thumb">
          <img loading="lazy" src="${item.img}" alt="">
          <span class="case-tag">${filter.value === 'all' ? stageName(item.index) + ' · ' : ''}${item.tag}</span>
          <span class="case-expand">${expand}</span>
        </span>
        <strong>${item.title}</strong>
        <span class="case-author">${item.author}</span>
      </button>`).join('');
    if (items.some(item => !item.index)) {
      grid.insertAdjacentHTML('beforeend', '<p class="case-note">第一阶段的三项自选案例面向上期已完成 1–2 件作品的同学。</p>');
    }
  }
  filter.addEventListener('change', render);
  render();
  const modal = document.createElement('dialog');
  modal.id = 'case-viewer';
  modal.setAttribute('aria-labelledby', 'case-title');
  modal.innerHTML = `
    <div class="case-media">
      <img alt="">
      <button type="button" data-action="close" aria-label="关闭" autofocus>${icon('M6 6l12 12M6 18L18 6')}</button>
      <button type="button" data-action="prev" aria-label="上一个案例">${icon('M15 5l-7 7 7 7')}</button>
      <button type="button" data-action="next" aria-label="下一个案例">${icon('M9 5l7 7-7 7')}</button>
    </div>
    <div class="case-info" aria-live="polite">
      <div class="case-meta"><span></span><small></small></div>
      <h3 id="case-title"></h3>
      <div class="case-author"></div>
      <p></p>
      <a target="_blank" rel="noopener noreferrer">在 ArtStation 查看原作 ${icon('M5 19L19 5M6 5h13v13')}</a>
    </div>`;
  document.body.append(modal);
  const find = selector => modal.querySelector(selector);
  let sequence = all;
  let current = 0;
  function display(delta) {
    current = (current + delta + sequence.length) % sequence.length;
    const item = sequence[current];
    find('img').src = item.img;
    find('img').alt = item.title;
    find('.case-meta span').textContent = stageName(item.index) + ' / ' + item.tag;
    find('small').textContent = (current + 1) + ' / ' + sequence.length;
    find('h3').textContent = item.title;
    find('.case-author').textContent = item.author;
    find('p').textContent = item.text;
    find('a').href = item.url;
    modal.scrollTop = 0;
  }
  function open(items, index, pos) {
    const at = items.findIndex(item => item.index === index && item.pos === pos);
    if (at < 0) return;
    sequence = items;
    current = at;
    display(0);
    if (!modal.open) modal.showModal();
  }
  window.showCase = (index, pos) => open(all, index, pos);
  grid.addEventListener('click', event => {
    const card = event.target.closest('.case-card');
    if (card) open(filtered(), Number(card.dataset.stage), Number(card.dataset.pos));
  });
  modal.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.action;
    if (action === 'close' || event.target === modal) modal.close();
    if (action === 'prev' || action === 'next') display(action === 'prev' ? -1 : 1);
  });
  modal.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      display(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let start;
  find('img').addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, { passive: true });
  find('img').addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) display(dx > 0 ? -1 : 1);
    start = null;
  });
})();
