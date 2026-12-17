(function(){
  /* ---------- Earthly quote builder ---------- */
  (function(){
    var CFG = {
      sample: true,
      endpoint: 'https://script.google.com/macros/s/AKfycby_UiFWGk15sWmtBjaWv6FhbgSNLAx7GiD9r2HA63Q00ezwCiwZ0PSm2tlHsjN6fHcw/exec',
      wa: '919557878068',
      gst: 18,
      validDays: 30,
      logoSetup: 3000,
      refire: { dw80: 20, dw180: 20, dw250: 20, dw300: 20, dwsaucers: 20, creamerlist: 20, dipbowllist: 20, bowlslist: 30, pastalist: 40, starterlist: 40,
        plateslist: { 6: 25, 8: 30, 10: 40, 11: 40, d: 35 } },
      moqLogo: 50, moqCustom: 100,
      slabs: [50, 100, 300],
      slabLabels: ['Less than 50', '50–100', '100–300', '300+'],
      mult: [1, 0.92, 0.85, 0.78],
      base: {
        dw80: 220, dw180: 280, dw250: 320, dw300: 360, dwsaucers: 180, creamerlist: 380,
        plateslist: { 6: 280, 8: 380, 10: 520, 11: 620, d: 450 },
        bowlslist: 420, pastalist: 650, dipbowllist: 160, starterlist: 750
      },
      rates: {}
    };
    var KEY = 'earthlyQuote', CKEY = 'earthlyQuoteContact';
    var LOGOS = [['none', 'No logo'], ['decal', 'Decal'], ['engraved', 'Engraved'], ['stamped', 'Stamped']];
    var C = { ink: 'var(--eq-ink)', acc: '#F15B43', blue: 'var(--eq-blue)', pan: 'var(--eq-pan)', mute: 'var(--eq-mute)', line: 'var(--eq-line)' };

    function load(k, d){ try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch(_){ return d; } }
    function save(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(_){} }
    var items = load(KEY, []);
    var opt = load('earthlyQuoteOpt', { incl: false, versions: 1 });
    function storeOpt(){ save('earthlyQuoteOpt', opt); }
    if (!Array.isArray(items)) items = [];
    function store(){ save(KEY, items); bar(); }
    function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function inr(n){ return '₹' + Math.round(n).toLocaleString('en-IN'); }
    function slab(q){ return q < CFG.slabs[0] ? 0 : q < CFG.slabs[1] ? 1 : q < CFG.slabs[2] ? 2 : 3; }

    function catalog(){
      var out = [];
      (window.__sheetScreens || []).forEach(function(s){
        if (!s.subs || !s.list) return;
        s.subs.forEach(function(sub, i){
          var list = s.list(i).filter(function(p){ return p && !p.soon && p.name; });
          out.push({ group: s.viewKey === 'dw' ? 'Drinkware' : 'Tableware', key: sub.key, name: sub.name, vk: s.viewKey,
            items: list.map(function(p){ return { p: p, sizes: sizesFor(p, s, sub) }; }) });
        });
      });
      return out;
    }
    function sizesFor(p, s, sub){
      if (p.route === 'rimmed') return ['6"', '8"', '10"', '11"'];
      var d = null; try { d = s.details(p); } catch(_){}
      var cap = d && d.capacity ? d.capacity : (p.size || '');
      cap = cap.replace(/^Size\s*[—–-]\s*/i, '');
      if (/pending|tbc|soon/i.test(cap)) cap = '';
      if (s.viewKey === 'dw') return [cap && /\d/.test(cap) ? cap : sub.name];
      return cap ? cap.split(/\s*[,\/]\s*/).filter(Boolean) : [''];
    }
    function rate(it){
      var r = CFG.rates[it.route], k = slab(it.qty);
      if (r){ var t = r[it.size] || r['*']; if (t && t[k] != null) return t[k]; }
      var b = CFG.base[it.cat];
      if (b && typeof b === 'object') b = b[parseInt(it.size, 10)] || b.d;
      return Math.round((b || 400) * CFG.mult[k]);
    }
    function refire(it){
      var r = CFG.refire[it.cat];
      if (r && typeof r === 'object') r = r[parseInt(it.size, 10)] || r.d;
      return r || 30;
    }
    function lineOf(it){
      var u = rate(it), l = it.logo === 'decal' ? refire(it) : 0;
      return { unit: u, logo: l, each: u + l, total: (u + l) * it.qty };
    }
    function issues(it){
      var m = [];
      if (it.logo === 'decal' && it.qty < CFG.moqLogo) m.push({ t: 'Decal logo orders start at ' + CFG.moqLogo + ' pieces.', n: CFG.moqLogo });
      if (it.colour === 'custom' && it.qty < CFG.moqCustom) m.push({ t: 'Custom colours start at ' + CFG.moqCustom + ' pieces.', n: CFG.moqCustom });
      return m;
    }
    function totals(){
      var sub = 0, logo = false, stamp = false, lead = 0;
      items.forEach(function(it){
        sub += lineOf(it).total;
        if (it.logo === 'decal') logo = true;
        if (it.logo === 'stamped') stamp = true;
        if (it.logo !== 'none') lead = Math.max(lead, 1);
        if (it.colour === 'custom') lead = 2;
      });
      var versions = Math.max(1, opt.versions || 1), setup = logo ? CFG.logoSetup * versions : 0, taxable = sub + setup, gst = taxable * CFG.gst / 100;
      return { sub: sub, setup: setup, versions: versions, decal: logo, stamp: stamp, taxable: taxable, gst: gst, total: taxable + gst,
        lead: ['Ready to ship', 'About 10 days', '30–45 days'][lead], pcs: items.reduce(function(a, x){ return a + x.qty; }, 0) };
    }
    function add(p, cat, catName, size, sizes){
      var ex = items.filter(function(x){ return x.route === p.route && x.size === size && x.cat === cat; })[0];
      if (ex) return ex;
      var it = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), route: p.route, name: p.name, cat: cat, catName: catName,
        size: size, sizes: sizes, qty: 50, colour: 'stock', logo: 'none' };
      items.push(it); store(); return it;
    }
    function importSaved(){
      var wl = []; try { wl = typeof getWishlist === 'function' ? getWishlist() : []; } catch(_){}
      if (!wl.length) return;
      var cat = catalog(), done = load('earthlyQuoteImported', []);
      wl.forEach(function(w){
        if (done.indexOf(w.id) !== -1) return;
        for (var a = 0; a < cat.length; a++){
          for (var b = 0; b < cat[a].items.length; b++){
            var c = cat[a].items[b];
            if (c.p.name === w.name || c.p.route === w.id){
              var it = add(c.p, cat[a].key, cat[a].name, c.sizes[0], c.sizes);
              if (w.qty > 1) it.qty = Math.max(it.qty, w.qty);
              done.push(w.id); a = cat.length; break;
            }
          }
        }
      });
      save('earthlyQuoteImported', done); store();
    }

    var css = document.createElement('style');
    css.textContent = [
      '#eqOv{position:fixed;inset:0;z-index:9000;background:var(--eq-bg);color:' + C.ink + ';font-family:Mulish,sans-serif;display:none;flex-direction:column}',
      '#eqOv.open{display:flex}',
      '#eqOv *{box-sizing:border-box}',
      '.eq-hd{display:flex;align-items:center;gap:8px;padding:14px 12px 12px;border-bottom:1px solid ' + C.line + '}',
      '.eq-hd h2{flex:1;margin:0;text-align:center;font:700 13px Mulish,sans-serif;letter-spacing:.16em;text-transform:uppercase}',
      '.eq-ib{width:40px;height:40px;border:0;background:none;color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}',
      '.eq-ib svg{width:22px;height:22px}',
      '.eq-steps{display:flex;gap:6px;justify-content:center;padding:10px 0 0}',
      '.eq-steps i{width:22px;height:3px;border-radius:2px;background:var(--eq-bd2)}.eq-steps i.on{background:' + C.acc + '}',
      '.eq-bd{flex:1;overflow-y:auto;padding:16px 20px 24px;-webkit-overflow-scrolling:touch}',
      '.eq-ft{padding:12px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid ' + C.line + ';background:var(--eq-bg)}',
      '.eq-sum{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;font-size:13px;color:' + C.mute + '}',
      '.eq-sum b{font-size:18px;color:' + C.ink + '}',
      '.eq-btn{display:block;width:100%;min-height:48px;border:0;border-radius:999px;background:' + C.acc + ';color:#fff;font:700 13px Mulish,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;text-align:center;text-decoration:none;line-height:48px;padding:0 20px}',
      '.eq-btn.sec{background:none;color:' + C.ink + ';border:1.5px solid ' + C.ink + ';line-height:45px;margin-top:10px}',
      '.eq-btn[disabled]{opacity:.4;cursor:default}',
      '.eq-note{margin:0 0 14px;font-size:12px;font-style:italic;color:var(--eq-mute)}',
      '.eq-card{padding:16px 0;border-bottom:1px solid ' + C.line + '}',
      '.eq-ch{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}',
      '.eq-nm{margin:0;font-size:16px;font-weight:700}.eq-ct{margin:2px 0 0;font-size:12px;color:' + C.mute + '}',
      '.eq-x{border:0;background:none;color:' + C.mute + ';font:600 12px Mulish,sans-serif;text-decoration:underline;cursor:pointer;padding:4px 0}',
      '.eq-lb{margin:14px 0 6px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:' + C.mute + '}',
      '.eq-chips{display:flex;flex-wrap:wrap;gap:6px}',
      '.eq-chip{min-height:0;padding:10px 16px;line-height:1;border-radius:999px;border:1px solid var(--eq-bd);background:var(--eq-bg);color:' + C.ink + ';font:600 13px Mulish,sans-serif;cursor:pointer}',
      '.eq-row2{display:flex;align-items:stretch;gap:9px;margin:0 -20px;padding:0 20px 2px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
      '.eq-row2::-webkit-scrollbar{display:none}',
      '.eq-row2>div{flex:none}',
      '.eq-row2 .eq-chips{flex-wrap:nowrap}',
      '.eq-row2 .eq-chip{white-space:nowrap}',
      '.eq-row2 .eq-chips{gap:4px}',
      '.eq-div{flex:none;width:1px;margin-top:34px;height:33px;background:var(--eq-bd)}',
      '.eq-chip.on{background:' + C.ink + ';border-color:' + C.ink + ';color:var(--eq-on-ink)}',
      '.eq-qty{display:flex;align-items:center;gap:0;border:1px solid var(--eq-bd);border-radius:999px;width:max-content}',
      '.eq-qty button{width:44px;height:40px;border:0;background:none;font:600 20px Mulish,sans-serif;color:' + C.ink + ';cursor:pointer}',
      '.eq-qty input{width:64px;height:40px;border:0;text-align:center;font:700 16px Mulish,sans-serif;color:' + C.ink + ';background:none;-moz-appearance:textfield}',
      '.eq-qty input::-webkit-inner-spin-button{-webkit-appearance:none}',
      '.eq-qrow{display:flex;align-items:center;gap:12px;flex-wrap:wrap}',
      '.eq-slab{font-size:12px;color:' + C.blue + ';font-weight:600}',
      '.eq-price{display:flex;justify-content:space-between;margin-top:14px;font-size:13px;color:' + C.mute + '}.eq-price b{color:' + C.ink + ';font-size:15px}',
      '.eq-warn{margin-top:10px;padding:10px 12px;background:var(--eq-warn-bg);color:var(--eq-warn-ink);font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:10px}',
      '.eq-warn button{flex:none;border:0;background:' + C.acc + ';color:#fff;font:700 11px Mulish,sans-serif;letter-spacing:.08em;padding:8px 12px;border-radius:999px;cursor:pointer}',
      '.eq-add{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;margin-top:16px;border:1.5px dashed var(--eq-bd);background:none;color:' + C.ink + ';font:700 12px Mulish,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}',
      '.eq-empty{padding:40px 10px;text-align:center;color:' + C.mute + ';font-size:14px;line-height:1.5}',
      '.eq-empty h3{margin:0 0 8px;font:500 28px "Cormorant Garamond",Georgia,serif;color:' + C.ink + '}',
      '.eq-tabs{display:flex;gap:8px;margin:0 -20px 6px;padding:0 20px 4px;overflow-x:auto;scrollbar-width:none}',
      '.eq-tabs::-webkit-scrollbar{display:none}',
      '.eq-tab{flex:none;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--eq-bd);background:var(--eq-bg);font:600 13px Mulish,sans-serif;color:' + C.ink + ';cursor:pointer;white-space:nowrap}',
      '.eq-tab.on{background:' + C.ink + ';border-color:' + C.ink + ';color:var(--eq-on-ink)}',
      '.eq-grp{margin:18px 0 4px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:' + C.acc + '}',
      '.eq-pick{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:56px;padding:10px 0;border:0;border-bottom:1px solid ' + C.line + ';background:none;text-align:left;cursor:pointer;color:' + C.ink + ';font-family:Mulish,sans-serif}',
      '.eq-pick b{display:block;font-size:15px}.eq-pick small{font-size:12px;color:' + C.mute + '}',
      '.eq-pick span.ad{flex:none;width:32px;height:32px;border-radius:50%;border:1.5px solid ' + C.ink + ';display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1}',
      '.eq-pick.in span.ad{background:' + C.ink + ';color:var(--eq-on-ink)}',
      '.eq-tbl{width:100%;border-collapse:collapse;font-size:13px}',
      '.eq-tbl td{padding:10px 0;border-bottom:1px solid ' + C.line + ';vertical-align:top}',
      '.eq-tbl td:last-child{text-align:right;white-space:nowrap;padding-left:12px}',
      '.eq-tbl td:only-child{text-align:left;white-space:normal;padding-left:0}',
      '.eq-tbl small{display:block;color:' + C.mute + ';font-size:12px;margin-top:2px}',
      '.eq-tot td{border:0;padding:5px 0;color:' + C.mute + '}.eq-tot.big td{padding-top:10px;font-size:16px;font-weight:800;color:' + C.ink + '}',
      '.eq-box{margin:16px 0 0;padding:14px 16px;background:' + C.pan + ';font-size:13px;line-height:1.5}',
      '.eq-box p{margin:0}.eq-box p+p{margin-top:6px}',
      '.eq-box h4{margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:' + C.acc + '}',
      '.eq-f{display:block;margin:0 0 14px}',
      '.eq-f span{display:block;margin-bottom:6px;font-size:12px;font-weight:700;color:' + C.ink + '}',
      '.eq-f span em{font-weight:400;font-style:normal;color:' + C.mute + '}',
      '.eq-f input{width:100%;height:48px;padding:0 14px;border:1px solid var(--eq-bd);border-radius:10px;font:16px Mulish,sans-serif;color:' + C.ink + ';background:var(--eq-bg)}',
      '.eq-f input:focus{outline:2px solid ' + C.blue + ';outline-offset:1px}',
      '.eq-err{margin:-6px 0 12px;font-size:13px;color:#C0392B}',
      '.eq-ref{margin:4px 0 2px;font:500 34px "Cormorant Garamond",Georgia,serif;line-height:1.05}',
      '.eq-meta{margin:0 0 16px;font-size:12px;color:' + C.mute + '}',
      '.eq-link{display:block;margin:14px auto 0;border:0;background:none;color:' + C.ink + ';font:600 13px Mulish,sans-serif;text-decoration:underline;cursor:pointer}',
      '#eqBar{position:fixed;right:12px;top:calc(env(safe-area-inset-top) + 12px);z-index:8000;display:none;align-items:center;gap:8px;padding:0 5px 0 14px;height:40px;border:0;border-radius:999px;background:' + C.ink + ';color:var(--eq-on-ink);font:700 12px Mulish,sans-serif;letter-spacing:.12em;text-transform:uppercase;box-shadow:0 6px 20px rgba(11,37,30,.28);cursor:pointer;white-space:nowrap}',
      '#eqBar.show{display:flex}',
      '.eq-badge{position:absolute;top:2px;left:calc(50% + 6px);min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:' + C.acc + ';color:#fff;font:700 10px Mulish,sans-serif;display:flex;align-items:center;justify-content:center;line-height:1}',
      '#eqBar b{display:inline-flex;align-items:center;height:30px;padding:0 12px;border-radius:999px;background:' + C.acc + '}',
      '.eq-addq{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;margin-top:12px;border:0;border-radius:999px;background:' + C.acc + ';color:#fff;font:700 12px Mulish,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}',
      '.eq-addq.in{background:' + C.ink + ';color:var(--eq-on-ink)}',
      '.eq-sticky{position:sticky;bottom:0;z-index:6;margin:0 -20px;padding:10px 20px calc(10px + env(safe-area-inset-bottom));background:var(--eq-bg);border-top:1px solid ' + C.line + '}',
      '.eq-sticky .eq-addq{margin-top:0}',
      '.eq-inline{margin-left:auto;flex:none;align-self:center;padding-left:12px}',
      '.eq-inline .eq-addq{width:auto;min-height:32px;margin:0;padding:0 14px;font-size:10px;letter-spacing:.12em;white-space:nowrap}',
      '@media (prefers-reduced-motion:reduce){#eqOv *{transition:none!important}}'
    ].join('\n');
    document.head.appendChild(css);

    var ov = document.createElement('div'); ov.id = 'eqOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Your quote');
    ov.innerHTML = '<div class="eq-hd"><button class="eq-ib" type="button" data-eq="back" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><h2 id="eqTitle">Your quote</h2><button class="eq-ib" type="button" data-eq="close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="eq-steps" id="eqSteps"><i></i><i></i><i></i></div><div class="eq-bd" id="eqBody"></div><div class="eq-ft" id="eqFoot"></div>';
    document.body.appendChild(ov);
    var barEl = document.createElement('button'); barEl.id = 'eqBar'; barEl.type = 'button';
    document.body.appendChild(barEl);
    barEl.addEventListener('click', function(){ open('list'); });

    var body = ov.querySelector('#eqBody'), foot = ov.querySelector('#eqFoot'), title = ov.querySelector('#eqTitle'), steps = ov.querySelector('#eqSteps');
    var step = 'list', pickTab = 0, history = [], last = null;

    function bar(){
      var n = items.length;
      barEl.innerHTML = 'Quote · ' + n + ' <b>View</b>';
      barEl.classList.remove('show');
      var nv = document.getElementById('navSaved');
      if (nv){ var bd = nv.querySelector('.eq-badge'); if (!bd){ bd = document.createElement('span'); bd.className = 'eq-badge'; nv.style.position = 'relative'; nv.appendChild(bd); } bd.textContent = n; bd.style.display = n ? 'flex' : 'none'; }
      document.querySelectorAll('[data-eq-route]').forEach(function(b){
        var inq = items.some(function(x){ return x.route === b.getAttribute('data-eq-route'); });
        b.classList.toggle('in', inq);
        b.textContent = inq ? '✓ In quote' : '+ Add to quote';
      });
    }
    function stickyOn(){ return Array.prototype.some.call(document.querySelectorAll('.expanded'), function(s){ return !!s.offsetParent; }); }
    function open(s){ history = []; ov.classList.add('open'); document.documentElement.style.overflow = 'hidden'; if (s === 'list') importSaved(); go(items.length || s === 'pick' ? s : 'list'); bar(); }
    function close(){ ov.classList.remove('open'); document.documentElement.style.overflow = ''; bar(); }
    function go(s, back){ if (!back && step !== s && ov.classList.contains('open')) history.push(step); step = s; draw(); body.scrollTop = 0; }

    ov.addEventListener('click', function(e){
      var t = e.target.closest('[data-eq]'); if (!t) return;
      var a = t.getAttribute('data-eq'), id = t.getAttribute('data-id'), it = items.filter(function(x){ return x.id === id; })[0];
      if (a === 'close'){ close(); return; }
      if (a === 'back'){ if (history.length) go(history.pop(), true); else close(); return; }
      if (a === 'pick'){ go('pick'); return; }
      if (a === 'tab'){ pickTab = +t.getAttribute('data-i'); draw(); return; }
      if (a === 'addp'){
        var cat = catalog()[+t.getAttribute('data-c')], c = cat && cat.items[+t.getAttribute('data-p')];
        if (!c) return;
        var ex = items.filter(function(x){ return x.route === c.p.route && x.cat === cat.key; });
        if (ex.length) items = items.filter(function(x){ return ex.indexOf(x) === -1; }), store();
        else add(c.p, cat.key, cat.name, c.sizes[0], c.sizes);
        draw(); return;
      }
      if (a === 'done'){ go('list'); return; }
      if (!it && a !== 'gst' && a !== 'vminus' && a !== 'vplus' && a !== 'review' && a !== 'details' && a !== 'submit' && a !== 'copy' && a !== 'edit' && a !== 'new') return;
      if (a === 'rm'){ items = items.filter(function(x){ return x !== it; }); store(); draw(); return; }
      if (a === 'size'){ it.size = t.getAttribute('data-v'); store(); draw(); return; }
      if (a === 'col'){ it.colour = t.getAttribute('data-v'); store(); draw(); return; }
      if (a === 'logo'){ it.logo = t.getAttribute('data-v'); store(); draw(); return; }
      if (a === 'minus'){ it.qty = Math.max(1, it.qty - 10); store(); draw(); return; }
      if (a === 'plus'){ it.qty = it.qty + 10; store(); draw(); return; }
      if (a === 'gst'){ opt.incl = t.getAttribute('data-v') === '1'; storeOpt(); draw(); return; }
      if (a === 'vminus'){ opt.versions = Math.max(1, (opt.versions || 1) - 1); storeOpt(); draw(); return; }
      if (a === 'vplus'){ opt.versions = Math.min(20, (opt.versions || 1) + 1); storeOpt(); draw(); return; }
      if (a === 'fix'){ it.qty = +t.getAttribute('data-v'); store(); draw(); return; }
      if (a === 'review'){ go('review'); return; }
      if (a === 'details'){ go('details'); return; }
      if (a === 'submit'){ submit(); return; }
      if (a === 'copy'){ copyQuote(t); return; }
      if (a === 'edit'){ history = []; go('list', true); return; }
      if (a === 'new'){ items = []; last = null; store(); history = []; go('list', true); return; }
    });
    ov.addEventListener('change', function(e){
      var t = e.target; if (!t.hasAttribute('data-qty')) return;
      var it = items.filter(function(x){ return x.id === t.getAttribute('data-qty'); })[0];
      if (!it) return;
      it.qty = Math.max(1, Math.min(100000, parseInt(t.value, 10) || 1)); store(); draw();
    });

    function chip(a, id, v, label, on){ return '<button type="button" class="eq-chip' + (on ? ' on' : '') + '" data-eq="' + a + '" data-id="' + id + '" data-v="' + esc(v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(label) + '</button>'; }
    function sampleNote(){ return CFG.sample ? '<p class="eq-note">Sample rates for preview. Final rates are confirmed by the Earthly team.</p>' : ''; }
    function stepDots(n){ Array.prototype.forEach.call(steps.children, function(d, i){ d.classList.toggle('on', i <= n); }); steps.style.display = n < 0 ? 'none' : ''; }

    function draw(){
      var T = totals();
      if (step === 'list'){
        title.textContent = 'Your quote'; stepDots(0);
        if (!items.length){
          body.innerHTML = '<div class="eq-empty"><h3>Start your quote</h3><p>Pick the pieces you need and choose quantities and finishes. We’ll send you a quote on WhatsApp.</p></div><button type="button" class="eq-add" data-eq="pick">+ Add pieces</button>';
          foot.innerHTML = '<button type="button" class="eq-btn" data-eq="pick">Choose pieces</button>';
          return;
        }
        body.innerHTML = items.map(function(it){
          var k = slab(it.qty), nx = k < 3 ? CFG.slabs[k] : 0, warn = issues(it);
          var sizes = (it.sizes || [it.size]).filter(function(s){ return s; });
          return '<div class="eq-card"><div class="eq-ch"><div><p class="eq-nm">' + esc(it.name) + '</p><p class="eq-ct">' + (it.size && sizes.length < 2 && /ml/.test(it.catName) ? esc(it.size) : esc(it.catName) + (it.size && sizes.length < 2 ? ' · ' + esc(it.size) : '')) + '</p></div><button type="button" class="eq-x" data-eq="rm" data-id="' + it.id + '">Remove</button></div>' +
            (sizes.length > 1 ? '<p class="eq-lb">Size</p><div class="eq-chips">' + sizes.map(function(s){ return chip('size', it.id, s, s, s === it.size); }).join('') + '</div>' : '') +
            '<p class="eq-lb">Quantity</p><div class="eq-qrow"><div class="eq-qty"><button type="button" data-eq="minus" data-id="' + it.id + '" aria-label="Less">−</button><input type="number" inputmode="numeric" min="1" value="' + it.qty + '" data-qty="' + it.id + '" aria-label="Quantity"><button type="button" data-eq="plus" data-id="' + it.id + '" aria-label="More">+</button></div>' +
            '<span class="eq-slab">' + (nx ? 'Better rates from ' + nx + ' pieces' : 'Our best rates') + '</span></div>' +
            '<div class="eq-row2"><div><p class="eq-lb">Colour</p><div class="eq-chips">' + chip('col', it.id, 'stock', 'Stock', it.colour === 'stock') + chip('col', it.id, 'custom', 'Custom', it.colour === 'custom') + '</div></div><span class="eq-div" aria-hidden="true"></span>' +
            '<div><p class="eq-lb">Logo</p><div class="eq-chips">' + LOGOS.map(function(l){ return chip('logo', it.id, l[0], { none: 'None', decal: 'Decal', engraved: 'Engrave', stamped: 'Stamp' }[l[0]], it.logo === l[0]); }).join('') + '</div></div></div>' +
            warn.map(function(w){ return '<div class="eq-warn"><span>' + esc(w.t) + '</span><button type="button" data-eq="fix" data-id="' + it.id + '" data-v="' + w.n + '">Make it ' + w.n + '</button></div>'; }).join('') +
            '</div>';
        }).join('') + (T.decal ? '<div class="eq-card"><p class="eq-nm">Logo versions</p><p class="eq-ct" style="line-height:1.5">How many logo designs or colourways should we prepare? The same design in another colour counts as a new version.</p><div class="eq-qrow" style="margin-top:12px"><div class="eq-qty"><button type="button" data-eq="vminus" aria-label="Fewer versions">−</button><input type="number" value="' + T.versions + '" readonly aria-label="Logo versions"><button type="button" data-eq="vplus" aria-label="More versions">+</button></div></div></div>' : '') +
          '<button type="button" class="eq-add" data-eq="pick">+ Add more pieces</button>';
        body.querySelectorAll('.eq-row2').forEach(function(r){ var on = r.querySelector('[data-eq=logo].on'); if (on && on.offsetLeft + on.offsetWidth > r.clientWidth) r.scrollLeft = on.offsetLeft + on.offsetWidth - r.clientWidth + 20; });
        var bad = items.some(function(x){ return issues(x).length; });
        foot.innerHTML = '<div class="eq-sum"><span>' + items.length + ' item' + (items.length === 1 ? '' : 's') + '</span><b>' + T.pcs + ' pieces</b></div><button type="button" class="eq-btn" data-eq="review"' + (bad ? ' disabled' : '') + '>' + (bad ? 'Check minimum quantities' : 'Continue') + '</button>';
      }
      else if (step === 'pick'){
        title.textContent = 'Add pieces'; stepDots(0);
        var cat = catalog(); if (pickTab >= cat.length) pickTab = 0;
        body.innerHTML = '<div class="eq-tabs">' + cat.map(function(c, i){ return '<button type="button" class="eq-tab' + (i === pickTab ? ' on' : '') + '" data-eq="tab" data-i="' + i + '">' + esc(c.name) + '</button>'; }).join('') + '</div>' +
          (cat[pickTab] ? '<p class="eq-grp">' + esc(cat[pickTab].group) + ' · ' + esc(cat[pickTab].name) + '</p>' + cat[pickTab].items.map(function(c, j){
            var inq = items.some(function(x){ return x.route === c.p.route && x.cat === cat[pickTab].key; });
            return '<button type="button" class="eq-pick' + (inq ? ' in' : '') + '" data-eq="addp" data-c="' + pickTab + '" data-p="' + j + '"><span><b>' + esc(c.p.name) + '</b><small>' + esc(c.sizes.filter(Boolean).join(', ')) + '</small></span><span class="ad">' + (inq ? '✓' : '+') + '</span></button>';
          }).join('') : '<p class="eq-empty">Loading pieces…</p>');
        foot.innerHTML = '<div class="eq-sum"><span>' + items.length + ' in your quote</span></div><button type="button" class="eq-btn" data-eq="done"' + (items.length ? '' : ' disabled') + '>Done</button>';
      }
      else if (step === 'review' || step === 'details'){
        title.textContent = 'Confirm'; stepDots(1);
        var c = load(CKEY, {});
        body.innerHTML = '<p class="eq-lb" style="margin-top:0">Your pieces</p>' + summary(items) + '<button type="button" class="eq-link" style="margin:10px 0 0" data-eq="edit">Edit pieces</button>' + terms(T) +
          '<p class="eq-lb" style="margin-top:26px">Your details</p><p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:' + C.mute + '">We’ll work out your quote and send it to you on WhatsApp. Add a phone number or an email so we can reach you.</p>' +
          fld('eqPhone', 'Phone', ' (WhatsApp)', 'tel', c.phone, 'tel') + fld('eqEmail', 'Email', '', 'email', c.email, 'email') + '<div id="eqErr"></div>' +
          fld('eqName', 'Name', ' (optional)', 'text', c.name, 'name') + fld('eqBiz', 'Business', ' (optional)', 'text', c.biz, 'organization') + fld('eqCity', 'City', ' (optional)', 'text', c.city, 'address-level2');
        foot.innerHTML = '<a class="eq-btn" id="eqSend" href="#" target="_blank" rel="noopener">Send quote request on WhatsApp</a>';
        foot.querySelector('#eqSend').addEventListener('click', submit);
        body.querySelectorAll('input').forEach(function(i){ i.addEventListener('input', function(){ var e = body.querySelector('#eqErr'); if (e) e.innerHTML = ''; }); });
      }
      else if (step === 'done' && last){
        title.textContent = 'Request sent'; stepDots(2);
        var q = last;
        body.innerHTML = '<p class="eq-lb" style="margin-top:0">Quote request</p><p class="eq-ref">' + esc(q.ref) + '</p><p class="eq-meta">' + esc(q.date) + (q.c.biz ? ' · ' + esc(q.c.biz) : '') + '</p>' +
          '<div class="eq-box" style="margin:0 0 18px"><h4>What happens next</h4><p>Your request has opened in WhatsApp. Press send there, and we’ll reply with your quote, usually within a day.</p></div>' +
          summary(q.items, q.T) + terms(q.T);
        foot.innerHTML = '<a class="eq-btn" href="' + waHref(q) + '" target="_blank" rel="noopener">Open WhatsApp again</a><button type="button" class="eq-btn sec" data-eq="copy">Copy request</button><button type="button" class="eq-link" data-eq="new">Start a new quote</button>';
      }
    }
    function fld(id, label, opt, type, val, ac){ return '<label class="eq-f" for="' + id + '"><span>' + label + '<em>' + opt + '</em></span><input id="' + id + '" type="' + type + '" autocomplete="' + ac + '" value="' + esc(val || '') + '"></label>'; }
    function bits(it){ return [it.size, it.qty + ' pieces', it.colour === 'custom' ? 'Custom colour' : 'In-stock colour', it.logo !== 'none' ? it.logo.charAt(0).toUpperCase() + it.logo.slice(1) + ' logo' : 'No logo'].filter(Boolean).join(' · '); }
    function summary(list, T){
      T = T || totals();
      return '<table class="eq-tbl"><tbody>' + list.map(function(it){ return '<tr><td><b>' + esc(it.name) + '</b><small>' + esc(bits(it)) + '</small></td></tr>'; }).join('') +
        (T.decal ? '<tr><td><b>Logo versions</b><small>' + T.versions + '</small></td></tr>' : '') + '</tbody></table>';
    }
    function terms(T){
      return '<div class="eq-box"><h4>Good to know</h4><p>Lead time: <b>' + esc(T.lead) + '</b>' + (T.lead === 'Ready to ship' ? ' for in-stock colours without a logo.' : '. We’ll confirm exact timelines.') + '</p><p>Rates depend on quantity, size and finish. Logo setup and firing are quoted separately. Shipping is charged at actual cost.</p><p>50% advance to start, 50% before dispatch.</p></div>';
    }
    function submit(e){
      var a = e.currentTarget;
      var g = function(id){ var x = body.querySelector('#' + id); return x ? x.value.trim() : ''; };
      var c = { phone: g('eqPhone'), email: g('eqEmail'), name: g('eqName'), biz: g('eqBiz'), city: g('eqCity') };
      var okP = c.phone.replace(/\D/g, '').length >= 10, okE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email);
      var err = body.querySelector('#eqErr');
      var stop = function(msg, id){ e.preventDefault(); err.innerHTML = '<p class="eq-err">' + msg + '</p>'; var f = body.querySelector('#' + id); if (f){ f.focus(); f.scrollIntoView({ block: 'center' }); } };
      if (!okP && !okE) return stop('Add a phone number or an email so we can send your quote.', c.phone ? 'eqPhone' : 'eqPhone');
      if (c.phone && !okP) return stop('Check the phone number: it needs at least 10 digits.', 'eqPhone');
      if (c.email && !okE) return stop('Check the email address.', 'eqEmail');
      save(CKEY, c);
      var d = new Date(), pad = function(n){ return (n < 10 ? '0' : '') + n; };
      var ref = 'EI-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      last = { ref: ref, date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), c: c, items: JSON.parse(JSON.stringify(items)), T: totals() };
      var log = load('earthlyQuotes', []); log.push({ ref: ref, at: d.getTime() }); save('earthlyQuotes', log.slice(-20));
      a.href = waHref(last);
      if (CFG.endpoint){
        try {
          fetch(CFG.endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({
            ref: ref, date: d.toISOString(), phone: c.phone, email: c.email, name: c.name, business: c.biz, city: c.city, logoVersions: last.T.decal ? last.T.versions : 0,
            items: last.items.map(function(it){ return { name: it.name, size: it.size, qty: it.qty, colour: it.colour, logo: it.logo }; }),
            lead: last.T.lead, text: quoteText(last)
          }) }).catch(function(){});
        } catch(_){}
      }
      setTimeout(function(){ go('done'); }, 60);
    }
    function quoteText(q){
      var c = q.c, L = [];
      L.push('Hi Earthly India, I’d like a quote for these pieces.');
      L.push(''); L.push('Request ' + q.ref + ' · ' + q.date);
      [['Name', c.name], ['Business', c.biz], ['City', c.city], ['Phone', c.phone], ['Email', c.email]].forEach(function(r){ if (r[1]) L.push(r[0] + ': ' + r[1]); });
      L.push('');
      q.items.forEach(function(it, i){ L.push((i + 1) + '. ' + it.name + ' — ' + bits(it)); });
      if (q.T.decal) L.push('Logo versions: ' + q.T.versions);
      return L.join('\n');
    }
    function waHref(q){ return 'https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(quoteText(q)); }
    function copyQuote(btn){
      if (!last) return;
      var txt = quoteText(last);
      var ok = function(){ btn.textContent = 'Copied'; setTimeout(function(){ btn.textContent = 'Copy request'; }, 1800); };
      try { navigator.clipboard.writeText(txt).then(ok, function(){ btn.textContent = 'Copy not available'; }); } catch(_){ btn.textContent = 'Copy not available'; }
    }

    var pop = document.createElement('div'); pop.id = 'eqPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Added to quote');
    document.body.appendChild(pop);
    var popCss = document.createElement('style');
    popCss.textContent = '#eqPop{position:fixed;inset:0;z-index:8800;display:none;align-items:flex-end;justify-content:center;background:rgba(11,37,30,.35);font-family:Mulish,sans-serif}' +
      '#eqPop.open{display:flex}' +
      '#eqPop .eq-pc{width:100%;max-width:520px;background:var(--eq-bg);color:' + C.ink + ';border-radius:18px 18px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(11,37,30,.18)}' +
      '#eqPop .eq-pk{margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:' + C.acc + '}' +
      '#eqPop .eq-pn{margin:0 0 6px;font:500 26px "Cormorant Garamond",Georgia,serif;line-height:1.1}' +
      '#eqPop .eq-pt{margin:0 0 18px;font-size:13px;line-height:1.5;color:' + C.mute + '}' +
      '#eqPop .eq-btn.sec{margin-top:10px}' +
      '@media (prefers-reduced-motion:no-preference){#eqPop.open .eq-pc{animation:eqUp .28s cubic-bezier(.22,.8,.28,1)}@keyframes eqUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}}';
    document.head.appendChild(popCss);
    function popup(name){
      var n = items.length;
      pop.innerHTML = '<div class="eq-pc"><p class="eq-pk">Added to your quote</p><p class="eq-pn">' + esc(name) + '</p><p class="eq-pt">' + n + ' piece' + (n === 1 ? '' : 's') + ' in your quote so far. You can set sizes, quantities, colours and logos before you send it.</p><button type="button" class="eq-btn" data-pop="go">View quote</button><button type="button" class="eq-btn sec" data-pop="stay">Keep browsing</button></div>';
      pop.classList.add('open');
      var b = pop.querySelector('[data-pop=stay]'); if (b) b.focus();
    }
    pop.addEventListener('click', function(e){
      var t = e.target.closest('[data-pop]');
      if (t && t.getAttribute('data-pop') === 'go'){ pop.classList.remove('open'); open('list'); return; }
      if (t || e.target === pop){ pop.classList.remove('open'); bar(); }
    });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && pop.classList.contains('open')){ pop.classList.remove('open'); bar(); } });

    window.EQ = {
      open: open,
      button: function(p, vk, catKey, catName, sizes){
        var b = document.createElement('button'); b.type = 'button'; b.className = 'eq-addq';
        b.setAttribute('data-eq-route', p.route || p.name);
        b.textContent = '+ Add to quote';
        b.addEventListener('click', function(ev){
          ev.preventDefault(); ev.stopPropagation();
          var inq = items.filter(function(x){ return x.route === (p.route || p.name); })[0];
          if (inq){ open('list'); return; }
          add({ route: p.route || p.name, name: p.name }, catKey, catName, sizes[0], sizes);
          popup(p.name);
        });
        setTimeout(bar, 0);
        return b;
      },
      sizes: sizesFor
    };

    function hookNav(){
      var n = document.getElementById('navSaved');
      if (!n || n.__eq) return;
      n.__eq = true;
      n.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h4"/></svg>Quote';
      n.addEventListener('click', function(e){ e.preventDefault(); e.stopImmediatePropagation(); var s = document.getElementById('savedSheet'); if (s) s.classList.remove('open'); open('list'); }, true);
    }
    hookNav();
    (window.__eqSlots || []).forEach(function(x){ if (x.slot.isConnected) x.slot.appendChild(window.EQ.button(x.p, x.vk, x.key, x.name, x.sizes)); });
    window.__eqSlots = [];
    document.addEventListener('DOMContentLoaded', hookNav);
    bar();
  })();

})();
