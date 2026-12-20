import { $, renderLayout, productCard, bindProductActions, withCatalog, emptyState, escapeHtml, params } from '../ui.js'
import { findCategory } from '../api.js'

renderLayout('products')

const SORTERS = {
  default: null,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name, 'ar'),
}

const normalize = (text) => text.toLowerCase()
  .replace(/[ً-ٟـ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .trim()

const grid = $('[data-grid]')

withCatalog(grid, ({ categories, products }) => {
  const query = params()
  const state = {
    q: query.get('q') ?? '',
    cat: findCategory(categories, query.get('cat')) ? query.get('cat') : 'all',
    sort: query.get('sort') in SORTERS ? query.get('sort') : 'default',
  }
  const input = $('[data-search]')
  const sortSelect = $('[data-sort]')
  const filters = $('[data-filters]')
  input.value = state.q
  sortSelect.value = state.sort

  filters.innerHTML = [{ id: 'all', name: 'الكل' }, ...categories]
    .map((c) => `<button type="button" class="filter" data-cat="${c.id}">${c.name}</button>`).join('')

  function render() {
    const q = normalize(state.q)
    const list = products.filter((p) => (state.cat === 'all' || p.category === state.cat) && normalize(p.name).includes(q))
    if (SORTERS[state.sort]) list.sort(SORTERS[state.sort])

    filters.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat)))
    $('[data-count]').textContent = `${list.length} منتج`
    grid.innerHTML = list.length
      ? `<div class="grid">${list.map((p) => productCard(p, categories)).join('')}</div>`
      : emptyState({
          icon: 'search',
          title: 'لا توجد نتائج',
          text: `لم نجد منتجات تطابق «${escapeHtml(state.q.trim())}»${state.cat !== 'all' ? ` في تصنيف ${findCategory(categories, state.cat).name}` : ''}. جرّب كلمة أخرى أو تصنيفًا مختلفًا.`,
        })

    const url = new URLSearchParams()
    if (state.q.trim()) url.set('q', state.q.trim())
    if (state.cat !== 'all') url.set('cat', state.cat)
    if (state.sort !== 'default') url.set('sort', state.sort)
    history.replaceState(null, '', url.size ? `?${url}` : location.pathname)
  }

  input.addEventListener('input', () => { state.q = input.value; render() })
  sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; render() })
  $('[data-search-form]').addEventListener('submit', (e) => e.preventDefault())
  filters.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]')
    if (btn) { state.cat = btn.dataset.cat; render() }
  })
  bindProductActions(grid, products)
  render()
})
