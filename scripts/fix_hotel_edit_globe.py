"""Add hotel editing and place stays on the globe using an offline city index."""
from pathlib import Path

path = Path("app/src/main/assets/index.html")
html = path.read_text(encoding="utf-8")


def replace(old, new):
    global html
    assert html.count(old) == 1, old[:120]
    html = html.replace(old, new, 1)


replace(
    "function hotelLegacyNoteKey(h)",
    """const hotelEditsKey='voyages_hotel_edits_v1';
let hotelEdits={};
try{hotelEdits=JSON.parse(localStorage.getItem(hotelEditsKey)||'{}')||{}}catch{}
// Keep stable hotel slots because older backups and photos refer to their indices.
const hotelDeletionsKey='voyages_deleted_hotel_uids_v1';
function hotelDeletionSet(value){
 return new Set(Array.isArray(value)?value.filter(id=>typeof id==='string'):[]);
}
let deletedHotels=new Set();
try{deletedHotels=hotelDeletionSet(JSON.parse(localStorage.getItem(hotelDeletionsKey)))}catch{}
function hotelIsVisible(h){return !deletedHotels.has(h._uid);}
window.deleteHotel=index=>{
 const hotel=HOTELS[index];
 if(!hotel||!hotelIsVisible(hotel))return;
 if(!confirm(`Delete the stay at ${hotel.n} (${hotel.dates||hotel.date})?`))return;
 const next=new Set(deletedHotels).add(hotel._uid);
 try{localStorage.setItem(hotelDeletionsKey,JSON.stringify([...next]));}
 catch{alert('Unable to delete this hotel stay.');return;}
 deletedHotels=next;
 if(openHotelId===index)openHotelId=null;
 renderHotels();
 renderFlatMap();
 toast('Hotel stay deleted');
};
let hotelEditIndex=null;
function hotelNotesValue(h){
 const legacy=h._legacyNoteKey||hotelLegacyNoteKey(h);
 return localStorage.getItem(hotelNoteKey(h))??localStorage.getItem(legacy)??h.notes??'';
}
function applyHotelEdits(){
 for(const h of HOTELS)if(!h._custom && Object.hasOwn(hotelEdits,h._uid)){
  Object.assign(h,hotelEdits[h._uid]);
 }
}
applyHotelEdits();
function hotelLegacyNoteKey(h)""",
)
replace(
    "x.notes||localStorage.getItem(hotelNoteKey(x))||localStorage.getItem(hotelLegacyNoteKey(x))||''",
    "hotelNotesValue(x)",
)
replace(
    "Save memories</button></div></div>",
    """Save memories</button><button type="button" class="mini" onclick="editHotel(${HOTELS.indexOf(x)})">Edit</button><button type="button" class="mini danger" onclick="deleteHotel(${HOTELS.indexOf(x)})">Delete</button></div></div>""",
)
replace('let arr=[...HOTELS].sort(', 'let arr=HOTELS.filter(hotelIsVisible).sort(')
assert html.count('...HOTELS.filter(x=>Number.isFinite(')==2
html=html.replace('...HOTELS.filter(x=>Number.isFinite(', '...HOTELS.filter(x=>hotelIsVisible(x)&&Number.isFinite(')
replace(
    '<label><span class="label">Month *</span><select id="newHotelMonth"',
    '''<label><span class="label">Arrival date (optional)</span><input id="newHotelArrival" type="date" min="1900-01-01" max="2100-12-31" class="field" style="color-scheme:dark"></label>
<label><span class="label">Departure date (optional)</span><input id="newHotelDeparture" type="date" min="1900-01-01" max="2100-12-31" class="field" style="color-scheme:dark"></label>
<label><span class="label">Month</span><select id="newHotelMonth"''',
)
replace(
    '<span class="label">Year *</span><input id="newHotelYear"',
    '<span class="label">Year</span><input id="newHotelYear"',
)
replace(
    '<option value="5">★★★★★ 5 stars</option></select></label><label class="full"><span class="label">Hotel photo',
    '''<option value="5">★★★★★ 5 stars</option><option value="swiss-lodge">Swiss Lodge</option></select></label>
<label class="full"><span class="label">Hotel photo''',
)
replace(
    "if(editId)return;setExperienceKind(b.dataset.kind)",
    "if(editId||hotelEditIndex!==null)return;setExperienceKind(b.dataset.kind)",
)
replace(
    "$('newHotelMonth').required=kind==='hotel';$('newHotelYear').required=kind==='hotel';",
    "syncHotelDateFields();",
)
replace(
    "function openForm(x=null){setExperienceKind('restaurant');",
    """function hotelStayDates(h){
 // Whitepod's original date range was stored as a display label.
 const legacyWhitepod=h?.dates==='13–14 décembre 2023' && h.date==='12.2023';
 return {
  arrival:h?.arrivalDate??(legacyWhitepod?'2023-12-13':''),
  departure:h?.departureDate??(legacyWhitepod?'2023-12-14':''),
 };
}
function syncHotelDateFields(){
 const hotel=experienceKind==='hotel';
 const arrivalField=$('newHotelArrival');
 const arrival=arrivalField.value;
 arrivalField.disabled=!hotel;
 $('newHotelDeparture').disabled=!hotel;
 const month=$('newHotelMonth'),year=$('newHotelYear');
 if(hotel&&arrival){
  year.value=arrival.slice(0,4);
  month.value=arrival.slice(5,7);
 }
 month.disabled=year.disabled=!hotel||Boolean(arrival);
 month.required=year.required=hotel&&!arrival;
}
$('newHotelArrival').addEventListener('input',syncHotelDateFields);
function resetHotelForm(){
 hotelEditIndex=null;
 $('experienceChoice').style.display='';
 $('newHotelStars').value='4';
 for(const id of ['newHotelName','newHotelCity','newHotelArrival','newHotelDeparture','newHotelMonth','newHotelYear','newHotelPhoto','newHotelNotes']){
  $(id).value='';
 }
}
window.editHotel=index=>{
 const h=HOTELS[index];
 if(!h||!hotelIsVisible(h))return;
 resetHotelForm();
 editId=null;
 hotelEditIndex=index;
 setExperienceKind('hotel');
 $('experienceChoice').style.display='none';
 $('formTitle').textContent='Edit hotel stay';
 $('newHotelName').value=h.n;
 $('newHotelCity').value=h.city;
 const [month,year]=String(h.date).split('.');
 $('newHotelMonth').value=month.padStart(2,'0');
 $('newHotelYear').value=year||'';
 const {arrival,departure}=hotelStayDates(h);
 $('newHotelArrival').value=arrival;
 $('newHotelDeparture').value=departure;
 syncHotelDateFields();
 $('newHotelStars').value=/swiss\\s*lodge/i.test(String(h.label||h.stars||''))?'swiss-lodge':String(Number(h.stars)||0);
 $('newHotelNotes').value=hotelNotesValue(h);
 $('modal').classList.remove('hidden');
};
function openForm(x=null){resetHotelForm();setExperienceKind('restaurant');""",
)

