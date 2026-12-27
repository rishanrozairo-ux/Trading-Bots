// ==UserScript==
// @name         OTC Signal Desk – Telegram helper
// @namespace    otc-signal-desk
// @version      1.2.0
// @updateURL    https://raw.githubusercontent.com/rishanrozairo-ux/Trading-Bots/main/otc-signal-desk-telegram.user.js
// @downloadURL  https://raw.githubusercontent.com/rishanrozairo-ux/Trading-Bots/main/otc-signal-desk-telegram.user.js
// @description  Sends the OTC Signal Desk panel's Telegram requests to api.telegram.org (when the Quotex or Binodex page blocks them), and reads a public channel's page t.me/s/NAME for Channel signals. Nothing else.
// @match        *://quotex.com/*
// @match        *://*.quotex.com/*
// @match        *://qxbroker.com/*
// @match        *://*.qxbroker.com/*
// @match        *://quotex.io/*
// @match        *://*.quotex.io/*
// @match        *://market-qx.pro/*
// @match        *://*.market-qx.pro/*
// @match        *://market-qx.trade/*
// @match        *://*.market-qx.trade/*
// @match        *://binodex.app/*
// @match        *://*.binodex.app/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      api.telegram.org
// @connect      t.me
// ==/UserScript==

(function () {
  'use strict';
  const mark = () => { if (document.documentElement) document.documentElement.dataset.otcsdTg = '2'; else setTimeout(mark, 50); };
  mark();
  window.addEventListener('otcsd-tg-req', e => {
    let q; try { q = JSON.parse(e.detail); } catch (er) { return; }
    const reply = r => window.dispatchEvent(new CustomEvent('otcsd-tg-res', { detail: JSON.stringify(Object.assign({ id: q.id }, r)) }));
    if (q.method === 'GET') {           // a public channel's page, read-only
      if (typeof q.url !== 'string' || !/^https:\/\/t\.me\/s\/[A-Za-z0-9_]{4,64}$/.test(q.url)) return reply({ ok: false, err: 'not a channel page' });
      return GM_xmlhttpRequest({ method: 'GET', url: q.url, timeout: 30000, onload: r => reply(r.status === 200 ? { ok: true, text: r.responseText } : { ok: false, err: 'HTTP ' + r.status }), onerror: () => reply({ ok: false, err: 'network error' }), ontimeout: () => reply({ ok: false, err: 'timeout' }) });
    }
    if (typeof q.url !== 'string' || !/^https:\/\/api\.telegram\.org\/bot[^/]+\/[A-Za-z]+$/.test(q.url)) return reply({ ok: false, err: 'not a Telegram request' });
    GM_xmlhttpRequest({
      method: 'POST', url: q.url, data: String(q.body || ''), timeout: 60000,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      onload: r => reply({ ok: true, text: r.responseText }),
      onerror: () => reply({ ok: false, err: 'network error' }),
      ontimeout: () => reply({ ok: false, err: 'timeout' })
    });
  });
})();
