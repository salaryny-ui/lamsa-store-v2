export const KEYS = Object.freeze({
  cart: 'lamsa-cart',
  wishlist: 'lamsa-wishlist',
  coupon: 'lamsa-coupon',
  users: 'lamsa-users',
  session: 'lamsa-session',
  orders: 'lamsa-orders',
})

export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new CustomEvent('lamsa:change', { detail: { key } }))
}

export function remove(key) {
  localStorage.removeItem(key)
  window.dispatchEvent(new CustomEvent('lamsa:change', { detail: { key } }))
}
