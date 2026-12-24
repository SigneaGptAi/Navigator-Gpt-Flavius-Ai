(() => {
'use strict';
const cfg=window.FLAVIUS_MAP_CONFIG, $=id=>document.getElementById(id);
const map=L.map('map',{zoomControl:true,worldCopyJump:true}).setView([45.2,9.8],6);
L.tileLayer(cfg.tileUrl,{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',crossOrigin:true}).addTo(map);
let startMarker=null,endMarker=null,routeLine=null,userMarker=null,userCircle=null,currentPosition=null,watchId=null;
let activeSteps=[],stepIndex=0,announcedStep=-1,navigating=false,voiceEnabled=false,lastSpoken='';
const iconStart=L.divIcon({className:'',html:'<div style="width:16px;height:16px;border:3px solid white;border-radius:50%;background:#22c982;box-shadow:0 1px 8px #000"></div>',iconSize:[16,16],iconAnchor:[8,8]});
const iconEnd=L.divIcon({className:'',html:'<div style="width:16px;height:16px;border:3px solid white;border-radius:4px;background:#ff725f;transform:rotate(45deg);box-shadow:0 1px 8px #000"></div>',iconSize:[16,16],iconAnchor:[8,8]});
function status(msg){$('routeStatus').textContent=msg;}
function navStatus(msg){$('navStatus').textContent=msg;}
function speak(msg){
 if(!voiceEnabled||!('speechSynthesis'in window))return;
 if(msg===lastSpoken)return;lastSpoken=msg;
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(msg);u.lang='ro-RO';u.rate=0.94;u.pitch=1;
 speechSynthesis.speak(u);
}
function clearRoute(){
 [startMarker,endMarker,routeLine].forEach(x=>{if(x)map.removeLayer(x)});
 startMarker=endMarker=routeLine=null;activeSteps=[];stepIndex=0;announcedStep=-1;
 $('routeSummary').hidden=true;$('steps').innerHTML='';$('startNav').disabled=true;
 if(navigating)stopNavigation();
}
async function geocode(q){
 const url=new URL(cfg.geocodingUrl);url.searchParams.set('format','jsonv2');url.searchParams.set('limit',String(cfg.maxSearchResults||5));url.searchParams.set('q',q);
 const r=await fetch(url,{headers:{'Accept':'application/json'}});if(!r.ok)throw new Error('Serviciul de căutare nu răspunde ('+r.status+').');
 const data=await r.json();if(!data.length)throw new Error('Nu am găsit această adresă sau localitate. Încearcă un nume mai precis.');
 return data[0];
}
function getCurrentPosition(){return new Promise((resolve,reject)=>{
 if(!navigator.geolocation)return reject(new Error('Browserul nu oferă geolocalizare.'));
 navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude,label:'Locația mea'}),e=>reject(new Error('Nu am putut obține GPS: '+e.message)),{enableHighAccuracy:true,timeout:18000,maximumAge:5000});
});}
function distanceText(m){return m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m)+' m';}
function durationText(s){let mins=Math.round(s/60);if(mins<60)return mins+' min';let h=Math.floor(mins/60),m=mins%60;return h+' h '+(m?m+' min':'');}
function cleanInstruction(step){
 const t=step.maneuver||{},type=t.type||'continue',mod=t.modifier||'',street=step.name?(' pe '+step.name):'';
 const dict={depart:'Pornește',arrive:'Ai ajuns la destinație',turn:'Virează','new name':'Continuă',merge:'Încadrează-te','on ramp':'Intră pe rampă','off ramp':'Ieși de pe rampă',fork:'La bifurcație',roundabout:'Intră în sensul giratoriu',rotary:'Continuă în sensul giratoriu','end of road':'La capătul drumului',continue:'Continuă'};
 return (dict[type]||'Continuă')+(mod?' '+mod:'')+street+'.';
}
function haversine(a,b){
 const R=6371000,rad=x=>x*Math.PI/180,dLat=rad(b[0]-a[0]),dLon=rad(b[1]-a[1]);
 const x=Math.sin(dLat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;
 return 2*R*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}
async function drawRoute(){
 const to=$('to').value.trim(),from=$('from').value.trim();
 if(!to){status('Scrie destinația.');$('to').focus();return;}
 $('routeBtn').disabled=true;$('routeBtn').textContent='Se calculează ruta…';clearRoute();
 try{
  let origin;
  if(!from||/locația mea|locatia mea|gps/i.test(from))origin=await getCurrentPosition();
  else {const a=await geocode(from);origin={lat:+a.lat,lon:+a.lon,label:a.display_name};}
  const destRaw=await geocode(to),dest={lat:+destRaw.lat,lon:+destRaw.lon,label:destRaw.display_name};
  const url=`${cfg.routingUrl}/${origin.lon},${origin.lat};${dest.lon},${dest.lat}?overview=full&geometries=geojson&steps=true&alternatives=true`;
  const r=await fetch(url);if(!r.ok)throw new Error('Serviciul de rutare nu răspunde ('+r.status+').');
  const data=await r.json();if(data.code!=='Ok'||!data.routes?.length)throw new Error('Nu s-a găsit un traseu rutier între puncte.');
  const route=data.routes[0],coords=route.geometry.coordinates.map(c=>[c[1],c[0]]);
  startMarker=L.marker([origin.lat,origin.lon],{icon:iconStart}).addTo(map).bindPopup('Plecare: '+origin.label);
  endMarker=L.marker([dest.lat,dest.lon],{icon:iconEnd}).addTo(map).bindPopup('Destinație: '+dest.label);
  routeLine=L.polyline(coords,{color:'#12b9d0',weight:6,opacity:.88,lineCap:'round'}).addTo(map);
  map.fitBounds(routeLine.getBounds(),{padding:[35,35]});
  $('distance').textContent=distanceText(route.distance);$('duration').textContent=durationText(route.duration);$('routeSummary').hidden=false;
  activeSteps=route.legs?.[0]?.steps||[];
  $('steps').innerHTML=activeSteps.map((s,i)=>`<div class="step"><i>${i+1}.</i><span>${cleanInstruction(s)} <b>${distanceText(s.distance)}</b></span></div>`).join('');
  $('startNav').disabled=false;
  status('Rută calculată. Apasă „Pornește navigarea” pentru GPS și ghidare vocală.');
 }catch(e){status(e.message);}
 finally{$('routeBtn').disabled=false;$('routeBtn').innerHTML='Caută și trasează ruta <span>→</span>';}
}
function updatePosition(pos){
 const c=pos.coords;currentPosition={lat:c.latitude,lon:c.longitude};
 const ll=[c.latitude,c.longitude];
 if(!userMarker)userMarker=L.marker(ll).addTo(map).bindPopup('Poziția ta GPS');
 else userMarker.setLatLng(ll);
 if(!userCircle)userCircle=L.circle(ll,{radius:Math.max(12,c.accuracy||25),color:'#26c98b',fillOpacity:.08,weight:1}).addTo(map);
 else {userCircle.setLatLng(ll);userCircle.setRadius(Math.max(12,c.accuracy||25));}
 $('mapCaption').textContent='GPS activ · precizie aprox. '+Math.round(c.accuracy||0)+' m';
 if(navigating)processGuidance(ll);
}
function processGuidance(ll){
 if(!activeSteps.length)return;
 if(stepIndex>=activeSteps.length){navStatus('Ai ajuns la destinație.');speak('Ai ajuns la destinație.');stopNavigation();return;}
 const s=activeSteps[stepIndex],loc=s.maneuver?.location;
 if(!loc)return;
 const target=[loc[1],loc[0]],d=haversine(ll,target),instruction=cleanInstruction(s);
 if(d<55){stepIndex++;announcedStep=-1;lastSpoken='';if(stepIndex>=activeSteps.length){navStatus('Ai ajuns la destinație.');speak('Ai ajuns la destinație.');stopNavigation();return;}}
 else if(d<500){
  navStatus('În '+distanceText(d)+': '+instruction);
  if(announcedStep!==stepIndex){speak('În '+(d<100?'curând':distanceText(d))+', '+instruction);announcedStep=stepIndex;}
 }else navStatus('Continuă pe traseu. Următoarea manevră în '+distanceText(d)+'.');
}
function startNavigation(){
 if(!activeSteps.length){navStatus('Calculează mai întâi o rută.');return;}
 if(!navigator.geolocation){navStatus('GPS-ul nu este disponibil în acest browser.');return;}
 if(!window.isSecureContext){navStatus('GPS-ul și vocea necesită HTTPS. Publică aplicația pe GitHub Pages.');return;}
 navigating=true;$('startNav').textContent='■ Oprește navigarea';$('startNav').classList.add('stop');
 navStatus('Se activează GPS-ul. Ține pagina deschisă în timpul deplasării.');
 if(voiceEnabled)speak('Navigarea a început.');
 watchId=navigator.geolocation.watchPosition(updatePosition,e=>navStatus('Eroare GPS: '+e.message),{enableHighAccuracy:true,maximumAge:1000,timeout:15000});
}
function stopNavigation(){
 navigating=false;if(watchId!==null){navigator.geolocation.clearWatch(watchId);watchId=null;}
 $('startNav').textContent='▶ Pornește navigarea';$('startNav').classList.remove('stop');
 if(voiceEnabled&&'speechSynthesis'in window)speechSynthesis.cancel();
}
$('routeBtn').addEventListener('click',drawRoute);
$('to').addEventListener('keydown',e=>{if(e.key==='Enter')drawRoute()});
$('from').addEventListener('keydown',e=>{if(e.key==='Enter')drawRoute()});
$('swap').addEventListener('click',()=>{const a=$('from').value;$('from').value=$('to').value;$('to').value=a;});
$('startNav').addEventListener('click',()=>navigating?stopNavigation():startNavigation());
$('voiceBtn').addEventListener('click',()=>{
 voiceEnabled=!voiceEnabled;$('voiceBtn').setAttribute('aria-pressed',String(voiceEnabled));
 $('voiceBtn').textContent=voiceEnabled?'🔊 Voce: pornită':'🔊 Voce: oprită';
 if(voiceEnabled){if(!('speechSynthesis'in window)){voiceEnabled=false;$('voiceBtn').textContent='Voce indisponibilă';navStatus('Acest browser nu oferă sinteză vocală.');return;}speak('Ghidarea vocală este activată.');}
 else speechSynthesis.cancel();
});
async function locate(){
 try{
  status('Se caută poziția GPS…');const p=await getCurrentPosition();currentPosition=p;
  if(userMarker)map.removeLayer(userMarker);if(userCircle)map.removeLayer(userCircle);
  userMarker=L.marker([p.lat,p.lon]).addTo(map).bindPopup('Poziția ta GPS');
  userCircle=L.circle([p.lat,p.lon],{radius:35,color:'#26c98b',fillOpacity:.08,weight:1}).addTo(map);
  map.setView([p.lat,p.lon],15);if(!$('from').value)$('from').value='Locația mea';status('Poziție GPS obținută.');return p;
 }catch(e){status(e.message);throw e;}
}
$('useLocation').addEventListener('click',()=>locate().catch(()=>{}));
$('locateBtn').addEventListener('click',()=>locate().catch(()=>{}));
$('zoomWorld').addEventListener('click',()=>map.setView([20,0],2));
$('fullscreenBtn').addEventListener('click',async()=>{const el=$('.map-panel');try{if(!document.fullscreenElement)await el.requestFullscreen();else await document.exitFullscreen();setTimeout(()=>map.invalidateSize(),250);}catch(e){status('Ecran complet indisponibil.');}});
let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installBtn').hidden=false;});
$('installBtn').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('installBtn').hidden=true;});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();