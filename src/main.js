import './style.css'
import site from './data/site.json'
import { PROJECTS, PROJECT_ORDER, projectUrl } from './projects.js'
import { assetUrl } from './assets.js'
import { initThemeToggle } from './theme.js'
import { initAura, initBackdrop, initReveal, initTug } from './motion.js'
import { initLightbox } from './lightbox.js'
import { initAnalytics } from './analytics.js'

// Image folders become galleries, ordered by filename; "01-fall-rush.jpg" is titled "Fall rush".
const images = (modules) => Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, src]) => ({
    src,
    file: path.split('/').pop(),
    title: path.split('/').pop().replace(/\.[^.]+$/, '').replace(/^\d+[-_]/, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()),
  }))

const artwork = images(import.meta.glob('./assets/drawings/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' }))
const cutouts = images(import.meta.glob('./assets/drawings/cutouts/*.{png,webp}', { eager: true, query: '?url', import: 'default' }))
const posts = {
  hyperloop: images(import.meta.glob('./assets/experience/hyperloop/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' })),
  ktp: images(import.meta.glob('./assets/experience/ktp/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' })),
}

// Hooks for the local edit mode (src/edit.js), naming where each field lives. Left out of the build.
const DEV = import.meta.env.DEV
const edit = (path, file = 'site') => (DEV ? ` data-edit="${file}:${path}"` : '')
const editImg = (path) => (DEV ? ` data-edit-img="site:${path}"` : '')
const editList = (path) => (DEV ? ` data-edit-list="site:${path}"` : '')
const get = (path) => path.split('.').reduce((value, key) => value?.[key], site)
const pad = (n) => String(n).padStart(2, '0')

// ---------- Copy from site.json ----------

document.querySelectorAll('[data-text]').forEach((el) => {
  el.innerHTML = get(el.dataset.text)
  if (DEV) el.dataset.edit = `site:${el.dataset.text}`
})
document.querySelectorAll('[data-href]').forEach((el) => { el.href = assetUrl(get(el.dataset.href)) })
document.querySelectorAll('[data-img]').forEach((img) => {
  const { src, alt } = get(img.dataset.img)
  img.src = assetUrl(src)
  img.alt = alt
  if (DEV) img.dataset.editImg = `site:${img.dataset.img}.src`
})
document.querySelectorAll('[data-list]').forEach((list) => {
  list.innerHTML = get(list.dataset.list).map((item) => `<li>${item}</li>`).join('')
  if (DEV) list.dataset.editList = `site:${list.dataset.list}`
})

document.querySelector('[data-badge-fields]').innerHTML = site.intro.badge.fields.map((field, i) => `
  <div><dt${edit(`intro.badge.fields.${i}.label`)}>${field.label}</dt><dd${edit(`intro.badge.fields.${i}.value`)}>${field.value}</dd></div>`).join('')

// ---------- Projects ----------

// A typeface project's font file: the one its type tester uses
const typeFont = (project) => project.sections?.find((s) => s.type === 'typeTester')?.font

// One grid of every project: UX first, then the rest (typography, object design), each in the admin's order
const projectCard = (id, index) => {
  const project = PROJECTS[id]
  // `cover` is a homepage-only cover (a logo on a flat color); `image` is shared with the project page's hero
  const cover = project.cover
    ? `<img class="project-card__cover-logo" src="${project.cover.src}" alt="${project.cover.alt}" loading="lazy" decoding="async" />`
    : project.image
      ? `<img src="${project.image.src}" alt="${project.image.alt}" loading="lazy" decoding="async" />`
      : project.coverText
        ? `<span class="project-card__cover-text"${typeFont(project) ? ` data-cover-font="${typeFont(project)}"` : ''}>${project.coverText}</span>`
        : `<span class="project-card__number" aria-hidden="true">${pad(index + 1)}</span>`
  // Unfinished projects get a tape strip across the cover. The label repeats so the tape runs edge to
  // edge; screen readers hear it once, from the link's label.
  const soon = !project.draft && project.sticker
  const tape = soon
    ? `<span class="project-card__tape" aria-hidden="true">${[0, 1, 2].map(() => `<span>${project.sticker}</span>`).join('<span>✦</span>')}</span>`
    : ''

  return `
    <article class="project-card reveal" style="--reveal-delay: ${(index % 3) * 80}ms">
      <a class="project-card__link" href="${projectUrl(id)}" aria-label="View ${project.title}${soon ? ` (${project.sticker})` : ''}">
        <div class="project-card__cover project-card__cover--${project.tone}"${project.cover?.bg ? ` style="--tone: ${project.cover.bg}"` : ''}>
          ${cover}
          ${project.draft ? '<span class="project-card__sticker project-card__sticker--draft">Draft</span>' : tape}
          ${project.logo && !project.cover ? `<span class="project-card__logo" style="--logo-bg: ${project.logo.bg}"><img src="${project.logo.src}" alt="" /></span>` : ''}
          <span class="project-card__arrow" aria-hidden="true">↗</span>
        </div>
        <div class="project-card__details">
          <p class="eyebrow"${edit(`projects.${id}.kicker`, 'projects')}>${project.kicker}</p>
          <h3>${project.title}</h3>
          <p class="project-card__tagline"${edit(`projects.${id}.tagline`, 'projects')}>${project.tagline}</p>
        </div>
      </a>
    </article>`
}

