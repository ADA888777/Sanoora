const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]

const fallbackRates = {
  SAR: 1, AED: 0.9793, KWD: 0.0822, QAR: 0.9707, BHD: 0.1003, OMR: 0.1025, EGP: 13.69, JOD: 0.1891,
  IQD: 349.6, MAD: 2.4993, DZD: 35.4979, TND: 0.7753, TRY: 12.9621, USD: 0.2667, EUR: 0.2299,
}
const labels = {
  SAR: 'ريال', AED: 'درهم', KWD: 'دينار كويتي', QAR: 'ريال قطري', BHD: 'دينار بحريني', OMR: 'ريال عماني',
  EGP: 'جنيه', JOD: 'دينار أردني', IQD: 'دينار عراقي', MAD: 'درهم مغربي', DZD: 'دينار جزائري',
  TND: 'دينار تونسي', TRY: 'ليرة', USD: 'دولار', EUR: 'يورو',
}
const zones = {
  'Asia/Dubai': 'AED', 'Asia/Kuwait': 'KWD', 'Asia/Qatar': 'QAR', 'Asia/Bahrain': 'BHD', 'Asia/Muscat': 'OMR',
  'Africa/Cairo': 'EGP', 'Asia/Amman': 'JOD', 'Asia/Baghdad': 'IQD', 'Africa/Casablanca': 'MAD',
  'Africa/Algiers': 'DZD', 'Africa/Tunis': 'TND', 'Europe/Istanbul': 'TRY', 'Asia/Istanbul': 'TRY',
  'Europe/Berlin': 'EUR', 'Europe/Paris': 'EUR', 'Europe/Rome': 'EUR', 'Europe/Madrid': 'EUR',
  'Europe/Amsterdam': 'EUR', 'Europe/Vienna': 'EUR', 'Europe/Brussels': 'EUR', 'Europe/Dublin': 'EUR',
  'Europe/Lisbon': 'EUR', 'Europe/Helsinki': 'EUR', 'Europe/Athens': 'EUR',
  'America/New_York': 'USD', 'America/Chicago': 'USD', 'America/Denver': 'USD',
  'America/Phoenix': 'USD', 'America/Los_Angeles': 'USD', 'America/Detroit': 'USD',
}

const store = {
  get(key) {
    try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
  },
}

const currency = $('#currency')
let rates = fallbackRates

function money(sar, code) {
  let amount = sar * rates[code]
  if (amount >= 1000) amount = Math.round(amount / 10) * 10
  else if (amount >= 20) amount = Math.round(amount)
  else amount = Math.round(amount * 10) / 10
  return `${amount.toLocaleString('en-US')} ${labels[code]}`
}

function showPrices() {
  const code = currency.value
  $$('[data-price]').forEach((el) => {
    el.textContent = money(el.dataset.price, code)
  })
  $('#rate').hidden = code === 'SAR'
}

async function loadRates() {
  const saved = store.get('sanora-rates')
  if (saved && Date.now() - saved.at < 12 * 60 * 60 * 1000) {
    rates = { ...fallbackRates, ...saved.rates }
    return showPrices()
  }
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/SAR')
    const data = await response.json()
    if (!data.rates || data.rates.SAR !== 1) return
    const fresh = {}
    Object.keys(fallbackRates).forEach((code) => {
      if (data.rates[code] > 0) fresh[code] = data.rates[code]
    })
    store.set('sanora-rates', { at: Date.now(), rates: fresh })
    rates = { ...fallbackRates, ...fresh }
    showPrices()
  } catch {}
}

const chosen = store.get('sanora-currency')
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
currency.value = labels[chosen] ? chosen : zones[zone] || 'SAR'
currency.addEventListener('change', () => {
  store.set('sanora-currency', currency.value)
  showPrices()
  if (currency.value !== 'SAR') loadRates()
})
showPrices()
if (currency.value !== 'SAR') loadRates()

const cards = $$('.course')
const search = $('#search')
const regions = $$('.regions button')
const more = $('.more')
const grid = $('.grid')
let region = 'all'
let expanded = false

