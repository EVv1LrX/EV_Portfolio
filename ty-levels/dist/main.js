const header = document.querySelector('header')
const menu = document.getElementById('menu')
const nav = [...header.querySelectorAll('nav a, .contact')]
function setMenu(open) {
  header.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? '收起导航' : '展开导航')
}
menu.onclick = () => setMenu(!header.classList.contains('open'))
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false) })
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false) })
const sections = nav.map(link => document.querySelector(link.hash))
let frame = 0, active
function track() {
  frame = 0
  header.classList.toggle('scrolled', window.scrollY > 36)
  let index = 0
  for (const [i, section] of sections.entries()) {
    if (section.getBoundingClientRect().top <= innerHeight * .36) index = i
  }
  if (active === nav[index]) return
  active?.removeAttribute('aria-current')
  active = nav[index]
  active.setAttribute('aria-current', 'location')
}
function scheduleTrack() {
  if (!frame) frame = requestAnimationFrame(track)
}
addEventListener('scroll', scheduleTrack, {passive:true})
addEventListener('resize', scheduleTrack)
addEventListener('pageshow', scheduleTrack)
track()

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const movie = document.getElementById('courtyard')
const toggle = document.getElementById('motion')
const gallery = document.getElementById('image-viewer')
document.getElementById('still').onclick = () => document.querySelector('.scene').click()
let inView = false
let playRequested = !reduceMotion.matches && !navigator.connection?.saveData
function setPlaying(playing) {
  const label = playing ? '暂停背景视频' : '播放背景视频'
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
new MutationObserver(updateMovie).observe(gallery, {attributes:true, attributeFilter:['open']})
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= .01
    updateMovie()
  }, {rootMargin:'-82px 0px 0px', threshold:.01}).observe(movie)
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) if (isIntersecting) {
      target.classList.add('in')
      observer.unobserve(target)
    }
  })
  document.querySelectorAll('.block > .eyebrow, .heading, .brief, .project-index, .shots figure, .drawings > h3, .diagrams figure, .workbench figure, .verification, article, .bio > div, .contact-body').forEach(el => observer.observe(el))
} else {
  inView = true
  updateMovie()
}

// Confine the interactive edge light to the active work entry.
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  for (const item of document.querySelectorAll('.history > div:not(.eyebrow)')) {
    item.onpointermove = e => {
      if (reduceMotion.matches) return
      const rect = item.getBoundingClientRect()
      item.style.setProperty('--x', e.clientX - rect.left + 'px')
      item.style.setProperty('--y', e.clientY - rect.top + 'px')
    }
  }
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
