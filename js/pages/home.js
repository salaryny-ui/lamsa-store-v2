import { $, renderLayout, productCard, bindProductActions, withCatalog, loadingBlock } from '../ui.js'

renderLayout('home')

withCatalog($('[data-categories]'), ({ categories, products }) => {
  $('[data-categories]').innerHTML = categories.map((c) => {
    const count = products.filter((p) => p.category === c.id).length
    return `<a href="products.html?cat=${c.id}" class="cat-card">
      <span class="cat-icon" aria-hidden="true">${count}</span>
      <strong>${c.name}</strong><span>${c.note}</span>
    </a>`
  }).join('')
}, loadingBlock('جارٍ تحميل التصنيفات…'))

const featured = $('[data-featured]')
withCatalog(featured, ({ categories, products }) => {
  const picks = products.filter((p) => p.badge).slice(0, 8)
  featured.innerHTML = `<div class="grid">${picks.map((p) => productCard(p, categories)).join('')}</div>`
  bindProductActions(featured, products)
})
