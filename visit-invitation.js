const translations = {
  ru: ['Хотите увидеть квартиру?', 'Запишем на просмотр в удобное для вас время.', 'Выбрать время', 'Закрыть приглашение'],
  kk: ['Пәтерді көргіңіз келе ме?', 'Өзіңізге ыңғайлы уақытта пәтер көруге жазылыңыз.', 'Уақытты таңдау', 'Шақыруды жабу'],
  en: ['Would you like a viewing?', 'Choose a convenient time to see the apartments.', 'Choose a time', 'Dismiss invitation'],
};
const sessionKey = 'towers-viewing-invitation-v1';
const modalSelector = '[role="dialog"]:not([aria-hidden="true"]), dialog[open], .world-header-tab[aria-expanded="true"]';

function startInvitation() {
  try { if (sessionStorage.getItem(sessionKey)) return; } catch {}
  let card;
  let timer;
  let elapsedFrom;
  let remaining = 15000;
  const listeners = new AbortController();
  const options = {signal: listeners.signal};
  function remember() {
    try { sessionStorage.setItem(sessionKey, 'seen'); } catch {}
  }
  function stop() {
    clearTimeout(timer);
    observer.disconnect();
    listeners.abort();
    card?.remove();
  }
  function dismiss() { remember(); stop(); }
  function updateCopy() {
    if (!card) return;
    const [title, detail, action, close] = translations[document.documentElement.lang] || translations.ru;
    card.querySelector('h2').textContent = title;
    card.querySelector('p').textContent = detail;
    card.querySelector('.visit-invite__cta').textContent = action + ' ↗';
    card.querySelector('.visit-invite__close').setAttribute('aria-label', close);
  }
  function show() {
    card = document.createElement('aside');
    card.className = 'visit-invite';
    card.setAttribute('aria-labelledby', 'visit-invite-title');
    card.innerHTML = '<button type="button" class="visit-invite__close">×</button><h2 id="visit-invite-title"></h2><p></p><button type="button" class="visit-invite__cta"></button>';
    updateCopy();
    card.querySelector('.visit-invite__close').onclick = dismiss;
    card.querySelector('.visit-invite__cta').onclick = () => {
      const button = document.querySelector('button.header-cta');
      if (!button) return;
      dismiss();
      button.dataset.invitation = 'viewing';
      try { button.click(); } finally { delete button.dataset.invitation; }
    };
    document.body.append(card);
    remember();
  }
  function sync() {
    if (document.querySelector('.booking-modal')) { dismiss(); return; }
    const ready = document.querySelector('[data-intro-state]:not([data-intro-state="waiting"])');
    const blocked = document.hidden || !ready || document.fullscreenElement || document.querySelector(modalSelector) ||
      document.activeElement?.matches('input, textarea, select, [contenteditable=true]');
    if (card) { card.hidden = Boolean(blocked); return; }
    if (blocked && elapsedFrom !== undefined) {
      remaining = Math.max(0, remaining - (performance.now() - elapsedFrom));
      clearTimeout(timer);
      elapsedFrom = undefined;
    } else if (!blocked && elapsedFrom === undefined) {
      elapsedFrom = performance.now();
      timer = setTimeout(() => { remaining = 0; elapsedFrom = undefined; if (!document.hidden && !document.querySelector(modalSelector)) show(); else sync(); }, remaining);
    }
  }
  const observer = new MutationObserver(records => {
    if (records.some(r => r.attributeName === 'lang')) updateCopy();
    if (records.some(r => r.type === 'attributes' || [...r.addedNodes,...r.removedNodes].some(n => n.nodeType === 1 && (n.matches(modalSelector + ',[data-intro-state],.booking-modal') || n.querySelector(modalSelector + ',[data-intro-state],.booking-modal'))))) sync();
  });
  observer.observe(document.documentElement, {subtree:true,childList:true,attributes:true,attributeFilter:['lang','data-intro-state','aria-expanded','open']});
  for (const event of ['visibilitychange','fullscreenchange','focusin','focusout']) document.addEventListener(event,sync,options);
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && card && !card.hidden) dismiss(); },options);
  sync();
}
startInvitation();
