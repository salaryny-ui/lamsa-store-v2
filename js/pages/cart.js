import { $, renderLayout, productThumb, withCatalog, emptyState, formatPrice, toast, ICONS, loadingBlock, summaryRows } from '../ui.js'
import { cartLines, calcTotals, setQty, removeFromCart, clearCart, applyCoupon, removeCoupon, MAX_QTY, SHIPPING, COUPONS } from '../cart.js'

renderLayout('cart')

const root = $('[data-cart]')

withCatalog(root, ({ products }) => {
  function render() {
    const lines = cartLines(products)
    if (!lines.length) {
      root.innerHTML = emptyState({
        title: 'سلة التسوق فارغة',
        text: 'لم تضف أي منتج بعد. تصفّح الإكسسوارات وأضف ما يعجبك.',
        action: { href: 'products.html', label: 'تسوّق الآن' },
      })
      return
    }

    const t = calcTotals(lines)
    const toFree = SHIPPING.freeFrom - t.subtotal
    root.innerHTML = `<div class="cart-layout">
      <ul class="cart-list">${lines.map(({ product: p, qty }) => `
        <li class="cart-item">
          <a href="product.html?id=${p.id}" tabindex="-1" aria-hidden="true">${productThumb(p)}</a>
          <div class="cart-item-info">
            <div class="cart-item-top">
              <h3><a href="product.html?id=${p.id}">${p.name}</a></h3>
              <button type="button" class="btn btn-text" data-remove="${p.id}" aria-label="حذف ${p.name} من السلة">${ICONS.trash}حذف</button>
            </div>
            <span class="unit-price">سعر القطعة: ${formatPrice(p.price)}</span>
            <div class="cart-item-bottom">
              <div class="qty" role="group" aria-label="كمية ${p.name}">
                <button type="button" data-qty="${p.id}" data-delta="1" aria-label="زيادة الكمية"${qty >= MAX_QTY ? ' disabled' : ''}>+</button>
                <output>${qty}</output>
                <button type="button" data-qty="${p.id}" data-delta="-1" aria-label="تقليل الكمية"${qty <= 1 ? ' disabled' : ''}>−</button>
              </div>
              <span class="line-total">${formatPrice(p.price * qty)}</span>
            </div>
          </div>
        </li>`).join('')}
      </ul>
      <aside class="summary" aria-labelledby="summary-title">
        <h2 id="summary-title">ملخص الطلب</h2>
        <p class="ship-note">${toFree > 0 ? `أضف منتجات بقيمة <b>${formatPrice(toFree)}</b> للحصول على شحن مجاني` : `${ICONS.check} طلبك مؤهّل للشحن المجاني`}</p>
        ${summaryRows(t)}
        ${t.couponNote ? `<p class="coupon-note">${t.couponNote}</p>` : ''}
        ${t.code
          ? `<div class="coupon-applied">${ICONS.tag}<span>الكوبون <b>${t.code}</b> مُطبّق</span><button type="button" class="btn btn-text" data-remove-coupon>إزالة</button></div>`
          : `<form class="coupon-form" data-coupon novalidate>
              <label for="coupon" class="sr-only">كوبون الخصم</label>
              <input id="coupon" name="coupon" class="input" placeholder="كوبون الخصم" dir="ltr" autocomplete="off">
              <button type="submit" class="btn btn-outline">تطبيق</button>
            </form>
            <p class="hint">جرّب: ${Object.keys(COUPONS).map((c) => `<code>${c}</code>`).join(' أو ')}</p>`}
        <a href="checkout.html" class="btn btn-primary">إتمام الطلب</a>
        <button type="button" class="btn btn-text btn-block" data-clear>إفراغ السلة</button>
      </aside>
    </div>`
  }

  root.addEventListener('click', (e) => {
    const t = e.target.closest('button')
    if (!t || t.type === 'submit') return
    if (t.dataset.qty) {
      const id = Number(t.dataset.qty)
      const line = cartLines(products).find((l) => l.id === id)
      setQty(id, line.qty + Number(t.dataset.delta))
    } else if (t.dataset.remove) {
      const p = products.find((x) => x.id === Number(t.dataset.remove))
      removeFromCart(p.id)
      toast(`تم حذف «${p.name}» من السلة`)
    } else if ('removeCoupon' in t.dataset) {
      removeCoupon()
      toast('تمت إزالة الكوبون')
    } else if ('clear' in t.dataset) {
      if (!confirm('هل تريد إفراغ السلة بالكامل؟')) return
      clearCart()
      toast('تم إفراغ السلة')
    } else return
    render()
  })

  root.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-coupon]')) return
    e.preventDefault()
    const input = e.target.elements.coupon
    const result = applyCoupon(input.value, calcTotals(cartLines(products)).subtotal)
    toast(result.message, { type: result.ok ? 'success' : 'error' })
    if (result.ok) render()
    else { input.setAttribute('aria-invalid', 'true'); input.focus() }
  })

  window.addEventListener('storage', (e) => { if (e.key?.startsWith('lamsa-')) render() })
  render()
}, loadingBlock('جارٍ تحميل السلة…'))
