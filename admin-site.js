/* Painel do administrador: editar os textos e as imagens do site público. */
var SITE_TEXTS = [
  ['Página inicial', [['hero_phrases', 'Frases do topo (uma por linha; rodam sozinhas)', 'area'], ['hero_sub', 'Frase por baixo do título', 'area']]],
  ['Faixa de citação', [['banner_quote', 'Citação grande', 'area'], ['banner_text', 'Texto de apoio', 'area']]],
  ['Convite às empresas', [['biz_title', 'Título', 'area'], ['biz_text', 'Texto', 'area']]],
  ['Sobre nós e rodapé', [['about', 'Texto "Sobre nós"', 'big'], ['footer', 'Frase do rodapé', 'area']]]
];
var SITE_CONTACTS = [['contact_email', 'E-mail público'], ['contact_whatsapp', 'WhatsApp (com indicativo, ex. 244923000000)'], ['social_instagram', 'Instagram (utilizador ou ligação)'], ['social_facebook', 'Facebook (página ou ligação)']];
var IMG_SLOTS = [['Topo da página inicial', [['img_hero_1', 'Imagem do topo 1'], ['img_hero_2', 'Imagem do topo 2'], ['img_hero_3', 'Imagem do topo 3']]],
  ['Faixa de citação', [['img_banner', 'Imagem da faixa']]],
  ['Categorias', [['img_cat_hoteis', 'Hotéis'], ['img_cat_pousadas', 'Pousadas'], ['img_cat_hospedarias', 'Hospedarias'], ['img_cat_guesthouses', 'Guest Houses'], ['img_cat_locais', 'Locais turísticos'], ['img_cat_restaurantes', 'Restaurantes']]],
  ['Províncias', PROV.map(function (p) { return ['img_prov_' + p[0], p[1]]; })]];

async function getSite() {
  var r = await sb.from('site_content').select('value').eq('key', 'site').maybeSingle();
  if (r.error) throw r.error;
  return (r.data && r.data.value) || {};
}
async function saveSite(obj) {
  var r = await sb.from('site_content').upsert({ key: 'site', value: obj, updated_at: new Date().toISOString() });
  if (r.error) throw r.error;
}
function dflt(k) { var d = window.ANGO_DEFAULTS || {}; return d[k] || ''; }

async function viewSite(pane) {
  var S; try { S = await getSite(); } catch (e) { return fail(pane, e); }
  var D = window.ANGO_DEFAULTS || {}, tags = D.tags || {};
  function field(k, label, kind) {
    var rows = kind === 'big' ? 7 : 3;
    return '<div class="grid2"><label>' + esc(label) + ' (PT)<textarea data-k="' + k + '_pt" rows="' + rows + '">' + esc(S[k + '_pt'] != null && S[k + '_pt'] !== '' ? S[k + '_pt'] : dflt(k + '_pt')) + '</textarea></label>' +
      '<label>' + esc(label) + ' (EN)<textarea data-k="' + k + '_en" rows="' + rows + '">' + esc(S[k + '_en'] != null && S[k + '_en'] !== '' ? S[k + '_en'] : dflt(k + '_en')) + '</textarea></label></div>';
  }
  var h = '<h1>Textos do site</h1><p class="muted" style="margin:0">Mude as frases que as pessoas vêem. Se apagar um texto e gravar, o site volta à frase original.</p><form id="sitef" class="f">';
  SITE_TEXTS.forEach(function (g) { h += '<div class="card"><h2>' + esc(g[0]) + '</h2>' + g[1].map(function (f) { return field(f[0], f[1], f[2]); }).join('') + '</div>'; });
  h += '<div class="card"><h2>Contactos</h2><div class="grid2">' + SITE_CONTACTS.map(function (c) { return '<label>' + esc(c[1]) + '<input data-k="' + c[0] + '" value="' + esc(S[c[0]] || '') + '"></label>'; }).join('') + '</div></div>';
  h += '<details class="card"><summary><strong>Frases de cada província</strong></summary><div class="f" style="margin-top:12px">' + PROV.map(function (p) {
    var d = tags[p[0]] || ['', '']; return '<div class="grid2"><label>' + esc(p[1]) + ' (PT)<input data-k="tag_' + p[0] + '_pt" value="' + esc(S['tag_' + p[0] + '_pt'] || d[0]) + '"></label><label>' + esc(p[1]) + ' (EN)<input data-k="tag_' + p[0] + '_en" value="' + esc(S['tag_' + p[0] + '_en'] || d[1]) + '"></label></div>'; }).join('') + '</div></details>';
  h += '<div class="row"><button class="btn primary" type="submit">Gravar alterações</button><a class="btn" href="index.html" target="_blank" rel="noopener">Ver o site</a></div></form>';
  pane.innerHTML = h;
  document.getElementById('sitef').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      var cur = await getSite();
      pane.querySelectorAll('[data-k]').forEach(function (el) {
        var k = el.getAttribute('data-k'), v = el.value.trim(), d = dflt(k);
        if (/^tag_/.test(k)) { var m = k.match(/^tag_(.+)_(pt|en)$/), dd = (tags[m[1]] || ['', ''])[m[2] === 'en' ? 1 : 0]; d = dd; }
        if (!v || v === d) delete cur[k]; else cur[k] = v;
      });
      await saveSite(cur); toast('Gravado. O site já mostra as alterações.');
    } catch (err) { toast(errText(err), true); }
  });
}

