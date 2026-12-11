import './project.css'
import './layouts.css'
import { PROJECTS, PROJECT_ORDER, projectUrl } from './projects.js'
import { initThemeToggle } from './theme.js'
import { initAura } from './motion.js'
import { initLightbox } from './lightbox.js'
import { initAnalytics } from './analytics.js'

const slug = document.body.dataset.project
const project = PROJECTS[slug]

const home = import.meta.env.BASE_URL
// Pages outside the project order (the About page) skip the numbering and lead into the first project
const index = PROJECT_ORDER.indexOf(slug)
const nextSlug = PROJECT_ORDER[(index + 1) % PROJECT_ORDER.length]
const next = PROJECTS[nextSlug]
const number = index >= 0 ? String(index + 1).padStart(2, '0') : null

// The sidebar layout (src/layouts.css): key facts and a contents list beside the story
document.documentElement.dataset.layout = 'sidebar'

// Hooks for the local edit mode (src/edit.js): where each piece of text or image lives in
// src/data/projects.json. Left out of the production build.
const edit = (path) => (import.meta.env.DEV ? ` data-edit="projects:projects.${slug}.${path}"` : '')
const editImg = (path) => (import.meta.env.DEV ? ` data-edit-img="projects:projects.${slug}.${path}"` : '')

const meta = project.meta
  .map(([label, value], i) => `<div><dt${edit(`meta.${i}.0`)}>${label}</dt><dd${edit(`meta.${i}.1`)}>${value}</dd></div>`)
  .join('')

const figure = (item, path, prefix = '') => `
  <figure class="case-gallery__item">
    <a href="${item.src}" target="_blank" rel="noopener">
      <img src="${item.src}" alt="${item.alt}" loading="lazy" decoding="async"${editImg(`${path}.src`)} />
    </a>
    ${item.caption ? `<figcaption>${prefix}<span${edit(`${path}.caption`)}>${item.caption}</span></figcaption>` : ''}
  </figure>`

// The video's src is attached only as it nears the viewport, so the page never downloads it up front.
const videoFigure = (v, path) => `
  <figure class="demo-video">
    <video data-src="${v.src}" poster="${v.poster}" preload="none" controls muted loop playsinline aria-label="${v.label}" data-lazy-video></video>
    <figcaption${edit(`${path}.caption`)}>${v.caption}</figcaption>
  </figure>`

const swatches = ({ label, colors }, path) => `
  <div class="palette">
    <p class="palette__label"${edit(`${path}.label`)}>${label}</p>
    <ul>
      ${colors.map((c, i) => `
        <li>
          <span class="palette__chip" style="--swatch: ${c.hex}"></span>
          <strong${edit(`${path}.colors.${i}.name`)}>${c.name}</strong>
          <span${edit(`${path}.colors.${i}.use`)}>${c.use}</span>
          <code${edit(`${path}.colors.${i}.hex`)}>${c.hex}</code>
        </li>`).join('')}
    </ul>
  </div>`

const body = (s, path) => (s.body ? `<div class="block__body"${edit(`${path}.body`)}>${s.body}</div>` : '')
const list = (s, path) => (s.list
  ? `<ul class="stars">${s.list.map((li, j) => `<li${edit(`${path}.list.${j}`)}>${li}</li>`).join('')}</ul>`
  : '')

