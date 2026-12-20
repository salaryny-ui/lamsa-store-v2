import offlineCatalog from '../data/products.json' with { type: 'json' }

const API_URL = 'data/products.json'
let catalogPromise = null

function validate(data) {
  if (!Array.isArray(data?.products) || !Array.isArray(data?.categories)) {
    throw new Error('وصلت بيانات غير صالحة من الخادم')
  }
  return data
}

async function fetchCatalog() {
  if (location.protocol === 'file:') return validate(offlineCatalog)
  const response = await fetch(API_URL)
  if (!response.ok) throw new Error(`تعذّر الاتصال بالخادم (رمز ${response.status})`)
  return validate(await response.json())
}

export function getCatalog() {
  catalogPromise ??= fetchCatalog().catch((error) => {
    catalogPromise = null
    throw error
  })
  return catalogPromise
}

export const findProduct = (products, id) => products.find((p) => p.id === Number(id))
export const findCategory = (categories, id) => categories.find((c) => c.id === id)
