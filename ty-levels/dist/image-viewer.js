(() => {
  const triggers = [...document.querySelectorAll('button.view-image')]
  let gallery = []
  const viewer = document.getElementById('image-viewer')
  const stage = viewer.querySelector('.image-stage')
  const image = stage.querySelector('img')
  const percent = viewer.querySelector('output')
  const counter = viewer.querySelector('.image-count')
  const button = action => viewer.querySelector('[data-action="' + action + '"]')
  const plus = button('zoom-in'), minus = button('zoom-out')
  const pointers = new Map()
  let index = 0, zoom = 1, x = 0, y = 0, ready = false, blank = null
  let retryTimer, attempts = 0
  image.draggable = false

  // Retry a failed asset once, including lazy images that failed before this script ran.
  function retryUrl(src) {
    const url = new URL(src, document.baseURI)
    url.searchParams.set('retry', '1')
    return url.href
  }
  for (const trigger of triggers) {
    const preview = trigger.querySelector('img')
    const retry = () => {
      preview.onerror = null
      preview.src = retryUrl(preview.src)
    }
    if (preview.complete && !preview.naturalWidth) retry()
    else preview.onerror = retry
  }

  // 100% fits the whole picture. Large plans can zoom past their native resolution.
  function limit() {
    return Math.max(8, Math.ceil(image.naturalWidth / Math.max(image.clientWidth, 1)))
  }
  function render() {
    if (!ready) return
    zoom = Math.max(1, Math.min(limit(), zoom))
    const clamp = (v, range) => Math.sign(v) * Math.min(Math.abs(v), Math.max(0, range / 2))
    x = clamp(x, image.clientWidth * zoom - stage.clientWidth)
    y = clamp(y, image.clientHeight * zoom - stage.clientHeight)
    image.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')'
    image.style.cursor = zoom === 1 ? 'zoom-in' : pointers.size ? 'grabbing' : 'grab'
    percent.value = Math.round(zoom * 100) + '%'
    minus.disabled = zoom === 1
    plus.disabled = zoom >= limit()
  }
  function fit() {
    x = y = 0
    zoom = 1
    render()
  }
  function reset() {
    clearTimeout(retryTimer)
    attempts = 0
    stage.style.backgroundImage = ''
    ready = false
    blank = null
    pointers.clear()
    image.style.transform = ''
    image.style.visibility = 'hidden'
    plus.disabled = minus.disabled = true
    fit()
  }
  function show(i) {
    reset()
    index = (i + gallery.length) % gallery.length
    const trigger = gallery[index], preview = trigger.querySelector('img')
    counter.textContent = (index + 1) + ' / ' + gallery.length
    percent.value = '加载中'
    image.alt = preview.alt
    const original = trigger.dataset.original
    const compact = window.innerWidth <= 900 || matchMedia('(pointer:coarse)').matches
    const useOriginal = original && !(compact && trigger.closest('#route'))
    if (useOriginal && preview.naturalWidth) {
      stage.style.backgroundImage = 'url("' + preview.src + '")'
    }
    image.src = useOriginal ? original : preview.src
    if (!viewer.open) viewer.showModal()
  }
  image.onload = () => {
    stage.style.backgroundImage = ''
    ready = true
    image.style.visibility = ''
    render()
  }
  image.onerror = () => {
    if (!viewer.open || !image.hasAttribute('src')) return
    if (attempts++ === 0) {
      percent.value = '重试中'
      const src = retryUrl(image.src)
      retryTimer = setTimeout(() => { if (viewer.open) image.src = src }, 600)
    } else {
      percent.value = '加载失败'
    }
  }
  viewer.onclose = () => {
    if (viewer.open) return
    reset()
    image.removeAttribute('src')
  }
  new ResizeObserver(render).observe(stage)

  // Use stage-centred coordinates to keep the point under the pointer stationary.
  function point(event) {
    const box = stage.getBoundingClientRect()
    return [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2]
  }
  function scale(ratio, target = [0, 0], origin = target) {
    if (!ready) return
    const next = Math.max(1, Math.min(limit(), zoom * ratio))
    x = target[0] + (x - origin[0]) * next / zoom
    y = target[1] + (y - origin[1]) * next / zoom
    zoom = next
    render()
  }
  stage.addEventListener('wheel', e => {
    e.preventDefault()
    const delta = e.deltaY * (e.deltaMode === 0 ? 1 : 16)
    scale(Math.exp(Math.max(-0.5, Math.min(0.5, -delta * 0.002))), point(e))
  }, {passive: false})
  stage.ondblclick = e => zoom > 1 ? fit() : scale(2, point(e))
  function gesture() {
    const [a, b] = pointers.values()
    if (!b) return [...a, 1]
    return [(a[0]+b[0])/2, (a[1]+b[1])/2, Math.max(1, Math.hypot(a[0]-b[0], a[1]-b[1]))]
  }
  stage.onpointerdown = e => {
    if (e.button !== 0 || pointers.size >= 2) return
    const pos = point(e)
    blank = !pointers.size && e.target === stage ? pos : null
    pointers.set(e.pointerId, pos)
    stage.setPointerCapture(e.pointerId)
    render()
  }
  stage.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return
    const before = gesture(), pos = point(e)
    if (blank && Math.hypot(pos[0]-blank[0], pos[1]-blank[1]) > 5) blank = null
    pointers.set(e.pointerId, pos)
    const after = gesture()
    scale(after[2] / before[2], after, before)
  }
  stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = e => {
    if (pointers.delete(e.pointerId)) render()
  }
  viewer.onclick = e => {
    if (e.target === viewer || (e.target === stage && blank)) viewer.close()
  }

  // A reader flipping through prop studies should stay in that collection.
  for (const trigger of triggers) {
    trigger.onclick = () => {
      const group = trigger.closest('.sheets, section')
      gallery = triggers.filter(item => item.closest('.sheets, section') === group)
      show(gallery.indexOf(trigger))
    }
  }
  button('close').onclick = () => viewer.close()
  button('previous').onclick = () => show(index - 1)
  button('next').onclick = () => show(index + 1)
  button('fit').onclick = fit
  plus.onclick = () => scale(1.25)
  minus.onclick = () => scale(0.8)
  document.addEventListener('keydown', e => {
    if (!viewer.open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    switch (e.key) {
      case 'ArrowLeft': show(index - 1); break
      case 'ArrowRight': show(index + 1); break
      case '+': case '=': scale(1.25); break
      case '-': scale(0.8); break
      case '0': fit(); break
      default: return // The native modal handles Escape and focus restoration.
    }
    e.preventDefault()
  })
})()
