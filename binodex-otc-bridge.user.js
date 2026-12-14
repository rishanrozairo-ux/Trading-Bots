// ==UserScript==
// @name         Binodex OTC Bridge for OTC Signal Scanner
// @namespace    trading-bots
// @version      1.0
// @description  Reads the OTC prices your Binodex web terminal already receives and passes them to the OTC Signal Scanner. Read-only: it never places trades.
// @match        *://binodex.com/*
// @match        *://*.binodex.com/*
// @match        *://binodex.io/*
// @match        *://*.binodex.io/*
// @run-at       document-start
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
  const samples = [];             // first raw frames, for troubleshooting
  let frames = 0;
  const dec = new TextDecoder();
  function handle(data) {
    frames++;
    const go = txt => {
      if (samples.length < 40) samples.push(txt.slice(0, 600));
      for (const k of parseText(txt)) latest.set(String(k.s).toUpperCase(), k);
    };
    try {
      if (typeof data === 'string') go(data);
      else if (data instanceof ArrayBuffer) go(dec.decode(data));
      else if (data && typeof data.text === 'function') data.text().then(go).catch(() => {});
    } catch (e) {}
  }
  const NativeWS = window.WebSocket;
  function HookedWS(url, protocols) {
    const ws = protocols === undefined ? new NativeWS(url) : new NativeWS(url, protocols);
    ws.addEventListener('message', ev => handle(ev.data));
    return ws;
  }
  HookedWS.prototype = NativeWS.prototype;
  ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => { HookedWS[k] = NativeWS[k]; });
  window.WebSocket = HookedWS;

  /* ---------- send to the scanner ---------- */
  let frame = null, popup = null;
  const targets = () => [frame && frame.contentWindow, popup && !popup.closed && popup].filter(Boolean);
  setInterval(() => {
    const ts = targets();
    if (ts.length && latest.size) {
      const ticks = [...latest.values()];
      for (const w of ts) { try { w.postMessage({ type: 'otc-ticks', ticks }, '*'); } catch (e) {} }
    }
    if (badge) badge.textContent = latest.size ? latest.size + ' pairs' : frames ? 'no prices found' : 'waiting';
  }, 500);

  /* ---------- small panel on the Binodex page ---------- */
  let badge = null;
  function ui() {
    if (!document.body) return setTimeout(ui, 300);
    const css = 'position:fixed;z-index:2147483646;font:600 13px system-ui,sans-serif;';
    const bar = document.createElement('div');
    bar.style.cssText = css + 'right:14px;bottom:14px;display:flex;gap:6px;align-items:center';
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
    panel.style.cssText = css + 'right:14px;bottom:64px;width:min(430px,calc(100vw - 28px));height:min(860px,calc(100vh - 90px));border-radius:22px;overflow:hidden;border:1px solid #5a4710;box-shadow:0 10px 40px rgba(0,0,0,.6);display:none;background:#0c0a06';
    document.body.appendChild(panel);

    main.onclick = () => {
      if (!frame) {
        frame = document.createElement('iframe');
        frame.src = scannerUrl();
        frame.allow = 'clipboard-write; screen-wake-lock';
        frame.style.cssText = 'width:100%;height:100%;border:0';
        panel.appendChild(frame);
      }
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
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
