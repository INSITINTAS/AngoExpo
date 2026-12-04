/* AngoExpo: site público. Lê anúncios, locais, histórias e o conteúdo editável do Supabase. */
(function () {
var PROV = [['bengo','Bengo'],['benguela','Benguela'],['bie','Bié'],['cabinda','Cabinda'],['cuando','Cuando'],['cuanza-norte','Cuanza Norte'],['cuanza-sul','Cuanza Sul'],['cubango','Cubango'],['cunene','Cunene'],['huambo','Huambo'],['huila','Huíla'],['icolo-e-bengo','Icolo e Bengo'],['luanda','Luanda'],['lunda-norte','Lunda Norte'],['lunda-sul','Lunda Sul'],['malanje','Malanje'],['moxico','Moxico'],['moxico-leste','Moxico Leste'],['namibe','Namibe'],['uige','Uíge'],['zaire','Zaire']];
var SECS = ['hoteis','pousadas','hospedarias','guesthouses','restaurantes','locais'];
var NAMES = { pt: { hoteis:'Hotéis', pousadas:'Pousadas', hospedarias:'Hospedarias', guesthouses:'Guest Houses', restaurantes:'Restaurantes', locais:'Locais turísticos' },
              en: { hoteis:'Hotels', pousadas:'Guesthouses (pousadas)', hospedarias:'Lodges (hospedarias)', guesthouses:'Guest Houses', restaurantes:'Restaurants', locais:'Places to see' } };
var L = {
 pt: { find:'Para onde vai? Escreva uma província', go:'Explorar', menu:['Províncias','Comunidade','Sobre nós','Contactos','Cadastrar-se'], pop:'Mais procuradas',
  catsT:'Escolha como quer viver Angola', catsS:'Toque numa categoria e veja o que há de melhor.', top:'Os melhores em', provT:'21 províncias. 21 maneiras de se apaixonar.', provS:'Escolha o seu destino.',
  commT:'Histórias de quem vive Angola', commS:'Viagens, sabores e encontros contados por quem esteve lá.', commNo:'Ainda não há histórias. Conte a primeira.', share:'Contar a minha história', all:'Ver todas',
  empty:'Ainda ninguém por aqui', emptyS:'Tem um negócio nesta categoria? Seja o primeiro a aparecer.', reg:'Cadastrar o meu negócio', from:'desde', reserve:'Pedir reserva', route:'Como chegar', call:'Ligar', wa:'WhatsApp',
  back:'Todas as províncias', soon:'Brevemente', here:'Veja o que há em', e:'Exemplo ilustrativo',
  fName:'O seu nome', fPhone:'Telefone ou WhatsApp', fMail:'E-mail (opcional)', fIn:'Entrada', fOut:'Saída', fDate:'Data', fTime:'Hora', fPpl:'Pessoas', fNote:'Mensagem (opcional)', send:'Enviar pedido', cancel:'Fechar',
  resOk:'Pedido enviado! O estabelecimento vai contactá-lo para confirmar.', resDemo:'Isto é um exemplo. Quando o site estiver ligado, o pedido chega ao estabelecimento.', resNote:'Não é uma reserva garantida: o estabelecimento confirma consigo.',
  stTitle:'Título', stBody:'A sua história', stAuth:'O seu nome', stProv:'Província', stSend:'Enviar história', stOk:'Obrigado! A sua história vai ser lida antes de aparecer no site.',
  aboutT:'Sobre nós', contT:'Contactos', contNo:'Contactos em breve.', err:'Não foi possível enviar. Tente de novo.', need:'Preencha os campos obrigatórios.', sel:'Escolha uma província' },
 en: { find:'Where to? Type a province', go:'Explore', menu:['Provinces','Community','About us','Contact','List your business'], pop:'Most searched',
  catsT:'Choose how you want to live Angola', catsS:'Tap a category and see the best of it.', top:'The best in', provT:'21 provinces. 21 ways to fall in love.', provS:'Pick your destination.',
  commT:'Stories from people who live Angola', commS:'Trips, flavours and encounters told by those who were there.', commNo:'No stories yet. Tell the first one.', share:'Share my story', all:'See all',
  empty:'Nobody here yet', emptyS:'Do you run a business in this category? Be the first to show up.', reg:'List my business', from:'from', reserve:'Request booking', route:'Get directions', call:'Call', wa:'WhatsApp',
  back:'All provinces', soon:'Coming soon', here:'Discover', e:'Illustrative example',
  fName:'Your name', fPhone:'Phone or WhatsApp', fMail:'E-mail (optional)', fIn:'Check-in', fOut:'Check-out', fDate:'Date', fTime:'Time', fPpl:'Guests', fNote:'Message (optional)', send:'Send request', cancel:'Close',
  resOk:'Request sent! The venue will contact you to confirm.', resDemo:'This is an example. Once the site is connected, the request reaches the venue.', resNote:'Not a guaranteed booking: the venue will confirm with you.',
  stTitle:'Title', stBody:'Your story', stAuth:'Your name', stProv:'Province', stSend:'Send story', stOk:'Thank you! Your story will be read before it appears on the site.',
  aboutT:'About us', contT:'Contact', contNo:'Contact details coming soon.', err:'Could not send. Please try again.', need:'Please fill in the required fields.', sel:'Choose a province' }
};
var lang = 'pt'; try { lang = localStorage.getItem('ango_lang') || 'pt'; } catch (e) {}
function t(k) { return L[lang][k]; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
function pname(slug) { for (var i = 0; i < PROV.length; i++) if (PROV[i][0] === slug) return PROV[i][1]; return slug || ''; }
function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

var cfg = window.ANGO_CONFIG || {}, DEF = window.ANGO_DEFAULTS || {};
var live = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !/COLE_AQUI/.test(cfg.SUPABASE_URL + cfg.SUPABASE_ANON_KEY) && window.supabase);
var sb = live ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
var DB = { biz: [], places: [], stories: [], site: {}, demo: !live };

/* conteúdo editável: valor do painel, senão o de origem */
function raw(k) { var v = DB.site[k]; return (v !== undefined && v !== null && v !== '') ? v : DEF[k]; }
function tx(k) { return raw(k + '_' + lang) || ''; }
function tag(slug) { var d = (DEF.tags || {})[slug] || ['', '']; var i = lang === 'en' ? 1 : 0; return DB.site['tag_' + slug + '_' + lang] || d[i]; }
function imgUrl(path) { if (!path) return ''; if (/^(https?:|data:)/.test(path)) return path; return sb ? sb.storage.from('photos').getPublicUrl(path).data.publicUrl : ''; }
function slot(k) { return imgUrl(DB.site[k]); }
function bg(u) { return u ? ' style="background-image:url(\'' + esc(u) + '\')"' : ''; }

var DEMO = {
 biz: [
  { id:'d1', name:'Hotel Deserto Azul', category:'hoteis', province:'namibe', address:'Marginal de Moçâmedes', description_pt:'Quartos com vista para o mar e pequeno-almoço com peixe fresco.', description_en:'Rooms with sea views and breakfast with fresh fish.', price_kz:45000, lat:-15.19, lng:12.15, phone:'923000000', business_photos:[] },
  { id:'d2', name:'Pousada Tundavala', category:'pousadas', province:'huila', address:'Estrada da Serra da Leba', description_pt:'Acordar com o planalto aos pés.', description_en:'Wake up with the plateau at your feet.', price_kz:28000, business_photos:[] },
  { id:'d3', name:'Sabores da Ilha', category:'restaurantes', province:'luanda', address:'Ilha de Luanda', description_pt:'Mufete de peixe e música ao vivo ao pôr do sol.', description_en:'Fish mufete and live music at sunset.', price_kz:9000, business_photos:[] },
  { id:'d4', name:'Hospedaria Kalandula', category:'hospedarias', province:'malanje', description_pt:'Simples, limpa e a dez minutos das quedas.', description_en:'Simple, clean and ten minutes from the falls.', price_kz:15000, business_photos:[] },
  { id:'d5', name:'Guest House Baía Azul', category:'guesthouses', province:'benguela', description_pt:'Casa de hóspedes a dois passos da praia.', description_en:'A guest house two steps from the beach.', price_kz:32000, business_photos:[] }
 ],
 places: [{ id:'p1', name:'Quedas de Kalandula', province:'malanje', description_pt:'Uma das maiores quedas de água de África.', description_en:'One of the largest waterfalls in Africa.', lat:-9.07, lng:16.0 }, { id:'p2', name:'Fenda da Tundavala', province:'huila', description_pt:'Uma varanda natural sobre o vale.', description_en:'A natural balcony over the valley.', lat:-14.82, lng:13.4 }],
 stories: [{ id:'s1', author:'Ana', province:'namibe', title:'O dia em que o deserto me deu boas-vindas', body:'Cheguei ao Namibe ao fim da tarde e as dunas ficaram cor de brasa. Nunca imaginei que o silêncio pudesse ser tão bonito.', created_at:'2026-11-01' }]
};

async function loadAll() {
  if (!live) { DB.biz = DEMO.biz; DB.places = DEMO.places; DB.stories = DEMO.stories; return; }
  try {
    var r = await Promise.all([
      sb.from('businesses').select('*, business_photos(path, position)').order('created_at', { ascending: false }),
      sb.from('places').select('*').order('created_at', { ascending: false }),
      sb.from('stories').select('*').order('created_at', { ascending: false }),
      sb.from('site_content').select('value').eq('key', 'site').maybeSingle()
    ]);
    if (r[0].error || r[1].error || r[2].error) throw new Error('load');
    DB.biz = r[0].data || []; DB.places = r[1].data || []; DB.stories = r[2].data || [];
    DB.site = (r[3].data && r[3].data.value) || {};
  } catch (e) { DB.demo = true; DB.biz = DEMO.biz; DB.places = DEMO.places; DB.stories = DEMO.stories; }
}
function items(sec, prov) {
  var a = sec === 'locais' ? DB.places : DB.biz.filter(function (b) { return b.category === sec; });
  return prov ? a.filter(function (x) { return x.province === prov; }) : a;
}
function countProv(slug) { return DB.biz.filter(function (b) { return b.province === slug; }).length + DB.places.filter(function (p) { return p.province === slug; }).length; }
function desc(o) { return (lang === 'en' && o.description_en) || o.description_pt || o.description_en || ''; }
function safeMaps(u) { try { var x = new URL(u), h = x.hostname.toLowerCase(); if (x.protocol === 'https:' && (/(^|\.)google\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/.test(h) || h === 'maps.app.goo.gl' || h === 'goo.gl' || h === 'g.page')) return x.href; } catch (e) {} return ''; }
function routeUrl(o) {
  if (o.lat != null && o.lng != null) return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(o.lat + ',' + o.lng);
  var link = o.maps_url && safeMaps(o.maps_url); if (link) return link;
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent([o.name, o.address, pname(o.province), 'Angola'].filter(Boolean).join(', '));
}
var ICON = {
  hoteis: '<path d="M4 21V4h10v17M14 9h6v12M2 21h20M7 8h4M7 12h4M7 16h4"/>',
  pousadas: '<path d="M3 11l9-7 9 7M5 10v11h14V10M10 21v-6h4v6"/>',
  hospedarias: '<path d="M3 19V6M3 15h18v4M21 15v-2.5A3.5 3.5 0 0 0 17.5 9H11v6M7 12.5a1.6 1.6 0 1 0 .01 0"/>',
  guesthouses: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
  restaurantes: '<path d="M6 3v7a2 2 0 0 0 2 2v9M10 3v7a2 2 0 0 1-2 2M16 21V3c-2.2 1-3.5 4-3.5 8H16"/>',
  locais: '<path d="M2 20l7-12 4 6 3-4 6 10z"/><circle cx="17" cy="6" r="1.6"/>'
};
function icon(sec) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[sec] || ICON.locais) + '</svg>'; }
function card(sec, o) {
  var photos = (o.business_photos || []).slice().sort(function (a, b) { return a.position - b.position; }).map(function (p) { return imgUrl(p.path); });
  if (sec === 'locais' && o.photo_path) photos = [imgUrl(o.photo_path)];
  var gal = photos.length ? '<div class="gal">' + photos.map(function (u) { return '<img src="' + esc(u) + '" alt="' + esc(o.name) + '" loading="lazy">'; }).join('') + '</div>' : '<div class="gal none k' + (SECS.indexOf(sec) % 3) + '" aria-hidden="true">' + icon(sec) + '</div>';
  var h = '<article class="card">' + gal + '<div class="bd"><span class="chip">' + esc(NAMES[lang][sec]) + ' · ' + esc(pname(o.province)) + '</span><h3>' + esc(o.name) + '</h3>';
  if (o.price_kz) h += '<div class="price">' + t('from') + ' ' + Number(o.price_kz).toLocaleString('pt-PT') + ' Kz</div>';
  if (desc(o)) h += '<p>' + esc(desc(o)) + '</p>';
  if (o.address) h += '<p>' + esc(o.address) + '</p>';
  h += '<div class="acts">';
  if (sec !== 'locais') h += '<button class="btn red" data-res="' + esc(o.id) + '" type="button">' + t('reserve') + '</button>';
  h += '<a class="btn" target="_blank" rel="noopener" href="' + esc(routeUrl(o)) + '">' + t('route') + '</a>';
  if (o.whatsapp) h += '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + esc(String(o.whatsapp).replace(/\D/g, '')) + '">' + t('wa') + '</a>';
  else if (o.phone) h += '<a class="btn" href="tel:' + esc(String(o.phone).replace(/[^\d+]/g, '')) + '">' + t('call') + '</a>';
  return h + '</div></div></article>';
}
function emptyBox(sec) {
  return '<div class="empty">' + icon(sec) + '<div><h3>' + t('empty') + '</h3><p>' + t('emptyS') + '</p><a class="btn gold" href="painel.html">' + t('reg') + '</a></div></div>';
}
function listHtml(sec, prov, max) {
  var a = items(sec, prov); if (max) a = a.slice(0, max);
  return a.length ? '<div class="list">' + a.map(function (o) { return card(sec, o); }).join('') + '</div>' : emptyBox(sec);
}

