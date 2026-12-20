import { $, renderLayout, withCatalog, emptyState, formatPrice, summaryRows, escapeHtml, toast, ICONS, loadingBlock } from '../ui.js'
import { cartLines, calcTotals, clearCart } from '../cart.js'
import { requireUser } from '../auth.js'
import { rules, bindForm, field } from '../forms.js'
import { KEYS, read, write } from '../storage.js'

const user = requireUser()
renderLayout('checkout')

const CITIES = ['غزة', 'خانيونس', 'رفح', 'دير البلح', 'النصيرات', 'جباليا', 'رام الله', 'نابلس', 'الخليل', 'بيت لحم', 'جنين']
const PAYMENTS = {
  cod: 'الدفع عند الاستلام',
  card: 'بطاقة ائتمان (تجريبي)',
  wallet: 'محفظة إلكترونية (تجريبي)',
}

const root = $('[data-checkout]')

if (user) withCatalog(root, ({ products }) => {
  const lines = cartLines(products)
  if (!lines.length) {
    root.innerHTML = emptyState({
      title: 'لا يوجد ما نُتمّه بعد',
      text: 'سلتك فارغة. أضف منتجات أولًا ثم عُد لإتمام الطلب.',
      action: { href: 'products.html', label: 'تسوّق الآن' },
    })
    return
  }
  const totals = calcTotals(lines)

  root.innerHTML = `<form class="checkout-layout" data-order novalidate>
    <div class="stack">
      <section class="form-card" aria-labelledby="s1">
        <h2 id="s1"><span class="step">1</span>بيانات العميل</h2>
        <div class="form-row">
          ${field({ id: 'name', label: 'الاسم الكامل', autocomplete: 'name', value: user.name })}
          ${field({ id: 'phone', label: 'رقم الجوال', type: 'tel', autocomplete: 'tel', dir: 'ltr', placeholder: '0599123456' })}
        </div>
        ${field({ id: 'email', label: 'البريد الإلكتروني', type: 'email', autocomplete: 'email', dir: 'ltr', value: user.email })}
      </section>

      <section class="form-card" aria-labelledby="s2">
        <h2 id="s2"><span class="step">2</span>عنوان التوصيل</h2>
        <div class="form-row">
          <div class="field">
            <label for="city">المدينة</label>
            <select id="city" name="city" class="input" aria-describedby="city-error">
              <option value="">اختر المدينة</option>${CITIES.map((c) => `<option>${c}</option>`).join('')}
            </select>
            <span class="error" id="city-error"></span>
          </div>
          ${field({ id: 'address', label: 'الحي والشارع وأقرب معلم', autocomplete: 'street-address' })}
        </div>
        <div class="field">
          <label for="notes">ملاحظات للتوصيل <span class="optional">(اختياري)</span></label>
          <textarea id="notes" name="notes" class="input" rows="2"></textarea>
        </div>
      </section>

      <section class="form-card" aria-labelledby="s3">
        <h2 id="s3"><span class="step">3</span>طريقة الدفع</h2>
        <p class="hint">خيارات تجريبية فقط — لن يتم خصم أي مبلغ.</p>
        <div class="pay-options" role="radiogroup" aria-labelledby="s3">
          ${Object.entries(PAYMENTS).map(([value, label], i) => `
            <label class="pay-option"><input type="radio" name="payment" value="${value}"${i === 0 ? ' checked' : ''}><span>${label}</span></label>`).join('')}
        </div>
        <fieldset class="card-fields" data-card-fields disabled hidden>
          <legend class="sr-only">بيانات البطاقة</legend>
          ${field({ id: 'cardNumber', label: 'رقم البطاقة', autocomplete: 'cc-number', dir: 'ltr', placeholder: '4242 4242 4242 4242' })}
          <div class="form-row">
            ${field({ id: 'cardExpiry', label: 'تاريخ الانتهاء', autocomplete: 'cc-exp', dir: 'ltr', placeholder: 'MM/YY' })}
            ${field({ id: 'cardCvv', label: 'CVV', autocomplete: 'cc-csc', dir: 'ltr', placeholder: '123' })}
          </div>
        </fieldset>
      </section>
    </div>

    <aside class="summary" aria-labelledby="review-title">
      <h2 id="review-title"><span class="step">4</span>مراجعة الطلب</h2>
      <ul class="review-list">${lines.map(({ product: p, qty }) => `
        <li><img src="${p.image}" alt="" width="56" height="56" loading="lazy"><span>${p.name}<small>${qty} × ${formatPrice(p.price)}</small></span><b>${formatPrice(qty * p.price)}</b></li>`).join('')}
      </ul>
      ${summaryRows(totals)}
      <p class="form-error" role="alert" data-form-error hidden></p>
      <button type="submit" class="btn btn-primary btn-block">${ICONS.check}تأكيد الطلب</button>
      <a href="cart.html" class="btn btn-text btn-block">تعديل السلة</a>
    </aside>
  </form>`

  const form = $('[data-order]')
  const cardFields = $('[data-card-fields]')
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'payment') return
    const isCard = e.target.value === 'card'
    cardFields.disabled = !isCard
    cardFields.hidden = !isCard
  })

  bindForm(form, {
    name: rules.name,
    phone: rules.phone,
    email: rules.email,
    city: rules.required('اختر المدينة'),
    address: rules.minLength(5, 'اكتب العنوان بالتفصيل'),
    cardNumber: rules.card,
    cardExpiry: rules.expiry,
    cardCvv: rules.cvv,
  }, async (data) => {
    const finalLines = cartLines(products)
    if (!finalLines.length) throw new Error('سلتك أصبحت فارغة، أضف منتجات أولًا')
    const finalTotals = calcTotals(finalLines)
    const order = {
      id: `LM-${Date.now().toString(36).toUpperCase()}`,
      user: user.email,
      date: new Date().toISOString(),
      items: finalLines.map(({ product: p, qty }) => ({ id: p.id, name: p.name, price: p.price, qty })),
      totals: finalTotals,
      customer: { name: data.name.trim(), phone: data.phone.trim(), email: data.email.trim(), city: data.city, address: data.address.trim(), notes: data.notes.trim() },
      payment: data.payment === 'card' ? `${PAYMENTS.card} تنتهي بـ ${data.cardNumber.replace(/\s/g, '').slice(-4)}` : PAYMENTS[data.payment],
    }
    write(KEYS.orders, [...read(KEYS.orders, []), order])
    clearCart()
    showSuccess(order)
  })
}, loadingBlock('جارٍ تجهيز الطلب…'))

