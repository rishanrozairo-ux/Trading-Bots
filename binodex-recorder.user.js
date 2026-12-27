// ==UserScript==
// @name         Binodex data recorder (for the OTC Signal Desk)
// @namespace    trading-bots
// @version      1.4
// @description  Records a short sample of the MARKET DATA your Binodex page already receives (pairs, prices, candles, payouts), with login and account details removed, so the Signal Desk can learn Binodex's format. Read-only: it never sends anything and never trades.
// @match        *://binodex.com/*
// @match        *://*.binodex.com/*
// @match        *://binodex.io/*
// @match        *://*.binodex.io/*
// @match        *://binodex.app/*
// @match        *://*.binodex.app/*
// @run-at       document-start
// @inject-into  page
// @grant        none
// ==/UserScript==
/*
  How to use:
  1. Install, then open Binodex and log in (demo is fine). A small "REC" box shows bottom-left.
  2. Open a pair on the 1-minute chart. Switch to a second pair, and back. Wait about 2 minutes.
  3. Tap "Save sample": a file binodex-sample-....json downloads. Send that file.
  4. Turn this script off in Tampermonkey when done (it is only for collecting the sample).
  If your Binodex address is different, add a matching @match line above.
  Nothing leaves your computer except the file you choose to send. Removed before saving: anything that
  looks like a token, session, password, e-mail, phone, account / user id, balance or cookie, and long
  random-looking strings. Only messages with market data (pair names or price / candle numbers) are kept.
*/
(function () {
  'use strict';
  const MAX = 4000, MAXLEN = 60000;
  const rec = [], t0 = Date.now();
  let nWs = 0, nHttp = 0, kept = 0, dropped = 0;

  /* ---------- clean-up: keep market data, remove anything personal ---------- */
  const BADKEY = /token|auth|session|sess|passw|pwd|secret|cookie|email|e_mail|phone|mobile|balance|wallet|account|acct|user_?id|uid|login|jwt|bearer|signature|sign|hash|ip_?addr|device|fingerprint|kyc|first_?name|last_?name|full_?name|address|card|iban|deposit|withdraw/i;
  const BADURL = /login|logout|auth|token|session|profile|user|account|balance|wallet|deposit|withdraw|payment|kyc|password|register|verify|captcha|support|chat|trade|order|position|notification|copy|ai-|contest|config|referr|affil|bonus|promo|history|transaction|my/i;
  const GOODURL = /kline|candle|pair|asset|symbol|instrument|quote|tick|chart|graphic|market|price|payout/i;   // market data only
  const JWT = /^ey[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./, EMAIL = /[^\s@"]+@[^\s@"]+\.[a-z]{2,}/i, PHONE = /\+\d{7,15}/;
  function cleanStr(s) {
    if (JWT.test(s) || EMAIL.test(s) || PHONE.test(s)) return '[removed]';
    if (s.length >= 24 && !/\s/.test(s) && /[0-9]/.test(s) && /[a-zA-Z]/.test(s) && !/[\/_:]/.test(s.slice(0, 8))) return '[removed]';   // long random-looking id / key
    return s;
  }
  function clean(v, d) {
    d = d || 0; if (d > 12) return '[deep]';
    if (typeof v === 'string') return cleanStr(v);
    if (Array.isArray(v)) return v.slice(0, 400).map(x => clean(x, d + 1)).concat(v.length > 400 ? ['[+' + (v.length - 400) + ' more]'] : []);
    if (v && typeof v === 'object') { const o = {}; let n = 0; for (const k in v) { if (++n > 200) { o['[more]'] = true; break; } o[k] = BADKEY.test(k) ? '[removed]' : clean(v[k], d + 1); } return o; }
    return v;
  }
  const SYM = /\b[A-Z]{3}[\/_\-]?[A-Z]{3}(?:[_\-\s]?\(?OTC\)?)?\b|otc/i;
  function marketish(s) {   // pair names, or several price-like / timestamp numbers
    if (SYM.test(s)) return true;
    const prices = s.match(/\b\d{1,5}\.\d{2,6}\b/g), ts = s.match(/\b1[6-9]\d{8}(?:\d{3})?\b/g);
    return !!(prices && prices.length >= 3) || !!(ts && prices && prices.length >= 1);
  }
  function qry(u) { const q = []; u.searchParams.forEach((v, k) => { if (!BADKEY.test(k) && v.length < 30) q.push(k + '=' + cleanStr(v)); }); return q.length ? '?' + q.join('&') : ''; }
  function trimBig(j) {   // a long list (all pairs, 5000 candles): keep the first 8 and the last 3, say how many
    const cut = a => a.length > 12 ? a.slice(0, 8).concat(['[' + (a.length - 11) + ' more]'], a.slice(-3)) : a;
    if (Array.isArray(j)) return cut(j);
    if (j && typeof j === 'object') { const o = {}; for (const k in j) o[k] = Array.isArray(j[k]) ? cut(j[k]) : j[k]; return o; }
    return j;
  }
  function parse(text) {   // JSON, or Socket.IO style "42[...]" / "451-[...]"
    const s = String(text);
    try { return { j: JSON.parse(s) }; } catch (e) {}
    const m = s.match(/^(\d+)(-?)(\[.*|\{.*)$/s);
    if (m) { try { return { pre: m[1] + m[2], j: JSON.parse(m[3]) }; } catch (e) {} }
    return null;
  }
  function add(kind, src, data) {
    if (rec.length >= MAX) { dropped++; return; }
    let text = typeof data === 'string' ? data : null, bin = null;
    if (text == null) {
      try {
        const u8 = data instanceof ArrayBuffer ? new Uint8Array(data) : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : null;
        if (!u8) return;
        const dec = new TextDecoder('utf-8', { fatal: false }).decode(u8);
        if (/^[\x09\x0a\x0d\x20-\x7e\u00a0-\uffff]*$/.test(dec.slice(0, 200)) && /[\[{]/.test(dec.slice(0, 20))) text = dec;
        else { bin = { bytes: u8.length, hex: Array.from(u8.slice(0, 64)).map(b => b.toString(16).padStart(2, '0')).join('') }; }
      } catch (e) { return; }
    }
    if (bin) { if (rec.filter(r => r.bin).length < 40) { rec.push({ t: Date.now() - t0, kind, src, bin }); kept++; } return; }
    if (!text || !marketish(text)) { dropped++; return; }
    const p = parse(text);
    const item = { t: Date.now() - t0, kind, src };
    if (p) { item.pre = p.pre; item.json = clean(trimBig(p.j)); } else item.text = cleanStr(text.slice(0, 2000));
    const js = JSON.stringify(item); if (js.length > MAXLEN) { item.json = '[too big: ' + js.length + ' chars]'; item.head = cleanStr(text.slice(0, 3000)); }
    rec.push(item); kept++; draw();
  }

  /* ---------- listen (read-only) ---------- */
  const WS = window.WebSocket;
  if (WS) {
    const Wrapped = function (url, prot) {
      const ws = prot !== undefined ? new WS(url, prot) : new WS(url);
      let host = ''; try { const u = new URL(url, location.href); host = u.host + u.pathname; } catch (e) {}
      nWs++; rec.push({ t: Date.now() - t0, kind: 'ws-open', src: host }); draw();
      ws.addEventListener('message', ev => { try { add('ws-in', host, ev.data); } catch (e) {} });
      const send = ws.send; ws.send = function (d) { try { add('ws-out', host, d); } catch (e) {} return send.apply(this, arguments); };
      return ws;
    };
    Wrapped.prototype = WS.prototype; Object.assign(Wrapped, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
    window.WebSocket = Wrapped;
  }
  const W = window.Worker;
  if (W) {
    const WW = function (url, opts) {
      const w = opts !== undefined ? new W(url, opts) : new W(url);
      let name = ''; try { name = String(url instanceof URL ? url.href : url).split('/').pop().split('?')[0]; } catch (e) {}
      if (/market|graphic|quote|price|stream|socket/i.test(name) && !/user/i.test(name)) {   // chart: socketWorker; price bar: marketStream (not the account worker)
        nWs++; rec.push({ t: Date.now() - t0, kind: 'worker-open', src: name }); draw();
        let nIn = 0;
        w.addEventListener('message', ev => { try { if (nIn++ < 1500) addObj('worker-in', name, ev.data); } catch (e) {} });
        const pm = w.postMessage; w.postMessage = function (d) { try { addObj('worker-out', name, d); } catch (e) {} return pm.apply(this, arguments); };
      }
      return w;
    };
    WW.prototype = W.prototype; window.Worker = WW;
  }
  function addObj(kind, src, d) {
    if (rec.length >= MAX) { dropped++; return; }
    if (typeof d === 'string') return add(kind, src, d);
    let js; try { js = JSON.stringify(d); } catch (e) { return; }
    if (!js || js.length > MAXLEN) { dropped++; return; }
    rec.push({ t: Date.now() - t0, kind, src, json: clean(trimBig(d)) }); kept++; draw();
  }
  const F = window.fetch;
  if (F) window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input && input.url || '';
    return F.apply(this, arguments).then(res => {
      try {
        const u = new URL(url, location.href);
        if (!BADURL.test(u.pathname) && GOODURL.test(u.pathname) && /json|text/.test(res.headers.get('content-type') || '')) {
          nHttp++; res.clone().text().then(t => add('http', u.host + u.pathname + qry(u), t)).catch(() => {});
        }
      } catch (e) {}
      return res;
    });
  };
  const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, url) { this.__rurl = url; return XO.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', () => {
      try {
        const u = new URL(this.__rurl, location.href);
        if (!BADURL.test(u.pathname) && GOODURL.test(u.pathname) && (this.responseType === '' || this.responseType === 'text')) { nHttp++; add('http', u.host + u.pathname + qry(u), this.responseText); }
      } catch (e) {}
    });
    return XS.apply(this, arguments);
  };

  /* ---------- small box: count + Save sample ---------- */
  let box = null;
  function draw() {
    if (!box) return;
    const secs = Math.floor((Date.now() - t0) / 1000);
    box.querySelector('#bdr-c').textContent = `${kept} market messages · ${nWs} live feed(s) · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  }
  function save() {
    const out = { recorder: '1.4', saved: new Date().toISOString(), page: location.host + location.pathname, title: document.title.slice(0, 80),
      ua: navigator.userAgent.replace(/\(.*?\)/, '()'), counts: { kept, dropped, ws: nWs, http: nHttp }, items: rec };
    const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'binodex-sample-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function mount() {
    if (box && box.isConnected) return;
    if (!document.body) return;
    if (box) { document.body.appendChild(box); return; }   // the page replaced its content: put the box back
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:2147483647;background:#0b2230;color:#e6f4f8;border:2px solid #ff6b70;border-radius:10px;padding:8px 10px;font:12px system-ui,sans-serif;box-shadow:0 4px 16px #0008;max-width:260px';
    box.innerHTML = '<b style="color:#ff6b70">● REC</b> Binodex data recorder<div id="bdr-c" style="margin:4px 0;color:#9cc0cc"></div><button id="bdr-s" style="background:#2fd3a0;color:#04211b;border:0;border-radius:8px;padding:6px 10px;font-weight:800;cursor:pointer">Save sample</button> <span style="color:#9cc0cc">open a 1m chart, switch pairs, wait ~2 min</span>';
    document.body.appendChild(box);
    box.querySelector('#bdr-s').addEventListener('click', save);
    draw(); setInterval(draw, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  setInterval(mount, 1000);
  try { console.log('[Binodex recorder] running on', location.host); document.documentElement.setAttribute('data-bdr', '1'); } catch (e) {}
})();