start = html.index("let n=$('newHotelName').value.trim()")
end = html.index("}let old=editId?", start)
replace(html[start:end], """const index=hotelEditIndex;
const old=index===null?null:HOTELS[index];
const n=$('newHotelName').value.trim(),city=$('newHotelCity').value.trim();
const arrivalDate=$('newHotelArrival').value,departureDate=$('newHotelDeparture').value;
if(departureDate&&!arrivalDate){alert('Enter an arrival date before adding a departure date.');return;}
if(departureDate&&departureDate<arrivalDate){alert('Departure cannot be before arrival.');return;}
const m=arrivalDate?arrivalDate.slice(5,7):$('newHotelMonth').value;
const y=arrivalDate?arrivalDate.slice(0,4):$('newHotelYear').value.trim();
if(!n||!city||!m||!y)return;
const geo=memoriesHotelCoordinates(city,n,old)||{lat:null,lon:null,globeCountry:''};
const category=$('newHotelStars').value;
const date=m+'.'+y;
const priorDates=hotelStayDates(old);
let dates='';
if(old?.date===date&&priorDates.arrival===arrivalDate&&priorDates.departure===departureDate){
 dates=old.dates||'';
}else if(arrivalDate){
 const dateFormat=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
 const arrival=new Date(arrivalDate+'T00:00:00Z');
 dates=dateFormat.format(arrival);
 if(departureDate&&departureDate!==arrivalDate){
  const departure=new Date(departureDate+'T00:00:00Z');
  dates=dateFormat.formatRange
   ?dateFormat.formatRange(arrival,departure)
   :dates+' – '+dateFormat.format(departure);
 }
}
const fields={n,city,date,dates,arrivalDate,departureDate,stars:Number(category)||0,
 label:category==='swiss-lodge'?'Swiss Lodge':
  (old&&Number(category)===old.stars&&!/swiss\\s*lodge/i.test(old.label||'')?old.label||'':''),
 ...geo};
let photo=null;
const file=$('newHotelPhoto').files[0];
if(file){
 try{photo=await imageToDataURL(file)}catch{alert('Unable to read this photo.');return;}
}
const notes=$('newHotelNotes').value.trim();
const stay={...old,...fields,notes,_custom:old?Boolean(old._custom):true,
 _uid:old?old._uid:'hotel-custom-'+Date.now()};
const nextHotels=HOTELS.slice();
if(old)nextHotels[index]=stay;else nextHotels.push(stay);
const nextEdits=stay._custom?hotelEdits:{...hotelEdits,[stay._uid]:{...fields,
 _legacyNoteKey:old._legacyNoteKey||hotelLegacyNoteKey(old)}};
const photoKey='voyages_hotel_photo_uid_'+encodeURIComponent(stay._uid);
const writes=[
 [stay._custom?'voyages_custom_hotels_v1':hotelEditsKey,
  JSON.stringify(stay._custom?nextHotels.filter(h=>h._custom):nextEdits)],
 [hotelNoteKey(stay),notes],
];
if(photo!==null)writes.push([photoKey,photo]);
const previous=writes.map(([key])=>[key,localStorage.getItem(key)]);
let written=0;
try{
 for(const [key,value] of writes){localStorage.setItem(key,value);written++;}
}catch{
 for(const [key,value] of previous.slice(0,written)){
  if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
 }
 alert('Not enough storage to save this hotel.');
 return;
}
if(photo!==null)stay.photo=photo;
hotelEdits=nextEdits;
if(old)HOTELS[index]=stay;else HOTELS.push(stay);
if(old)openHotelId=index;
$('modal').classList.add('hidden');
resetHotelForm();
renderFlatMap();
showTab('hotels');
toast(!memoriesGeoValid(stay)?'Hotel saved. Check City / Country to show it on the globe.':
 (old?'Hotel stay updated':'Hotel stay added'));
return;
""")