function showSuccess(order) {
  $('[data-title]').textContent = 'تم تأكيد الطلب'
  root.innerHTML = `<div class="success" role="status">
    <span class="success-icon" aria-hidden="true">${ICONS.check}</span>
    <h2>شكرًا ${escapeHtml(order.customer.name.split(' ')[0])}، تم تأكيد طلبك بنجاح!</h2>
    <p>رقم الطلب: <b dir="ltr">${order.id}</b></p>
    <dl class="success-details">
      <div><dt>الإجمالي</dt><dd>${formatPrice(order.totals.total)}</dd></div>
      <div><dt>عدد القطع</dt><dd>${order.totals.count}</dd></div>
      <div><dt>طريقة الدفع</dt><dd>${order.payment}</dd></div>
      <div><dt>التوصيل إلى</dt><dd>${escapeHtml(`${order.customer.city} — ${order.customer.address}`)}</dd></div>
    </dl>
    <p class="hint">سنتواصل معك على الرقم <span dir="ltr">${escapeHtml(order.customer.phone)}</span> لتأكيد موعد التوصيل خلال 2–3 أيام عمل.</p>
    <a href="products.html" class="btn btn-primary">متابعة التسوق</a>
  </div>`
  toast('تم تأكيد طلبك بنجاح')
  window.scrollTo({ top: 0 })
}