// Each section picks a layout by `type`; plain heading + copy is the default.
const BLOCKS = {
  text: (s, p) => `${body(s, p)}${list(s, p)}`,
  process: (s, p) => `
    ${body(s, p)}
    ${s.video ? videoFigure(s.video, `${p}.video`) : ''}
    ${s.changesHeading ? `<h3 class="block__subhead"${edit(`${p}.changesHeading`)}>${s.changesHeading}</h3>` : ''}
    <ol class="changes">
      ${s.changes.map((c, j) => `
        <li>
          <details>
            <summary><h4${edit(`${p}.changes.${j}.what`)}>${c.what}</h4></summary>
            <p${edit(`${p}.changes.${j}.why`)}>${c.why}</p>
          </details>
        </li>`).join('')}
    </ol>`,
  // Big, scannable principle names; each one's details open on hover or keyboard focus
  principles: (s, p) => `
    ${body(s, p)}
    <p class="principles__hint" aria-hidden="true">Hover a principle for how it shows up</p>
    <ul class="principles">
      ${s.items.map((item, j) => `
        <li class="principle" tabindex="0">
          <span class="principle__title"${edit(`${p}.items.${j}.title`)}>${item.title}</span>
          <span class="principle__desc"${edit(`${p}.items.${j}.body`)}>${item.body}</span>
        </li>`).join('')}
    </ul>`,
  table: (s, p) => `
    ${body(s, p)}
    <div class="table-wrap">
      <table class="findings">
        <thead><tr>${s.columns.map((column, k) => `<th scope="col"${edit(`${p}.columns.${k}`)}>${column}</th>`).join('')}</tr></thead>
        <tbody>
          ${s.rows.map((row, j) => `<tr>${row.map((cell, k) => `<td${edit(`${p}.rows.${j}.${k}`)}>${cell}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>`,
  // Only shows once a font file is set (`font`, e.g. "public/fonts/my-type.woff2"). `samples` are
  // optional buttons ({ label, text }) that fill the box with a phrase to start from.
  typeTester: (s, p) => `
    ${body(s, p)}
    <div class="type-tester">
      <div class="type-tester__controls">
        ${s.samples?.length ? `<div class="type-tester__samples" role="group" aria-label="Try a phrase">
          ${s.samples.map((sample) => `<button type="button" data-sample="${sample.text}">${sample.label}</button>`).join('')}
        </div>` : ''}
        <label class="type-tester__size">
          <span>Size</span>
          <input type="range" min="24" max="160" value="72" data-tester-size />
          <output data-tester-readout>72px</output>
        </label>
      </div>
      <p class="type-tester__preview in-typeface" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="Type to try the typeface" data-placeholder="Type something" data-tester>${s.sample}</p>
    </div>`,
  // A typeface's traits, each shown with a big letter in the font over its guide lines (baseline,
  // x-height, cap height), then every character it has. Needs a type tester's font on the page.
  traits: (s, p) => `
    ${body(s, p)}
    <ul class="traits">
      ${s.items.map((item, j) => `
        <li class="trait">
          <span class="trait__glyph in-typeface" aria-hidden="true">${item.glyph}<i class="trait__guide trait__guide--cap"></i><i class="trait__guide"></i></span>
          <h3 class="trait__title"${edit(`${p}.items.${j}.title`)}>${item.title}</h3>
          <p${edit(`${p}.items.${j}.body`)}>${item.body}</p>
        </li>`).join('')}
    </ul>
    <p class="traits__legend">Dashed lines: cap height, x-height and baseline.</p>
    ${s.characters ? `
      <p class="label"${edit(`${p}.charactersLabel`)}>${s.charactersLabel ?? 'Every character'}</p>
      <p class="charset in-typeface" aria-label="${s.charactersLabel ?? 'Every character'}">${s.characters}</p>` : ''}`,
  dropdowns: (s, p) => `
    ${body(s, p)}
    <div class="dropdowns">
      ${s.items.map((item, j) => `
        <details class="dropdown">
          <summary><span${edit(`${p}.items.${j}.title`)}>${item.title}</span></summary>
          <div class="dropdown__body"${edit(`${p}.items.${j}.body`)}>${item.body}</div>
        </details>`).join('')}
    </div>`,
  palette: (s, p) => `
    ${body(s, p)}
    <div class="palettes">${swatches(s.before, `${p}.before`)}${swatches(s.after, `${p}.after`)}</div>
    ${list(s, p)}`,
  identity: (s, p) => `
    ${body(s, p)}
    ${s.logos ? `<div class="identity__logos">
      ${s.logos.map((logo, j) => `
        <figure class="identity__logo">
          <div style="--logo-bg: ${logo.bg}"><img src="${logo.src}" alt="${logo.alt}" loading="lazy" decoding="async"${editImg(`${p}.logos.${j}.src`)} /></div>
          <figcaption${edit(`${p}.logos.${j}.caption`)}>${logo.caption}</figcaption>
        </figure>`).join('')}
    </div>` : ''}
    ${s.figures ? `<div class="case-gallery">${s.figures.map((f, j) => figure(f, `${p}.figures.${j}`)).join('')}</div>` : ''}`,
  // `wide: true` shows each image whole, one per row, for wide renders and layouts that a crop would cut off
  gallery: (s, p) => `
    ${body(s, p)}${list(s, p)}
    <div class="case-gallery${s.wide ? ' case-gallery--wide' : ''}">${s.figures.map((f, j) => figure(f, `${p}.figures.${j}`)).join('')}</div>`,
  compare: (s, p) => `
    ${body(s, p)}
    ${s.pairs.map((pair, j) => `
      <div class="compare">
        ${pair.title ? `<h3 class="block__subhead"${edit(`${p}.pairs.${j}.title`)}>${pair.title}</h3>` : ''}
        <div class="compare__pair">
          ${figure(pair.before, `${p}.pairs.${j}.before`, 'Before · ')}
          ${figure(pair.after, `${p}.pairs.${j}.after`, 'After · ')}
        </div>
        ${pair.note ? `<p${edit(`${p}.pairs.${j}.note`)}>${pair.note}</p>` : ''}
      </div>`).join('')}`,
  video: (s, p) => `${body(s, p)}${videoFigure(s.video, `${p}.video`)}`,
  live: (s, p) => `
    ${body(s, p)}
    <a class="live-preview__link" href="${s.href}" target="_blank" rel="noopener noreferrer"><span${edit(`${p}.label`)}>${s.label}</span> &rarr;<span class="visually-hidden"> (opens in a new tab)</span></a>`,
}

// The project's own typeface, if it has one: the font file its type tester uses
const typeFont = project.sections.find((s) => s.type === 'typeTester')?.font

// Sections that have something to show (a type tester and traits wait for the font file)
const shown = project.sections
  .map((s, i) => ({ s, i, id: `section-${i}` }))
  .filter(({ s }) => !['typeTester', 'traits'].includes(s.type) || typeFont)

const sections = shown
  .map(({ s, i, id }) => `
    <section class="block block--${s.type ?? 'text'}" id="${id}">
      <h2${edit(`sections.${i}.heading`)}>${s.heading}</h2>
      ${BLOCKS[s.type ?? 'text'](s, `sections.${i}`)}
    </section>`)
  .join('')

// Sidebar: a contents list that follows along as you read
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
const toc = shown.length >= 2
  ? `<nav class="toc" aria-label="On this page">
      <p class="label">On this page</p>
      ${shown.map(({ s, id }) => `<a href="#${id}">${plain(s.heading).replace(/:.*$/, '')}</a>`).join('')}
    </nav>`
  : ''

// A live site or document in a browser-style window, in place of a static screenshot
const embed = project.embed
  ? `<figure class="embed${project.embed.narrow ? ' embed--narrow' : ''}">
      <div class="embed__window">
        <div class="embed__bar">
          <span class="embed__dots" aria-hidden="true"></span>
          <span class="embed__url">${project.embed.url}</span>
          <a href="${project.embed.href ?? project.embed.src}" target="_blank" rel="noopener noreferrer">Open in a new tab &nearr;</a>
        </div>
        <iframe src="${project.embed.src}" title="${project.embed.title}" loading="lazy" style="aspect-ratio: ${project.embed.ratio}"></iframe>
      </div>
      ${project.embed.caption ? `<figcaption${edit('embed.caption')}>${project.embed.caption}</figcaption>` : ''}
    </figure>`
  : ''

// A click-through of an app's real screens, in place of a screen recording
const tour = project.tour
  ? `<figure class="embed tour">
      <div class="embed__window">
        <div class="embed__bar">
          <span class="embed__dots" aria-hidden="true"></span>
          <span class="embed__url" data-tour-url>${project.tour.url}/${project.tour.screens[0].label.toLowerCase().replace(/\s+/g, '-')}</span>
        </div>
        <div class="tour__tabs" role="group" aria-label="Pages in ${project.title}">
          ${project.tour.screens.map((screen, i) => `<button type="button" data-tour-tab="${i}" aria-pressed="${i === 0}">${screen.label}</button>`).join('')}
        </div>
        <div class="tour__screen">
          ${project.tour.screens.map((screen, i) => `<img src="${screen.src}" alt="${screen.alt}" data-tour-screen="${i}"${i ? ' hidden loading="lazy"' : ''} decoding="async"${editImg(`tour.screens.${i}.src`)} />`).join('')}
        </div>
      </div>
      <figcaption${edit('tour.caption')}>${project.tour.caption}</figcaption>
    </figure>`
  : ''

const shot = project.image && !project.comingSoon
  ? `<figure class="shot"><img src="${project.image.src}" alt="${project.image.alt}"${editImg('image.src')} /></figure>`
  : ''
const media = embed || tour || shot

const comingSoon = project.comingSoon
  ? '<p class="soon"><strong>Coming soon</strong> This case study is still in the works.</p>'
  : ''

const title = project.titleLogo
  ? `<h1 class="title-logo"><img src="${project.titleLogo.src}" alt="${project.titleLogo.alt ?? project.title}"${editImg('titleLogo.src')} /></h1>`
  : `<h1${edit('title')}>${project.title}</h1>`

// The pieces each layout arranges
const hero = `
  <header class="hero">
    <p class="kicker">${number ? `<span>${number}</span> · ` : ''}<span${edit('kicker')}>${project.kicker}</span></p>
    ${title}
    <p class="lede"${edit('tagline')}>${project.tagline}</p>
    ${project.script ? `<p class="script"${edit('script')}>${project.script}</p>` : ''}
  </header>`
const summary = `<p class="summary"${edit('tldr')}>${project.tldr}</p>`
const facts = `<dl class="facts">${meta}</dl>`
const outcome = project.outcome
  ? `<p class="callout"><strong${edit('outcome.value')}>${project.outcome.value}</strong> <span${edit('outcome.text')}>${project.outcome.text}</span></p>`
  : ''
const crossLink = project.crossLink
  ? `<a class="cross-link" href="${home}${project.crossLink.href}"><span${edit('crossLink.label')}>${project.crossLink.label}</span> <span aria-hidden="true">&rarr;</span></a>`
  : ''
const links = project.links.length
  ? `<section class="links-block">
      <h2>${project.linksLabel ?? 'Take a look for yourself'}</h2>
      <div class="links-block__list">
        ${project.links.map((l) => `<a href="${l.href}"${l.href.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}>${l.label} <span aria-hidden="true">&rarr;</span></a>`).join('')}
      </div>
    </section>`
  : ''
const nextLink = `
  <a class="next-link" href="${projectUrl(nextSlug)}">
    <span class="label">${number ? 'Next project' : 'See my work'}</span>
    <strong>${next.title} <span aria-hidden="true">&rarr;</span></strong>
  </a>`

const layout = `
  <aside class="rail">
    ${hero}
    ${facts}
    ${outcome}
    ${toc}
  </aside>
  <div class="flow">
    ${summary}
    ${crossLink}
    ${media}
    ${comingSoon}
    ${sections}
    ${links}
    ${nextLink}
  </div>`

document.title = `${project.title} — Parker Allen`
document.querySelector('#app').innerHTML = `
  <header class="topbar">
    <span class="progress" aria-hidden="true"><span data-progress></span></span>
    <a class="back" href="${home}">&larr; All projects</a>
    <p class="brand"><span class="brand__script">Design by</span> <span class="brand__name">Parker Allen</span></p>
  </header>
  <button type="button" class="lamp-toggle" data-mode-toggle aria-label="Switch to light mode" title="Switch to light mode"></button>

  ${import.meta.env.DEV && project.draft ? '<p class="draft-banner">Draft preview: only you can see this page. Post it from the admin when it’s ready.</p>' : ''}
  <main class="page page--sidebar tone-${project.tone}">${layout}</main>
`

initThemeToggle(document.querySelector('[data-mode-toggle]'))
initAura()
initLightbox()
initAnalytics()
if (import.meta.env.DEV) import('./edit.js').then(({ initEditMode }) => initEditMode())

document.querySelector('.tour')?.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tour-tab]')
  if (!tab) return
  const tour = tab.closest('.tour')
  tour.querySelectorAll('[data-tour-tab]').forEach((button) => button.setAttribute('aria-pressed', String(button === tab)))
  tour.querySelectorAll('[data-tour-screen]').forEach((img) => { img.hidden = img.dataset.tourScreen !== tab.dataset.tourTab })
  tour.querySelector('[data-tour-url]').textContent = `${project.tour.url}/${tab.textContent.toLowerCase().replace(/\s+/g, '-')}`
})

