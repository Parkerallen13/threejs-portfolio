import './style.css'
import './services.css'
import site from './data/site.json'
import { initThemeToggle } from './theme.js'
import { initAura, initBackdrop, initReveal, initTug } from './motion.js'
import { initLightbox } from './lightbox.js'
import { initAnalytics } from './analytics.js'

// The New Year Rush Pack page. Its copy lives in site.json under "services", so it can be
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

$('[data-fields]').innerHTML = S.ticket.fields.map((field, i) => `
  <div><dt${edit(`ticket.fields.${i}.label`)}>${field.label}</dt><dd${edit(`ticket.fields.${i}.value`)}>${field.value}</dd></div>`).join('')

// The ticket's picture: five posts fanned out behind the phone and flyer, in the theme's colors
const FAN = [[-30, 'tomato', 'paper'], [30, 'ink', 'mustard'], [-15, 'teal', 'paper'], [15, 'mustard', 'ink'], [0, 'paper', 'tomato']]
$('[data-fan]').innerHTML = FAN.map(([angle, ground, ink]) => `
  <g transform="rotate(${angle} 124 300)">
    <rect x="81" y="57" width="96" height="96" rx="4" class="ticket__shadow" />
    <rect x="76" y="52" width="96" height="96" rx="4" class="ticket__${ground}" />
    <circle cx="148" cy="76" r="12" class="ticket__${ink}" />
    <rect x="88" y="104" width="58" height="10" rx="2" class="ticket__${ink}" />
    <rect x="88" y="121" width="38" height="7" rx="2" class="ticket__${ink}" opacity=".6" />
  </g>`).join('')

// ---------- Spots and deadline ----------

const open = Math.max(0, S.spots - S.booked)
$('[data-cta]').textContent = open ? S.cta : 'Join the waitlist'
$('[data-spots]').innerHTML = `<span class="ticket__spots-label">${open} of ${S.spots} open</span>` +
  Array.from({ length: S.spots }, (_, i) => (i < S.booked
    ? '<span class="ticket__stub is-booked">Booked</span>'
    : '<span class="ticket__stub">Open</span>')).join('')
$('[data-spots-line]').textContent = open
  ? `${open} of ${S.spots} spots open this month.`
  : 'This month is fully booked. Send a request anyway to get on the waitlist.'

{
  const [month, day] = String(S.lastOrder).split('-').map(Number)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const last = new Date(now.getFullYear(), month - 1, day)
  const days = Math.round((last - today) / 864e5)
  const label = last.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  $('[data-deadline]').textContent = days < 0 && now.getMonth() === month - 1
    ? 'New Year orders are closed. Message me about a February pack.'
    : days === 0 ? 'Today is the last day to order.'
      : days > 0 && days <= 45 ? `${days} day${days === 1 ? '' : 's'} left to order · last orders ${label}`
        : `Last orders ${label}, delivered within 48 hours`
}

// ---------- The pack ----------

const total = S.pack.items.reduce((sum, item) => sum + item.value, 0)
$('[data-items]').innerHTML = S.pack.items.map((item, i) => `
  <li>
    <span class="receipt__name">${item.bonus ? '<em>Bonus</em> ' : ''}<span${edit(`pack.items.${i}.name`)}>${item.name}</span></span>
    <span class="receipt__value">${money(item.value)}</span>
    <span class="receipt__detail"${edit(`pack.items.${i}.detail`)}>${item.detail}</span>
  </li>`).join('')
$('[data-total]').textContent = money(total)
$('[data-price]').textContent = money(S.price)

// Dates are written as "2027-01-04"; read them as local dates so the weekday is right everywhere
const localDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
$('[data-days]').innerHTML = S.pack.schedule.days.map((day, i) => {
  const date = localDate(day.date)
  return `
  <li>
    <span class="calendar__date"><b>${date.getDate()}</b>${date.toLocaleDateString('en-US', { weekday: 'short' })}</span>
    <span><span class="calendar__what"${edit(`pack.schedule.days.${i}.what`)}>${day.what}</span><span${edit(`pack.schedule.days.${i}.detail`)}>${day.detail}</span></span>
  </li>`
}).join('') + `
  <li class="calendar__all">
    <span class="calendar__date"><b>All</b>month</span>
    <span><span class="calendar__what">Flyer</span><span${edit('pack.schedule.flyer')}>${S.pack.schedule.flyer}</span></span>
  </li>`

