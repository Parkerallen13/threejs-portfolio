import './style.css'
import './services.css'
import './about-simple.css'
import site from './data/site.json'
import { initThemeToggle } from './theme.js'
import { initAura, initBackdrop, initReveal } from './motion.js'

// MOCKUP: the short About page. Contact details come from site.json like the rest of the site.

const $ = (selector) => document.querySelector(selector)

const email = site.footer.email
$('[data-email-link]').href = `mailto:${email}`
$('[data-email-link]').textContent = email
$('[data-linkedin]').href = site.footer.linkedin
$('[data-instagram]').href = site.services.book.instagram.href
$('[data-instagram]').textContent = site.services.book.instagram.label

// Came here from the services page? Send the back link there instead of the homepage
if (document.referrer.includes('services.html')) {
  $('[data-back]').href = './services.html'
  $('[data-back]').textContent = '← Back to services'
}

const cutouts = Object.entries(import.meta.glob('./assets/drawings/cutouts/*.{png,webp}', { eager: true, query: '?url', import: 'default' }))
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, src]) => ({ src, file: path.split('/').pop(), title: '' }))

initThemeToggle($('[data-mode-toggle]'))
initBackdrop($('[data-backdrop]'), cutouts, site.backdrop)
initReveal()
initAura()

// The small "Admin" link and edit bar, dev server only (left out of the build)
if (import.meta.env.DEV) import('./edit.js').then(({ initEditMode }) => initEditMode())
