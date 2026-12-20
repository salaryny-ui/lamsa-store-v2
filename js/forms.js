const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const rules = {
  required: (message) => (v) => (v.trim() ? '' : message),
  minLength: (n, message) => (v) => (v.trim().length >= n ? '' : message),
  name: (v) => (v.trim().length >= 3 ? '' : 'اكتب الاسم (3 أحرف على الأقل)'),
  email: (v) => (EMAIL.test(v.trim()) ? '' : 'اكتب بريدًا إلكترونيًا صحيحًا مثل name@mail.com'),
  phone: (v) => (/^(\+?97[02]|0)5\d{8}$/.test(v.replace(/[\s-]/g, '')) ? '' : 'اكتب رقم جوال صحيحًا مثل 0599123456'),
  password: (v) => (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v) ? '' : 'كلمة المرور: 8 أحرف على الأقل وتحتوي حرفًا إنجليزيًا ورقمًا'),
  card: (v) => {
    const digits = v.replace(/\s/g, '')
    if (!/^\d{16}$/.test(digits)) return 'رقم البطاقة 16 رقمًا'
    const sum = [...digits].reverse().reduce((s, d, i) => {
      let n = Number(d)
      if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2
      return s + n
    }, 0)
    return sum % 10 === 0 ? '' : 'رقم البطاقة غير صحيح'
  },
  expiry: (v) => {
    const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(v.trim())
    if (!m) return 'الصيغة MM/YY'
    const end = new Date(2000 + Number(m[2]), Number(m[1]))
    return end > new Date() ? '' : 'البطاقة منتهية'
  },
  cvv: (v) => (/^\d{3}$/.test(v.trim()) ? '' : '3 أرقام'),
}

export function bindForm(form, schema, onValid) {
  const errorBox = form.querySelector('[data-form-error]')

  function check(field) {
    const message = field.matches(':disabled') ? '' : schema[field.name](field.value, form)
    field.setAttribute('aria-invalid', String(Boolean(message)))
    const slot = form.querySelector(`#${field.id}-error`)
    if (slot) slot.textContent = message
    return !message
  }

  form.addEventListener('focusout', (e) => {
    if (schema[e.target.name] && e.target.value) check(e.target)
  })
  form.addEventListener('input', (e) => {
    if (schema[e.target.name] && e.target.getAttribute('aria-invalid') === 'true') check(e.target)
  })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (errorBox) errorBox.hidden = true
    const fields = Object.keys(schema).map((name) => form.elements[name]).filter(Boolean)
    const invalid = fields.filter((f) => !check(f))
    if (invalid.length) {
      invalid[0].focus()
      return
    }
    const submit = form.querySelector('[type="submit"]')
    submit.disabled = true
    try {
      await onValid(Object.fromEntries(new FormData(form)))
    } catch (error) {
      if (!errorBox) throw error
      errorBox.textContent = error.message
      errorBox.hidden = false
    } finally {
      submit.disabled = false
    }
  })
}

export function resetForm(form) {
  form.reset()
  form.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid'))
  form.querySelectorAll('.error').forEach((s) => { s.textContent = '' })
}

export const field = ({ id, label, type = 'text', autocomplete = '', dir = '', placeholder = '', value = '' }) => `
  <div class="field">
    <label for="${id}">${label}</label>
    <input id="${id}" name="${id}" type="${type}" class="input"${autocomplete ? ` autocomplete="${autocomplete}"` : ''}${dir ? ` dir="${dir}"` : ''}${placeholder ? ` placeholder="${placeholder}"` : ''} value="${String(value).replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`)}" aria-describedby="${id}-error">
    <span class="error" id="${id}-error"></span>
  </div>`
