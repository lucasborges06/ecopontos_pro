// mapa.js - Leaflet map and filters (shared)
const DEFAULT_POINTS = [
  { id: 'p1', nome: 'Ecoponto Savassi', cidade: 'Belo Horizonte', lat: -19.937, lng: -43.934, materiais: ['Plástico','Papel','Vidro','Metal','Óleo'], obs:'Seg–Sex 9h–18h' },
  { id: 'p2', nome: 'Ponto Verde Paulista', cidade: 'São Paulo', lat: -23.561, lng: -46.655, materiais: ['Plástico','Papel','Vidro','Metal','Eletrônicos'], obs:'Sábados 9h–13h' },
  { id: 'p3', nome: 'Coleta Centro RJ', cidade: 'Rio de Janeiro', lat: -22.906, lng: -43.172, materiais: ['Plástico','Papel','Vidro','Metal','Orgânico'], obs:'24h' },
  { id: 'p4', nome: 'E-lixo Curitiba', cidade: 'Curitiba', lat: -25.429, lng: -49.271, materiais: ['Eletrônicos'], obs:'Recebe apenas e-waste' },
  { id: 'p5', nome: 'Óleo Legal POA', cidade: 'Porto Alegre', lat: -30.033, lng: -51.23, materiais: ['Óleo','Plástico'], obs:'Troca por sabão ecológico' }
];

const LS_KEY = 'ecopontos-data-v2';

function getData(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(!raw){ localStorage.setItem(LS_KEY, JSON.stringify(DEFAULT_POINTS)); return DEFAULT_POINTS.slice(); }
    const parsed = JSON.parse(raw);
    const map = new Map([...DEFAULT_POINTS, ...parsed].map(p => [p.id || (p.nome+p.lat), p]));
    return Array.from(map.values());
  }catch(e){
    console.warn('Erro ao ler dados', e);
    localStorage.setItem(LS_KEY, JSON.stringify(DEFAULT_POINTS));
    return DEFAULT_POINTS.slice();
  }
}
function setData(arr){ localStorage.setItem(LS_KEY, JSON.stringify(arr)); if(window.updateStats) updateStats(); }

