const one = (q, scope = document) => scope.querySelector(q)
const all = (q, scope = document) => Array.from(scope.querySelectorAll(q))
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
const header = one('header')
const nav = all('nav a, .contact', header)
const sections = nav.map(a => one(a.hash))
const menu = one('#menu')
const hero = one('.hero')
const turn = one('.turn')
const sheets = all('.sheets figure')
const tabs = all('.plan-nav a')
const wrap = (i, size) => (i + size) % size

function setMenu(open) {
  header.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? '收起导航' : '展开导航')
}
menu.onclick = e => {
  setMenu(!header.classList.contains('open'))
  if (!e.detail && header.classList.contains('open')) nav[0].focus()
}
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
header.addEventListener('focusout', e => {
  if (e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false)
})

// Keep all original project URLs usable, including links to individual drawing tabs.
function chooseSheet(hash) {
  const i = tabs.findIndex(a => a.hash === hash)
  if (i < 0) return
  sheets.forEach((sheet, n) => {
    sheet.hidden = n !== i
    if (n === i) tabs[n].setAttribute('aria-current','true')
    else tabs[n].removeAttribute('aria-current')
  })
}
function go(hash, focus) {
  chooseSheet(hash)
  const dest = tabs.some(a => a.hash === hash) ? one('.plans') : document.getElementById(hash.slice(1))
  if (!dest) return
  dest.scrollIntoView({block:'start',behavior:'instant'})
  if (focus && !dest.contains(document.activeElement)) {
    dest.setAttribute('tabindex','-1')
    dest.focus({preventScroll:true})
    dest.removeAttribute('tabindex')
  }
  track()
}
let pending, cleanup
function stopTurn() {
  clearTimeout(pending)
  clearTimeout(cleanup)
  turn.classList.remove('turning','back')
}
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
  const hash = link.hash
  const to = document.getElementById(hash.slice(1))
  if (!to) return
  e.preventDefault()
  stopTurn()
  const tab = link.closest('.plan-nav')
  const jump = () => {
    if (hash !== location.hash) history.pushState(null, '', hash)
    if (tab) chooseSheet(hash)
    else go(hash, true)
  }
  const dest = sheets.includes(to) ? one('.plans') : to
  const dy = dest.getBoundingClientRect().top - header.offsetHeight
  if (tab || reduceMotion.matches || Math.abs(dy) < 100) return jump()
  turn.classList.toggle('back',dy < 0)
  turn.classList.add('turning')
  pending = setTimeout(jump,323)
  cleanup = setTimeout(stopTurn,660)
})
window.addEventListener('hashchange', () => {
  stopTurn()
  if (location.hash) go(location.hash, false)
})
chooseSheet(tabs.some(a => a.hash === location.hash) ? location.hash : '#floor-plans')
if (location.hash) window.addEventListener('load', () => go(location.hash, false), {once:true})

// Directional page reveal shared by cover slides and art plates.
function reveal(el, step) {
  if (reduceMotion.matches || !el.animate) return
  const edge = step > 0 ? '0 100% 0 0' : '0 0 0 100%'
  el.animate([
    {clipPath:'inset('+edge+')',transform:'scale(1.06)'},
    {clipPath:'inset(0 0 0 0)',transform:'scale(1)'}
  ],{duration:690,easing:'cubic-bezier(.19,1,.22,1)'})
}
function arrows(el, fn) {
  el.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    fn(e.key === 'ArrowRight' ? 1 : -1)
  })
}
function swipe(el, fn) {
  let start = null
  el.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null
  }, {passive:true})
  el.addEventListener('touchend', e => {
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX
    const dy = e.changedTouches[0].clientY - start.clientY
    start = null
    if (Math.abs(dx) > Math.max(50,Math.abs(dy)*1.5)) fn(dx < 0 ? 1 : -1)
  }, {passive:true})
}
const picks = all('.selectors button')
const slides = all('.still')
let shot = 0
function cover(i) {
  if (i === shot) return
  slides.forEach((slide,n) => {
    slide.classList.toggle('current', i === n)
    slide.style.zIndex = i === n ? '1' : '0'
    picks[n].setAttribute('aria-pressed', String(n === i))
  })
  reveal(slides[i], i - shot)
  shot = i
  one('.credit b').textContent = picks[i].getAttribute('aria-label')
}
picks.forEach((b,i) => b.onclick = () => cover(i))
arrows(one('.selectors'), step => picks[wrap(shot+step,picks.length)].focus())
picks.forEach((b,i) => b.onfocus = () => cover(i))
swipe(hero, step => cover(wrap(shot+step,picks.length)))