var app = document.getElementById('app'), drawer = document.getElementById('drawer'), heroTimer = null, topSec = 'hoteis';

/* ---------- páginas ---------- */
function home() {
  var phr = tx('hero_phrases').split('\n').filter(Boolean); if (!phr.length) phr = ['Angola'];
  var hs = [1, 2, 3].map(function (i) { return slot('img_hero_' + i); }).filter(Boolean);
  var KC = ['k', 'y', 'r', 'k', 'y', 'k', 'y', 'r'], HC = ['r', 'k', 'y', 'k', 'r', 'y'];
  var mark = 'ANGOEXPO'.split('').map(function (c, i) { return '<span class="l ' + KC[i] + '" style="--i:' + i + '">' + c + '</span>'; }).join('');
  var tagc = '#VemExplorarAngola'.split('').map(function (c, i) { return '<span class="' + HC[i % HC.length] + '">' + c + '</span>'; }).join('');
  var h = '<section class="hero wood" id="hero">' + hs.map(function (u, i) { return '<div class="slide' + (i ? '' : ' on') + '"' + bg(u) + '></div>'; }).join('') + '<div class="glow"></div>' +
    '<div class="wrap"><h1 class="mark" aria-label="AngoExpo">' + mark + '</h1><p class="htag" aria-hidden="true">' + tagc + '</p>' +
    '<p class="phr" id="phr" aria-live="polite"></p><p class="sub">' + esc(tx('hero_sub')) + '</p>' +
    '<form class="find" id="find" role="search"><input id="q" list="plist" placeholder="' + esc(t('find')) + '" autocomplete="off" aria-label="' + esc(t('find')) + '"><datalist id="plist">' + PROV.map(function (p) { return '<option value="' + esc(p[1]) + '">'; }).join('') + '</datalist><button class="btn gold" type="submit">' + t('go') + '</button></form>' +
    '<div class="sug" aria-label="' + esc(t('pop')) + '">' + ['luanda', 'namibe', 'benguela', 'huila', 'malanje'].map(function (s) { return '<button type="button" data-go="' + s + '">' + esc(pname(s)) + '</button>'; }).join('') + '</div></div>' +
    '<svg class="land" viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#24231f" d="M0 240V168Q180 118 380 163T760 158T1100 148T1440 168V240z"/><path fill="#0e0e0d" d="M0 240V206Q220 176 460 201T900 196T1440 206V240z"/><g fill="#0e0e0d"><path d="M1180 208c4-42 2-72-6-98h24c-8 26-10 57-6 98z"/><path d="M1128 114c-30-6-48-30-20-40 8-18 40-22 54-8 14-14 46-8 52 12 28 4 30 30 4 38-14 10-30 6-40 0-10 8-34 10-50-2z"/><path d="M250 206c3-26 2-44-3-60h14c-5 16-6 34-3 60z"/><path d="M214 150c-18-4-28-18-12-24 5-11 24-13 32-5 8-8 27-5 30 7 17 2 18 18 3 23-8 6-18 4-24 0-6 5-20 6-29-1z"/></g></svg>' +
    (hs.length > 1 ? '<div class="dots" aria-hidden="true">' + hs.map(function (u, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '') + '</section>';
  var rib = ['#VemExplorarAngola'].concat(SECS.map(function (s) { return NAMES[lang][s]; }), [lang === 'en' ? '21 provinces' : '21 províncias', lang === 'en' ? 'Community stories' : 'Histórias da comunidade']);
  var ribHtml = rib.map(function (x, i) { return '<span class="rb' + (i % 3) + '">' + esc(x) + '</span>'; }).join('');
  h += '<div class="ribbon" aria-hidden="true"><div class="rt">' + ribHtml + ribHtml + '</div></div>';
  h += '<section class="s sand cut" id="cats"><div class="wrap"><h2 class="big">' + esc(t('catsT')) + '</h2><p class="lead">' + esc(t('catsS')) + '</p><div class="cats">' +
    SECS.map(function (s, i) { var u = slot('img_cat_' + s); return '<button class="cat c' + i + '" type="button" data-cat="' + s + '" aria-pressed="' + (s === topSec) + '"><span class="ph' + (u ? '' : ' f') + '"' + bg(u) + '></span>' + icon(s) + '<span class="tx"><h3>' + esc(NAMES[lang][s]) + '</h3><small>' + items(s).length + '</small></span></button>'; }).join('') +
    '</div><div class="top5" id="top5"></div></div></section>';
  var bq = slot('img_banner');
  h += '<section class="quote"><div class="ph"' + bg(bq) + '></div><div class="wrap"><blockquote>' + esc(tx('banner_quote')) + '</blockquote><p>' + esc(tx('banner_text')) + '</p></div></section>';
  h += '<section class="s wood2" id="provs"><div class="wrap"><h2 class="big">' + esc(t('provT')) + '</h2><p class="lead">' + esc(t('provS')) + '</p><p><button class="btn gold" id="surp" type="button">' + (lang === 'en' ? 'Surprise me' : 'Surpreenda-me') + '</button></p>' + provGrid() + '</div></section>';
  var st = DB.stories.slice(0, 3);
  h += '<section class="s sand"><div class="wrap"><h2 class="big">' + esc(t('commT')) + '</h2><p class="lead">' + esc(t('commS')) + '</p>' + (st.length ? '<div class="stories">' + st.map(storyHtml).join('') + '</div>' : '<p>' + t('commNo') + '</p>') +
    '<p style="margin-top:24px"><a class="btn red" href="#comunidade">' + (st.length ? t('all') : t('share')) + '</a></p></div></section>';
  h += bizBand();
  app.innerHTML = h; renderTop5(); startHero(phr, hs.length); wireFun();
  document.getElementById('find').addEventListener('submit', function (e) { e.preventDefault(); var v = norm(document.getElementById('q').value.trim()); if (!v) return;
    var m = PROV.filter(function (p) { return norm(p[1]) === v; })[0] || PROV.filter(function (p) { return norm(p[1]).indexOf(v) === 0; })[0] || PROV.filter(function (p) { return norm(p[1]).indexOf(v) > -1; })[0];
    if (m) location.hash = m[0]; else { var q = document.getElementById('q'); q.setCustomValidity(t('sel')); q.reportValidity(); q.setCustomValidity(''); } });
}
function renderTop5() {
  var el = document.getElementById('top5'); if (!el) return;
  el.innerHTML = '<h3>' + esc(NAMES[lang][topSec]) + '</h3>' + listHtml(topSec, null, 5);
  document.querySelectorAll('[data-cat]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cat') === topSec); });
}
function startHero(phr, nSlides) {
  clearInterval(heroTimer);
  var i = 0, el = document.getElementById('phr'), slides = document.querySelectorAll('.slide'), dots = document.querySelectorAll('.dots i');
  function show() { el.innerHTML = '<span>' + esc(phr[i % phr.length]) + '</span>'; }
  show();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  heroTimer = setInterval(function () {
    i++; show();
    if (nSlides > 1) { var k = i % nSlides; slides.forEach(function (s, j) { s.classList.toggle('on', j === k); }); dots.forEach(function (d, j) { d.classList.toggle('on', j === k); }); }
  }, 5200);
}
function provGrid() {
  return '<div class="pgrid">' + PROV.map(function (p, i) { var n = countProv(p[0]), u = slot('img_prov_' + p[0]);
    return '<a class="pc q' + (i % 4) + '" href="#' + p[0] + '"><span class="ph"' + bg(u) + '></span><b class="ini" aria-hidden="true">' + esc(p[1].charAt(0)) + '</b>' + (n ? '<span class="n">' + n + '</span>' : '') + '<span class="tx"><h3>' + esc(p[1]) + '</h3><small>' + esc(tag(p[0])) + '</small></span></a>'; }).join('') + '</div>';
}
function wireFun() {
  var s = document.getElementById('surp');
  if (s) s.addEventListener('click', function () {
    var n = 0, b = s, fin = PROV[Math.floor(Math.random() * PROV.length)];
    b.disabled = true;
    var iv = setInterval(function () { b.textContent = PROV[Math.floor(Math.random() * PROV.length)][1]; if (++n > 14) { clearInterval(iv); b.textContent = fin[1]; setTimeout(function () { b.disabled = false; location.hash = fin[0]; }, 450); } }, 70);
  });
  document.querySelectorAll('.mark .l').forEach(function (l) { l.addEventListener('click', function () { l.classList.remove('pop'); void l.offsetWidth; l.classList.add('pop'); }); });
}
function storyHtml(s) { return '<article class="story"><small>' + esc(s.author) + (s.province ? ' · ' + esc(pname(s.province)) : '') + '</small><h3>' + esc(s.title) + '</h3><p>' + esc(s.body) + '</p></article>'; }
function bizBand() { return '<section class="s bizband"><div class="wrap"><h2>' + esc(tx('biz_title')) + '</h2><p>' + esc(tx('biz_text')) + '</p><a class="btn gold" href="painel.html">' + t('reg') + '</a></div></section>'; }