// Helper: distance between coords (km)
function haversine(lat1, lon1, lat2, lon2){
  function toRad(v){return v*Math.PI/180}
  const R = 6371;
  const dLat = toRad(lat2-lat1); const dLon = toRad(lon2-lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

let map, markerLayer, miniMap;

function initMapPage(){
  const matFilter = document.getElementById('material-filter');
  const citySearch = document.getElementById('search-city');
  const radius = document.getElementById('radius');
  const btnGeo = document.getElementById('btn-geolocate');
  const btnReset = document.getElementById('btn-reset');

  map = L.map('map').setView([-14.235, -51.925], 4);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
  markerLayer = L.layerGroup().addTo(map);

  matFilter?.addEventListener('change', renderPoints);
  citySearch?.addEventListener('input', debounce(renderPoints, 300));
  radius?.addEventListener('input', debounce(renderPoints, 300));
  btnGeo?.addEventListener('click', geolocate);
  btnReset?.addEventListener('click', ()=>{matFilter.value='all'; citySearch.value=''; radius.value=''; renderPoints();});

  renderPoints();
}

function initCadastroPage(noMiniMap){
  // create mini map used in cadastro page; if noMiniMap is true, keep using same logic but return
  try{
    miniMap = L.map('mini-map').setView([-19.9, -43.9], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(miniMap);
    miniMap.on('click', function(e){
      const f = document.querySelector('#form-ponto');
      if(!f) return;
      f.lat.value = e.latlng.lat.toFixed(6);
      f.lng.value = e.latlng.lng.toFixed(6);
      L.popup().setLatLng(e.latlng).setContent('Coordenadas selecionadas').openOn(miniMap);
    });
  }catch(e){ console.warn('miniMap init failed', e); }
  // attach form handler
  const form = document.getElementById('form-ponto');
  form?.addEventListener('submit', (ev)=>{
    ev.preventDefault();
    const fd = new FormData(form);
    const materiais = fd.getAll('materiais');
    const novo = {
      id: 'u'+Date.now(),
      nome: fd.get('nome')?.toString().trim(),
      cidade: fd.get('cidade')?.toString().trim(),
      lat: parseFloat(fd.get('lat')),
      lng: parseFloat(fd.get('lng')),
      materiais, obs: fd.get('obs')?.toString().trim() || ''
    };
    const data = getData();
    data.push(novo);
    setData(data);
    alert('Ponto salvo! Você será redirecionado ao mapa.');
    window.location.href = 'pontos.html#novo';
  });
}

function geolocate(){
  if(!navigator.geolocation) return alert('Geolocalização não suportada.');
  navigator.geolocation.getCurrentPosition((pos)=>{
    const {latitude, longitude} = pos.coords;
    map.setView([latitude, longitude], 13);
    L.marker([latitude, longitude]).addTo(map).bindPopup('Você está aqui').openPopup();
  }, ()=> alert('Não foi possível obter sua localização.'));
}

function renderPoints(){
  const data = getData();
  const mat = (document.getElementById('material-filter')?.value || 'all');
  const q = (document.getElementById('search-city')?.value || '').trim().toLowerCase();
  const rad = parseFloat(document.getElementById('radius')?.value || 0);
  const list = document.getElementById('points-list');
  if(!list || !markerLayer) return;

  markerLayer.clearLayers();
  list.innerHTML = '';

  let filtered = data.filter(p => {
    const byMat = mat === 'all' || (p.materiais || []).includes(mat);
    const byCity = !q || (p.cidade || '').toLowerCase().includes(q);
    return byMat && byCity;
  });

  // if radius set and navigator available, center on user's position
  if(rad > 0 && navigator.geolocation){
    navigator.geolocation.getCurrentPosition((pos)=>{
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      filtered = filtered.filter(p => haversine(lat, lng, p.lat, p.lng) <= rad);
      plotAndList(filtered);
    }, ()=>{ plotAndList(filtered); });
  }else{
    plotAndList(filtered);
  }
}

function plotAndList(filtered){
  const bounds = [];
  filtered.forEach(p => {
    const m = L.marker([p.lat, p.lng]).addTo(markerLayer)
      .bindPopup(`<strong>${p.nome}</strong><br>${p.cidade}<br><small>${(p.materiais||[]).join(', ')}</small><br>${p.obs||''}`);
    bounds.push([p.lat, p.lng]);
  });
  if(bounds.length) map.fitBounds(bounds, {padding:[50,50]});

  const list = document.getElementById('points-list');
  filtered.forEach(p => {
    const el = document.createElement('div');
    el.className = 'point-card';
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-weight:700">${p.nome}</div>
          <div class="muted">${p.cidade}</div>
        </div>
        <div style="text-align:right">
          <div class="muted small">${p.obs||''}</div>
        </div>
      </div>
      <div style="margin-top:8px">${(p.materiais||[]).map(m=>`<span class="badge">${m}</span>`).join('')}</div>
      <div style="margin-top:8px;display:flex;gap:8px">
        <a class="btn btn-ghost" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}">Traçar rota</a>
        <button class="btn" onclick="sharePoint('${p.id}')">Compartilhar</button>
      </div>
    `;
    list.appendChild(el);
  });
}

function sharePoint(id){
  const p = getData().find(x=>x.id===id);
  if(!p) return;
  const text = `EcoPonto: ${p.nome} — ${p.cidade}\nMateriais: ${(p.materiais||[]).join(', ')}\nLocalização: https://maps.google.com/?q=${p.lat},${p.lng}`;
  if(navigator.share) navigator.share({title:'EcoPontos', text});
  else { navigator.clipboard.writeText(text); alert('Informações copiadas.'); }
}

// debounce helper
function debounce(fn, wait){ let t; return function(){ clearTimeout(t); t = setTimeout(()=>fn.apply(this, arguments), wait); } }
