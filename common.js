/* AngoExpo: funções partilhadas pelo painel da empresa (painel.html) e pelo painel do administrador (admin.html). */
var PROV = [
  ['bengo', 'Bengo'], ['benguela', 'Benguela'], ['bie', 'Bié'], ['cabinda', 'Cabinda'], ['cuando', 'Cuando'],
  ['cuanza-norte', 'Cuanza Norte'], ['cuanza-sul', 'Cuanza Sul'], ['cubango', 'Cubango'], ['cunene', 'Cunene'],
  ['huambo', 'Huambo'], ['huila', 'Huíla'], ['icolo-e-bengo', 'Icolo e Bengo'], ['luanda', 'Luanda'],
  ['lunda-norte', 'Lunda Norte'], ['lunda-sul', 'Lunda Sul'], ['malanje', 'Malanje'], ['moxico', 'Moxico'],
  ['moxico-leste', 'Moxico Leste'], ['namibe', 'Namibe'], ['uige', 'Uíge'], ['zaire', 'Zaire']
];
var CATS = { hoteis: 'Hotel', pousadas: 'Pousada', hospedarias: 'Hospedaria', guesthouses: 'Guest House', restaurantes: 'Restaurante' };
var MAX_PHOTOS = 5;
var STATUS = { pending: ['Pendente', 'warn'], approved: ['Aprovado', 'ok'], rejected: ['Recusado', 'bad'] };

var sb = null;

/* Link do Google Maps: valida o endereço e tenta tirar as coordenadas dele. */
function parseMapsUrl(raw) {
  var s = String(raw || '').trim();
  if (!s) return { empty: true };
  var u; try { u = new URL(s); } catch (e) { return { error: 'O link do Google Maps não é válido. Copie-o do botão Partilhar no Google Maps.' }; }
  var h = u.hostname.toLowerCase();
  var okHost = u.protocol === 'https:' && (/(^|\.)google\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/.test(h) || h === 'maps.app.goo.gl' || h === 'goo.gl' || h === 'g.page');
  if (!okHost) return { error: 'Use um link do Google Maps (começa por https://maps.app.goo.gl ou https://www.google.com/maps).' };
  var m = s.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) || s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) || s.match(/[?&](?:q|ll|query|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/i);
  return { url: s, lat: m ? Number(m[1]) : null, lng: m ? Number(m[2]) : null };
}
function mapsFieldValue(o) { return o.maps_url || ((o.lat != null && o.lng != null) ? 'https://www.google.com/maps?q=' + o.lat + ',' + o.lng : ''); }

function provName(slug) { for (var i = 0; i < PROV.length; i++) if (PROV[i][0] === slug) return PROV[i][1]; return slug || ''; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(sel, root) { return (root || document).querySelector(sel); }
function opts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
function provOpts(sel) { return PROV.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === sel ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join(''); }
function badge(text, kind) { return '<span class="badge ' + (kind || '') + '">' + esc(text) + '</span>'; }
function fmtDate(s) { return s ? new Date(s).toLocaleDateString('pt-PT') : ''; }
function photoUrl(path) { return sb.storage.from('photos').getPublicUrl(path).data.publicUrl; }

var toastTimer;
function toast(msg, bad) {
  var t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.className = bad ? 'bad' : ''; t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 4200);
}
function errText(e) { return (e && e.message) ? e.message : 'Ocorreu um erro. Tente de novo.'; }

function isConfigured() {
  var c = window.ANGO_CONFIG || {};
  return !!(c.SUPABASE_URL && c.SUPABASE_ANON_KEY && !/COLE_AQUI/.test(c.SUPABASE_URL + c.SUPABASE_ANON_KEY) && window.supabase);
}
function initClient() {
  if (!isConfigured()) return false;
  sb = window.supabase.createClient(window.ANGO_CONFIG.SUPABASE_URL, window.ANGO_CONFIG.SUPABASE_ANON_KEY);
  return true;
}

/* Arranque: mostra aviso se não estiver configurado, senão chama render(session). */
async function boot(root, render) {
  if (!initClient()) {
    root.innerHTML = '<div class="card"><h2>Falta ligar ao Supabase</h2><p class="muted">Abra o ficheiro config.js e cole o Project URL e a chave anon do seu projecto Supabase. Os passos estão no LEIA-ME.md.</p></div>';
    return;
  }
  sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') showNewPassword(root); });
  var r = await sb.auth.getSession();
  render(r.data.session);
}

