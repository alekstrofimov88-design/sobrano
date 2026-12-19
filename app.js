const venueList = [
  { id: 'garden', title: 'Оранжерея «Ива»', place: 'Сокольники', photo: 'garden.webp', capacity: 100, price: 72000, label: 'Оранжерея',
    types: ['party', 'wedding', 'business', 'graduation'],
    intro: 'Стеклянный зал, гирлянды и зелень. Подходит для ужина и торжества.',
    details: 'Пространство с центральной зоной для длинного стола и отдельной зоной для танцев. В базовую аренду входят четыре часа, столы и стулья.' },
  { id: 'loft', title: 'Лофт «Цех № 7»', place: 'Курская', photo: 'loft.webp', capacity: 75, price: 48000, label: 'Лофт',
    types: ['party', 'business', 'graduation', 'rehearsal'],
    intro: 'Высокие потолки, открытая планировка и место для сцены.',
    details: 'В лофте можно устроить выступление, презентацию или репетицию. В базовую аренду входят четыре часа, базовое освещение и мебель.' },
  { id: 'studio', title: 'Студия «Тёплый свет»', place: 'Таганская', photo: 'studio.webp', capacity: 35, price: 36000, label: 'Камерный зал',
    types: ['party', 'wedding', 'business', 'rehearsal'],
    intro: 'Светлый зал для семейного праздника, камерного ужина или встречи команды.',
    details: 'Небольшой зал с дневным светом и пространством для общего стола. В базовую аренду входят четыре часа, стол и стулья.' },
];

const serviceList = [
  { id: 'host', title: 'Ведущий', mark: '✦', price: 25000, description: 'Сценарий и ведение программы до 4 часов.' },
  { id: 'dj', title: 'Диджей и звук', mark: '♫', price: 18000, description: 'Музыка, колонки и микрофоны для программы.' },
  { id: 'photo', title: 'Фотограф', mark: '◉', price: 16000, description: 'До 3 часов репортажной съёмки.' },
  { id: 'food', title: 'Кейтеринг', mark: '♧', price: 2300, perGuest: true, description: 'Фуршетное меню с расчётом на каждого гостя.' },
  { id: 'decor', title: 'Оформление', mark: '◇', price: 22000, description: 'Декор столов и оформление зоны встречи гостей.' },
];

const planForm = document.querySelector('#plan-form');
const fields = planForm.elements;
const sort = document.querySelector('#sort');
const venueGrid = document.querySelector('#venue-grid');
const serviceGrid = document.querySelector('#service-grid');
const dialog = document.querySelector('#dialog');
const dialogContent = document.querySelector('#dialog-content');
const lastRequest = document.querySelector('#last-request');
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const displayDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const storageKey = 'sobrano-demo-request';
let plan;
let venueId = '';
const selected = new Set();
let saved;
let opener;
let toastTimer;

function localDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
}

function matches(venue, event) {
  return venue.capacity >= event.guests && (event.type === 'all' || venue.types.includes(event.type));
}

function eventLabel(event) {
  const type = [...fields.type.options].find(option => option.value === event.type)?.textContent;
  const date = displayDate.format(new Date(event.date + 'T12:00:00'));
  return `${type} · ${date} · ${event.guests} чел.`;
}

function updatePlan(scroll) {
  plan = { type: fields.type.value, date: fields.date.value, guests: Number(fields.guests.value) };
  const venue = venueList.find(item => item.id === venueId);
  if (venue && !matches(venue, plan)) {
    venueId = '';
    notify('Площадка убрана из сметы: она не подходит новым параметрам');
  }
  renderVenues();
  updateEstimate();
  if (scroll) {
    document.querySelector('#venues-title').focus({ preventScroll: true });
    document.querySelector('#venues').scrollIntoView();
  }
}

function renderVenues() {
  const options = venueList.filter(venue => matches(venue, plan));
  const order = {
    price: (a, b) => a.price - b.price,
    capacity: (a, b) => b.capacity - a.capacity,
  }[sort.value];
  if (order) options.sort(order);
  document.querySelector('#venue-status').textContent = eventLabel(plan);
  venueGrid.innerHTML = options.map(venue => `<article class="venue" aria-current="${venueId === venue.id}">
    <figure class="venue-photo"><img src="${venue.photo}" alt="${venue.label} ${venue.title.replace(/^[^«]*/, '')}" loading="lazy"><figcaption class="venue-tag">До ${venue.capacity} гостей</figcaption></figure>
    <div class="venue-info">
      <h3>${venue.title}</h3><p>${venue.place} · ${venue.label}</p><p>${venue.intro}</p>
      <div class="venue-bottom"><strong class="venue-price">${money.format(venue.price)} <span>/ 4 часа</span></strong>
        <button class="button button-outline" type="button" data-action="venue" data-id="${venue.id}" aria-label="Подробнее о площадке ${venue.title}">${venue.id === venueId ? 'В смете' : 'Подробнее'} ↗</button></div>
    </div>
  </article>`).join('') || '<p class="empty">На эту группу площадок в демокаталоге пока нет. Попробуй уменьшить число гостей или выбрать другой формат.</p>';
}