function plain(text) {
  return text.toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

function filter() {
  const query = plain(search.value)
  let count = 0
  cards.forEach((card) => {
    const text = plain(`${card.dataset.search} ${card.querySelector('h3').textContent}`)
    const match = (region === 'all' || card.dataset.region === region) && text.includes(query)
    card.hidden = !match
    if (match) count += 1
  })
  const short = !expanded && !query && region === 'all'
  grid.classList.toggle('short', short)
  more.hidden = !short
  $('.empty').hidden = count > 0
}

function pickRegion(value) {
  region = value
  regions.forEach((button) => button.setAttribute('aria-pressed', button.dataset.region === value))
}

search.addEventListener('input', () => {
  if (search.value) pickRegion('all')
  filter()
})
regions.forEach((button) => button.addEventListener('click', () => {
  search.value = ''
  pickRegion(button.dataset.region)
  filter()
}))
more.addEventListener('click', () => {
  const next = cards.find((card) => !card.offsetParent)
  expanded = true
  filter()
  if (next) next.focus({ preventScroll: true })
})
filter()

const chat = (text) => `https://t.me/Ada778877?text=${encodeURIComponent(text)}`
const reserve = (item, language) => chat(`مرحبا، أبي أحجز ${item} للغة ${language}`)
const target = $('#target')
const items = $$('[data-item]')

function linkItems() {
  items.forEach((link) => { link.href = reserve(link.dataset.item, target.value) })
}

target.addEventListener('change', linkItems)
linkItems()

let opened = null
let opener = null

function show(id, push = true) {
  opener = document.activeElement
  opened = $(`#${id}`)
  opened.hidden = false
  opened.scrollTop = 0
  document.documentElement.classList.add('locked')
  opened.focus({ preventScroll: true })
  if (!push) return
  try { history.pushState({ modal: id }, '') } catch {}
}

function hide() {
  if (!opened) return
  opened.hidden = true
  opened = null
  document.documentElement.classList.remove('locked')
  if (opener) opener.focus({ preventScroll: true })
}

function close() {
  if (history.state && history.state.modal) history.back()
  hide()
}

window.addEventListener('popstate', hide)
$$('[data-open]').forEach((button) => button.addEventListener('click', () => show(button.dataset.open)))
$$('.modal').forEach((modal) => modal.addEventListener('click', (event) => {
  if (event.target === modal || event.target.closest('[data-close]')) close()
}))
document.addEventListener('keydown', (event) => {
  if (!opened) return
  if (event.key === 'Escape') close()
  if (event.key !== 'Tab') return
  const stops = [...opened.querySelectorAll('a, button')]
  const last = stops[stops.length - 1]
  if (event.shiftKey && (document.activeElement === stops[0] || document.activeElement === opened)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    stops[0].focus()
  }
})

function row(name, sar, href, action, main) {
  const link = document.createElement('a')
  link.className = main ? 'item main' : 'item'
  link.href = href
  link.target = '_blank'
  link.rel = 'noopener'
  link.innerHTML = '<b></b><span></span><em></em>'
  link.children[0].textContent = name
  link.children[1].textContent = money(sar, currency.value)
  link.children[2].textContent = action
  return link
}

cards.forEach((card) => card.addEventListener('click', (event) => {
  event.preventDefault()
  const language = card.querySelector('h3').textContent
  const soon = 'soon' in card.dataset
  $('#sheet-title').textContent = language
  $('.sheet-glyph').innerHTML = card.querySelector('svg').outerHTML.replace('xMaxYMid', 'xMinYMid')
  $('.sheet-note').textContent = soon
    ? 'هذي اللغة تفتح قريب. الحجز بدون دفع، ونراسلك أول ما تجهز.'
    : 'الدورة جاهزة للاشتراك، والباقي ينزل قريب وحجزه بدون دفع.'
  const list = $('.items')
  list.textContent = ''
  list.appendChild(row('الدورة', 139, card.href, soon ? 'احجز' : 'اشترك', true))
  items.forEach((item) => list.appendChild(row(item.dataset.item, item.dataset.sar, reserve(item.dataset.item, language), 'احجز')))
  show('sheet')
}))

const inTikTok = /musical_ly|BytedanceWebview|ByteLocale|TikTok|trill/i.test(navigator.userAgent)

function select(text) {
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  area.style.cssText = 'position:fixed;top:0;opacity:0'
  document.body.appendChild(area)
  area.select()
  area.setSelectionRange(0, text.length)
  const done = document.execCommand('copy')
  area.remove()
  return done
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return select(text)
  }
}

$$('[data-copy]').forEach((button) => {
  const label = button.textContent
  button.addEventListener('click', async () => {
    const done = await copy($(button.dataset.copy).textContent)
    button.textContent = done ? 'انتسخ' : 'اضغط مطول وانسخ'
    setTimeout(() => { button.textContent = label }, 2200)
  })
})

function guide(href) {
  const text = decodeURIComponent(href.split('?text=')[1] || 'مرحبا، عندي سؤال عن الدورات')
  $('#ready').textContent = text
  $('#try').href = href
  if (opened) opened.hidden = true
  const back = opened ? opener : null
  const pushed = history.state && history.state.modal
  show('telegram', !pushed)
  if (back) opener = back
}

if (inTikTok) {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="https://t.me/"]')
    if (!link || link.id === 'try' || event.defaultPrevented) return
    event.preventDefault()
    guide(link.href)
  })
}

const composer = $('#composer')

function message() {
  const picked = (name) => composer.querySelector(`[name=${name}]:checked`).value
  const language = composer.language.value
  const start = language ? `مرحبا، أبي أتعلم اللغة ${language}.` : 'مرحبا، أبي أبدأ لغة جديدة ومحتار أي لغة أختار.'
  return `${start} مستواي: ${picked('level')}. هدفي: ${picked('goal')}.`
}

function showMessage() {
  const text = message()
  $('#message').textContent = text
  $('#send').href = chat(text)
}

composer.addEventListener('change', showMessage)
composer.addEventListener('submit', (event) => event.preventDefault())
showMessage()

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return
    entry.target.classList.add('seen')
    watcher.unobserve(entry.target)
  }), { threshold: 0.35 })
  grid.classList.add('waiting')
  cards.forEach((card) => watcher.observe(card))
}