/* Entrar / criar conta / recuperar palavra-passe. */
function authView(root, onSession, title, intro) {
  root.innerHTML = '<div class="card auth"><h2>' + esc(title) + '</h2><p class="muted" style="margin:0">' + esc(intro) + '</p>' +
    '<form class="f" id="authform"><label>E-mail<input id="a-mail" type="email" autocomplete="email" required></label>' +
    '<label>Palavra-passe<input id="a-pass" type="password" autocomplete="current-password" minlength="8" required></label>' +
    '<div class="row"><button class="btn primary" type="submit" data-mode="in">Entrar</button><button class="btn" type="submit" data-mode="up">Criar conta</button></div>' +
    '<button class="btn sm" type="button" id="a-reset" style="justify-self:start">Esqueci a palavra-passe</button></form><p class="help" id="a-msg"></p></div>';
  var mode = 'in';
  root.querySelectorAll('button[type=submit]').forEach(function (b) { b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); }); });
  var msg = $('#a-msg', root);
  $('#authform', root).addEventListener('submit', async function (e) {
    e.preventDefault(); msg.textContent = '';
    var mail = $('#a-mail', root).value.trim(), pass = $('#a-pass', root).value;
    try {
      if (mode === 'up') {
        var r = await sb.auth.signUp({ email: mail, password: pass, options: { emailRedirectTo: location.href.split('#')[0] } });
        if (r.error) throw r.error;
        if (r.data.session) onSession(r.data.session);
        else msg.textContent = 'Conta criada. Abra o e-mail que enviámos e confirme o endereço. Depois volte aqui e entre.';
      } else {
        var s = await sb.auth.signInWithPassword({ email: mail, password: pass });
        if (s.error) throw s.error;
        onSession(s.data.session);
      }
    } catch (err) {
      msg.textContent = /Invalid login/i.test(errText(err)) ? 'E-mail ou palavra-passe errados, ou o e-mail ainda não foi confirmado.' : errText(err);
    }
  });
  $('#a-reset', root).addEventListener('click', async function () {
    var mail = $('#a-mail', root).value.trim();
    if (!mail) { msg.textContent = 'Escreva primeiro o seu e-mail.'; return; }
    var r = await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.href.split('#')[0] });
    msg.textContent = r.error ? errText(r.error) : 'Enviámos um e-mail com a ligação para escolher uma nova palavra-passe.';
  });
}
function showNewPassword(root) {
  root.innerHTML = '<div class="card auth"><h2>Nova palavra-passe</h2><form class="f" id="npform"><label>Nova palavra-passe (mínimo 8 caracteres)<input id="np" type="password" minlength="8" autocomplete="new-password" required></label><button class="btn primary" type="submit">Guardar</button></form></div>';
  $('#npform', root).addEventListener('submit', async function (e) {
    e.preventDefault();
    var r = await sb.auth.updateUser({ password: $('#np', root).value });
    if (r.error) toast(errText(r.error), true); else { toast('Palavra-passe alterada.'); location.reload(); }
  });
}

/* Reduz a foto antes de enviar: máximo 1600 px, JPEG. Poupa espaço no plano gratuito. */
function resizeImage(file, max) {
  return new Promise(function (res, rej) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(function (b) { b ? res(b) : rej(new Error('Não foi possível processar a imagem.')); }, 'image/jpeg', 0.82);
    };
    img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Ficheiro de imagem inválido.')); };
    img.src = url;
  });
}
async function uploadImage(folder, file) {
  var blob = await resizeImage(file, 1600);
  var path = folder + '/' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2)) + '.jpg';
  var r = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (r.error) throw r.error;
  return path;
}