replace(
    "let exactName=sources.find(x=>memoriesGeoValid(x) &&",
    """const hotelName=memoriesCityKey(name).replace('boutiquehotel','hotel');
  if((key==='zurich'||key==='zuerich')&&hotelName==='sorellhotelseefeld'){
    // OpenStreetMap node 268411423, Seefeldstrasse 63, Zürich.
    return {lat:47.36162,lon:8.55131};
  }
  let exactName=sources.find(x=>memoriesGeoValid(x) && memoriesCityKey(x.city)===key &&""",
)
replace(
    "document.getElementById('mapCount').textContent=window.flatMapPoints.length+' places · '+raw.length+' experiences';",
    "updateMapCount();",
)
replace(
    "let mapCategory='all';",
    """let mapCategory='all';
function updateMapCount(){
 const points=(window.flatMapPoints||[]).filter(p=>mapCategory==='all'||p.kind===mapCategory);
 const visits=points.reduce((count,point)=>count+point.visits.length,0);
 $('mapCount').textContent=points.length+' places · '+visits+' experiences';
}""",
)
replace(
    "const pts=(window.flatMapPoints||[]).filter(p=>mapCategory==='all'||p.kind===mapCategory);document.getElementById('mapCount').textContent=pts.length+' places';",
    "updateMapCount();",
)
# Both the built-in hotel overrides and edits to photos survive an export and restore.
replace(
    "hotelPhotos:HOTELS.map((_,i)=>localStorage.getItem('voyages_hotel_photo_'+i)||''),",
    """hotelPhotos:HOTELS.map((h,i)=>localStorage.getItem('voyages_hotel_photo_uid_'+encodeURIComponent(h._uid))||
    localStorage.getItem('voyages_hotel_photo_'+i)||''),
  hotelEdits,deletedHotelUids:[...deletedHotels],""",
)
replace(
    "const oldItems=items,oldCustom=HOTELS.filter(x=>x._custom);",
    "const oldItems=items,oldHotels=HOTELS.map(h=>({...h})),oldEdits=hotelEdits,oldDeletions=deletedHotels;",
)
replace(
    "HOTELS.push(...data.customHotels.map(x=>({...x,_custom:true})));",
    """HOTELS.push(...data.customHotels.map((x,i)=>({...x,_custom:true,
     _uid:x._uid||'hotel-'+(HOTELS.length+i)+'-'+encodeURIComponent(x.date)})));""",
)
replace(
    "   for(let i=0;i<HOTELS.length;i++){\n    const p=data.hotelPhotos[i]||'';",
    """   deletedHotels=hotelDeletionSet(data.deletedHotelUids);
   localStorage.setItem(hotelDeletionsKey,JSON.stringify([...deletedHotels]));
   if(data.hotelEdits&&typeof data.hotelEdits==='object'&&!Array.isArray(data.hotelEdits)){
    hotelEdits=data.hotelEdits;
    localStorage.setItem(hotelEditsKey,JSON.stringify(hotelEdits));
    // Restore the original details for previously edited built-in rows.
    for(const h of HOTELS)if(!h._custom)Object.assign(h,originalHotelFields[h._uid]);
    applyHotelEdits();
   }
   for(let i=0;i<HOTELS.length;i++){
    localStorage.removeItem('voyages_hotel_photo_uid_'+encodeURIComponent(HOTELS[i]._uid));
    const p=data.hotelPhotos[i]||'';""",
)
replace(
    "let hotelEditIndex=null;",
    """const originalHotelFields=Object.fromEntries(HOTELS.filter(h=>!h._custom).map(h=>[h._uid,{
 n:h.n,city:h.city,date:h.date,dates:h.dates,arrivalDate:h.arrivalDate,departureDate:h.departureDate,
 stars:h.stars,label:h.label,lat:h.lat,lon:h.lon,globeCountry:h.globeCountry,
 _legacyNoteKey:undefined,
}]));
let hotelEditIndex=null;""",
)
replace(
    "render();renderHotels();toast('Backup restored');",
    "render();renderHotels();renderFlatMap();toast('Backup restored');",
)
replace(
    """   for(let i=HOTELS.length-1;i>=0;i--)if(HOTELS[i]._custom)HOTELS.splice(i,1);
   HOTELS.push(...oldCustom);""",
    """   hotelEdits=oldEdits;
   deletedHotels=oldDeletions;
   HOTELS.splice(0,HOTELS.length,...oldHotels);""",
)

