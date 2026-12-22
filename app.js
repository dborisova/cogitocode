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
let placement;
let track = () => {};
for (const trigger of document.querySelectorAll('[data-open]')) {
  trigger.addEventListener('click', () => {
    const origin = trigger.closest('header, section, .business').id;
    const kind = origin === 'business' ? 'partner' : 'demo';
    track(kind + '_click', origin);
    if (!pending) {
      placement = origin;
      heading.textContent = trigger.textContent;
      source = kind === 'partner' ? 'Партнёрство' : 'Демо';
      form.hidden = false;
      statusLine.replaceChildren();
      form.reset();
      email.setCustomValidity('');
    }
    modal.showModal();
    if (!pending) {
      email.focus();
      track(kind + '_open', placement);
    }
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
    track(placement === 'business' ? 'partner_success' : 'demo_success', placement);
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

// Keep the form independent of analytics, including when the tag is blocked.
const counterId = 115284336;
const preference = 'cogitocode.metrika.v1';
const notice = document.querySelector('#privacy');
const settings = document.querySelector('#privacy-settings');
let enabled = false;

function observeScreens() {
  const remaining = new Set(document.querySelectorAll('main > section, footer'));
  let frame;
  function check() {
    frame = null;
    if (document.hidden || modal.open) return;
    for (const section of remaining) {
      const {top, bottom, height} = section.getBoundingClientRect();
      const visible = Math.min(bottom, innerHeight) - Math.max(top, 0);
      // Tall sections can fill a phone screen without ever being fully visible.
      if (height && visible >= 0.4 * Math.min(height, innerHeight)) {
        track('screen_view', section.id);
        remaining.delete(section);
      }
    }
    if (!remaining.size) {
      for (const event of events) window.removeEventListener(event, schedule);
      modal.removeEventListener('close', schedule);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(check);
  }
  const events = ['scroll', 'resize', 'visibilitychange', 'load'];
  for (const event of events) window.addEventListener(event, schedule, {passive:true});
  modal.addEventListener('close', schedule);
  schedule();
}

function startMetrika() {
  if (enabled) return;
  enabled = true;
  // Yandex.Metrika loader, deferred until opt-in. No unconditional tracking pixel.
  (function(m,e,t,r,i,k,a){
    m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
    m[i].l=1*new Date();
    for (var j=0;j<e.scripts.length;j++) {if(e.scripts[j].src===r) return;}
    k=e.createElement(t);a=e.getElementsByTagName(t)[0];k.async=1;k.src=r;
    a.parentNode.insertBefore(k,a);
  })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js?id=' + counterId, 'ym');

  window.ym(counterId, 'init', {
    ssr:true, webvisor:true, clickmap:true, ecommerce:'dataLayer',
    referrer:document.referrer, url:location.href, accurateTrackBounce:true, trackLinks:true
  });
  // Only fixed section IDs are passed as parameters. Never read form values here.
  track = (event, position) => {
    try {
      if (event === 'screen_view') window.ym(counterId, 'params', {screen_view:position});
      else window.ym(counterId, 'reachGoal', event, {[event]:position});
    } catch { /* A tracking error must never change the result of a submission. */ }
  };
  observeScreens();
}

function choose(value) {
  try { localStorage.setItem(preference, value); } catch { /* Current page only. */ }
  notice.hidden = true;
  if (value === 'yes') startMetrika();
  else if (enabled) location.reload();
}

settings.hidden = false;
settings.onclick = () => {
  notice.hidden = false;
  document.querySelector(enabled ? '#accept' : '#decline').focus({preventScroll:true});
};
document.querySelector('#accept').onclick = () => choose('yes');
document.querySelector('#decline').onclick = () => choose('no');
let saved;
try { saved = localStorage.getItem(preference); } catch { /* Ask on every load. */ }
if (saved === 'yes') startMetrika();
else if (saved !== 'no') notice.hidden = false;
