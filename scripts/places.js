const placesStorageKey = 'voyages_places_v1';
const placeCategories = {
  castles: ['Castles', '<path d="M3 28h26M5 28V12h6v16m10 0V12h6v16M11 27V16h10m-7 12v-5a2 2 0 0 1 4 0v5M5 12l3-5 3 5m10 0 3-5 3 5M8 18v3m16-3v3M16 16V4m0 0h5l-1.5 2L21 8h-5"/>'],
  churches: ['Churches', '<path d="M3 28h26M6 28V17l10-5 10 5v11M12 15V9l4-5 4 5v6M16 4V1m-2 1.5h4M13 28v-6a3 3 0 0 1 6 0v6M9 20v3m14-3v3m-7-12v2"/>'],
  shows: ['Shows', '<path d="M4 7c5 1 10 0 14-2 0 9-2 14-7 17C6 20 4 15 4 7Zm12 15c1 3 3 5 6 6 5-3 7-8 7-16-3 1-6 1-9 .7M8 12l2 .7m3-.4 2-1.1m-6 5.5q3 2 5-1m8 3 2-.3m-4 6q2-2 4-.8"/>'],
  museums: ['Museums', '<path d="M3 5h26v22H3zM6 8h20v16H6zM6 22l7-7 5 5 3-3 5 4"/><circle cx="21" cy="12" r="1.5"/>'],
  landmarks: ['Landmarks', '<path d="M2 11h28L16 4 2 11zm3 4h22M4 26h24M2 29h28M7 15v11m3-11v11m5-11v11m3-11v11m5-11v11m3-11v11"/>'],
  nature: ['Nature', '<path d="M5 28C12 25 13 12 27 5M15 18C8 18 6 14 6 9c6 0 10 3 9 9zm3-5c0-6 4-9 10-10-.3 6-4 10-10 10zm-6 10c3-5 7-6 13-5-2 4-7 7-13 5z"/>'],
  other: ['Other Places', '<path d="M16 29c-2-2.5-8-9.3-8-15a8 8 0 1 1 16 0c0 5.7-6 12.5-8 15Z"/><circle cx="16" cy="14" r="3"/>'],
};
const placeAllIcon = '<circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5.8" ry="12"/><path d="M5 12h22M5 20h22"/>';
let placeVisits = [];
let placeFilter = 'all';
let openPlaceId = null;
let editingPlaceId = null;
let placeFormCategory = '';
let placeSaving = false;