// ---------- Real posts from the marketing section ----------

const images = (modules) => Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, src]) => ({
    src,
    file: path.split('/').pop(),
    title: path.split('/').pop().replace(/\.[^.]+$/, '').replace(/^\d+[-_]/, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()),
  }))
const hyperloop = images(import.meta.glob('./assets/experience/hyperloop/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' }))
const ktp = images(import.meta.glob('./assets/experience/ktp/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' }))
// Alternate the two teams so the strip shows range from the first post
const posts = Array.from({ length: Math.max(hyperloop.length, ktp.length) }, (_, i) => [ktp[i], hyperloop[i]]).flat().filter(Boolean)
$('[data-posts]').innerHTML = posts.map(({ src, title }) => `
  <li class="post">
    <a href="${src}" target="_blank" rel="noopener" aria-label="View full size: ${title}">
      <img src="${src}" alt="${title}" loading="lazy" decoding="async" />
    </a>
  </li>`).join('')

// ---------- Steps, promise, questions ----------

$('[data-steps]').innerHTML = S.steps.items.map((step, i) => `
  <li class="step reveal" style="--reveal-delay: ${i * 80}ms">
    <p class="step__when"${edit(`steps.items.${i}.when`)}>${step.when}</p>
    <h3${edit(`steps.items.${i}.title`)}>${step.title}</h3>
    <p${edit(`steps.items.${i}.text`)}>${step.text}</p>
  </li>`).join('')

$('[data-promise]').innerHTML = S.promise.text.map((line, i) => `<p${edit(`promise.text.${i}`)}>${line}</p>`).join('')

const half = Math.ceil(S.faq.items.length / 2)
const faqColumn = (items, offset) => `<div>${items.map((item, i) => `
  <details${offset + i === 0 ? ' open' : ''}>
    <summary${edit(`faq.items.${offset + i}.q`)}>${item.q}</summary>
    <p${edit(`faq.items.${offset + i}.a`)}>${item.a}</p>
  </details>`).join('')}</div>`
$('[data-faq]').innerHTML = faqColumn(S.faq.items.slice(0, half), 0) + faqColumn(S.faq.items.slice(half), half)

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
  const missing = [['biz', 'your business name'], ['name', 'your name'], ['contact', 'how to reach you']].filter(([name]) => !value(name))
  if (missing.length) {
    $('[data-error]').textContent = `Please add ${missing.map(([, label]) => label).join(', ')}.`
    form.elements[missing[0][0]].focus()
    return
  }
  $('[data-error]').textContent = ''
  const message = [
    "Hi Parker! I'd like to claim a New Year Rush Pack spot.",
    '',
    `Business: ${value('biz')} (${data.type})`,
    `My name: ${value('name')}`,
    `Reach me at: ${value('contact')}`,
    `January offer: ${value('offer') || 'Not sure yet, would love ideas'}`,
    `Payment: ${data.pay}`,
  ].join('\n')
  $('[data-message]').textContent = message
  $('[data-mailto]').href = `mailto:${email}?subject=${encodeURIComponent(`New Year Rush Pack: ${value('biz')}`)}&body=${encodeURIComponent(message)}`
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
  form.elements.biz.focus()
})

// ---------- The floating header and the site's usual motion ----------

const spyLinks = $$('[data-spy]')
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

const cutouts = images(import.meta.glob('./assets/drawings/cutouts/*.{png,webp}', { eager: true, query: '?url', import: 'default' }))

initThemeToggle($('[data-mode-toggle]'))
initBackdrop($('[data-backdrop]'), cutouts, site.backdrop)
initReveal()
initAura()
initLightbox()
if (!(DEV && sessionStorage.getItem('portfolio-edit-mode') === '1')) initTug($('.ticket'))
initAnalytics()
if (DEV) import('./edit.js').then(({ initEditMode }) => initEditMode())