/* Fotos de um negócio (até 5). */
async function renderPhotos(root, b) {
  var r = await sb.from('business_photos').select('*').eq('business_id', b.id).order('position');
  if (r.error) { root.innerHTML = '<p class="help">' + esc(errText(r.error)) + '</p>'; return; }
  var list = r.data || [], left = MAX_PHOTOS - list.length;
  root.innerHTML = '<h3>Fotos (' + list.length + '/' + MAX_PHOTOS + ')</h3>' +
    (list.length ? '<div class="photos">' + list.map(function (p) {
      return '<figure><img src="' + esc(photoUrl(p.path)) + '" alt="Foto de ' + esc(b.name) + '" loading="lazy"><button class="btn sm danger" type="button" data-del="' + p.id + '" data-path="' + esc(p.path) + '">Apagar</button></figure>';
    }).join('') + '</div>' : '<p class="help">Ainda sem fotos. A primeira foto aparece em destaque no anúncio.</p>') +
    (left > 0 ? '<label>Adicionar fotos (faltam ' + left + ')<input type="file" id="ph-file" accept="image/jpeg,image/png,image/webp" multiple></label>' : '<p class="help">Limite de ' + MAX_PHOTOS + ' fotos atingido. Apague uma para adicionar outra.</p>');
  root.querySelectorAll('[data-del]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      btn.disabled = true;
      var d = await sb.from('business_photos').delete().eq('id', btn.getAttribute('data-del'));
      if (d.error) { toast(errText(d.error), true); btn.disabled = false; return; }
      await sb.storage.from('photos').remove([btn.getAttribute('data-path')]);
      renderPhotos(root, b);
    });
  });
  var inp = $('#ph-file', root);
  if (inp) inp.addEventListener('change', async function () {
    var files = Array.prototype.slice.call(inp.files, 0, left), pos = list.length ? Math.max.apply(null, list.map(function (p) { return p.position; })) + 1 : 0;
    inp.disabled = true; toast('A enviar ' + files.length + ' foto(s)...');
    try {
      for (var i = 0; i < files.length; i++) {
        var path = await uploadImage(b.id, files[i]);
        var ins = await sb.from('business_photos').insert({ business_id: b.id, path: path, position: pos + i });
        if (ins.error) { await sb.storage.from('photos').remove([path]); throw ins.error; }
      }
      toast('Fotos enviadas.');
    } catch (e) { toast(errText(e), true); }
    renderPhotos(root, b);
  });
}

/* Editor do anúncio. opts: { admin, userId, onSaved(row), onCancel() } */
function renderBusinessEditor(root, b, o) {
  var isNew = !b.id, v = function (k) { return esc(b[k] == null ? '' : b[k]); };
  root.innerHTML = '<div class="card"><div class="row between"><h2>' + (isNew ? 'Novo anúncio' : 'Editar: ' + esc(b.name)) + '</h2><button class="btn sm" type="button" id="be-cancel">Voltar</button></div>' +
    '<form class="f" id="be-form"><div class="grid2">' +
    '<label>Nome<input id="be-name" value="' + v('name') + '" maxlength="120" required></label>' +
    '<label>Categoria<select id="be-cat">' + opts(CATS, b.category || 'hoteis') + '</select></label>' +
    '<label>Província<select id="be-prov">' + provOpts(b.province || 'namibe') + '</select></label>' +
    '<label>Preço em Kz (por noite, ou prato médio)<input id="be-price" type="number" min="0" step="500" value="' + v('price_kz') + '"></label>' +
    '<label>Morada<input id="be-addr" value="' + v('address') + '" placeholder="Rua, bairro, cidade"></label>' +
    '<label>Telefone<input id="be-phone" type="tel" value="' + v('phone') + '"></label>' +
    '<label>WhatsApp (com indicativo, ex. 244923000000)<input id="be-wa" type="tel" value="' + v('whatsapp') + '"></label>' +
    '<label>E-mail de contacto<input id="be-mail" type="email" value="' + v('email') + '"></label>' +
    '</div><label>Link da localização no Google Maps<input id="be-maps" type="url" inputmode="url" value="' + esc(mapsFieldValue(b)) + '" placeholder="https://maps.app.goo.gl/..."></label>' +
    '<p class="help">No Google Maps, abra o local, toque em <b>Partilhar</b> e depois em <b>Copiar link</b>. Cole aqui. O botão "Como chegar" do site abre este link.</p>' +
    '<label>Descrição em português<textarea id="be-dpt" rows="4" maxlength="800">' + v('description_pt') + '</textarea></label>' +
    '<label>Descrição em inglês (opcional)<textarea id="be-den" rows="4" maxlength="800">' + v('description_en') + '</textarea></label>' +
    (o.admin ? '<div class="grid2"><label>Estado<select id="be-status">' + opts({ pending: 'Pendente', approved: 'Aprovado', rejected: 'Recusado' }, b.status || 'approved') + '</select></label>' +
      '<label class="chk"><input type="checkbox" id="be-active"' + (b.active ? ' checked' : '') + '> Activo (pagamento recebido)</label></div>' : '') +
    '<div class="row"><button class="btn primary" type="submit">' + (isNew ? 'Criar anúncio' : 'Guardar') + '</button></div></form></div>' +
    '<div class="card" id="be-photos">' + (isNew ? '<p class="help">Guarde o anúncio primeiro. Depois pode adicionar até ' + MAX_PHOTOS + ' fotos.</p>' : '') + '</div>';
  $('#be-cancel', root).addEventListener('click', function () { o.onCancel(); });
  if (!isNew) renderPhotos($('#be-photos', root), b);
  $('#be-form', root).addEventListener('submit', async function (e) {
    e.preventDefault();
    var num = function (id) { var x = $(id, root).value; return x === '' ? null : Number(x); };
    var row = {
      name: $('#be-name', root).value.trim(), category: $('#be-cat', root).value, province: $('#be-prov', root).value,
      address: $('#be-addr', root).value.trim() || null, phone: $('#be-phone', root).value.trim() || null,
      whatsapp: $('#be-wa', root).value.replace(/[^\d]/g, '') || null, email: $('#be-mail', root).value.trim() || null,
      price_kz: num('#be-price'),
      description_pt: $('#be-dpt', root).value.trim() || null, description_en: $('#be-den', root).value.trim() || null
    };
    var mp = parseMapsUrl($('#be-maps', root).value);
    if (mp.error) { toast(mp.error, true); return; }
    row.maps_url = mp.empty ? null : mp.url; row.lat = mp.empty ? null : mp.lat; row.lng = mp.empty ? null : mp.lng;
    if (o.admin) { row.status = $('#be-status', root).value; row.active = $('#be-active', root).checked; }
    var q = isNew ? sb.from('businesses').insert(Object.assign({ owner_id: o.userId }, row)).select().single() : sb.from('businesses').update(row).eq('id', b.id).select().single();
    var r = await q;
    if (r.error) { toast(errText(r.error), true); return; }
    toast('Guardado.');
    o.onSaved(r.data);
  });
}