function parsePlaceVisits(value) {
  const fields = ['id', 'name', 'category', 'city', 'venue', 'date', 'notes', 'photo'];
  if (!Array.isArray(value) || !value.every(place => place &&
      fields.every(key => typeof place[key] === 'string') &&
      place.id && place.name && Object.hasOwn(placeCategories, place.category) &&
      /^\d{2}\.\d{2}\.\d{4}$/.test(place.date) &&
      (!place.photo || /^data:image\//i.test(place.photo)))) throw Error('Invalid place visits');
  if (new Set(value.map(place => place.id)).size !== value.length) throw Error('Duplicate place visits');
  return value;
}
try {
  placeVisits = parsePlaceVisits(JSON.parse(localStorage.getItem(placesStorageKey) || '[]'));
} catch {}

function placeIcon(category) {
  const key = category === 'all' || Object.hasOwn(placeCategories, category) ? category : 'other';
  const art = key === 'all' ? placeAllIcon : placeCategories[key][1];
  return '<svg class="place-icon place-icon--'+key+'" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">' + art + '</svg>';
}

function updatePlaceButtons(parent, selected) {
  parent.querySelectorAll('button[data-place-category]').forEach(button => {
    const active = button.dataset.placeCategory === selected;
    button.classList.toggle('on', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function placeDateForInput(date) {
  return date.split('.').reverse().join('-');
}

function renderPlaces() {
  const query = $('placesSearch').value.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const filtered = placeVisits.filter(place =>
    (placeFilter === 'all' || place.category === placeFilter) &&
    [place.name, place.city, place.venue].join(' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().includes(query)
  ).sort((a,b) => placeDateForInput(b.date).localeCompare(placeDateForInput(a.date)));
  updatePlaceButtons($('placesFilters'), placeFilter);
  $('placesList').innerHTML = filtered.map(place => {
    const id = esc(place.id);
    const icon = placeIcon(place.category);
    const location = memoriesLocationTwoLines(place.city);
    const photo = place.photo ? `<img alt="" src="${esc(place.photo)}" loading="lazy">` : '<span class="visualMark"><small>Add a photo</small></span>';
    return `<article class="row place-card" data-place-id="${id}">
      <button type="button" class="rowBtn place-open" data-place-action="open" aria-expanded="${openPlaceId === place.id}">
        <span class="visual">${photo}</span>
        <span class="cardInfo">
          <span class="name">${esc(place.name)}</span>
          <span class="meta hotel-location memories-two-line-location">${place.venue ? `<span class="place-venue">${esc(place.venue)}</span>` : ''}${location}</span>
          <span class="hotel-visit-date"><span aria-hidden="true">🗓️</span> ${esc(place.date)}</span>
          <span class="hotel-plaque-wrap place-category-mark" aria-hidden="true">${icon}</span>
        </span>
        <span class="chev" aria-hidden="true">›</span>
      </button>
      ${openPlaceId === place.id ? `<div class="detail place-detail"><h3>My Memories</h3>
        <p>${esc(place.notes || 'No notes yet.')}</p>
        <div class="actions"><button type="button" class="mini" data-place-action="edit">Edit</button><button type="button" class="mini danger" data-place-action="delete">Delete</button></div>
      </div>` : ''}
    </article>`;
  }).join('') || `<p class="places-empty">${placeVisits.length ? 'No matching visits.' : 'Use + to add your first visit.'}</p>`;
}

function selectPlaceCategory(category) {
  placeFormCategory = category;
  updatePlaceButtons($('placeCategories'), category);
  $('placeNameLabel').textContent = category === 'shows' ? 'Show title' : 'Place name';
  $('placeVenueField').hidden = category !== 'shows';
}

function openPlaceForm(place) {
  if (placeSaving) return;
  $('placeForm').reset();
  editingPlaceId = place?.id || null;
  $('placeFormTitle').textContent = place ? 'Edit visit' : 'Add a place';
  $('placeName').value = place?.name || '';
  $('placeVenue').value = place?.venue || '';
  $('placeCity').value = place?.city || '';
  $('placeDate').value = place ? placeDateForInput(place.date) : '';
  $('placeNotes').value = place?.notes || '';
  selectPlaceCategory(place?.category || (placeFilter === 'all' ? '' : placeFilter));
  $('placeModal').classList.remove('hidden');
}

function closePlaceForm() {
  if (!placeSaving) $('placeModal').classList.add('hidden');
}

function writePlaceVisits(next) {
  localStorage.setItem(placesStorageKey, JSON.stringify(next));
  placeVisits = next;
}

function placeMapPoints() {
  return placeVisits.filter(memoriesGeoValid).map(place => ({
    name:place.name, city:place.city, date:place.date, kind:'place',
    lat:Number(place.lat), lon:Number(place.lon), item:place,
  }));
}

function mapPlaceIcon(point) {
  if (point.kind === 'place') return placeIcon(point.item.category);
  return point.kind === 'hotel' ? '📍' : '📌';
}

function initPlaces() {
  const buttons = (categories) => categories.map(([key, label]) =>
    `<button type="button" class="chip" data-place-category="${key}" aria-pressed="false">${placeIcon(key)}<span>${label}</span></button>`
  ).join('');
  const categories = Object.entries(placeCategories).map(([id,[label]]) => [id,label]);
  $('placesFilters').innerHTML = buttons([['all','All visits'], ...categories.filter(([id])=>id!=='other')]);
  $('placeCategories').innerHTML = buttons(categories);
  $('placesAdd').onclick = () => openPlaceForm();
  $('placesSearch').oninput = renderPlaces;
  $('placesFilters').onclick = event => {
    const button = event.target.closest('button[data-place-category]');
    if (button) {
      placeFilter = button.dataset.placeCategory;
      renderPlaces();
    }
  };
  $('placeCategories').onclick = event => {
    const button = event.target.closest('button[data-place-category]');
    if (button) selectPlaceCategory(button.dataset.placeCategory);
  };
  $('placeClose').onclick = closePlaceForm;
  $('placeModal').onclick = event => {
    if (event.target === $('placeModal')) closePlaceForm();
  };
  $('placesList').onclick = event => {
    const button = event.target.closest('button[data-place-action]');
    const card = button?.closest('[data-place-id]');
    if (!card) return;
    const place = placeVisits.find(visit => visit.id === card.dataset.placeId);
    if (!place) return;
    const action = button.dataset.placeAction;
    if (action === 'open') {
      openPlaceId = openPlaceId === place.id ? null : place.id;
      renderPlaces();
    } else if (action === 'edit') {
      openPlaceForm(place);
    } else if (action === 'delete' && confirm(`Delete the visit to ${place.name} (${place.date})?`)) {
      try {
        writePlaceVisits(placeVisits.filter(visit => visit.id !== place.id));
      } catch {
        alert('Unable to delete this visit.');
        return;
      }
      openPlaceId = null;
      renderPlaces();
      renderFlatMap();
      toast('Visit deleted');
    }
  };
  $('placeForm').onsubmit = async event => {
    event.preventDefault();
    if (placeSaving) return;
    const old = placeVisits.find(visit => visit.id === editingPlaceId);
    const name = $('placeName').value.trim();
    const city = $('placeCity').value.trim();
    const date = $('placeDate').value.split('-').reverse().join('.');
    if (!placeFormCategory || !name || !city || !/^\d{2}\.\d{2}\.\d{4}$/.test(date)) {
      toast('Choose a category and enter a name, city and date.');
      return;
    }
    const place = {
      id:old?.id || 'place-'+Date.now()+'-'+Math.random().toString(36).slice(2),
      name, city, date, category:placeFormCategory,
      venue:placeFormCategory === 'shows' ? $('placeVenue').value.trim() : '',
      notes:$('placeNotes').value.trim(), photo:old?.photo || '',
      ...(memoriesHotelCoordinates(city,name,old) || {lat:null,lon:null,globeCountry:''}),
    };
    placeSaving = true;
    $('placeSave').disabled = true;
    try {
      const photo = $('placePhoto').files[0];
      if (photo) place.photo = await imageToDataURL(photo) || place.photo;
      writePlaceVisits(old ? placeVisits.map(visit => visit.id === old.id ? place : visit) : [...placeVisits,place]);
    } catch {
      toast('Could not save the visit. Check the photo or available storage.');
      return;
    } finally {
      placeSaving = false;
      $('placeSave').disabled = false;
    }
    closePlaceForm();
    if (placeFilter !== 'all' && placeFilter !== place.category) placeFilter = 'all';
    $('placesSearch').value = '';
    openPlaceId = place.id;
    renderPlaces();
    renderFlatMap();
    toast(memoriesGeoValid(place) ? 'Visit saved' : 'Visit saved. Check City / Country to show it on the globe.');
  };
}
