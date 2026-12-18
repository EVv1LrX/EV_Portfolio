// Scroll effects never consume wheel/touch events or change the document's scroll position.
(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return

  const header = document.querySelector('header')
  const cover = document.querySelector('.hero')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const active = new Map()
  const running = new Set()
  let lastY = scrollY, direction = 0, distance = 0, energy = 0, tick = 0

  // Cache the lettering. During motion, move thin strips of ink independently,
  // leaving the chapter rule and all reading text perfectly sharp.
  function ink(mast) {
    const word = mast.querySelector('strong')
    const w = word.offsetWidth, h = word.offsetHeight
    if (!w || !h) return null
    const dpr = Math.min(2, devicePixelRatio || 1)
    const sheet = document.createElement('canvas')
    sheet.width = Math.ceil(w*dpr)
    sheet.height = Math.ceil(h*dpr)
    const surface = sheet.cloneNode()
    const src = sheet.getContext('2d')
    const out = surface.getContext('2d')
    if (!src || !out) return null
    const font = parseFloat(getComputedStyle(word).fontSize)
    const text = word.textContent
    src.scale(dpr,dpr)
    src.font = font + 'px Anton, Impact, sans-serif'
    src.letterSpacing = (-font * .018) + 'px'
    const box = src.measureText(text)
    const inset = Math.max(3, font * .052)
    src.translate(inset, (h + box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2)
    src.scale((w - inset * 2) / box.width, 1)
    src.lineWidth = Math.max(1.3, font * .027)
    src.lineJoin = 'round'
    src.fillStyle = 'rgba(155,174,255,.11)'
    src.strokeStyle = 'rgba(168,185,255,.48)'
    src.fillText(text,0,0)
    src.strokeText(text,0,0)
    word.append(surface)
    word.classList.add('ink')
    const born = performance.now()
    const band = Math.max(2,Math.round(dpr * font / 62))
    function paint(t) {
      const entry = Math.max(0,1 - (t-born)/1120)
      const strength = Math.min(1, Math.max(entry, energy))
      const amplitude = font * dpr * (.003 + strength * .037)
      out.clearRect(0,0,sheet.width,sheet.height)
      for (let y=0; y<sheet.height; y+=band) {
        const i = y / band
        const wave = Math.sin(i*2.31 + t*.016)*.48 + Math.sin(i*.7 - t*.02)*.25
        const grain = Math.sin(i*103.14 + Math.cos(i*2.23))*.48
        const dx = Math.round(amplitude * (wave + grain))
        out.drawImage(sheet,0,y,sheet.width,band,dx,y,sheet.width,band)
      }
      return strength > 0
    }
    return {
      paint,
      remove() {
        surface.remove()
        word.classList.remove('ink')
      }
    }
  }

  function frame(t) {
    tick = 0
    energy = energy > .018 ? energy * .91 : 0
    let moving = false
    for (const layer of active.values()) if (layer.paint(t)) moving = true
    if (moving) requestFrame()
  }
  function requestFrame() {
    if (!tick && active.size) tick = requestAnimationFrame(frame)
  }
  function refreshInk() {
    for (const [mast, layer] of active) {
      layer.remove()
      const next = ink(mast)
      if (next) active.set(mast,next)
      else active.delete(mast)
    }
    requestFrame()
  }
  document.fonts.ready.then(refreshInk)

  // Use the browser's own line breaks, including CJK punctuation. The temporary
  // spans are removed after the entrance, so selection and reflow remain native.
  function linesFor(node) {
    const text = node.firstChild
    if (node.childNodes.length !== 1 || text?.nodeType !== Node.TEXT_NODE) return
    const height = parseFloat(getComputedStyle(node).lineHeight)
    if (!height || node.offsetHeight <= height * 1.3) return
    const range = document.createRange()
    const cuts = [0]
    const topAt = offset => {
      range.setStart(text,offset)
      range.setEnd(text,offset+1)
      return range.getBoundingClientRect().top
    }
    while (cuts.at(-1) < text.length) {
      const start = cuts.at(-1)
      const limit = topAt(start) + height * .6
      let lo = start+1, hi = text.length
      while (lo < hi) {
        const mid = (lo+hi) >> 1
        if (topAt(mid) < limit) lo = mid+1
        else hi = mid
      }
      cuts.push(lo)
    }
    if (cuts.length < 3) return
    const rows = cuts.slice(1).map((end,i) => {
      const row = document.createElement('span')
      row.className = 'roll-line'
      row.textContent = text.data.slice(cuts[i],end)
      return row
    })
    node.replaceChildren(...rows)
    return { rows, restore: () => node.replaceChildren(text) }
  }
  function animate(el, keyframes, delay, duration) {
    const effect = el.animate(keyframes,{
      delay, duration, easing:'cubic-bezier(.17,.76,.2,1)', fill:'backwards'
    })
    running.add(effect)
    return effect.finished.catch(()=>{}).finally(() => running.delete(effect))
  }
  function lift(el, delay) {
    return animate(el,[
      {opacity:0,transform:'translateY(.96em)',clipPath:'inset(0 0 100% 0)'},
      {opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0% 0)'}
    ], delay, 780)
  }
  function enter(el) {
    const {motion,wait} = el.dataset
    const delay = Number(wait)
    if (motion === 'mast') {
      el.classList.add('rolling')
      const layer = ink(el)
      if (layer) {
        active.set(el,layer)
        requestFrame()
      }
    } else if (motion === 'text') {
      const lines = linesFor(el)
      if (!lines) return lift(el,delay)
      const step = Math.min(100,360/lines.rows.length)
      Promise.all(lines.rows.map((row,i) => lift(row,delay+i*step))).then(lines.restore)
    } else if (motion === 'heading') {
      const rows = el.querySelectorAll('.headline-row')
      if (rows.length) rows.forEach((row,i) => lift(row,delay+i*125))
      else lift(el,delay)
    } else if (motion === 'model') {
      el.querySelectorAll('.platform,.blocks,.stairs,.flag').forEach((part,i) => {
        animate(part,[{opacity:0,transform:'translateY(-28px)'},{opacity:1,transform:'translateY(0)'}],delay+i*125,860)
      })
    } else if (motion === 'plate') {
      animate(el,[
        {opacity:0, transform:'perspective(1150px) translateY(76px) rotateX(-8deg) scale(.96)',clipPath:'inset(0 0 24% 0)'},
        {opacity:1, transform:'perspective(1150px) translateY(0) rotateX(0) scale(1)',clipPath:'inset(0 0 0% 0)'}
      ],delay,1060)
    } else {
      animate(el,[{opacity:0,transform:'translateY(36px)'},{opacity:1,transform:'translateY(0)'}],delay,810)
    }
  }

  // Trigger by the final, untransformed layout and let each beat settle even
  // when the wheel stops. Avoid replay when hovering near a viewport edge.
  const seen = new WeakSet()
  const observer = new IntersectionObserver(entries => {
    for (const {target:el,isIntersecting,boundingClientRect:box} of entries) {
      if (!isIntersecting) {
        if (active.has(el)) {
          active.get(el).remove()
          active.delete(el)
        }
        if (box.top >= innerHeight - 20 && !el.getAnimations().length) {
          seen.delete(el)
          el.classList.remove('rolling')
        }
        continue
      }
      if (reduced.matches || el.matches(':focus-within')) continue
      if (!seen.has(el)) {
        seen.add(el)
        if (box.bottom > 0 && box.top > -box.height*.6) enter(el)
      } else if (el.dataset.motion === 'mast' && !active.has(el)) {
        const layer = ink(el)
        if (layer) {
          active.set(el,layer)
          requestFrame()
        }
      }
    }
  },{rootMargin:'0px 0px -16px 0px'})

  function watch(selector,motion,delay=0,step=0) {
    document.querySelectorAll(selector).forEach((el,i) => {
      el.dataset.motion = motion
      el.dataset.wait = delay + i*step
      observer.observe(el)
    })
  }
  watch('.mast','mast')
  watch('.project-grid .eyebrow,.bio .eyebrow,.studies article>.eyebrow','lift',65)
  watch('.project-grid h2,.heading h2,.bio h2,.history h3,.studies article>h2,.line-title h3,.contact-body h2','heading',130)
  watch('.project-grid p,.lead,.studies article>p,.bio p,.contact-body>p','text',205)
  watch('.project-grid p+p,.bio p+p','text',315)
  watch('.project-grid .actions,.studies article>.doc,.contact-row,.contact-body .actions,.bio .tools','lift',335)
  watch('.film,.folio,.workbench','plate',95)
  watch('.model','model',75)
  watch('.studies article>button.open-study','plate',60,110)
  watch('.walk','plate',80)
  watch('.stats a','lift',40,85)
  watch('.history h4,.history time,.line-title span,.heading>.doc,.heading>.pager,.plan-nav','lift',100)

  let queued = false
  function position() {
    queued = false
    const dy = scrollY-lastY
    lastY = scrollY
    if (reduced.matches) return
    const h = cover.offsetHeight
    const fraction = Math.max(0,Math.min(1,scrollY/h))
    if (scrollY < h || scrollY-dy < h) {
      cover.style.setProperty('--drift', (fraction * h * .26).toFixed(1)+'px')
      cover.style.setProperty('--rise', (-fraction * h * .105).toFixed(1)+'px')
      cover.style.setProperty('--cover-opacity',Math.max(0,Math.min(1,1.28 - fraction*1.5)).toFixed(3))
      cover.style.setProperty('--shade',(fraction*.58).toFixed(3))
    }
    if (Math.abs(dy) < 1) return
    if (direction !== Math.sign(dy)) distance = 0
    direction = Math.sign(dy)
    distance += Math.abs(dy)
    if (scrollY < 45 || Math.abs(dy) > innerHeight * .85 || document.querySelector('.turning')) {
      header.classList.remove('away')
      distance = 0
    } else if (distance >= (dy > 0 ? 84 : 18)) {
      header.classList.toggle('away',dy > 0)
    }
    energy = Math.min(1,energy + Math.abs(dy)/54)
    requestFrame()
  }
  addEventListener('scroll',() => {
    if (!queued) {
      queued = true
      requestAnimationFrame(position)
    }
  },{passive:true})
  addEventListener('resize',() => {
    refreshInk()
    position()
  })
  reduced.addEventListener('change', () => {
    header.classList.remove('away')
    if (reduced.matches) {
      for (const effect of running) effect.cancel()
      for (const layer of active.values()) layer.remove()
      active.clear()
    } else position()
  })
  position()
})()