async function viewImages(pane) {
  var S; try { S = await getSite(); } catch (e) { return fail(pane, e); }
  var h = '<h1>Imagens do site</h1><p class="muted" style="margin:0">Cada quadrado é um espaço no site. Carregue uma foto (o painel reduz o tamanho sozinho). Fotos horizontais, com pelo menos 1600 px de largura, ficam melhor no topo e na faixa de citação.</p>';
  IMG_SLOTS.forEach(function (g) {
    h += '<div class="card"><h2>' + esc(g[0]) + '</h2><div class="photos">' + g[1].map(function (s) {
      var u = S[s[0]] ? photoUrl(S[s[0]]) : '';
      return '<figure data-slot="' + s[0] + '">' + (u ? '<img src="' + esc(u) + '" alt="' + esc(s[1]) + '">' : '<div class="ph0">Sem imagem</div>') + '<figcaption class="help">' + esc(s[1]) + '</figcaption><div class="row"><label class="btn sm" style="cursor:pointer">' + (u ? 'Trocar' : 'Carregar') + '<input type="file" accept="image/*" hidden></label>' + (u ? '<button class="btn sm danger" type="button" data-rm="' + s[0] + '">Tirar</button>' : '') + '</div></figure>';
    }).join('') + '</div></div>';
  });
  pane.innerHTML = h;
  pane.querySelectorAll('figure input[type=file]').forEach(function (inp) {
    inp.addEventListener('change', async function () {
      var f = inp.files[0]; if (!f) return; var k = inp.closest('figure').getAttribute('data-slot');
      try {
        toast('A enviar...'); var path = await uploadImage('site', f), cur = await getSite(), old = cur[k];
        cur[k] = path; await saveSite(cur);
        if (old) { try { await sb.storage.from('photos').remove([old]); } catch (x) {} }
        toast('Imagem gravada.'); viewImages(pane);
      } catch (err) { toast(errText(err), true); }
    });
  });
  pane.querySelectorAll('[data-rm]').forEach(function (b) {
    b.addEventListener('click', async function () {
      var k = b.getAttribute('data-rm');
      try { var cur = await getSite(), old = cur[k]; delete cur[k]; await saveSite(cur); if (old) { try { await sb.storage.from('photos').remove([old]); } catch (x) {} } toast('Imagem retirada.'); viewImages(pane); }
      catch (err) { toast(errText(err), true); }
    });
  });
}
