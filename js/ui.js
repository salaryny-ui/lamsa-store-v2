import { getCatalog, findCategory } from './api.js'
import { addToCart, cartCount } from './cart.js'
import { getWishlist, isWished, toggleWishlist } from './wishlist.js'
import { currentUser, logout } from './auth.js'
import { KEYS } from './storage.js'

export const $ = (selector, root = document) => root.querySelector(selector)
export const formatPrice = (value) => `${value.toLocaleString('en-US')} ₪`

export function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
export const ICONS = {
  cart: svg('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>'),
  heart: svg('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  user: svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  menu: svg('<path d="M3 6h18M3 12h18M3 18h18"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  arrow: svg('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
  trash: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  alert: svg('<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'),
  tag: svg('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>'),
}

export function toast(message, { type = 'success', link } = {}) {
  let box = $('.toasts')
  if (!box) {
    box = document.createElement('div')
    box.className = 'toasts'
    box.setAttribute('role', 'status')
    box.setAttribute('aria-live', 'polite')
    document.body.append(box)
  }
  const el = document.createElement('div')
  el.className = `toast toast-${type}`
  el.innerHTML = type === 'error' ? ICONS.alert : ICONS.check
  el.append(document.createTextNode(message))
  if (link) {
    const a = document.createElement('a')
    a.href = link.href
    a.textContent = link.label
    el.append(a)
  }
  box.append(el)
  setTimeout(() => {
    el.classList.add('leaving')
    setTimeout(() => el.remove(), 200)
  }, 3500)
}

const NAV = [
  { href: 'index.html', label: 'الرئيسية', page: 'home' },
  { href: 'products.html', label: 'المنتجات', page: 'products' },
  { href: 'wishlist.html', label: 'المفضلة', page: 'wishlist' },
  { href: 'cart.html', label: 'السلة', page: 'cart' },
  { href: 'contact.html', label: 'تواصل معنا', page: 'contact' },
]
const ACTIVE = { product: 'products', checkout: 'cart' }

function accountHtml() {
  const user = currentUser()
  if (!user) return `<a href="login.html" class="btn btn-outline btn-sm">${ICONS.user}<span class="hide-sm">دخول</span></a>`
  return `<span class="hello"><span class="hide-sm">مرحبًا، </span><b>${escapeHtml(user.name.split(' ')[0])}</b></span>
    <button type="button" class="icon-btn" data-logout aria-label="تسجيل الخروج" title="تسجيل الخروج">${ICONS.logout}</button>`
}

function updateCounts() {
  const counts = { cart: cartCount(), wishlist: getWishlist().length }
  for (const [name, count] of Object.entries(counts)) {
    const badge = $(`[data-count-${name}]`)
    badge.textContent = count > 99 ? '99+' : count
    badge.hidden = count === 0
  }
  $('[data-cart-link]').setAttribute('aria-label', `سلة التسوق: ${counts.cart} قطعة`)
  $('[data-wish-link]').setAttribute('aria-label', `المفضلة: ${counts.wishlist} منتج`)
}

export function renderLayout(page) {
  const active = ACTIVE[page] ?? page
  const links = NAV.map((l) => `<li><a href="${l.href}"${l.page === active ? ' aria-current="page"' : ''}>${l.label}</a></li>`).join('')

  $('[data-header]').outerHTML = `
    <a href="#main" class="skip-link">تخطَّ إلى المحتوى</a>
    <header class="site-header">
      <div class="container header-row">
        <a href="index.html" class="brand">
          <img src="images/logo.svg" alt="" width="64" height="64">
          <span><span class="brand-name">لمسة</span><span class="brand-tag">إكسسوارات وساعات ونظارات</span></span>
        </a>
        <nav class="nav" id="main-nav" aria-label="القائمة الرئيسية"><ul>${links}</ul></nav>
        <div class="header-actions">
          <div class="account" data-account>${accountHtml()}</div>
          <a href="wishlist.html" class="icon-btn" data-wish-link>${ICONS.heart}<span class="count" data-count-wishlist hidden></span></a>
          <a href="cart.html" class="icon-btn" data-cart-link>${ICONS.cart}<span class="count" data-count-cart hidden></span></a>
          <button type="button" class="icon-btn menu-btn" aria-controls="main-nav" aria-expanded="false" aria-label="فتح القائمة">${ICONS.menu}</button>
        </div>
      </div>
    </header>`

  $('[data-footer]').outerHTML = `
    <footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-about">
          <img src="images/logo.svg" alt="" width="64" height="64" loading="lazy">
          <p>لمسة: منصة إكسسوارات مختارة بعناية — قلائد وأساور وخواتم وساعات ونظارات بجودة مضمونة وتوصيل سريع.</p>
        </div>
        <div><h3>روابط سريعة</h3><ul>${links}</ul></div>
        <div><h3>حسابي</h3><ul>
          <li><a href="login.html">تسجيل الدخول</a></li>
          <li><a href="register.html">إنشاء حساب</a></li>
          <li><a href="checkout.html">إتمام الطلب</a></li>
        </ul></div>
        <div><h3>تواصل معنا</h3><ul>
          <li><a href="tel:+970599000000" dir="ltr">+970 599 000 000</a></li>
          <li><a href="mailto:hello@lamsa.store">hello@lamsa.store</a></li>
          <li>غزة — فلسطين</li>
        </ul></div>
      </div>
      <p class="footer-copy">© ${new Date().getFullYear()} لمسة للإكسسوارات. جميع الحقوق محفوظة.</p>
    </footer>`

  const menuBtn = $('.menu-btn')
  menuBtn.addEventListener('click', () => {
    const open = $('#main-nav').classList.toggle('open')
    menuBtn.setAttribute('aria-expanded', String(open))
    menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة')
  })

  $('[data-account]').addEventListener('click', (e) => {
    if (!e.target.closest('[data-logout]')) return
    logout()
    toast('تم تسجيل الخروج بنجاح')
    if (document.body.dataset.auth === 'required') location.href = 'index.html'
    else $('[data-account]').innerHTML = accountHtml()
  })

  updateCounts()
  window.addEventListener('lamsa:change', updateCounts)
  window.addEventListener('storage', (e) => {
    if (!Object.values(KEYS).includes(e.key)) return
    updateCounts()
    $('[data-account]').innerHTML = accountHtml()
  })
}

export function productThumb(p, { eager = false } = {}) {
  return `<img class="thumb thumb-img" src="${p.image}" alt="${p.name}" width="800" height="600"${eager ? '' : ' loading="lazy"'}>`
}

export const wishButton = (p, extraClass = '') => {
  const on = isWished(p.id)
  return `<button type="button" class="wish-btn ${extraClass}" data-wish="${p.id}" aria-pressed="${on}" aria-label="${on ? 'إزالة' : 'إضافة'} ${p.name} ${on ? 'من' : 'إلى'} المفضلة">${ICONS.heart}</button>`
}

export function productCard(p, categories) {
  const category = findCategory(categories, p.category)
  return `<article class="card">
    <div class="card-media">
      <a href="product.html?id=${p.id}" tabindex="-1" aria-hidden="true">${productThumb(p)}</a>
      ${p.badge ? `<span class="chip chip-badge">${p.badge}</span>` : ''}
      ${wishButton(p)}
    </div>
    <div class="card-body">
      <span class="card-cat">${category?.name ?? ''}</span>
      <h3><a href="product.html?id=${p.id}" class="card-title">${p.name}</a></h3>
      <div class="card-foot">
        <span class="price">${formatPrice(p.price)}</span>
        <button type="button" class="btn btn-primary" data-add="${p.id}" aria-label="أضف ${p.name} إلى السلة">${ICONS.cart}أضف</button>
      </div>
    </div>
  </article>`
}

export function bindProductActions(container, products, { onWishChange } = {}) {
  container.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]')
    const wish = e.target.closest('[data-wish]')
    if (add) {
      const p = products.find((x) => x.id === Number(add.dataset.add))
      addToCart(p.id)
      toast(`تمت إضافة «${p.name}» إلى السلة`, { link: { href: 'cart.html', label: 'عرض السلة' } })
    }
    if (wish) {
      const p = products.find((x) => x.id === Number(wish.dataset.wish))
      const added = toggleWishlist(p.id)
      container.querySelectorAll(`[data-wish="${p.id}"]`).forEach((btn) => btn.replaceWith(htmlToNode(wishButton(p, btn.classList.contains('wish-inline') ? 'wish-inline' : ''))))
      toast(added ? `أُضيف «${p.name}» إلى المفضلة` : `أُزيل «${p.name}» من المفضلة`, added ? { link: { href: 'wishlist.html', label: 'عرض المفضلة' } } : {})
      onWishChange?.(p, added)
    }
  })
}

