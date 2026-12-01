"""Connect the Places Visited page to the Android journal, backup and globe."""
from pathlib import Path
import re
from shutil import copyfile

assets = Path('app/src/main/assets')
path = assets / 'index.html'
html = path.read_text(encoding='utf-8')


def replace(old, new, count=1):
    global html
    assert html.count(old) == count, (old[:160], html.count(old))
    html = html.replace(old, new)


replace('</head>', '<link rel="stylesheet" href="places.css"></head>')
replace('<script src="hotel-city-data.js"></script>',
        '<script src="hotel-city-data.js"></script><script src="places.js"></script>')
replace('<section id="mapScreen" class="screen">',
        Path('scripts/places.html').read_text(encoding='utf-8') + '<section id="mapScreen" class="screen">')
replace('function showTab(t){', """function showTab(t){
 $('placesScreen').classList.toggle('active',t==='places');
 if(t==='places'){renderPlaces();window.scrollTo(0,0);}
 """)
replace("['collage','collage2','collage3','list','hotels','map','end']",
        "['collage','collage2','collage3','list','hotels','places','map','end']")
replace("'listScreen','hotelScreen','mapScreen','endScreen'",
        "'listScreen','hotelScreen','placesScreen','mapScreen','endScreen'")
replace('#listScreen,#hotelScreen,#mapScreen,#endScreen',
        '#listScreen,#hotelScreen,#placesScreen,#mapScreen,#endScreen')
replace('data-book-action="add">＋ Add experience</button>',
        'data-book-action="add">＋ Add experience</button><button type="button" data-book-action="places">Places Visited</button>')
replace('const a=b.dataset.bookAction;',
        """const a=b.dataset.bookAction;
    if(a==='places'){showTab('places');return;}
    if(a==='add'&&current==='places'){openPlaceForm();return;}""")
replace("if(e.target.closest('button,a,input,select,textarea,label,form,[role=\"button\"],.card,",
        "if(e.target.closest('button,a,input,select,textarea,label,form,[role=\"button\"],.card,.place-card,")
replace('data-kind="hotel">📍 Hotels</button>',
        'data-kind="hotel">📍 Hotels</button><button type="button" class="mapCategory" data-kind="place">Places</button>')
replace('<span class="num">${i+1}</span>', '')
replace('<span class="num">${x._n}</span>', '')
for list_id, count_id in (('list','restaurantExperienceCount'), ('hotelList','hotelExperienceCount')):
    anchor = f'<div id="{list_id}" class="list"></div>'
    replace(anchor, anchor + f'<p id="{count_id}" class="experience-count" aria-live="polite"></p>')
replace("$('list').innerHTML=arr.length?",
        "renderExperienceCount('restaurantExperienceCount',arr.length,items.length);$('list').innerHTML=arr.length?")
replace("$('hotelList').innerHTML=arr.map(",
        "renderExperienceCount('hotelExperienceCount',arr.length,HOTELS.filter(hotelIsVisible).length);$('hotelList').innerHTML=arr.map(")
replace(
    '<textarea id="hotelNoteEditor" class="field" rows="4" placeholder="Add a memory…">${esc(hotelNotesValue(x))}</textarea>',
    '<p class="hotel-memory-note">${esc(hotelNotesValue(x) || \'No notes yet. Tap Edit to add one.\')}</p>',
)
replace('<button type="button" class="mini" onclick="saveHotelNote(${HOTELS.indexOf(x)})">Save memories</button>', '')
html, removed = re.subn(r'^window\.saveHotelNote=[^\n]+\n', '', html, flags=re.M)
assert removed == 1
replace("kind:'hotel',item:x}))];", "kind:'hotel',item:x})),...placeMapPoints()];")
replace("const hotelCountry=p.kind==='hotel'&&(p.item?.globeCountry||hotelCityInput(p.city).country);\n   if(hotelCountry)return hotelCountry;",
        """const locationCountry=p.kind!=='restaurant'&&(p.item?.globeCountry||hotelCityInput(p.city).country);
   if(locationCountry)return locationCountry;""")
replace("if(point.kind!=='hotel')continue;", "if(point.kind==='restaurant')continue;")
replace("p.kind==='hotel'?'📍':'📌'", "mapPlaceIcon(p)", count=3)
replace("restaurants:items,\n  hotelPhotos:", "restaurants:items,places:placeVisits,\n  hotelPhotos:")
replace("const oldItems=items,oldHotels=", "const oldPlaces=placeVisits;\n  const oldItems=items,oldHotels=")
replace("   items=data.restaurants;", """   if(Object.hasOwn(data,'places'))writePlaceVisits(parsePlaceVisits(data.places));
   items=data.restaurants;""")
replace("   items=oldItems;", "   placeVisits=oldPlaces;\n   items=oldItems;")
replace("render();renderHotels();renderFlatMap();toast('Backup restored');",
        "openPlaceId=null;render();renderHotels();renderPlaces();renderFlatMap();toast('Backup restored');")
replace("persist();render();renderHotels();", """initPlaces();
 document.querySelector('.mapCategory[data-kind="place"]').innerHTML=placeIcon('other')+' Places';
 persist();render();renderHotels();""")

# Share the hotel card rules at every existing breakpoint without changing JS selectors.
hotel_selectors = {'#hotelScreen': '#placesScreen', '#hotelList': '#placesList'}
html = re.sub(r'<style\b[^>]*>.*?</style>', lambda tag: re.sub(
    r'#hotel(?:Screen|List)\b',
    lambda selector: f':is({selector[0]},{hotel_selectors[selector[0]]})', tag[0]
), html, flags=re.S)

for name in ('places.js','places.css'):
    copyfile(Path('scripts') / name, assets / name)
path.write_text(html, encoding='utf-8')
print('PASS: Places Visited integrated with the book, filters, backups and globe')
