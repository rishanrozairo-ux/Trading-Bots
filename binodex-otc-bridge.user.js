// ==UserScript==
// @name         Binodex OTC Bridge for OTC Signal Scanner
// @namespace    trading-bots
// @version      1.1
// @description  Reads the OTC prices your Binodex web terminal already receives and passes them to the OTC Signal Scanner. Read-only: it never places trades.
// @match        *://binodex.com/*
// @match        *://*.binodex.com/*
// @match        *://binodex.io/*
// @match        *://*.binodex.io/*
// @run-at       document-start
// @inject-into  page
// @grant        none
// ==/UserScript==
/*
  If your Binodex web terminal is on another address, add a matching @match line above.
  The scanner address can be changed from the bridge panel (⚙ button) without editing this file.
*/
(function () {
  'use strict';
  const DEFAULT_URL = 'https://rishanrozairo-ux.github.io/Trading-Bots/otc-scanner.html';
  const KEY = 'otcBridgeScannerUrl';
  const scannerUrl = () => localStorage.getItem(KEY) || DEFAULT_URL;

  /* ---------- generic price extractor (same rules as the scanner) ---------- */
  function looksSym(s) {
    if (typeof s !== 'string' || s.length > 24) return false;
    const u = s.toUpperCase();
    return /^[A-Z]{3}[\/_\-\s]?[A-Z]{3}([\s_\-]*\(?OTC\)?)?$/.test(u.trim()) ||
      (/OTC/.test(u) && u.replace(/OTC/g, '').replace(/[^A-Z]/g, '').length === 6);
  }
  function extract(v, out, d) {
    d = d || 0;
    if (d > 7 || out.length > 400 || v == null) return;
    if (Array.isArray(v)) {
      if (looksSym(v[0])) {
        const rest = v.slice(1), nums = rest.map(Number).filter(x => isFinite(x) && x > 0);
        const t = nums.find(x => x > 1e9), p = nums.find(x => x < 1e6 && x !== t);
        if (p) out.push({ s: v[0], p: rest[rest.findIndex(x => +x === p)], t });
      }
      for (const x of v) if (x && typeof x === 'object') extract(x, out, d + 1);
      return;
    }
    if (typeof v !== 'object') return;
    const keys = Object.keys(v);
    const pick = (names, test) => { for (const n of names) { const k = keys.find(k => k.toLowerCase() === n); if (k != null && test(v[k])) return v[k]; } };
    const s = pick(['asset', 'symbol', 'pair', 'instrument', 'ticker', 'name', 'code', 'active', 's', 'a'], looksSym);
    const p = pick(['price', 'value', 'quote', 'rate', 'close', 'last', 'bid', 'current', 'c', 'p', 'v'], x => isFinite(+x) && +x > 0 && +x < 1e6);
    const t = pick(['time', 'timestamp', 'ts', 't', 'epoch', 'created_at', 'date'], x => isFinite(+x) && +x > 1e9);
    const pay = pick(['payout', 'profit', 'percent', 'profit_percent', 'yield'], x => isFinite(+x) && +x > 0 && +x <= 100);
    if (s && p != null) out.push({ s, p, t, pay });
    for (const k of keys) { const x = v[k]; if (x && typeof x === 'object') extract(x, out, d + 1); }
  }
  function parseText(txt) {
    const i = txt.search(/[\[{]/);
    if (i < 0) return [];
    try { const out = []; extract(JSON.parse(txt.slice(i)), out); return out; } catch (e) { return []; }
  }

  /* ---------- collect ---------- */
  const latest = new Map();       // symbol -> last tick
  const buf = new Map();          // symbol -> recent ticks (history for a scanner that opens later)
  let pending = [];               // ticks not yet sent
  const BUF_MAX = 3000;
  const samples = [];             // first raw frames, for troubleshooting
  let frames = 0;
  const dec = new TextDecoder();
  function handle(data) {
    frames++;
    const go = txt => {
      if (samples.length < 40) samples.push(txt.slice(0, 600));
      for (const k of parseText(txt)) {
        const sym = String(k.s).toUpperCase();
        latest.set(sym, k);
        let a = buf.get(sym); if (!a) buf.set(sym, a = []);
        a.push(k); if (a.length > BUF_MAX) a.splice(0, a.length - BUF_MAX);
        pending.push(k); if (pending.length > 20000) pending.splice(0, pending.length - 20000);
      }
    };
    try {
      if (typeof data === 'string') go(data);
      else if (data instanceof ArrayBuffer) go(dec.decode(data));
      else if (data && typeof data.text === 'function') data.text().then(go).catch(() => {});
    } catch (e) {}
  }
  const NativeWS = window.WebSocket;
  /* Read every websocket message the page reads, including sockets opened before this
     script started (phone browsers sometimes inject userscripts late). */
  const seen = new WeakSet();
  const dataDesc = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data');
  if (dataDesc && dataDesc.get) {
    try {
      Object.defineProperty(MessageEvent.prototype, 'data', {
        configurable: true, enumerable: dataDesc.enumerable,
        get() {
          const v = dataDesc.get.call(this);
          try { if (!seen.has(this) && this.target instanceof NativeWS) { seen.add(this); handle(v); } } catch (e) {}
          return v;
        }
      });
    } catch (e) {}
  }
  function HookedWS(url, protocols) {
    const ws = protocols === undefined ? new NativeWS(url) : new NativeWS(url, protocols);
    ws.addEventListener('message', ev => { void ev.data; }); /* the getter above does the reading */
    return ws;
  }
  HookedWS.prototype = NativeWS.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => { HookedWS[k] = NativeWS[k]; });
  window.WebSocket = HookedWS;

  /* ---------- send to the scanner ---------- */
  let frame = null, popup = null, frameReady = false, frameBlocked = false;
  const sendAll = w => {
    const all = [].concat(...buf.values()).sort((a, b) => (+a.t || 0) - (+b.t || 0));
    for (let i = 0; i < all.length; i += 5000) { try { w.postMessage({ type: 'otc-ticks', ticks: all.slice(i, i + 5000) }, '*'); } catch (e) {} }
  };
  window.addEventListener('message', e => {
    if (!e.data || e.data.type !== 'otc-scanner-ready') return;
    if (frame && e.source === frame.contentWindow) { frameReady = true; frameBlocked = false; sendAll(e.source); }
    else if (popup && e.source === popup) sendAll(e.source);
  });
  const targets = () => [frame && frame.contentWindow, popup && !popup.closed && popup].filter(Boolean);
  setInterval(() => {
    const ts = targets();
    if (pending.length) {
      const ticks = pending; pending = [];
      for (const w of ts) { try { w.postMessage({ type: 'otc-ticks', ticks }, '*'); } catch (e) {} }
    }
    if (badge) badge.textContent = frameBlocked ? 'scanner blocked: tap ↗' : latest.size ? latest.size + ' pairs' : frames ? 'no prices found' : 'no feed: reload page';
  }, 500);

  /* ---------- small panel on the Binodex page ---------- */
  let badge = null;
  function ui() {
    if (!document.body) return setTimeout(ui, 300);
    const phone = Math.min(screen.width, screen.height) < 600 || Math.min(window.innerWidth, window.innerHeight) < 600;
    const css = 'position:fixed;z-index:2147483646;font:600 13px system-ui,sans-serif;';
    const bar = document.createElement('div');
    bar.style.cssText = css + (phone
      ? 'right:8px;bottom:calc(8px + env(safe-area-inset-bottom));display:flex;gap:6px;align-items:center'
      : 'right:14px;bottom:14px;display:flex;gap:6px;align-items:center');
    const btn = (label, title) => { const b = document.createElement('button'); b.textContent = label; b.title = title; b.style.cssText = 'border:0;border-radius:999px;padding:10px 14px;cursor:pointer;background:linear-gradient(180deg,#ffd84a,#c99a06);color:#1a1400;font:inherit;box-shadow:0 4px 18px rgba(0,0,0,.4)'; bar.appendChild(b); return b; };
    const main = btn('OTC scanner', 'Show or hide the scanner');
    badge = document.createElement('span');
    badge.style.cssText = 'background:#17140c;color:#f5c518;border:1px solid #5a4710;border-radius:999px;padding:8px 10px';
    badge.textContent = 'waiting';
    bar.insertBefore(badge, main);
    const pop = btn('↗', 'Open the scanner in its own window');
    const gear = btn('⚙', 'Scanner address / copy feed sample');
    document.body.appendChild(bar);

    const panel = document.createElement('div');
    /* phone: scanner covers the screen above the button row; tap the button again to go back to Binodex */
    panel.style.cssText = css + (phone
      ? 'left:0;right:0;top:0;bottom:calc(58px + env(safe-area-inset-bottom));border-bottom:1px solid #5a4710;display:none;background:#0c0a06'
      : 'right:14px;bottom:64px;width:min(430px,calc(100vw - 28px));height:min(860px,calc(100vh - 90px));border-radius:22px;overflow:hidden;border:1px solid #5a4710;box-shadow:0 10px 40px rgba(0,0,0,.6);display:none;background:#0c0a06');
    document.body.appendChild(panel);

    main.onclick = () => {
      if (!frame) {
        frame = document.createElement('iframe');
        frame.src = scannerUrl();
        frame.allow = 'clipboard-write; screen-wake-lock';
        frame.style.cssText = 'width:100%;height:100%;border:0';
        panel.appendChild(frame);
        /* if Binodex blocks embedded pages, say so and offer the ↗ button instead */
        setTimeout(() => { if (frame && !frameReady) frameBlocked = true; }, 10000);
      }
      const open = panel.style.display === 'none';
      panel.style.display = open ? 'block' : 'none';
      main.textContent = open ? (phone ? '← Binodex' : 'Hide scanner') : 'OTC scanner';
    };
    pop.onclick = () => { popup = window.open(scannerUrl(), 'otcScanner', 'width=440,height=900'); };
    gear.onclick = () => {
      const what = prompt('Type a new scanner address and press OK.\nOr type SAMPLE to copy the first price messages (send them to whoever set this up if no pairs show).', scannerUrl());
      if (what == null) return;
      if (what.trim().toUpperCase() === 'SAMPLE') {
        const txt = samples.join('\n---\n') || '(no messages yet)';
        navigator.clipboard.writeText(txt).then(() => alert('Copied ' + samples.length + ' messages.'), () => prompt('Copy this:', txt.slice(0, 4000)));
        return;
      }
      if (/^https?:\/\//.test(what.trim())) {
        localStorage.setItem(KEY, what.trim());
        if (frame) { frame.remove(); frame = null; panel.style.display = 'none'; }
        alert('Saved. Tap "OTC scanner" again.');
      }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();
})();
