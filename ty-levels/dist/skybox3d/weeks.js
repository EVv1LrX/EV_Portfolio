(() => {
  const key = 'skybox3d:26H2:done';
  const days = ['周三', '周五', '周六'];
  const weeks = stages.flatMap(stage => stage.weeks);
  const root = document.getElementById('weeks');
  const count = document.getElementById('done');
  const number = n => String(n).padStart(2, '0');
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return new Set(saved.filter(n => Number.isInteger(n) && n >= 0 && n < weeks.length * 3));
    } catch { return new Set(); }
  }
  let finished = read();
  function reflect() {
    count.textContent = finished.size;
    root.querySelectorAll('[data-lesson]').forEach(el => {
      el.setAttribute('aria-pressed', finished.has(Number(el.dataset.lesson)));
    });
  }
  function row({week, classes, goal}) {
    const lessons = classes.map(([title, description], day) => {
      const id = (week - 1) * 3 + day;
      return `<button type="button" class="wk-lesson" data-lesson="${id}" aria-label="第${week}周${days[day]}，${title}，${description}，标记完成">
        <span class="wk-day">${days[day]}</span>
        <span><strong>${title}</strong><span class="wk-detail">${description}</span></span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 10 3.5 3.5L15 6.5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`;
    }).join('');
    return `<div class="wk-row">
      <h4 class="wk-num"><span>第 </span>${number(week)}<span> 周</span></h4>
      ${lessons}
      <div class="wk-goal"><b>本周目标</b><span>${goal}</span></div>
    </div>`;
  }
  window.drawWeeks = (index, query = '') => {
    const q = normalize(query);
    const stage = stages[index];
    const weekNumber = q.match(/^第?0*(\d+)周?$/);
    const results = !q ? stage.weeks : stages.flatMap((s, i) =>
      s.weeks.filter(w => weekNumber ? w.week === Number(weekNumber[1]) :
        [s.title, s.short, '第' + '一二三四'[i] + '阶段', w.goal, ...w.classes.flat(), ...days]
          .some(text => normalize(text).includes(q)))
    );
    root.innerHTML = `<div class="wk-top">
      <h3>${q ? '找到 ' + results.length + ' 周相关课程' : stage.title}</h3>
      ${q ? '' : '<button type="button" class="wk-case">查看阶段案例 <span aria-hidden="true">↗</span></button>'}
    </div>
    ${results.length ? `<div class="wk-table">
      <div class="wk-cols" aria-hidden="true"><span>周次</span><span>周三</span><span>周五</span><span>周六</span></div>
      ${results.map(row).join('')}
    </div>` : '<p class="wk-empty">试试搜索「Maya」「雕刻」或「第 8 周」</p>'}`;
    root.querySelector('.wk-case')?.addEventListener('click', () => window.showCase(index, 0));
    reflect();
  };
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-lesson]');
    if (!el) return;
    const id = Number(el.dataset.lesson);
    if (!finished.delete(id)) finished.add(id);
    try { localStorage.setItem(key, JSON.stringify([...finished])); } catch {
      count.title = '浏览器未允许存储，进度仅在本次打开页面时有效';
    }
    reflect();
  });
  addEventListener('storage', e => {
    if (e.key === key || e.key === null) { finished = read(); reflect(); }
  });
  reflect();
})();
