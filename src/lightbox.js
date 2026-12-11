import './lightbox.css'

// Image links (drawings, marketing posts, project galleries) open large in a lightbox instead of
// a bare image in a new tab. ← and → step through the rest of that gallery, Esc or a click
// outside closes it. The links still work as plain links: ⌘/Ctrl-click opens a new tab, and
// edit mode, which uses those clicks itself, is left alone.
const LINKS = '.artwork-card a, .post a, .case-gallery__item a, .menu__ex a, .work__item a'

export function initLightbox() {
  const dialog = document.createElement('dialog')
  dialog.className = 'lightbox'
  dialog.setAttribute('aria-label', 'Image viewer')
  dialog.innerHTML = `
    <figure class="lightbox__figure">
      <img class="lightbox__image" alt="" />
      <figcaption class="lightbox__caption"><span data-lightbox-caption></span> <span class="lightbox__count" data-lightbox-count></span></figcaption>
    </figure>
    <button type="button" class="lightbox__button lightbox__button--close" data-lightbox-close aria-label="Close">×</button>
    <button type="button" class="lightbox__button lightbox__button--prev" data-lightbox-step="-1" aria-label="Previous image">←</button>
    <button type="button" class="lightbox__button lightbox__button--next" data-lightbox-step="1" aria-label="Next image">→</button>`
  document.body.append(dialog)

  const image = dialog.querySelector('.lightbox__image')
  const caption = dialog.querySelector('[data-lightbox-caption]')
  const count = dialog.querySelector('[data-lightbox-count]')
  let links = []
  let index = 0

  const show = () => {
    const link = links[index]
    const thumb = link.querySelector('img')
    image.src = link.href
    image.alt = thumb?.alt ?? ''
    caption.textContent = link.closest('figure')?.querySelector('figcaption')?.textContent.trim() || thumb?.alt || ''
    count.textContent = links.length > 1 ? `${index + 1} / ${links.length}` : ''
    dialog.classList.toggle('is-single', links.length < 2)
  }
  const step = (by) => {
    index = (index + by + links.length) % links.length
    show()
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest(LINKS)
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const gallery = link.closest('[data-gallery], .block') ?? document.body
    links = [...gallery.querySelectorAll(LINKS)]
    index = links.indexOf(link)
    show()
    dialog.showModal()
  })

  dialog.addEventListener('click', (event) => {
    const stepper = event.target.closest('[data-lightbox-step]')
    if (stepper) step(Number(stepper.dataset.lightboxStep))
    else if (event.target === dialog || event.target.closest('[data-lightbox-close]')) dialog.close()
  })
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') step(1)
    if (event.key === 'ArrowLeft') step(-1)
  })
  dialog.addEventListener('close', () => { image.removeAttribute('src') })
}
