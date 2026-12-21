'use strict';
const endpoint = 'https://script.google.com/macros/s/AKfycbxN-gcwyEgrErWSmBfpzV1h_3muK4N-ki7mH3Z9xnmA2LN7eUJFRXJ8sIT23ls8oriy/exec';
const modal = document.querySelector('dialog');
const form = modal.querySelector('form');
const heading = document.querySelector('#title');
const statusLine = document.querySelector('#status');
const submit = form.querySelector('button');
const email = form.elements.email;
let pending = false;
let source;
for (const trigger of document.querySelectorAll('[data-open]')) {
  trigger.addEventListener('click', () => {
    if (!pending) {
      heading.textContent = trigger.textContent;
      source = trigger.closest('.business') ? 'Партнёрство' : 'Демо';
      form.hidden = false;
      statusLine.replaceChildren();
      form.reset();
      email.setCustomValidity('');
    }
    modal.showModal();
    if (!pending) email.focus();
  });
}
modal.querySelector('.close').onclick = () => modal.close();
modal.addEventListener('click', e => {
  const box = modal.getBoundingClientRect();
  if (e.target === modal && (e.clientX < box.left || e.clientX > box.right ||
      e.clientY < box.top || e.clientY > box.bottom)) modal.close();
});
email.addEventListener('input', () => email.setCustomValidity(''));
email.addEventListener('invalid', () => email.setCustomValidity('Введите адрес почты, например name@example.com'));
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (pending || form.elements.website.value) return;
  const address = email.value.trim().toLowerCase();
  if (!/^[a-z0-9_][a-z0-9._%+'-]{0,63}@[a-z0-9-]+(?:[.][a-z0-9-]+)+$/i.test(address)) {
    email.setCustomValidity('Введите адрес почты, например name@example.com');
    email.reportValidity();
    return;
  }
  pending = true;
  submit.disabled = true;
  email.readOnly = true;
  statusLine.textContent = 'Отправляем…';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST', body: new URLSearchParams({email:address,source}),
      credentials: 'omit', referrerPolicy:'no-referrer', signal: controller.signal
    });
    if (!response.ok || (await response.json()).ok !== true) throw new Error('Unconfirmed');
    heading.textContent = 'Заявка принята!';
    form.reset();
    form.hidden = true;
    statusLine.textContent = '';
    if (modal.open) modal.querySelector('.close').focus();
  } catch {
    statusLine.textContent = 'Не удалось подтвердить отправку. Попробуйте ещё раз через минуту.';
  } finally {
    clearTimeout(timer);
    pending = false;
    submit.disabled = false;
    email.readOnly = false;
  }
});
