const language = document.querySelector('#language')
const labels = [...document.querySelectorAll('[data-en]')].map((node) => [node, node.textContent])
function setLanguage(en) {
  document.documentElement.lang = en ? 'en' : 'de'
  document.title = 'Cat Warfare United – ' + (en ? 'Play in your browser' : 'Im Browser spielen')
  for (const [node, de] of labels) node.textContent = en ? node.dataset.en : de
  language.textContent = en ? 'DE' : 'EN'
  language.lang = en ? 'de' : 'en'
  language.setAttribute('aria-label', en ? 'Deutsch' : 'English')
}
language.hidden = false
language.onclick = () => {
  setLanguage(document.documentElement.lang === 'de')
  try {
    localStorage.setItem('cwu.language', document.documentElement.lang)
  } catch {
    // The language switch also works with browser storage disabled.
  }
}
try {
  setLanguage(localStorage.getItem('cwu.language') === 'en')
} catch {
  // Keep the German HTML default.
}

const dialog = document.querySelector('dialog')
const video = dialog.querySelector('video')
const image = dialog.querySelector('img')
for (const link of document.querySelectorAll('.trailer, .gallery a')) {
  link.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.showModal) return
    event.preventDefault()
    const trailer = link.classList.contains('trailer')
    document.querySelector('#caption').textContent = link.textContent.trim()
    video.hidden = !trailer
    image.hidden = trailer
    dialog.showModal()
    if (trailer) {
      video.src = link.href
      video.play().catch(() => {}) // The native controls remain available.
    } else {
      image.src = link.href
    }
  }
}
dialog.onclose = () => video.pause()
dialog.onclick = (event) => {
  if (event.target === dialog) dialog.close()
}
