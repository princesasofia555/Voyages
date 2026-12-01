"""Build the offline hotel city lookup from GeoNames cities500.zip (CC BY 4.0)."""
import io
import json
from pathlib import Path
import re
import sys
import unicodedata
from zipfile import ZipFile


def city_key(text):
    folded = ''.join(c for c in unicodedata.normalize('NFKD', text.lower())
                     if not unicodedata.combining(c))
    return ''.join(c for c in folded if c.isalnum())


cities = {}
countries = set()
with ZipFile(sys.argv[1]) as archive, archive.open('cities500.txt') as data:
    for line in io.TextIOWrapper(data, encoding='utf-8'):
        fields = line.rstrip('\n').split('\t')
        _, name, ascii_name, aliases, lat, lon, _, feature, country = fields[:9]
        if not re.fullmatch('[A-Z]{2}', country):
            continue
        countries.add(country)
        # GeoNames admin1 codes for the Portuguese autonomous regions.
        region = {'10': 'PT-MA', '23': 'PT-AC'}.get(fields[10]) if country == 'PT' else None
        location_codes = (country, region) if region else (country,)
        coordinates = [round(float(lat), 4), round(float(lon), 4)]
        population = int(fields[14])
        primary = {city_key(name), city_key(ascii_name)} - {''}
        alternative = {key for alias in aliases.split(',')
                       if not alias.isupper() and len(key := city_key(alias)) >= 4
                       and key.isascii()}
        for key in primary | alternative:
            # Prefer an official name, then an active place, then the largest match.
            rank = (key in primary, feature not in {'PPLH', 'PPLQ', 'PPLW'}, population)
            locations = cities.setdefault(key, {})
            for code in location_codes:
                if code not in locations or rank > locations[code][0]:
                    locations[code] = (rank, coordinates)

assert len(cities) > 100_000 and len(countries) > 200
sections = {}
for name, locations in sorted(cities.items()):
    coords = {country: value for country, (_, value) in sorted(locations.items())}
    sections.setdefault(name[:2], ['']).append(name + '\t' + json.dumps(coords, separators=(',', ':')))
index = {prefix: '\n'.join(rows) + '\n' for prefix, rows in sections.items()}
path = Path('app/src/main/assets/hotel-city-data.js')
path.write_text(
    '// City names and rounded coordinates derived from GeoNames, https://www.geonames.org/\n'
    '// CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n'
    'window.memoriesHotelCityData='
    + json.dumps([sorted(countries), index], separators=(',', ':'), ensure_ascii=False) + ';\n',
    encoding='utf-8',
)
print(f'Bundled {len(cities):,} city names and aliases across {len(countries)} countries and territories.')
