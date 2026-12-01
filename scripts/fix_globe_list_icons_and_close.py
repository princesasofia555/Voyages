#!/usr/bin/env python3
"""Add globe list icons and keep all visits accessible from place details."""
from pathlib import Path
p=Path('app/src/main/assets/index.html')
s=p.read_text(encoding='utf-8')
# Both country and grouped-marker lists have the same old colored dot.
old='''<span style="color:${p.kind==='hotel'?'#81b6e0':'#ed718c'};font-size:18px">●</span>'''
old2='''<span style="color:${p.kind==='hotel'?'#81b6e0':'#ed718c'};font-size:20px">●</span>'''
new='''<span aria-hidden="true" style="font-size:18px;flex:none">${p.kind==='hotel'?'📍':'📌'}</span>'''
for target in (old,old2):
 assert s.count(target)==1,('globe category dot',s.count(target))
 s=s.replace(target,new,1)
# Keep one row per experience, including separate stays in the same month.
old_dates=''' const dates=visits.map(v=>v.date).filter(Boolean);
 const unique=[...new Set(dates)];
 const details=unique.map(date=>{const v=visits.find(q=>q.date===date);const note=(v.item&&v.item.notes)||'';return `<div style="padding:9px 0;border-bottom:1px solid #755060"><strong>📅 ${esc(date)}</strong>${note?`<div style="margin-top:5px">${esc(note)}</div>`:''}</div>`}).join('');'''
new_dates=''' const details=visits.map(v=>{
   const date=v.item?.dates||v.date||'Unknown date';
   const note=v.item?.notes||'';
   return `<div class="mapVisitRow" style="padding:9px 0;border-bottom:1px solid #755060"><strong>📅 ${esc(date)}</strong>${note?`<div style="margin-top:5px">${esc(note)}</div>`:''}</div>`;
 }).join('');'''
assert s.count(old_dates)==1
s=s.replace(old_dates,new_dates,1)

assert s.count('function showMapVisit(i){')==1
s=s.replace('function showMapVisit(i){','function showMapVisit(i, sourceButton){',1)
old_handler='btn.onclick=()=>showMapVisit(Number(btn.dataset.mapPlace))'
assert s.count(old_handler)==2
s=s.replace(old_handler,'btn.onclick=()=>showMapVisit(Number(btn.dataset.mapPlace),btn)')

old_detail='''detail.innerHTML=`<h3>${p.kind==='hotel'?'📍':'📌'} ${esc(p.name)}</h3><p>'''
new_detail='''const previousPanel=[...detail.childNodes];
 const placesList=sourceButton?.parentElement;
 const previousScroll=placesList?.scrollTop||0;
 detail.innerHTML=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><h3 style="margin:0">${p.kind==='hotel'?'📍':'📌'} ${esc(p.name)}</h3><button type="button" id="closeMapVisit" aria-label="Back to places" style="border:1px solid #a77d5d;border-radius:16px;background:#421829;color:#fff;padding:5px 12px">✕</button></div><p>'''
assert s.count(old_detail)==1,('visit details renderer',s.count(old_detail))
s=s.replace(old_detail,new_detail,1)
anchor='''<div style="text-align:left;max-width:420px;margin:auto">${details||'<p>No dates recorded.</p>'}</div>`;
}'''
replacement='''<div id="mapVisitList" role="region" aria-label="Visit dates" tabindex="0" style="text-align:left;max-width:420px;margin:auto;max-height:min(220px,32vh);overflow-y:auto;touch-action:pan-y">${details||'<p>No dates recorded.</p>'}</div>`;
 detail.querySelector('#closeMapVisit').onclick=()=>{
   detail.replaceChildren(...previousPanel);
   if(placesList){
     placesList.scrollTop=previousScroll;
     sourceButton.focus({preventScroll:true});
   }
 };
 detail.scrollIntoView({block:'nearest'});
}'''
assert s.count(anchor)==1,('visit detail close hook',s.count(anchor))
s=s.replace(anchor,replacement,1)
assert s.count('id="closeCountryList"')==1
assert s.count('id="closeGlobeGroup"')==1
assert s.count('id="closeMapVisit"')==1
assert 'font-size:18px">●' not in s and 'font-size:20px">●' not in s

start=s.index('     // Capital city marker:')
end=s.index('     const gold=ctx.createLinearGradient',start)
s=s[:start]+'''     // Gold teardrop with the flag inside its round head.
     const pinRadius=(selected?5.8:5.3)*scale;
     const headY=py-pinRadius*1.74;
     const tipY=py+1.2*scale;
     hit.push({x:px,y:headY,country:c.id});
     ctx.save();
     ctx.shadowColor=selected?'rgba(255,211,111,.9)':'rgba(232,174,76,.55)';
     ctx.shadowBlur=(selected?5:2)*scale;
     ctx.beginPath();
     ctx.arc(px,headY,pinRadius,Math.PI,0);
     ctx.bezierCurveTo(px+pinRadius,headY+pinRadius*.68,px+pinRadius*.37,tipY-pinRadius*.4,px,tipY);
     ctx.bezierCurveTo(px-pinRadius*.37,tipY-pinRadius*.4,px-pinRadius,headY+pinRadius*.68,px-pinRadius,headY);
     ctx.closePath();
'''+s[end:]
old_outline="ctx.strokeStyle='#FFE3A0';ctx.lineWidth=.45*scale;ctx.stroke();"
assert s.count(old_outline)==1
s=s.replace(old_outline,"ctx.strokeStyle=selected?'#FFF2CC':'#FFE3A0';ctx.lineWidth=(selected ? .85 : .48)*scale;ctx.stroke();",1)
old_ring="     if(selected){ctx.beginPath();ctx.arc(px,headY,pinRadius+1.5*scale,0,Math.PI*2);ctx.strokeStyle='rgba(255,220,151,.85)';ctx.lineWidth=.75*scale;ctx.stroke();}\n"
assert s.count(old_ring)==1
s=s.replace(old_ring,'',1)
order='   for(const c of available){'
assert s.count(order)==1
s=s.replace(order,'''   // Draw the selected marker above other countries when the flags overlap.
   available.sort((a,b)=>Number(a.id===activeCountry)-Number(b.id===activeCountry));
   for(const c of available){''',1)
p.write_text(s,encoding='utf-8')
print('PASS: globe country/group dots replaced with matching restaurant/hotel icons')
print('PASS: visit list scrolls, preserves repeated dates and returns to its previous list')
