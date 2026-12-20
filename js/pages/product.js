import { $, renderLayout, productThumb, productCard, bindProductActions, withCatalog, emptyState, formatPrice, wishButton, toast, ICONS, params, loadingBlock } from '../ui.js'
import { findProduct, findCategory } from '../api.js'
import { addToCart, MAX_QTY } from '../cart.js'

renderLayout('product')

const root = $('[data-product]')

withCatalog(root, ({ categories, products }) => {
  const p = findProduct(products, params().get('id'))
  if (!p) {
    document.title = 'المنتج غير موجود | لمسة'
    root.innerHTML = emptyState({
      icon: 'search',
      title: 'المنتج غير موجود',
      text: 'ربما حُذف هذا المنتج أو أن الرابط غير صحيح.',
      action: { href: 'products.html', label: 'تصفّح المنتجات' },
    })
    $('[data-related-section]').remove()
    return
  }

  const cat = findCategory(categories, p.category)
  document.title = `${p.name} | لمسة`
  $('[data-crumb-current]').textContent = p.name
  $('[data-title]').textContent = p.name

  let qty = 1
  root.innerHTML = `<div class="detail">
    <div class="detail-media">${productThumb(p, { eager: true })}</div>
    <div class="stack">
      <a href="products.html?cat=${cat.id}" class="kicker">${cat.name}</a>
      <h2>${p.name}</h2>
      <p class="price">${formatPrice(p.price)}</p>
      <p class="detail-desc">${p.description}</p>
      <ul class="specs">
        <li><span>الخامة</span><strong>${p.material}</strong></li>
        <li><span>الضمان</span><strong>${p.warranty}</strong></li>
        <li><span>التصنيف</span><strong>${cat.name}</strong></li>
      </ul>
      <div class="buy-row">
        <div class="qty" role="group" aria-label="الكمية">
          <button type="button" data-step="1" aria-label="زيادة الكمية">+</button>
          <output data-qty aria-live="polite">1</output>
          <button type="button" data-step="-1" aria-label="تقليل الكمية" disabled>−</button>
        </div>
        <button type="button" class="btn btn-primary" data-buy>${ICONS.cart}أضف إلى السلة</button>
        ${wishButton(p, 'wish-inline')}
      </div>
      <a href="products.html" class="link-more">العودة إلى المنتجات ${ICONS.arrow}</a>
    </div>
  </div>`

  root.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]')
    if (step) {
      qty = Math.max(1, Math.min(qty + Number(step.dataset.step), MAX_QTY))
      $('[data-qty]').textContent = qty
      $('[data-step="-1"]').disabled = qty === 1
      $('[data-step="1"]').disabled = qty === MAX_QTY
    }
    if (e.target.closest('[data-buy]')) {
      addToCart(p.id, qty)
      toast(`تمت إضافة ${qty} × «${p.name}» إلى السلة`, { link: { href: 'cart.html', label: 'عرض السلة' } })
    }
  })
  bindProductActions(root, products)

  const related = products.filter((x) => x.category === p.category && x.id !== p.id)
  const fallback = products.filter((x) => x.category !== p.category && x.badge)
  const relatedGrid = $('[data-related]')
  relatedGrid.innerHTML = `<div class="grid">${[...related, ...fallback].slice(0, 4).map((x) => productCard(x, categories)).join('')}</div>`
  bindProductActions(relatedGrid, products)
}, loadingBlock('جارٍ تحميل المنتج…'))
