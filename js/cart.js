import { KEYS, read, write, remove } from './storage.js'

export const MAX_QTY = 99
export const SHIPPING = Object.freeze({ fee: 20, freeFrom: 300 })

export const COUPONS = Object.freeze({
  LAMSA10: { type: 'percent', value: 10, label: 'خصم 10% على الطلب' },
  WELCOME50: { type: 'fixed', value: 50, min: 200, label: 'خصم 50 ₪ للطلبات من 200 ₪' },
})

const clampQty = (qty) => Math.max(1, Math.min(Math.trunc(qty) || 1, MAX_QTY))

export function getCart() {
  const saved = read(KEYS.cart, [])
  return Array.isArray(saved)
    ? saved.filter((i) => Number.isInteger(i?.id) && Number.isInteger(i?.qty) && i.qty > 0)
        .map((i) => ({ id: i.id, qty: Math.min(i.qty, MAX_QTY) }))
    : []
}

export function addToCart(id, qty = 1) {
  const cart = getCart()
  const item = cart.find((i) => i.id === id)
  if (item) item.qty = clampQty(item.qty + qty)
  else cart.push({ id, qty: clampQty(qty) })
  write(KEYS.cart, cart)
}

export function setQty(id, qty) {
  write(KEYS.cart, getCart().map((i) => (i.id === id ? { ...i, qty: clampQty(qty) } : i)))
}

export const removeFromCart = (id) => write(KEYS.cart, getCart().filter((i) => i.id !== id))

export function clearCart() {
  remove(KEYS.cart)
  remove(KEYS.coupon)
}

export const cartCount = () => getCart().reduce((sum, i) => sum + i.qty, 0)

export const cartLines = (products) =>
  getCart()
    .map((item) => ({ ...item, product: products.find((p) => p.id === item.id) }))
    .filter((line) => line.product)

export const getCouponCode = () => read(KEYS.coupon, null)
export const removeCoupon = () => remove(KEYS.coupon)

export function applyCoupon(rawCode, subtotal) {
  const code = rawCode.trim().toUpperCase()
  const coupon = COUPONS[code]
  if (!code) return { ok: false, message: 'اكتب رمز الكوبون' }
  if (!coupon) return { ok: false, message: 'رمز الكوبون غير صحيح' }
  if (coupon.min && subtotal < coupon.min) {
    return { ok: false, message: `هذا الكوبون يتطلب طلبًا بقيمة ${coupon.min} ₪ على الأقل` }
  }
  write(KEYS.coupon, code)
  return { ok: true, message: `تم تطبيق الكوبون: ${coupon.label}` }
}

function discountFor(code, subtotal) {
  const coupon = COUPONS[code]
  if (!coupon) return { discount: 0, note: '' }
  if (coupon.min && subtotal < coupon.min) {
    return { discount: 0, note: `الكوبون ${code} يتطلب طلبًا بقيمة ${coupon.min} ₪` }
  }
  const discount = coupon.type === 'percent'
    ? Math.round((subtotal * coupon.value) / 100)
    : Math.min(coupon.value, subtotal)
  return { discount, note: '' }
}

export function calcTotals(lines) {
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.product.price, 0)
  const count = lines.reduce((sum, l) => sum + l.qty, 0)
  const code = getCouponCode()
  const { discount, note } = discountFor(code, subtotal)
  const shipping = subtotal === 0 || subtotal >= SHIPPING.freeFrom ? 0 : SHIPPING.fee
  return { count, subtotal, code, discount, couponNote: note, shipping, total: Math.max(0, subtotal - discount + shipping) }
}
