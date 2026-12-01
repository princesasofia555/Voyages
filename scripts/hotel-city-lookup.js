let hotelCountryAliases;

function hotelLocationKey(value) {
  return String(value || '').toLowerCase().normalize('NFKD')
    .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
}

function hotelCityOptions(key) {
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
  return {country, cityKeys: [...new Set([hotelLocationKey(parts.join(' ')), hotelLocationKey(parts[0])])]};
}

function memoriesHotelCoordinates(city, name, existing) {
  const sameDescription = otherCity => hotelLocationKey(otherCity) === hotelLocationKey(city);
  if (memoriesGeoValid(existing) && sameDescription(existing.city)) {
    return {lat: existing.lat, lon: existing.lon, globeCountry: existing.globeCountry || ''};
  }
  const {cityKeys, country} = hotelCityInput(city);
  const known = HOTELS.find(h => memoriesGeoValid(h) && sameDescription(h.city) &&
    hotelLocationKey(h.n) === hotelLocationKey(name));
  if (known) return {lat: known.lat, lon: known.lon, globeCountry: known.globeCountry || country || ''};
  if (hotelLocationKey(name).replace('boutiquehotel', 'hotel') === 'sorellhotelseefeld' &&
      cityKeys.some(key => key === 'zurich' || key === 'zuerich') && (!country || country === 'CH')) {
    return {...memoriesOfflineCoords('Zurich', 'Sorell Boutique-Hotel Seefeld'), globeCountry: 'CH'};
  }
  for (const key of cityKeys) {
    const options = hotelCityOptions(key);
    if (!options) continue;
    const countries = Object.keys(options);
    const code = country || (countries.length === 1 ? countries[0] : '');
    if (code && Object.hasOwn(options, code)) {
      const [lat, lon] = options[code];
      return {lat, lon, globeCountry: code};
    }
  }
  const knownCity = [...HOTELS, ...BASE, ...items].find(x => memoriesGeoValid(x) && sameDescription(x.city));
  return knownCity ? {lat: knownCity.lat, lon: knownCity.lon, globeCountry: knownCity.globeCountry || country || ''} : null;
}
