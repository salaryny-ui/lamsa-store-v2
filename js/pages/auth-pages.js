import { $, renderLayout, toast } from '../ui.js'
import { login, register, currentUser, safeNext } from '../auth.js'
import { rules, bindForm } from '../forms.js'

const page = document.body.dataset.page
renderLayout(page)

const next = safeNext()
if (currentUser()) location.replace(next)

document.querySelectorAll('[data-keep-next]').forEach((a) => {
  const n = new URLSearchParams(location.search).get('next')
  if (n) a.setAttribute('href', `${a.getAttribute('href')}?next=${encodeURIComponent(n)}`)
})

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-toggle-password]')
  if (!btn) return
  const input = $(`#${btn.dataset.togglePassword}`)
  const show = input.type === 'password'
  input.type = show ? 'text' : 'password'
  btn.textContent = show ? 'إخفاء' : 'إظهار'
  btn.setAttribute('aria-pressed', String(show))
})

function goNext(message) {
  toast(message)
  setTimeout(() => location.assign(next), 700)
}

if (page === 'login') {
  bindForm($('[data-login]'), {
    email: rules.email,
    password: rules.required('اكتب كلمة المرور'),
  }, async (data) => {
    const user = await login(data)
    goNext(`أهلًا بعودتك يا ${user.name.split(' ')[0]}`)
  })
}

if (page === 'register') {
  bindForm($('[data-register]'), {
    name: rules.name,
    email: rules.email,
    password: rules.password,
    confirm: (v, form) => (v && v === form.elements.password.value ? '' : 'كلمتا المرور غير متطابقتين'),
    terms: (_, form) => (form.elements.terms.checked ? '' : 'يجب الموافقة على الشروط'),
  }, async (data) => {
    const user = await register(data)
    goNext(`تم إنشاء حسابك بنجاح، مرحبًا ${user.name.split(' ')[0]}`)
  })
}
