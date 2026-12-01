const placesStorageKey = 'voyages_places_v1';
const placeCategories = {
  castles: 'Castles',
  churches: 'Churches',
  shows: 'Shows',
  ball: 'Ball',
  candlelight: 'Candlelight',
  museums: 'Museums',
  landmarks: 'Landmarks',
  nature: 'Gardens',
  other: 'Other Places',
};
const placeAllIcon = '<circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5.8" ry="12"/><path d="M5 12h22M5 20h22"/>';
const placeOtherIcon = '<path d="M16 29c-2-2.5-8-9.3-8-15a8 8 0 1 1 16 0c0 5.7-6 12.5-8 15Z"/><circle cx="16" cy="14" r="3"/>';
let placeVisits = [];
let placeFilter = 'all';
let openPlaceId = null;
let editingPlaceId = null;
let placeSaving = false;
let placeCategoryOrder = [];

function parsePlaceVisits(value) {
  const fields = ['id', 'name', 'city', 'venue', 'date', 'notes', 'photo'];
  if (!Array.isArray(value) || !value.every(place => place &&
      fields.every(key => typeof place[key] === 'string') &&
      place.id && place.name &&
      /^\d{2}\.\d{2}\.\d{4}$/.test(place.date) &&
      (!place.photo || /^data:image\//i.test(place.photo)))) throw Error('Invalid place visits');
  if (new Set(value.map(place => place.id)).size !== value.length) throw Error('Duplicate place visits');
  return value.map(place => {
    const categories = place.categories ?? [place.category];
    if (!Array.isArray(categories) || !categories.length ||
        !categories.every(category => typeof category === 'string' && Object.hasOwn(placeCategories, category))) {
      throw Error('Invalid place categories');
    }
    return {...place, category:categories[0], categories:[...new Set(categories)]};
  });
}
try {
  placeVisits = parsePlaceVisits(JSON.parse(localStorage.getItem(placesStorageKey) || '[]'));
} catch {}

function placeIcon(category) {
  const key = category === 'all' || Object.hasOwn(placeCategories, category) ? category : 'other';
  if (key !== 'all' && key !== 'other') {
    return '<img class="place-icon place-illustration place-icon--'+key+'" aria-hidden="true" alt="" src="places-icons/'+key+'.webp">';
  }
  const art = key === 'all' ? placeAllIcon : placeOtherIcon;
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

function renderExperienceCount(id, visible, total) {
  const count = visible === total ? String(total) : `${visible} of ${total}`;
  $(id).textContent = `${count} ${total === 1 ? 'experience' : 'experiences'}`;
}

function renderPlaces() {
  const query = $('placesSearch').value.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const filtered = placeVisits.filter(place =>
    (placeFilter === 'all' || place.categories.includes(placeFilter)) &&
    [place.name, place.city, place.venue].join(' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().includes(query)
  ).sort((a,b) => placeDateForInput(b.date).localeCompare(placeDateForInput(a.date)));
  updatePlaceButtons($('placesFilters'), placeFilter);
  $('placesList').innerHTML = filtered.map(place => {
    const id = esc(place.id);
    const icons = place.categories.map(placeIcon).join('');
    const iconLayout = place.categories.length === 1 ? 'one-icon' : place.categories.length === 2 ? 'two-icons' : 'many-icons';
    const location = memoriesLocationTwoLines(place.city);
    const photo = place.photo ? `<img alt="" src="${esc(place.photo)}" loading="lazy">` : '<span class="visualMark"><small>Add a photo</small></span>';
    return `<article class="row place-card" data-place-id="${id}">
      <button type="button" class="rowBtn place-open ${iconLayout}" data-place-action="open" aria-expanded="${openPlaceId === place.id}">
        <span class="visual">${photo}</span>
        <span class="cardInfo">
          <span class="place-card-text">
            <span class="name">${esc(place.name)}</span>
            <span class="meta hotel-location memories-two-line-location">${place.venue ? `<span class="place-venue">${esc(place.venue)}</span>` : ''}${location}</span>
          </span>
          <span class="place-card-footer">
            <span class="hotel-visit-date"><span aria-hidden="true">🗓️</span> ${esc(place.date)}</span>
            <span class="place-category-icons" aria-hidden="true">${icons}</span>
          </span>
        </span>
        <span class="chev" aria-hidden="true">›</span>
      </button>
      ${openPlaceId === place.id ? `<div class="detail place-detail"><h3>My Memories</h3>
        <div class="place-category-labels">${place.categories.map(category => placeCategories[category]).join(' · ')}</div>
        <p>${esc(place.notes || 'No notes yet.')}</p>
        <div class="actions"><button type="button" class="mini" data-place-action="edit">Edit</button><button type="button" class="mini danger" data-place-action="delete">Delete</button></div>
      </div>` : ''}
    </article>`;
  }).join('') || `<p class="places-empty">${placeVisits.length ? 'No matching visits.' : 'Use Add experience in the tools menu to add your first visit.'}</p>`;
  renderExperienceCount('placesExperienceCount', filtered.length, placeVisits.length);
}

function selectedPlaceCategories() {
  const checked = new Set([...$('placeCategories').querySelectorAll('input:checked')].map(input => input.value));
  return [...placeCategoryOrder.filter(category => checked.delete(category)), ...checked];
}

function updatePlaceFormCategories() {
  const selected = selectedPlaceCategories();
  $('placeCategorySummary').textContent = selected.map(category => placeCategories[category]).join(', ') || 'Choose categories';
  const isEvent = selected.some(category => ['shows','ball','candlelight'].includes(category));
  $('placeNameLabel').textContent = isEvent ? 'Event title' : 'Place name';
  $('placeVenueField').hidden = !isEvent;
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
  const categories = place?.categories || [placeFilter];
  placeCategoryOrder = categories;
  $('placeCategories').querySelectorAll('input').forEach(input => {
    input.checked = categories.includes(input.value);
  });
  $('placeCategoryMenu').open = false;
  updatePlaceFormCategories();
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
  placeVisits.forEach(place => {
    if (memoriesGeoValid(place)) return;
    const location = memoriesHotelCoordinates(place.city, place.name);
    if (location) Object.assign(place, location);
  });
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
  const categories = Object.entries(placeCategories);
  $('placesFilters').innerHTML = buttons([['all','All visits'], ...categories]);
  $('placeCategories').innerHTML = categories.map(([id,label]) =>
    `<label><input type="checkbox" value="${id}">${placeIcon(id)}<span>${label}</span></label>`
  ).join('');
  $('placeCategories').onchange = () => {
    placeCategoryOrder = selectedPlaceCategories();
    updatePlaceFormCategories();
  };
  $('placesSearch').oninput = renderPlaces;
  $('placesFilters').onclick = event => {
    const button = event.target.closest('button[data-place-category]');
    if (button) {
      placeFilter = button.dataset.placeCategory;
      renderPlaces();
    }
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
    const categories = selectedPlaceCategories();
    if (!categories.length || !name || !city || !/^\d{2}\.\d{2}\.\d{4}$/.test(date)) {
      toast('Choose a category and enter a name, city and date.');
      return;
    }
    const place = {
      id:old?.id || 'place-'+Date.now()+'-'+Math.random().toString(36).slice(2),
      name, city, date, category:categories[0], categories,
      venue:$('placeVenueField').hidden ? '' : $('placeVenue').value.trim(),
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
    if (placeFilter !== 'all' && !place.categories.includes(placeFilter)) placeFilter = 'all';
    $('placesSearch').value = '';
    openPlaceId = place.id;
    renderPlaces();
    renderFlatMap();
    toast(memoriesGeoValid(place) ? 'Visit saved' : 'Visit saved. Check City / Country to show it on the globe.');
  };
}
