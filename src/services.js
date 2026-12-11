import './style.css'
import './services.css'
import site from './data/site.json'
import { initThemeToggle } from './theme.js'
import { initAura, initBackdrop, initReveal, initTug } from './motion.js'
import { initLightbox } from './lightbox.js'
import { initAnalytics } from './analytics.js'

// The Holiday Pack page. Its copy lives in site.json under "services", so it can be
// rewritten in edit mode like the rest of the site. Set services.booked as businesses pay.

const S = site.services
const DEV = import.meta.env.DEV
const edit = (path) => (DEV ? ` data-edit="site:services.${path}"` : '')
const get = (path) => path.split('.').reduce((value, key) => value?.[key], S)
const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const money = (n) => `$${Number(n).toLocaleString('en-US')}`

// ---------- Copy ----------

$$('[data-s]').forEach((el) => {
  el.innerHTML = get(el.dataset.s) ?? ''
  if (DEV) el.dataset.edit = `site:services.${el.dataset.s}`
})


// ---------- Real posts from the marketing section ----------

const images = (modules) => Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, src]) => ({
    src,
    file: path.split('/').pop(),
    title: path.split('/').pop().replace(/\.[^.]+$/, '').replace(/^\d+[-_]/, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()),
  }))
// ---------- Contact ----------

const email = site.footer.email
$('[data-email]').textContent = email
$$('[data-instagram]').forEach((link) => {
  link.href = S.book.instagram.href
  link.textContent = S.book.instagram.label
})
$('[data-instagram-text]').textContent = S.book.instagram.label
$('[data-credit]').innerHTML = site.footer.credit

$('[data-copy-email]').addEventListener('click', async () => {
  const status = $('[data-copy-status]')
  try {
    await navigator.clipboard.writeText(email)
    status.textContent = 'Copied!'
  } catch {
    location.href = `mailto:${email}`
  }
  setTimeout(() => { status.textContent = 'Copy' }, 2000)
})

// ---------- Work rows: arrow buttons scroll each row sideways ----------

// Built pages rename images, so point each work link at its image's real address
$$('.work__item a').forEach((link) => { const img = link.querySelector('img'); if (img) link.href = img.getAttribute('src') })
$$('[data-work-row]').forEach((row) => {
  const strip = row.querySelector('.work__strip')
  row.querySelectorAll('[data-scroll]').forEach((button) => button.addEventListener('click', () => {
    strip.scrollBy({ left: Number(button.dataset.scroll) * strip.clientWidth * 0.8, behavior: 'smooth' })
  }))
})

// ---------- Order form ----------

// The site is static, so the form writes the request out for the visitor to send by email or DM.
// A half-filled form is kept in this browser until it's sent.
const form = $('[data-form]')
const done = $('[data-done]')
const DRAFT_KEY = 'rush-pack-request'

try {
  const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}')
  for (const [name, value] of Object.entries(saved)) {
    const field = form.elements[name]
    if (!field || typeof value !== 'string') continue
    if (field instanceof RadioNodeList) [...field].forEach((radio) => { radio.checked = radio.value === value })
    else field.value = value
  }
} catch {
  // No browser storage: the form just starts empty
}
form.addEventListener('input', () => {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(Object.fromEntries(new FormData(form)))) } catch { /* not saved */ }
})

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form))
  const value = (name) => String(data[name] ?? '').trim()
  const missing = [['name', 'your name'], ['contact', 'a phone number or email']].filter(([name]) => !value(name))
  if (missing.length) {
    $('[data-error]').textContent = `Please add ${missing.map(([, label]) => label).join(', ')}.`
    form.elements[missing[0][0]].focus()
    return
  }
  $('[data-error]').textContent = ''
  const message = [
    "Hi Parker! I'd like to order some design work.",
    '',
    `My name: ${value('name')}`,
    `Reach me at: ${value('contact')}`,
    `What I need: ${value('service') || 'Not sure yet'}`,
    '',
    value('details') || 'No details yet.',
  ].join('\n')
  $('[data-message]').textContent = message
  $('[data-mailto]').href = `mailto:${email}?subject=${encodeURIComponent(`${value('service') || 'Design request'}: ${value('name')}`)}&body=${encodeURIComponent(message)}`
  $('[data-copy-message]').textContent = 'Copy message'
  form.hidden = true
  done.hidden = false
  $('[data-mailto]').focus()
})

$('[data-copy-message]').addEventListener('click', async (event) => {
  const button = event.currentTarget
  try {
    await navigator.clipboard.writeText($('[data-message]').textContent)
    button.textContent = 'Copied!'
  } catch {
    const range = document.createRange()
    range.selectNodeContents($('[data-message]'))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    button.textContent = 'Selected, press ⌘C'
  }
})

$('[data-change-request]').addEventListener('click', () => {
  done.hidden = true
  form.hidden = false
  form.elements.name.focus()
})

// ---------- The site's usual motion ----------

const cutouts = images(import.meta.glob('./assets/drawings/cutouts/*.{png,webp}', { eager: true, query: '?url', import: 'default' }))

initThemeToggle($('[data-mode-toggle]'))
initBackdrop($('[data-backdrop]'), cutouts, site.backdrop)
initReveal()
initAura()
initLightbox()
initAnalytics()
if (DEV) import('./edit.js').then(({ initEditMode }) => initEditMode())