const frames = all('.walk figure')
const walkText = one('.walk-text')
const narrow = matchMedia('(max-width:740px)')
let openFrame
function activateFrame(frame) {
  if (frame === openFrame) return
  openFrame = frame
  frames.forEach(f => {
    const on = f === frame
    f.classList.toggle('active', on)
    one('.walk-pick',f).setAttribute('aria-pressed', String(on))
    one('.view-image',f).inert = !on
  })
  walkText.replaceChildren(...one('figcaption',frame).cloneNode(true).children)
  if (narrow.matches) reveal(one('.view-image',frame),1)
}
frames.forEach(frame => {
  const pick = one('.walk-pick',frame)
  frame.onpointerenter = e => {
    if (e.pointerType === 'mouse' && !narrow.matches) activateFrame(frame)
  }
  pick.onfocus = pick.onclick = () => activateFrame(frame)
})
arrows(one('.walk'), step => one('.walk-pick',frames[wrap(frames.indexOf(openFrame)+step,frames.length)]).focus())
swipe(one('.walk'), step => activateFrame(frames[wrap(frames.indexOf(openFrame)+step,frames.length)]))
activateFrame(one('.walk .active'))

const steps = all('.step')
steps.forEach(btn => {
  btn.setAttribute('aria-pressed', String(btn.closest('figure').classList.contains('active')))
  btn.onclick = () => {
    steps.forEach(b => {
      b.closest('figure').classList.toggle('active', b === btn)
      b.setAttribute('aria-pressed',String(b === btn))
    })
  }
})
all('.studies article').forEach(article => {
  const dialog = one('dialog',article)
  one('.case > div',article).append(one('.doc',article).cloneNode(true))
  all('.open-study',article).forEach(b => b.onclick = () => dialog.showModal())
  one('.close',dialog).onclick = () => dialog.close()
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close()
  })
})

const folio = one('.folio')
const plates = all('figure',folio)
let plate = 0
function page(i, direction) {
  const hadFocus = folio.contains(document.activeElement)
  plate = wrap(i,plates.length)
  plates.forEach((el,n) => {
    const offset = wrap(n-plate,plates.length)
    el.hidden = offset > 3
    el.className = offset === 0 ? 'feature' : 'thumb'
    el.style.order = offset
    const button = one('button',el)
    const name = one('figcaption',el).textContent
    button.setAttribute('aria-label', (offset === 0 ? '放大' : '查看') + name)
    if (offset === 0) button.setAttribute('aria-haspopup','dialog')
    else button.removeAttribute('aria-haspopup')
  })
  one('.pager span').textContent = [plate+1,plates.length].map(n => String(n).padStart(2,'0')).join(' / ')
  if (hadFocus) one('button',plates[plate]).focus({preventScroll:true})
  if (direction) reveal(one('img',plates[plate]),direction)
}
folio.addEventListener('click', e => {
  const thumb = e.target.closest('figure.thumb')
  if (!thumb) return
  e.stopPropagation()
  page(plates.indexOf(thumb),1)
},true)
all('[data-page]').forEach(b => b.onclick = () => page(plate+Number(b.dataset.page),Number(b.dataset.page)))
arrows(one('#art'), step => page(plate+step,step))
swipe(folio, step => page(plate+step,step))
page(0,0)