/* Lista de pedidos de reserva. Mostra o nome do negócio quando showBiz = true. */
function reservationsTable(rows, showBiz) {
  if (!rows.length) return '<p class="help">Ainda não há pedidos.</p>';
  var st = { new: ['Novo', 'warn'], confirmed: ['Confirmado', 'ok'], declined: ['Recusado', 'bad'] };
  return '<div class="tablewrap"><table><thead><tr><th>Recebido</th>' + (showBiz ? '<th>Negócio</th>' : '') + '<th>Hóspede</th><th>Pedido</th><th>Estado</th><th></th></tr></thead><tbody>' +
    rows.map(function (r) {
      var when = r.kind === 'table' ? fmtDate(r.date_from) + ' às ' + esc(r.time_at || '') + ', ' + (r.people || '?') + ' pessoa(s)' : fmtDate(r.date_from) + ' a ' + fmtDate(r.date_to) + ', ' + (r.people || '?') + ' hóspede(s)';
      var wa = String(r.guest_phone).replace(/[^\d]/g, '');
      return '<tr><td>' + fmtDate(r.created_at) + '</td>' + (showBiz ? '<td>' + esc(r.businesses ? r.businesses.name : '') + '</td>' : '') +
        '<td>' + esc(r.guest_name) + '<br><a href="https://wa.me/' + wa + '" target="_blank" rel="noopener">' + esc(r.guest_phone) + '</a></td><td>' + when + '</td>' +
        '<td>' + badge(st[r.status][0], st[r.status][1]) + '</td>' +
        '<td><div class="row"><button class="btn sm" data-rs="confirmed" data-id="' + r.id + '">Confirmar</button><button class="btn sm danger" data-rs="declined" data-id="' + r.id + '">Recusar</button></div></td></tr>';
    }).join('') + '</tbody></table></div>';
}
function wireReservationButtons(root, reload) {
  root.querySelectorAll('[data-rs]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      var r = await sb.from('reservations').update({ status: btn.getAttribute('data-rs') }).eq('id', btn.getAttribute('data-id'));
      if (r.error) toast(errText(r.error), true); else { toast('Actualizado.'); reload(); }
    });
  });
}
