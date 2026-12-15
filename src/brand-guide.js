import './style.css'
import './brand-guide.css'

// MOCKUP: the example brand style guide. Swatches are drawn from this list so HEX and RGB always match.
const COLORS = [
  ['Black', '#000000', 'Starfield'], ['Ink', '#0C1016', 'Cards'], ['White', '#FFFFFF', 'Type'],
  ['Acid', '#E8FF3E', 'Events'], ['Pink', '#FF2E88', 'Artists'], ['Cyan', '#00E5FF', 'Mixes'], ['Orange', '#FF5C1C', 'Gallery'],
]
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 140 }

document.querySelector('[data-swatches]').innerHTML = COLORS.map(([name, hex, use]) => `
  <li class="g-swatch${light(hex) ? ' is-light' : ''}" style="--c: ${hex}">
    <span class="g-swatch__chip"></span>
    <b>${name}</b><span>${hex}</span><span>RGB ${rgb(hex)}</span><span class="g-swatch__use">${use}</span>
  </li>`).join('')

// The small "Admin" link and edit bar, dev server only (left out of the build)
if (import.meta.env.DEV) import('./edit.js').then(({ initEditMode }) => initEditMode())
