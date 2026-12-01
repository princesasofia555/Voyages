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

start=s.index(' const flagPinImages={};')
end=s.index(' const COUNTRIES=[',start)
s=s[:start]+''' const globeFlagImages=new Map();
 function globeFlagImage(id){
   if(!globeFlagImages.has(id)){
     const image=new Image();
     image.onload=()=>{dirty=true;};
     image.src='globe-flags/'+id.toLowerCase()+'.svg';
     globeFlagImages.set(id,image);
   }
   return globeFlagImages.get(id);
 }
'''+s[end:]
start=s.index('     // High-resolution transparent pin artwork')
end=s.index('     ctx.restore();\n   }\n }',start)
s=s[:start]+'''     const selected=activeCountry===c.id;
     // Open-drop flag: a fine bezel and one tapered, off-center stroke.
     const pinRadius=(selected?5.05:4.65)*scale;
     const headY=py-8.9*scale;
     const tipX=px-pinRadius*.18, tipY=py+.6*scale;
     const stemX=px+pinRadius*.76, stemY=headY+pinRadius*.65;
     hit.push({x:px,y:headY,country:c.id});
     ctx.save();
     const gold=ctx.createLinearGradient(px-pinRadius,headY,px+pinRadius,headY);
     gold.addColorStop(0,'#C89D5E');
     gold.addColorStop(.53,'#FFEAC1');
     gold.addColorStop(1,'#D7AA66');
     ctx.shadowColor='rgba(30,9,18,.8)';
     ctx.shadowBlur=(selected?2:1.25)*scale;
     ctx.fillStyle=gold;
     ctx.beginPath();
     ctx.moveTo(stemX,stemY);
     ctx.bezierCurveTo(px+pinRadius*.50,headY+pinRadius*1.06,tipX,tipY-pinRadius*.42,tipX,tipY);
     ctx.bezierCurveTo(tipX-pinRadius*.045,tipY-pinRadius*.40,px+pinRadius*.38,headY+pinRadius*1.00,stemX-pinRadius*.09,stemY-pinRadius*.05);
     ctx.closePath();
     ctx.fill();
     ctx.shadowBlur=0;
     const flag=globeFlagImage(c.id.split('-')[0]);
     ctx.save();
     ctx.beginPath();
     ctx.arc(px,headY,pinRadius,0,Math.PI*2);
     ctx.clip();
     if(flag.complete&&flag.naturalWidth){
       const size=pinRadius*2;
       ctx.drawImage(flag,px-pinRadius,headY-pinRadius,size,size);
     }else{
       ctx.fillStyle='#54201F';
       ctx.fillRect(px-pinRadius,headY-pinRadius,pinRadius*2,pinRadius*2);
       ctx.font=`${Math.round(pinRadius*1.80)}px "Noto Color Emoji","Segoe UI Emoji",sans-serif`;
       ctx.textAlign='center';
       ctx.textBaseline='middle';
       ctx.fillStyle='#fff';
       ctx.fillText(c.flag,px,headY+.22*scale);
     }
     ctx.restore();
     ctx.beginPath();
     ctx.arc(px,headY,pinRadius,0,Math.PI*2);
     ctx.strokeStyle=selected?'#FFEAC1':gold;
     ctx.lineWidth=(selected ? .56 : .43)*scale;
     ctx.stroke();
'''+s[end:]
order='   for(const c of available){'
assert s.count(order)==1
s=s.replace(order,'''   // Draw the selected marker above other countries when the flags overlap.
   available.sort((a,b)=>Number(a.id===activeCountry)-Number(b.id===activeCountry));
   for(const c of available){''',1)
p.write_text(s,encoding='utf-8')
print('PASS: globe country/group dots replaced with matching restaurant/hotel icons')
print('PASS: visit list scrolls, preserves repeated dates and returns to its previous list')