function provincePage(slug, sec) {
  var u = slot('img_prov_' + slug);
  var h = '<div class="page"><header class="phead"><div class="ph"' + bg(u) + '></div><div class="wrap"><a class="back" href="#provincias">&larr; ' + t('back') + '</a><h1>' + esc(pname(slug)) + '</h1><p>' + esc(tag(slug)) + '</p></div></header>' +
    '<div class="wrap"><div class="tabs" role="tablist">' + SECS.map(function (s) { return '<button role="tab" data-sec="' + s + '" aria-selected="' + (s === sec) + '">' + esc(NAMES[lang][s]) + ' (' + items(s, slug).length + ')</button>'; }).join('') + '</div>' +
    '<div class="pbody">' + listHtml(sec, slug) + '</div></div></div>';
  app.innerHTML = h;
  document.querySelectorAll('[data-sec]').forEach(function (b) { b.addEventListener('click', function () { location.hash = slug + '-' + b.getAttribute('data-sec'); }); });
}
function simple(title, inner, cls) { app.innerHTML = '<div class="page"><section class="s ' + (cls || '') + '"><div class="wrap"><h1 class="big" style="font-size:clamp(2.4rem,7vw,5rem);margin-bottom:24px">' + esc(title) + '</h1>' + inner + '</div></section></div>'; }
function community() {
  simple(t('commT'), '<p class="lead">' + esc(t('commS')) + '</p><div class="stories">' + (DB.stories.length ? DB.stories.map(storyHtml).join('') : '<p>' + t('commNo') + '</p>') + '</div><h2 style="margin:48px 0 16px;font-size:2rem">' + t('share') + '</h2>' +
    '<form class="f sandform" id="sform"><label>' + t('stAuth') + '<input id="s0" maxlength="80" required></label><label>' + t('stProv') + '<select id="s1"><option value="">—</option>' + PROV.map(function (p) { return '<option value="' + p[0] + '">' + esc(p[1]) + '</option>'; }).join('') + '</select></label><label>' + t('stTitle') + '<input id="s2" maxlength="120" minlength="3" required></label><label>' + t('stBody') + '<textarea id="s3" rows="6" minlength="20" maxlength="3000" required></textarea></label><button class="btn red" type="submit">' + t('stSend') + '</button><p id="smsg" role="status" class="err"></p></form>');
  document.getElementById('sform').addEventListener('submit', async function (e) {
    e.preventDefault(); var m = document.getElementById('smsg'); m.textContent = '';
    var row = { author: s0.value.trim(), province: s1.value || null, title: s2.value.trim(), body: s3.value.trim() };
    if (!live) { m.className = ''; m.textContent = t('resDemo'); return; }
    var r = await sb.from('stories').insert(row);
    if (r.error) { m.className = 'err'; m.textContent = t('err'); return; }
    e.target.outerHTML = '<div class="ok" role="status">' + esc(t('stOk')) + '</div>';
  });
}
function about() { simple(t('aboutT'), '<p class="txt">' + esc(tx('about')).replace(/\n/g, '<br>') + '</p>'); }
function contacts() {
  var em = raw('contact_email') || cfg.CONTACT_EMAIL, wa = raw('contact_whatsapp') || cfg.CONTACT_WHATSAPP, ig = raw('social_instagram'), fb = raw('social_facebook');
  var a = [];
  if (em) a.push('<a class="btn gold" href="mailto:' + esc(em) + '">' + esc(em) + '</a>');
  if (wa) a.push('<a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + esc(String(wa).replace(/\D/g, '')) + '">WhatsApp</a>');
  if (ig) a.push('<a class="btn" target="_blank" rel="noopener" href="' + esc(/^http/.test(ig) ? ig : 'https://instagram.com/' + ig.replace('@', '')) + '">Instagram</a>');
  if (fb) a.push('<a class="btn" target="_blank" rel="noopener" href="' + esc(/^http/.test(fb) ? fb : 'https://facebook.com/' + fb) + '">Facebook</a>');
  simple(t('contT'), a.length ? '<div class="acts" style="gap:12px">' + a.join('') + '</div>' : '<p class="txt">' + t('contNo') + '</p>');
}
function provinces() { simple(t('provT'), '<p class="lead">' + esc(t('provS')) + '</p>' + provGrid()); }

/* ---------- pedido de reserva ---------- */
function openRes(id) {
  var b = DB.biz.filter(function (x) { return String(x.id) === id; })[0]; if (!b) return;
  var table = b.category === 'restaurantes', m = document.getElementById('modal');
  m.hidden = false;
  m.innerHTML = '<div class="ov" role="dialog" aria-modal="true" aria-label="' + esc(b.name) + '"><div class="box"><h3>' + esc(b.name) + '</h3><p class="help" style="margin:0;color:#5a4632">' + esc(t('resNote')) + '</p><form class="f" id="rform">' +
    '<label>' + t('fName') + '<input id="r0" required minlength="2" maxlength="100" autocomplete="name"></label><label>' + t('fPhone') + '<input id="r1" required minlength="6" maxlength="30" type="tel" autocomplete="tel"></label><label>' + t('fMail') + '<input id="r2" type="email" autocomplete="email"></label>' +
    (table ? '<div class="g2"><label>' + t('fDate') + '<input id="r3" type="date" required></label><label>' + t('fTime') + '<input id="r5" type="time"></label></div><label>' + t('fPpl') + '<input id="r6" type="number" min="1" max="50" value="2"></label>'
           : '<div class="g2"><label>' + t('fIn') + '<input id="r3" type="date" required></label><label>' + t('fOut') + '<input id="r4" type="date"></label></div><label>' + t('fPpl') + '<input id="r6" type="number" min="1" max="50" value="2"></label>') +
    '<label>' + t('fNote') + '<textarea id="r7" rows="3" maxlength="500"></textarea></label><div class="acts"><button class="btn red" type="submit">' + t('send') + '</button><button class="btn dark" type="button" id="rx">' + t('cancel') + '</button></div><p class="err" id="rmsg" role="status"></p></form></div></div>';
  var day = new Date().toISOString().slice(0, 10); r3.min = day; if (window.r4) r4.min = day;
  function close() { m.hidden = true; m.innerHTML = ''; }
  document.getElementById('rx').addEventListener('click', close);
  m.firstChild.addEventListener('mousedown', function (e) { if (e.target === m.firstChild) close(); });
  document.getElementById('rform').addEventListener('submit', async function (e) {
    e.preventDefault(); var msg = document.getElementById('rmsg');
    var row = { business_id: b.id, kind: table ? 'table' : 'stay', guest_name: r0.value.trim(), guest_phone: r1.value.trim(), guest_email: r2.value.trim() || null, date_from: r3.value, date_to: (window.r4 && r4.value) || null, time_at: (window.r5 && r5.value) || null, people: Number(r6.value) || null, notes: r7.value.trim() || null };
    if (!live || DB.demo) { e.target.outerHTML = '<div class="ok">' + esc(t('resDemo')) + '</div>'; return; }
    var r = await sb.from('reservations').insert(row);
    if (r.error) { msg.textContent = t('err'); return; }
    e.target.outerHTML = '<div class="ok" role="status">' + esc(t('resOk')) + '</div>';
  });
  document.getElementById('r0').focus();
}

/* ---------- menu, rodapé, rotas ---------- */
function drawMenu() {
  var m = L[lang].menu, hs = ['#provincias', '#comunidade', '#sobre', '#contactos', 'painel.html'];
  drawer.innerHTML = '<button class="x" id="dx" type="button" aria-label="Close">&times;</button>' + m.map(function (x, i) { return '<a href="' + hs[i] + '">' + esc(x) + '</a>'; }).join('');
  document.getElementById('dx').addEventListener('click', closeMenu);
  drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.getElementById('lang').textContent = lang === 'pt' ? 'EN' : 'PT';
  document.documentElement.lang = lang === 'pt' ? 'pt-PT' : 'en';
}
function openMenu() { drawer.classList.add('open'); document.getElementById('burger').setAttribute('aria-expanded', 'true'); document.getElementById('dx').focus(); }
function closeMenu() { drawer.classList.remove('open'); document.getElementById('burger').setAttribute('aria-expanded', 'false'); }
function footer() { document.getElementById('foot').innerHTML = '<div class="flag" style="margin:-48px 0 40px"></div><div class="wrap"><div><a class="brand" href="#">Ango<b>Expo</b></a><p style="margin:8px 0 0">' + esc(tx('footer')) + '</p></div><div>' + L[lang].menu.map(function (x, i) { return '<a href="' + ['#provincias', '#comunidade', '#sobre', '#contactos', 'painel.html'][i] + '">' + esc(x) + '</a>'; }).join('') + '</div></div>' + (DB.demo ? '<div class="wrap" style="margin-top:20px;font-size:.85rem">' + esc(t('e')) + '</div>' : ''); }

function route() {
  clearInterval(heroTimer); closeMenu();
  var h = decodeURIComponent((location.hash || '').replace('#', '')), m;
  if (!h) home();
  else if (h === 'provincias') provinces();
  else if (h === 'comunidade') community();
  else if (h === 'sobre') about();
  else if (h === 'contactos') contacts();
  else {
    var slug = h, sec = 'hoteis';
    SECS.forEach(function (s) { if (h.slice(-s.length - 1) === '-' + s) { slug = h.slice(0, -s.length - 1); sec = s; } });
    if (PROV.some(function (p) { return p[0] === slug; })) provincePage(slug, sec); else home();
  }
  window.scrollTo(0, h && /-/.test(h) && document.querySelector('.tabs') ? document.querySelector('.phead').offsetHeight : 0);
  footer();
  document.getElementById('top').classList.toggle('solid', scrollY > 40 || !document.getElementById('hero'));
}
function paint() { drawMenu(); route(); }

document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-res]'); if (b) { openRes(b.getAttribute('data-res')); return; }
  b = e.target.closest('[data-go]'); if (b) { location.hash = b.getAttribute('data-go'); return; }
  b = e.target.closest('[data-cat]'); if (b) { topSec = b.getAttribute('data-cat'); renderTop5(); }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); var m = document.getElementById('modal'); m.hidden = true; m.innerHTML = ''; } });
document.getElementById('burger').addEventListener('click', openMenu);
document.getElementById('lang').addEventListener('click', function () { lang = lang === 'pt' ? 'en' : 'pt'; try { localStorage.setItem('ango_lang', lang); } catch (e) {} paint(); });
window.addEventListener('hashchange', route);
window.addEventListener('scroll', function () { document.getElementById('top').classList.toggle('solid', scrollY > 40 || !document.getElementById('hero')); }, { passive: true });
loadAll().then(paint);
})();
