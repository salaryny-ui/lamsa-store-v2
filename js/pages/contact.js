import { $, renderLayout, toast } from '../ui.js'
import { rules, bindForm, resetForm } from '../forms.js'
import { currentUser } from '../auth.js'

renderLayout('contact')

const form = $('[data-contact]')
const user = currentUser()
if (user) {
  form.elements.name.value = user.name
  form.elements.email.value = user.email
}

bindForm(form, {
  name: rules.name,
  email: rules.email,
  subject: rules.required('اختر موضوع الرسالة'),
  message: rules.minLength(10, 'اكتب رسالتك (10 أحرف على الأقل)'),
}, async (data) => {
  const name = data.name.trim()
  resetForm(form)
  const done = $('[data-success]')
  done.textContent = `شكرًا ${name}، وصلتنا رسالتك وسنرد عليك خلال يومي عمل.`
  done.hidden = false
  toast('تم إرسال رسالتك بنجاح')
})
