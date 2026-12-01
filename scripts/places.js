const placesStorageKey = 'voyages_places_v1';
const placeCategories = {
  castles: ['Castles', '<path fill="#e5a453" d="M3 27V12l4-4 4 4v4h10v-4l4-4 4 4v15z"/><path fill="#ffdb80" d="M11 27V9l5-5 5 5v18"/><path fill="#a64551" d="M14 27v-6a2 2 0 0 1 4 0v6"/><path d="M7 17v4m9-10v4m9 2v4"/><path fill="#b84158" d="M16 4V1l5 1.5z"/>'],
  shows: ['Shows', '<path fill="#ad405e" d="M15 12c5 1 10 0 14-2 1 11-2 16-7 18-4-1-7-4-8-10"/><path fill="#f8d9a6" d="M2 8c6 1 11 0 16-3 2 10 0 16-5 19C7 23 3 17 2 8z"/><path d="M6 13q1.6-2.5 3 0m3-1q1.6-2.5 3.4-.5M8.4 17.1q3 4 6.2-.7m5.2.5q1.8 1.6 3-.4m2.5.5q1.5 1 2.3-.8m-8 7.3q2.6-3 5-.1"/>'],
  museums: ['Museums', '<path fill="#c98a48" d="M3 5h26v22H3z"/><path fill="#82b8c1" d="M6 8h20v16H6z"/><circle fill="#ffe299" cx="21" cy="12.5" r="2.4"/><path fill="#5b8a69" d="m6 21 6.5-6.3 4.5 4.3 3.2-2.8L26 22v2H6z"/>'],
  landmarks: ['Landmarks', '<path fill="#829cb2" d="m2 12 14-8 14 8z"/><path fill="#d1b078" d="M5 24h22v3H5z"/><path fill="#e6c995" d="M7 12h4v12H7zm7 0h4v12h-4zm7 0h4v12h-4z"/><path d="M2 28h28"/>'],
  nature: ['Nature', '<path fill="#7f9c50" d="M16 20c-7 .7-11-2.9-11-9 6 0 11 3.1 11 9zm1-5c-1-6 3.7-10 11.2-10.4-.7 6-5.3 10.5-11.2 10.4zm-7.3 9c3.8-5.8 9.1-6.6 14.6-5.3-2.4 5-7.3 7.5-14.6 5.3z"/><path stroke="#d8ba66" d="M4 28c6-3.6 12-13.1 20-20"/>'],
  other: ['Other Places', '<path fill="#b87658" d="M16 29c-1.2-1.6-9-9.6-9-16a9 9 0 1 1 18 0c0 6.4-7.8 14.4-9 16z"/><circle fill="#ffdda7" cx="16" cy="13" r="3.2"/>'],
};
const placeAllIcon = '<circle fill="#83b3ba" cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5.8" ry="12"/><path d="M5 12h22M5 20h22"/>';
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
  const art = category === 'all' ? placeAllIcon : (placeCategories[category] || placeCategories.other)[1];
  return '<svg class="place-icon" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="#652c35" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' + art + '</svg>';
}

function updatePlaceButtons(parent, selected) {
  parent.querySelectorAll('button[data-place-category]').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.placeCategory === selected)));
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
    const location = [place.venue, enPlace(place.city)].filter(Boolean).map(esc).join(' · ');
    const photo = place.photo ? `<img alt="" src="${esc(place.photo)}" loading="lazy">` : icon;
    return `<article class="place-card" data-place-id="${id}">
      <button type="button" class="place-open" data-place-action="open" aria-expanded="${openPlaceId === place.id}">
        <span class="place-visual">${photo}</span>
        <span class="place-text"><strong class="place-name">${esc(place.name)}</strong><span class="place-location">${location}</span><span class="place-date">${esc(place.date)}</span></span>
        <span class="place-end" aria-hidden="true">${icon}<span>›</span></span>
      </button>
      ${openPlaceId === place.id ? `<div class="place-detail"><h3>My Memories</h3>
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
    `<button type="button" data-place-category="${key}" aria-pressed="false">${placeIcon(key)}<span>${label}</span></button>`
  ).join('');
  const categories = Object.entries(placeCategories).map(([id,[label]]) => [id,label]);
  $('placesFilters').innerHTML = buttons([['all','All'], ...categories.filter(([id])=>id!=='other')]);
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