const htmlToNode = (html) => {
  const t = document.createElement('template')
  t.innerHTML = html.trim()
  return t.content.firstChild
}

export const loadingGrid = (count = 8) => `<div class="grid" aria-busy="true" aria-label="جارٍ تحميل المنتجات">${
  Array.from({ length: count }, () => '<div class="card skeleton"><div class="sk-media"></div><div class="card-body"><span class="sk-line"></span><span class="sk-line short"></span></div></div>').join('')
}</div>`

export const loadingBlock = (text = 'جارٍ التحميل…') => `<div class="state" aria-busy="true"><span class="spinner" aria-hidden="true"></span><p>${text}</p></div>`

export const errorState = (message) => `<div class="state state-error" role="alert">
  <span class="state-icon" aria-hidden="true">${ICONS.alert}</span>
  <h2>تعذّر تحميل البيانات</h2>
  <p>${escapeHtml(message)}</p>
  <button type="button" class="btn btn-primary" data-retry>إعادة المحاولة</button>
</div>`

export const emptyState = ({ title, text, action, icon = 'cart' }) => `<div class="empty">
  <span class="empty-icon pattern-light" aria-hidden="true">${ICONS[icon]}</span>
  <h2>${title}</h2>
  <p>${text}</p>
  ${action ? `<a href="${action.href}" class="btn btn-primary">${action.label}</a>` : ''}
</div>`

export async function withCatalog(container, render, loading = loadingGrid()) {
  container.innerHTML = loading
  try {
    const catalog = await getCatalog()
    render(catalog)
  } catch (error) {
    console.error(error)
    container.innerHTML = errorState(error.constructor === Error ? error.message : 'تحقّق من اتصالك بالإنترنت ثم أعد المحاولة.')
    $('[data-retry]', container).addEventListener('click', () => withCatalog(container, render, loading), { once: true })
  }
}

export const params = () => new URLSearchParams(location.search)

export function summaryRows(t) {
  return `<dl>
    <div><dt>المجموع (${t.count} قطعة)</dt><dd>${formatPrice(t.subtotal)}</dd></div>
    ${t.discount ? `<div class="discount"><dt>خصم الكوبون (${t.code})</dt><dd>− ${formatPrice(t.discount)}</dd></div>` : ''}
    <div><dt>الشحن</dt><dd>${t.shipping ? formatPrice(t.shipping) : 'مجاني'}</dd></div>
    <div class="total"><dt>الإجمالي</dt><dd>${formatPrice(t.total)}</dd></div>
  </dl>`
}