replace(
    '<script>\nconst BASE=',
    '<script src="hotel-city-data.js"></script><script>\n'
    + Path('scripts/hotel-city-lookup.js').read_text(encoding='utf-8') + '\nconst BASE=',
)
replace('const geo=memoriesOfflineCoords(h.city,h.n);', 'const geo=memoriesHotelCoordinates(h.city,h.n,h);')
replace('if(!memoriesGeoValid(h)){', 'if(!memoriesGeoValid(h)||hotelIslandNeedsLocation(h)){')
replace(
    'function countryOf(p){',
    '''let globeCountries=COUNTRIES;
 function countryOf(p){
   const hotelCountry=p.kind==='hotel'&&(p.item?.globeCountry||hotelCityInput(p.city).country);
   if(hotelCountry)return hotelCountry;''',
)
replace(
    'const found=COUNTRIES.filter(c=>countryRows(c.id).length);',
    '''const known=new Set(COUNTRIES.map(c=>c.id));
   globeCountries=[...COUNTRIES];
   const english=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames('en',{type:'region'}):null;
   for(const point of window.flatMapPoints||[]){
     if(point.kind!=='hotel')continue;
     const id=countryOf(point);
     if(!id||known.has(id))continue;
     known.add(id);
     const flag=String.fromCodePoint(...[...id].map(letter=>letter.charCodeAt(0)+127397));
     globeCountries.push({id,name:english?.of(id)||id,flag,lat:point.lat,lon:point.lon});
   }
   globeCountries.push(...portugalIslands.map(region=>({...region,flag:'🇵🇹'})));
   const found=globeCountries.filter(c=>countryRows(c.id).length);''',
)
replace(
    "function countryRows(id){return (window.flatMapPoints||[]).map((p,i)=>({p,i})).filter(x=>countryOf(x.p)===id&&(mapCategory==='all'||x.p.kind===mapCategory));}",
    """function countryRows(id){
   const island=portugalIslands.find(region=>region.id===id);
   return (window.flatMapPoints||[]).map((p,i)=>({p,i})).filter(({p})=>
     (mapCategory==='all'||p.kind===mapCategory)&&countryOf(p)===(island?'PT':id)&&
     (!island||portugalIslandAt(p)===island));
 }""",
)
assert html.count('COUNTRIES.find(x=>x.id===id)')==2
html=html.replace('COUNTRIES.find(x=>x.id===id)', 'globeCountries.find(x=>x.id===id)')
replace('const available=COUNTRIES.filter', 'const available=globeCountries.filter')
replace(
    "else {countrySelect.value='';activeCountry='';}",
    """else {
     countrySelect.value='';activeCountry='';
     if(old)$('mapDetails').textContent='Choose a country or tap its gold marker to explore.';
   }""",
)
path.write_text(html, encoding="utf-8")