// Reading progress along the bottom of the top bar
const progress = document.querySelector('[data-progress]')
let progressFrame = 0
const showProgress = () => {
  progressFrame = 0
  const scrollable = document.documentElement.scrollHeight - innerHeight
  progress.style.transform = `scaleX(${scrollable > 0 ? Math.min(1, scrollY / scrollable) : 0})`
}
addEventListener('scroll', () => { progressFrame ||= requestAnimationFrame(showProgress) }, { passive: true })
showProgress()

// The typeface, for everything set in it (.in-typeface). It's added before it loads, so that
// text waits for it rather than flashing in the stand-in font; characters the font doesn't
// have yet still show in the stand-in.
if (typeFont && document.querySelector('.in-typeface')) {
  const face = new FontFace('PortfolioTypeface', `url(${typeFont})`, { display: 'block' })
  document.fonts.add(face)
  face.load().catch(() => {})
}

// Type tester: the slider sets the size, and the sample buttons fill in a phrase
const tester = document.querySelector('[data-tester]')
if (tester) {
  const size = document.querySelector('[data-tester-size]')
  const readout = document.querySelector('[data-tester-readout]')
  const setSize = () => {
    tester.style.fontSize = `${size.value}px`
    readout.textContent = `${size.value}px`
  }
  size.addEventListener('input', setSize)
  // Phones start smaller so a whole phrase fits on screen
  if (matchMedia('(max-width: 520px)').matches) {
    size.value = 44
    setSize()
  }
  document.querySelectorAll('[data-sample]').forEach((button) => {
    button.addEventListener('click', () => { tester.textContent = button.dataset.sample })
  })
}

const lazyVideos = document.querySelectorAll('[data-lazy-video]')
const attachSource = (v) => { if (!v.src) v.src = v.dataset.src }
if (!('IntersectionObserver' in window)) {
  lazyVideos.forEach(attachSource)
} else {
  const loader = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) { attachSource(target); loader.unobserve(target) }
    })
  }, { rootMargin: '300px 0px' })
  // Muted autoplay while on screen, unless the visitor prefers reduced motion.
  const player = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) { attachSource(target); target.play().catch(() => {}) }
      else target.pause()
    })
  }, { threshold: 0.35 })
  const autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches
  lazyVideos.forEach((v) => { loader.observe(v); if (autoplay) player.observe(v) })
}

// Sidebar: highlight the section you're reading in the contents list
const tocLinks = [...document.querySelectorAll('.toc a')]
if (tocLinks.length && 'IntersectionObserver' in window) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return
      tocLinks.forEach((a) => {
        if (a.hash === `#${target.id}`) a.setAttribute('aria-current', 'true')
        else a.removeAttribute('aria-current')
      })
    })
  }, { rootMargin: '-25% 0px -65% 0px' })
  document.querySelectorAll('.block').forEach((section) => spy.observe(section))
}
