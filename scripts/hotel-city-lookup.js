let hotelCountryAliases;

// GeoNames 7287511 (Vullierens) and 3022523 (Creully).
const localCityOptions = {
  vullierens: {CH: [46.57344, 6.48081]},
  creullysurseulles: {FR: [49.28478, -0.53976]},
  creullysurseullesnormandie: {FR: [49.28478, -0.53976]},
  creullysurseullesnormandy: {FR: [49.28478, -0.53976]},
};

const portugalIslands = [
  {id: 'PT-MA', name: 'Madeira', alias: /\b(?:madeira|madere)\b/i,
    lat: 32.6657, lon: -16.9255, bounds: [32.2, 33.3, -17.5, -15.9]},
  {id: 'PT-AC', name: 'Azores', alias: /\b(?:azores|acores)\b/i,
    lat: 37.7395, lon: -25.6687, bounds: [36.8, 40, -31.6, -24.5]},
];

function portugalIslandAt({lat, lon}) {
  return portugalIslands.find(({bounds: [south, north, west, east]}) =>
    lat>=south && lat<=north && lon>=west && lon<=east);
}

function hotelLocationKey(value) {
  return String(value || '').toLowerCase().normalize('NFKD')
    .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
}

function hotelCityOptions(key) {
  if (Object.hasOwn(localCityOptions, key)) return localCityOptions[key];
  const section = window.memoriesHotelCityData?.[1]?.[key.slice(0, 2)];
  if (!section) return null;
  const target = '\n' + key + '\t';
  const index = section.indexOf(target);
  if (index < 0) return null;
  const start = index + target.length;
  return JSON.parse(section.slice(start, section.indexOf('\n', start)));
}

function hotelCityInput(value) {
  const parts = String(value || '').trim().split(/\s*[,/]\s*/).filter(Boolean);
  if (!hotelCountryAliases) {
    hotelCountryAliases = new Map(Object.entries({
      uk: 'GB', england: 'GB', scotland: 'GB', wales: 'GB',
      usa: 'US', uae: 'AE', schweiz: 'CH',
    }));
    const languages = typeof Intl.DisplayNames === 'function'
      ? ['en', 'fr', 'pt', 'de', 'it', 'es'].map(lang => new Intl.DisplayNames(lang, {type: 'region'}))
      : [];
    for (const code of window.memoriesHotelCityData?.[0] || []) {
      hotelCountryAliases.set(code.toLowerCase(), code);
      for (const language of languages) {
        hotelCountryAliases.set(hotelLocationKey(language.of(code)), code);
      }
    }
  }
  let country = parts.length > 1 ? hotelCountryAliases.get(hotelLocationKey(parts.at(-1))) : '';
  if (country) {
    parts.pop();
  } else if (parts.length === 1 && !hotelCityOptions(hotelLocationKey(parts[0]))) {
    const words = parts[0].split(/\s+/);
    for (let index = 1; index < words.length; index++) {
      country = hotelCountryAliases.get(hotelLocationKey(words.slice(index).join(' ')));
      if (country) {
        parts[0] = words.slice(0, index).join(' ');
        break;
      }
    }
  }
  const text = parts.join(' ').normalize('NFD').replace(/\p{M}/gu, '');
  const island = (!country || country === 'PT') && portugalIslands.find(region => region.alias.test(text));
  const cityNames = island ? parts.map(part =>
    part.normalize('NFD').replace(/\p{M}/gu, '').replace(island.alias, '').trim()
  ) : parts;
  const cityKeys = [...new Set([cityNames.join(' '), cityNames.find(Boolean)].map(hotelLocationKey))];
  return {country: island ? 'PT' : country, cityKeys, island};
}

function hotelIslandNeedsLocation(hotel) {
  const {island} = hotelCityInput(hotel.city);
  return Boolean(island && (portugalIslandAt(hotel) !== island || hotel.globeCountry !== 'PT'));
}

function memoriesHotelCoordinates(city, name, existing) {
  const {cityKeys, country, island} = hotelCityInput(city);
  const sameDescription = otherCity => hotelLocationKey(otherCity) === hotelLocationKey(city);
  const matchesRegion = location => !island || portugalIslandAt(location) === island;
  if (memoriesGeoValid(existing) && sameDescription(existing.city) && matchesRegion(existing)) {
    return {lat: existing.lat, lon: existing.lon, globeCountry: island ? 'PT' : existing.globeCountry || ''};
  }
  const known = HOTELS.find(h => memoriesGeoValid(h) && sameDescription(h.city) && matchesRegion(h) &&
    hotelLocationKey(h.n) === hotelLocationKey(name));
  if (known) return {lat: known.lat, lon: known.lon, globeCountry: known.globeCountry || country || ''};
  if (hotelLocationKey(name).replace('boutiquehotel', 'hotel') === 'sorellhotelseefeld' &&
      cityKeys.some(key => key === 'zurich' || key === 'zuerich') && (!country || country === 'CH')) {
    return {...memoriesOfflineCoords('Zurich', 'Sorell Boutique-Hotel Seefeld'), globeCountry: 'CH'};
  }
  for (const key of cityKeys) {
    const options = hotelCityOptions(key);
    if (!options) continue;
    const countries = Object.keys(options).filter(code => code.length === 2);
    const code = country || (countries.length === 1 ? countries[0] : '');
    const coordinates = (island && options[island.id]) || (code && options[code]);
    if (coordinates) {
      const [lat, lon] = coordinates;
      if (matchesRegion({lat, lon})) return {lat, lon, globeCountry: code};
    }
  }
  const knownCity = [...HOTELS, ...BASE, ...items].find(x =>
    memoriesGeoValid(x) && sameDescription(x.city) && matchesRegion(x));
  if (knownCity) return {lat: knownCity.lat, lon: knownCity.lon, globeCountry: knownCity.globeCountry || country || ''};
  return island ? {lat: island.lat, lon: island.lon, globeCountry: 'PT'} : null;
}
