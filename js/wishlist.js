import { KEYS, read, write } from './storage.js'

export function getWishlist() {
  const saved = read(KEYS.wishlist, [])
  return Array.isArray(saved) ? saved.filter(Number.isInteger) : []
}

export const isWished = (id) => getWishlist().includes(id)

export function toggleWishlist(id) {
  const list = getWishlist()
  const added = !list.includes(id)
  write(KEYS.wishlist, added ? [...list, id] : list.filter((x) => x !== id))
  return added
}