const category = (id) => PROJECTS[id].category ?? 'ux'
document.querySelector('[data-projects]').innerHTML = [
  ...PROJECT_ORDER.filter((id) => category(id) === 'ux'),
  ...PROJECT_ORDER.filter((id) => category(id) !== 'ux'),
].map(projectCard).join('')

// A typeface project's cover text is set in that typeface. The heading font shows until it loads.
document.querySelectorAll('[data-cover-font]').forEach((el) => {
  new FontFace('PortfolioTypeface', `url(${el.dataset.coverFont})`).load()
    .then((face) => { document.fonts.add(face); el.classList.add('project-card__cover-text--typeface') })
    .catch(() => {})
})

// ---------- Experience ----------

const postItems = (folder) => (posts[folder] ?? []).map(({ src, title, file }) => `
  <li class="post"${DEV ? ` data-post="${folder}/${file}"` : ''}>
    <a href="${src}" target="_blank" rel="noopener" aria-label="View full size: ${title}">
      <img src="${src}" alt="${title}" loading="lazy" decoding="async" />
    </a>
  </li>`).join('')

document.querySelector('[data-orgs]').innerHTML = site.experience.orgs.map((org, i) => {
  const at = `experience.orgs.${i}`
  return `
    <article class="experience-card reveal reveal--${i % 2 ? 'right' : 'left'}" id="${org.posts}">
      <header class="experience-card__heading">
        <span class="experience-card__logo"><img src="${assetUrl(org.logo.src)}" alt="${org.logo.alt ?? ''}" width="${org.logo.width}" height="${org.logo.height}"${editImg(`${at}.logo.src`)} /></span>
        <div>
          <h3${edit(`${at}.name`)}>${org.name}</h3>
          <p class="experience-card__role"${edit(`${at}.role`)}>${org.role}</p>
        </div>
        <a class="pill-link pill-link--instagram" href="${org.instagram.href}" target="_blank" rel="noopener noreferrer"><span${edit(`${at}.instagram.label`)}>${org.instagram.label}</span> <span aria-hidden="true">↗</span></a>
      </header>
      <p class="experience-card__made"${edit(`${at}.made`)}>${org.made}</p>
      <ul class="tool-list" aria-label="Tools"${editList(`${at}.tools`)}>${org.tools.map((tool) => `<li>${tool}</li>`).join('')}</ul>
      <ul class="posts" data-gallery aria-label="${org.name} designs">${postItems(org.posts)}</ul>
      ${org.crossLink ? `<a class="cross-link" href="${projectUrl(org.crossLink.project)}"><span${edit(`${at}.crossLink.label`)}>${org.crossLink.label}</span> <span aria-hidden="true">→</span></a>` : ''}
    </article>`
}).join('')

document.querySelectorAll('[data-project]').forEach((link) => {
  link.href = projectUrl(link.dataset.project)
})

// ---------- Drawings ----------

const artworkTrack = document.querySelector('[data-artwork-track]')
if (artwork.length) {
  artworkTrack.innerHTML = artwork.map(({ src, title }) => `
    <figure class="artwork-card">
      <a href="${src}" target="_blank" rel="noopener" aria-label="View artwork: ${title}">
        <img src="${src}" alt="${title}" loading="lazy" decoding="async" />
      </a>
    </figure>
  `).join('')
  document.querySelector('[data-artwork-empty]').hidden = true
  document.querySelector('[data-artwork-controls]').hidden = false
}

document.querySelector('[data-artwork-prev]').addEventListener('click', () => {
  artworkTrack.scrollBy({ left: -artworkTrack.clientWidth * 0.8, behavior: 'smooth' })
})
document.querySelector('[data-artwork-next]').addEventListener('click', () => {
  artworkTrack.scrollBy({ left: artworkTrack.clientWidth * 0.8, behavior: 'smooth' })
})

// ---------- Floating header ----------

// Highlight the link for the section you're reading
const spyLinks = [...document.querySelectorAll('[data-spy]')]
const spy = () => {
  const line = innerHeight * 0.35
  let current = null
  for (const link of spyLinks) {
    const section = document.getElementById(link.dataset.spy)
    if (section && section.getBoundingClientRect().top < line) current = link
  }
  spyLinks.forEach((link) => link.setAttribute('aria-current', String(link === current)))
}
let spyFrame = 0
addEventListener('scroll', () => { spyFrame ||= requestAnimationFrame(() => { spyFrame = 0; spy() }) }, { passive: true })
spy()

// ---------- Footer ----------

// One click copies the email; if the clipboard is blocked, fall back to opening a new email
document.querySelector('[data-copy-email]').addEventListener('click', async () => {
  const status = document.querySelector('[data-copy-status]')
  try {
    await navigator.clipboard.writeText(site.footer.email)
    status.textContent = 'Copied!'
  } catch {
    location.href = `mailto:${site.footer.email}`
  }
  setTimeout(() => { status.textContent = 'Copy' }, 2000)
})

initThemeToggle(document.querySelector('[data-mode-toggle]'))
initBackdrop(document.querySelector('[data-backdrop]'), cutouts, site.backdrop)
initReveal()
initAura()
initLightbox()
// Edit mode swaps the portrait by clicking it, so the badge only tugs when edit mode is off
if (!(DEV && sessionStorage.getItem('portfolio-edit-mode') === '1')) initTug(document.querySelector('.portrait'))
initAnalytics()
if (DEV) import('./edit.js').then(({ initEditMode }) => initEditMode())