function renderServices() {
  serviceGrid.innerHTML = serviceList.map(service => `<article class="service">
    <h3><span class="service-icon" aria-hidden="true">${service.mark}</span>${service.title}</h3>
    <p>${service.description}</p>
    <label><span><input type="checkbox" value="${service.id}" aria-label="Добавить в смету: ${service.title}"> Добавить</span>
      <strong class="service-price">${money.format(service.price)}${service.perGuest ? ' / гость' : ''}</strong></label>
  </article>`).join('');
}

function getEstimate(event, venue, serviceIds) {
  const rows = venue ? [[venue.title + ' · 4 часа', venue.price]] : [];
  for (const service of serviceList) {
    if (!serviceIds.includes(service.id)) continue;
    const label = service.title + (service.perGuest ? ` · ${event.guests} чел.` : '');
    rows.push([label, service.price * (service.perGuest ? event.guests : 1)]);
  }
  return { rows, total: rows.reduce((amount, row) => amount + row[1], 0) };
}

function updateEstimate() {
  const venue = venueList.find(item => item.id === venueId);
  const { rows, total } = getEstimate(plan, venue, [...selected]);
  document.querySelector('#estimate-count').textContent = rows.length;
  document.querySelector('#total').textContent = money.format(total);
}

function openDialog(markup) {
  if (!dialog.open) opener = document.activeElement;
  dialogContent.innerHTML = markup;
  if (!dialog.open) dialog.showModal();
  dialogContent.querySelector('h2').focus();
}

function heading(title) {
  return `<h2 id="dialog-title" tabindex="-1">${title}</h2>`;
}

function showVenue(venue) {
  const chosen = venueId === venue.id;
  openDialog(`${heading(venue.title)}<p>${venue.place} · до ${venue.capacity} гостей · ${money.format(venue.price)} за 4 часа</p>
    <img class="detail-photo" src="${venue.photo}" alt="Интерьер площадки">
    <p>${venue.details}</p><div class="dialog-actions">
      <button class="button ${chosen ? 'button-outline' : 'button-primary'}" type="button" data-action="select-venue" data-id="${venue.id}">${chosen ? 'Убрать из сметы' : 'Добавить в смету'}</button>
    </div>`);
}

function showEstimate(event, id, serviceIds, isSaved = false) {
  const venue = venueList.find(item => item.id === id);
  const { rows, total } = getEstimate(event, venue, serviceIds);
  const list = rows.map(([title, amount]) => `<li><span>${title}</span><b>${money.format(amount)}</b></li>`).join('');
  const note = isSaved
    ? 'Это пробная заявка, сохранённая в браузере.'
    : venue ? 'Доступность площадки на выбранную дату в демоверсии условная.' : 'Чтобы оставить заявку, добавь площадку в смету.';
  openDialog(`${heading(isSaved ? 'Заявка сохранена' : 'Моя смета')}<p>${eventLabel(event)}</p>
    ${list ? '<ul class="estimate-list">' + list + '</ul>' : '<p>Здесь появятся выбранная площадка и услуги.</p>'}
    ${list ? `<div class="dialog-total"><span>Итого</span><strong>${money.format(total)}</strong></div>` : ''}
    <p>${note}</p><div class="dialog-actions">
      ${isSaved ? '<button class="button button-primary" type="button" data-action="close">Готово</button>' :
      `<button class="button button-primary" type="button" data-action="submit" ${venue ? '' : 'disabled'}>Сохранить пробную заявку</button>`}
    </div>`);
}

function loadRequest() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
    const event = value?.event;
    if (!event || ![...fields.type.options].some(option => option.value === event.type) ||
      typeof event.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(event.date) || !Number.isFinite(Date.parse(event.date)) ||
      !Number.isInteger(event.guests) || event.guests < 1 || !venueList.some(venue => venue.id === value.venue && matches(venue, event)) ||
      !Array.isArray(value.services)) return null;
    return value;
  } catch {
    return null;
  }
}

function saveRequest() {
  if (!venueId) return;
  saved = { event: { ...plan }, venue: venueId, services: [...selected] };
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
  lastRequest.hidden = false;
  showEstimate(saved.event, saved.venue, saved.services, true);
}

planForm.addEventListener('submit', event => { event.preventDefault(); updatePlan(true); });
sort.addEventListener('change', renderVenues);
serviceGrid.addEventListener('change', event => {
  const input = event.target;
  if (!input.matches('input[type="checkbox"]')) return;
  if (input.checked) selected.add(input.value);
  else selected.delete(input.value);
  updateEstimate();
});
const viewEstimate = () => showEstimate(plan, venueId, [...selected]);
document.querySelector('#show-estimate').addEventListener('click', viewEstimate);
document.querySelector('#open-order').addEventListener('click', viewEstimate);
lastRequest.addEventListener('click', () => showEstimate(saved.event, saved.venue, saved.services, true));
document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === 'venue') showVenue(venueList.find(venue => venue.id === id));
  if (action === 'select-venue') {
    venueId = venueId === id ? '' : id;
    renderVenues();
    updateEstimate();
    dialog.close();
    notify(venueId ? 'Площадка добавлена в смету' : 'Площадка убрана из сметы');
  }
  if (action === 'submit') saveRequest();
  if (action === 'close') dialog.close();
});
dialog.addEventListener('close', () => {
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  else document.querySelector('#show-estimate').focus({ preventScroll: true });
});
const today = new Date();
const sampleDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 14);
fields.date.min = localDate(today);
fields.date.value = localDate(sampleDate);
renderServices();
updatePlan(false);
saved = loadRequest();
lastRequest.hidden = !saved;