const movie = document.getElementById('courtyard')
const toggle = document.getElementById('motion')
const gallery = document.getElementById('image-viewer')
let inView = false
let playRequested = !reduceMotion.matches && !navigator.connection?.saveData
function setPlaying(playing) {
  const label = playing ? '暂停实机片段' : '播放实机片段'
  toggle.setAttribute('aria-label', label)
  toggle.title = label
  toggle.querySelector('use').setAttribute('href', playing ? '#pause' : '#resume')
}
function updateMovie() {
  if (!playRequested || document.hidden || !inView || gallery.open) {
    movie.pause()
    return
  }
  if (movie.paused) movie.play().catch(error => {
    if (error.name !== 'AbortError') setPlaying(false)
  })
}
movie.muted = true
toggle.hidden = false
movie.onplaying = () => {
  movie.classList.add('show')
  setPlaying(true)
}
movie.onpause = () => setPlaying(false)
movie.onerror = () => {
  movie.classList.remove('show')
  toggle.hidden = true
}
toggle.onclick = () => {
  playRequested = movie.paused
  updateMovie()
}
reduceMotion.addEventListener('change', () => {
  playRequested = !reduceMotion.matches && !navigator.connection?.saveData
  if (!playRequested) movie.classList.remove('show')
  updateMovie()
})
document.addEventListener('visibilitychange', updateMovie)
gallery.addEventListener('toggle', updateMovie)
gallery.addEventListener('close', updateMovie)
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= .01
    updateMovie()
  }, {rootMargin:'-82px 0px 0px', threshold:.01}).observe(movie)
} else {
  inView = true
  updateMovie()
}
const notice = document.getElementById('notice')
let timer
async function copyText(value, label) {
  try {
    await navigator.clipboard.writeText(value)
    clearTimeout(timer)
    notice.textContent = label + '已复制'
    timer = setTimeout(() => { notice.textContent = '' },2300)
  } catch {
    prompt('复制' + label, value)
  }
}
document.querySelector('[data-copy]').onclick = () => copyText(document.querySelector('.email').textContent.trim(),'邮箱地址')
document.querySelector('[data-share]').onclick = async () => {
  const url = location.protocol === 'file:' ? 'https://tangyiwei.drybramble16.chatgpt.site/' : location.href.split('#')[0].split('?')[0]
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try {
      await navigator.share({title:document.title, url})
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  }
  await copyText(url, '作品集链接')
}

// Keep the pixel background at viewport size and shift its highlights on scroll.
const field = one('#matrix')
const ctx = field.getContext('2d')
let mx = -500, my = -500, lastMove = -1000, drawing = false
function draw(t) {
  const strength = Math.max(0,1-(t-lastMove)/970)
  const flow = reduceMotion.matches ? 0 : scrollY * .0012
  ctx.clearRect(0,0,field.width,field.height)
  ctx.fillStyle = '#8794ec'
  const gap = innerWidth < 760 ? 15 : 19
  for (let j = 0; j < innerHeight/gap; j++) {
    for (let i = 0; i < innerWidth/gap; i++) {
      const x = i*gap, y = j*gap
      const waves = Math.cos(i*.16+j*.06+flow) + Math.sin(j*.17-i*.035+flow*.6) + Math.sin(i*.11+j*.14-flow*.7)
      const glow = strength * Math.max(0,1-((x-mx)**2+(y-my)**2)/34000)
      const size = Math.round(5 + Math.abs(waves)*2 + 3*glow)
      ctx.globalAlpha = .037 + .23*(waves/3)**4 + glow*.21
      ctx.fillRect(x,y,size,size)
    }
  }
  drawing = strength > 0
  if (drawing) requestAnimationFrame(draw)
}
function requestDraw() {
  if (!drawing) {
    drawing = true
    requestAnimationFrame(draw)
  }
}
function resizeField() {
  field.width = innerWidth
  field.height = innerHeight
  requestDraw()
}
resizeField()
addEventListener('resize', resizeField)
addEventListener('pointermove', e => {
  if (reduceMotion.matches || !finePointer.matches) return
  mx = e.clientX
  my = e.clientY
  if (my < 44) header.classList.remove('away')
  if (scrollY < hero.offsetHeight) {
    hero.style.setProperty('--dx',(mx / innerWidth - .5)*-18+'px')
    hero.style.setProperty('--dy',(my / innerHeight - .5)*-12+'px')
  }
  if (scrollY > hero.offsetHeight - innerHeight) {
    lastMove = performance.now()
    requestDraw()
  }
}, {passive:true})
document.addEventListener('pointerdown', e => {
  if (reduceMotion.matches || e.button !== 0 || !e.isPrimary || e.target.closest('dialog')) return
  const ring = document.createElement('i')
  ring.className = 'flash'
  ring.style.left = e.clientX+'px'
  ring.style.top = e.clientY+'px'
  document.body.append(ring)
  setTimeout(() => ring.remove(),560)
}, {passive:true})

let tracking = false
function track() {
  tracking = false
  const tops = sections.map(el => el.getBoundingClientRect().top)
  let current = tops.findLastIndex(top => top <= innerHeight*.36)
  if (scrollY + innerHeight > document.documentElement.scrollHeight - 10) current = nav.length-1
  header.classList.toggle('scrolled',scrollY > 30)
  nav.forEach((a,i) => {
    if (i === current) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
  if (!reduceMotion.matches && scrollY > 0) requestDraw()
}
function schedule() {
  if (!tracking) {
    tracking = true
    requestAnimationFrame(track)
  }
}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule)
addEventListener('pageshow',schedule)
track()
