import { $, renderLayout, productCard, bindProductActions, withCatalog, emptyState } from '../ui.js'
import { getWishlist } from '../wishlist.js'
import { addToCart } from '../cart.js'
import { toast } from '../ui.js'

renderLayout('wishlist')

const root = $('[data-wishlist]')

withCatalog(root, ({ categories, products }) => {
  function render() {
    const ids = getWishlist()
    const items = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean)
    if (!items.length) {
      root.innerHTML = emptyState({
        icon: 'heart',
        title: 'قائمة المفضلة فارغة',
        text: 'اضغط على رمز القلب في أي منتج ليُحفظ هنا وتعود إليه لاحقًا.',
        action: { href: 'products.html', label: 'تصفّح المنتجات' },
      })
      return
    }
    root.innerHTML = `<div class="list-head">
        <p class="result-count">${items.length} منتج في المفضلة</p>
        <button type="button" class="btn btn-outline" data-all-to-cart>نقل الكل إلى السلة</button>
      </div>
      <div class="grid">${items.map((p) => productCard(p, categories)).join('')}</div>`
  }

  bindProductActions(root, products, { onWishChange: (_, added) => { if (!added) render() } })
  root.addEventListener('click', (e) => {
    if (!e.target.closest('[data-all-to-cart]')) return
    const ids = getWishlist()
    ids.forEach((id) => addToCart(id))
    toast(`أُضيف ${ids.length} منتج إلى السلة`, { link: { href: 'cart.html', label: 'عرض السلة' } })
  })
  render()
})
