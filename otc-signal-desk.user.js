// ==UserScript==
// @name         OTC Signal Desk
// @namespace    otc-signal-desk
// @version      2.25.2
// @updateURL    https://raw.githubusercontent.com/rishanrozairo-ux/Trading-Bots/main/otc-signal-desk.user.js
// @downloadURL  https://raw.githubusercontent.com/rishanrozairo-ux/Trading-Bots/main/otc-signal-desk.user.js
// @description  Trend bounce, pin bar across two round lines, double rejection and Fib pullback + SAR flip signals for Quotex pairs, including OTC, on 15-second candles (1-minute check) or 1-minute candles (5-minute check), built from the prices your Quotex or Binodex tabs already receive. Signals only: it never places a trade.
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
// @grant        none
// ==/UserScript==

/* THE METHOD (one strategy, scored out of 5 on the signal candles: 15 s or 1 min, your choice)
   1 Trend     SELL: price below EMA 20, EMA 20 below EMA 50.   BUY: the mirror.
   2 Bounce    SELL: the last two candles reached a resistance level (a recent swing high or low,
               within 0.3 × ATR) and the last candle closed back below it, red or with an upper wick.
               BUY: the mirror at support.
   3 RSI 14    SELL: between 20 and 50 (downward momentum, not exhausted).   BUY: between 50 and 80.
   4 MACD      SELL: MACD line below its signal line.   BUY: above.
   5 Bollinger SELL: %B between 0 and 50% (lower half, inside the band).   BUY: between 50 and 100%.
   Trend and Bounce are required. A signal needs at least the minimum score (4/5 or 5/5) and,
   if switched on, the trend one timeframe up (1 min for 15 s candles, 5 min for 1 min candles;
   price vs EMA 20 vs EMA 50) must point the same way.
   The signal fires when a signal candle closes; the trade lasts the chosen length.
   Live results: entry = price `delay` seconds after the signal, exit = price `length` seconds later.
   SECOND STRATEGY (choose in Settings): ROUND-NUMBER REJECTION
   SELL: price rose into the candle (close above the close 3 candles back), and the candle's upper wick
   tip (the high) sits ON a round-number line, within the chosen allowance (default 2 points); the body
   stays below the line and the candle closes below it. A line crossing the middle of the wick does
   not count. Upper wick at least as long as the body and at least 40% of
   the candle, lower wick at most 30%. Optional: only with the trend (EMA 20 below EMA 50).
   Optional RSI 14 filter: 'Room to fall/rise' = SELL needs RSI above 30 (BUY below 70);
   'Turning from high/low' = SELL needs RSI at least 55 (BUY at most 45).
   BUY: the mirror (dip into the candle, lower wick on a round line). Strong = wick at least 2x the body.
   Round lines every N points (Auto: the smallest of 10/20/50/100/200/500/1000 points that is at
   least 2 x ATR, so lines are about as far apart as Quotex's grid).
   Settings can run either strategy or both at once (separate results; opposite signals on the same
   candle cancel each other out).
   GET READY: while a signal candle is forming (from 30% of its time on), the window checks it every
   second as if it closed now. If it would give a signal, a "get ready" alert names the pair and side
   before the candle closes, so you can open that pair (on your phone too). It is only a heads-up:
   the real signal comes, or not, when the candle closes. The panel counts how many turned into signals.
   TELEGRAM (optional): link your own bot (token from @BotFather). One Quotex window talks to Telegram.
   It sends signals, get-ready alerts and results to your chat, and answers when you send a pair name
   or tap a pair button with what your windows see for that pair right now (no setup = it says so).
   THIRD STRATEGY: BAND + STOCHASTIC REVERSAL on 5-second candles (for 5-30 s trades, 15 s default).
   SELL (BUY is the mirror): 1 the high pokes above the upper Bollinger band (20, 2) and the close is
   back at or inside it, on this candle or the one before; 2 rejection wick on that poke candle: upper
   wick at least half the body; 3 Stochastic (5, 3, 3) reached 80 or more around the poke and %K now
   turns down under %D (on the poke candle or the next one); 4 at a level: the poke's high is
   within 0.3 ATR of a recent swing high or touches a round line (round-line spacing setting);
   5 not a runaway: band width grew less than 1.5x over 5 candles and EMA 50 rose less than 1 ATR
   over 10 candles. 1, 3 and 5 are required; 5/5 = strong, 4/5 = normal.
   Reverse mode (this strategy only): the same setups, traded the opposite way.
   MANUAL MODE (2.14, tap the mode button until it says Manual): you pick the pair in the list and press UP or DOWN
   before the next 1-minute candle opens (for channel signals that reach you late). The bot runs the same checks as
   for channel signals (1m and 5m trend, RSI, MACD, your strategy not opposite) and shows GO or NO GO, re-checked
   every second until the candle opens. Under 3 s left = LATE. Each press is scored from the prices, GO and NO GO apart.
   Chart glance (2.14.3, information only): pin bar across 2 lines, double rejection and round-number rejection on the
   last closed 1m candles of the selected pair, and whether each points the same way as your UP / DOWN.
   2.14.4: the glance is also saved with every channel signal and manual press, and results are counted by it
   (same way / opposite / no pattern) in Telegram, the panel and 'Export TG + manual CSV'.
   2.14.5: the 5m candles are also built from the 1m history, so opening the 1m chart is enough for the 5m trend.
   2.14.6: a pattern AGAINST your signal gets a clear amber warning (manual box, TG banner and alert, Telegram); the
   round-number glance now looks at the rejection itself (wick on the line), without the round-number trend / RSI filters.
   2.17.3: Channel signals: a FINAL PROCEED / SKIP message 10 s before entry every time (before: only when it changed).
   2.17.2: Posts passed on by the Channel relay page are deleted from your bot chat once the Desk has read them, so
           the chat (and your phone) shows only the Desk's own messages. Forwarded posts and your own messages stay.
   2.17.1: Fix: the 📵 Phone off / 📱 Phone on button did not respond to a real tap (the header drag took it).
   2.17.0: 📵 Phone off / 📱 Phone on switch in the header (also /away and /home from Telegram). Off: no signal or result
           messages to Telegram. On: Manual sends only the Telegram channel signals whose pair is open in this tab (PROCEED /
           SKIP, changes, result); Bot and Score send their alerts as before. Command replies always work. Starts off.
   2.16.9: Manual mode receives the Telegram channel signals: when one arrives and its pair is open, the Manual panel
           runs GO / NO GO for it by itself (final 5 s before its entry time), marked "📥 Telegram signal"; if the pair is
           not open it asks you to OPEN it. The TG mode button is removed (a saved TG mode becomes Manual).
   2.16.8: The glance mini chart shows 3 candles: 2 closed + the forming one.
   2.16.7: Telegram: 🟢⬆️ BUY / 🔴⬇️ SELL at the start of get-ready, signal, score and PROCEED lines; 🟡✋ NO TRADE
           for not confirmed and SKIP.
   2.16.6: Glance: Bollinger stretch replaces engulfing (close outside the 20/2 band → pullback, strong outside 3 sd);
           big candle now points to the pullback (the opposite way), as the USD/CAD tests showed.
   2.16.5: Bot market filter (buttons under the glance in Bot mode): Range (ATR, the default) takes the pin bar and
           double rejection only in a ranging market (ATR not rising, price boxed in, no net move); Trend (5m) is the
           2.15.8 rule; Off has no filter.
   2.16.4: Quick point buttons (Auto, 10 to 100) under the glance mini chart replace the dropdown; the mini chart shows
           the 2 candles again (closed + forming); the score card is smaller.
   2.16.3: Glance mini chart: the last 5 candles (4 closed + the forming one) with the round lines across them; a line
           touched by the last 2 candles is lit amber. "Round lines every" now shows and applies in every mode (glance included). Round-number
           rejection allows the wick tip within 2 pts or 12% of a normal candle, whichever is larger.
   2.16.2: Bot double rejection: the rejection level itself (the matching wick tips or body edges) must be on a round
           line, within max(2 pts, 0.12 of a normal candle); crossing a line on the way no longer counts.
   2.16.1: Telegram: every bot message starts with a bold strategy header: 🔵 LONG-WICK PIN BAR or 🟣 DOUBLE
           REJECTION (with its round line), or 🔥🔥 DOUBLE SIGNAL when both agree.
   2.16.0: Bot mode (1m): GET READY while the candle forms; the signal is confirmed 10 s before the next candle
           opens, on the forming candle (pin bar = the forming candle, double rejection = the closed candle + the
           forming one); enter at the open. The result is that next full candle: its open → its close.
   2.15.9: Bot: long-wick pin bar = wick covering at least 2 round lines (your points) and closing beyond the nearest
           one, with the 5m trend; it need not sit on a round line. Double rejection stays on a round line with the 5m
           trend. Either gives a signal; when both fire on the same candle, Telegram gets one 🔥🔥 DOUBLE SIGNAL message.
   2.15.8: Bot mode: pick the round-line gap (Auto, 10 to 100 pts) on the Bot dashboard. The long-wick pin bar and the
           double rejection must touch a round line (wick reaches it, body closes back) and the main trend (5m) must
           point the signal's way: a short pullback to a round line, then with the trend. GET READY + signal as before.
   2.15.7: Score alerts: a ✅ WIN / ❌ LOSS Telegram message (with Send results on), a list of the last 10 in Results,
           and a missed result is filled in from the candle history once the pair's chart is open again.
           Score alerts come 10 s before the candle again (5 s left too little time); Manual's final stays at 5 s.
           Telegram: a fixed "📋 Pair list" button under the message box (send /start to get it back), and /pairs,
           /channels, /help in the bot's ☰ Menu.
   2.15.6: Room-to-round-number check removed (it held back too many signals): back to 5 main checks.
   2.15.5: 📊 Score mode: the score alert runs only there, and Telegram then gets only score alerts at your level.
           Glance: every pattern must end on the current candle (forming candle from 30 s, else the one that just
           closed); double rejection = the candle before + this one, engulfing = this one covering the one before.
           Final answer (Manual) and score alerts at 5 s before the candle (was 10). New check in Manual, Bot and
           Score and TG: 6th main check, room to the next round number in the trade's direction (at least one normal
           candle); without room: NO GO / SKIP, the bot alert is held back, no score alert.
   2.15.4: Optional score alert (off by default, left column): 10 s before each 1m candle, a pair open in this tab
           scoring at or above the level gets an alert (beep, box, Telegram). Every alert is scored win/loss; in the CSV.
   2.15.3: Under each score box (CALL / PUT): checks passed and glance patterns same / against.
   2.15.2: Bot: pin bar is the long-wick pin bar (wick at least 2x a normal candle, same at any zoom), like the glance.
           Every bot signal also gets the 5 checks, the glance and the score (shown, sent, saved, counted, in the CSV);
           information only, the alert is not held back.
   2.15.1: Resize the panel from its bottom-right corner (⤡; double-click = normal size). Overall score under the
           glance: 5 checks + the support glance patterns as a % (a glance only), also in the TG message, the stats and the CSV.
   2.15.0: Twice as wide, in the right corner: mode buttons and clock on top; big 'next candle opens in' countdown;
           UP / DOWN and the GO / NO GO (or signal) on the right, chart glance on the left; results, pairs and settings
           below with Show / Hide.
   2.14.11: Engulfing in the glance: body covers the whole body before, opposite colours, at least half a normal candle
           (strong if it covers the whole candle before, wicks too); its colour is its direction.
   2.14.10: Glance is the same at any chart zoom. Pin bar: wick at least 2x a normal candle (no chart lines). Round number:
           the wick tip on a round price worked out from the candle size (shown). Double rejection: also says whether its
           line is a round price ('strong' if it is). Nothing to set.
   2.14.9: 5m trend counts from 30 5m candles (was 52). Quotex sends ~200 1m candles = ~39 5m, so it was always skipped
           on a fresh pair for about an hour.
   2.14.8: Glance reads the forming candle (once 40 s old, 50 s at the final answer) and the 1 closed candle before it,
           not the last 3 closed. After FINAL the glance list is frozen with the warning, so both always match.
   2.14.7: Big candle in the glance (body at least 1.5 ATR on the last 2 candles; against your signal = warning). Manual
   mode keeps checking after you press and gives the FINAL GO / NO GO 10 s before the candle opens, with a beep; that
   final answer is the one recorded. Channel signals are re-checked 10 s before entry (was 8 s).
   FOURTH STRATEGY: PIN BAR ACROSS TWO ROUND LINES (same signal candles and trade length as round number).
   SELL: a pin bar (red or green) whose UPPER wick crosses at least 2 round lines (every 5/10/20/50/100 points as
   chosen, per pair if set; Auto = the smallest of those at least half the ATR): upper wick at least 2x the body and at least 60% of the candle, lower wick
   at most 25%. BUY: a pin bar (any colour) whose LOWER wick crosses at least 2 lines. A line counts when it
   lies between the body edge and the wick tip, and the candle must CLOSE below (SELL) / above (BUY) both.
   Reversal: the trend before the pin must be opposite (SELL after EMA 20 > 50, BUY after EMA 20 < 50;
   or the higher timeframe trend; or off). 'Higher timeframe trend must agree' does not apply to it. Judged when the candle closes (get-ready while it forms).
   CHANNEL SIGNALS (optional): reads another Telegram channel's signals (its public page t.me/s/NAME,
   through the Telegram helper script; or messages you forward to your bot), e.g. "BRLUSD-OTC / M1 /
   01:41:00 / call". The entry time is converted from the channel's time zone (worked out from when it
   was posted). The window that has the pair open checks it: 1m trend (EMA 20/50), 5m trend, RSI 14
   and MACD on the signal's side, and that your strategy does not show the opposite setup. Your bot
   then sends CONFIRMED or NOT CONFIRMED with the checks, rechecks 8 s before entry, and after expiry
   the result measured from Quotex's own prices, counted separately for confirmed / not confirmed.
   FIFTH STRATEGY: DOUBLE REJECTION AT ONE LINE (same signal candles and trade length as round number).
   SELL: a short uptrend (at least 5 candles by default, up to 12, rising 1.5 ATR or more into the line, the
   line being the top of that move), then two candles in a row that reject it, any colour: a pin bar (upper wick at least
   as long as the body and 40% of the candle) or a hammer (small body at the line, long lower wick); at least one a pin. Their wick tips,
   or their body tops (or one wick tip and the other body top), are on the same line, within the tolerance
   you set (Auto = 12% of a normal candle, at least 2 points). The signal comes when the 2nd candle closes;
   trade the next candle DOWN. BUY: the mirror after a short downtrend (lower wicks, same low line).
   Strong = at least one of the two is a clear pin (wick 2x the body and over half the candle).
   SIXTH STRATEGY: FIB PULLBACK + SAR FLIP (same signal candles and trade length as round number).
   BUY: an up-leg (swing low, then swing high, at least 3 ATR, within the last 60 candles), a pullback
   whose low (last 5 candles) is in the Fibonacci zone, 38 to 79% of that leg (nearest of 38.2/50/61.8/
   78.6% shown), and Parabolic SAR (0.02/0.2) flipped below the price on this or the previous candle.
   Filters: trend (signal candles: close above EMA 50 and EMA 50 rising over 10 candles; or the higher
   timeframe agrees; or off), RSI (dipped to 45 or lower in the last 8 candles, now rising and below 65),
   flip candle not a spike (body at most 1.5 ATR), and optionally not the 3rd same-colour candle in a row.
   SELL: the mirror (down-leg, rally to a Fibonacci level, SAR flips above). Trade the next candle.
   LOG AND EXPORT: every setup is logged with its checks, RSI, payout and settings, including setups
   that were not shown (below your minimum strength, low payout, no edge, or the two strategies
   disagreeing), so they can be compared. Up to 3000 entries. "Export CSV" downloads them all.
   History check: on the signal candles Quotex sends, close of the signal candle vs close `length` later. */

(function () {
  'use strict';

  /* ---------------- settings and state ---------------- */
  const KEY = 'otcsd_';
  const get = (k, d) => { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} };

  const DEF = { chOn: false, quiet: false, mode: 'man', resHide: false, chAl: 'banner', chName: '', chLast: {}, chTz: {}, strat: 'tb', dTol: 0, dMin: 5, dStr: false, fTrend: 'sig', f3: true, pStep: 10, pStepP: {}, pTrend: 'sig', rStep: 0, rTol: 2, rTrend: true, rRsi: 'room', bExp: 15, bRev: false, tf: 15, exp: 15, del: 3, minS: 5, mtf: true, pay: 85, edge: false, snd: false, big: true, alw: 'window', dn: false, pre: 'desk', tgTok: '', tgName: '', tgChat: null, tgSig: true, tgPre: true, manExp: 60, stratBy: null, tgRes: true, minPay: 0, min: false, x: null, y: 80 };
  const cfg = Object.assign({}, DEF, get('cfg2', {}));
  const SP = () => cfg.tf === 60 ? 60 : 15;          // signal candles
  const CP = () => SP() === 15 ? 60 : 300;            // confirmation candles, one timeframe up
  // 2.21.0 📈 LIVE PAIR mode: the Manual check on 5m candles for the next 5m candle (trend 5m + 15m, RSI and MACD on 5m,
  // glance on 5m). The forming 5m candle counts once it is half done. No OTC parts (bot signals, special set-ups, channels).
  const LIVE = () => cfg.mode === 'live', MM = () => cfg.mode === 'man' || cfg.mode === 'live';
  const BT = () => LIVE() ? 300 : 60, BTN = () => LIVE() ? '5m' : '1m', GLS = () => LIVE() ? 150 : GL_LIVE_S;
  const SN = { tb: 'Trend bounce', rn: 'Round-number rejection', pw: 'Long-wick pin bar', bs: 'Band + Stochastic reversal', dr: 'Double rejection at one line', fs: 'Fib pullback + SAR flip', pd: 'Pin bar + double rejection' };
  const LET = { tb: 'B', rn: 'R', pw: 'P', bs: 'S', dr: 'D', fs: 'F' }, GRP = { tb: 'Bounce', rn: 'Round', pw: 'Pin', bs: 'Band', dr: 'Double', fs: 'FibSAR' };
  if (!['tb', 'pw', 'dr', 'pd', 'fs'].includes(cfg.strat)) cfg.strat = 'tb';
  if (cfg.quiet) { cfg.mode = 'man'; cfg.quiet = false; }   // the 2.12 'silence my own alerts' box (later TG mode, now Manual)
  if (cfg.mode === 'tg') cfg.mode = 'man';
  if (cfg.mode === 'bot') cfg.mode = 'man';   // 2.21.0: the Bot tab is gone (its signals still run unseen)   // 2.16.9: TG mode removed, Manual receives the channel signals
  // each mode keeps its own strategy: Bot trades starts on pin bar + double rejection, TG and Manual on trend bounce (2.14.2)
  if (!cfg.stratBy || typeof cfg.stratBy !== 'object') cfg.stratBy = { bot: 'pd', tg: 'tb', man: 'tb', score: 'tb' };
  for (const m of ['bot', 'tg', 'man', 'score']) if (!['tb', 'pw', 'dr', 'pd', 'fs'].includes(cfg.stratBy[m])) cfg.stratBy[m] = m === 'bot' ? 'pd' : 'tb';
  if (!['bot', 'tg', 'man', 'score', 'live'].includes(cfg.mode)) cfg.mode = 'man';   // 2.24.0: Live mode is kept after a reload (it fell back to the old Bot mode)
  cfg.strat = cfg.stratBy[cfg.mode];
  const ACT = () => ({ pw: ['pw'], dr: ['dr'], pd: ['pw', 'dr'], fs: ['fs'] })[cfg.strat] || ['tb'];   // round number, band + stochastic and their combinations were removed in 2.13
  const SPg = g => g === 'bs' ? 5 : SP();                // each strategy's signal candles
  const EXg = g => g === 'bs' ? +cfg.bExp : +cfg.exp;     // and trade length
  const SPS = () => [...new Set(ACT().map(SPg))];
  const lab = (st, sc) => (st || 'tb') === 'tb' ? sc + '/5' + (sc >= 5 ? ' strong' : ' normal') : sc >= 5 ? 'Strong' : 'Normal';
  const RV = x => x && x.rev ? ' · REVERSE' : '';
  const tfn = P => P < 60 ? P + 's' : P / 60 + 'm';
  const TAB = Math.random().toString(36).slice(2, 8);
  let sel = (() => { try { return sessionStorage.getItem(KEY + 'sel') || ''; } catch (e) { return ''; } })();
  const setSel = a => { sel = a; try { sessionStorage.setItem(KEY + 'sel', a); } catch (e) {} };

  let log = get('log2', []).filter(s => s.id);
  const A = {}, R = {}, raw = [], pinged = new Set();
  let msgs = 0, ticks = 0;

  const be = pay => 1 / (1 + (pay || cfg.pay) / 100);   // breakeven win rate at the pair's payout (or your setting)
  const pct = x => x == null ? '--' : (x * 100).toFixed(1) + '%';
  const hm = s => new Date(s * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const hms = s => new Date(s * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const nice = a => a.replace(/^BRLUSD/i, 'USDBRL').replace(/_otc$/i, ' (OTC)').replace(/^([A-Z]{3})([A-Z]{3})/, '$1/$2');
  const px = (a, v) => v == null ? '' : (+v).toFixed(a && a.dec ? a.dec : 5);

  /* ---------------- read the prices the page receives (nothing is sent to Quotex) ---------------- */
  const desc = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data');
  if (desc && desc.get) {
    Object.defineProperty(MessageEvent.prototype, 'data', {
      configurable: true, enumerable: desc.enumerable,
      get() {
        const d = desc.get.call(this);
        try { if (!this.__sd && typeof WebSocket !== 'undefined' && this.target instanceof WebSocket && !this.target.__ls) { this.__sd = 1; onMsg(d); } } catch (e) {}
        return d;
      }
    });
  }
  function onMsg(d) {
    msgs++;
    if (typeof d === 'string') return parseText(d);
    if (d instanceof ArrayBuffer) return parseText(new TextDecoder().decode(d));
    if (typeof Blob !== 'undefined' && d instanceof Blob) d.text().then(parseText).catch(() => {});
  }
  function parseText(t) {
    raw.unshift(t.slice(0, 400)); if (raw.length > 8) raw.pop();
    const i = t.search(/[[{]/); if (i < 0) return;
    let j; try { j = JSON.parse(t.slice(i)); } catch (e) { return; }
    walk(j, 0);
  }
  const ASSET = /^[A-Z0-9#]{3,14}(_otc)?$/i;
  const toSec = t => t > 1e12 ? t / 1000 : t;
  const isTime = t => typeof t === 'number' && toSec(t) > 1.5e9 && toSec(t) < 4e9;
  function walk(o, depth) {
    if (depth > 5 || o == null || typeof o !== 'object') return;
    if (Array.isArray(o)) {
      if (o.length >= 3 && typeof o[0] === 'string' && ASSET.test(o[0]) && isTime(o[1]) && typeof o[2] === 'number' && o[2] > 0) { tick(o[0], toSec(o[1]), o[2]); return; }
      for (const x of o) walk(x, depth + 1);
      return;
    }
    if (typeof o.asset === 'string' && ASSET.test(o.asset) && (Array.isArray(o.candles) || Array.isArray(o.history))) { history(o); return; }
    for (const k in o) walk(o[k], depth + 1);
  }

  /* ---------------- Binodex (2.18.0): same Desk, read from what the Binodex page already receives (nothing is sent) ----------------
     live prices: the chart's background worker (socketWorker) passes {type:'DATA', payload:{symbol, timestamp, price}} to the page;
     history: /v1/klines?symbol=GBP/USD-OTC&interval=1m answers [[ms, open, high, low, close], ...]; payouts: /v1/pairs.
     Names become the Desk's usual ones: GBP/USD-OTC -> GBPUSD_otc, EUR/USD -> EURUSD, BTC-OTC -> BTC_otc, I:NDX-OTC -> NDX_otc. */
  const BDX = /(^|\.)binodex\.app$/i.test(location.hostname);
  const PLAT = BDX ? 'Binodex' : 'Quotex';
  const bdxName = s => { s = String(s || '').toUpperCase().replace(/^I:/, ''); const otc = /-OTC$/.test(s); return s.replace(/-OTC$/, '').replace(/[^A-Z0-9]/g, '') + (otc ? '_otc' : ''); };
  const bdxDig = {}, bdxPay = {};
  // 2.18.4: the pairs your chart(s) are connected to (from the chart worker's CONNECT / DISCONNECT). Binodex's pair list loads a
  // 15-candle preview of many pairs; those are not your chart and are ignored (before 2.18.4 the panel jumped between them)
  const bdxChart = new Set();
  // 2.18.5: the chart's timeframe (from CONNECT's interval and CHANGE_INTERVAL's newInterval): the countdown follows it
  let bdxIv = 0;
  const ivSec = v => { const m = String(v || '').match(/^(\d+)\s*(s|m|h|d)$/i); return m ? +m[1] * { s: 1, m: 60, h: 3600, d: 86400 }[m[2].toLowerCase()] : 0; };
  const bdxRound = (n, v) => { v = +v; const d = bdxDig[n]; return d != null && isFinite(v) ? +v.toFixed(d) : v; };
  function bdxPairs(j) {
    const L = j && Array.isArray(j.data) ? j.data : Array.isArray(j) ? j : [];
    for (const x of L) { if (!x || !x.symbol) continue; const n = bdxName(x.symbol); if (x.digits != null) bdxDig[n] = +x.digits; if (+x.payout) bdxPay[n] = +x.payout; }
  }
  const BIV = { '1m': 60, '5m': 300 };
  function bdxKlines(url, j) {
    let u; try { u = new URL(url, location.href); } catch (e) { return; }
    const iv = u.searchParams.get('interval'), P = BIV[iv], sym = u.searchParams.get('symbol');
    if (!sym || !Array.isArray(j) || !j.length) return;
    const n = bdxName(sym), lim = +u.searchParams.get('limit') || j.length;
    if (!bdxChart.has(n) && lim < 500) return;              // a preview in the pair list, not your chart
    if (iv === '1s') return bdxSeed(n, j);
    if (!P) return;
    const rows = [];
    for (const r of j) if (Array.isArray(r) && r.length >= 5) rows.push([r[0], bdxRound(n, r[1]), bdxRound(n, r[4]), bdxRound(n, r[2]), bdxRound(n, r[3])]);   // Desk order: time, open, close, high, low
    if (rows.length) history({ asset: n, period: P, candles: rows });
  }
  // the 1-second candles of the current minute (loaded when you open a pair): the forming candles get their real open, high and low
  function bdxSeed(n, j) {
    const rows = j.filter(r => Array.isArray(r) && r.length >= 5 && r[0] > 1e12).map(r => ({ t: r[0] / 1000, o: bdxRound(n, r[1]), h: bdxRound(n, r[2]), l: bdxRound(n, r[3]), c: bdxRound(n, r[4]) })).sort((x, y) => x.t - y.t);
    if (!rows.length) return;
    const a = asset(n), lastT = rows[rows.length - 1].t;
    for (const P of PERIODS) {
      const b = Math.floor(lastT / P) * P, k = a.k[P], lc = k[k.length - 1]; if (lc && b <= lc.t) continue;
      const g = rows.filter(r => r.t >= b); if (!g.length) continue;
      const h = Math.max(...g.map(r => r.h)), l = Math.min(...g.map(r => r.l)), f = a.f[P];
      if (f && f.t === b) { if (g[0].t === b) f.o = g[0].o; f.h = Math.max(f.h, h); f.l = Math.min(f.l, l); }
      else if (!f) a.f[P] = { t: b, o: g[0].o, h, l, c: g[g.length - 1].c };
    }
    if (a.px == null) { a.px = rows[rows.length - 1].c; decOf(a, a.px); }
  }
  function bdxHttp(url, text) {
    if (!/\/v1\/(klines|pairs)/.test(url)) return;
    let j; try { j = JSON.parse(text); } catch (e) { return; }
    if (/\/v1\/pairs/.test(url)) bdxPairs(j); else bdxKlines(url, j);
  }
  if (BDX) {
    const F = window.fetch;
    if (F) window.fetch = function (input) {
      const url = typeof input === 'string' ? input : input && input.url || String(input || '');
      const p = F.apply(this, arguments);
      if (/\/v1\/(klines|pairs)/.test(url)) p.then(r => r.clone().text()).then(t => bdxHttp(url, t)).catch(() => {});
      return p;
    };
    const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, url) { this.__bu = String(url); return XO.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function () {
      if (/\/v1\/(klines|pairs)/.test(this.__bu || '')) this.addEventListener('load', () => { try { if (this.responseType === '' || this.responseType === 'text') bdxHttp(this.__bu, this.responseText); else if (this.responseType === 'json') bdxHttp(this.__bu, JSON.stringify(this.response)); } catch (e) {} });
      return XS.apply(this, arguments);
    };
    const W = window.Worker;
    if (W) {
      const WW = function (url, opts) {
        const w = opts !== undefined ? new W(url, opts) : new W(url);
        try {
          if (/socketWorker/i.test(String(url instanceof URL ? url.href : url))) {
            let mine = null; const pm = w.postMessage;
            w.postMessage = function (d) { try { const q = d && d.payload;
              if (q && (d.type === 'CONNECT' || d.type === 'CHANGE_INTERVAL')) { const v = ivSec(d.type === 'CONNECT' ? q.interval : q.newInterval); if (v) bdxIv = v; }
              if (q && q.symbol) { const n = bdxName(q.symbol);
              if (d.type === 'CONNECT') { if (mine) bdxChart.delete(mine); mine = n; bdxChart.add(n); } else if (d.type === 'DISCONNECT') { bdxChart.delete(n); if (mine === n) mine = null; } } } catch (e) {} return pm.apply(this, arguments); };
            w.addEventListener('message', ev => {
            try { const d = ev.data; if (d && d.type === 'DATA' && d.payload) { const q = d.payload, n = bdxName(q.symbol), t = +q.timestamp, v = bdxRound(n, q.price); if (n && t > 1e12 && v > 0) { msgs++; tick(n, t / 1000, v); } } } catch (e) {}
          }); }
        } catch (e) {}
        return w;
      };
      WW.prototype = W.prototype; window.Worker = WW;
    }
  }

  /* ---------------- candles: 15 s, 1 min and 5 min, from ticks, Quotex history and a local cache ---------------- */
  const PERIODS = [5, 15, 60, 300];
  const ckey = (n, P) => 'k_' + n + '_' + P;
  function loadCache(n, P) {
    const rows = get(ckey(n, P), []);
    if (!rows.length || rows[rows.length - 1][0] < Date.now() / 1000 - (P === 5 ? 600 : P === 15 ? 1800 : P === 60 ? 3 * 3600 : 12 * 3600)) return [];
    return rows.map(r => ({ t: r[0], o: r[1], h: r[2], l: r[3], c: r[4] })).filter(c => c.t % P === 0);
  }
  function saveCache(n, P) { const k = A[n] && A[n].k[P]; if (k && k.length) put(ckey(n, P), k.slice(P === 300 ? -300 : -400).map(c => [c.t, c.o, c.h, c.l, c.c])); }
  function asset(n) {
    if (A[n]) return A[n];
    const a = A[n] = { nm: n, k: { 5: loadCache(n, 5), 15: loadCache(n, 15), 60: loadCache(n, 60), 300: loadCache(n, 300) }, f: { 5: null, 15: null, 60: null, 300: null }, ticks: 0, px: null, last: 0, dec: 0, I: {}, J: {}, bt: {}, st: { tb: newSt(), rn: newSt(), pw: newSt(), bs: newSt(), dr: newSt(), fs: newSt() }, lb: {}, sp: null };
    for (const P of PERIODS) if (a.k[P].length) recalc(n, P);
    return a;
  }
  function decOf(a, p) { const s = String(p), i = s.indexOf('.'), d = i < 0 ? 0 : Math.min(6, s.length - i - 1); if (d > a.dec) a.dec = d; }

  // Quotex clock: tick times are server time; the largest (tick time - receive time) over the last minute is the best estimate of the offset
  let srvOff = null, offS = [];
  function noteSrv(t) { const d = t - Date.now() / 1000; if (!isFinite(d) || Math.abs(d) > 3600) return; offS.push([Date.now(), d]); while (offS.length && offS[0][0] < Date.now() - 60000) offS.shift(); srvOff = Math.max(...offS.map(x => x[1])); }
  // 2.17.0 phone switch: off = no signal / result messages to Telegram (you are at the laptop); on = away: Manual sends only
  // the Telegram channel signals whose pair is open (checked) in this tab, with PROCEED / SKIP and the result; Bot and Score
  // send their alerts as before. Replies to your Telegram commands (Pair list, /pairs …) always work.
  function setAway(on) { cfg.away = !!on; put('cfg2', cfg); drawMode(); }
  const tgA = (t, kb, ex) => cfg.away ? tgSend(t, kb, ex) : Promise.resolve();
  function drawMode() { if (!root) return; { const w = $('awy'); if (w) { w.textContent = cfg.away ? '📱 Phone on' : '📵 Phone off'; w.className = cfg.away ? 'awy' : ''; } } for (const x of root.querySelectorAll('[data-mode]')) x.className = x.dataset.mode === cfg.mode ? 'on ' + cfg.mode : ''; const b = $('md'); b.className = 'md ' + cfg.mode; b.textContent = cfg.mode === 'man' ? '✋ Manual' : cfg.mode === 'live' ? '📈 Live' : cfg.mode === 'score' ? '📊 Score' : '🤖 Bot trades'; const mb = $('man'); if (mb) mb.style.display = MM() ? '' : 'none'; { const xl = $('manxl'), lt = $('manlv'), tw = $('tpw'); if (xl) xl.style.display = LIVE() ? 'none' : 'flex'; if (lt) lt.style.display = LIVE() ? '' : 'none'; if (tw && BDX) tw.style.display = LIVE() ? 'none' : ''; } const bs = $('bst'); if (bs) { bs.style.display = 'none'; $('bStep').value = String(+cfg.bStep || 0); $('bstm').innerHTML = +cfg.bStep ? (cfg.mode === 'bot' ? 'Bot: pin bar wick across 2+ of these lines, closing beyond the nearest; double rejection on one of them; both with the 5m trend. ' : '') + 'The glance and its mini chart use these lines too. Change it when you switch pairs.' : '<span style="color:#ffd84a">Set this to the gap between your chart\'s price lines (e.g. 0.92000 → 0.92050 = 50 pts). Auto guesses from the candle size.</span>'; } const sg = $('sig'); if (sg) sg.style.display = cfg.mode === 'man' ? 'none' : ''; }
  function drawClock() {
    if (!root) return; const el = $('clk'); if (!el) return;
    const live = srvOff != null && offS.length && offS[offS.length - 1][0] > Date.now() - 20000, now = Date.now() / 1000 + (live ? srvOff : 0), d = new Date(now * 1000);
    const hms2 = [d.getHours(), d.getMinutes(), d.getSeconds()].map(v => String(v).padStart(2, '0')).join(':'), left = 60 - Math.floor(now % 60);
    const off = live && Math.abs(srvOff) >= 1 ? ` · PC ${srvOff > 0 ? 'behind' : 'ahead'} ${Math.abs(srvOff).toFixed(1)}s` : '';
    el.innerHTML = `${hms2}`;
    const cd = $('cd'); if (cd) { const fin = MM() && man && !man.late && !man.frozen && man.T - now > 0;
      // 2.18.3: with ⚡ Trend pause on (Binodex), the big countdown is the 15s candle; the 1m candle shows under it
      // 2.18.5: otherwise on Binodex it follows the timeframe you picked on the chart (15s, 1m, 5m ...)
      const TF = LIVE() ? 300 : BDX ? (+cfg.tp ? 15 : bdxIv) : 0;
      if (TF && TF !== 60 && TF <= 86400) { const lt = TF - Math.floor(now % TF), tn = TF < 60 ? TF + 's' : TF < 3600 ? TF / 60 + 'm' : TF / 3600 + 'h';
        const fmt = x => x >= 3600 ? Math.floor(x / 3600) + 'h ' + String(Math.floor(x % 3600 / 60)).padStart(2, '0') + 'm' : x >= 60 ? Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0') : x + 's';
        const now1 = TF <= 15 ? 3 : TF <= 60 ? 10 : 30, soon1 = TF <= 15 ? 5 : TF <= 60 ? 20 : 60;
        cd.className = 'cd' + (lt <= now1 ? ' now' : lt <= soon1 ? ' soon' : '');
        cd.innerHTML = `<div class="t">Next ${tn} candle opens in</div><div class="n">${fmt(lt)}</div><div class="t">${fin ? `final answer in ${Math.max(0, Math.ceil(man.T - FINAL_S - now))}s` : ''}${LIVE() ? '' : (fin ? ' · ' : '') + `1m candle in ${left}s`}${!LIVE() && +cfg.tp && bdxIv && bdxIv !== 15 ? ' · ⚡ Trend pause: open the 15s chart' : ''}</div>`; }
      else {
      cd.className = 'cd' + (left <= 10 ? ' now' : left <= 20 ? ' soon' : '');
      cd.innerHTML = `<div class="t">Next candle opens in</div><div class="n">${left}s</div>` + (fin ? `<div class="t">final answer in ${Math.max(0, Math.ceil(man.T - FINAL_S - now))}s</div>` : ''); } } el.title = (live ? PLAT + ' time' : 'PC time (no prices yet)') + off + ' · the small number is seconds to the next 1-minute candle';
  }
  function tick(name, t, q) {
    ticks++; noteSrv(t);
    const isNew = name !== focus && (!A[name] || Date.now() - A[name].last > 1500);
    const a = asset(name); a.ticks++; a.px = q; a.last = Date.now(); decOf(a, q);
    if (!REC.t0[name]) REC.t0[name] = Math.floor(t / 60) * 60 + 60;
    if (isNew) chartOpened(name);
    secTick(a, t, q);
    preCheck(name); fmCheck(name);
    chTick(name, t, q);
    for (const P of PERIODS) {
      const b = Math.floor(t / P) * P, k = a.k[P], lc = k[k.length - 1], f = a.f[P];
      if (lc && b <= lc.t) continue;
      if (!f) a.f[P] = { t: b, o: q, h: q, l: q, c: q };
      else if (b === f.t) { f.h = Math.max(f.h, q); f.l = Math.min(f.l, q); f.c = q; }
      else if (b > f.t) { closeCandle(name, P); a.f[P] = { t: b, o: q, h: q, l: q, c: q }; }
    }
  }
  setInterval(() => {      // close candles even when no tick arrives right after the boundary
    const now = Date.now() / 1000;
    for (const n in A) for (const P of PERIODS) { const f = A[n].f[P]; if (f && now >= f.t + P + 1.5) { closeCandle(n, P); A[n].f[P] = null; } }
  }, 500);

  function history(o) {
    const name = o.asset, a = asset(name);
    let P = o.period;
    if (!P && Array.isArray(o.candles) && o.candles.length > 2 && Array.isArray(o.candles[0]) && Array.isArray(o.candles[1])) P = Math.round(toSec(o.candles[1][0]) - toSec(o.candles[0][0]));
    const maps = {};
    if (Array.isArray(o.candles) && PERIODS.includes(P)) {
      const m = maps[P] = new Map();
      for (const r of o.candles) {
        if (!Array.isArray(r) || r.length < 5 || !isTime(r[0])) continue;
        const v = r.slice(1, 5).map(Number); if (v.some(isNaN)) continue;
        const b = Math.floor(toSec(r[0]) / P) * P; decOf(a, v[1]);
        m.set(b, { t: b, o: v[0], c: v[1], h: Math.max(...v), l: Math.min(...v) });
      }
    }
    if (Array.isArray(o.history)) for (const Q of PERIODS) {
      if (maps[Q]) continue;
      const m = maps[Q] = new Map();
      for (const r of o.history) {
        if (!Array.isArray(r) || !isTime(r[0]) || typeof r[1] !== 'number') continue;
        const b = Math.floor(toSec(r[0]) / Q) * Q, p = r[1], c = m.get(b); decOf(a, p);
        if (!c) m.set(b, { t: b, o: p, h: p, l: p, c: p }); else { c.h = Math.max(c.h, p); c.l = Math.min(c.l, p); c.c = p; }
      }
    }
    if (maps[60] && maps[60].size) { const nb = Math.floor(Date.now() / 60000) * 60, ks = [...maps[60].keys()].sort((x, y) => x - y), fromTicks = !(Array.isArray(o.candles) && P === 60);
      ks.forEach((t, i) => { if (t >= nb || (fromTicks && i === 0)) return; recAdd(name, maps[60].get(t), 'hist'); }); }
    for (const Q in maps) {
      const m = maps[Q], q = +Q; if (!m.size) continue;
      for (const c of a.k[q]) m.set(c.t, c);
      if (a.f[q]) m.delete(a.f[q].t);
      const nowB = Math.floor(Date.now() / 1000 / q) * q;
      a.k[q] = [...m.values()].filter(c => c.t < nowB).sort((x, y) => x.t - y.t).slice(-800);
      saveCache(name, q); recalc(name, q);
    }
    if (maps[60] && maps[60].size) fill5m(name);   // 1m history also gives the 5m candles: no need to open the 5m chart
    for (const g of ACT()) { const k = a.k[SPg(g)]; if (k.length) a.J[g] = judge(a, k.length - 1, g); }   // checklist ready before the next close
    a.last = Date.now(); chartOpened(name);
  }
  // you opened this pair's chart (its history came, or its prices started): show it at once, and drop the pair you left
  // (before 2.14.1 the old pair stayed selected until it had no prices for 15 s)
  // a pair stays listed while it gets prices; the pair you left goes 2 s after its last price (split charts keep both)
  let focus = null, focusAt = 0;
  const isLive = n => { const a = A[n], now = Date.now(); return !!a && now - a.last < 15000 && (n === focus || a.last > focusAt + 1000 || now - a.last < 2000); };
  function chartOpened(n) {
    if (!A[n]) return;
    if (focus !== n) { focus = n; focusAt = Date.now(); }
    if (sel !== n) { setSel(n); if (root) { syncControls(); render(); } }
  }

  // build 5-minute candles from complete groups of five 1-minute candles; real 5m candles (history or live) are kept as they are
  function fill5m(name) {
    const a = A[name], m = new Map(), nowB = Math.floor(Date.now() / 1000 / 300) * 300;
    for (const c of a.k[60]) { const b = Math.floor(c.t / 300) * 300; if (b >= nowB) continue; const g = m.get(b);
      if (!g) m.set(b, { t: b, o: c.o, h: c.h, l: c.l, c: c.c, n: 1, last: c.t }); else { g.h = Math.max(g.h, c.h); g.l = Math.min(g.l, c.l); if (c.t > g.last) { g.c = c.c; g.last = c.t; } g.n++; } }
    const have = new Map(a.k[300].map(c => [c.t, c])); let add = 0;
    for (const [b, g] of m) if (g.n === 5 && !have.has(b) && !(a.f[300] && a.f[300].t === b)) { have.set(b, { t: b, o: g.o, h: g.h, l: g.l, c: g.c }); add++; }
    if (!add) return;
    a.k[300] = [...have.values()].sort((x, y) => x.t - y.t).slice(-800);
    saveCache(name, 300); recalc(name, 300);
  }
  /* ---------------- 📼 Candle recorder (2.19.0) ----------------
     Saves the closed 1-minute candles this page already receives for the pairs you open (chart history + live),
     in this browser's own database for this site (IndexedDB), so Quotex and Binodex are kept apart.
     No requests of its own: it only keeps what the Desk already reads. Export CSV for testing strategies. */
  const REC = { db: null, q: [], n: null, pairs: {}, t0: {} };
  function recDb() {
    if (REC.db) return Promise.resolve(REC.db);
    return new Promise((ok, no) => { try { const r = indexedDB.open('otcsd_rec', 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore('c', { keyPath: 'id' }); s.createIndex('a', 'a'); };
      r.onsuccess = () => { REC.db = r.result; ok(REC.db); }; r.onerror = () => no(r.error); } catch (e) { no(e); } });
  }
  // a candle is kept only when it is complete: from history, or built from ticks that started before the candle opened
  function recAdd(name, c, src) {
    if (cfg.rec === false || !c || !(c.t > 0) || !(c.o > 0)) return;
    if (src === 'tick' && !(REC.t0[name] && REC.t0[name] <= c.t)) return;
    REC.q.push({ id: name + '|' + c.t, a: name, t: c.t, o: c.o, h: c.h, l: c.l, c: c.c, s: src });
    if (REC.q.length >= 400) recFlush();
  }
  function recFlush() {
    if (!REC.q.length) return; const rows = REC.q.splice(0);
    recDb().then(db => { const tx = db.transaction('c', 'readwrite'), s = tx.objectStore('c');
      // a history candle replaces a tick-built one (it is the broker's own); a tick-built one never replaces history
      for (const r of rows) { if (r.s === 'hist') s.put(r); else { const g = s.get(r.id); g.onsuccess = () => { if (!g.result) s.put(r); }; } }
      tx.oncomplete = () => { REC.n = null; recStat(); }; }).catch(() => {});
  }
  setInterval(recFlush, 20000); addEventListener('pagehide', recFlush);
  function recCount() {
    return recDb().then(db => new Promise(ok => { const tx = db.transaction('c'), ix = tx.objectStore('c').index('a'), by = {};
      const cur = ix.openKeyCursor(); cur.onsuccess = () => { const k = cur.result; if (!k) { ok(by); return; } by[k.key] = (by[k.key] || 0) + 1; k.continue(); }; cur.onerror = () => ok(by); })).catch(() => ({}));
  }
  function recStat() {
    if (!root) return; const el = $('recs'); if (!el) return;
    if (REC.n == null) { REC.n = 'busy'; recCount().then(by => { REC.pairs = by; REC.n = Object.values(by).reduce((x, y) => x + y, 0); recStat(); }); return; }
    if (REC.n === 'busy') return;
    const ps = Object.entries(REC.pairs).sort((x, y) => y[1] - x[1]);
    el.innerHTML = (cfg.rec === false ? '⏸ Paused. ' : '● Recording the 1m candles of the pairs you open. ') + `<b>${REC.n.toLocaleString()}</b> candles saved on ${PLAT}` + (ps.length ? ':<br>' + ps.map(([n, k]) => esc(nice(n)) + ' ' + k.toLocaleString() + ' (' + (k / 60).toFixed(1) + ' h)').join(' · ') : '.') +
      '<br>Keep the same few pairs open each session: more hours on one pair test better than a little on many.';
  }
  function recExport() {
    recFlush();
    setTimeout(() => recDb().then(db => { const tx = db.transaction('c'), rq = tx.objectStore('c').getAll(); rq.onsuccess = () => {
      const rows = rq.result.sort((x, y) => x.a < y.a ? -1 : x.a > y.a ? 1 : x.t - y.t);
      const out = ['platform,pair,time_utc,epoch,open,high,low,close,source'].concat(rows.map(r => [PLAT, nice(r.a), new Date(r.t * 1000).toISOString().slice(0, 16).replace('T', ' '), r.t, r.o, r.h, r.l, r.c, r.s === 'hist' ? 'history' : 'live'].join(',')));
      const u = URL.createObjectURL(new Blob([out.join('\n')], { type: 'text/csv' })), el = document.createElement('a');
      el.href = u; el.download = PLAT.toLowerCase() + '-otc-candles-1m-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }; }).catch(e => alert('Recorder: ' + e)), 300);
  }
  function recClear() {
    if (!confirm('Delete all recorded candles on ' + PLAT + '? Export CSV first if you want to keep them.')) return;
    REC.q = []; recDb().then(db => { const tx = db.transaction('c', 'readwrite'); tx.objectStore('c').clear(); tx.oncomplete = () => { REC.n = null; recStat(); }; }).catch(() => {});
  }

  function closeCandle(name, P) {
    const a = A[name], f = a.f[P]; if (!f) return;
    a.k[P].push(f); if (a.k[P].length > 800) a.k[P].shift();
    if (P === 60) recAdd(name, f, 'tick');
    saveCache(name, P); recalc(name, P);
    if (P === 60 && cfg.mode === 'score' && +cfg.scAl && scS() === 0) try { scFinal(name, f.t + 60, 0); } catch (e) {}   // 2.22.0
    if (SPS().includes(P)) onCloseSig(name, P);
    if (P === 15 && BDX) try { tpClose(name); } catch (e) {}
  }

  /* ---------------- payout: read from Quotex's page (the % shown next to the pair's name) ---------------- */
  const normL = t => String(t).replace(/\s+/g, '').toUpperCase();
  function readPayouts() {
    const live = Object.keys(A).filter(isLive); if (!live.length || !document.body) return;
    if (BDX) { for (const n of live) if (bdxPay[n]) { A[n].pay = bdxPay[n]; A[n].payT = Date.now(); } return; }
    const want = {}; for (const n of live) want[n] = normL(nice(n));
    const votes = {};
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: x => /^\s*\+?\d{1,3}\s*%\s*$/.test(x.nodeValue) ? 1 : 3 });
    let node, cnt = 0;
    while ((node = tw.nextNode()) && cnt++ < 400) {
      const v = parseInt(node.nodeValue.replace(/\D/g, ''), 10); if (!(v >= 10 && v <= 100)) continue;
      let el = node.parentElement;
      for (let up = 0; el && up < 4; up++, el = el.parentElement) {
        const tx = el.textContent || ''; if (tx.length > 160) break;
        const T = normL(tx), hits = live.filter(n => T.includes(want[n]));
        if (hits.length === 1) { const n = hits[0]; (votes[n] = votes[n] || {})[v] = (votes[n][v] || 0) + 1; break; }
        if (hits.length > 1) break;
      }
    }
    for (const n in votes) { const best = Object.entries(votes[n]).sort((x, y) => y[1] - x[1])[0]; A[n].pay = +best[0]; A[n].payT = Date.now(); }
  }
  setInterval(readPayouts, 4000);
  const payOf = n => { const a = A[n]; if (a && a.pay && Date.now() - a.payT < 60000) return a.pay; const r = R[n]; return r && r.pay ? r.pay : null; };
  const payTxt = p => p ? `Payout ${p}%` : `Payout not read (using your ${cfg.pay}%)`;

  /* ---------------- indicators ---------------- */
  function ema(a, p) { const k = 2 / (p + 1), o = [a[0]]; for (let i = 1; i < a.length; i++) o[i] = a[i] * k + o[i - 1] * (1 - k); return o; }
  function sma(a, p) { const o = []; let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= p) s -= a[i - p]; o[i] = i >= p - 1 ? s / p : NaN; } return o; }
  function rsi(c, p = 14) { const o = Array(c.length).fill(NaN); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0); if (i <= p) { g += u; l += w; if (i === p) { g /= p; l /= p; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } else { g = (g * (p - 1) + u) / p; l = (l * (p - 1) + w) / p; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } return o; }
  function boll(c, p = 20, m = 2) { const mid = sma(c, p), u = [], lo = []; for (let i = 0; i < c.length; i++) { if (i < p - 1) { u[i] = lo[i] = NaN; continue; } let s = 0; for (let j = i - p + 1; j <= i; j++) s += (c[j] - mid[i]) ** 2; const sd = Math.sqrt(s / p); u[i] = mid[i] + m * sd; lo[i] = mid[i] - m * sd; } return { u, lo }; }
  function atr(h, l, c, p = 14) { const o = []; let a = 0; for (let i = 0; i < c.length; i++) { const tr = i ? Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])) : h[i] - l[i]; a = i < p ? (a * i + tr) / (i + 1) : (a * (p - 1) + tr) / p; o[i] = a; } return o; }
  const PIV = 3, LOOK = 120;   // swing = highest/lowest of 3 candles on each side, from the last 120 candles
  function calc(cs) {
    const t = cs.map(x => x.t), o = cs.map(x => x.o), h = cs.map(x => x.h), l = cs.map(x => x.l), c = cs.map(x => x.c), n = c.length;
    const e12 = ema(c, 12), e26 = ema(c, 26), macd = e12.map((v, i) => v - e26[i]), bb = boll(c);
    const piv = [];
    for (let j = PIV; j < n - PIV; j++) {
      let hi = true, lo = true;
      for (let k = j - PIV; k <= j + PIV; k++) { if (k === j) continue; if (h[k] >= h[j]) hi = false; if (l[k] <= l[j]) lo = false; }
      if (hi) piv.push({ j, p: h[j] }); if (lo) piv.push({ j, p: l[j] });
    }
    const raw = c.map((v, i) => { if (i < 4) return 50; let hh = -Infinity, ll = Infinity; for (let j = i - 4; j <= i; j++) { if (h[j] > hh) hh = h[j]; if (l[j] < ll) ll = l[j]; } return hh > ll ? 100 * (v - ll) / (hh - ll) : 50; });
    const sk = sma(raw, 3).map(v => isNaN(v) ? 50 : v), sdd = sma(sk, 3).map(v => isNaN(v) ? 50 : v);
    const sar = new Array(n).fill(NaN), sup = new Array(n).fill(true);         // Parabolic SAR 0.02 / 0.2
    if (n > 1) { let up = c[1] >= c[0], af = 0.02, ep = up ? h[0] : l[0], s0 = up ? l[0] : h[0]; sar[0] = s0; sup[0] = up;
      for (let i = 1; i < n; i++) { s0 += af * (ep - s0);
        if (up) { s0 = Math.min(s0, l[i - 1], l[Math.max(0, i - 2)]); if (l[i] < s0) { up = false; s0 = ep; ep = l[i]; af = 0.02; } else if (h[i] > ep) { ep = h[i]; af = Math.min(af + 0.02, 0.2); } }
        else { s0 = Math.max(s0, h[i - 1], h[Math.max(0, i - 2)]); if (h[i] > s0) { up = true; s0 = ep; ep = h[i]; af = 0.02; } else if (l[i] < ep) { ep = l[i]; af = Math.min(af + 0.02, 0.2); } }
        sar[i] = s0; sup[i] = up; } }
    return { sar, sup, sk, sdd, t, o, h, l, c, e20: ema(c, 20), e50: ema(c, 50), rsi: rsi(c), macd, sig: ema(macd, 9), bu: bb.u, bl: bb.lo, at: atr(h, l, c), piv };
  }
  function recalc(name, P) { const a = A[name]; if (a.k[P].length < 2) return; a.I[P] = calc(a.k[P]); if (SPS().includes(P)) backtest(a); }

  /* ---------------- the method ---------------- */
  // nearest swing level touched by the last two candles, on the signal's side, known by candle i
  function bounce(I, i, d) {
    const hi = Math.max(I.h[i], I.h[i - 1]), lo = Math.min(I.l[i], I.l[i - 1]), tol = 0.3 * I.at[i], c = I.c[i];
    let best = null;
    for (const v of I.piv) {
      if (v.j + PIV > i - 1 || v.j < i - LOOK) continue;                 // must be known before the touch
      const touch = d < 0 ? Math.abs(hi - v.p) <= tol && c < v.p : Math.abs(lo - v.p) <= tol && c > v.p;
      if (touch && (!best || Math.abs(c - v.p) < Math.abs(c - best))) best = v.p;
    }
    const body = Math.abs(I.c[i] - I.o[i]), uw = I.h[i] - Math.max(I.o[i], I.c[i]), lw = Math.min(I.o[i], I.c[i]) - I.l[i];
    const turn = d < 0 ? (I.c[i] < I.o[i] || uw >= body) : (I.c[i] > I.o[i] || lw >= body);
    return { ok: best != null && turn, lvl: best };
  }
  function checks(I, i, d) {
    const c = I.c[i], pb = (c - I.bl[i]) / ((I.bu[i] - I.bl[i]) || 1e-12), b = bounce(I, i, d), r = I.rsi[i];
    return {
      b, pb, r,
      C: [
        { k: d < 0 ? 'Downtrend (EMA 20 < 50)' : 'Uptrend (EMA 20 > 50)', ok: d < 0 ? c < I.e20[i] && I.e20[i] < I.e50[i] : c > I.e20[i] && I.e20[i] > I.e50[i] },
        { k: b.lvl != null ? (d < 0 ? 'Bounced off resistance ' : 'Bounced off support ') : (d < 0 ? 'At resistance' : 'At support'), lvl: b.lvl, ok: b.ok },
        { k: 'RSI ' + (isNaN(r) ? '--' : r.toFixed(1)), ok: d < 0 ? r < 50 && r > 20 : r > 50 && r < 80 },
        { k: 'MACD ' + (I.macd[i] < I.sig[i] ? 'below' : 'above') + ' signal', ok: d < 0 ? I.macd[i] < I.sig[i] : I.macd[i] > I.sig[i] },
        { k: 'Bollinger %B ' + (isFinite(pb) ? Math.round(pb * 100) + '%' : '--'), ok: d < 0 ? pb > 0 && pb < 0.5 : pb > 0.5 && pb < 1 }]
    };
  }
  // 1-minute trend at time tEnd (last 1-minute candle closed by then)
  function oneMin(a, tEnd, d) {
    const Q = CP(), q = tfn(Q), k = a.k[Q], I = a.I[Q];
    if (!I) return { ok: false, txt: q + ': no candles yet' };
    let m = k.length - 1; while (m >= 0 && k[m].t + Q > tEnd) m--;
    const need = Q === 300 ? N5 : 52; if (m < need - 1) return { ok: false, txt: `${q}: collecting ${Math.max(0, m + 1)}/${need}` };
    const ok = d < 0 ? I.c[m] < I.e20[m] && I.e20[m] < I.e50[m] : I.c[m] > I.e20[m] && I.e20[m] > I.e50[m];
    return { ok, txt: q + ' trend ' + (ok ? 'agrees' : 'does not agree') };
  }
  const STEPS = [10, 20, 50, 100, 200, 500, 1000];
  function stepOf(a, I, i) {
    const pt = Math.pow(10, -(a.dec || 5));
    const man = +cfg.bStep || +cfg.rStep;   // 2.16.3: the points you pick on the dashboard, in every mode (Bot only before)
    if (man) return { st: man * pt, pt };
    for (const n of STEPS) if (n * pt >= 2 * I.at[i]) return { st: n * pt, pt };
    return { st: 1000 * pt, pt };
  }
  function judgeRN(a, i, I0) {
    const I = I0 || a.I[SP()], o = I.o[i], h = I.h[i], l = I.l[i], c = I.c[i], rg = h - l;
    const body = Math.abs(c - o), top = Math.max(o, c), bot = Math.min(o, c), uw = h - top, lw = bot - l;
    const { st, pt } = stepOf(a, I, i), tol = Math.max(pt, st * 0.05);
    let J = null;
    for (const d of (FD ? [FD] : [-1, 1])) {
      const wick = d < 0 ? uw : lw, other = d < 0 ? lw : uw;
      const shape = rg > 0 && wick >= body && wick >= 0.4 * rg && other <= 0.3 * rg;
      // the wick TIP must sit on a round line (within cfg.rTol points); body stays on the near side of the line
      const tip = d < 0 ? h : l, L = Math.round(tip / st) * st, tt = Math.max(Math.max(1, +cfg.rTol || 2) * pt, 0.12 * (I.at[i] || 0)) + 1e-12;   // 2.16.3: or 12% of a normal candle
      const onLine = Math.abs(tip - L) <= tt && (d < 0 ? top <= L + tt && c <= L : bot >= L - tt && c >= L);
      const push = d < 0 ? c > I.c[i - 3] || I.h[i] > Math.max(I.h[i - 1], I.h[i - 2], I.h[i - 3]) : c < I.c[i - 3] || I.l[i] < Math.min(I.l[i - 1], I.l[i - 2], I.l[i - 3]);
      const trend = d < 0 ? I.e20[i] < I.e50[i] : I.e20[i] > I.e50[i];
      const ratio = body > 0 ? wick / body : 99, rs = I.rsi[i], rsOff = cfg.rRsi === 'off';
      const rsOk = rsOff || (cfg.rRsi === 'turn' ? (d < 0 ? rs >= 55 : rs <= 45) : (d < 0 ? rs > 30 : rs < 70));
      const C = [
        { k: (d < 0 ? 'Upper' : 'Lower') + ' wick ' + (body > 0 ? ratio.toFixed(1) + '× body' : 'on a doji'), ok: shape },
        { k: 'Wick tip on round line ' + px(a, L) + (onLine ? '' : ` (tip ${px(a, tip)}, off by ${Math.round(Math.abs(tip - L) / pt)} pts)`) + ` · lines every ${px(a, st)}, allow ±${Math.round(tt / pt)} pts`, ok: onLine },
        { k: d < 0 ? 'Price pushed up into it' : 'Price dipped into it', ok: push },
        { k: d < 0 ? 'Downtrend (EMA 20 < 50)' : 'Uptrend (EMA 20 > 50)', ok: trend || !cfg.rTrend, opt: !cfg.rTrend },
        { k: 'RSI ' + (isNaN(rs) ? '--' : rs.toFixed(1)) + (rsOff ? '' : cfg.rRsi === 'turn' ? (d < 0 ? ' (needs ≥ 55)' : ' (needs ≤ 45)') : (d < 0 ? ' (needs > 30)' : ' (needs < 70)')), ok: rsOk, opt: rsOff }];
      const n = C.filter(x => x.ok).length;
      const X = { d, C, n, L, ratio, sc: shape && ratio >= 2 ? 5 : 4, ok: shape && onLine && push && (trend || !cfg.rTrend) && rsOk, rs };
      if (!J || X.ok > J.ok || (X.ok === J.ok && n > J.n)) J = X;
    }
    J.m = cfg.mtf ? oneMin(a, I.t[i] + SP(), J.d) : { ok: true, txt: tfn(CP()) + ' check off' };
    J.base = J.ok && J.m.ok;
    J.sig = J.base && J.sc >= cfg.minS;
    J.why = `Price ${J.d < 0 ? 'rose into' : 'fell into'} the round line ${px(a, J.L)} and was rejected: ${J.d < 0 ? 'upper' : 'lower'} wick ${J.ratio >= 99 ? 'on a doji' : J.ratio.toFixed(1) + '× the body'}, closed at ${px(a, c)}. ` +
      (cfg.rTrend ? (J.d < 0 ? 'Downtrend (EMA 20 below EMA 50). ' : 'Uptrend (EMA 20 above EMA 50). ') : '') + (cfg.rRsi !== 'off' && !isNaN(J.rs) ? `RSI ${J.rs.toFixed(1)}. ` : '') + J.m.txt + '.';
    return J;
  }
  // 2.15.8 Bot rule for the long-wick pin bar and double rejection: the rejection must be AT a round line (the wick reaches
  // the line, the body closes back on the trade's side) and the main trend (5m EMA 20/50) must point the signal's way,
  // i.e. a short pullback to a round line, then back with the trend.
  function botLine(a, I, i, d, js) {
    const { st, pt } = stepOf(a, I, i), tol = Math.max(1, +cfg.rTol || 2) * pt + 1e-12, auto = !+cfg.bStep && !+cfg.rStep;
    const touch = j => { const o = I.o[j], c = I.c[j], top = Math.max(o, c), bot = Math.min(o, c);
      if (d > 0) { const L = Math.ceil((I.l[j] - tol) / st) * st; return { ok: L <= bot + tol, L }; }
      const L = Math.floor((I.h[j] + tol) / st) * st; return { ok: L >= top - tol, L }; };
    let ok, L;
    if (js.length === 1) ({ ok, L } = touch(js[0]));
    else { const t1 = touch(js[0]), t2 = touch(js[1]); L = t2.L; ok = t1.ok && t2.ok && Math.abs(t1.L - t2.L) < st / 2; }
    return { k: `At a round line ${px(a, L)} (lines every ${Math.round(st / pt)} pts${auto ? ', auto: set the points on the dashboard' : ''}): ${ok ? (d > 0 ? 'the wick touched it, closed above' : 'the wick touched it, closed below') : 'not touched'}`, ok, L };
  }
  // 2.16.5 Market filter for the bot's quick reversals (pin bar, double rejection):
  //   'range' (default): take them only in a ranging market, judged from ATR on the 1m candles: volatility not expanding
  //     (ATR at most 1.1x its last-hour average), price boxed in (last 30 candles span at most 10 normal candles) and
  //     going nowhere (net move over 30 candles at most 3 normal candles). No trend needed: the rejection sets the side.
  //   'trend': the 5m trend must agree (2.15.8 to 2.16.4).   'off': no market filter.
  function botMarket(a, I, i, d) {
    const mk = cfg.mkt || 'range';
    if (mk === 'trend') return botTrend(a, I, i, d);
    if (mk === 'off') return { ok: true, txt: 'Market filter off' };
    if (i < 62) return { ok: false, txt: 'Ranging market: collecting candles' };
    let s = 0; for (let j = i - 61; j < i - 1; j++) s += I.at[j]; const avg = s / 60, at = I.at[i - 1];   // up to the candle before the signal candle (its own wick would lift ATR)
    let hi = -Infinity, lo = Infinity; for (let j = i - 30; j < i; j++) { hi = Math.max(hi, I.h[j]); lo = Math.min(lo, I.l[j]); }
    const xA = at / avg, box = (hi - lo) / avg, net = Math.abs(I.c[i - 1] - I.c[i - 31]) / avg;
    const ok1 = xA <= 1.1, ok2 = box <= 10, ok3 = net <= 3, ok = ok1 && ok2 && ok3;
    const why = [!ok1 ? 'volatility rising' : '', !ok2 ? 'price not boxed in' : '', !ok3 ? 'price travelling (trend)' : ''].filter(Boolean).join(', ');
    return { ok, txt: `Ranging market ${ok ? 'agrees' : 'NO (' + why + ')'}: ATR ${xA.toFixed(1)}× its 1h average (≤1.1) · last 30 candles span ${box.toFixed(1)} normal candles (≤10) · net move ${net.toFixed(1)} (≤3)` };
  }
  function botTrend(a, I, i, d) {
    const m = oneMin(a, I.t[i] + SP(), d), q = tfn(CP());
    return /collecting|no candles/.test(m.txt) ? { ok: false, txt: m.txt } : { ok: m.ok, txt: `Main trend (${q}) ${m.ok ? 'agrees: ' + (d > 0 ? 'up' : 'down') : 'is not ' + (d > 0 ? 'up' : 'down') + ` (${d > 0 ? 'BUY' : 'SELL'} needs it)`}` };
  }
  // pin bar whose wick crosses at least two round lines: upper wick = SELL, lower wick = BUY (any colour)
  function judgePW(a, i, I) {
    const o = I.o[i], h = I.h[i], l = I.l[i], c = I.c[i], rg = h - l, body = Math.abs(c - o), top = Math.max(o, c), bot = Math.min(o, c), uw = h - top, lw = bot - l;
    // 2.15.2: long-wick pin bar, the same at any chart zoom (was: wick crossing 2 chart lines). The wick must be at
    // least 2x a normal candle (ATR 14 before it); strong at 3x, or a wick 3x the body.
    // 2.15.9: the wick must cover at least 2 round lines (at the points you set on the Bot dashboard) and the candle closes
    // beyond the nearest line (above it for BUY, below it for SELL); strong with 3 lines or a wick 3x the body
    const at = I.at[i - 1] || I.at[i], { st, pt } = stepOf(a, I, i), tol = Math.max(1, +cfg.rTol || 2) * pt + 1e-12;
    let J = null;
    for (const d of (FD ? [FD] : [-1, 1])) {
      const wick = d < 0 ? uw : lw, other = d < 0 ? lw : uw, ratio = body > 0 ? wick / body : 99, x = at ? wick / at : 0;
      const shape = rg > 0 && wick >= 2 * body && wick >= 0.6 * rg && other <= 0.25 * rg;
      const lo = d > 0 ? l : top, hi = d > 0 ? bot : h, first = Math.ceil((lo - tol) / st), last = Math.floor((hi + tol) / st), nl = Math.max(0, last - first + 1);
      const Ln = (d > 0 ? last : first) * st, past = nl > 0 && (d > 0 ? c >= Ln - tol : c <= Ln + tol);
      const C = [
        { k: 'Pin bar: ' + (d < 0 ? 'upper' : 'lower') + ' wick ' + (body > 0 ? ratio.toFixed(1) + '× body' : 'on a doji') + ', ' + Math.round(rg ? wick / rg * 100 : 0) + '% of the candle', ok: shape },
        { k: `Wick covers ${nl} round line${nl === 1 ? '' : 's'} (every ${Math.round(st / pt)} pts${!+cfg.bStep && !+cfg.rStep ? ', auto: set the points on the dashboard' : ''}), needs 2`, ok: nl >= 2 },
        { k: nl ? `Closed ${d > 0 ? 'above' : 'below'} the nearest line ${px(a, Ln)}` : 'Close beyond the nearest line: no line', ok: past }];
      const X = { d, C, n: C.filter(x => x.ok).length, x, nl, Ln, ratio, sc: nl >= 3 || ratio >= 3 ? 5 : 4, ok: shape && nl >= 2 && past };
      if (!J || X.ok > J.ok || (X.ok === J.ok && X.n > J.n)) J = X;
    }
    // 2.15.8: the wick touches a round line and the main trend agrees (a pullback in the trend), not a counter-trend pin
    if (cfg.pTrend !== 'old') J.m = botMarket(a, I, i, J.d);   // 2.16.5: market filter (range by default)
    else if (cfg.pTrend === 'off') J.m = { ok: true, txt: 'Opposite-trend check off' };
    else if (cfg.pTrend === 'htf') { const m = oneMin(a, I.t[i] + SP(), -J.d), q = tfn(CP()); J.m = /collecting|no candles/.test(m.txt) ? m : { ok: m.ok, txt: `${q} trend ${m.ok ? 'is ' + (J.d < 0 ? 'up' : 'down') + ' (opposite, as needed)' : 'is not ' + (J.d < 0 ? 'up' : 'down') + ` (${J.d < 0 ? 'SELL' : 'BUY'} needs a ${J.d < 0 ? 'rising' : 'falling'} trend)`}` }; }
    else { const up = I.e20[i - 1] > I.e50[i - 1]; const ok = J.d < 0 ? up : !up; J.m = { ok, txt: `Trend before the pin: ${up ? 'up' : 'down'} (EMA 20 ${up ? '>' : '<'} 50) · ${J.d < 0 ? 'SELL needs up' : 'BUY needs down'}` }; }
    J.base = J.ok && J.m.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];
    J.why = `${J.d < 0 ? 'Pin bar with a long upper wick' : 'Pin bar with a long lower wick'} (${J.ratio >= 99 ? 'doji body' : J.ratio.toFixed(1) + '× the body'}), the wick across ${J.nl} round lines; closed at ${px(a, c)}, ${J.d > 0 ? 'above' : 'below'} the line ${px(a, J.Ln)}. ${J.m.txt}.`;
    return J;
  }
  // double rejection: a short trend, then two rejection candles (any colour) whose wick tips or body edges sit on one line
  function judgeDR(a, i, I) {
    const pt = Math.pow(10, -(a.dec || 5)), at = I.at[i] || I.at[i - 1] || 0, tol = cfg.dTol ? cfg.dTol * pt : Math.max(2 * pt, 0.12 * at), N = Math.max(3, +cfg.dMin || 5);
    // a pin (long wick toward the line) or a hammer (small body at the line, long wick away from it)
    const rej = (j, d) => { const o = I.o[j], h = I.h[j], l = I.l[j], c = I.c[j], rg = h - l, body = Math.abs(c - o), top = Math.max(o, c), bot = Math.min(o, c), wick = d < 0 ? h - top : bot - l, tail = d < 0 ? bot - l : h - top;
      const pin = rg > 0 && wick >= body && wick >= 0.4 * rg, ham = !pin && rg > 0 && body <= 0.35 * rg && tail >= 2 * body && tail >= 0.5 * rg;
      const f = (w, nm) => nm + ' ' + (body > 0 ? (w / body).toFixed(1) + '× body' : 'on a doji') + ', ' + Math.round(rg ? w / rg * 100 : 0) + '% of the candle';
      return { ok: pin || ham, pin, strong: rg > 0 && wick >= 2 * body && wick > 0.5 * rg, tip: d < 0 ? h : l, edge: d < 0 ? top : bot,
        txt: pin ? 'pin bar, ' + f(wick, d < 0 ? 'upper wick' : 'lower wick') : ham ? 'hammer, body at the ' + (d < 0 ? 'top' : 'bottom') + ', ' + f(tail, d < 0 ? 'lower wick' : 'upper wick') : 'no rejection: ' + f(wick, d < 0 ? 'upper wick' : 'lower wick') }; };
    let J = null;
    for (const d of (FD ? [FD] : [-1, 1])) {
      const r1 = rej(i - 1, d), r2 = rej(i, d), P = [[r1.tip, r2.tip, 'wick tips'], [r1.edge, r2.edge, 'body edges'], [r1.tip, r2.edge, 'wick tip and body edge'], [r1.edge, r2.tip, 'body edge and wick tip']];
      const al = P.map(p => ({ p, gap: Math.abs(p[0] - p[1]) })).sort((x, y) => x.gap - y.gap)[0], same = al.gap <= tol + pt * 0.01;
      const L = d < 0 ? Math.max(r1.tip, r2.tip) : Math.min(r1.tip, r2.tip);            // the line that was rejected
      let tr = null;
      for (let k = N; k <= 12 && i - 1 - k >= 0; k++) {
        let lo = Infinity, hi = -Infinity; for (let j = i - 1 - k; j <= i - 2; j++) { lo = Math.min(lo, I.l[j]); hi = Math.max(hi, I.h[j]); }
        const move = d < 0 ? L - lo : hi - L, edgeOk = d < 0 ? hi <= L + tol : lo >= L - tol, net = (I.c[i - 2] - I.o[i - 1 - k]) * -d;
        if (move >= 1.5 * at && edgeOk && net >= 0.8 * at) { tr = { k, move }; break; }
      }
      const C = [
        { k: `Short ${d < 0 ? 'uptrend' : 'downtrend'} into the line: ` + (tr ? `${(tr.move / at).toFixed(1)} ATR over ${tr.k} candles` : `not found (${N} to 12 candles moving 1.5 ATR, with the line at the ${d < 0 ? 'top' : 'bottom'})`), ok: !!tr },
        { k: '1st rejection candle: ' + r1.txt, ok: r1.ok },
        { k: '2nd rejection candle: ' + r2.txt, ok: r2.ok },
        { k: 'At least one of them is a pin bar', ok: r1.pin || r2.pin },
        { k: `Same line: ${al.p[2]} ${px(a, al.p[0])} and ${px(a, al.p[1])}, ${Math.round(al.gap / pt)} pts apart (allowed ${Math.round(tol / pt)})`, ok: same }];
      const n = C.filter(x => x.ok).length, X = { d, C, n, L, lv: (al.p[0] + al.p[1]) / 2, sc: r1.strong || r2.strong ? 5 : 4, ok: !!tr && r1.ok && r2.ok && (r1.pin || r2.pin) && same };
      if (!J || X.ok > J.ok || (X.ok === J.ok && n > J.n)) J = X;
    }
    // 2.16.2: the rejection level itself (the matching wick tips / body edges) must be ON a round line, not just cross one
    { const { st, pt } = stepOf(a, I, i), R0 = Math.round(J.lv / st) * st, tl = Math.max(2 * pt, 0.12 * at) + pt * 0.01, off = Math.abs(J.lv - R0), ok = off <= tl,
        auto = !+cfg.bStep && !+cfg.rStep;
      J.bl = { k: `Rejection on a round line: ${px(a, J.lv)} vs line ${px(a, R0)} (every ${Math.round(st / pt)} pts${auto ? ', auto: set the points on the dashboard' : ''}), ${Math.round(off / pt)} pts off, allowed ${Math.round(tl / pt)}`, ok, L: R0 }; }
    J.C.push(J.bl); J.m = botMarket(a, I, i, J.d);
    J.base = J.ok && J.bl.ok && J.m.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];   // strong = a wick at least 2x the body and over half the candle
    J.why = `After a short ${J.d < 0 ? 'rise' : 'fall'}, two candles in a row were rejected at ${px(a, J.L)} (${J.d < 0 ? 'upper' : 'lower'} wicks, any colour, on the same line${J.bl.ok ? ', the round line ' + px(a, J.bl.L) : ''}). ${J.m.txt}. Next candle: ${J.d < 0 ? 'SELL' : 'BUY'}.`;
    return J;
  }
  // Fibonacci pullback in a trend, entered when Parabolic SAR flips back to the trend's side
  function judgeFS(a, i, I) {
    const pt = Math.pow(10, -(a.dec || 5)), at = I.at[i] || 0, tol = Math.max(2 * pt, 0.15 * at), FIB = [0.382, 0.5, 0.618, 0.786];
    let J = null;
    for (const d of (FD ? [FD] : [1, -1])) {
      const fl = j => d > 0 ? I.sup[j] && !I.sup[j - 1] : !I.sup[j] && I.sup[j - 1], flip = (fl(i) || fl(i - 1)) && (d > 0 ? I.sup[i] : !I.sup[i]), flipAgo = fl(i) ? 0 : 1;
      // the leg: BUY = swing low then swing high (before the pullback); SELL = swing high then swing low
      let p = i, pv = d > 0 ? Infinity : -Infinity;                         // pullback extreme in the last 5 candles
      for (let j = i - 4; j <= i; j++) if (d > 0 ? I.l[j] < pv : I.h[j] > pv) { pv = d > 0 ? I.l[j] : I.h[j]; p = j; }
      let e = -1, ev = d > 0 ? -Infinity : Infinity;                        // leg end (the high for BUY) before the pullback extreme
      for (let j = Math.max(0, i - 60); j < p; j++) if (d > 0 ? I.h[j] > ev : I.l[j] < ev) { ev = d > 0 ? I.h[j] : I.l[j]; e = j; }
      let s = -1, sv = d > 0 ? Infinity : -Infinity;                        // leg start (the low for BUY) before the leg end
      for (let j = Math.max(0, i - 60); j < e; j++) if (d > 0 ? I.l[j] < sv : I.h[j] > sv) { sv = d > 0 ? I.l[j] : I.h[j]; s = j; }
      const leg = Math.abs(ev - sv), legOk = s >= 0 && e > s && leg >= 3 * at;
      const ret = legOk ? (d > 0 ? (ev - pv) / leg : (pv - ev) / leg) : NaN;
      let lv = null; if (legOk && ret >= 0.35 && ret <= 0.8) for (const f of FIB) { const L = d > 0 ? ev - f * leg : ev + f * leg; if (!lv || Math.abs(pv - L) < Math.abs(pv - lv.L)) lv = { f, L }; }   // in the 38-79% zone
      let tr, trTxt;
      if (cfg.fTrend === 'off') { tr = true; trTxt = 'Trend filter off'; }
      else if (cfg.fTrend === 'htf') { const m = oneMin(a, I.t[i] + SP(), d); tr = m.ok; trTxt = m.txt; }
      else { const up = I.c[i] > I.e50[i] && I.e50[i] > I.e50[i - 10], dn = I.c[i] < I.e50[i] && I.e50[i] < I.e50[i - 10]; tr = d > 0 ? up : dn;
        trTxt = `Trend: price ${I.c[i] > I.e50[i] ? 'above' : 'below'} EMA 50, EMA 50 ${I.e50[i] > I.e50[i - 10] ? 'rising' : 'falling'} (${d > 0 ? 'BUY needs above + rising' : 'SELL needs below + falling'})`; }
      const r = I.rsi[i], rEx = d > 0 ? Math.min(...I.rsi.slice(i - 7, i + 1)) : Math.max(...I.rsi.slice(i - 7, i + 1));
      const rsOk = d > 0 ? rEx <= 45 && r > I.rsi[i - 1] && r < 65 : rEx >= 55 && r < I.rsi[i - 1] && r > 35;
      const tol0 = tol, body = Math.abs(I.c[i] - I.o[i]), calm = body <= 1.5 * at;
      const col = j => Math.sign(I.c[j] - I.o[j]), three = col(i) === d && col(i - 1) === d && col(i - 2) === d;
      const C = [
        { k: legOk ? `${d > 0 ? 'Up' : 'Down'}-leg ${(leg / at).toFixed(1)} ATR, pulled back ${isNaN(ret) ? '--' : Math.round(ret * 100)}%` : `No ${d > 0 ? 'up' : 'down'}-leg of 4 ATR in the last 60 candles`, ok: legOk },
        { k: lv ? `Pullback reached the Fibonacci zone (${Math.round(ret * 100)}%, nearest level ${(lv.f * 100).toFixed(1)}% at ${px(a, lv.L)})` : `Pullback ${isNaN(ret) ? '--' : Math.round(ret * 100) + '%'}: not in the Fibonacci zone (38 to 79% of the leg)`, ok: !!lv },
        { k: flip ? `Parabolic SAR flipped ${d > 0 ? 'below' : 'above'} the price ${flipAgo ? 'on the previous candle' : 'on this candle'}` : `No SAR flip in the last 2 candles (SAR ${I.sup[i] ? 'below' : 'above'} the price)`, ok: flip },
        { k: trTxt, ok: tr, opt: cfg.fTrend === 'off' },
        { k: `RSI ${isNaN(r) ? '--' : r.toFixed(0)}, ${d > 0 ? 'low' : 'high'} ${isNaN(rEx) ? '--' : rEx.toFixed(0)} in 8 candles (${d > 0 ? 'needs a dip to 45, rising, below 65' : 'needs a rise to 55, falling, above 35'})`, ok: rsOk },
        { k: `Flip candle body ${at ? (body / at).toFixed(1) : '--'} ATR (spike if over 1.5)`, ok: calm },
        { k: three ? `3rd ${d > 0 ? 'green' : 'red'} candle in a row` + (cfg.f3 === false ? ' (allowed)' : ' (skipped)') : 'Not the 3rd same-colour candle in a row', ok: !three || cfg.f3 === false, opt: cfg.f3 === false }];
      const n = C.filter(x => x.ok).length, X = { d, C, n, L: lv && lv.L, sc: lv && ret >= 0.5 && ret <= 0.66 && fl(i) ? 5 : 4, ok: C.every(x => x.ok) };   // strong: golden zone (50-66%) and SAR flipped on this candle
      if (!J || X.ok > J.ok || (X.ok === J.ok && n > J.n)) J = X;
    }
    J.m = { ok: true, txt: cfg.fTrend === 'htf' ? 'higher timeframe checked above' : 'no higher-timeframe check' };
    J.base = J.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];
    J.why = `${J.d > 0 ? 'Uptrend pullback' : 'Downtrend rally'} to a Fibonacci level${J.L != null ? ' (' + px(a, J.L) + ')' : ''}, then Parabolic SAR flipped back ${J.d > 0 ? 'below' : 'above'} the price. Next candle: ${J.d > 0 ? 'BUY' : 'SELL'}.`;
    return J;
  }
  function judgeBS(a, i, I) {
    let J = null;
    const o = I.o[i], h = I.h[i], l = I.l[i], c = I.c[i], body = Math.abs(c - o), at = I.at[i];
    const bw = I.bu[i] - I.bl[i], bw5 = I.bu[i - 5] - I.bl[i - 5], { st, pt } = stepOf(a, I, i), tol = Math.max(pt, st * 0.05);
    for (const d of (FD ? [FD] : [-1, 1])) {
      const pk = j => d < 0 ? I.h[j] > I.bu[j] && I.c[j] <= I.bu[j] : I.l[j] < I.bl[j] && I.c[j] >= I.bl[j];
      const pj = pk(i) ? i : pk(i - 1) && (d < 0 ? I.c[i] <= I.c[i - 1] : I.c[i] >= I.c[i - 1]) ? i - 1 : -1, poke = pj >= 0, q = poke ? pj : i;   // poke now, or one candle ago and not continuing
      const qo = I.o[q], qc = I.c[q], qh = I.h[q], ql = I.l[q], qb = Math.abs(qc - qo);
      const wick = d < 0 ? qh - Math.max(qo, qc) : Math.min(qo, qc) - ql, wk = wick > 0 && wick >= 0.5 * qb;
      const k0 = I.sk[i], k1 = I.sk[i - 1], d0 = I.sdd[i];
      const ext = Math.max(...[i - 2, i - 1, i].map(j => d < 0 ? Math.max(I.sk[j], I.sdd[j]) : -Math.min(I.sk[j], I.sdd[j])));
      const stoch = d < 0 ? ext >= 80 && k0 < d0 && k0 < k1 : ext >= -20 && k0 > d0 && k0 > k1;
      const tip = d < 0 ? qh : ql;
      let lvl = null;
      for (const v of I.piv) { if (v.j + PIV > q - 1 || v.j < q - LOOK) continue; if (Math.abs(tip - v.p) <= 0.3 * at && (d < 0 ? v.p >= I.h[v.j] : v.p <= I.l[v.j])) { lvl = v.p; break; } }
      const L = Math.round(tip / st) * st, onRound = Math.abs(tip - L) <= tol || (d < 0 ? L <= qh && L >= Math.max(qo, qc) : L >= ql && L <= Math.min(qo, qc));
      const level = lvl != null || onRound;
      const slope = (I.e50[i] - I.e50[i - 10]) * -d;            // EMA 50 move against the trade
      const calm = bw5 > 0 && bw / bw5 < 1.5 && slope < at;
      const C = [
        { k: (d < 0 ? 'Poked above upper band, closed back' : 'Poked below lower band, closed back') + (pj === i - 1 ? ' (previous candle)' : ''), ok: poke },
        { k: 'Rejection wick ' + (qb > 0 ? (wick / qb).toFixed(1) + '× body' : 'on a doji'), ok: wk },
        { k: `Stochastic ${k0.toFixed(0)}/${d0.toFixed(0)} ` + (d < 0 ? 'turning down from 80+' : 'turning up from 20-'), ok: stoch },
        { k: 'At a level ' + (lvl != null ? px(a, lvl) : onRound ? px(a, L) + ' (round)' : ''), ok: level },
        { k: 'Not a runaway (bands ' + (bw5 > 0 ? (bw / bw5).toFixed(1) : '--') + '×, EMA 50 ' + (at > 0 ? (slope / at).toFixed(1) : '--') + ' ATR)', ok: calm }];
      const sc = C.filter(x => x.ok).length, X = { d, C, sc, ok: poke && stoch && calm && sc >= 4, k0 };
      if (!J || X.ok > J.ok || (X.ok === J.ok && sc > J.sc)) J = X;
    }
    J.m = { ok: true, txt: 'no higher-timeframe check' };
    J.base = J.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];
    const setupD = J.d;
    J.why = `Price ${J.d < 0 ? 'poked above the upper' : 'poked below the lower'} Bollinger band and closed back inside. Stochastic ${J.d < 0 ? 'turned down from above 80' : 'turned up from below 20'}. ` +
      J.C.filter((x, k) => k === 1 || k === 3).map(x => (x.ok ? '' : 'Not: ') + x.k.trim()).join('. ') + '.';
    if (cfg.bRev) {          // reverse mode: same setup, opposite trade
      J.d = -setupD; J.rev = true;
      J.m = { ok: true, txt: `REVERSE mode: setup says ${setupD < 0 ? 'SELL' : 'BUY'}, signal is ${J.d < 0 ? 'SELL' : 'BUY'}` };
      J.why = `REVERSE mode: the setup says ${setupD < 0 ? 'SELL' : 'BUY'}, this signal trades ${J.d < 0 ? 'SELL' : 'BUY'}. ` + J.why;
    }
    return J;
  }
  let FD = 0;   // when set, judge only this setup direction (used to explain a get-ready that failed)
  function judge(a, i, g, I0) {
    const I = I0 || a.I[SPg(g)]; if (!I || i < 55 || i >= I.c.length) return null;
    if (g === 'rn') return judgeRN(a, i, I);
    if (g === 'pw') return judgePW(a, i, I);
    if (g === 'dr') return judgeDR(a, i, I);
    if (g === 'fs') return judgeFS(a, i, I);
    if (g === 'bs') return judgeBS(a, i, I);
    let J = null;
    for (const d of (FD ? [FD] : [1, -1])) { const X = checks(I, i, d), sc = X.C.filter(x => x.ok).length; if (!J || sc > J.sc || (sc === J.sc && X.C[0].ok)) J = Object.assign({ d, sc }, X); }
    const tEnd = I.t[i] + SP();
    J.m = cfg.mtf ? oneMin(a, tEnd, J.d) : { ok: true, txt: tfn(CP()) + ' check off' };
    J.base = J.C[0].ok && J.C[1].ok && J.sc >= 4 && J.m.ok;      // counted in the results
    J.sig = J.base && J.sc >= cfg.minS;                            // shown as a signal
    J.why = (J.d < 0 ? 'Price is below EMA 20 and EMA 20 is below EMA 50: a downtrend. ' : 'Price is above EMA 20 and EMA 20 is above EMA 50: an uptrend. ') +
      (J.b.lvl != null ? `Price touched ${J.d < 0 ? 'resistance' : 'support'} ${px(a, J.b.lvl)} and turned ${J.d < 0 ? 'down' : 'up'}. ` : '') +
      `RSI ${isNaN(J.r) ? '--' : J.r.toFixed(1)}, MACD ${J.C[3].ok ? (J.d < 0 ? 'below' : 'above') : (J.d < 0 ? 'above' : 'below')} signal, %B ${isFinite(J.pb) ? Math.round(J.pb * 100) : '--'}%. ${J.m.txt}.`;
    return J;
  }

  const newSt = () => ({ 4: { w: 0, l: 0 }, 5: { w: 0, l: 0 } });
  const rateFrom = (t, min) => { if (!t) return { r: null, n: 0 }; let w = 0, l = 0; for (const s of [4, 5]) if (s >= min) { w += t[s].w; l += t[s].l; } return { r: w + l ? w / (w + l) : null, n: w + l }; };
  function backtest(a) { for (const g of ['tb', 'rn', 'pw', 'bs', 'dr', 'fs']) a.bt[g] = ACT().includes(g) ? backtest1(a, g) : null; }
  function backtest1(a, g) {
    const k = a.k[SPg(g)], t = newSt(), ah = Math.max(1, Math.round(EXg(g) / SPg(g)));
    let lastI = -9;
    for (let i = 55; i + ah < k.length; i++) { const J = judge(a, i, g); if (!J || !J.base || i - lastI < 2) continue; lastI = i; const mv = k[i + ah].c - k[i].c; if (!mv) continue; Math.sign(mv) === J.d ? t[J.sc].w++ : t[J.sc].l++; }
    return t;
  }
  // live results (with your delay) once there are 30, otherwise the history check
  function rateOf(a, min, g) { const L = rateFrom(a.st[g], min); return L.n >= 30 ? Object.assign(L, { src: 'live' }) : Object.assign(rateFrom(a.bt[g], min), { src: 'history' }); }

  /* ---------------- per-second prices: score every signal with your delay ---------------- */
  let stKey = '';
  function secTick(a, t, q) {
    const sec = Math.floor(t), S = a.sp || (a.sp = { last: null, cur: q, p: [], n: 0, pend: [] });
    if (S.last === null) { S.last = sec; S.cur = q; return; }
    if (sec > S.last) {
      if (sec - S.last > 30) { S.p = []; S.pend = S.pend.filter(x => x.id); }   // tab was asleep
      else for (let k = S.last; k < sec; k++) pushSec(a, S.cur);
      S.last = sec;
    }
    S.cur = q;
  }
  function pushSec(a, q) {
    const S = a.sp; S.p.push(q); if (S.p.length > 600) S.p.shift();
    const j = S.n++, base = S.n - S.p.length, P = i => S.p[i - base];
    let changed = false;
    S.pend = S.pend.filter(x => {
      if (j < x.j + x.d + x.e) return true;
      const en = P(x.j + x.d), ex = P(x.j + x.d + x.e);
      if (en == null || ex == null) return false;
      const res = ex === en ? 'draw' : Math.sign(ex - en) === x.sd ? 'win' : 'loss';
      if (x.id) { const L = log.find(y => y.id === x.id); if (L && !L.res) { L.entry = en; L.exit = ex; L.res = res; changed = true; } }
      else if (res !== 'draw') res === 'win' ? a.st[x.g][x.sc].w++ : a.st[x.g][x.sc].l++;
      return false;
    });
    if (changed) saveLog();
  }

  /* ---------------- get ready: would the forming candle give a signal if it closed now? ---------------- */
  let pres = [];   // recent get-ready alerts from all windows: {id, a, st, dir, sc, tf, end, hit}
  function preCheck(name) {
    if (cfg.pre === 'off') return;
    const a = A[name], nowS = Date.now() / 1000;
    if (nowS - (a.preT || 0) < 1) return;
    a.preT = nowS;
    for (const P of SPS()) {
    const f = a.f[P]; if (!f) continue;
    const age = nowS - f.t; if (age < P * 0.3 || age > P) continue;
    const k = a.k[P]; if (k.length < 56 || k[k.length - 1].t !== f.t - P) continue;
    const I = calc(k.slice(-300).concat([{ t: f.t, o: f.o, h: f.h, l: f.l, c: f.c }])), i = I.c.length - 1;
    for (const g of ACT().filter(g => SPg(g) === P)) {
      if (f.t - (a.lb[g] || 0) <= P) continue;       // the real signal would be skipped (one setup, one signal)
      const id = name + '|' + g + P + '|' + f.t;
      if (pres.some(x => x.id === id)) continue;
      const J = judge(a, i, g, I); if (!J || !J.sig) continue;
      if (cfg.minPay && payOf(name) && payOf(name) < cfg.minPay) continue;
      if (cfg.edge) { const r = rateOf(a, J.sc, g); if (!(r.r != null && r.r > be(payOf(name)) && r.n >= 30)) continue; }
      const pr = { id, a: name, st: g, dir: J.d, sc: J.sc, tf: P, end: f.t + P, hit: false, pay: payOf(name), rev: !!J.rev, ln: g === 'dr' && J.bl ? J.bl.L : undefined };
      addPre(pr); bc({ type: 'pre', pr }); preNote(pr);
    }
    }
  }
  function addPre(pr) {
    if (pres.some(x => x.id === pr.id)) return;
    pres.unshift(pr); pres = pres.slice(0, 200); tgOnPre(pr);
    if (cfg.snd && document.visibilityState === 'visible') try { const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 520; g.gain.value = .1; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .15); } catch (e) {}
  }
  function setMiss(id, why, cl) {
    const p = pres.find(x => x.id === id); if (!p || p.hit || p.miss) return;
    p.miss = why; p.cl = cl;
    if (tgLead && cfg.tgChat && cfg.tgPre && cfg.mode === 'bot' && tgPreSent.has(id)) tgA(`${stTag(p.st, false)}${TG_NO}<b>NO TRADE</b> · not confirmed: ${p.dir > 0 ? 'BUY' : 'SELL'} ${esc(nice(p.a))} · candle closed at ${esc(cl)}\n<i>${esc(why)}</i>\nNo signal. Do not trade it.`);
  }
  function markPre(sig) { const p = pres.find(x => x.id === sig.id); if (!p) return; if (p.dir === sig.dir) p.hit = true; else p.miss = p.miss || 'the candle turned: the signal went the other way'; }   // same id: pair, strategy, candle
  function preNote(pr) {
    if (cfg.mode !== 'bot' || cfg.pre !== 'desk' || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      const n = new Notification(`Get ready: ${pr.dir > 0 ? 'BUY' : 'SELL'} ${nice(pr.a)}?`, { body: `${SN[pr.st]} · ${lab(pr.st, pr.sc)} so far · candle closes ${hms(pr.end)}. Open the pair now; the signal comes only if it holds.`, tag: pr.id });
      n.onclick = () => { try { window.focus(); } catch (e) {} n.close(); };
      setTimeout(() => n.close(), Math.max(3000, (pr.end + 3 - Date.now() / 1000) * 1000));
    } catch (e) {}
  }

  // 2.16.0 Bot mode (1m): the signal is CONFIRMED 10 s before the next candle opens, on the forming candle (pin bar = the
  // forming candle; double rejection = the closed candle + the forming one), so you can enter right at the open.
  // Entry = the next candle's open, result = that candle's close (the next full candle), read from the candles.
  const FM_S = 10;
  const FM = () => cfg.mode === 'bot' && SP() === 60;
  let fmPend = get('fmp', []);
  function fmCheck(name) {
    if (!FM()) return;
    const a = A[name], P = 60, f = a.f[P], nowS = qNow(); if (!f) return;
    const left = f.t + P - nowS; if (left > FM_S || left < 2 || a.fmT === f.t) return;
    const k = a.k[P]; if (k.length < 56 || k[k.length - 1].t !== f.t - P) return;
    a.fmT = f.t;
    const I = calc(k.slice(-300).concat([{ t: f.t, o: f.o, h: f.h, l: f.l, c: f.c }])), i = I.c.length - 1, T = f.t + P, out = [], miss = {};
    for (const g of ACT().filter(g => SPg(g) === P)) {
      const J = judge(a, i, g, I);
      if (!J) { miss[g] = 'not enough candles yet'; continue; }
      if (!J.base) {
        const pr = pres.find(x => x.id === name + '|' + g + P + '|' + f.t); let JJ = J;
        if (pr && J.d !== pr.dir) { FD = pr.dir; try { JJ = judge(a, i, g, I) || J; } finally { FD = 0; } }
        miss[g] = '10 s before the open it failed: ' + JJ.C.filter(x => !x.ok && !x.opt).map(x => x.k).concat(JJ.m && !JJ.m.ok ? [JJ.m.txt] : []).join('; '); continue; }
      if (f.t - (a.lb[g] || 0) <= P) { miss[g] = 'it came right after the previous signal on this pair (one setup, one signal)'; continue; }
      a.lb[g] = f.t;
      const r = rateOf(a, J.sc, g), edge = r.r != null && r.r > be(payOf(name)) && r.n >= 30;
      const hid = !J.sig ? 'strength' : (cfg.minPay && payOf(name) && payOf(name) < cfg.minPay) ? 'payout' : (cfg.edge && !edge) ? 'no edge' : '';
      out.push({ g, J, r, hid });
    }
    const shown = out.filter(x => !x.hid);
    if (shown.length === 2 && shown[0].J.d !== shown[1].J.d) for (const x of shown) x.hid = 'conflict';
    const both = out.filter(x => !x.hid).length === 2;
    for (const { g, J, r, hid } of out) {
      const sig = { id: name + '|' + g + P + '|' + f.t, a: name, tf: P, st: g, both, pay: payOf(name), dir: J.d, sc: J.sc, rate: r.r, n: r.n, src: r.src, t: T, lt: T, p: EXg(g), d: 0, res: null, why: J.why, fm: true, ln: g === 'dr' && J.bl ? J.bl.L : g === 'pw' ? J.Ln : undefined,
        ck: J.C.map(c => c.opt ? '-' : c.ok ? '1' : '0').join('') + (J.m.ok ? '1' : '0'), rsi: +(+I.rsi[i]).toFixed(1),
        cf: { minS: cfg.minS, bStep: cfg.bStep, rStep: cfg.rStep, exp: EXg(g), del: 0 } };
      if (hid) sig.hid = hid;
      { const r1 = chJudge(a, J.d); if (!r1.wait) { sig.chk = r1.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k); sig.go = r1.ok; } sig.gl = glTag(name, J.d); }
      fmPend.push({ id: sig.id, a: name, T, n: Math.max(1, Math.round(EXg(g) / 60)), dir: J.d, g, sc: J.sc }); put('fmp', fmPend.slice(-200));
      addSig(sig);
      if (!hid) { markPre(sig); bc({ type: 'sig', sig }); ping(sig.id, sig); deskNote(sig); }
      else miss[g] = hid === 'strength' ? `it reached only ${lab(g, J.sc)}, and Minimum strength asks for more` : hid === 'payout' ? `payout ${payOf(name)}% is under your minimum` : hid === 'no edge' ? 'no measured edge (Hide signals with no measured edge is on)' : 'the two strategies point opposite ways';
    }
    for (const g in miss) { const id = name + '|' + g + P + '|' + f.t; if (pres.some(x => x.id === id && !x.hit)) { setMiss(id, miss[g], px(a, f.c)); bc({ type: 'miss', id, why: miss[g], cl: px(a, f.c) }); } }
    if (out.length) saveLog();
  }
  // results from the candles: entry = open of the next candle, exit = close of the last candle of the trade
  function fmFill() {
    if (!fmPend.length) return; let ch = false;
    fmPend = fmPend.filter(x => {
      const a = A[x.a], k = a && a.k[60]; if (!k || !k.length) return qNow() < x.T + 86400;
      const i = k.findIndex(c => c.t === x.T); if (i < 0 || i + x.n - 1 >= k.length) return qNow() < x.T + 86400;
      const en = k[i].o, ex = k[i + x.n - 1].c, res = ex === en ? 'draw' : Math.sign(ex - en) === x.dir ? 'win' : 'loss';
      const L = log.find(y => y.id === x.id); if (L && !L.res) { L.entry = en; L.exit = ex; L.res = res; ch = true; }
      if (res !== 'draw' && a.st[x.g] && a.st[x.g][x.sc]) res === 'win' ? a.st[x.g][x.sc].w++ : a.st[x.g][x.sc].l++;
      return false;
    });
    put('fmp', fmPend); if (ch) saveLog();
  }
  setInterval(() => { try { fmFill(); } catch (e) {} }, 2000);
  function onCloseSig(name, P) {
    const a = A[name], key = cfg.strat + '|' + cfg.pTrend + '|' + (cfg.mkt || 'range') + '|' + (cfg.mode === 'bot' ? cfg.bStep : '') + '|' + cfg.pStep + '|' + JSON.stringify(cfg.pStepP || {}) + '|' + cfg.rStep + '|' + cfg.rTol + '|' + cfg.rTrend + '|' + cfg.rRsi + '|' + cfg.tf + '|' + cfg.exp + '|' + cfg.bExp + '|' + cfg.bRev + '|' + cfg.del + '|' + cfg.mtf;
    if (key !== stKey) { stKey = key; for (const n in A) A[n].st = { tb: newSt(), rn: newSt(), pw: newSt(), bs: newSt(), dr: newSt(), fs: newSt() }; }
    const i = a.k[P].length - 1, S = a.sp, c = a.k[P][i], ct = c.t, out = [];
    const miss = {};   // why a get-ready on this candle did not become a signal
    for (const g of ACT().filter(g => SPg(g) === P)) {
      const J = judge(a, i, g); a.J[g] = J;
      if (FM() && P === 60) continue;   // 2.16.0: Bot 1m signals are confirmed 10 s before the close (fmCheck)
      if (!J) { miss[g] = 'not enough candles yet'; continue; }
      if (!J.base) {
        const pr = pres.find(x => x.id === name + '|' + g + P + '|' + ct); let JJ = J;
        if (pr && J.d !== pr.dir) { FD = g === 'bs' && pr.rev ? -pr.dir : pr.dir; try { JJ = judge(a, i, g) || J; } finally { FD = 0; } }
        miss[g] = 'the closed candle failed: ' + JJ.C.filter(x => !x.ok && !x.opt).map(x => x.k).concat(cfg.mtf && JJ.m && !JJ.m.ok ? [JJ.m.txt] : []).join('; '); continue; }
      if (!S || !S.p.length) { miss[g] = 'no live prices in this tab'; continue; }
      if (ct - (a.lb[g] || 0) <= P) { miss[g] = 'it came right after the previous signal on this pair (one setup, one signal)'; continue; }
      a.lb[g] = ct;
      const j = S.n - 1;
      S.pend.push({ j, g, sd: J.d, sc: J.sc, d: +cfg.del, e: EXg(g) });
      const r = rateOf(a, J.sc, g), edge = r.r != null && r.r > be(payOf(name)) && r.n >= 30;
      // not shown, but logged for analysis: why it was held back
      const hid = !J.sig ? 'strength' : (cfg.minPay && payOf(name) && payOf(name) < cfg.minPay) ? 'payout' : (cfg.edge && !edge) ? 'no edge' : '';
      out.push({ g, J, r, j, hid });
    }
    // both strategies on the same candle: opposite directions cancel out, same direction is marked
    const shown = out.filter(x => !x.hid);
    if (shown.length === 2 && shown[0].J.d !== shown[1].J.d) for (const x of shown) x.hid = 'conflict';
    const both = out.filter(x => !x.hid).length === 2;
    const I = a.I[P];
    for (const { g, J, r, j, hid } of out) {
      const sig = { id: name + '|' + g + P + '|' + ct, a: name, tf: P, st: g, both, pay: payOf(name), dir: J.d, sc: J.sc, rate: r.r, n: r.n, src: r.src, t: ct + P, lt: Date.now() / 1000, p: EXg(g), d: +cfg.del, res: null, why: J.why,
        ck: J.C.map(c => c.opt ? '-' : c.ok ? '1' : '0').join('') + (cfg.mtf ? (J.m.ok ? '1' : '0') : '-'), rsi: I ? +(+I.rsi[i]).toFixed(1) : null,
        cf: { minS: cfg.minS, mtf: cfg.mtf, pStep: undefined, pTrend: g === 'pw' ? cfg.pTrend : undefined, dTol: g === 'dr' ? cfg.dTol : undefined, dMin: g === 'dr' ? cfg.dMin : undefined, dStr: g === 'dr' ? cfg.dStr : undefined, fTrend: g === 'fs' ? cfg.fTrend : undefined, f3: g === 'fs' ? cfg.f3 : undefined, rStep: cfg.rStep, rTol: cfg.rTol, rTrend: cfg.rTrend, rRsi: cfg.rRsi, minPay: cfg.minPay, edge: cfg.edge, tf: P, bRev: g === 'bs' ? cfg.bRev : undefined } };
      if (J.rev) sig.rev = true;
      if (hid) sig.hid = hid;
      { const r1 = chJudge(a, J.d); if (!r1.wait) { sig.chk = r1.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k); sig.go = r1.ok; } sig.gl = glTag(name, J.d); }   // 2.15.2: same checks, glance and score as TG / Manual
      S.pend.push({ j, g, sd: J.d, sc: J.sc, d: +cfg.del, e: EXg(g), id: sig.id });
      addSig(sig);
      if (!hid) { markPre(sig); bc({ type: 'sig', sig }); ping(sig.id, sig); deskNote(sig); }
      else miss[g] = hid === 'strength' ? `it closed at ${lab(g, J.sc)}, and Minimum strength asks for more` : hid === 'payout' ? `payout ${payOf(name)}% is under your minimum` : hid === 'no edge' ? 'no measured edge (Hide signals with no measured edge is on)' : 'the other strategy gave the opposite direction on the same candle';
    }
    for (const g in miss) { const id = name + '|' + g + P + '|' + ct; if (pres.some(x => x.id === id && !x.hit)) { setMiss(id, miss[g], px(a, c.c)); bc({ type: 'miss', id, why: miss[g], cl: px(a, c.c) }); } }
    if (out.length) saveLog();
  }

  /* ---------------- shared log across tabs ---------------- */
  function addSig(s) { if (!log.some(x => x.id === s.id)) { log.unshift(s); log.sort((x, y) => y.t - x.t); log = log.slice(0, 3000); if (!s.hid) tgOnSig(s); } }
  function saveLog() {
    const byId = new Map();
    for (const s of get('log2', [])) if (s.id) byId.set(s.id, s);
    for (const s of log) { const o = byId.get(s.id); byId.set(s.id, o && o.res && !s.res ? o : s); }
    log = [...byId.values()].sort((x, y) => y.t - x.t).slice(0, 3000);
    put('log2', log);
  }

  function summary(name) {
    const a = A[name], G = {};
    for (const g of ACT()) {
      const J = a.J[g], r = rateOf(a, +cfg.minS, g);
      G[g] = { sc: J ? J.sc : null, sig: J ? !!J.sig : false, nok: J ? J.C.filter(c => c.ok).length : 0, tot: J ? J.C.filter(c => !c.opt).length : 0, d: J ? J.d : 0, rate: r.r, rn: r.n, src: r.src,
        chk: J ? J.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k + (c.opt ? ' (off)' : '') + (c.lvl != null ? px(a, c.lvl) : '')).join(' · ') + ' · ' + (J.m.ok ? '✓ ' : '✗ ') + J.m.txt : '' };
    }
    const need = [...new Set([...SPS(), ...((ACT().some(g => g === 'tb' || g === 'rn') && cfg.mtf) || ACT().some(g => g === 'pw' || g === 'dr') || (ACT().includes('fs') && cfg.fTrend === 'htf') ? [CP()] : [])])].sort((x, y) => x - y);
    const nTxt = need.map(P => `${tfn(P)} ${a.k[P].length}/${P === CP() && !SPS().includes(P) ? 52 : 56}`).join(' · ');
    return { a: name, G, pay: payOf(name), px: px(a, a.px), n: Math.min(...SPS().map(P => a.k[P].length)), n1: a.k[CP()].length, nTxt, need: need.map(tfn).join(' and then '), ts: a.last };
  }

  /* ---------------- tabs talk to each other ---------------- */
  let ch = null;
  try { ch = new BroadcastChannel('otc-signal-desk-2'); } catch (e) {}
  const bc = m => { try { ch && ch.postMessage(Object.assign({ tab: TAB }, m)); } catch (e) {} };
  if (ch) ch.onmessage = e => {
    const m = e.data; if (!m || m.tab === TAB) return;
    if (m.type === 'sum') for (const s of m.items) if (ASSET.test(s.a)) R[s.a] = Object.assign(s, { ts: Date.now() });
    if (m.type === 'sig' && m.sig && ASSET.test(m.sig.a)) { addSig(m.sig); markPre(m.sig); ping(m.sig.id, m.sig); }
    if (m.type === 'pre' && m.pr && ASSET.test(m.pr.a)) addPre(m.pr);
    if (m.type === 'miss' && m.id) setMiss(m.id, m.why, m.cl);
    if (m.type === 'cq' && m.x) chQueue(m.x);
    if (m.type === 'clate' && m.x) chShow(m.x, { late: true });
    if (m.type === 'cr' && m.id) { chGot(m); if (chPend[m.id] || (m.stage === 1 && !chDone[m.id])) { const x = chPend[m.id] || (chA && chA.x.id === m.id && chA.x); delete chPend[m.id]; chDone[m.id] = m; if (x) chShow(x, m); } else if (m.stage === 2 && chA && chA.x.id === m.id && (chA.kind === 'ok') !== m.r.ok) chShow(chA.x, m); }
    if (m.type === 'cres' && m.id) chGotRes(m);
  };
  setInterval(() => { const items = Object.keys(A).filter(isLive).map(summary); if (items.length) bc({ type: 'sum', items }); }, 2000);
  addEventListener('storage', e => {
    if (e.key === KEY + 'log2') { try { const s = JSON.parse(e.newValue || '[]'); if (!s.length) log = []; for (const x of s) { if (!x.id) continue; const o = log.find(y => y.id === x.id); if (!o) log.push(x); else if (x.res && !o.res) Object.assign(o, x); } log.sort((x, y) => y.t - x.t); } catch (er) {} }
    if (e.key === KEY + 'cfg2') { Object.assign(cfg, get('cfg2', {})); for (const n in A) backtest(A[n]); syncControls(); }
  });

  /* ---------------- Telegram: your own bot, one window talks to it ---------------- */
  // Requests go straight from this page to api.telegram.org. If Quotex's page blocks that, the small
  // helper script (otc-signal-desk-telegram.user.js) makes the request instead.
  let tgLead = false, tgSince = 0, tgPolling = false, tgStat = '', tgErr = '', tgBusy = false;
  const tgSent = new Set(), tgDone = new Set(), tgPreSent = new Set();
  const esc = v => String(v).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let tgReq = 0; const tgWait = {};
  addEventListener('otcsd-tg-res', e => { try { const r = JSON.parse(e.detail); const w = tgWait[r.id]; if (w) { delete tgWait[r.id]; w(r); } } catch (er) {} });
  async function tgCall(method, params, timeoutS) {
    if (!cfg.tgTok) throw new Error('no token');
    const body = new URLSearchParams();
    for (const k in params || {}) body.set(k, typeof params[k] === 'object' ? JSON.stringify(params[k]) : String(params[k]));
    const url = 'https://api.telegram.org/bot' + cfg.tgTok + '/' + method;
    let txt;
    if (document.documentElement && document.documentElement.dataset.otcsdTg) {        // helper script present
      const id = ++tgReq;
      txt = await new Promise((res, rej) => {
        tgWait[id] = r => r.ok ? res(r.text) : rej(new Error(r.err || 'helper error'));
        setTimeout(() => { if (tgWait[id]) { delete tgWait[id]; rej(new Error('timeout')); } }, ((timeoutS || 0) + 20) * 1000);
        dispatchEvent(new CustomEvent('otcsd-tg-req', { detail: JSON.stringify({ id, url, body: body.toString() }) }));
      });
    } else {
      let r;
      try { r = await fetch(url, { method: 'POST', body }); }
      catch (e) { tgErr = 'blocked'; throw e; }
      txt = await r.text();
    }
    const j = JSON.parse(txt);
    if (!j.ok) { tgErr = (j.error_code === 401 || j.error_code === 404) ? 'token' : (j.description || 'error'); throw new Error(j.description || 'telegram error'); }
    tgErr = '';
    return j.result;
  }
  // 2.20.1: how late messages reach Telegram (its own arrival stamp minus the moment the Desk sent it, on Quotex's clock)
  const TM = { lags: [], gaps: [], last: 0 };
  const tgSend = (text, kb, ex) => { const t0 = qNow(); return tgSend0(text, kb, ex).then(r => { if (r && r.date) { TM.lags.push([Date.now(), r.date - t0]); if (TM.lags.length > 30) TM.lags.shift(); } return r; }); };
  const tgSend0 = (text, kb, ex) => cfg.tgChat ? tgCall('sendMessage', Object.assign({ chat_id: cfg.tgChat, text, parse_mode: 'HTML', disable_web_page_preview: true }, kb ? { reply_markup: kb } : {}, ex || {})).catch(() => {}) : Promise.resolve();

  // leader: the window that talks to Telegram (takes over if the leader goes quiet for 75 s)
  function tgBeat() {
    if (!cfg.tgTok) { tgLead = false; return; }
    const L = get('tglead', null), now = Date.now();
    if (!L || L.tab === TAB || now - L.ts > 75000) { put('tglead', { tab: TAB, ts: now }); }
    const me = (get('tglead', {}) || {}).tab === TAB;
    if (me && !tgLead) { tgLead = true; tgSince = Date.now() / 1000; for (const x of log) if (x.res) tgDone.add(x.id); tgPoll(); }
    if (!me) tgLead = false;
  }
  setInterval(tgBeat, 3000); setInterval(() => { try { scFill(); } catch (e) {} try { manFill(); } catch (e) {} try { chFill(); } catch (e) {} try { spFill(); } catch (e) {} try { rfScan(); } catch (e) {} }, 5000);
  addEventListener('beforeunload', () => { if (tgLead) put('tglead', null); });

  // 2.15.7: a fixed "📋 Pair list" button under the Telegram message box (sent once per chat), and the bot's ☰ Menu commands
  const TG_KB = { keyboard: [[{ text: '📋 Pair list' }]], resize_keyboard: true, is_persistent: true };
  function tgKbOnce(force) {
    if (!cfg.tgChat || (!force && cfg.tgKb === cfg.tgChat)) return; cfg.tgKb = cfg.tgChat; put('cfg2', cfg);
    tgSend('📋 The <b>Pair list</b> button is now under the message box: tap it any time to see the pairs open on the laptop.', TG_KB);
    tgCall('setMyCommands', { commands: [{ command: 'pairs', description: 'Pairs open on the laptop' }, { command: 'channels', description: 'How channel signals did' }, { command: 'away', description: 'Phone on: send me signals' }, { command: 'home', description: 'Phone off: no signals' }, { command: 'help', description: 'What I can do' }] }).catch(() => {});
  }
  async function tgPoll() {
    if (tgPolling) return; tgPolling = true; tgKbOnce();
    while (tgLead && cfg.tgTok) {
      try {
        const off = get('tgoff', 0);
        const ups = await tgCall('getUpdates', { offset: off, timeout: 25, allowed_updates: ['message', 'callback_query'] }, 25);
        put('tglead', { tab: TAB, ts: Date.now() });
        for (const u of ups) { put('tgoff', u.update_id + 1); try { await tgHandle(u); } catch (e) {} }
      } catch (e) { await new Promise(r => setTimeout(r, tgErr === 'token' ? 60000 : 5000)); }
    }
    tgPolling = false;
  }

  function pairKey(n) { return nice(n).replace(/[^A-Z0-9]/gi, '').toUpperCase(); }
  function pairsKb(list) {
    const rows = []; list = list.slice(0, 24);
    for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2).map(n => ({ text: nice(n), callback_data: 'p:' + n })));
    rows.push([{ text: '↻ Pair list', callback_data: 'list' }]);
    return { inline_keyboard: rows };
  }
  // 2.18.7: in 📊 Score mode the pair reading shows the 1m score (what the alerts use), not the bot strategies
  function scoreReading(n) {
    const a = A[n], pay = payOf(n), now = qNow(), lvl = +cfg.scAl || 0;
    let t = `<b>${esc(nice(n))}</b> · ${a && a.px != null ? esc(px(a, a.px)) : "?"}${pay ? ' · payout ' + pay + '%' : ''}\n<i>📊 Score mode · 1m candles · 1m trades</i>\n`;
    const r = a ? chJudge(a, 1) : { wait: true };
    if (r.wait) return t + `\nStill collecting 1m candles${r.n1 != null ? ': ' + r.n1 + '/52' : ''}. Open this pair's chart for a minute or two.`;
    const side = d => { const S = liveScore(n, d), J = chJudge(a, d); if (!S) return { S: null, txt: '' };
      return { S, txt: `\n<b>${d > 0 ? '🟢⬆️ if CALL' : '🔴⬇️ if PUT'}: ${S.pct}%</b>${lvl && S.pct >= lvl ? ' · <b>at your level</b>' : ''}\n${esc(J.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k).join('\n'))}\nglance: ${S.s} same way, ${S.o} against\n` }; };
    const up = side(1), dn = side(-1); t += up.txt + dn.txt;
    const best = Math.max(up.S ? up.S.pct : 0, dn.S ? dn.S.pct : 0), left = 60 - Math.floor(now % 60);
    t += `\nYour alert level: <b>${lvl ? lvl + '%' : 'Off'}</b> · next 1m candle in ${left}s · break-even ${pct(be(pay))}`;
    t += !lvl ? '\nPick a Score level in the panel to get alerts.' : best >= lvl ? '\nAt your level now: the alert comes 10 s before the candle if it still holds.' : `\nBelow your level (best ${best}%). No trade: wait for a 📊 Score alert.`;
    return t + '\n<i>A glance only, not a tested signal.</i>';
  }
  function analysis(n) {
    if (cfg.mode === 'score') return scoreReading(n);
    const P = pairs(), s = P[n], now = Date.now() / 1000;
    if (!s) return `<b>${esc(nice(n))}</b>\nNot being scanned right now. Open it in a ${PLAT} window.`;
    let t = `<b>${esc(nice(n))}</b> · ${esc(s.px)} · ${payTxt(s.pay)}\n`;
    if (s.n < 56) return t + `Still collecting candles: ${s.nTxt || s.n + '/56'}. Switch this pair's chart to ${s.need || tfn(SP())} once.`;
    const open = log.find(x => !x.hid && x.a === n && !x.res && now < (x.lt || 0) + x.d + x.p + 1);
    const pre = pres.find(x => x.a === n && now < x.end + 1);
    let best = 0;
    for (const g of Object.keys(s.G || {})) {
      const x = s.G[g];
      if (x.sc == null) { t += `\n<b>${SN[g]}</b>: waiting for the next candle to close.\n`; continue; }
      const score = g === 'rn' || g === 'pw' || g === 'dr' || g === 'fs' ? (x.sig ? lab(g, x.sc) : x.nok + '/' + x.tot + ' checks') : x.sc + '/5';
      t += `\n<i>${tfn(SPg(g))} candles</i>`;
      t += `\n<b>${SN[g]}</b>: ${x.d > 0 ? '▲ up' : '▼ down'} side · ${score}${x.sig ? ' · <b>setup</b>' : ''}\n${esc(x.chk.replace(/ · /g, '\n'))}\nTested ${pct(x.rate)} over ${x.rn} (${x.src}) · breakeven ${pct(be(s.pay))}\n`;
      if (x.sig) best = 2; else if (g === 'tb' ? x.sc >= 4 : x.nok >= 3) best = Math.max(best, 1);
    }
    if (open) { const T = times(open); t += `\n<b>Signal active: ${open.dir > 0 ? '▲ BUY' : '▼ SELL'}</b> · ${tfn(open.p)} trade · enter by ${hms(T.entry)}${T.late ? ' (too late now)' : ''} · ends ${hms(T.exp)}`; }
    else if (pre) t += `\n<b>Get ready: ${pre.dir > 0 ? 'BUY' : 'SELL'}?</b> Candle closes ${hms(pre.end)}. Signal only if it holds.`;
    else t += best === 1 ? '\nClose to a setup, but not there. No trade yet: wait for an alert.' : '\nNo setup right now. No trade: wait for an alert.';
    return t;
  }
  async function tgHandle(u) {
    const cq = u.callback_query, m = u.message || (cq && cq.message), chat = m && m.chat && m.chat.id;
    if (!chat) return;
    if (!cfg.tgChat) {
      if (u.message && /^\/start/.test(u.message.text || '')) {
        cfg.tgChat = chat; put('cfg2', cfg);
        tgKbOnce(true);
        await tgSend('Linked to OTC signal desk. Signals and get-ready alerts will come here.\nSend a pair name (like <code>usdbrl</code>) or tap a pair below to see what the scanner sees now.', pairsKb(Object.keys(pairs()).sort()));
      }
      return;
    }
    if (chat !== cfg.tgChat) return;                       // private: only your linked chat
    if (cq) {
      tgCall('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
      if (cq.data === 'list') return tgSend(Object.keys(pairs()).length ? 'Pairs being scanned:' : 'No pairs open in Quotex right now.', pairsKb(Object.keys(pairs()).sort()));
      if (cq.data.startsWith('p:')) { const n = cq.data.slice(2); return tgSend(analysis(n), { inline_keyboard: [[{ text: '↻ Refresh ' + nice(n), callback_data: 'p:' + n }], [{ text: 'Pair list', callback_data: 'list' }]] }); }
      return;
    }
    const txt = (u.message.text || u.message.caption || '').trim();
    { const rl = txt.match(/⟦relay\|([^|⟧]*)\|(\d+)⟧\s*$/);     // a post passed on by the Channel relay page
      if (rl) { chIngest(txt.slice(0, rl.index).trim(), +rl[2], 'rel', u.message.message_id, rl[1]);
        // 2.17.2: once read, delete the relayed post so the bot chat shows only the Desk's own messages (bots may delete received messages in a private chat)
        if (cfg.relDel !== false) tgCall('deleteMessage', { chat_id: chat, message_id: u.message.message_id }).catch(() => {});
        return; } }
    { const fo = u.message.forward_origin, fd = (fo && fo.date) || u.message.forward_date;     // a channel signal you forwarded or pasted
      const fc = (fo && fo.chat) || u.message.forward_from_chat, fn = fc ? fc.username || fc.title || '' : '';
      if (chParse(txt)) { const before = chl.length; chIngest(txt, fd || u.message.date, 'fwd', u.message.message_id, fn); if (chl.length === before) tgSend('Got it, but I already have that signal.'); return; } }
    if (/^\/channels?/i.test(txt)) { const ns = [...new Set(get('chl', chl).map(x => x.ch || ''))]; return tgSend(ns.length ? '<b>Channel signals: did your check help?</b>\n' + ns.map(n => chStatsTxt(n)).join('\n\n') + '\n\nPROCEED should win clearly more than SKIP and beat break-even over 100+ signals before you trust it.' : 'No channel signals yet.'); }
    if (/^\/start/i.test(txt)) tgKbOnce(true);   // /start again brings the button back if it was hidden
    if (/^\/(start|pairs|list)/i.test(txt) || /^📋\s*Pair list$/i.test(txt)) return tgSend('Pairs being scanned:', pairsKb(Object.keys(pairs()).sort()));
    if (/^\/away/i.test(txt)) { setAway(true); return tgSend('📱 <b>Phone on</b>: I will send the Telegram channel signals for the pairs open on the laptop (Manual mode), with PROCEED / SKIP and the result. Send /home to stop.'); }
    if (/^\/home/i.test(txt)) { setAway(false); return tgSend('📵 <b>Phone off</b>: no signal or result messages until you send /away (or tap 📵 on the laptop).'); }
    if (/^\/glance/i.test(txt)) return tgSend(glReport());
    if (/^\/help/i.test(txt)) return tgSend('Send a pair name (<code>usdbrl</code>, <code>eurusd otc</code>) or tap a pair. I answer with what the scanner sees right now. Alerts arrive by themselves.\n/channels: how channel signals did, PROCEED vs SKIP\n/pairs: pair buttons');
    const q = txt.replace(/[^A-Z0-9]/gi, '').toUpperCase(); if (!q) return;
    const names = Object.keys(pairs()).sort(), hit = names.filter(n => pairKey(n).startsWith(q) || pairKey(n).replace(/OTC$/, '') === q || pairKey(n).includes(q));
    if (hit.length === 1) return tgSend(analysis(hit[0]), { inline_keyboard: [[{ text: '↻ Refresh ' + nice(hit[0]), callback_data: 'p:' + hit[0] }]] });
    if (hit.length > 1) return tgSend('Which one?', pairsKb(hit));
    return tgSend(`I'm not scanning "${esc(txt)}". Open it in a Quotex window.` + (names.length ? '\nScanning now:' : ''), names.length ? pairsKb(names) : null);
  }
  // the 5 checks, glance and score of a bot signal (2.15.2): information only, the alert is not held back
  function botStats(L) {
    const d = L.filter(x => x.chk && (x.res === 'win' || x.res === 'loss')); if (!d.length) return '';
    const f = e => { const w = e.filter(x => x.res === 'win').length; return `${w}/${e.length}${e.length ? ' (' + pct(w / e.length) + ')' : ''}`; };
    return `<div class="m">Checks: all passed ${f(d.filter(x => x.go))} · not all ${f(d.filter(x => !x.go))}${glStatsTxt(d) ? '<br>' + glStatsTxt(d) : ''}</div>`;
  }
  function botInfo(s, list) {
    if (!s.chk) return ''; const S = scoreOf(s.chk, s.gl), np = s.chk.filter(c => c.startsWith('✓')).length, nt = s.chk.filter(c => !c.startsWith('·')).length;
    return `<div style="margin-top:4px;font-weight:700">${s.go ? '✅ Checks ' : '✖ Checks '}${np}/${nt}${S ? ` · <span style="color:${scCol(S.pct)}">Score ${S.pct}%</span>` : ''}</div>` +
      (list ? `<div class="m" style="white-space:pre-line">${esc(s.chk.join('\n'))}</div>` : '') + glWarn(s.gl, s.dir);
  }
  function botTg(s) {
    if (!s.chk) return ''; const S = scoreOf(s.chk, s.gl), np = s.chk.filter(c => c.startsWith('✓')).length, nt = s.chk.filter(c => !c.startsWith('·')).length;
    return `\n${s.go ? '✅' : '✖'} Checks ${np}/${nt}${S ? ` · 📊 Score ${S.pct}%` : ''} (information only)` + (s.gl && s.gl.o.length ? `\n⚠ Chart says the opposite: ${esc(s.gl.o.map(g => GLN[g]).join(', '))}` : s.gl && s.gl.s.length ? `\n👍 Chart agrees: ${esc(s.gl.s.map(g => GLN[g]).join(', '))}` : '');
  }
  // 2.16.1: a coloured, bold strategy header on every bot Telegram message (Telegram has no text colours, so an emoji)
  const STAG = { dr: '🟣 <b>DOUBLE REJECTION</b>', pw: '🔵 <b>LONG-WICK PIN BAR</b>' };
  function stTag(st, both, a, ln) {
    if (both) return '🔥🔥 <b>DOUBLE SIGNAL: 🔵 PIN BAR + 🟣 DOUBLE REJECTION</b>\n';
    const t = STAG[st]; if (!t) return '';
    return t + (st === 'dr' && ln != null && a ? ` · on round line <b>${px(a, ln)}</b>` : '') + '\n';
  }
  // 2.16.7: coloured markers at the start of Telegram trade lines: 🟢⬆️ BUY/CALL, 🔴⬇️ SELL/PUT, 🟡✋ no trade
  const tgB = d => d > 0 ? '🟢⬆️ BUY' : '🔴⬇️ SELL', tgC = d => d > 0 ? '🟢⬆️ CALL' : '🔴⬇️ PUT', TG_NO = '🟡✋ ';
  // 2.20.0: the overall score at the moment of a bot signal (kept with the signal); 94%+ is marked 💎 STRONG
  const sigSc = s => { if (s.scp === undefined) { let S = null; try { S = liveScore(s.a, s.dir); } catch (e) {} s.scp = S ? S.pct : null; } return s.scp; };
  function tgOnSig(s) {
    if (!tgLead || !cfg.tgChat || !cfg.tgSig || cfg.mode !== 'bot' || tgSent.has(s.id) || Date.now() / 1000 - (s.lt || 0) > 20) return;
    tgSent.add(s.id);
    if (s.both) { const k = s.a + '|' + s.t + '|both'; if (tgSent.has(k)) return; tgSent.add(k); }   // 2.15.9: one special message when both fire
    const T = times(s), good = s.rate != null && s.rate > be(s.pay) && s.n >= 30;
    const sp = sigSc(s);
    tgA(`${isStrong(sp) ? '💎💎 <b>STRONG ' + sp + '%</b> ' : ''}${stTag(s.st, s.both, A[s.a], s.ln)}<b>${tgB(s.dir)} ${esc(nice(s.a))}</b>${sp != null && !isStrong(sp) ? ' · score ' + sp + '%' : ''} · ${tfn(s.p)} trade · ${s.pay ? '<b>' + s.pay + '%</b>' : 'payout ?'}\nEnter by <b>${hms(T.entry)}</b> · ends ${hms(T.exp)}\n${SN[s.st || 'tb']}${RV(s)} · ${lab(s.st, s.sc)}${s.both ? ' · both strategies agree' : ''}\nTested ${pct(s.rate)} over ${s.n}${s.src === 'history' ? ' (history)' : ''} · breakeven ${pct(be(s.pay))}${good ? '' : ' · no measured edge'}\n${payTxt(s.pay)}${botTg(s)}\n<i>${esc(s.why || '')}</i>`);
  }
  function tgOnPre(pr) {
    if (!tgLead || !cfg.tgChat || !cfg.tgPre || cfg.mode !== 'bot' || tgPreSent.has(pr.id) || Date.now() / 1000 > pr.end) return;
    tgPreSent.add(pr.id);
    tgA(`${stTag(pr.st, false, A[pr.a], pr.ln)}${pr.dir > 0 ? '🟢⬆️' : '🔴⬇️'} Get ready: <b>${pr.dir > 0 ? 'BUY' : 'SELL'} ${esc(nice(pr.a))}?</b>${pr.pay ? ' · ' + pr.pay + '%' : ''}\n${SN[pr.st]}${RV(pr)} · ${lab(pr.st, pr.sc)} so far · candle closes ${hms(pr.end)}. Open the pair; trade only if the signal comes.`);
  }
  setInterval(() => {      // results of signals this window sent
    if (!tgLead || !cfg.tgChat || !cfg.tgRes) return;
    for (const x of log) if (x.res && tgSent.has(x.id) && !tgDone.has(x.id)) {
      tgDone.add(x.id);
      tgA(`${stTag(x.st, x.both)}${x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · ${x.dir > 0 ? 'BUY' : 'SELL'} ${esc(nice(x.a))} · ${px(A[x.a], x.entry)} → ${px(A[x.a], x.exit)}`);
    }
  }, 3000);
  /* ---------------- channel signals: read another channel, check each signal, confirm to you ---------------- */
  const CUR = new Set('USD EUR GBP JPY AUD CAD CHF NZD BRL ARS INR MXN PKR IDR BDT EGP NGN TRY COP DZD PHP ZAR SGD CNY HKD SEK NOK DKK PLN HUF CZK THB MYR KRW CLP PEN UAH KZT RUB SAR AED QAR MAD TND VND LKR'.split(' '));
  let chl = get('chl', []), chStat = {}, chSeen = {};
  const chNames = () => [...new Set(String(cfg.chName || '').split(/[\s,;]+/).map(v => v.replace(/^https?:\/\//i, '').replace(/^(t\.me|telegram\.me)\//i, '').replace(/^s\//, '').replace(/^@/, '').replace(/[/?#].*$/, '')).filter(v => /^[A-Za-z0-9_]{4,64}$/.test(v)))];
  if (!cfg.chLast || cfg.chLast.name !== undefined) cfg.chLast = {};      // older single-channel format
  if (typeof cfg.chTz !== 'object' || cfg.chTz === null) cfg.chTz = {};
  const chSave = () => { chl = chl.slice(0, 500); put('chl', chl); };
  const chTrack = {}, chWait = {};
  // "BRLUSD-OTC / M1 / 01:41:00 / call" -> {key, otc, exp, hh, mm, ss, dir}
  const chTg = (t, x) => { if (cfg.mode === 'man' && cfg.away && x && x.chkd) tgSend(t); };   // 2.17.0: phone on, pair open (checked) here
  function chParse(text) {
    const t = String(text || ''), lines = t.split(/\n/).map(x => x.trim()).filter(Boolean);
    let key = null, otc = false;
    for (const L of lines) {
      const m = L.match(/\b([A-Z]{3})\s*\/?\s*([A-Z]{3})(?:[\s_-]*\(?\s*(OTC)[a-z]?\s*\)?)?(?![A-Z])/i);
      if (m && CUR.has(m[1].toUpperCase()) && CUR.has(m[2].toUpperCase())) { key = (m[1] + m[2]).toUpperCase(); otc = !!m[3]; break; }
    }
    const tm = t.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/), cp = t.match(/\b(call|put)\b/i) || t.match(/\b(buy|sell|up|down|higher|lower)\b/i);
    if (!key || !tm || !cp) return null;
    const em = t.match(/\bM\s?(\d{1,2})\b/) || t.match(/\b(\d{1,2})\s*min/i);
    return { key, otc, exp: (em ? +em[1] : 1) * 60, hh: +tm[1], mm: +tm[2], ss: +(tm[3] || 0), dir: /call|buy|up|higher/i.test(cp[1]) ? 1 : -1 };
  }
  // entry time: the channel writes its own clock time; find the time zone that puts it just after the post (signals come ~2 min early)
  function chTime(p, post, tz) {
    let best = null;
    const tryOff = o => { const day = Math.floor((post + o * 3600) / 86400) * 86400;
      for (const dd of [-86400, 0, 86400]) { const T = day + dd + p.hh * 3600 + p.mm * 60 + p.ss - o * 3600, g = T - post;
        if (g >= -120 && g <= 3600 && (!best || Math.abs(g - 120) < Math.abs(best.g - 120))) best = { T, g, o }; } };
    if (post && post > Date.now() / 1000 - 6 * 3600) for (let o = -12; o <= 14; o += 0.5) tryOff(o);
    else if (tz != null) tryOff(tz);
    return best;
  }
  const chName = x => { const live = Object.keys(A).concat(Object.keys(R)); return live.find(n => n.replace(/_otc$/i, 'OTC').toUpperCase().replace(/[^A-Z]/g, '') === x.key + (x.otc ? 'OTC' : '')) || live.find(n => pairKey(n) === x.key + (x.otc ? 'OTC' : '')) || null; };
  const chLabel = x => nice(x.a || x.key + (x.otc ? '_otc' : ''));
  const N5 = 30;
  // 2.21.0: 5m candles with the forming one once it is half done, and 15m candles built from them (Live mode)
  function lvSets(a) { const k0 = a.k[300] || [], f = a.f[300], live = !!f && k0.length && f.t > k0[k0.length - 1].t && qNow() - f.t >= 150;
    const key = k0.length + ':' + (k0.length ? k0[k0.length - 1].t : 0) + (live ? ':' + f.t + ':' + f.c + ':' + f.h + ':' + f.l : ''); if (a.lv && a.lv.key === key) return a.lv;
    const k = live ? k0.concat([{ t: f.t, o: f.o, h: f.h, l: f.l, c: f.c }]) : k0, m = new Map();
    for (const c of k) { const b = Math.floor(c.t / 900) * 900, g = m.get(b); if (!g) m.set(b, { t: b, o: c.o, h: c.h, l: c.l, c: c.c }); else { g.h = Math.max(g.h, c.h); g.l = Math.min(g.l, c.l); g.c = c.c; } }
    const k15 = [...m.values()].sort((x, y) => x.t - y.t);
    return (a.lv = { key, live, k, I: k.length >= 2 ? calc(k) : null, k15, I15: k15.length >= 2 ? calc(k15) : null }); }
  function chJudge(a, d) {
    if (LIVE()) { const L = lvSets(a), I1 = L.I, I5 = L.I15, n1 = I1 ? I1.c.length : 0, n5 = I5 ? I5.c.length : 0, up = d > 0, C = [];
      if (n1 < 52) return { wait: true, n1 };
      const i = n1 - 1, tu = I1.e20[i] > I1.e50[i];
      C.push({ k: `5m trend ${tu ? 'up' : 'down'} (EMA 20 ${tu ? '>' : '<'} 50)`, ok: up ? tu : !tu });
      if (n5 >= 20) { const j = n5 - 1, u5 = I5.c[j] > I5.e20[j] && I5.e20[j] > I5.e50[j], d5 = I5.c[j] < I5.e20[j] && I5.e20[j] < I5.e50[j];
        C.push({ k: `15m trend ${u5 ? 'up' : d5 ? 'down' : 'mixed'}${n5 < 52 ? ` (${n5} candles)` : ''}`, ok: up ? u5 : d5 }); }
      else C.push({ k: `15m trend: only ${n5}/20 candles, skipped`, ok: true, opt: true });
      const rs = I1.rsi[i]; C.push({ k: `RSI ${isNaN(rs) ? '--' : rs.toFixed(0)} (${up ? 'needs 50 to 75' : 'needs 25 to 50'})`, ok: up ? rs > 50 && rs < 75 : rs < 50 && rs > 25 });
      const mc = I1.macd[i] - I1.sig[i]; C.push({ k: `MACD ${mc > 0 ? 'above' : 'below'} its signal line`, ok: up ? mc > 0 : mc < 0 });
      return { C, ok: C.every(c => c.ok) }; }
    const I1 = a.I[60], I5 = a.I[300], n1 = I1 ? I1.c.length : 0, n5 = I5 ? I5.c.length : 0, up = d > 0, C = [];
    if (n1 < 52) return { wait: true, n1 };
    const i = n1 - 1, tu = I1.e20[i] > I1.e50[i];
    C.push({ k: `1m trend ${tu ? 'up' : 'down'} (EMA 20 ${tu ? '>' : '<'} 50)`, ok: up ? tu : !tu });
    // 30 candles are enough: Quotex sends about 200 1m candles, which make about 39 5m candles; EMA 50 already uses
    // every candle it has, so 39 candles read nearly the same trend as 52 (before 2.14.9 it waited for 52, about an hour)
    if (n5 >= N5) { const j = n5 - 1, u5 = I5.c[j] > I5.e20[j] && I5.e20[j] > I5.e50[j], d5 = I5.c[j] < I5.e20[j] && I5.e20[j] < I5.e50[j];
      C.push({ k: `5m trend ${u5 ? 'up' : d5 ? 'down' : 'mixed'}${n5 < 52 ? ` (${n5} candles)` : ''}`, ok: up ? u5 : d5 }); }
    else C.push({ k: `5m trend: only ${n5}/${N5} candles, skipped`, ok: true, opt: true });
    const rs = I1.rsi[i]; C.push({ k: `RSI ${isNaN(rs) ? '--' : rs.toFixed(0)} (${up ? 'needs 50 to 75' : 'needs 25 to 50'})`, ok: up ? rs > 50 && rs < 75 : rs < 50 && rs > 25 });
    const mc = I1.macd[i] - I1.sig[i]; C.push({ k: `MACD ${mc > 0 ? 'above' : 'below'} its signal line`, ok: up ? mc > 0 : mc < 0 });
    const opp = [], same = [];
    for (const g of ACT()) { const J = a.J[g]; if (J && J.sig) (J.d === d ? same : opp).push(SN[g]); }
    C.push({ k: opp.length ? `Your strategy shows the OPPOSITE: ${opp.join(', ')}` : same.length ? `Your strategy agrees: ${same.join(', ')}` : 'Your strategy: no opposite setup', ok: !opp.length });
    return { C, ok: C.every(c => c.ok) };
  }
  // every window: check a channel signal if this window has the pair, and measure its result from the prices
  // every window keeps the channel signals waiting for a check; a pair is checked as soon as this window has it (open it when asked)
  const chPend = {}, chDone = {}, chMiss = {};
  const chQueue = x => { if (!chPend[x.id] && !chDone[x.id]) chPend[x.id] = x; };
  function chCheckLocal(x) {
    const n = Object.keys(A).find(k => isLive(k) && chName(x) === k); if (!n) return false;
    if (!chTrack[x.id]) chTrack[x.id] = { x, n, lastQ: A[n].px };       // measure its result even if it can't be checked in time
    const r = chJudge(A[n], x.dir); if (r.wait) { chMiss[x.id] = r.n1; return false; }
    const m = { type: 'cr', id: x.id, a: n, r, pay: payOf(n), stage: 1, gl: glTag(n, x.dir) };
    delete chPend[x.id]; chDone[x.id] = m; bc(m); chGot(m); chShow(x, m);
    if (root && cfg.mode === 'man' && (!man || man.frozen || man.late || man.src) && x.T - qNow() >= 3) { manStart(n, x.dir, x.T, x.exp || 60, x.ch || 'channel'); chBeep(man.id + ':ch', 'open'); drawMan(); }
    // 2.17.3: the 10-s FINAL check runs in the 1-second loop below (a timer here was lost on a reload or pair switch)
    return true;
  }
  setInterval(() => {
    const now = Date.now() / 1000;
    for (const id in chPend) {
      const x = chPend[id];
      if (now > x.T - 3) { delete chPend[id]; if (chA && chA.x.id === id && chA.kind === 'open') chHide(); continue; }   // too late to check
      if (chCheckLocal(x)) continue;
      if (!x.asked && now - (x.seen || (x.seen = now)) > 3) { x.asked = true; chShow(x, null); }   // no window has it: ask to open it
    }
    // 2.17.3: FINAL check 10 s before entry (Quotex clock) for every channel signal checked here, also after a reload
    const qn = qNow();
    for (const x of chl) {
      if (!x.chkd || x.sent2 || x.f2 || qn < x.T - 10 || qn > x.T - 2) continue;
      const n = Object.keys(A).find(k => isLive(k) && chName(x) === k); if (!n) continue;
      const r2 = chJudge(A[n], x.dir); if (r2.wait) continue;
      x.f2 = true; const m2 = { type: 'cr', id: x.id, a: n, r: r2, pay: payOf(n), stage: 2, gl: glTag(n, x.dir) }; bc(m2); chGot(m2); if (r2.ok !== x.ok) chShow(x, m2);
    }
  }, 1000);
  // big panel alert: OPEN the pair (amber), then PROCEED (green) or SKIP (red)
  let chA = null, chATimer = null;
  function chShow(x, m) {
    if (!root || cfg.mode !== 'man') return;   // bot / score: channel signals are still checked and counted, without alerts
    if (m && !m.late) { if (chA && chA.x.id === x.id) chHide(); return; }   // 2.16.9: checked → the Manual panel runs GO / NO GO
    chA = { x, kind: !m ? 'open' : m.late ? 'late' : m.r.ok ? 'ok' : 'no', m, pair: m ? m.a : null };
    clearTimeout(chATimer); chATimer = setTimeout(chHide, chA.kind === 'late' ? 25000 : Math.max(5000, (x.T + 2) * 1000 - Date.now()));
    chBeep('ch:' + x.id + ':' + chA.kind, chA.kind);
    drawCh();
  }
  // channel alert sounds, also when this window is behind another: OPEN two beeps, PROCEED three rising, SKIP one low
  let chAC = null;
  // 2.22.0 VOICE CALL (Score and Manual modes): a male voice says the final call. 94%+ 'Buy strong' / 'Sell strong',
  // 85%+ 'Buy' / 'Sell'; under 85% Score mode stays silent. Manual (2.22.1) follows the card: GO = 'Buy' / 'Sell'
  // ('strong' at 94%+), NO GO = 'No trade'. Once per signal.
  const said = new Set();
  function maleVoice() {
    if (typeof speechSynthesis === 'undefined') return null;
    const V = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang) && !(SAY.bad || []).includes(v.name)), F = /female|zira|samantha|susan|hazel|karen|victoria|moira|tessa|fiona|serena|libby|sonia|aria|jenny|catherine|kate|emma|amy|joanna|salli|kimberly|ivy/i;
    V.sort((a, b) => (b.localService ? 1 : 0) - (a.localService ? 1 : 0));   // 2.23.2: voices on this computer first (online ones can fail)
    return V.find(v => /\bmale\b/i.test(v.name)) || V.find(v => /david|mark|daniel|alex|fred|george|james|guy|ryan|thomas|aaron|arthur|oliver|rishi|brian|matthew|justin|joey|eric|christopher|roger|steffan/i.test(v.name) && !F.test(v.name)) || null;
  }
  // 2.23.2: Chrome drops speech started right after cancel(), can leave the voice paused, and an online voice can fail:
  // speak after a short pause, resume first, keep the utterance referenced, and retry once with the default voice.
  // The status line under Test voice says which voice spoke, or why nothing was heard.
  const SAY = { u: null };
  const vNote = t => { try { const el = $('vcs'); if (el) el.textContent = t; } catch (e) {} };
  // 2.25.1: on some computers (Chromebooks) Chrome takes the speech and never starts it, with no error. A watchdog now
  // waits 2.5 s for the voice to start; if it doesn't, it tries the next voice: yours, the default, then each voice on
  // this computer. You can also pick the voice yourself (list next to Test voice).
  const enVoices = () => { try { return speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => (b.localService ? 1 : 0) - (a.localService ? 1 : 0)); } catch (e) { return []; } };
  function voiceTry(n) {   // the voice for attempt n: 0 = your pick (or the male one), 1 = the default, 2+ = voices on this computer
    const bad = SAY.bad || [];
    if (n === 0) { const V = enVoices(), my = cfg.vSrc && cfg.vSrc !== 'auto' && V.find(v => v.name === cfg.vSrc && !bad.includes(v.name)), ok = SAY.ok && V.find(v => v.name === SAY.ok); return my || ok || maleVoice(); }
    if (n === 1) return null;
    return enVoices().filter(v => v.localService && !bad.includes(v.name))[n - 2] || 'end';
  }
  // 2.25.2 BUILT-IN VOICE: short recorded words (made offline with the free eSpeak NG + MBROLA voice) played through the
  // same sound system as the tones, so it speaks even where Chrome's speech is silent (some Chromebooks). Default.
  const VCL = {"aussie":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAADgAAB9oAJycnJycnJzg4ODg4ODhJSUlJSUlJWVlZWVlZWWpqampqamp7e3t7e3t7i4uLi4uLi5ycnJycnJycrKysrKysrL29vb29vb3Ozs7Ozs7O3t7e3t7e3u/v7+/v7+//////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEEAAAAAAAAAfa6AnkZQAAAAAAAAAAAAAAAAD/81DEABjIarBfQxACAdxpy21ERNwMWbmiE4GLYDfTcDFgcH5Tg+D4OAhoB94Pg+DgIBjD/+D/gh/+H+jggD4Pg+D4OAgCAIAgD4Pg+D4OAgCAIBgeD4Pg+aEAISgPg+D4PlAQBAEIHB8P0CAEHYnPqgBErKoikSrbRQAjeXbJDmIK//NSxBEewaa8f5h4AGIb7FkFBhLM2UnXOqqnoqFkUNMeC+DhLsCsAKUuMk3QX44kcsF5QqAXhdVZKx4b+PfTBeHbFMav8btu1swYMz/evTcDGM33EfPs/MHDAyR8RKU/YJNRIF//Ow4DoNXZAx9jJXFR39X/9RAC+nloGD0R+AyROwj/81LEDBza9sxXz0AD0kkKU7KxnVdWOcaMcrCyKJJ6XlVMCE81lmuTS6ujjMcPGS02OQsQCXDxTiE7+pj/+rqZup9ubZXSbToeVU//wlf/+nFdiQjV3d0rjfGnwQOlxd4R34RETQhE3t704j0qFWqPKUstnnUGkkzSZu7AYhMJTRRgiP/zUMQOGtK+5b5AWP5YVg5pIa/mGlfKQoVUIw4tkxD/yFJhX9bAZgiZG/3IyF4pwf63GrokPLwOnBXNzA9TvnBYWQvuQv8HZkRwaDySxzTCBUR0p8YekhXnevaS8RNnBdHdDJa48EqzpHrVATUV9qAICgSY2gXivAnzbPiAsPI0PUP/81LEFyACqp28eNLdcWKzjmfiByDmoYBEj7CA4QhiAwUCAAEk0J9k4+1IMjOu5/+huuOlBnfL51h18VSHGl8UhmvYhl9FsFk1jTmULJ40jHT4naVJjMRdxiRYLjQbFKAFWiYlWEorHxhxCTi+g3EKMEhE2ujxADeml+rAYy/ngEKLgP/zUsQNHarOrllPMAFDFYWGOeM7PD1VVz1n8Ck2aVjtySoPJnFDzwsmTTJpk3zPUR2Z9X3u6u7dmf/9myPRfKT///xv9nl7n31jp9jBsfpvniidtjLYmTWcFqYjBZMO07ZT/X8OeTVwsH05BDDkVLyr8b4j2neaIBI/38+/q/3/ISLA//NQxAwdMhLaX48wAAOHqoSBpl/EnZIBYY6qQbJPhaQxV5CAlkCeuTmdUfN5Dl7ah68LoezZ58vA8/QBhlN+zGDst2FpuePGP9//929f/63p///u3i16+PDds/VXZudJEWKd0wk+bSuXeISwsFQkdPf//+oqRgGqklFJ4NonJ1gVT//zUsQMGskOxZfPSAIwGk4gbpUAKQ9Z0D/I6I5xatkdWOdKR4OoUXYOuVgra0ltW1qDG9CQCkQMihoYRAEEQ4iDxcMqMKAgxj3jhy1rWWSRInjp0aNGKAye3/lmc3/KuyQKnTRI6dPdYKnf9dUAeNxAqW2gZQlTkRGgsv1AiWTRE8YN//NQxBYZ0Z7JvsJMarxdlZ7S5CQDrajFz1vDnLFChxG7j+nKjUf27LvVF6BG8lblP9annvmGxO12wuhuhMUs6iRLks07RF+2NkgmtpAMGlrcHHjTCk+mBCBoLCwIBZUBt1yEu66gPBZh5ELOUECrTKO4Sp+vUreC965jTzPRwbdXuf/zUsQjGgpWwb56BN9YtRVh7WsdUq1YhfwxNk01Ct2o+tv2buajXn1YouZEBmanirinRnt65ST1fbfdUCHOxkVSXo7CVCgnX/f/1MJmeKVOqeyqBKkoDllwCioMeY1GhZt4WjCCpml2mKQ9yJVsgykxNiYQzYWosBausOlCh0vKNsFE//NSxDAZ6WaJHsDMmTODB0QVOXmf9/792Sv/1cLIypM80kgta12JHdkZEuyxBOLV5eZu8v/vfPt566LYS2XGPNfneXWdIBTBlU6FU/EOpel+ACULFJ4byXVumFDUNQ1XJ5XPhZ1yRYWOY5muWYWFjmZv4bY5ilUYAsC4erTZIqZUDQL/81DEPhkxClACy9BMoKnYhBUFQVOlQVBUNYlO69QNSqwaPB3luIgafBr8GgZBXrO6wVBVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVV//NSxE4AAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/81DEigAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","buy":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAADwAACF0AJSUlJSUlNDQ0NDQ0NERERERERFRUVFRUVFRjY2NjY2Njc3Nzc3Nzg4ODg4ODg5KSkpKSkpKioqKioqKxsbGxsbGxwcHBwcHBwdHR0dHR0eDg4ODg4ODw8PDw8PDw////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCigAAAAAAAAhd+FbeLQAAAAAAAAAAAAAAAAD/81DEABUQNoxfTBgAZtyi24d9ICAAgECZVevWLFjgIOLvlwfBDgN5ceHwQDGXeXB8HwQBAEAQBMHwfB8HwQOfygIAgCADB9+4oCBzk//d+Xf6fBAEAQd//+kTg+fxAGOH1QAAA67a5bLbbbbbLJADzljF+Tg0TjwDd1zFngx+zIIl//NSxCAiglaKX5pYACOSr11Mc08kCAoK0AnlpNGaJeFyeOuyUbDpfnCc1p01S7qqfD0j2ic/Y9lUp2etrarlktmPZtu3W2fieZrjmeuve3qKY6aa7+/q6uHccRc8x/PUqNOicoUJhZp0RqkWsrn1BXy06qdLTpZpg6DAApGUyZw+kQv/81LEDBt5qpwBmpAA8I/iyyCDJywMHt8sOGNJWGigxxqJUL5lMBURPYBJDoGYPB65DjQDMQWIURakDhotA4al1NjRNE3cmFIUTCUHO6bPTN+mtMlzZSnR/9d1KT+kZAIeykv8SC7rUWf/FvkvliIB0ko5MMnwBlmArBbAdwRSeG5Olv/zUMQUHprexF/PaAMvKcJo3tjmspYnhwLyhUSdEuAlwsyTHkQSeRzzJMpkC4mdMlInEGprXSWyy4tE3JAmMWoKQoPXUmnvTUtPTNFIaaB2mbzBJA0Za02W6lpoJoN3U1r2//9ff///qU7HXrMOV85ul/dVAtJKSzjG0llLywOdJ6T/81LEDhxZ2tBew9A6VDPGhozRllFqA5BnKMp2hIGkXxFWG0lzfbWN9FAJhDQw0oqBUtZKmWSXnvpqpyXslNKX5+Wgy27enGjHhLoqpH4KRc0exnNp90fjqBwLCZwfE61n+q9X/+SNEhEhxZuEk/+lSggCleWcaY24UGofUAiVLpDOwf/zUsQSHOoeyPbDBuoVr9DGJDH0z3eYjC3TdZMhncRZ86ZDkBgXRnJmaL1bkMJ/W/0d0Y41WQKbm7qkKdLy4dLwllUzwoGzhZHPXUhdK1k38j86V2Z8QohWw2CRePJh7Sv/6lipZw9xxqi5Tq+vRQGAGaTl3Auu0Y8IafhPcqrLntcP//NQxBQawj7hn09AAtpmbdqRVQ2azNvNBlnYgWBYCYEwiPHlhcXu0WZLUO5SBQga4u9yPcu3//meYStIe4odI4cTY2kubs/b4jvn/rvuYhIFHekrr/f+BwIFyghB9f/8sJRuEgbwBGiLLKUm28oWXCIqlNAeE/RFHIkwU95KImxgIP/zUsQeIYmytAuZwACxror3XgFzJd0ixIYnYk+6M7XkqRlj6S2OzyccTvmA70QNKnATOhbvzVSZXnBcXqMpkKYUxDkcZ4zpx6f+WMOT1NnWp6WW2r3509+vUlX4TufOfUrzW6Xv/u1hyxhfBB7TBXywu7KIE6oJg/ycDpCCVbozEc7i//NQxA0aUuLc188oA7ZaeDJCgwGuSPWL4MHyqR3KIlUkVESlQYZEpdFdjTMwdKVxFiv6YxDmmJcY4lUoi6KUpWOJKVSFMj3mumsSMHwQoOoeOi2WqdvXqVLpVf/9dKkIdzIPOxEbiJpcagGToFQURfAEklYTR+CMn+P0+VQpIZVIdP/zUsQYGkH6tBZ5htJlcX5XIa9CgOnpGkWWCy5gSoktnImoEUQDCxpw6VmQaBAhJiTL///9fYs2Q6WXYakymTWalyiS1gqmQJ0AhxNAYE/Dqjwhc3/86guEoVAR46odORlS23gHJCJIfFxKQ2MgVoiK2SynIHpYSReAQOBD8SSU0Ea2//NSxCUZ2trRHmGKf12+pHzF9vtPFklBmOT+yVSLlSikAUBnYxKSKp2O7MdhBXqvpXoYxxiSnHVclDtVHYjlSzp//7L+UxTCSi5sbFSIklUK+SWJy7bgVPZUt86wVCPok1EWRNMaqH4ujN8TaJAlufoCccTZitdXzEZtIpDMzqUUHUD/81DEMxnSXtm+ekReQwVGb/ZKtRHlKGcrFo9Wd0HLIKg2X9/+DOzmYKENMdVvVa7iRQ98mvqOoHB4uOJEcTNFRVUBZZAU43MEOOY3hNh/J47VNhStJEiIUkhhE1VGwWw4b7zFlikfqiTIKMYxuaBGMplL/19O8srGo8rOioU4kSxn//NSxEAZkyKpnnmEV3JPJdJP6pdJt0v+3/+/8tTWcxt3Tf/fWOhEMVTwJ5DyxEMRp8J5FRZvACqDRDOGsBdE8B/AOopgUAyqlNRKOyyVkAEeqnhIAiSA43KuaZylkWSmJp2LQSNyWXMuMj9S6msaVBUUx2MxzjiaKb9TWNezlrLGYqz/81DETxnQ6lgUewxJeTY/mM0sxU0klyx1LMVd7+JYssxxN3WMVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NSxFwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=","canadian":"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","dollar":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAADwAACF0AJSUlJSUlNDQ0NDQ0NERERERERFRUVFRUVFRjY2NjY2Njc3Nzc3Nzg4ODg4ODg5KSkpKSkpKioqKioqKxsbGxsbGxwcHBwcHBwdHR0dHR0eDg4ODg4ODw8PDw8PDw////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEIwAAAAAAAAhdxryLwwAAAAAAAAAAAAAAAAD/81DEABc4KoxfSRAAVtyQW4cEyfSAKAgCAoYpwPg+HwQBAEFAN8uHwQcCAIAmD4fkwQBAEAQBMHwfB8PggCAIQGD/d0/8uD+CDsuD4fwB/+XB8/gAEAQBBKwff//+8AAgCBxInB8P4IAgaOw22yGYrFIxGAoGIATwRajU7Oxjpgqd//NSxBggMqLGX49QAeuT9w3q2H1IiAbBoLA0Bt5IPCQBwJgqeXFQaA3jcVBwf/BvFsBgCgIQfnheCwS/wK4tk6nmC2cdcoUFf/nnkhASCHPsRqPCAw/b/+Rk4sElj3MMmMfNKk5/2X//48ECFp8EDj+x84BEPgAPAAIJRKHxY0ma1sj/81LEDRxyjs2JmEAADNs2dvoeDMJw2cJ6KJnzZZoOpdhOcFgiZ77OCcWkOgRWqig9voWoaHIez/+/iw9CBGY254bS//jmyl2MG/BpaM1wg9xpFToPcIQ+FlHzEm1rVq0c1f////7RKGxblDVkUVh2h6oANWaXmuH4ubHGQwCt+DoRRf/zUMQRHpL+3ZfYQAMsgaF2pWXuZIFRv48crjXJFII/JwlD8SB+cDoCARA8aKmrWtTcXnSMsinW1GKhLJfcNxXWvPPH/dMw2CzWFaD3EIkPJidf44vjVHqJ//5/+5/5q1rK4vpliea+r7//VZpVi/j78kiqyoVqAup5tx35igyC5DH/81LECxtiUsxWeYUOXIl9EG7QCGRS/KFUp1tgqqDMZ6VYbnQ7XSue8mic+58M/qrbZZ1N5h1aaSH99t8ZgV1QzJoxHWu6orOUM7jHEp0/9jao61ZH/7XKwUTDILC4Cjh5Z73x5hKgkDIbHxg9SPkKGgUtAZWIXVBTbNa6E7DIYqVFBv/zUsQTHaGapDdZQAPLJEVworMUS9kM82VTlnsXaTGURYHl7SwGhscEwQCAD4Q542Z37J0tc2JKrRttibGD1cm5iprr7uohoKVBt1r/+hggYMjMf/9vr9CN/fK0r2f4dr//m89sMhpDew+cKYLH4Au6AAALhbTe2l0sln2AAAQ0gqKK//NQxBIe0ireX494A1fm8nVGQ46lYq1nKDfCLN225rOYwH0iIbVHWMU60zGQ/do+DEiHtHb9IymYkKF6wYEv3Ehs8SHZifW+tYfOodvMrs/3vqHfNocHeYO1Cq0Nwj8vo0Z/PuPHxHvp9jX////8bP9P///446oAIApRloFV5UzirP/zUsQLGKmytZfYQAIRWNon0Jhvgkxx1IdnK0gpJVVxq8rU1vGmFTRJbCCEbnpUUfvuvLzVpFoRXxpbs7aRXff1pL1P3fx2kxp3v3UDnGegoqIAwc/UcDFDmUwxzgwzC7C6D411AOF2ArJkMHRSSQCkYHRojblrwUpddWBlDaRCdUEB//NQxB4Z6eKwTsPEsDld5s/VkkQ3JTkLRuVJC0qhidZ0Yr2B1PLmbQiFBTtqCZjjIbvq/n1OqXcliuhUs4hba5f8DDgEFg4fJnH8CPOFxYNf994ooupCACULu5eA/UzOwkscmJUanfOUHuQuLEDEJM1scTWStMxlKYeVD7IlVQ+87f/zUsQrGTn+0ZZ6RtJd7j0sJoq5l0zw55s+uzn7dLTC2G1BgEEByI+z5lD5dvXZTUYMYVDCmM0ctESzoi/0LvAIVLAVVRoZEIeSyzcBKEhgRhCPnHp0im0mKRKhiiRLauhYXO15mCVgvZL+M9Y+2ySTLp+jin5uJF5mdzUdLeY8y3k3//NSxDwZwZrE/mJMN75oKNk6p7u8+VIguK9z5jb5bEf/62D+YKSihSP/1f//1bD/V7dNnmgy9xEKVV7LbLuHQmAkqeqOaxc52y5qDubLlVOOj82avDu8z8zG3XlhITVXUz7YWVmTZlVwe4/QgFQahZHc3tdvknmO7/zfqaWvQKKx2v3/81DESxlhNrmeYYR/v+v///9Cpsy88xiACYyXG/3q5dOQAJAADLx1BxAZjlu2/FGiA0iFQWNKMFm5FTbJbU2GZmFRU1ayTRCdKhpYNKBoGgZBUFQVBUOlga/EoaEoKqBoGgaeVBUFQV8FQaPFgaBkFQVcCpYGg7+JawVBaDRYGv8q//NSxFoaWI6FvjJQAA0HVA0DIKgq7/g0JQVBU6pMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTEFNRTMuMTAwqqqqqqqqqqqqqqr/81DEZgAAA0gAAAAAqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NSxIkAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=","euro":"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","get ready":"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","kiwi":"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","peso":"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","pound":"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","sell":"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","skip":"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","strong":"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","swiss":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAAFAAACuoAHBwcHCgoKCgoNDQ0NDRAQEBAQExMTExMWFhYWFhkZGRkZHBwcHBwfHx8fHyIiIiIiJSUlJSUoKCgoKCsrKysrLi4uLi4xMTExMTQ0NDQ0Nzc3Nzc6Ojo6Oj09PT09P//////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQC8QAAAAAAAArqyhdZvAAAAAAAAAAAAAAAAAD/81DEABeKLnj3Q0AABSboABsISuBu7uiIiIiE7u7u///CJ/9/6V/CIju78u/6JX+9/73/8Ilfu73/6J/w7u/6I7/7i4NwFAFAaGU72QDcG4u75d8QBh+D/lAfP//Uc/4gBD+U4nB98QAgCCpJQnbaWSWvWxIEEBEC0LqCBtCmOaY0//NSxBYeu3LWX4k4As8RwA00vNRuFFHR8bFDTxw9ywtLF0LEyYkC0+UZh8wCgPxENJC5T2LDc0qPMYzIeOP882+cy/rMvsp4+n583eysZcxvptMbNnnMlns7s6v3TW2e3R3vr3OMRqrtX///8h/53W0zsmukkcjIBNABVCVz9LxDnez/81LEER4jltZfzygCOj7cbHpa186xXN9SB5TRBxQXD60TIj1cw1R7WQ51VEIgxjChSdmIohOQWCBPp95UXbVRB50HIxKVIdyIhz7W++6CEcRoxMg8Ji7Ed2MpVH5E0I2LkuxzoRTih0ZPAdzr//7IxzrnQUXa7a1x/qAIHXlrKgokE//zUMQOHEsi4lbDBDYgQMN1jj/XHA01OvPzg8V2ihTLV5zVdEctlO6EITYjKynvk+9VVrcglLuYE3RqKVxh0AGI/PUPRDGIylfdlyOqOjse91lNR13qTd321L1are9LLVznY5NvgQAMG/lBpcPFA/QqalucjkZAACsb106HsZ9okDz/81LEER3i/tZeYMVuxmhZMzgpUbg4/Jx0JAIhEVyoH8Q+KebbrHVvyENIKAmT1hZBsKS04oVMVRrqhwibB8C//P9nJbqGWRQw/KoVv46xoZfSh+b7FZWM6GfmfytKRytLze+upTal+2j6GKJGPrEX/9NJCiBIAHDIyqkfWCCpmtnKuP/zUsQPHVsmkM7JhNyRSll5w0N4XV1uh7c/j9ycFE9ImLR0iVsFXUotZpGTaeWo0jlNRLTc8z5nzjPjeZ/bZLI8SEmhMUiKHfy2zpWcz5kllq1IVDJvDCllQ0rFY3T8qGzS/+hiqxpWoZHL+Wv4IVu/qqI1ACrkW/4EyuUX7p8CHyIi//NQxA8bEW6MftJEyUkUZV09pUDorXxQBOtzXFEAsElrP2VT0GF3yAPIozunorfJ4DM7xlo6lV5KOgOzF0R2Kban9GUWwAbxc3TFtdhvLlN7/7diwrf/vvrTH2Oo92IlsF88H/tnm9dvGpUB0xza2fbgfpqGKi+cca7pVd57jWbE7v/zUsQXHhMK1b7DCu5az3N95KwoQWY95bgGZmZmZ/pPvS7//AYVj1hZUlrljnGEZUOSeBzjG5GXep0IpzyOfqyHMwcMRhdUdBwuQOFPRmFzFIRTpWf///////IUB3AcDmIQhFFxQ4mjUsHGExd6FQgTJJHIIB7DrsI6lh8FdAOR8bim//NQxBQdyZLVHnpNZlBN8R5oVMxYUZqVU7G3LDmnwOh7ljJGLmJuEjL2xnO+SJSNSMUghDoXQhqrH+rCwORIPkC+trvT1jYLxlbRhMKRRCegHWWnh9bBvXgu9QBA+TDAXAinNqCAIH////UXC/Y1FSoBk2JpAKdfazl5hFkvwlSu1P/zUsQRGmm+xF9YSADKKrvZir93f7NymMSqxaxx1qzVxxpEkFlisS7RHZ2JeBAfIEYoD4kB0fkm3GUpJdXb3+/stlJrotQyuX3y8fnz5D3ZXYv+wqbSU1DgVBRKtVZf9f+sr+dsZTILNQ8QqA8mfEJBfcRgkYRCMnomesqKpJwUpKLP//NSxB0hmkqsAZl4AJnPwv0KFuNO+T6Gu4bVm9q96fCKO1PsVrsOBNhNpY0JEqJN0xh7XWK6+YrC+3V5Az3Wc2+9yK5XZ1Cvt9VngWzmJHnhf0zlqxvX+f////63m3eu/umf94Vcfe8aiOH9bugGIiQZMTapfQpNNNyW222y22xksFn/81DEDBupcvZfjDACIUHgGS8BdaA1XDvErjR1P4j7AY88pEmWNTLcqoxOTTvdWUgTat9RLwUg07R3l2qu7Pde73PXb187wfaPbLk3YSNEgqDREXGCSUAdE/CQBre9cTHrppsIOT4lnViF3/o/8M9FhdmllkkJAMxlGKdgfsSojAGg//NSxBIacybqX8kYAkm8xvJqwaXby3y8ULEoaVCATmawmIq8czpuZK7qRfZdSkU4EGoT////yY5//Jt3nZb/+WVRiLnoX+s5Zl///nEta/M6pukGRrQzuUzJW7mHT/XEQOD21jWBKbqYeH/iAAoEAl/U30KsJQIGY+hhoxdQ7shez3H/81DEHhgxpuMeQM0sdA8Z64LTegliB0M/p1kBmcjz//lyNAgQPT7n133weu+MJ+yZjU9pZYqSwVedqIJJHZ460Uew6x5YKKUFTueqUpcoWXbZm3HIQADMmSo6lpaqC1Mrm2Orc8nWmzRXmSGmutm37mzJxKmmr5jmbVYgdaSPZ/5F//NSxDIYka7eXjFHhmNKqL7P5ISITCRSgxIuGmKeoKWpSDSR32NdRpjniUiGnvBQwLlA0DTDyqAp/+dVUpWfb5ySWIglXqT9DCUdIzaAuPqyUVF7sqnXzASBGpEPkGFQND8jmh4XDgRLdwqO6xRggI4f0uR2CCit6PflZDjoZioDYtn/81LERRmitt5eYMSef5vtq6mLyOv2Wxv31tc2Xu4xgkONiUFVCjTmsj/1mX9I5XtdbZJYQClQVVbAVkwvkrrUotJ5pVyS4sWMIa/jhDgaItKDAjiGtxWVW0NXZAlVOUNOp+ULMEdov//9Zhuv+P+tpNGFlrFvpX///r/1YrityS3qov/zUMRUGboCzl9MQAPWP7xn6TdNF5s3dvl2hNvi7/9EKSbusckkokiQBFlgDckiG4s836uGDoC3p7iBiSArYDow7HjCPwN1qgjetaCC9FKZidQmKurHLHXZ+oSh4/WL/9gnSJpE11Dgwqf/4ysU9z1RUKetssMH///vr50brg1N9tb/81LEYiXKtqpdmHgDbYYoMXFf////Hit2lOjp6y0a7vots0gwcQd1znH//////g1ZoMaM6gXjxoUr3X9a4+oUKsTVBIeQBQCjqmEIRj6E6Mj6ESRFPToQj1oyPl31OT2wUAosSJU9HJbMz6mc9Vvmt8zOUSAQNDwVCYKjAaKrcIlnQf/zUsRAFzj9qAXMMABSwNFXrOqPFg7BUqGix7+Ip37//yU989///y3uKkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NQxFkAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==","yen":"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","zloty":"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mxKqXZiYAwu+zEALfdAtGCHG1wbO9wdOqYgS8CDBw1/AbeFlAYnV8TmQAqf5PlgiBLf+SQuAT4T5OKUqtepaKDSCIpk+pjX//9IuEQN0CcMyuf////0S+V2NyTQWbmBoyX////+aGic0WboLTN0JvJX397/+7////+7s8jj/81DEDBzSlvpfhkAAA40FUlpIcSLtJ3IUtBwaB2HBNEyOQUHh4o02x7iIw6caaMqqGCAOkOBwBxFOTCMPZZphL/un+acRmukWHkidR7e3PrP//eIY8qSILgy6Gt/6P6f//3fHHJe90ePROzDLdeln4p//+tUwlmU0IM0M/0LSxIyX//NSxA0dOrbNl88YAsJOMkfvIqk3u1JL4i3jzeksc3NwMkAEru4cRBgEYd64Av96aZAxnRgKowoAFcc9fmXqX/qx9KOAzJsCNSXyY2ZmJgweepKWzKGb4ZWf//n/6qpBRhNAUGg4BYUEoVcDTwW/8SiI8olSAJ8BSTwqkg4bHGwoUHH/81LEDhl5WsF2wYSeZAXIRZjhNdQ6OnBsFFiyBNC+j0tyUsLVLpRed4clqJ40SwLsKLHmllESszSGoSzO/a3pBDBUFCAhYiwCgyp4Tc/UWKhM71DzqiSCpb94UCjz0tyLm3UmUQA7tAKlkApk0SYRoMtcYkoqjcjusK3SDpjK6RRggf/zUMQeGXouvZ7Bhp5s6RSqs+TnOWIJBxOHZ/2d2SzvmEcPBEReEel5i/XY7z5Zr1EHjQvjMzNYzNtZO///NLZaTIuW+4ii14KOIBT+0IiwLGQTU5IAt2Qku6WgXE/E+gc6SAgrAURUyWhQfRC50rEpGmPTl3kZddpDaF3nvE4q5///81LELRn5gr2+wwZy/0mMoBAhTKFDATibY3sfS24ZMUMZhSZswUYMZZgKueZaydGC6DpaIC59nePUtgs+sdRUMIniQTFxqtMAqa3bSbffgaZFUsqxCGlS2y7+s1cXLo1NFeUmoiy5zfvp/lfKe8b/s7NgtBJLDiSKW1v5KuxtSXM6S//zUsQ7Glpq0l5hhrta8O7Gs8/LYynlCKGv5z+bBRJG0Kp98UzGVQUFEgKL4uQ0lx5t5glENJf02Il/igXS5uUMCZmpEush+JNALgFZOoVEsKUz561db7T2lhROGHWZSr+qGqG1L/pYYGIAhUPBV0qQCoSQFSpENLh0BEpWdsKpyTBi//NQxEcaQPZwVsMGTAUAs7Ky16CLqj1T0MGNOjyIa5aoCuGWhVLVIYMJtHpCTo8ZKd8t4CGClFlFlAZZh4DQFCgkNPi2sUbrb2cVbrFP6xT1f//xZv/F+LCqcXZiwrqF+pn/1C9MQU1FMy4xMDBMQU1FMy4xMDBVVVVVVVVVVVVVVf/zUsRTDXg19D4RgghVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NQxIoAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ=="};
  const VB = {}; let vbq = 0;
  async function vbLoad(w) { if (VB[w]) return VB[w]; const b = Uint8Array.from(atob(VCL[w]), c => c.charCodeAt(0)).buffer; VB[w] = await chAC.decodeAudioData(b); return VB[w]; }
  function sayClip(t) {   // false = a word it has no recording for
    const W = (String(t).toLowerCase().replace(/get ready/g, 'get_ready').match(/[a-z_]+,?/g) || []).map(k => [k.replace(',', '').replace('_', ' '), /,$/.test(k) ? .18 : .06]);
    if (!W.length || W.some(([w]) => !VCL[w])) return false;
    try { chAC = chAC || new (window.AudioContext || window.webkitAudioContext)(); if (chAC.state === 'suspended') chAC.resume(); } catch (e) { return false; }
    const my = ++vbq;
    Promise.all(W.map(([w]) => vbLoad(w))).then(B => { if (my !== vbq) return; let at = chAC.currentTime + .05;
      B.forEach((b, i) => { const s0 = chAC.createBufferSource(), g = chAC.createGain(); g.gain.value = 1; s0.buffer = b; s0.connect(g); g.connect(chAC.destination); s0.start(at); at += b.duration + W[i][1]; });
      vNote(chAC.state === 'running' ? '🔊 Speaking with the built-in Desk voice' : '✖ Sound is blocked until you click once on the Quotex page'); })
      .catch(e => { vNote('✖ Built-in voice error: ' + (e && e.message || e) + ' · using Chrome\'s voice'); say(t, 0, true, 1); });
    return true;
  }
  function say(t, tries, force, noClip) {
    if (cfg.voice === false && !force) return;
    if (!cfg.vSrc && !noClip && !tries && sayClip(t)) return;   // the built-in voice first (unless you picked a Chrome voice)
    if (typeof speechSynthesis === 'undefined') { if (typeof speechSynthesis === 'undefined') vNote('This browser has no voice (speech) support.'); return; }
    const at = +tries || 0, v = voiceTry(at);
    if (v === 'end' || at > 6) { vNote('✖ No voice started on this computer. Check the volume, restart Chrome; on a Chromebook, turn on Settings › Accessibility › Text-to-speech once, then try again.'); return; }
    try {
      const ss = speechSynthesis;
      const go = () => {
        const u = new SpeechSynthesisUtterance(t); let started = false;
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-US'; u.pitch = at === 0 ? .6 : 1; }
        u.rate = 1; u.volume = 1;
        const next = why => { if (v) (SAY.bad = SAY.bad || []).push(v.name); vNote('✖ ' + why + (v ? ' (' + v.name + ')' : ' (default voice)') + ' · trying another voice'); try { ss.cancel(); } catch (e) {} setTimeout(() => say(t, at + 1, true), 200); };
        u.onstart = () => { started = true; SAY.ok = v ? v.name : ''; vNote('🔊 Speaking with ' + (v ? v.name + (v.localService ? '' : ' (online)') : 'the default voice')); };
        u.onerror = e => { const er = e && e.error || 'unknown'; started = true;
          if (er === 'not-allowed') vNote('✖ Chrome blocked the voice: click once anywhere on the Quotex page after it loads, then it works.');
          else if (er !== 'interrupted' && er !== 'canceled') next('Voice error: ' + er); };
        SAY.u = u; try { ss.resume(); } catch (e) {} ss.speak(u);
        setTimeout(() => { if (!started && SAY.u === u) next('No sound after 2.5 s'); }, 2500);   // the silent stall
      };
      if (ss.speaking || ss.pending) { ss.cancel(); setTimeout(go, 150); } else go();
    } catch (e) { vNote('✖ Voice error: ' + e.message); }
  }
  const FIN = () => [75, 80, 85, 90, 94].includes(+cfg.finLv) ? +cfg.finLv : 85;   // 2.25.0: final Buy / Sell level
  function sayCall(id, d, pct, man) {
    if (said.has(id)) return; said.add(id);
    const w = d > 0 ? 'Buy' : 'Sell';
    if (man === 'no') return say('Skip');   // Manual: the voice says what the card says
    if (man === 'go') return say(pct != null && pct >= STRONG ? w + ' strong' : w);
    if (pct != null && pct >= STRONG) say(w + ' strong'); else if (pct != null && pct >= FIN()) say(w); else say('Skip');
  }
  if (typeof speechSynthesis !== 'undefined') try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } catch (e) {}
  function chBeep(id, kind) {
    if (pinged.has(id)) return; pinged.add(id);
    if (!cfg.snd) return;
    try {
      chAC = chAC || new (window.AudioContext || window.webkitAudioContext)(); if (chAC.state === 'suspended') chAC.resume();
      const seq = kind === 'lr' ? [[392, 0], [784, .22], [587, .44], [784, .66], [1175, .95]] : kind === 'dr' ? [[988, 0], [740, .2], [988, .4], [740, .6]] : kind === 'st' ? [[1319, 0], [1760, .12], [2093, .24], [2637, .36], [1319, .7], [1760, .82], [2093, .94], [2637, 1.06]] : kind === 'tp' ? [[1568, 0], [1568, .1], [1568, .2], [1568, .45], [1568, .55], [1568, .65]] : kind === 'tpr' ? [[587, 0], [784, .18]] : kind === 'sc' ? [[523, 0], [659, .14], [784, .28], [1047, .42], [523, .9], [659, 1.04], [784, 1.18], [1047, 1.32]] : kind === 'open' ? [[740, 0], [740, .3]] : kind === 'ok' ? [[660, 0], [880, .22], [1100, .44]] : [[330, 0]];
      for (const [fq, at] of seq) { const o = chAC.createOscillator(), g = chAC.createGain(), t0 = chAC.currentTime + at, sp = kind === 'lr' || kind === 'dr', len = sp ? (kind === 'dr' ? .3 : .45) : .2; if (kind === 'lr') o.type = 'triangle'; if (kind === 'dr') o.type = 'square'; o.frequency.value = fq; g.gain.setValueAtTime(kind === 'lr' ? .3 : kind === 'dr' ? .12 : .2, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + len); o.connect(g).connect(chAC.destination); o.start(t0); o.stop(t0 + len + .02); }
      navigator.vibrate && navigator.vibrate(kind === 'ok' ? [120, 60, 120, 60, 120] : kind === 'lr' ? [300, 100, 300] : kind === 'dr' ? [100, 60, 100, 60, 400] : [150]);
    } catch (e) {}
  }
  function chHide() { if (!chA) return; chA = null; if (root) { $('chb').className = 'chb'; if (!alertSig) closeAlert(); } }
  function drawCh() {
    if (!root || !chA) return;
    if (cfg.chAl === 'banner') return drawChBanner();
    if (alertSig) return;
    const { x, kind, m } = chA, el = $('al'), left = Math.max(0, Math.ceil(x.T - Date.now() / 1000)), full = cfg.alw === 'window';
    const cnt = `${left > 0 ? `Enter at ${hms(x.T)} · in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Entry time now'} · ${tfn(x.exp)} trade`;
    el.className = 'al on ' + (kind === 'ok' ? 'bu' : kind === 'no' || kind === 'late' ? 'se' : 'op') + (full ? ' full' : ''); $('p').classList.toggle('alerting', !full);
    const side = x.dir > 0 ? '▲ CALL' : '▼ PUT', from = esc(x.ch || 'channel');
    if (kind === 'late') { el.innerHTML = `<div class="box"><div class="ad">LATE</div><div class="ap">${side} ${esc(chLabel(x))}</div><div>${from}: entry ${hms(x.T)} already passed. Skip it.</div>${m.who ? `<div class="m" style="color:#e6f4f8">${esc(m.who)}</div>` : ''}<div class="m">Tap to close</div></div>`; return; }
    if (kind === 'open') el.innerHTML = `<div class="box"><div class="ad">OPEN</div><div class="ap">${esc(chLabel(x))}</div><div>${from} says ${side}</div><div class="aw">Open this pair on the 1m chart: I'll check it at once</div><div class="m" style="color:#e6f4f8">${cnt}</div><div class="m">Tap to close</div></div>`;
    else el.innerHTML = `<div class="box"><div class="ad">${kind === 'ok' ? 'PROCEED' : 'SKIP'}</div><div class="ap">${side} ${esc(chLabel(x))}</div><div>${kind === 'ok' ? '✅ Your checks agree with' : '✖ Your checks do not agree with'} ${from}</div><div class="m" style="text-align:left;white-space:pre-line;color:#e6f4f8">${esc(m.r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k).join('\n'))}</div>${glWarn(m.gl, x.dir)}<div class="aw">${cnt}</div><div class="m">Tap to close</div></div>`;
  }
  // a steady strip at the top of the page: no overlay, no animation, the chart stays usable
  function drawChBanner() {
    const { x, kind, m } = chA, el = $('chb'), left = Math.max(0, Math.ceil(x.T - Date.now() / 1000));
    const side = x.dir > 0 ? '▲ CALL' : '▼ PUT', from = esc(x.ch || 'channel'), when = left > 0 ? `enter ${hms(x.T)} · in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'entry time now';
    el.className = 'chb on ' + (kind === 'ok' ? 'bu' : kind === 'no' || kind === 'late' ? 'se' : 'op');
    if (kind === 'late') { el.innerHTML = `<b>⏰ LATE: ${side} ${esc(chLabel(x))}</b> · ${from} · entry ${hms(x.T)} already passed (${Math.max(0, x.late || 0)} s) · skip it${m.who ? `<div style="font-size:13px;opacity:.85">${esc(m.who)}</div>` : ''} <span class="x">✕</span>`; return; }
    const fail = m ? m.r.C.filter(c => !c.ok && !c.opt).map(c => c.k) : [];
    el.innerHTML = kind === 'open'
      ? `<b>OPEN ${esc(chLabel(x))}</b> · ${from}: ${side} · ${when} · open it on the 1m chart <span class="x">✕</span>`
      : `<b>${kind === 'ok' ? '✅ PROCEED' : '✖ SKIP'} ${side} ${esc(chLabel(x))}</b> · ${when} · ${kind === 'ok' ? 'your checks agree' : 'failed: ' + esc(fail.join(', ').slice(0, 140))}${m && m.gl && m.gl.o.length ? ` <span style="color:#ffd84a;font-weight:800">· ⚠ chart says the opposite: ${m.gl.o.map(g => GLN[g]).join(', ')}</span>` : m && m.gl && m.gl.s.length ? ` · 👍 chart agrees: ${m.gl.s.map(g => GLN[g]).join(', ')}` : ''} <span class="x">✕</span>`;
  }
  function chTick(name, t, q) {
    for (const id in chTrack) {
      const tr = chTrack[id], x = tr.x; if (tr.n !== name) continue;
      if (tr.en == null && t >= x.T) tr.en = t - x.T < 0.5 ? q : (tr.lastQ != null ? tr.lastQ : q);
      if (tr.en != null && t >= x.T + x.exp) {
        const ex = t - (x.T + x.exp) < 0.5 ? q : (tr.lastQ != null ? tr.lastQ : q), res = ex === tr.en ? 'draw' : Math.sign(ex - tr.en) === x.dir ? 'win' : 'loss';
        const m = { type: 'cres', id, en: tr.en, ex, res }; delete chTrack[id]; if (tr.man) { manRes(m); continue; } if (tr.sc) { scRes(m); continue; } if (tr.tp) { tpRes(m); continue; } bc(m); chGotRes(m); continue;
      }
      tr.lastQ = q;
    }
    for (const id in chTrack) if (Date.now() / 1000 > chTrack[id].x.T + chTrack[id].x.exp + 120) delete chTrack[id];
  }
  // leader: collect the checks, tell you on Telegram
  function chGot(m) {
    if (!tgLead) return;
    const x = chl.find(y => y.id === m.id); if (!x) return;
    x.a = m.a; if (m.pay) x.pay = m.pay;
    if (m.stage === 1) {
      if (x.chkd) return; x.chkd = x.sent1 = true; x.ok = m.r.ok; x.gl = m.gl || null; x.chk = m.r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k); chSave();
      const left = x.T - Date.now() / 1000;
      chTg(`📥 <b>${esc(x.ch || 'Channel')}: ${x.dir > 0 ? '▲ CALL' : '▼ PUT'} ${esc(chLabel(x))}</b> · ${tfn(x.exp)} · enter at <b>${hms(x.T)}</b>${left > 0 ? ` (in ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')})` : ' (time already passed)'}${x.pay ? ' · ' + x.pay + '%' : ''}\n` +
        (m.r.ok ? (x.dir > 0 ? '🟢⬆️' : '🔴⬇️') + ' <b>PROCEED</b>: your checks agree' : TG_NO + '<b>SKIP</b>: your checks do not agree') + '\n' + esc(x.chk.join('\n')) + (x.gl && x.gl.o.length ? `\n⚠ <b>Chart says the opposite</b>: ${esc(x.gl.o.map(g => GLN[g]).join(', '))}${x.gl.s.length ? ' (same way: ' + esc(x.gl.s.map(g => GLN[g]).join(', ')) + ')' : ''}` : `\n👁 Glance (info only): ${esc(glTxt(x.gl))}`) + ((S => S ? `\n📊 Overall score ${S.pct}% (${scTxt(S)}) · a glance only` : '')(scoreOf(x.chk, x.gl))) + (x.pay ? `\nBreak-even at ${x.pay}%: ${pct(be(x.pay))}` : '') + '\n' + chStatsTxt(x.ch), x);
    } else if (m.stage === 2 && x.chkd && !x.sent2) {   // 2.17.3: a FINAL message 10 s before entry every time (before: only if it changed)
      const chg = m.r.ok !== x.ok;
      x.sent2 = true; x.ok = m.r.ok; x.chk = m.r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k); chSave();
      chTg(`${m.r.ok ? (x.dir > 0 ? '🟢⬆️' : '🔴⬇️') : TG_NO}<b>FINAL: ${m.r.ok ? 'PROCEED' : 'SKIP'}</b>${chg ? ' ⚠ <b>changed</b>' : ' (same as before)'} · ${esc(x.ch || 'channel')} ${x.dir > 0 ? 'CALL' : 'PUT'} <b>${esc(chLabel(x))}</b> · enter at <b>${hms(x.T)}</b>\n` + esc(x.chk.join('\n')), x);
    }
  }
  function chGotRes(m) {
    if (!tgLead) return;
    const x = chl.find(y => y.id === m.id); if (!x || x.res) return;
    x.en = m.en; x.ex = m.ex; x.res = m.res; if (m.src) x.src = m.src; chSave();
    chTg(`${m.res === 'win' ? '✅ WIN' : m.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · ${esc(x.ch || 'channel')} ${x.dir > 0 ? 'CALL' : 'PUT'} ${esc(chLabel(x))} · ${x.ok ? 'was confirmed (PROCEED)' : x.ok === false ? 'was NOT confirmed (SKIP)' : 'not checked in time'}${x.chkd ? ' · glance: ' + esc(glTxt(x.gl)) : ''}\n${px(A[x.a], m.en)} → ${px(A[x.a], m.ex)} (Quotex prices)\n` + chStatsTxt(x.ch), x);
  }
  function chStats(name) {
    const L = get('chl', chl).filter(x => !name || (x.ch || '') === name), g = f => { const d = L.filter(x => f(x) && (x.res === 'win' || x.res === 'loss')), w = d.filter(x => x.res === 'win').length; return { w, n: d.length }; };
    const cl = L.filter(x => x.claim && (x.res === 'win' || x.res === 'loss'));
    const pays = L.filter(x => x.pay).map(x => x.pay), avgPay = pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : null;
    return { all: g(() => true), ok: g(x => x.ok === true), no: g(x => x.ok === false), un: g(x => x.ok == null), avgPay, sig: L.length, claimN: cl.length, claimW: cl.filter(x => x.claim === 'win').length, claimWd: cl.filter(x => x.claim === 'win' && !x.claimG).length, claimTrue: cl.filter(x => (x.claim === 'win' && !x.claimG) === (x.res === 'win')).length };
  }
  function chStatsTxt(name) {
    const S = chStats(name), f = o => o.n ? `${o.w}/${o.n} (${pct(o.w / o.n)})` : '–';
    const gt = glStatsTxt(get('chl', chl).filter(x => !name || (x.ch || '') === name));
    return `<i>${esc(name || 'Channel')} so far: ${f(S.all)} · PROCEED ${f(S.ok)} · SKIP ${f(S.no)} · not checked ${f(S.un)}${S.avgPay ? ` · break-even ${pct(be(S.avgPay))}` : ''}${S.claimN ? ` · channel posted WIN ${S.claimW}/${S.claimN} (${S.claimWd} without martingale); its first trade agrees with Quotex prices ${S.claimTrue}/${S.claimN}` : ''}${gt ? '\n' + gt : ''}</i>`;
  }
  // a new message from the channel (its page, or forwarded / pasted to your bot)
  function chIngest(text, post, src, mid, chn) {
    const p = chParse(text); chn = chn || '';
    if (!p) {    // "WIN ✅" / "Loss": what the channel claims for its last signal
      const cm = String(text || '').replace(/\b(win|success|loss|lose)\s*(rate|ratio|%)[^\n]*/gi, '').match(/\b(win|loss|lose|lost)\b/i); if (!cm || !post) return false;
      const tx = String(text || ''), pm = tx.match(/\b([A-Z]{3})\s*\/?\s*([A-Z]{3})(?![A-Z])/i), tm = tx.match(/\b(\d{1,2}):(\d{2})\b/);
      const key = pm && CUR.has(pm[1].toUpperCase()) && CUR.has(pm[2].toUpperCase()) ? (pm[1] + pm[2]).toUpperCase() : null;
      const mine = y => (y.ch || '') === chn && !y.claim && y.T + y.exp <= post + 30 && y.T + y.exp > post - 1800;
      const x = (key && tm && chl.find(y => mine(y) && y.key === key && y.hh === +tm[1] && y.mm === +tm[2])) || (!key && chl.find(mine));
      const g = tx.match(/\b(\d)\s*(?:st|nd|rd|th)?\s*(?:mtg|gale|martingale|mg)\b|\b(?:mtg|gale|martingale|mg)\s*-?\s*(\d)\b/i);
      if (x) { x.claim = /win/i.test(cm[1]) ? 'win' : 'loss'; x.claimG = g ? +(g[1] || g[2]) : 0; chSave(); }
      return !!x;
    }
    const tm = chTime(p, post || Date.now() / 1000, cfg.chTz[chn]); if (!tm) { chTg(`Could not work out the entry time ${p.hh}:${String(p.mm).padStart(2, '0')} for ${esc(chn || 'that signal')}: forward it from the channel (not copied) so Telegram shows when it was posted.`); return true; }
    if (post && chn) { cfg.chTz[chn] = tm.o; put('cfg2', cfg); }
    const x = Object.assign({ id: (src || 'x') + ':' + chn + ':' + (mid || '') + ':' + p.key + ':' + tm.T, T: tm.T, post: post || Date.now() / 1000, src, ch: chn }, p);
    if (chl.some(y => (y.ch || '') === chn && y.key === x.key && y.T === x.T && y.dir === x.dir)) return true;   // already have it
    x.a = chName(x); chl.unshift(x); chSave();
    const got = Date.now() / 1000;
    if (x.T - 3 < got) {   // arrived after (or right at) its entry time: say so on screen too, and who was late
      x.sent1 = true; x.late = Math.round(got - x.T); x.got = got; chSave();
      const who = post ? (post >= x.T - 3 ? `the channel posted it at ${hms(post)}, ${Math.round(post - x.T) >= 0 ? Math.round(post - x.T) + ' s after' : 'right at'} its own entry time` : `the channel posted it at ${hms(post)} (${Math.round(x.T - post)} s ahead), but it reached this bot only at ${hms(got)}: keep the relay page open in its own window, not minimised`) : 'no post time';
      bc({ type: 'clate', x }); chShow(x, { late: true, who });
      chTg(`⏰ <b>LATE · ${esc(chn || 'Channel')}: ${x.dir > 0 ? '▲ CALL' : '▼ PUT'} ${esc(chLabel(x))}</b> for ${hms(x.T)}, arrived ${x.late} s ${x.late >= 0 ? 'after' : 'before'} the entry time. Skip it.\n<i>${esc(who)}.</i>`); return true; }
    bc({ type: 'cq', x }); chQueue(x);
    setTimeout(() => { const y = chl.find(z => z.id === x.id); if (y && !y.chkd && !y.sent1) { y.sent1 = true; chSave();
      chTg(`📥 <b>${esc(chn || 'Channel')}: ${x.dir > 0 ? '▲ CALL' : '▼ PUT'} ${esc(chLabel(x))}</b> · ${tfn(x.exp)} · enter at <b>${hms(x.T)}</b>\n👉 <b>Open ${esc(chLabel(x))} in Quotex now</b> (1m chart). I'll check it as soon as it loads and send ✅ PROCEED or ✖ SKIP.`); } }, 3000);
    return true;
  }
  // read the channel's public page t.me/s/NAME (needs the Telegram helper script 1.1)
  function chFetch(url) {
    return new Promise((res, rej) => {
      if (!document.documentElement || document.documentElement.dataset.otcsdTg !== '2') return rej(new Error('helper'));
      const id = ++tgReq; tgWait[id] = r => r.ok ? res(r.text) : rej(new Error(r.err || 'helper error'));
      setTimeout(() => { if (tgWait[id]) { delete tgWait[id]; rej(new Error('timeout')); } }, 30000);
      dispatchEvent(new CustomEvent('otcsd-tg-req', { detail: JSON.stringify({ id, url, method: 'GET' }) }));
    });
  }
  async function chRead() {
    if (!tgLead || !cfg.chOn) return;
    for (const name of chNames()) await chRead1(name).catch(e => { chStat[name] = 'Error: ' + e.message; });
  }
  async function chRead1(name) {
    let html;
    try { html = await chFetch('https://t.me/s/' + name); }
    catch (e) { chStat[name] = e.message === 'helper' ? 'the Telegram helper script 1.1 is not running here: open github.com/rishanrozairo-ux/Trading-Bots, install otc-signal-desk-telegram.user.js again (it replaces the old one), allow t.me if Tampermonkey asks, then reload this tab' : 'could not read the page: ' + e.message; return; }
    const doc = new DOMParser().parseFromString(html, 'text/html'), posts = [...doc.querySelectorAll('.tgme_widget_message[data-post]')];
    if (!posts.length) { chStat[name] = 'no posts found: check the name (the channel must be public)'; return; }
    const items = posts.map(el => { const tx = el.querySelector('.tgme_widget_message_text'), tm = el.querySelector('time[datetime]');
      return { id: +(el.dataset.post.split('/')[1] || 0), text: tx ? tx.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'") : '', post: tm ? Date.parse(tm.getAttribute('datetime')) / 1000 : 0 }; })
      .filter(x => x.id).sort((x, y) => x.id - y.id);
    const nowS = Date.now() / 1000, last = cfg.chLast[name], sn = chSeen[name] || (chSeen[name] = { posts: 0, sigs: 0 });
    for (const it of items) if (last == null ? nowS - it.post < 180 : it.id > last) { sn.posts++; if (chParse(it.text)) sn.sigs++; chIngest(it.text, it.post, 'ch', it.id, name); }
    cfg.chLast[name] = items[items.length - 1].id; put('cfg2', cfg);
    chStat[name] = `last post ${new Date(items[items.length - 1].post * 1000).toLocaleTimeString()} · read ${new Date().toLocaleTimeString()}` + (sn.posts ? ` · new posts ${sn.posts}, signals recognised ${sn.sigs}` : '');
  }
  setInterval(() => { chRead().catch(() => {}); }, 12000);
  function chStatus() {
    if (!cfg.tgTok || !cfg.tgChat) return 'Link your bot above first: confirmations come to your Telegram.';
    const f = o => o.n ? `${o.w}/${o.n} won (${pct(o.w / o.n)})` : 'no results yet';
    const line = (name, st) => { const S = chStats(name); return `${name || 'Forwarded'}: ${st ? st + ' · ' : ''}${S.sig} signals · all ${f(S.all)} · PROCEED ${f(S.ok)} · SKIP ${f(S.no)} · not checked ${f(S.un)}${S.avgPay ? ` · break-even ${pct(be(S.avgPay))}` : ''}` + (S.claimN ? ` · it posted WIN ${S.claimW}/${S.claimN} (${S.claimWd} without martingale), first trade agrees with Quotex prices ${S.claimTrue}/${S.claimN}` : '') + (glStatsTxt(get('chl', chl).filter(x => (x.ch || '') === (name || ''))) ? ' · ' + glStatsTxt(get('chl', chl).filter(x => (x.ch || '') === (name || ''))) : ''); };
    const names = chNames(), lines = [];
    if (!cfg.chOn) lines.push('Reading channel pages is off. Posts from the Channel relay page (or forwarded to your bot) are still checked.');
    else if (!names.length) lines.push('Enter one or more channel names.');
    else if (!tgLead) lines.push('Another Quotex window reads the channels.');
    for (const n of names) lines.push(line(n, cfg.chOn && tgLead ? chStat[n] || 'starting…' : ''));
    const other = [...new Set(get('chl', chl).map(x => x.ch || ''))].filter(n => !names.includes(n));
    for (const n of other) lines.push(line(n, ''));
    return lines.join('\n');
  }
  function tgStatus() {
    if (!cfg.tgTok) return 'Not set up.';
    if (tgErr === 'token') return 'Telegram refused the token. Check it and connect again.';
    if (tgErr === 'blocked') return "Quotex's page blocked the connection to Telegram. Install the Telegram helper script, then reload.";
    if (tgErr) return 'Telegram error: ' + tgErr;
    const nm = cfg.tgName ? '@' + cfg.tgName : 'your bot';
    if (!cfg.tgChat) return `Open ${nm} in Telegram and send /start to link your chat.`;
    return `Linked to ${nm}. ` + (tgLead ? 'This window talks to Telegram.' : 'Another Quotex window talks to Telegram.');
  }

  /* ---------------- manual mode: you pick the pair, press UP or DOWN, the bot checks it for the next 1m candle ---------------- */
  let manl = get('manl', []), man = null, manNote = '';
  const qNow = () => { const live = srvOff != null && offS.length && offS[offS.length - 1][0] > Date.now() - 20000; return Date.now() / 1000 + (live ? srvOff : 0); };
  const manSave = () => { manl = manl.slice(0, 500); put('manl', manl); };
  function manPress(dir) {
    const n = sel, a = n && A[n];
    if (!n) { manNote = `Open the pair's chart in Quotex (${BTN()}) first.`; return drawMan(); }
    if (!isLive(n)) { manNote = `${nice(n)} has no prices in this tab: open its chart here (${BTN()}) and press again.`; return drawMan(); }
    const now = qNow(), B = BT(), T = Math.ceil(now / B) * B, ex = LIVE() ? 300 : +cfg.manExp || 60;
    manNote = '';
    if (T - now < 3) { man = { id: 'man:' + n + ':' + T + ':' + dir, a: n, dir, T, exp: ex, late: true, lv: LIVE() ? 1 : undefined }; chBeep(man.id + ':late', 'no'); return drawMan(); }
    manStart(n, dir, T, ex, null);
    manCheck(); if (!man.frozen && man.kind !== 'wait') chBeep(man.id + ':first', man.kind); drawMan();
  }
  // 2.16.9: one Manual check, from your UP/DOWN press (src null) or from a Telegram channel signal (src = channel name)
  function manStart(n, dir, T, exp, src) { manNote = ''; man = { id: (LIVE() ? 'lv:' : 'man:') + n + ':' + T + ':' + dir, a: n, dir, T, exp, pay: payOf(n), at: qNow(), src, lv: LIVE() && !src ? 1 : undefined }; manCheck(); }
  // 2.22.0: with 'At candle close' chosen, the final answer waits for the candle before the trade to close (on the closed
  // candle's indicators), or 3 s after it if no price comes; Live mode keeps 5 s before
  const manFinalNow = a => { if (scS() !== 0 || LIVE()) return qNow() >= man.T - FINAL_S; const k = a.k[60]; return qNow() >= man.T + 3 || (qNow() >= man.T && k && k.length && k[k.length - 1].t >= man.T - 60); };
  const FINAL_S = 5;    // the final answer comes 5 s before the candle opens (10 s before 2.15.5)
  function manCheck() {   // checked again every second until 5 s before the candle opens: the answer can change, the final one beeps
    if (!man || man.late || man.frozen) return;
    const a = A[man.a]; if (!a) return;
    const r = chJudge(a, man.dir); let S0 = null; if (!r.wait) try { S0 = scoreOf(r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k), glTag(man.a, man.dir)); } catch (e) {}
    const low = !r.wait && r.ok && S0 && S0.pct < FIN(), kind = r.wait ? 'wait' : r.ok && !low ? 'ok' : 'no';   // 2.25.0: GO = checks pass and the score reaches your final level
    man.r = r; man.kind = kind; man.low = low ? S0.pct : null;
    if (manFinalNow(a)) {   // final: freeze the answer, record it and measure the result from the prices
      man.frozen = true; if (kind !== 'wait') chBeep(man.id + ':final', kind);
      const rec = { id: man.id, a: man.a, dir: man.dir, T: man.T, exp: man.exp, pay: man.pay, gl: glTag(man.a, man.dir), glv: (G0 => G0 && G0.out ? { out: G0.out, live: G0.live, sec: Math.floor(qNow() % 60), at: qNow() } : null)(glance(man.a)), src: man.src || null, lv: man.lv, v: 23, tm: scS(), ok: r.wait ? null : kind === 'ok', fin: FIN(), chk: r.wait ? [] : r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k) };
      manl.unshift(rec); manSave();
      if (!r.wait) try { const S1 = scoreOf(rec.chk, rec.gl); sayCall(rec.id, man.dir, S1 ? S1.pct : null, kind === 'ok' ? 'go' : 'no'); } catch (e) {}   // 2.22.1: Manual speaks the card's GO / NO GO
      chTrack[man.id] = { x: { id: man.id, T: man.T, exp: man.exp, dir: man.dir }, n: man.a, lastQ: a.px, man: true };
    }
  }
  // ===== 2.24.0 🔶 LIVE SCANNER (Live mode): the Double Rejection Bot inside the Desk. It reads Deriv's public price
  // feed for 25 live pairs (1m or 5m), finds double rejections with the bot's own code, says GET READY (voice) while a
  // strong set-up builds, then at the candle close checks the set-up again and runs the Desk's checks on that pair:
  // all pass = '<pair>, buy / sell' ('strong' at 94%+), else '<pair>, no trade'. Signals only: you place the trade.
  const LSC = (function () {
const DK=(function(){const cfg=Object.assign({ chOn: false, quiet: false, mode: 'bot', resHide: false, chAl: 'banner', chName: '', chLast: {}, chTz: {}, strat: 'tb', dTol: 0, dMin: 5, dStr: false, fTrend: 'sig', f3: true, pStep: 10, pStepP: {}, pTrend: 'sig', rStep: 0, rTol: 2, rTrend: true, rRsi: 'room', bExp: 15, bRev: false, tf: 15, exp: 15, del: 3, minS: 5, mtf: true, pay: 85, edge: false, snd: false, big: true, alw: 'window', dn: false, pre: 'desk', tgTok: '', tgName: '', tgChat: null, tgSig: true, tgPre: true, manExp: 60, stratBy: null, tgRes: true, minPay: 0, min: false, x: null, y: 80 },{bStep:0,rStep:0,mtf:false});
const SP=()=>60,SPg=()=>60,CP=()=>60,tfn=s=>s+'s',px=(a,v)=>String(v);
  const SN = { tb: 'Trend bounce', rn: 'Round-number rejection', pw: 'Long-wick pin bar', bs: 'Band + Stochastic reversal', dr: 'Double rejection at one line', fs: 'Fib pullback + SAR flip', pd: 'Pin bar + double rejection' };
  const ACT = () => ({ pw: ['pw'], dr: ['dr'], pd: ['pw', 'dr'], fs: ['fs'] })[cfg.strat] || ['tb'];   // round number, band + stochastic and their combinations were removed in 2.13
  function ema(a, p) { const k = 2 / (p + 1), o = [a[0]]; for (let i = 1; i < a.length; i++) o[i] = a[i] * k + o[i - 1] * (1 - k); return o; }
  function sma(a, p) { const o = []; let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= p) s -= a[i - p]; o[i] = i >= p - 1 ? s / p : NaN; } return o; }
  function rsi(c, p = 14) { const o = Array(c.length).fill(NaN); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0); if (i <= p) { g += u; l += w; if (i === p) { g /= p; l /= p; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } else { g = (g * (p - 1) + u) / p; l = (l * (p - 1) + w) / p; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } } return o; }
  function boll(c, p = 20, m = 2) { const mid = sma(c, p), u = [], lo = []; for (let i = 0; i < c.length; i++) { if (i < p - 1) { u[i] = lo[i] = NaN; continue; } let s = 0; for (let j = i - p + 1; j <= i; j++) s += (c[j] - mid[i]) ** 2; const sd = Math.sqrt(s / p); u[i] = mid[i] + m * sd; lo[i] = mid[i] - m * sd; } return { u, lo }; }
  function atr(h, l, c, p = 14) { const o = []; let a = 0; for (let i = 0; i < c.length; i++) { const tr = i ? Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])) : h[i] - l[i]; a = i < p ? (a * i + tr) / (i + 1) : (a * (p - 1) + tr) / p; o[i] = a; } return o; }
  const PIV = 3, LOOK = 120;   // swing = highest/lowest of 3 candles on each side, from the last 120 candles
  function calc(cs) {
    const t = cs.map(x => x.t), o = cs.map(x => x.o), h = cs.map(x => x.h), l = cs.map(x => x.l), c = cs.map(x => x.c), n = c.length;
    const e12 = ema(c, 12), e26 = ema(c, 26), macd = e12.map((v, i) => v - e26[i]), bb = boll(c);
    const piv = [];
    for (let j = PIV; j < n - PIV; j++) {
      let hi = true, lo = true;
      for (let k = j - PIV; k <= j + PIV; k++) { if (k === j) continue; if (h[k] >= h[j]) hi = false; if (l[k] <= l[j]) lo = false; }
      if (hi) piv.push({ j, p: h[j] }); if (lo) piv.push({ j, p: l[j] });
    }
    const raw = c.map((v, i) => { if (i < 4) return 50; let hh = -Infinity, ll = Infinity; for (let j = i - 4; j <= i; j++) { if (h[j] > hh) hh = h[j]; if (l[j] < ll) ll = l[j]; } return hh > ll ? 100 * (v - ll) / (hh - ll) : 50; });
    const sk = sma(raw, 3).map(v => isNaN(v) ? 50 : v), sdd = sma(sk, 3).map(v => isNaN(v) ? 50 : v);
    const sar = new Array(n).fill(NaN), sup = new Array(n).fill(true);         // Parabolic SAR 0.02 / 0.2
    if (n > 1) { let up = c[1] >= c[0], af = 0.02, ep = up ? h[0] : l[0], s0 = up ? l[0] : h[0]; sar[0] = s0; sup[0] = up;
      for (let i = 1; i < n; i++) { s0 += af * (ep - s0);
        if (up) { s0 = Math.min(s0, l[i - 1], l[Math.max(0, i - 2)]); if (l[i] < s0) { up = false; s0 = ep; ep = l[i]; af = 0.02; } else if (h[i] > ep) { ep = h[i]; af = Math.min(af + 0.02, 0.2); } }
        else { s0 = Math.max(s0, h[i - 1], h[Math.max(0, i - 2)]); if (h[i] > s0) { up = true; s0 = ep; ep = h[i]; af = 0.02; } else if (l[i] < ep) { ep = l[i]; af = Math.min(af + 0.02, 0.2); } }
        sar[i] = s0; sup[i] = up; } }
    return { sar, sup, sk, sdd, t, o, h, l, c, e20: ema(c, 20), e50: ema(c, 50), rsi: rsi(c), macd, sig: ema(macd, 9), bu: bb.u, bl: bb.lo, at: atr(h, l, c), piv };
  }
  function recalc(name, P) { const a = A[name]; if (a.k[P].length < 2) return; a.I[P] = calc(a.k[P]); if (SPS().includes(P)) backtest(a); }

  /* ---------------- the method ---------------- */
  // nearest swing level touched by the last two candles, on the signal's side, known by candle i
  function bounce(I, i, d) {
    const hi = Math.max(I.h[i], I.h[i - 1]), lo = Math.min(I.l[i], I.l[i - 1]), tol = 0.3 * I.at[i], c = I.c[i];
    let best = null;
    for (const v of I.piv) {
      if (v.j + PIV > i - 1 || v.j < i - LOOK) continue;                 // must be known before the touch
      const touch = d < 0 ? Math.abs(hi - v.p) <= tol && c < v.p : Math.abs(lo - v.p) <= tol && c > v.p;
      if (touch && (!best || Math.abs(c - v.p) < Math.abs(c - best))) best = v.p;
    }
    const body = Math.abs(I.c[i] - I.o[i]), uw = I.h[i] - Math.max(I.o[i], I.c[i]), lw = Math.min(I.o[i], I.c[i]) - I.l[i];
    const turn = d < 0 ? (I.c[i] < I.o[i] || uw >= body) : (I.c[i] > I.o[i] || lw >= body);
    return { ok: best != null && turn, lvl: best };
  }
  function checks(I, i, d) {
    const c = I.c[i], pb = (c - I.bl[i]) / ((I.bu[i] - I.bl[i]) || 1e-12), b = bounce(I, i, d), r = I.rsi[i];
    return {
      b, pb, r,
      C: [
        { k: d < 0 ? 'Downtrend (EMA 20 < 50)' : 'Uptrend (EMA 20 > 50)', ok: d < 0 ? c < I.e20[i] && I.e20[i] < I.e50[i] : c > I.e20[i] && I.e20[i] > I.e50[i] },
        { k: b.lvl != null ? (d < 0 ? 'Bounced off resistance ' : 'Bounced off support ') : (d < 0 ? 'At resistance' : 'At support'), lvl: b.lvl, ok: b.ok },
        { k: 'RSI ' + (isNaN(r) ? '--' : r.toFixed(1)), ok: d < 0 ? r < 50 && r > 20 : r > 50 && r < 80 },
        { k: 'MACD ' + (I.macd[i] < I.sig[i] ? 'below' : 'above') + ' signal', ok: d < 0 ? I.macd[i] < I.sig[i] : I.macd[i] > I.sig[i] },
        { k: 'Bollinger %B ' + (isFinite(pb) ? Math.round(pb * 100) + '%' : '--'), ok: d < 0 ? pb > 0 && pb < 0.5 : pb > 0.5 && pb < 1 }]
    };
  }
  // 1-minute trend at time tEnd (last 1-minute candle closed by then)
  function oneMin(a, tEnd, d) {
    const Q = CP(), q = tfn(Q), k = a.k[Q], I = a.I[Q];
    if (!I) return { ok: false, txt: q + ': no candles yet' };
    let m = k.length - 1; while (m >= 0 && k[m].t + Q > tEnd) m--;
    const need = Q === 300 ? N5 : 52; if (m < need - 1) return { ok: false, txt: `${q}: collecting ${Math.max(0, m + 1)}/${need}` };
    const ok = d < 0 ? I.c[m] < I.e20[m] && I.e20[m] < I.e50[m] : I.c[m] > I.e20[m] && I.e20[m] > I.e50[m];
    return { ok, txt: q + ' trend ' + (ok ? 'agrees' : 'does not agree') };
  }
  const STEPS = [10, 20, 50, 100, 200, 500, 1000];
  function stepOf(a, I, i) {
    const pt = Math.pow(10, -(a.dec || 5));
    const man = +cfg.bStep || +cfg.rStep;   // 2.16.3: the points you pick on the dashboard, in every mode (Bot only before)
    if (man) return { st: man * pt, pt };
    for (const n of STEPS) if (n * pt >= 2 * I.at[i]) return { st: n * pt, pt };
    return { st: 1000 * pt, pt };
  }
  function judgeRN(a, i, I0) {
    const I = I0 || a.I[SP()], o = I.o[i], h = I.h[i], l = I.l[i], c = I.c[i], rg = h - l;
    const body = Math.abs(c - o), top = Math.max(o, c), bot = Math.min(o, c), uw = h - top, lw = bot - l;
    const { st, pt } = stepOf(a, I, i), tol = Math.max(pt, st * 0.05);
    let J = null;
    for (const d of (FD ? [FD] : [-1, 1])) {
      const wick = d < 0 ? uw : lw, other = d < 0 ? lw : uw;
      const shape = rg > 0 && wick >= body && wick >= 0.4 * rg && other <= 0.3 * rg;
      // the wick TIP must sit on a round line (within cfg.rTol points); body stays on the near side of the line
      const tip = d < 0 ? h : l, L = Math.round(tip / st) * st, tt = Math.max(Math.max(1, +cfg.rTol || 2) * pt, 0.12 * (I.at[i] || 0)) + 1e-12;   // 2.16.3: or 12% of a normal candle
      const onLine = Math.abs(tip - L) <= tt && (d < 0 ? top <= L + tt && c <= L : bot >= L - tt && c >= L);
      const push = d < 0 ? c > I.c[i - 3] || I.h[i] > Math.max(I.h[i - 1], I.h[i - 2], I.h[i - 3]) : c < I.c[i - 3] || I.l[i] < Math.min(I.l[i - 1], I.l[i - 2], I.l[i - 3]);
      const trend = d < 0 ? I.e20[i] < I.e50[i] : I.e20[i] > I.e50[i];
      const ratio = body > 0 ? wick / body : 99, rs = I.rsi[i], rsOff = cfg.rRsi === 'off';
      const rsOk = rsOff || (cfg.rRsi === 'turn' ? (d < 0 ? rs >= 55 : rs <= 45) : (d < 0 ? rs > 30 : rs < 70));
      const C = [
        { k: (d < 0 ? 'Upper' : 'Lower') + ' wick ' + (body > 0 ? ratio.toFixed(1) + '× body' : 'on a doji'), ok: shape },
        { k: 'Wick tip on round line ' + px(a, L) + (onLine ? '' : ` (tip ${px(a, tip)}, off by ${Math.round(Math.abs(tip - L) / pt)} pts)`) + ` · lines every ${px(a, st)}, allow ±${Math.round(tt / pt)} pts`, ok: onLine },
        { k: d < 0 ? 'Price pushed up into it' : 'Price dipped into it', ok: push },
        { k: d < 0 ? 'Downtrend (EMA 20 < 50)' : 'Uptrend (EMA 20 > 50)', ok: trend || !cfg.rTrend, opt: !cfg.rTrend },
        { k: 'RSI ' + (isNaN(rs) ? '--' : rs.toFixed(1)) + (rsOff ? '' : cfg.rRsi === 'turn' ? (d < 0 ? ' (needs ≥ 55)' : ' (needs ≤ 45)') : (d < 0 ? ' (needs > 30)' : ' (needs < 70)')), ok: rsOk, opt: rsOff }];
      const n = C.filter(x => x.ok).length;
      const X = { d, C, n, L, ratio, sc: shape && ratio >= 2 ? 5 : 4, ok: shape && onLine && push && (trend || !cfg.rTrend) && rsOk, rs };
      if (!J || X.ok > J.ok || (X.ok === J.ok && n > J.n)) J = X;
    }
    J.m = cfg.mtf ? oneMin(a, I.t[i] + SP(), J.d) : { ok: true, txt: tfn(CP()) + ' check off' };
    J.base = J.ok && J.m.ok;
    J.sig = J.base && J.sc >= cfg.minS;
    J.why = `Price ${J.d < 0 ? 'rose into' : 'fell into'} the round line ${px(a, J.L)} and was rejected: ${J.d < 0 ? 'upper' : 'lower'} wick ${J.ratio >= 99 ? 'on a doji' : J.ratio.toFixed(1) + '× the body'}, closed at ${px(a, c)}. ` +
      (cfg.rTrend ? (J.d < 0 ? 'Downtrend (EMA 20 below EMA 50). ' : 'Uptrend (EMA 20 above EMA 50). ') : '') + (cfg.rRsi !== 'off' && !isNaN(J.rs) ? `RSI ${J.rs.toFixed(1)}. ` : '') + J.m.txt + '.';
    return J;
  }
  // 2.15.8 Bot rule for the long-wick pin bar and double rejection: the rejection must be AT a round line (the wick reaches
  // the line, the body closes back on the trade's side) and the main trend (5m EMA 20/50) must point the signal's way,
  // i.e. a short pullback to a round line, then back with the trend.
  function botLine(a, I, i, d, js) {
    const { st, pt } = stepOf(a, I, i), tol = Math.max(1, +cfg.rTol || 2) * pt + 1e-12, auto = !+cfg.bStep && !+cfg.rStep;
    const touch = j => { const o = I.o[j], c = I.c[j], top = Math.max(o, c), bot = Math.min(o, c);
      if (d > 0) { const L = Math.ceil((I.l[j] - tol) / st) * st; return { ok: L <= bot + tol, L }; }
      const L = Math.floor((I.h[j] + tol) / st) * st; return { ok: L >= top - tol, L }; };
    let ok, L;
    if (js.length === 1) ({ ok, L } = touch(js[0]));
    else { const t1 = touch(js[0]), t2 = touch(js[1]); L = t2.L; ok = t1.ok && t2.ok && Math.abs(t1.L - t2.L) < st / 2; }
    return { k: `At a round line ${px(a, L)} (lines every ${Math.round(st / pt)} pts${auto ? ', auto: set the points on the dashboard' : ''}): ${ok ? (d > 0 ? 'the wick touched it, closed above' : 'the wick touched it, closed below') : 'not touched'}`, ok, L };
  }
  // 2.16.5 Market filter for the bot's quick reversals (pin bar, double rejection):
  //   'range' (default): take them only in a ranging market, judged from ATR on the 1m candles: volatility not expanding
  //     (ATR at most 1.1x its last-hour average), price boxed in (last 30 candles span at most 10 normal candles) and
  //     going nowhere (net move over 30 candles at most 3 normal candles). No trend needed: the rejection sets the side.
  //   'trend': the 5m trend must agree (2.15.8 to 2.16.4).   'off': no market filter.
  function botMarket(a, I, i, d) {
    const mk = cfg.mkt || 'range';
    if (mk === 'trend') return botTrend(a, I, i, d);
    if (mk === 'off') return { ok: true, txt: 'Market filter off' };
    if (i < 62) return { ok: false, txt: 'Ranging market: collecting candles' };
    let s = 0; for (let j = i - 61; j < i - 1; j++) s += I.at[j]; const avg = s / 60, at = I.at[i - 1];   // up to the candle before the signal candle (its own wick would lift ATR)
    let hi = -Infinity, lo = Infinity; for (let j = i - 30; j < i; j++) { hi = Math.max(hi, I.h[j]); lo = Math.min(lo, I.l[j]); }
    const xA = at / avg, box = (hi - lo) / avg, net = Math.abs(I.c[i - 1] - I.c[i - 31]) / avg;
    const ok1 = xA <= 1.1, ok2 = box <= 10, ok3 = net <= 3, ok = ok1 && ok2 && ok3;
    const why = [!ok1 ? 'volatility rising' : '', !ok2 ? 'price not boxed in' : '', !ok3 ? 'price travelling (trend)' : ''].filter(Boolean).join(', ');
    return { ok, txt: `Ranging market ${ok ? 'agrees' : 'NO (' + why + ')'}: ATR ${xA.toFixed(1)}× its 1h average (≤1.1) · last 30 candles span ${box.toFixed(1)} normal candles (≤10) · net move ${net.toFixed(1)} (≤3)` };
  }
  function botTrend(a, I, i, d) {
    const m = oneMin(a, I.t[i] + SP(), d), q = tfn(CP());
    return /collecting|no candles/.test(m.txt) ? { ok: false, txt: m.txt } : { ok: m.ok, txt: `Main trend (${q}) ${m.ok ? 'agrees: ' + (d > 0 ? 'up' : 'down') : 'is not ' + (d > 0 ? 'up' : 'down') + ` (${d > 0 ? 'BUY' : 'SELL'} needs it)`}` };
  }
  // pin bar whose wick crosses at least two round lines: upper wick = SELL, lower wick = BUY (any colour)
  function judgePW(a, i, I) {
    const o = I.o[i], h = I.h[i], l = I.l[i], c = I.c[i], rg = h - l, body = Math.abs(c - o), top = Math.max(o, c), bot = Math.min(o, c), uw = h - top, lw = bot - l;
    // 2.15.2: long-wick pin bar, the same at any chart zoom (was: wick crossing 2 chart lines). The wick must be at
    // least 2x a normal candle (ATR 14 before it); strong at 3x, or a wick 3x the body.
    // 2.15.9: the wick must cover at least 2 round lines (at the points you set on the Bot dashboard) and the candle closes
    // beyond the nearest line (above it for BUY, below it for SELL); strong with 3 lines or a wick 3x the body
    const at = I.at[i - 1] || I.at[i], { st, pt } = stepOf(a, I, i), tol = Math.max(1, +cfg.rTol || 2) * pt + 1e-12;
    let J = null;
    for (const d of (FD ? [FD] : [-1, 1])) {
      const wick = d < 0 ? uw : lw, other = d < 0 ? lw : uw, ratio = body > 0 ? wick / body : 99, x = at ? wick / at : 0;
      const shape = rg > 0 && wick >= 2 * body && wick >= 0.6 * rg && other <= 0.25 * rg;
      const lo = d > 0 ? l : top, hi = d > 0 ? bot : h, first = Math.ceil((lo - tol) / st), last = Math.floor((hi + tol) / st), nl = Math.max(0, last - first + 1);
      const Ln = (d > 0 ? last : first) * st, past = nl > 0 && (d > 0 ? c >= Ln - tol : c <= Ln + tol);
      const C = [
        { k: 'Pin bar: ' + (d < 0 ? 'upper' : 'lower') + ' wick ' + (body > 0 ? ratio.toFixed(1) + '× body' : 'on a doji') + ', ' + Math.round(rg ? wick / rg * 100 : 0) + '% of the candle', ok: shape },
        { k: `Wick covers ${nl} round line${nl === 1 ? '' : 's'} (every ${Math.round(st / pt)} pts${!+cfg.bStep && !+cfg.rStep ? ', auto: set the points on the dashboard' : ''}), needs 2`, ok: nl >= 2 },
        { k: nl ? `Closed ${d > 0 ? 'above' : 'below'} the nearest line ${px(a, Ln)}` : 'Close beyond the nearest line: no line', ok: past }];
      const X = { d, C, n: C.filter(x => x.ok).length, x, nl, Ln, ratio, sc: nl >= 3 || ratio >= 3 ? 5 : 4, ok: shape && nl >= 2 && past };
      if (!J || X.ok > J.ok || (X.ok === J.ok && X.n > J.n)) J = X;
    }
    // 2.15.8: the wick touches a round line and the main trend agrees (a pullback in the trend), not a counter-trend pin
    if (cfg.pTrend !== 'old') J.m = botMarket(a, I, i, J.d);   // 2.16.5: market filter (range by default)
    else if (cfg.pTrend === 'off') J.m = { ok: true, txt: 'Opposite-trend check off' };
    else if (cfg.pTrend === 'htf') { const m = oneMin(a, I.t[i] + SP(), -J.d), q = tfn(CP()); J.m = /collecting|no candles/.test(m.txt) ? m : { ok: m.ok, txt: `${q} trend ${m.ok ? 'is ' + (J.d < 0 ? 'up' : 'down') + ' (opposite, as needed)' : 'is not ' + (J.d < 0 ? 'up' : 'down') + ` (${J.d < 0 ? 'SELL' : 'BUY'} needs a ${J.d < 0 ? 'rising' : 'falling'} trend)`}` }; }
    else { const up = I.e20[i - 1] > I.e50[i - 1]; const ok = J.d < 0 ? up : !up; J.m = { ok, txt: `Trend before the pin: ${up ? 'up' : 'down'} (EMA 20 ${up ? '>' : '<'} 50) · ${J.d < 0 ? 'SELL needs up' : 'BUY needs down'}` }; }
    J.base = J.ok && J.m.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];
    J.why = `${J.d < 0 ? 'Pin bar with a long upper wick' : 'Pin bar with a long lower wick'} (${J.ratio >= 99 ? 'doji body' : J.ratio.toFixed(1) + '× the body'}), the wick across ${J.nl} round lines; closed at ${px(a, c)}, ${J.d > 0 ? 'above' : 'below'} the line ${px(a, J.Ln)}. ${J.m.txt}.`;
    return J;
  }
  // double rejection: a short trend, then two rejection candles (any colour) whose wick tips or body edges sit on one line
  function judgeDR(a, i, I) {
    const pt = Math.pow(10, -(a.dec || 5)), at = I.at[i] || I.at[i - 1] || 0, tol = cfg.dTol ? cfg.dTol * pt : Math.max(2 * pt, 0.12 * at), N = Math.max(3, +cfg.dMin || 5);
    // a pin (long wick toward the line) or a hammer (small body at the line, long wick away from it)
    const rej = (j, d) => { const o = I.o[j], h = I.h[j], l = I.l[j], c = I.c[j], rg = h - l, body = Math.abs(c - o), top = Math.max(o, c), bot = Math.min(o, c), wick = d < 0 ? h - top : bot - l, tail = d < 0 ? bot - l : h - top;
      const pin = rg > 0 && wick >= body && wick >= 0.4 * rg, ham = !pin && rg > 0 && body <= 0.35 * rg && tail >= 2 * body && tail >= 0.5 * rg;
      const f = (w, nm) => nm + ' ' + (body > 0 ? (w / body).toFixed(1) + '× body' : 'on a doji') + ', ' + Math.round(rg ? w / rg * 100 : 0) + '% of the candle';
      return { ok: pin || ham, pin, strong: rg > 0 && wick >= 2 * body && wick > 0.5 * rg, tip: d < 0 ? h : l, edge: d < 0 ? top : bot,
        txt: pin ? 'pin bar, ' + f(wick, d < 0 ? 'upper wick' : 'lower wick') : ham ? 'hammer, body at the ' + (d < 0 ? 'top' : 'bottom') + ', ' + f(tail, d < 0 ? 'lower wick' : 'upper wick') : 'no rejection: ' + f(wick, d < 0 ? 'upper wick' : 'lower wick') }; };
    let J = null;
    for (const d of (FD ? [FD] : [-1, 1])) {
      const r1 = rej(i - 1, d), r2 = rej(i, d), P = [[r1.tip, r2.tip, 'wick tips'], [r1.edge, r2.edge, 'body edges'], [r1.tip, r2.edge, 'wick tip and body edge'], [r1.edge, r2.tip, 'body edge and wick tip']];
      const al = P.map(p => ({ p, gap: Math.abs(p[0] - p[1]) })).sort((x, y) => x.gap - y.gap)[0], same = al.gap <= tol + pt * 0.01;
      const L = d < 0 ? Math.max(r1.tip, r2.tip) : Math.min(r1.tip, r2.tip);            // the line that was rejected
      let tr = null;
      for (let k = N; k <= 12 && i - 1 - k >= 0; k++) {
        let lo = Infinity, hi = -Infinity; for (let j = i - 1 - k; j <= i - 2; j++) { lo = Math.min(lo, I.l[j]); hi = Math.max(hi, I.h[j]); }
        const move = d < 0 ? L - lo : hi - L, edgeOk = d < 0 ? hi <= L + tol : lo >= L - tol, net = (I.c[i - 2] - I.o[i - 1 - k]) * -d;
        if (move >= 1.5 * at && edgeOk && net >= 0.8 * at) { tr = { k, move }; break; }
      }
      const C = [
        { k: `Short ${d < 0 ? 'uptrend' : 'downtrend'} into the line: ` + (tr ? `${(tr.move / at).toFixed(1)} ATR over ${tr.k} candles` : `not found (${N} to 12 candles moving 1.5 ATR, with the line at the ${d < 0 ? 'top' : 'bottom'})`), ok: !!tr },
        { k: '1st rejection candle: ' + r1.txt, ok: r1.ok },
        { k: '2nd rejection candle: ' + r2.txt, ok: r2.ok },
        { k: 'At least one of them is a pin bar', ok: r1.pin || r2.pin },
        { k: `Same line: ${al.p[2]} ${px(a, al.p[0])} and ${px(a, al.p[1])}, ${Math.round(al.gap / pt)} pts apart (allowed ${Math.round(tol / pt)})`, ok: same }];
      const n = C.filter(x => x.ok).length, X = { d, C, n, L, lv: (al.p[0] + al.p[1]) / 2, sc: r1.strong || r2.strong ? 5 : 4, ok: !!tr && r1.ok && r2.ok && (r1.pin || r2.pin) && same };
      if (!J || X.ok > J.ok || (X.ok === J.ok && n > J.n)) J = X;
    }
    // 2.16.2: the rejection level itself (the matching wick tips / body edges) must be ON a round line, not just cross one
    { const { st, pt } = stepOf(a, I, i), R0 = Math.round(J.lv / st) * st, tl = Math.max(2 * pt, 0.12 * at) + pt * 0.01, off = Math.abs(J.lv - R0), ok = off <= tl,
        auto = !+cfg.bStep && !+cfg.rStep;
      J.bl = { k: `Rejection on a round line: ${px(a, J.lv)} vs line ${px(a, R0)} (every ${Math.round(st / pt)} pts${auto ? ', auto: set the points on the dashboard' : ''}), ${Math.round(off / pt)} pts off, allowed ${Math.round(tl / pt)}`, ok, L: R0 }; }
    J.C.push(J.bl); J.m = botMarket(a, I, i, J.d);
    J.base = J.ok && J.bl.ok && J.m.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];   // strong = a wick at least 2x the body and over half the candle
    J.why = `After a short ${J.d < 0 ? 'rise' : 'fall'}, two candles in a row were rejected at ${px(a, J.L)} (${J.d < 0 ? 'upper' : 'lower'} wicks, any colour, on the same line${J.bl.ok ? ', the round line ' + px(a, J.bl.L) : ''}). ${J.m.txt}. Next candle: ${J.d < 0 ? 'SELL' : 'BUY'}.`;
    return J;
  }
  // Fibonacci pullback in a trend, entered when Parabolic SAR flips back to the trend's side
  function judgeFS(a, i, I) {
    const pt = Math.pow(10, -(a.dec || 5)), at = I.at[i] || 0, tol = Math.max(2 * pt, 0.15 * at), FIB = [0.382, 0.5, 0.618, 0.786];
    let J = null;
    for (const d of (FD ? [FD] : [1, -1])) {
      const fl = j => d > 0 ? I.sup[j] && !I.sup[j - 1] : !I.sup[j] && I.sup[j - 1], flip = (fl(i) || fl(i - 1)) && (d > 0 ? I.sup[i] : !I.sup[i]), flipAgo = fl(i) ? 0 : 1;
      // the leg: BUY = swing low then swing high (before the pullback); SELL = swing high then swing low
      let p = i, pv = d > 0 ? Infinity : -Infinity;                         // pullback extreme in the last 5 candles
      for (let j = i - 4; j <= i; j++) if (d > 0 ? I.l[j] < pv : I.h[j] > pv) { pv = d > 0 ? I.l[j] : I.h[j]; p = j; }
      let e = -1, ev = d > 0 ? -Infinity : Infinity;                        // leg end (the high for BUY) before the pullback extreme
      for (let j = Math.max(0, i - 60); j < p; j++) if (d > 0 ? I.h[j] > ev : I.l[j] < ev) { ev = d > 0 ? I.h[j] : I.l[j]; e = j; }
      let s = -1, sv = d > 0 ? Infinity : -Infinity;                        // leg start (the low for BUY) before the leg end
      for (let j = Math.max(0, i - 60); j < e; j++) if (d > 0 ? I.l[j] < sv : I.h[j] > sv) { sv = d > 0 ? I.l[j] : I.h[j]; s = j; }
      const leg = Math.abs(ev - sv), legOk = s >= 0 && e > s && leg >= 3 * at;
      const ret = legOk ? (d > 0 ? (ev - pv) / leg : (pv - ev) / leg) : NaN;
      let lv = null; if (legOk && ret >= 0.35 && ret <= 0.8) for (const f of FIB) { const L = d > 0 ? ev - f * leg : ev + f * leg; if (!lv || Math.abs(pv - L) < Math.abs(pv - lv.L)) lv = { f, L }; }   // in the 38-79% zone
      let tr, trTxt;
      if (cfg.fTrend === 'off') { tr = true; trTxt = 'Trend filter off'; }
      else if (cfg.fTrend === 'htf') { const m = oneMin(a, I.t[i] + SP(), d); tr = m.ok; trTxt = m.txt; }
      else { const up = I.c[i] > I.e50[i] && I.e50[i] > I.e50[i - 10], dn = I.c[i] < I.e50[i] && I.e50[i] < I.e50[i - 10]; tr = d > 0 ? up : dn;
        trTxt = `Trend: price ${I.c[i] > I.e50[i] ? 'above' : 'below'} EMA 50, EMA 50 ${I.e50[i] > I.e50[i - 10] ? 'rising' : 'falling'} (${d > 0 ? 'BUY needs above + rising' : 'SELL needs below + falling'})`; }
      const r = I.rsi[i], rEx = d > 0 ? Math.min(...I.rsi.slice(i - 7, i + 1)) : Math.max(...I.rsi.slice(i - 7, i + 1));
      const rsOk = d > 0 ? rEx <= 45 && r > I.rsi[i - 1] && r < 65 : rEx >= 55 && r < I.rsi[i - 1] && r > 35;
      const tol0 = tol, body = Math.abs(I.c[i] - I.o[i]), calm = body <= 1.5 * at;
      const col = j => Math.sign(I.c[j] - I.o[j]), three = col(i) === d && col(i - 1) === d && col(i - 2) === d;
      const C = [
        { k: legOk ? `${d > 0 ? 'Up' : 'Down'}-leg ${(leg / at).toFixed(1)} ATR, pulled back ${isNaN(ret) ? '--' : Math.round(ret * 100)}%` : `No ${d > 0 ? 'up' : 'down'}-leg of 4 ATR in the last 60 candles`, ok: legOk },
        { k: lv ? `Pullback reached the Fibonacci zone (${Math.round(ret * 100)}%, nearest level ${(lv.f * 100).toFixed(1)}% at ${px(a, lv.L)})` : `Pullback ${isNaN(ret) ? '--' : Math.round(ret * 100) + '%'}: not in the Fibonacci zone (38 to 79% of the leg)`, ok: !!lv },
        { k: flip ? `Parabolic SAR flipped ${d > 0 ? 'below' : 'above'} the price ${flipAgo ? 'on the previous candle' : 'on this candle'}` : `No SAR flip in the last 2 candles (SAR ${I.sup[i] ? 'below' : 'above'} the price)`, ok: flip },
        { k: trTxt, ok: tr, opt: cfg.fTrend === 'off' },
        { k: `RSI ${isNaN(r) ? '--' : r.toFixed(0)}, ${d > 0 ? 'low' : 'high'} ${isNaN(rEx) ? '--' : rEx.toFixed(0)} in 8 candles (${d > 0 ? 'needs a dip to 45, rising, below 65' : 'needs a rise to 55, falling, above 35'})`, ok: rsOk },
        { k: `Flip candle body ${at ? (body / at).toFixed(1) : '--'} ATR (spike if over 1.5)`, ok: calm },
        { k: three ? `3rd ${d > 0 ? 'green' : 'red'} candle in a row` + (cfg.f3 === false ? ' (allowed)' : ' (skipped)') : 'Not the 3rd same-colour candle in a row', ok: !three || cfg.f3 === false, opt: cfg.f3 === false }];
      const n = C.filter(x => x.ok).length, X = { d, C, n, L: lv && lv.L, sc: lv && ret >= 0.5 && ret <= 0.66 && fl(i) ? 5 : 4, ok: C.every(x => x.ok) };   // strong: golden zone (50-66%) and SAR flipped on this candle
      if (!J || X.ok > J.ok || (X.ok === J.ok && n > J.n)) J = X;
    }
    J.m = { ok: true, txt: cfg.fTrend === 'htf' ? 'higher timeframe checked above' : 'no higher-timeframe check' };
    J.base = J.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];
    J.why = `${J.d > 0 ? 'Uptrend pullback' : 'Downtrend rally'} to a Fibonacci level${J.L != null ? ' (' + px(a, J.L) + ')' : ''}, then Parabolic SAR flipped back ${J.d > 0 ? 'below' : 'above'} the price. Next candle: ${J.d > 0 ? 'BUY' : 'SELL'}.`;
    return J;
  }
  function judgeBS(a, i, I) {
    let J = null;
    const o = I.o[i], h = I.h[i], l = I.l[i], c = I.c[i], body = Math.abs(c - o), at = I.at[i];
    const bw = I.bu[i] - I.bl[i], bw5 = I.bu[i - 5] - I.bl[i - 5], { st, pt } = stepOf(a, I, i), tol = Math.max(pt, st * 0.05);
    for (const d of (FD ? [FD] : [-1, 1])) {
      const pk = j => d < 0 ? I.h[j] > I.bu[j] && I.c[j] <= I.bu[j] : I.l[j] < I.bl[j] && I.c[j] >= I.bl[j];
      const pj = pk(i) ? i : pk(i - 1) && (d < 0 ? I.c[i] <= I.c[i - 1] : I.c[i] >= I.c[i - 1]) ? i - 1 : -1, poke = pj >= 0, q = poke ? pj : i;   // poke now, or one candle ago and not continuing
      const qo = I.o[q], qc = I.c[q], qh = I.h[q], ql = I.l[q], qb = Math.abs(qc - qo);
      const wick = d < 0 ? qh - Math.max(qo, qc) : Math.min(qo, qc) - ql, wk = wick > 0 && wick >= 0.5 * qb;
      const k0 = I.sk[i], k1 = I.sk[i - 1], d0 = I.sdd[i];
      const ext = Math.max(...[i - 2, i - 1, i].map(j => d < 0 ? Math.max(I.sk[j], I.sdd[j]) : -Math.min(I.sk[j], I.sdd[j])));
      const stoch = d < 0 ? ext >= 80 && k0 < d0 && k0 < k1 : ext >= -20 && k0 > d0 && k0 > k1;
      const tip = d < 0 ? qh : ql;
      let lvl = null;
      for (const v of I.piv) { if (v.j + PIV > q - 1 || v.j < q - LOOK) continue; if (Math.abs(tip - v.p) <= 0.3 * at && (d < 0 ? v.p >= I.h[v.j] : v.p <= I.l[v.j])) { lvl = v.p; break; } }
      const L = Math.round(tip / st) * st, onRound = Math.abs(tip - L) <= tol || (d < 0 ? L <= qh && L >= Math.max(qo, qc) : L >= ql && L <= Math.min(qo, qc));
      const level = lvl != null || onRound;
      const slope = (I.e50[i] - I.e50[i - 10]) * -d;            // EMA 50 move against the trade
      const calm = bw5 > 0 && bw / bw5 < 1.5 && slope < at;
      const C = [
        { k: (d < 0 ? 'Poked above upper band, closed back' : 'Poked below lower band, closed back') + (pj === i - 1 ? ' (previous candle)' : ''), ok: poke },
        { k: 'Rejection wick ' + (qb > 0 ? (wick / qb).toFixed(1) + '× body' : 'on a doji'), ok: wk },
        { k: `Stochastic ${k0.toFixed(0)}/${d0.toFixed(0)} ` + (d < 0 ? 'turning down from 80+' : 'turning up from 20-'), ok: stoch },
        { k: 'At a level ' + (lvl != null ? px(a, lvl) : onRound ? px(a, L) + ' (round)' : ''), ok: level },
        { k: 'Not a runaway (bands ' + (bw5 > 0 ? (bw / bw5).toFixed(1) : '--') + '×, EMA 50 ' + (at > 0 ? (slope / at).toFixed(1) : '--') + ' ATR)', ok: calm }];
      const sc = C.filter(x => x.ok).length, X = { d, C, sc, ok: poke && stoch && calm && sc >= 4, k0 };
      if (!J || X.ok > J.ok || (X.ok === J.ok && sc > J.sc)) J = X;
    }
    J.m = { ok: true, txt: 'no higher-timeframe check' };
    J.base = J.ok; J.sig = J.base && J.sc >= cfg.minS; J.rs = I.rsi[i];
    const setupD = J.d;
    J.why = `Price ${J.d < 0 ? 'poked above the upper' : 'poked below the lower'} Bollinger band and closed back inside. Stochastic ${J.d < 0 ? 'turned down from above 80' : 'turned up from below 20'}. ` +
      J.C.filter((x, k) => k === 1 || k === 3).map(x => (x.ok ? '' : 'Not: ') + x.k.trim()).join('. ') + '.';
    if (cfg.bRev) {          // reverse mode: same setup, opposite trade
      J.d = -setupD; J.rev = true;
      J.m = { ok: true, txt: `REVERSE mode: setup says ${setupD < 0 ? 'SELL' : 'BUY'}, signal is ${J.d < 0 ? 'SELL' : 'BUY'}` };
      J.why = `REVERSE mode: the setup says ${setupD < 0 ? 'SELL' : 'BUY'}, this signal trades ${J.d < 0 ? 'SELL' : 'BUY'}. ` + J.why;
    }
    return J;
  }
  let FD = 0;   // when set, judge only this setup direction (used to explain a get-ready that failed)
  function judge(a, i, g, I0) {
    const I = I0 || a.I[SPg(g)]; if (!I || i < 55 || i >= I.c.length) return null;
    if (g === 'rn') return judgeRN(a, i, I);
    if (g === 'pw') return judgePW(a, i, I);
    if (g === 'dr') return judgeDR(a, i, I);
    if (g === 'fs') return judgeFS(a, i, I);
    if (g === 'bs') return judgeBS(a, i, I);
    let J = null;
    for (const d of (FD ? [FD] : [1, -1])) { const X = checks(I, i, d), sc = X.C.filter(x => x.ok).length; if (!J || sc > J.sc || (sc === J.sc && X.C[0].ok)) J = Object.assign({ d, sc }, X); }
    const tEnd = I.t[i] + SP();
    J.m = cfg.mtf ? oneMin(a, tEnd, J.d) : { ok: true, txt: tfn(CP()) + ' check off' };
    J.base = J.C[0].ok && J.C[1].ok && J.sc >= 4 && J.m.ok;      // counted in the results
    J.sig = J.base && J.sc >= cfg.minS;                            // shown as a signal
    J.why = (J.d < 0 ? 'Price is below EMA 20 and EMA 20 is below EMA 50: a downtrend. ' : 'Price is above EMA 20 and EMA 20 is above EMA 50: an uptrend. ') +
      (J.b.lvl != null ? `Price touched ${J.d < 0 ? 'resistance' : 'support'} ${px(a, J.b.lvl)} and turned ${J.d < 0 ? 'down' : 'up'}. ` : '') +
      `RSI ${isNaN(J.r) ? '--' : J.r.toFixed(1)}, MACD ${J.C[3].ok ? (J.d < 0 ? 'below' : 'above') : (J.d < 0 ? 'above' : 'below')} signal, %B ${isFinite(J.pb) ? Math.round(J.pb * 100) : '--'}%. ${J.m.txt}.`;
    return J;
  }

  function glSW(a, i, I) {
    let J = { ok: false };
    for (const d of (FD ? [FD] : [1, -1])) { const b = bounce(I, i, d); if (b.ok) { const o = I.o[i], c = I.c[i], body = Math.abs(c - o), wk = d > 0 ? Math.min(o, c) - I.l[i] : I.h[i] - Math.max(o, c);
      J = { d, ok: true, L: b.lvl, sc: wk >= body ? 5 : 4 }; break; } }
    return J;
  }
return{calc,glSW,judgeRN,judgeDR,stepOf,setFD:v=>{FD=v}}})();


// The setup on candle i of 5m candles k (as the Desk's 💎 banner): a swing-level touch and a round-number rejection,
// both turning the same way, with the swing level on the round line (gap at most 15% of the round step or 0.3 ATR).
function setupAt(k,dec){const I=DK.calc(k),i=k.length-1,a={dec,I:{60:I},k:{60:k},J:{},f:{}};let sw=null,rn=null;
 for(const d of[1,-1]){DK.setFD(d);try{const J=DK.glSW(a,i,I);if(J&&J.ok&&!sw)sw={d,L:J.L}}catch(e){}try{const J=DK.judgeRN(a,i,I);if(J&&J.C&&J.C[0].ok&&J.C[1].ok&&!rn)rn={d,L:J.L}}catch(e){}DK.setFD(0)}
 const out={sw,rn,hit:null,dr:null};
 // double rejection: two candles rejected at the same (nearest) line → reversal. Colours: PUT green→red, CALL red→green.
 for(const d of[-1,1]){DK.setFD(d);try{const J=DK.judgeDR(a,i,I);if(J&&J.ok&&!out.dr){const G1=k[i-1].c>k[i-1].o,R1=k[i-1].c<k[i-1].o,G2=k[i].c>k[i].o,R2=k[i].c<k[i].o,{st,pt}=DK.stepOf(a,I,i),at=I.at[i]||0;
   {const dd=J.d||d;out.dr={d:dd,L:J.L,pb:pinShape(k[i],dd)?1:0,dj:dojiShape(k[i])?1:0,ih:invShape(k[i],dd)?1:0,en:engShape(k[i-1],k[i],dd)?1:0,on:Math.abs(J.lv-Math.round(J.lv/st)*st)<=Math.max(2*pt,.12*at)+pt*.01,col:(J.d||d)<0?G1&&R2:R1&&G2,cs:(G1?'green':R1?'red':'doji')+' → '+(G2?'green':R2?'red':'doji')}}}}catch(e){}DK.setFD(0)}
 if(sw&&rn&&sw.d===rn.d&&sw.L!=null&&rn.L!=null){const{st}=DK.stepOf(a,I,i),at=I.at[i]||I.at[i-1]||0,gap=Math.abs(sw.L-rn.L);
  if(gap<=Math.max(st*.15,.3*at))out.hit={d:sw.d,L:rn.L,S:sw.L,gap}}
 // STRONG: the double rejection happens on a level + round number (same direction, the round line within 15% of a step or 0.3 ATR of the rejected line)
 if(out.dr&&out.hit&&out.hit.d===out.dr.d){const{st}=DK.stepOf(a,I,i),at=I.at[i]||I.at[i-1]||0;if(Math.abs(out.hit.L-out.dr.L)<=Math.max(st*.15,.3*at))out.dr.lr={L:out.hit.L,S:out.hit.S}}
 if(out.dr)out.dr.bo=BOK.filter(b=>b==='lr'?!!out.dr.lr:out.dr[b]);
 return out}
// BOOSTS (each makes a double rejection STRONG, two or more SUPER STRONG), all on the 2nd rejection candle:
// level + round number, pin bar (long wick at the line), doji (body at most 10% of the candle),
// inverted hammer (long wick away from the line: at least 2x the body, wick at the line at most 25%),
// engulfing (its body covers the 1st candle's body, colours in the trade's direction)
const BOK=['lr','pb','dj','ih','en'],BN={lr:'level + round',pb:'pin bar',dj:'doji',ih:'inverted hammer',en:'engulfing'};
const boOf=o=>o.bo||(o.lr?['lr']:[]),nBo=o=>boOf(o).length,boTxt=o=>boOf(o).map(b=>BN[b]).join(' + ');
const lvl=o=>nBo(o)>=2?2:nBo(o)?1:0,LVT=['🔶 DOUBLE REJECTION','🔶💎 STRONG DOUBLE REJECTION','🔶🔥 SUPER STRONG DOUBLE REJECTION'],LVM=['🔶','🔶💎','🔶🔥'];
function dojiShape(c){const rg=c.h-c.l;return rg>0&&Math.abs(c.c-c.o)<=.1*rg}
function invShape(c,d){const rg=c.h-c.l,body=Math.abs(c.c-c.o),top=Math.max(c.o,c.c),bot=Math.min(c.o,c.c),atL=d>0?bot-c.l:c.h-top,away=d>0?c.h-top:bot-c.l;
 return rg>0&&away>=2*body&&atL<=.25*rg}
function engShape(a,b,d){const up=x=>x.c>x.o,dn=x=>x.c<x.o,t=x=>Math.max(x.o,x.c),m=x=>Math.min(x.o,x.c),bd=x=>Math.abs(x.c-x.o);
 return (d>0?dn(a)&&up(b):up(a)&&dn(b))&&t(b)>=t(a)&&m(b)<=m(a)&&bd(b)>bd(a)}
// pin bar on the second candle (now a boost, no longer required): with its long wick at the line (PUT: upper, CALL: lower):
// that wick at least 2x the body and 60% of the candle, the other wick at most 25% (as the Desk v2.20.19)
function pinShape(c,d){const rg=c.h-c.l,body=Math.abs(c.c-c.o),top=Math.max(c.o,c.c),bot=Math.min(c.o,c.c),wick=d>0?bot-c.l:c.h-top,other=d>0?c.h-top:bot-c.l;
 return rg>0&&wick>=2*body&&wick>=.6*rg&&other<=.25*rg}

    // ---- the scanner ----
    const PUB = 'wss://api.derivws.com/trading/v1/options/ws/public', NEED = 130;
    const PAIRS = ['frxEURUSD', 'frxGBPUSD', 'frxUSDJPY', 'frxAUDUSD', 'frxUSDCAD', 'frxUSDCHF', 'frxNZDUSD', 'frxEURJPY', 'frxGBPJPY', 'frxAUDJPY', 'frxNZDJPY', 'frxEURGBP', 'frxEURCHF', 'frxEURAUD', 'frxEURCAD', 'frxEURNZD', 'frxGBPAUD', 'frxGBPCAD', 'frxGBPCHF', 'frxGBPNZD', 'frxAUDCAD', 'frxAUDCHF', 'frxAUDNZD', 'frxUSDMXN', 'frxUSDPLN'];
    const CUR = { EUR: 'Euro', USD: 'Dollar', GBP: 'Pound', JPY: 'Yen', AUD: 'Aussie', CAD: 'Canadian', CHF: 'Swiss', NZD: 'Kiwi', MXN: 'Peso', PLN: 'Zloty' };
    const code = s => s.slice(3), lab = s => nice(code(s)), spk = s => (CUR[s.slice(3, 6)] || s.slice(3, 6)) + ' ' + (CUR[s.slice(6, 9)] || s.slice(6, 9));
    const TFv = () => [60, 300].includes(+cfg.lsTF) ? +cfg.lsTF : 0;
    const on = () => !!root && LIVE() && TFv() > 0;
    const P = {}; let ws = null, ok = false, TFc = 0, SOF = null, lastScan = 0, cur = null;
    const now = () => Date.now() / 1000, sNow = () => now() + (SOF || 0);
    const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
    function sub(s) { if (P[s]) send({ ticks_history: s, style: 'candles', granularity: TFc, count: 400, end: 'latest', subscribe: 1 }); }
    function connect() {
      TFc = TFv(); try { ws = new WebSocket(PUB); ws.__ls = 1; } catch (e) { ws = null; return; }
      ws.onopen = () => { ok = true; PAIRS.forEach((s, i) => { P[s] = { k: [], f: null, pip: 5 }; setTimeout(() => sub(s), i * 400); }); };
      ws.onclose = () => { ok = false; ws = null; };   // the loop reconnects
      ws.onerror = () => {};
      ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.msg_type === 'candles' && m.echo_req) { const s = m.echo_req.ticks_history, x = P[s]; if (!x) return; if (m.error) { x.err = m.error.message; return; }
          const c = (m.candles || []).map(c => ({ t: +c.epoch, o: +c.open, h: +c.high, l: +c.low, c: +c.close })); x.k = c.slice(0, -1); x.f = c[c.length - 1] || null; if (m.pip_size) x.pip = +m.pip_size; x.pt = now(); }
        else if (m.error && m.echo_req && m.echo_req.ticks_history) { const s = m.echo_req.ticks_history; if (P[s] && !P[s].k.length) setTimeout(() => sub(s), 2000 + Math.random() * 4000); }
        else if (m.msg_type === 'ohlc' && m.ohlc) { const o = m.ohlc, x = P[o.symbol]; if (!x) return; if (o.epoch) { const d = +o.epoch - now(); SOF = SOF == null ? d : Math.min(d, SOF * .98 + d * .02); }
          const t = +o.open_time, c = { t, o: +o.open, h: +o.high, l: +o.low, c: +o.close }; x.pt = now(); if (o.pip_size) x.pip = +o.pip_size;
          if (x.f && t > x.f.t) { const cl = x.f; x.k.push(cl); if (x.k.length > 700) x.k.shift(); x.f = c; try { closed(o.symbol, cl); } catch (e) {} } else x.f = c; } };
    }
    function stop() { if (ws) { try { ws.onclose = null; ws.close(); } catch (e) {} } ws = null; ok = false; for (const s in P) delete P[s]; }
    setInterval(() => { if (ok) { send({ ping: 1 }); for (const s of PAIRS) if (P[s] && !P[s].k.length) sub(s); } }, 25000);
    // one tab speaks: the visible one (or the only one)
    const me = Math.random().toString(36).slice(2);
    function lead() { try { const L = JSON.parse(localStorage.getItem(KEY + 'lslead') || 'null');
      if (document.visibilityState === 'visible') { localStorage.setItem(KEY + 'lslead', JSON.stringify({ id: me, at: Date.now() })); return true; }
      return !L || L.id === me || Date.now() - L.at > 5000; } catch (e) { return true; } }
    // the set-up on the forming candle once it is half done, else on the candle that just closed
    function scan(s) { const x = P[s]; if (!x || !x.f || x.k.length < NEED) return null; const live = sNow() - x.f.t >= TFc / 2, k = x.k.slice(-400);
      const r = setupAt(live ? k.concat([x.f]) : k, x.pip || 5); r.live = live; r.t = x.f.t; return r; }
    const RDY = () => [30, 20, 15, 10].includes(+cfg.lsRdy) ? +cfg.lsRdy : 30;
    const rank = h => lvl({ bo: h.bo }) * 200 + (h.col ? 40 : 0) + (h.on ? 20 : 0) + (h.bo || []).length;
    const agg = (k, sec) => { const m = new Map(); for (const c of k) { const b = Math.floor(c.t / sec) * sec, g = m.get(b); if (!g) m.set(b, { t: b, o: c.o, h: c.h, l: c.l, c: c.c }); else { g.h = Math.max(g.h, c.h); g.l = Math.min(g.l, c.l); g.c = c.c; } } return [...m.values()].sort((a, b) => a.t - b.t); };
    // the Desk's checks, on Deriv's candles: trend on the trade timeframe and the next one up, RSI, MACD (as Manual / Live)
    function verify(k, d) { const n1 = TFc === 60 ? '1m' : '5m', n2 = TFc === 60 ? '5m' : '15m', I = DK.calc(k), K2 = agg(k, TFc === 60 ? 300 : 900), I2 = K2.length >= 2 ? DK.calc(K2) : null, i = I.c.length - 1, up = d > 0, C = [];
      const tu = I.e20[i] > I.e50[i]; C.push({ k: `${n1} trend ${tu ? 'up' : 'down'} (EMA 20 ${tu ? '>' : '<'} 50)`, ok: up ? tu : !tu });
      const n5 = I2 ? I2.c.length : 0;
      if (n5 >= 20) { const j = n5 - 1, u5 = I2.c[j] > I2.e20[j] && I2.e20[j] > I2.e50[j], d5 = I2.c[j] < I2.e20[j] && I2.e20[j] < I2.e50[j]; C.push({ k: `${n2} trend ${u5 ? 'up' : d5 ? 'down' : 'mixed'}`, ok: up ? u5 : d5 }); }
      else C.push({ k: `${n2} trend: only ${n5}/20 candles, skipped`, ok: true, opt: true });
      const rs = I.rsi[i]; C.push({ k: `RSI ${isNaN(rs) ? '--' : rs.toFixed(0)} (${up ? 'needs 50 to 75' : 'needs 25 to 50'})`, ok: up ? rs > 50 && rs < 75 : rs < 50 && rs > 25 });
      const mc = I.macd[i] - I.sig[i]; C.push({ k: `MACD ${mc > 0 ? 'above' : 'below'} its signal line`, ok: up ? mc > 0 : mc < 0 });
      return C; }
    const RD = {}, SG = {}, EV = {}, FC = {}, said = new Set();
    const cool = T => manl.some(x => x.ls && x.tf === TFc && x.T === T - TFc && x.ok === true);   // a trade is running on this candle
    const speak = (id, t) => { if (said.has(id)) return; said.add(id); say(t); };
    function ready(s, d, L, T, why) { if (RD[T] || cool(T)) return; RD[T] = { s, d, L }; cur = { T, stage: 'ready', s, d, L, why };
      chBeep('ls:' + s + ':' + T + ':r', 'open'); speak('r' + T, `Get ready, ${spk(s)}, ${d > 0 ? 'buy' : 'sell'}`); }
    // the Desk's score for one side, on Deriv's candles (when the pair is not open in this tab)
    function dScore(k, d, L) { const C = verify(k, d), need = C.filter(c => !c.opt), pass = need.filter(c => c.ok).length; return { C, pct: Math.round(100 * (pass + (L >= 1 ? 1 : .5)) / (need.length + 1)) }; }
    // the pair open in this tab on Quotex (not OTC), if it has prices
    const qPair = s => { const c = code(s); for (const n in A) if (n.toUpperCase() === c && isLive(n)) return n; return null; };
    function final(g, T) { const x = P[g.s]; if (!x) return;
      const k = x.f && x.f.t === T - TFc ? x.k.concat([x.f]) : x.k.length && x.k[x.k.length - 1].t === T - TFc ? x.k : null; if (!k) return;
      let r = null; try { r = setupAt(k.slice(-400), x.pip || 5); } catch (e) {}
      const held = !!(r && r.dr && r.dr.d === g.d), w = g.d > 0 ? 'buy' : 'sell', L = held ? lvl({ bo: r.dr.bo }) : g.L, K = k.slice(-400);
      // 📊 the Desk: its score on both sides, from the Quotex chart if the pair is open in this tab, else from Deriv's candles
      let src = 'Deriv candles', C = [], U = null, D = null; const qn = qPair(g.s);
      if (qn) { try { U = liveScore(qn, 1); D = liveScore(qn, -1); } catch (e) {} if (U || D) { src = 'Quotex chart'; try { const rr = chJudge(A[qn], g.d); if (!rr.wait) C = rr.C; } catch (e) {} } }
      if (!U && !D) { const u = dScore(K, 1, L), dn = dScore(K, -1, L); U = u; D = dn; C = (g.d > 0 ? u : dn).C; }
      const pU = U ? U.pct : 0, pD = D ? D.pct : 0, dd = pU === pD ? 0 : pU > pD ? 1 : -1, pct = g.d > 0 ? pU : pD, dGo = dd === g.d && pct >= FIN(), go = held && dGo;
      const chk = [(held ? '✓ ' : '✗ ') + '🔶 Bot: double rejection ' + (held ? 'held' : 'did not hold') + ' at the close',
        (dGo ? '✓ ' : '✗ ') + `📊 Desk: ${w} ${pct}% (your level ${FIN()}%)` + (dd && dd !== g.d ? ' · the Desk favours ' + (dd > 0 ? 'buy' : 'sell') + ' ' + Math.max(pU, pD) + '%' : '') + ' · ' + src]
        .concat(C.map(c => '   ' + (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k));
      manl.unshift({ id: 'ls:' + g.s + ':' + T, a: code(g.s), dir: g.d, T, exp: TFc, tf: TFc, lv: 1, ls: 1, v: 23, ok: go, bot: held, desk: dGo, pct, fin: FIN(), src2: src, L, chk, src: null }); manSave();
      cur = { T, stage: go ? 'go' : 'no', s: g.s, d: g.d, L, pct, chk, held, dGo };
      chBeep('ls:' + g.s + ':' + T + ':f', go ? 'ok' : 'no');
      speak('f' + T, go ? `${spk(g.s)}, ${w}${pct >= STRONG ? ' strong' : ''}` : `${spk(g.s)}, skip`); }
    // the result: the trade candle on Deriv's feed, from its open to its close
    function closed(s, cl) { const a = code(s); let ch = 0;
      for (const x of manl) if (x.ls && x.a === a && x.T === cl.t && x.exp === TFc && !x.res) { const mv = (cl.c - cl.o) * x.dir; x.res = mv > 0 ? 'win' : mv < 0 ? 'loss' : 'draw'; x.en = cl.o; x.ex = cl.c; ch = 1; }
      if (ch) manSave(); }
    function tick() {
      if (!on()) { if (ws) stop(); return; }
      if (!ws || TFc !== TFv()) { if (ws) stop(); connect(); return; }
      if (!ok || !lead()) return;
      const TF = TFc, t = sNow(), T = Math.floor(t / TF) * TF + TF, left = T - t, T0 = T - TF;
      if (t - lastScan >= 5) { lastScan = t; for (const s of PAIRS) { try { if (P[s]) P[s].su = scan(s); } catch (e) {} } }
      // GET READY from 30 s before the close: the best 🔶💎 strong / 🔶🔥 super strong set-up building on the forming candle
      if (left <= RDY() && !RD[T] && !cool(T)) { let B = null;
        for (const s of PAIRS) { const r = P[s] && P[s].su; if (!r || !r.live || r.t + TF !== T || !r.dr) continue; const L = lvl({ bo: r.dr.bo }); if (L < 1) continue; if (!B || rank(r.dr) > rank(B.h)) B = { s, h: r.dr, L }; }
        if (B) ready(B.s, B.h.d, B.L, T, 'building on the forming candle'); }
      // 10 s before the close: the signal for this candle (one only: the pair that got GET READY keeps it)
      if (left <= 10 && !EV[T]) { EV[T] = 1; if (!cool(T)) { const C = [];
        for (const s of PAIRS) { let r = null; try { r = scan(s); } catch (e) {} if (r && r.dr && r.t + TF === T) C.push({ s, h: r.dr }); }
        const rd = RD[T], g = rd ? C.find(c => c.s === rd.s && c.h.d === rd.d) : C.sort((a, b) => rank(b.h) - rank(a.h))[0];
        if (g) { SG[T] = { s: g.s, d: g.h.d, L: lvl({ bo: g.h.bo }) }; if (!rd) ready(g.s, g.h.d, SG[T].L, T, 'double rejection'); } } }
      // at the close (Deriv's clock + 0.4 s): confirm on the closed candle, then the Desk's checks, then the voice
      if (t >= T0 + .4 && !FC[T0]) { FC[T0] = 1; const g = SG[T0] || (RD[T0] && { s: RD[T0].s, d: RD[T0].d, L: RD[T0].L }); if (g) try { final(g, T0); } catch (e) {} }
    }
    setInterval(tick, 250);
    // the card in the Live panel
    function html() {
      const tf = TFv(), btn = v => `<button data-lstf="${v}" style="padding:2px 8px;${tf === v ? 'background:#2fd3a0;color:#04211b;font-weight:800' : ''}">${v ? v / 60 + 'm' : 'Off'}</button>`;
      let h = `<div style="border:2px solid #ff9f43;border-radius:10px;padding:6px 8px;margin:4px 0 6px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b style="color:#ffb86b">🔶 Live scanner</b><span class="m" style="flex:1">double rejection · 25 pairs · Deriv prices</span>${btn(0)}${btn(60)}${btn(300)}</div>`;
      if (!tf) return h + '<div class="m">Off. Pick 1m or 5m: the Desk watches 25 live pairs, says GET READY when a strong set-up builds, and at the candle close says Buy / Sell only when the bot and the Desk both say GO (else Skip).</div></div>';
      const t = sNow(), T = Math.floor(t / tf) * tf + tf, live = PAIRS.filter(s => P[s] && P[s].k.length >= NEED && now() - (P[s].pt || 0) < 150).length;
      h += `<div class="m">${ws && ok ? live + '/25 pairs live' : 'connecting to Deriv…'} · next ${tf / 60}m candle in ${Math.max(0, Math.ceil(T - t))} s${ws && ok && !live ? ' · forex may be closed' : ''}</div>`;
      const c = cur && (cur.stage === 'ready' ? cur.T === T : t < cur.T + tf) ? cur : null;
      if (!c) return h + '<div class="m">Watching… no set-up building.</div></div>';
      const w = c.d > 0 ? '▲ BUY' : '▼ SELL', col = c.d > 0 ? '#2fd3a0' : '#ff6b70', st = ['🔶', '🔶💎 strong', '🔶🔥 super strong'][c.L || 0];
      const list = c.chk ? `<div class="m" style="white-space:pre-line;color:#e6f4f8">${esc(c.chk.join('\n'))}</div>` : '';
      if (c.stage === 'ready') h += `<div style="margin-top:4px;padding:6px 8px;border:2px dashed #ffd84a;border-radius:8px;background:#2a2a10"><div style="font-weight:800;color:#ffd84a">⏳ GET READY · ${st}</div><div style="font-size:20px;font-weight:900">${esc(lab(c.s))} <span style="color:${col}">${w}</span></div><div class="m">Open ${esc(lab(c.s))} on Quotex (${tf / 60}m). The call comes at the close, ${hms(c.T)} · in ${Math.max(0, Math.ceil(c.T - t))} s</div></div>`;
      else if (c.stage === 'go') h += `<div style="margin-top:4px;padding:6px 8px;border:3px solid #2fd3a0;border-radius:8px;background:#0b3a30"><div style="font-weight:800;color:#2fd3a0">✅ ${w} NOW · ${st}${c.pct != null ? ' · ' + (c.pct >= STRONG ? '💎 ' : '') + c.pct + '%' : ''}</div><div style="font-size:20px;font-weight:900">${esc(lab(c.s))} <span style="color:${col}">${w}</span></div><div class="m">${chips(c)} · expiry ${hms(c.T + tf)} (${tf / 60} min) · ends in ${Math.max(0, Math.ceil(c.T + tf - t))} s</div>${list}</div>`;
      else h += `<div style="margin-top:4px;padding:6px 8px;border:2px solid #556;border-radius:8px;background:#1a2228"><div style="font-weight:800;color:#ffb4a8">✖ SKIP · ${esc(lab(c.s))} ${w}</div><div class="m">${chips(c)}</div>${list}</div>`;
      return h + '</div>';
    }
    const chips = c => `<b style="color:${c.held ? '#2fd3a0' : '#ff6b70'}">🔶 Bot ${c.held ? 'GO' : 'NO'}</b> + <b style="color:${c.dGo ? '#2fd3a0' : '#ff6b70'}">📊 Desk ${c.dGo ? 'GO' : 'NO'} ${c.pct != null ? c.pct + '%' : ''}</b>`;
    function draw() { if (!root) return; const el = $('lsc'); if (!el) return; const h = LIVE() ? html() : ''; if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } }
    setInterval(draw, 1000);
    function click(e) { const b = e.target.closest('[data-lstf]'); if (!b) return; e.preventDefault(); cfg.lsTF = +b.dataset.lstf; put('cfg2', cfg); draw(); }
    return { draw, click, P, test: { final, ready, verify, scan, RD, SG, cool, setupAt, get cur() { return cur; }, set SOF(v) { SOF = v; } } };
  })();
  // ---- score alert (📊 Score mode, 2.15.5): 10 s before each 1m candle, any pair open in this tab whose score
  // reaches the level gets an alert. A glance only, not a tested signal: every alert is scored win/loss to find out.
  let scl = get('scl', []), scA = null; const scLast = {};
  const scSave = () => { scl = scl.slice(-500); put('scl', scl); };
  // 2.19.6: when the final score alert is sent (10, 7 or 5 s before the candle; 10 was the fixed time since 2.15.7),
  // with a GET READY message while the setup forms (from 30 s before the candle) and a "did not hold" message if it fades
  const scS = () => [0, 5, 7, 10].includes(+cfg.scS) ? +cfg.scS : 10;   // 2.22.0: 0 = at candle close
  const scPre = {};
  // 2.19.4 bad-signal filters for score alerts. Each alert records which filters would block it, so each filter is measured
  // on every alert (/glance); a filter you switch on also stops the alert (it is still measured, marked "skipped").
  const SCF = { ga: 'Reversal set-up against', nw: 'Opposite candle forming', pa: 'Pause after 2 losses', cr: 'Back across EMA 20' };
  const scOn = k => { const f = cfg.scF || {}; return k === 'ga' ? f.ga !== false : !!f[k]; };   // 2.19.8: the reversal veto is on unless switched off
  function scFilters(n, d, T) {
    const a = A[n], I = a.I[60], k = a.k[60], i = I ? I.c.length - 1 : -1, f = a.f[60], out = []; if (i < 4) return out;
    // pa: the last 2 measured alerts on this pair in the last 20 minutes both lost (the market turned against the checks)
    const rs = scl.filter(x => x.a === n && (x.res === 'win' || x.res === 'loss') && x.T >= T - 1200).sort((x, y) => x.T - y.T).slice(-2);
    if (rs.length === 2 && rs.every(x => x.res === 'loss')) out.push('pa');
    // nw: the candle now forming (50 s old) must move the signal's way: a PUT needs it red and below the last close
    const c0 = f && f.t > k[k.length - 1].t ? f : k[k.length - 1], pc = f && f.t > k[k.length - 1].t ? I.c[i] : I.c[i - 1];
    if (!(d > 0 ? c0.c > c0.o && c0.c > pc : c0.c < c0.o && c0.c < pc)) out.push('nw');
    // cr: in the last 3 closed candles or now, price closed on the wrong side of EMA 20 (a PUT with a close above it)
    const e = I.e20[i], cl = [I.c[i], I.c[i - 1], I.c[i - 2], c0.c];
    if (cl.some(c => d > 0 ? c < e : c > e)) out.push('cr');
    // ga: any glance pattern points the other way (the glance as a veto, not a vote)
    const g = glTag(n, d); if (g && g.o.some(x => glRole(x) === 'w')) out.push('ga');
    return out;
  }
  // each filter: what it would have blocked and what it let through, this setup only
  function scFRep() {
    const L = scl.filter(x => x.fb && x.gv === GVc() && (x.res === 'win' || x.res === 'loss')); if (!L.length) return '';
    return Object.keys(SCF).map(k => { const b = L.filter(x => x.fb.includes(k)), p = L.filter(x => !x.fb.includes(k));
      return `${SCF[k]}${scOn(k) ? ' (on)' : ''}: would block ${wl(b)} · lets through ${wl(p)}`; }).join('\n');
  }
  // 2.20.1 timing check: is the browser running the Desk on time, and how late do messages reach Telegram?
  function tmLine() {
    const now = Date.now(), g = TM.gaps.filter(x => x[0] > now - 120000).map(x => x[1]), mg = g.length ? Math.max(...g) / 1000 : 0;
    const L = TM.lags.filter(x => x[0] > now - 1800000).map(x => x[1]), lag = L.length ? Math.max(0, Math.round(L.reduce((a, b) => a + b, 0) / L.length)) : null;
    const br = !g.length ? 'checking…' : mg > 3 ? `<b style="color:#ff6b70">slowed: paused up to ${mg.toFixed(0)} s</b> (tab hidden or laptop busy)` : '<span style="color:#2fd3a0">on time</span>';
    const tg = lag == null ? 'no message yet' : lag > 4 ? `<b style="color:#ff6b70">${lag} s late</b> (slow internet or Telegram)` : `<span style="color:#2fd3a0">${lag} s</span>`;
    const sk = srvOff != null ? Math.round(srvOff) : null;
    return `⏱ Browser: ${br} · Telegram delay: ${tg}${TM.wk === false ? ' · worker clock blocked by this site' : ''}${sk != null && Math.abs(sk) >= 3 ? ` · laptop clock ${sk > 0 ? sk + ' s behind' : -sk + ' s ahead'} of the broker (alerts use the broker's clock)` : ''}`;
  }
  function scScan() {
    if (cfg.mode !== 'score' || !+cfg.scAl) return;
    const now = qNow(), T = Math.floor(now / 60) * 60 + 60, left = T - now, S0 = scS(); if (left > 30 || left < 2) return;
    if (left > S0) { scReady(T, left); return; }
    if (S0 === 0) return;   // 2.22.0: at candle close, the final runs from closeCandle
    for (const n in A) scFinal(n, T, left);
  }
  function scFinal(n, T, left) {
    const pr = scPre[n] && scPre[n].T === T && !scPre[n].done ? scPre[n] : null;
    const gone = why => { if (!pr) return; pr.done = true; pr.no = why; pr.noAt = qNow(); try { sayCall('sc:' + n + ':' + T, pr.d, null, 'no'); } catch (e) {} if (tgLead && cfg.tgChat && cfg.tgSig) tgA(`🟡✖️ <b>NO SIGNAL</b>: ${pr.d > 0 ? 'CALL' : 'PUT'} ${esc(nice(n))} did not hold (${esc(why)}). Do not enter at ${hms(T)}.`); };
    if (!isLive(n) || scLast[n] === T) return;
    const U = liveScore(n, 1), D = liveScore(n, -1); if (!U && !D) { if (left < 3) gone('no score'); return; } scLast[n] = T;
    const d = (U ? U.pct : 0) >= (D ? D.pct : 0) ? 1 : -1, S = d > 0 ? U : D;
    if (!S || S.pct < +cfg.scAl || (U && D && U.pct === D.pct)) { gone(S ? 'score fell to ' + S.pct + '%' : 'no score'); return; }
    if (pr && pr.d !== d) gone('it turned to ' + (d > 0 ? 'CALL' : 'PUT'));
    if (pr) pr.done = true;
    const r = chJudge(A[n], d);
    let fb = []; try { fb = scFilters(n, d, T); } catch (e) {}
    const skip = fb.some(k => scOn(k));
    const rec = { id: 'sc:' + n + ':' + T, a: n, dir: d, T, exp: 60, pay: payOf(n), pct: S.pct, lvl: +cfg.scAl, gv: GVc(), v: 23, tm: scS(), fb, skip: skip || undefined, chk: r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k), gl: glTag(n, d) };
    scl.push(rec); scSave(); chTrack[rec.id] = { x: { id: rec.id, T, exp: 60, dir: d }, n, lastQ: A[n].px, sc: true };
    if (skip) { if (pr) { pr.no = 'vetoed: ' + fb.filter(k => scOn(k)).map(k => SCF[k]).join(', '); pr.noAt = qNow(); } if (tgLead && cfg.tgChat && cfg.tgSig) { const G = rec.gl, wa = G ? G.o.filter(g => glRole(g) === 'w').map(g => GLN[g]) : [];
      tgA(`🟡✖️ <b>NO SIGNAL: ${d > 0 ? 'CALL' : 'PUT'} ${esc(nice(n))}</b> · score ${S.pct}% · do not enter at ${hms(T)}\nVetoed: ${esc(fb.filter(k => scOn(k)).map(k => k === 'ga' && wa.length ? SCF[k] + ' (' + wa.join(', ') + ')' : SCF[k]).join(', '))}${pr ? '' : '\n<i>Measured anyway, to check the veto.</i>'}`); } drawSc(); return; }   // stopped by a filter you switched on: measured, not alerted
    scA = rec; chBeep(rec.id, 'sc'); sayCall(rec.id, d, S.pct, skip ? 'no' : null); drawSc(); scNote(rec);   // 2.19.9: in the Desk panel only, no full-screen alert
    if (tgLead && cfg.tgChat && cfg.tgSig) scMsg(rec, `${isStrong(S.pct) ? '💎💎 <b>STRONG</b> ' : ''}${tgC(d)} 📊 <b>Score alert ${S.pct}%: ${d > 0 ? 'CALL' : 'PUT'} ${esc(nice(n))}</b> · 1m · enter at <b>${hms(T)}</b>${rec.pay ? ' · ' + rec.pay + '%' : ''}\n${esc(scTxt(S))}\n${esc(glLines(rec.gl))}\n${esc(ckLine(rec.chk))}${fb.length ? '\n⚠ Filters warn: ' + esc(fb.map(k => SCF[k]).join(', ')) : ''}\n<i>A glance only, not a tested signal. ${esc(scAlStats())}</i>`);
  }
  // GET READY: from 30 s before the candle until the final call, the first time a pair's score reaches your level
  // (and no filter you switched on blocks it), once per pair per candle
  function scReady(T, left) {
    for (const n in A) {
      if (!isLive(n) || (scPre[n] && scPre[n].T === T) || scLast[n] === T) continue;
      const U = liveScore(n, 1), D = liveScore(n, -1); if (!U && !D) continue;
      const d = (U ? U.pct : 0) >= (D ? D.pct : 0) ? 1 : -1, S = d > 0 ? U : D;
      if (!S || S.pct < +cfg.scAl || (U && D && U.pct === D.pct)) continue;
      let fb = []; try { fb = scFilters(n, d, T); } catch (e) {}
      if (fb.some(k => scOn(k))) continue;
      scPre[n] = { T, d, pct: S.pct };
      try { chBeep('rdy:' + n + ':' + T, 'sc'); } catch (e) {}
      if (tgLead && cfg.tgChat && cfg.tgSig) tgA(`⏳ Get ready: <b>${d > 0 ? '🟢 CALL' : '🔴 PUT'} ${esc(nice(n))}?</b>\n👉 <b>Enter the ${hms(T)} candle</b> (1m) · only after the final alert at ${hms(T - scS())}\nScore ${S.pct}% so far${fb.length ? '\n⚠ Filters warn: ' + esc(fb.map(k => SCF[k]).join(', ')) : ''}\n<i>Open the pair now. Enter only after the final alert.</i>`);
    }
  }
  // 2.15.7: every score alert gets a result: from live prices, or else from the candle history (entry = that candle's open,
  // exit = its close) once the pair's chart is open again, so switching pairs or reloading no longer loses results
  // 2.20.4: each score alert keeps its Telegram message; the result is written into that message and sent as a reply to it,
  // so two trades running at once no longer get mixed up
  function scMsg(rec, t) {
    return tgA(t).then(r => { if (!r || !r.message_id) return; scl = get('scl', scl); const y = scl.find(z => z.id === rec.id) || rec;
      y.mid = r.message_id; y.mtxt = t; rec.mid = r.message_id; rec.mtxt = t; scSave(); });
  }
  function scResMsg(x, t) {
    const a = A[x.a], line = `\n\n━━━━━━━━━━\n<b>RESULT: ${x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW'}</b>${a && x.en != null ? ' · ' + px(a, x.en) + ' → ' + px(a, x.ex) : ''}`;
    if (!x.mid) return tgA(t);
    if (x.mtxt) tgCall('editMessageText', { chat_id: cfg.tgChat, message_id: x.mid, text: x.mtxt + line, parse_mode: 'HTML', disable_web_page_preview: true }).catch(() => {});
    const mid = x.mid; delete x.mtxt; scSave();
    return tgA(t, null, { reply_to_message_id: mid, allow_sending_without_reply: true });
  }
  function scRes(m) {
    scl = get('scl', scl); const x = scl.find(y => y.id === m.id); if (!x || x.res) return;
    x.en = m.en; x.ex = m.ex; x.res = m.res; if (m.src) x.src = m.src; scSave();
    if (scA && scA.id === m.id) Object.assign(scA, { res: m.res, en: m.en, ex: m.ex });
    drawSc();
    if (tgLead && cfg.tgChat && cfg.tgRes && !x.skip) { const a = A[x.a];
      scResMsg(x, `${x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · 📊 Score alert ${x.pct}% ${x.dir > 0 ? '▲ CALL' : '▼ PUT'} ${esc(nice(x.a))} · entry ${hms(x.T)}\n${a ? px(a, x.en) + ' → ' + px(a, x.ex) : ''}${m.src ? ' (from the candle, live prices were missed)' : ''}\n${esc(glLines(x.gl))}\n${esc(glRecLine(x))}\n${esc(scAlStats())} · /glance for all patterns`); }
  }
  // 2.20.5: a Manual check whose live result was missed (you switched to another pair) is measured from that pair's 1m candle
  // history as soon as its chart is open again: entry = the candle's open, exit = the close of the last candle of the trade
  function chFill() {   // 2.20.5: the same for Telegram channel signals
    if (!tgLead) return; const now = qNow();
    for (const x of chl) {
      if (x.res || !x.T || now < x.T + (x.exp || 60) + 3) continue;
      const nm = x.a || chName(x), a = nm && A[nm], k = a && a.k[60]; if (!k || !k.length) continue;
      const n = Math.max(1, Math.round((x.exp || 60) / 60)), i = k.findIndex(c => c.t === x.T); if (i < 0 || i + n - 1 >= k.length) continue;
      const en = k[i].o, ex = k[i + n - 1].c, res = ex === en ? 'draw' : Math.sign(ex - en) === x.dir ? 'win' : 'loss';
      delete chTrack[x.id]; chGotRes({ type: 'cres', id: x.id, en, ex, res, src: 'candles' });
    }
  }
  function manFill() {
    const now = qNow(); manl = get('manl', manl);
    for (const x of manl) {
      if (x.res || now < x.T + x.exp + 3) continue;
      const a = A[x.a], P = x.lv && a && a.k[300] && a.k[300].some(c => c.t === x.T) ? 300 : 60, k = a && a.k[P]; if (!k || !k.length) continue;   // 2.21.0: Live checks from the 5m candle
      const n = Math.max(1, Math.round(x.exp / P)), i = k.findIndex(c => c.t === x.T); if (i < 0 || i + n - 1 >= k.length) continue;
      const en = k[i].o, ex = k[i + n - 1].c, res = ex === en ? 'draw' : Math.sign(ex - en) === x.dir ? 'win' : 'loss';
      delete chTrack[x.id]; manRes({ id: x.id, en, ex, res, src: 'candles' });
    }
  }
  function scFill() {
    const now = qNow();
    for (const x of scl) {
      if (x.res || now < x.T + x.exp + 3) continue;
      const a = A[x.a], k = a && a.k[60]; if (!k || !k.length) continue;
      const n = Math.max(1, Math.round(x.exp / 60)), i = k.findIndex(c => c.t === x.T); if (i < 0 || i + n - 1 >= k.length) continue;
      const en = k[i].o, ex = k[i + n - 1].c, res = ex === en ? 'draw' : Math.sign(ex - en) === x.dir ? 'win' : 'loss';
      delete chTrack[x.id]; scRes({ id: x.id, en, ex, res, src: 'candles' });
    }
  }
  // 2.20.3: Results = score alerts only: every alert with its time, pair, side, score and result; totals by score band
  function scResHTML() {
    const top = `<div class="rh"><b>📊 Score alert results</b><button data-r="hide">${cfg.resHide ? 'Show' : 'Hide'}</button><button data-r="sccsv">Export CSV</button><button data-r="scclr">Clear</button></div>`;
    if (cfg.resHide) return top;
    if (!scl.length) return top + '<div class="m">No score alerts yet. Each alert is listed here with its result.</div>' + lrResHTML() + manResHTML();
    const M = L => L.filter(x => x.res === 'win' || x.res === 'loss'), W = L => L.filter(x => x.res === 'win').length;
    const live = scl.filter(x => !x.skip), cur = M(live.filter(x => x.gv === GVc())), all = M(live);
    const pays = cur.filter(x => x.pay).map(x => x.pay), pay = pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : cfg.pay, B = be(pay);
    const rate = L => L.length ? `<b class="${W(L) / L.length > B ? 'up' : 'dn'}">${W(L)}/${L.length} · ${pct(W(L) / L.length)}</b>` : '<span class="m">none yet</span>';
    const bands = [['under 80%', x => x.pct < 80], ['80–89%', x => x.pct >= 80 && x.pct < 90], ['90–93%', x => x.pct >= 90 && x.pct < STRONG], ['💎 94%+', x => x.pct >= STRONG]];
    const today = new Date().toDateString(), td = M(live.filter(x => new Date(x.T * 1000).toDateString() === today));
    const vet = M(scl.filter(x => x.skip));
    const dt = t => { const d = new Date(t * 1000); return (d.toDateString() === today ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ') + hm(t); };
    const resTxt = x => x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : x.res === 'draw' ? '➖ DRAW' : qNow() < x.T + x.exp + 5 ? '⏳ running' : '… open the pair';
    return top +
      `<div style="font-size:14px;margin:4px 0">This setup: ${rate(cur)} <span class="m">· break-even ${pct(B)}${all.length > cur.length ? ' · all time ' + W(all) + '/' + all.length : ''} · today ${td.length ? W(td) + '/' + td.length : '0'}</span></div>` +
      `<div class="m">By score (this setup): ${bands.map(([t, f]) => `${t} ${rate(cur.filter(f))}`).join(' · ')}</div>` +
      (vet.length ? `<div class="m">Vetoed (not sent, measured anyway): would have won ${W(vet)}/${vet.length} · ${pct(W(vet) / vet.length)}</div>` : '') +
      `<div style="max-height:340px;overflow:auto;margin-top:6px"><table><tr class="m"><td>Time</td><td>Pair</td><td>Side</td><td>Score</td><td>Result</td></tr>${scl.slice(-300).reverse().map(x =>
        `<tr${x.skip ? ' style="opacity:.55"' : ''}><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ CALL' : '▼ PUT'}</td><td${isStrong(x.pct) ? ` style="color:${STC};font-weight:800"` : ''}>${isStrong(x.pct) ? '💎 ' : ''}${x.pct}%</td><td class="${x.skip ? '' : x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${x.skip ? 'vetoed · would ' + (x.res === 'win' ? 'win' : x.res === 'loss' ? 'lose' : x.res || '…') : resTxt(x)}</td></tr>`).join('')}</table></div>` +
      `<div class="m">Faded rows were vetoed by a filter (no alert sent). Totals count sent alerts only.</div>` + lrResHTML() + manResHTML();
  }
  // 2.20.5: ✋ Manual checks (your UP / DOWN presses): GO and NO GO, each with its score and result
  function chResHTML() {
    const L0 = get('chl', chl).filter(x => x.T); if (!L0.length) return '';
    const M = L => L.filter(x => x.res === 'win' || x.res === 'loss'), W = L => L.filter(x => x.res === 'win').length;
    const pays = L0.filter(x => x.pay).map(x => x.pay), B = be(pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : cfg.pay);
    const rate = L => L.length ? `<b class="${W(L) / L.length > B ? 'up' : 'dn'}">${W(L)}/${L.length} · ${pct(W(L) / L.length)}</b>` : '<span class="m">none yet</span>';
    const today = new Date().toDateString(), dt = t => { const d = new Date(t * 1000); return (d.toDateString() === today ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ') + hm(t); };
    const res = x => x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : x.res === 'draw' ? '➖ DRAW' : qNow() < x.T + (x.exp || 60) + 5 ? '⏳ running' : '… open the pair';
    const L = [...L0].sort((a, b) => b.T - a.T);
    return `<div style="margin-top:12px;padding-top:8px;border-top:1px solid #1b4a5c"><b style="color:#e6f4f8">📡 Channel signals</b></div>` +
      `<div style="font-size:14px;margin:4px 0">All ${rate(M(L))} <span class="m">· PROCEED ${rate(M(L.filter(x => x.ok === true)))} · SKIP ${rate(M(L.filter(x => x.ok === false)))} · break-even ${pct(B)}</span></div>` +
      `<div style="max-height:300px;overflow:auto"><table><tr class="m"><td>Time</td><td>Channel</td><td>Pair</td><td>Side</td><td>Check</td><td>Result</td></tr>${L.slice(0, 200).map(x =>
        `<tr><td>${dt(x.T)}</td><td>${esc((x.ch || 'forwarded').slice(0, 18))}</td><td>${esc(chLabel(x))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ CALL' : '▼ PUT'}</td><td class="${x.ok === true ? 'up' : x.ok === false ? 'dn' : ''}">${x.ok === true ? '✅ PROCEED' : x.ok === false ? '✖ SKIP' : 'not checked'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}${x.src === 'candles' ? ' ·c' : ''}</td></tr>`).join('')}</table></div>` +
      `<div class="m">Every channel signal gets a result: from live prices, or from the pair's candles when you open its chart again (·c), so moving to the next signal's pair does not lose it.</div>`;
  }
  // 2.21.0: Live mode results: your Live checks only (5m trades), by FINAL answer and by score
  function lvResHTML() {
    const L = manl.filter(x => x.lv), M = L => L.filter(x => x.res === 'win' || x.res === 'loss'), W = L => L.filter(x => x.res === 'win').length, B = be(cfg.pay);
    const rate = L => L.length ? `<b class="${W(L) / L.length > B ? 'up' : 'dn'}">${W(L)}/${L.length} · ${pct(W(L) / L.length)}</b>` : '<span class="m">none yet</span>';
    const today = new Date().toDateString(), dt = t => { const d = new Date(t * 1000); return (d.toDateString() === today ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ') + hm(t); };
    const res = x => x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : x.res === 'draw' ? '➖ DRAW' : qNow() < x.T + x.exp + 5 ? '⏳ running' : '… open the pair';
    const top = `<div class="rh"><b>📈 Live pair checks (5m)</b><button data-r="hide">${cfg.resHide ? 'Show' : 'Hide'}</button><button data-r="lvclr">Clear</button></div>`;
    if (cfg.resHide) return top;
    if (!L.length) return top + '<div class="m">No Live checks yet. Pick the pair, press ▲ UP or ▼ DOWN: each FINAL answer is listed here with its 5-minute result.</div>';
    const lvl = +cfg.scAl || 80, sc = x => { const S = scoreOf(x.chk, x.gl); return S ? S.pct : null; };
    return top + `<div style="font-size:14px;margin:4px 0">GO ${rate(M(L.filter(x => x.ok === true)))} <span class="m">· NO GO ${rate(M(L.filter(x => x.ok === false)))} · score ${lvl}%+ ${rate(M(L.filter(x => sc(x) >= lvl)))} · under ${lvl}% ${rate(M(L.filter(x => sc(x) != null && sc(x) < lvl)))} · all ${rate(M(L))} · break-even ${pct(B)}</span></div>` +
      `<div style="max-height:300px;overflow:auto"><table><tr class="m"><td>Time</td><td>Pair</td><td>Side</td><td>Check</td><td>Score</td><td>Result</td></tr>${L.slice(0, 200).map(x => { const p = sc(x);
        return `<tr><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ CALL' : '▼ PUT'}</td><td class="${x.ok === true ? 'up' : x.ok === false ? 'dn' : ''}">${x.ok === true ? '✅ GO' : x.ok === false ? '✖ NO GO' : '–'}</td><td>${p != null ? p + '%' : '–'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}${x.src === 'candles' ? ' ·c' : ''}</td></tr>`; }).join('')}</table></div>` +
      '<div class="m">The result is the 5m candle you entered on (open → close). The score is the one frozen at the FINAL answer, 5 s before the candle.</div>';
  }
  function manResHTML() {
    const own = manl.filter(x => !x.src && !x.lv); if (!own.length) return chResHTML();
    const M = L => L.filter(x => x.res === 'win' || x.res === 'loss'), W = L => L.filter(x => x.res === 'win').length, B = be(cfg.pay);
    const rate = L => L.length ? `<b class="${W(L) / L.length > B ? 'up' : 'dn'}">${W(L)}/${L.length} · ${pct(W(L) / L.length)}</b>` : '<span class="m">none yet</span>';
    const today = new Date().toDateString(), dt = t => { const d = new Date(t * 1000); return (d.toDateString() === today ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ') + hm(t); };
    const res = x => x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : x.res === 'draw' ? '➖ DRAW' : qNow() < x.T + x.exp + 5 ? '⏳ running' : '… open the pair';
    return `<div style="margin-top:12px;padding-top:8px;border-top:1px solid #1b4a5c"><b style="color:#e6f4f8">✋ Manual checks (your own UP / DOWN)</b><button data-r="manclr" style="float:right">Clear</button></div>` +
      `<div style="font-size:14px;margin:4px 0">GO ${rate(M(own.filter(x => x.ok === true)))} <span class="m">· NO GO ${rate(M(own.filter(x => x.ok === false)))} · break-even ${pct(B)}</span></div>` +
      `<div style="max-height:260px;overflow:auto"><table><tr class="m"><td>Time</td><td>Pair</td><td>Side</td><td>Check</td><td>Score</td><td>Result</td></tr>${own.slice(0, 200).map(x => { const S = scoreOf(x.chk, x.gl);
        return `<tr><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ CALL' : '▼ PUT'}</td><td class="${x.ok === true ? 'up' : x.ok === false ? 'dn' : ''}">${x.ok === true ? '✅ GO' : x.ok === false ? '✖ NO GO' : '–'}</td><td>${S ? S.pct + '%' : '–'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}${x.src === 'candles' ? ' ·c' : ''}</td></tr>`; }).join('')}</table></div>` +
      `<div class="m">If you switch to another pair before the trade ends, the result is filled in from that pair's candles when you open its chart again (·c).</div>` + chResHTML();
  }
  // 2.23.0 RESULTS (Manual and Score modes): only the confirmed trades of the new setup (final call with the voice).
  // Score mode: each final score alert sent (vetoed ones left out). Manual mode: your UP / DOWN presses and the Telegram
  // signals whose FINAL answer was GO. Everything older, and every other results table, is no longer shown (still in the CSV).
  function cfResHTML() {
    // 2.23.1: ✅ confirmed trades in a clear box; ✖ not confirmed ones below, measured anyway (would they have won?)
    // Manual: confirmed = FINAL GO, not confirmed = FINAL NO GO. Score: confirmed = the voice call (85%+, not vetoed),
    // not confirmed = alerts vetoed by a filter or under 85% (no voice call). From Desk 2.23.0 on.
    const lv = LIVE(), sc = !lv && cfg.mode === 'score', base = lv ? manl.filter(x => x.ls) : sc ? scl.filter(x => x.v === 23) : manl.filter(x => x.v === 23 && !x.lv && x.ok != null);
    const C = sc ? base.filter(x => !x.skip && x.pct >= FIN()) : base.filter(x => x.ok === true), N = sc ? base.filter(x => x.skip || x.pct < FIN()) : base.filter(x => x.ok === false);
    const top = `<div class="rh"><b>📊 Results</b><button data-r="hide">${cfg.resHide ? 'Show' : 'Hide'}</button>${sc ? '<button data-r="sccsv">Export CSV</button>' : ''}<button data-r="${sc ? 'scclr' : lv ? 'lvclr' : 'manclr'}">Clear</button></div>`;
    if (cfg.resHide) return top;
    const M = X => X.filter(x => x.res === 'win' || x.res === 'loss'), W = X => X.filter(x => x.res === 'win').length;
    const pays = base.filter(x => x.pay).map(x => x.pay), B = be(pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : cfg.pay);
    const rate = X => X.length ? `<b class="${W(X) / X.length > B ? 'up' : 'dn'}">${W(X)}/${X.length} · ${pct(W(X) / X.length)}</b>` : '<span class="m">none yet</span>';
    const today = new Date().toDateString(), tdy = X => X.filter(x => new Date(x.T * 1000).toDateString() === today);
    const dt = t => { const d = new Date(t * 1000); return (d.toDateString() === today ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ') + hm(t); };
    const res = x => x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : x.res === 'draw' ? '➖ DRAW' : qNow() < x.T + (x.exp || 60) + 5 ? '⏳ running' : '… open the pair';
    const pc = x => sc || x.ls ? x.pct : (S => S ? S.pct : null)(scoreOf(x.chk, x.gl));
    const tbl = (X, h) => `<div style="max-height:${h}px;overflow:auto"><table><tr class="m"><td>Time</td><td>Pair</td><td>Side</td>${sc ? '' : '<td>From</td>'}<td>Score</td><td>Result</td></tr>${[...X].sort((a, b) => b.T - a.T).slice(0, 200).map(x => { const p = pc(x);
      return `<tr><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ CALL' : '▼ PUT'}</td>${sc ? '' : `<td>${x.ls ? '🔶 ' + (x.tf / 60) + 'm' : x.src ? '📥 TG' : '✋ you'}</td>`}<td${p != null && p >= STRONG ? ` style="color:${STC};font-weight:800"` : ''}>${p != null ? (p >= STRONG ? '💎 ' : '') + p + '%' : '–'}${sc && x.skip ? ' · vetoed' : ''}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}</td></tr>`; }).join('')}</table></div>`;
    const st = M(C.filter(x => (pc(x) || 0) >= STRONG));
    const cbox = `<div style="border:3px solid #2fd3a0;border-radius:12px;padding:8px 10px;margin:6px 0;background:#0b3a30">` +
      `<div style="font-size:16px;font-weight:800;color:#2fd3a0">✅ CONFIRMED · ${sc ? 'voice call' : lv ? 'Live: bot GO + Desk GO' : 'GO'}</div>` +
      `<div style="font-size:15px;margin:4px 0">${rate(M(C))} <span class="m">· 💎 94%+ ${rate(st)} · today ${(t => t.length ? W(t) + '/' + t.length : '0')(M(tdy(C)))} · break-even ${pct(B)}</span></div>` +
      (C.length ? tbl(C, 300) : `<div class="m">No confirmed trades yet.</div>`) + `</div>`;
    const nbox = `<div style="margin-top:8px;opacity:.85"><div style="font-size:14px;font-weight:700;color:#ffb4a8">✖ NOT CONFIRMED · ${sc ? 'vetoed or under ' + FIN() + '%' : lv ? 'bot and Desk did not both say GO' : 'NO GO'}</div>` +
      `<div style="font-size:14px;margin:4px 0">Would have won ${rate(M(N))} <span class="m">· today ${(t => t.length ? W(t) + '/' + t.length : '0')(M(tdy(N)))}</span></div>` +
      (N.length ? tbl(N, 220) : '<div class="m">None yet.</div>') + `</div>`;
    return top + cbox + nbox + `<div class="m">Counted from Desk 2.23.0 on. The result is the trade candle, from its open to its close.</div>`;
  }
  function scCsv() {
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const out = [['date', 'entry_time', 'pair', 'side', 'score_pct', 'your_level', 'strong', 'result', 'entry', 'exit', 'payout', 'vetoed', 'filters_warned', 'glance_same_way', 'glance_against']].concat(get('scl', scl).map(x => {
      const d = new Date(x.T * 1000); return [d.toLocaleDateString(), d.toLocaleTimeString(), nice(x.a), x.dir > 0 ? 'CALL' : 'PUT', x.pct, x.lvl, isStrong(x.pct) ? 'yes' : '', x.res || '', x.en ?? '', x.ex ?? '', x.pay || '', x.skip ? 'yes' : '', (x.fb || []).map(k => SCF[k]).join(' + '), x.gl ? x.gl.s.map(g => GLN[g] || g).join(' + ') : '', x.gl ? x.gl.o.map(g => GLN[g] || g).join(' + ') : '']; }));
    const u = URL.createObjectURL(new Blob([out.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' })), el = document.createElement('a');
    el.href = u; el.download = 'score-alerts-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  function scListHTML() {
    if (!scl.length) return '';
    return `<div class="m" style="margin-top:8px;color:#e6f4f8"><b>📊 Score alerts</b> · ${esc(scAlStats().replace(/^Score alerts,?\s*/, ''))}</div><table>${scl.slice(-10).reverse().map(x => `<tr><td>${hm(x.T)}</td><td>${nice(x.a)}</td><td>${x.pct}%</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? 'CALL' : 'PUT'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${x.skip ? 'skipped · ' : ''}${x.res || (qNow() > x.T + x.exp + 30 ? 'open the pair to measure' : 'running')}${x.src ? ' ·c' : ''}</td></tr>`).join('')}</table>${scl.some(x => x.src) ? '<div class="m">·c = measured from the candle (live prices were missed)</div>' : ''}`;
  }
  // 2.19.3: totals count this setup only (the glance patterns in use when the alert was sent); all time beside it
  const GVc = () => GL.map(x => x[0] + ':' + glRole(x[0])).join();
  // alerts sent by 2.19.2 have no tag: they start at the first alert whose glance used swing-level touch or RSI hook
  setTimeout(() => { try { if (scl.some(x => x.gv)) return; const g2 = scl.filter(x => x.gl && [...x.gl.s, ...x.gl.o].some(g => g === 'sw' || g === 'rh')); if (!g2.length) return;
    const T0 = Math.min(...g2.map(x => x.T)); for (const x of scl) if (x.T >= T0) x.gv = GVc(); scSave(); } catch (e) {} }, 0);
  function scAlStats() {
    const m = L => L.filter(x => !x.skip && (x.res === 'win' || x.res === 'loss')), all = m(scl), cur = m(scl.filter(x => x.gv === GVc()));
    if (!all.length) return 'Score alerts: none measured yet';
    const wn = L => L.filter(x => x.res === 'win').length, pays = cur.filter(x => x.pay).map(x => x.pay), av = pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : null;
    const at = all.length > cur.length ? ` · all time ${wn(all)}/${all.length}` : '';
    return (cur.length ? `Score alerts, this setup: ${wn(cur)}/${cur.length} won (${pct(wn(cur) / cur.length)})` : 'Score alerts, this setup: none measured yet') + at + (av ? ' · break-even ' + pct(be(av)) : '');
  }
  // 2.19.1: name the glance patterns and checks in the Telegram score messages, and keep a record of each
  const glLines = gl => !gl ? 'Glance: not enough 1m candles' : (gl.s.length ? '✅ Same way: ' + gl.s.map(g => GLN[g] || g).join(', ') : '') + (gl.s.length && gl.o.length ? '\n' : '') + (gl.o.length ? '⛔ Against: ' + gl.o.map(g => GLN[g] || g).join(', ') : '') || 'Glance: no pattern';
  const ckLine = chk => chk && chk.length ? 'Checks: ' + chk.filter(c => !c.startsWith('·')).map(c => (c.startsWith('✓') ? '✓' : '✗') + ' ' + c.slice(2)).join('  ') : '';
  const wl = L => { const w = L.filter(x => x.res === 'win').length; return L.length ? `${w}W ${L.length - w}L (${pct(w / L.length)})` : 'none yet'; };
  // this alert's patterns, with each one's record so far
  function glRecLine(x) {
    const d = scl.filter(y => !y.skip && (y.res === 'win' || y.res === 'loss') && y.gl); if (!x.gl) return '';
    const parts = x.gl.s.map(g => (GLN[g] || g) + ' same way ' + wl(d.filter(y => y.gl.s.includes(g)))).concat(x.gl.o.map(g => (GLN[g] || g) + ' against ' + wl(d.filter(y => y.gl.o.includes(g)))));
    return parts.length ? 'So far: ' + parts.join(' · ') : 'So far, no pattern: ' + wl(d.filter(y => !y.gl.s.length && !y.gl.o.length));
  }
  // /glance: every pattern and check, won/lost so far
  function glReport() {
    const d = scl.filter(y => !y.skip && (y.res === 'win' || y.res === 'loss') && y.gl), fr = scFRep(); if (!d.length) return '📊 <b>Score alerts by pattern</b>\nNo results yet.' + (fr ? '\n<b>Filters</b> (this setup)\n' + esc(fr) : '');
    const row = (lab, L) => L.length ? `${lab}: ${wl(L)}` : '';
    const pays = d.filter(x => x.pay).map(x => x.pay), av = pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : null;
    const KS = Object.keys(GLN), g1 = KS.map(g => row(esc(GLN[g] || g) + ' same way', d.filter(y => y.gl.s.includes(g)))).filter(Boolean);
    const g2 = KS.map(g => row(esc(GLN[g] || g) + ' against', d.filter(y => y.gl.o.includes(g)))).filter(Boolean);
    const ck = {}; for (const y of d) for (const c of y.chk || []) { if (c.startsWith('·')) continue; const k = c.slice(2) + (c.startsWith('✓') ? ' ✓' : ' ✗'); (ck[k] = ck[k] || []).push(y); }
    return `📊 <b>Score alerts by pattern</b> (${d.length} results${av ? ', break-even ' + pct(be(av)) : ''})\n<b>Glance, same way</b>\n${g1.join('\n') || 'none yet'}\n<b>Glance, against</b>\n${g2.join('\n') || 'none yet'}\n${row('No pattern', d.filter(y => !y.gl.s.length && !y.gl.o.length))}\n<b>Checks</b> (✓ passed, ✗ failed)\n${Object.keys(ck).sort().map(k => row(esc(k), ck[k])).join('\n')}\n<b>Warn patterns as a veto</b> (${esc(GL.filter(x => glRole(x[0]) === 'w').map(x => GLN[x[0]]).join(', ') || 'none set')}, all results)\nA warn pattern against: ${wl(d.filter(y => y.gl.o.some(g => glRole(g) === 'w')))}\nNone against: ${wl(d.filter(y => !y.gl.o.some(g => glRole(g) === 'w')))}\n${fr ? '<b>Filters</b> (this setup, sent and skipped)\n' + esc(fr) + '\n' : ''}<i>Small numbers mean little: wait for 30+ results on a pattern before trusting it.</i>`;
  }
  /* ---- ⚡ Trend pause, 15 s candles (2.18.2, Binodex only, its own switch) ----
     quick trend: 3+ of the last 4 closed 15s candles go the trend's way, rising (falling) 2+ normal candles in total, the last one
     with the trend; pause candle: against the trend (red in an uptrend), a wick on the trend side at least as long as its body,
     giving back at most half of the candle before. Signal at the pause candle's close: CALL in an uptrend (PUT in a downtrend),
     entry on the next candle, 30 s (2 candles) or 15 s. Required: the 1m trend agrees. 5m, RSI and MACD are shown and saved with
     every signal, not required: the stats show whether they help. A heads-up 5 s before the close when the forming candle looks like a pause. */
  let tpl = get('tpl', []), tpA = null; const tpRdy = {};
  const tpSave = () => { tpl = tpl.slice(-500); put('tpl', tpl); };
  function tpFind(k, f) {   // k = closed 15s candles; f = a candle to test as the pause (the forming one for the heads-up)
    const L = f ? k.concat([f]) : k, n = L.length; if (n < 13) return null;
    const p = L[n - 1], pr = L.slice(n - 5, n - 1), base = L.slice(Math.max(0, n - 21), n - 1);
    const avg = base.reduce((s, c) => s + (c.h - c.l), 0) / base.length; if (!(avg > 0)) return null;
    for (const d of [1, -1]) {
      const wit = c => d > 0 ? c.c > c.o : c.c < c.o, cnt = pr.filter(wit).length, move = d * (pr[3].c - pr[0].o), prv = pr[3];
      if (cnt < 3 || !wit(prv) || move < 2 * avg) continue;
      const body = d * (p.o - p.c); if (!(body > 0)) continue;                       // against the trend
      const wick = d > 0 ? Math.min(p.o, p.c) - p.l : p.h - Math.max(p.o, p.c);      // wick on the trend side
      if (wick < body) continue;
      if (d * (p.c - (prv.o + (prv.c - prv.o) / 2)) < 0) continue;                    // gives back at most half of the candle before
      return { d, move: move / avg, wick: wick / body, avg };
    }
    return null;
  }
  function tpChecks(a, d) { const r = chJudge(a, d); if (r.wait) return null; return r.C.slice(0, 4).map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k); }
  function tpClose(n) {
    if (!+cfg.tp || !isLive(n)) return; const a = A[n], k = a.k[15], p = k[k.length - 1]; if (!p) return;
    const m = tpFind(k); if (!m) return;
    const T = p.t + 15, exp = +cfg.tp, chk = tpChecks(a, m.d) || [], take = !!chk.length && chk[0][0] === '✓';
    const rec = { id: 'tp:' + n + ':' + T, a: n, dir: m.d, T, exp, pay: payOf(n), take, chk, mv: +m.move.toFixed(1) };
    if (tpl.some(x => x.id === rec.id)) return;
    tpl.push(rec); tpSave(); chTrack[rec.id] = { x: { id: rec.id, T, exp, dir: m.d }, n, lastQ: a.px, tp: true };
    if (!take) return;                                                               // saved for the stats, no alert (1m trend against)
    tpA = rec; chBeep(rec.id, 'tp'); flashTitle(rec, `⚡ ${m.d > 0 ? '▲ CALL' : '▼ PUT'} ${nice(n)} NOW`); drawTp(); bigShow(rec, 'tp');
    if (tgLead && cfg.tgChat && cfg.tgSig) tgA(`${tgC(m.d)} ⚡ <b>Trend pause: ${m.d > 0 ? 'CALL' : 'PUT'} ${esc(nice(n))}</b> · 15s candles · ${exp}s trade · enter NOW (${hms(T)})${rec.pay ? ' · ' + rec.pay + '%' : ''}\n${esc(chk.join('\n'))}\n<i>Not a tested signal. ${esc(tpStatsTxt())}</i>`);
  }
  function tpReady() {   // heads-up: forming 15s candle already looks like a pause, 5 s or less before it closes
    if (!BDX || !+cfg.tp) return; const now = qNow();
    for (const n in A) { if (!isLive(n)) continue; const a = A[n], f = a.f[15]; if (!f) continue;
      const left = f.t + 15 - now; if (left > 5 || left < 1 || tpRdy[n] === f.t) continue;
      const m = tpFind(a.k[15], f); if (!m) continue; const chk = tpChecks(a, m.d); if (!chk || chk[0][0] !== '✓') continue;
      tpRdy[n] = f.t; chBeep('tpr:' + n + ':' + f.t, 'tpr'); tpA = { rdy: true, a: n, dir: m.d, T: f.t + 15 }; drawTp(); }
  }
  function tpRes(m) { tpl = get('tpl', tpl); const x = tpl.find(y => y.id === m.id); if (!x || x.res) return; x.en = m.en; x.ex = m.ex; x.res = m.res; tpSave();
    if (tpA && tpA.id === x.id) { tpA = x; drawTp(); }
    if (x.take && tgLead && cfg.tgChat && cfg.tgSig) tgA(`⚡ Trend pause ${x.dir > 0 ? 'CALL' : 'PUT'} ${esc(nice(x.a))}: ${x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW'}\n${esc(tpStatsTxt())}`); }
  const wr = L => { const d = L.filter(x => x.res === 'win' || x.res === 'loss'), w = d.filter(x => x.res === 'win').length; return d.length ? `${w}/${d.length} (${pct(w / d.length)})` : '0'; };
  function tpStatsTxt() { const L = get('tpl', tpl); return `Taken ${wr(L.filter(x => x.take))} · skipped (1m against) ${wr(L.filter(x => !x.take))}`; }
  function tpStatsHTML() {
    const L = get('tpl', tpl).filter(x => x.res === 'win' || x.res === 'loss'); if (!L.length) return 'No results yet: every signal is scored, also the skipped ones.';
    const pay = L.map(x => x.pay).filter(Boolean), avgPay = pay.length ? pay.reduce((s, v) => s + v, 0) / pay.length : cfg.pay;
    const NM = ['5m trend', 'RSI', 'MACD'], rows = NM.map((nm, i) => { const T = L.filter(x => x.take && x.chk[i + 1]); return `${nm}: passed ${wr(T.filter(x => x.chk[i + 1][0] === '✓'))} · failed ${wr(T.filter(x => x.chk[i + 1][0] === '✗'))}`; });
    return `${esc(tpStatsTxt())} · break-even ${pct(be(avgPay))} at ${Math.round(avgPay)}%<br>Taken signals by check: ${rows.join(' · ')}<br>Trust it only after 50+ taken results above break-even.`;
  }
  function drawTp() {
    if (!root) return; const el = $('tpa'); if (!el) return; const now = qNow(), x = tpA;
    if (!x || now > x.T + (x.exp || 0) + 20 || (x.rdy && now > x.T + 3)) { el.style.display = 'none'; return; }
    const up = x.dir > 0, col = up ? '#2fd3a0' : '#ff6b70';
    el.style.display = ''; el.style.borderColor = x.rdy ? '#ffd84a' : col; el.classList.toggle('scgo', !x.rdy && now < x.T + 3);
    el.innerHTML = x.rdy ? `<div class="m">⚡ Trend pause · get ready</div><div style="font-size:20px;font-weight:900;color:#ffd84a">${up ? '▲ CALL' : '▼ PUT'} soon? <span style="color:#e6f4f8;font-size:16px">${nice(x.a)}</span></div><div>the pause candle closes in ${Math.max(0, Math.ceil(x.T - now))}s: the signal comes only if it still qualifies</div>`
      : `<div class="m">⚡ Trend pause · 15s candles · not a tested signal · tap to close</div><div style="font-size:24px;font-weight:900;color:${col}">${up ? '▲ CALL' : '▼ PUT'} <span style="color:#e6f4f8;font-size:18px">${nice(x.a)}</span></div>` +
        `<div>${now < x.T + 3 ? '<b>ENTER NOW</b>' : x.res ? (x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW') + ` · ${px(A[x.a], x.en)} → ${px(A[x.a], x.ex)}` : `in the trade · ends in ${Math.max(0, Math.ceil(x.T + x.exp - now))}s`} · ${x.exp}s trade${x.pay ? ' · ' + x.pay + '%' : ''}</div>` +
        `<div style="text-align:left;font-size:12px;margin-top:3px">${x.chk.map((c, i) => `<div style="color:${c[0] === '✓' ? '#2fd3a0' : c[0] === '✗' ? (i ? '#ffd84a' : '#ff6b70') : '#9cc0cc'}">${esc(c)}${i ? '' : ' (required)'}</div>`).join('')}</div>`;
  }
  // 2.18.1: score level reached: tab title flashes and a system notification (if allowed in Settings) shows over other windows
  function scNote(x) {
    const t = `📊 ${x.pct}% ${x.dir > 0 ? '▲ CALL' : '▼ PUT'} ${nice(x.a)}`;
    flashTitle(x, t);
    if (cfg.dn && typeof Notification !== 'undefined' && Notification.permission === 'granted') try {
      const nt = new Notification(t + ' · score level reached', { body: `Enter at ${hms(x.T)} · 1m trade${x.pay ? ' · ' + x.pay + '%' : ''}\n${x.chk.map(c => c.replace(/^· /, '– ')).join('\n')}`, tag: x.id, requireInteraction: false });
      nt.onclick = () => { try { window.focus(); } catch (e) {} nt.close(); }; setTimeout(() => nt.close(), 20000);
    } catch (e) {}
  }
  // 2.20.2: get ready in the panel (Score mode): which candle to enter, live score; NOT CONFIRMED shows 6 s, then goes
  function drawRdy(now) {
    const el = $('scr'); if (!el) return;
    const L = Object.keys(scPre).map(n => Object.assign({ n }, scPre[n])).filter(p => p.no ? now < p.noAt + 6 : !p.done && now < p.T).sort((a, b) => a.T - b.T);
    if (!L.length) { el.style.display = 'none'; return; }
    el.style.display = ''; el.innerHTML = L.map(p => {
      if (p.no) return `<div style="color:#c9d6dc"><b style="color:#ffd84a">✖ NOT CONFIRMED</b> · ${p.d > 0 ? 'CALL' : 'PUT'} ${nice(p.n)} · <b>do not enter ${hms(p.T)}</b><div class="m">${esc(p.no)}</div></div>`;
      const S = liveScore(p.n, p.d), up = p.d > 0;
      return `<div class="m" style="color:#ffd84a">⏳ GET READY · wait for the final alert</div><div style="font-size:20px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${up ? '▲ CALL' : '▼ PUT'} <span style="color:#e6f4f8;font-size:16px">${nice(p.n)}</span> <span style="font-size:15px">${S ? S.pct + '%' : ''}</span></div>` +
        `<div style="font-size:17px;font-weight:900;color:#ffd84a">Enter the ${hms(p.T)} candle · in ${Math.max(0, Math.ceil(p.T - now))}s</div><div class="m">final alert at ${hms(p.T - scS())}${S && S.pct < +cfg.scAl ? ' · <span style="color:#ff6b70">score now under your level</span>' : ''}</div>`;
    }).join('<hr style="border:0;border-top:1px solid #444;margin:6px 0">');
  }
  // 2.20.2: one signal box in the panel, right above the two score boxes. Per candle: GET READY (which candle to enter),
  // then NO TRADE (shown 8 s) or the CALL / PUT alert with its % (💎 STRONG at 94%+), shown until 10 s into the trade
  // 2.20.6: the same card for Manual mode (your UP / DOWN or a channel signal): CHECKING -> GO (CALL/PUT %, 💎 STRONG at 94%+)
  // or NO GO, cleared soon after
  function manBox() {
    if (!MM() || !man || manNote) return '';
    const now = qNow(), up = man.dir > 0, side = up ? '▲ CALL' : '▼ PUT', src = man.src ? `<div style="font-weight:800;color:#4aa3ff">📡 from ${esc(man.src)}</div>` : '';
    const card = (bd, bg, inner, cls) => `<div class="${cls || ''}" style="border:3px ${bd};border-radius:12px;padding:8px;margin-bottom:8px;background:${bg};text-align:center">${src}${inner}</div>`;
    if (man.late) return now < man.T + 8 ? card('solid #7a8a93', '#1d2529', `<div style="font-size:22px;font-weight:900;color:#ffd84a">⏱ TOO LATE</div><div style="font-size:16px;font-weight:800;color:#e6f4f8">${side} ${nice(man.a)} · skip the ${hms(man.T)} candle</div>`) : '';
    const k = man.kind || 'wait', r = man.r || { wait: true };
    const rec = man.frozen ? manl.find(y => y.id === man.id) : null, S = rec ? scoreOf(rec.chk, rec.gl) : (() => { try { return liveScore(man.a, man.dir); } catch (e) { return null; } })(), p = S ? S.pct : null;
    const enter = now < man.T ? `ENTER AT ${hms(man.T)} <span style="color:#ffd84a">· in ${Math.max(0, Math.ceil(man.T - now))}s</span>` : `In the trade · entered ${hms(man.T)}`;
    if (!man.frozen) return card('dashed #ffd84a', '#2a2a10',
      `<div style="font-size:15px;font-weight:900;color:#ffd84a">⏳ CHECKING · final answer at ${hms(man.T - FINAL_S)} (in ${Math.max(0, Math.ceil(man.T - FINAL_S - now))}s)</div>
       <div style="font-size:22px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${side} ${p != null ? p + '%' : ''} <span style="color:#e6f4f8;font-size:16px">${nice(man.a)}</span></div>
       <div style="font-size:15px;font-weight:800;color:${k === 'ok' ? '#2fd3a0' : k === 'no' ? '#ff6b70' : '#9cc0cc'}">${k === 'ok' ? 'GO so far' : k === 'no' ? 'NO GO so far' : r.wait ? `collecting ${BTN()} candles…` : 'checking…'}</div>
       <div style="font-size:24px;font-weight:900;color:#fff">${enter}</div>`);
    if (k === 'ok' && now < man.T + 10) { const st = isStrong(p), col = st ? STC : up ? '#2fd3a0' : '#ff6b70';
      return card('solid ' + col, st ? '#2a1640' : up ? '#0c3a2e' : '#3a1418',
      `${st ? `<div style="font-size:18px;font-weight:900;color:${STC}">💎 STRONG ${up ? 'BUY' : 'SELL'}</div>` : ''}<div style="font-size:16px;font-weight:900;color:#e6f4f8">✅ GO</div>
       <div style="font-size:30px;font-weight:900;color:${col}">${side}${p != null ? ' ' + p + '%' : ''}</div>
       <div style="font-size:16px;font-weight:800;color:#e6f4f8">${nice(man.a)} · ${tfn(man.exp)} trade${man.pay ? ' · ' + man.pay + '%' : ''}</div>
       <div style="font-size:24px;font-weight:900;color:#fff">${enter}</div>`, now < man.T ? (st ? 'stp' : 'scg') : ''); }
    if (k === 'no' && now < man.T + 3) { const bad = r.C ? r.C.filter(c => !c.ok && !c.opt).map(c => c.k) : [];
      return card('solid #7a8a93', '#1d2529', `<div style="font-size:22px;font-weight:900;color:#ffd84a">✖ NO GO</div>
       <div style="font-size:16px;font-weight:800;color:#e6f4f8">${side}${p != null ? ' ' + p + '%' : ''} ${nice(man.a)} · do not enter ${hms(man.T)}</div>${bad.length ? `<div class="m">${esc(bad.join(' · '))}</div>` : ''}`); }
    if (k === 'wait' && now < man.T + 3) return card('solid #7a8a93', '#1d2529', `<div style="font-size:18px;font-weight:900;color:#ffd84a">✖ NO ANSWER</div><div class="m">${nice(man.a)}: not enough 1m candles. Skip it.</div>`);
    return '';
  }
  // 2.20.7: the card under the candle counter (Score and Manual): waiting -> get ready / checking -> skip, signal or strong
  // 2.20.8: two compact cards under the signal card: your 5 checks (CALL and PUT side by side) and the chart glance (7 chips)
  // 2.20.14 / 2.20.17 special set-ups shown as a pop-up banner in the glance card, each with its own results:
  //   lr 💎 LEVEL + ROUND NUMBER (purple): trade = the next 1m candle
  //   dr 🔶 DOUBLE REJECTION (amber): two candles rejected at the same (nearest) line → reversal, trade = 5 min from the next candle
  // Every pop-up is measured as if taken, other filters and the trend ignored. One per pop-up; if it stays on and a NEW forming
  // candle (30 s+) shows the setup again, that counts too. 'gone' = it popped down before the entry candle opened.
  const SPX = { lr: { nm: '💎 Level + round number', col: '#c77dff', exp: 60, key: 'lrl', file: 'level-round' },
    dr: { nm: '🔶 Double rejection', col: '#ff9f43', exp: 300, key: 'drl', file: 'double-rejection' },
    rf: { nm: '📉 RSI 25/75 fade', col: '#4dabf7', exp: 300, key: 'rfl', file: 'rsi-fade' } };
  const SPST = { lr: {}, dr: {}, rf: {} }, SPL = { lr: get('lrl', []), dr: get('drl', []), rf: get('rfl', []) };
  const spSave = kd => { SPL[kd] = SPL[kd].slice(-500); put(SPX[kd].key, SPL[kd]); };
  let lrl = SPL.lr; const lrSave = () => { SPL.lr = lrl; spSave('lr'); lrl = SPL.lr; };   // (2.20.16 names kept)
  // 2.20.18: the Desk's overall score for the set-up's side is recorded with each pop-up (the last value before the entry candle)
  const spLvl = () => +cfg.scAl > 0 ? +cfg.scAl : 85;   // your score level (Score mode), or 85% when it is Off
  const spScore = (n, d) => { try { const S = liveScore(n, d); return S ? S.pct : undefined; } catch (e) { return undefined; } };
  function spRec(kd, n, g, t) { const T = Math.floor(t / 60) * 60 + 60, id = kd + ':' + n + ':' + T, sc = spScore(n, g.d);
    { const y0 = SPL[kd].find(x => x.id === id); if (y0 && y0.dir === g.d) { if (!y0.res && sc != null && y0.sc !== sc) { y0.sc = sc; y0.lvl = spLvl(); y0.cm = g.col == null ? y0.cm : g.col ? 1 : 0; spSave(kd); } return; } }
    SPL[kd] = get(SPX[kd].key, SPL[kd]); const L = SPL[kd], y = L.find(x => x.id === id);
    if (y) { if (y.dir !== g.d && !y.res) { y.dir = g.d; y.flip = 1; delete y.gone; spSave(kd); } else if (g.col != null && !y.res && y.cm !== (g.col ? 1 : 0)) { y.cm = g.col ? 1 : 0; spSave(kd); } }
    else { L.push({ id, a: n, dir: g.d, T, exp: SPX[kd].exp, pay: payOf(n), sc, lvl: spLvl(), L: g.L, S: g.S, on: g.on || undefined, cm: g.col == null ? undefined : g.col ? 1 : 0, pb: kd === 'dr' ? 1 : undefined, sec: Math.floor(t % 60) }); spSave(kd); }
    if (kd === 'lr') lrl = SPL.lr; }
  function spGone(kd, n, t) { SPL[kd] = get(SPX[kd].key, SPL[kd]); const y = SPL[kd].find(x => x.a === n && x.T > t && !x.res); if (y) { y.gone = 1; spSave(kd); } if (kd === 'lr') lrl = SPL.lr; }
  // 2.20.20 RSI 25/75 FADE (recorded only, no pop-up): when a 1m candle CLOSES with RSI(14) just crossing above 75 → PUT,
  // just crossing below 25 → CALL, entry at the next candle's open. One trade per RSI move: the candle before was inside
  // 25–75, and no earlier RSI-fade trade on the pair is still running. Measured at 1, 3 and 5 minutes.
  const rfLast = {};
  function rfScan() {
    const t = qNow();
    for (const n in A) { if (!isLive(n)) continue; const k = A[n].k[60]; if (!k || k.length < 60) continue; const c = k[k.length - 1], T = c.t + 60;
      if (rfLast[n] === c.t) continue; rfLast[n] = c.t; if (t - T > 30) continue;   // only a candle that closed just now
      const R = rsi(k.slice(-300).map(x => x.c)), r = R[R.length - 1], r0 = R[R.length - 2]; if (isNaN(r) || isNaN(r0)) continue;
      const d = r > 75 && r0 <= 75 ? -1 : r < 25 && r0 >= 25 ? 1 : 0; if (!d) continue;
      SPL.rf = get('rfl', SPL.rf); if (SPL.rf.some(x => x.a === n && T - x.T < 300)) continue;
      SPL.rf.push({ id: 'rf:' + n + ':' + T, a: n, dir: d, T, exp: 300, pay: payOf(n), sc: spScore(n, d), lvl: spLvl(), L: c.c, rs: +r.toFixed(1), sec: Math.floor(t % 60) }); spSave('rf'); } }
  function spFill() {
    const now = qNow();
    for (const kd in SPX) { let ch = 0;
      for (const x of SPL[kd]) { if (x.res || now < x.T + x.exp + 3) continue;
        const a = A[x.a], k = a && a.k[60]; if (!k || !k.length) continue; const nC = Math.max(1, Math.round(x.exp / 60)), i = k.findIndex(c => c.t === x.T);
        if (i < 0 || i + nC - 1 >= k.length || k[i + nC - 1].t !== x.T + (nC - 1) * 60) continue;
        x.en = k[i].o; x.ex = k[i + nC - 1].c; x.res = x.ex === x.en ? 'draw' : Math.sign(x.ex - x.en) === x.dir ? 'win' : 'loss';
        if (nC > 1) x.r1 = k[i].c === k[i].o ? 'draw' : Math.sign(k[i].c - k[i].o) === x.dir ? 'win' : 'loss';   // the same pop-up on the next 1m candle alone
        if (nC >= 3 && k[i + 2].t === x.T + 120) x.r3 = k[i + 2].c === k[i].o ? 'draw' : Math.sign(k[i + 2].c - k[i].o) === x.dir ? 'win' : 'loss';   // 3 minutes
        ch = 1; }
      if (ch) spSave(kd); }
    lrl = SPL.lr;
  }
  const lrFill = spFill;
  function spResHTML(kd) {
    const X = SPX[kd], L0 = SPL[kd], tl = X.exp === 60 ? '1 min' : X.exp / 60 + ' min', bg = kd === 'lr' ? '#2a164533' : '#3a240033';
    if (!L0.length && kd === 'rf') return `<div class="rh" style="margin-top:10px"><b style="color:${X.col}">${X.nm}</b></div><div class="m">No RSI moves yet. Recorded when a 1m candle closes with RSI(14) just past 25 (CALL) or 75 (PUT), one per move, measured at 1, 3 and 5 minutes from the next candle. No pop-up.</div>`;
    if (!L0.length) return `<div class="rh" style="margin-top:10px"><b style="color:${X.col}">${X.nm}</b></div><div class="m">No pop-ups yet. Each one is measured as if taken: its direction, ${tl} from the next 1m candle, other filters and the trend ignored.</div>`;
    const M = L => L.filter(x => x.res === 'win' || x.res === 'loss'), W = L => L.filter(x => x.res === 'win').length;
    const pays = L0.filter(x => x.pay).map(x => x.pay), B = be(pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : cfg.pay);
    const rate = L => L.length ? `<b class="${W(L) / L.length > B ? 'up' : 'dn'}">${W(L)}W ${L.length - W(L)}L · ${pct(W(L) / L.length)}</b>` : '<span class="m">none yet</span>';
    const rate1 = L => rate(L.filter(x => x.r1 === 'win' || x.r1 === 'loss').map(x => ({ res: x.r1 })));
    const all = M(L0), kept = all.filter(x => !x.gone), gone = all.filter(x => x.gone), today = new Date().toDateString(), td = all.filter(x => new Date(x.T * 1000).toDateString() === today);
    let run = 0, mx = 0; for (const x of all) { if (x.res === 'loss') { run++; mx = Math.max(mx, run); } else run = 0; }
    const units = all.reduce((u, x) => u + (x.res === 'win' ? (x.pay || cfg.pay) / 100 : -1), 0);
    const byP = [...new Set(all.map(x => x.a))].map(a => [a, all.filter(x => x.a === a)]).sort((p, q) => q[1].length - p[1].length);
    const dt = t => { const d = new Date(t * 1000); return (d.toDateString() === today ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ') + hm(t); };
    const rt = x => x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : x.res === 'draw' ? '➖ DRAW' : qNow() < x.T + x.exp + 5 ? '⏳ running' : '… open the pair';
    return `<div class="rh" style="margin-top:10px"><b style="color:${X.col}">${X.nm}</b><button data-r="${kd}csv">Export CSV</button><button data-r="${kd}clr">Clear</button></div>` +
      `<div style="font-size:14px;margin:4px 0;border:1px solid ${X.col};border-radius:8px;padding:4px 8px;background:${bg}">${kd === 'rf' ? 'All RSI moves (5 min)' : 'All pop-ups'}: ${rate(all)} <span class="m">· break-even ${pct(B)} · ${units >= 0 ? '+' : ''}${units.toFixed(2)} units · today ${td.length ? W(td) + 'W ' + (td.length - W(td)) + 'L' : '0'} · longest losing run ${mx}</span></div>` +
      (kd === 'rf' ? `<div style="font-size:13px;margin:3px 0">By trade length: 1 min ${rate1(L0)} · 3 min ${rate(L0.filter(x => x.r3 === 'win' || x.r3 === 'loss').map(x => ({ res: x.r3 })))} · 5 min ${rate(all)} · ▲ CALL (RSI under 25) ${rate(all.filter(x => x.dir > 0))} · ▼ PUT (RSI over 75) ${rate(all.filter(x => x.dir < 0))}</div><div class="m">One trade per RSI move: recorded when a 1m candle closes with RSI(14) just past 25 or 75, entry at the next candle, no pop-up. Backtest on 48 h of USD/BRL OTC: 1 min 70% (28W 12L), 5 min 57% (20W 15L).</div>` : `<div class="m">Still showing at entry ${rate(kept)} · popped down before entry ${rate(gone)}`) + (kd === 'dr' ? ` · on a round price ${rate(all.filter(x => x.on))} · not round ${rate(all.filter(x => !x.on))}</div><div style="font-size:13px;margin:3px 0">Colours match (▼ green→red · ▲ red→green): ${rate(all.filter(x => x.cm === 1))} · don't match ${rate(all.filter(x => x.cm === 0))}</div><div class="m">Same pop-ups on the next 1-min candle only: all ${rate1(L0)} · colours match ${rate1(L0.filter(x => x.cm === 1))} · don't match ${rate1(L0.filter(x => x.cm === 0))} · ▲ CALL ${rate(all.filter(x => x.dir > 0))} · ▼ PUT ${rate(all.filter(x => x.dir < 0))}` : '') + (kd === 'rf' ? '' : ` · measured as if taken, other filters ignored, ${tl} from the next candle</div>`) +
      (kd === 'dr' ? `<div style="font-size:13px;margin:3px 0">2nd candle a pin bar (rule from 2.20.19): ${rate(all.filter(x => x.pb))} · colours ✓ too ${rate(all.filter(x => x.pb && x.cm === 1))} · older pop-ups without the rule ${rate(all.filter(x => !x.pb))}</div>` : '') +
      // 2.20.18: double rejection with the right colours WHILE the score was validated (at or above your level) for the same side
      (kd === 'dr' ? (() => { const V = x => x.cm === 1 && x.sc != null && x.sc >= (x.lvl || spLvl()), N = x => x.cm === 1 && x.sc != null && !V(x);
        return `<div style="font-size:14px;margin:4px 0;border:2px solid #2fd3a0;border-radius:8px;padding:4px 8px;background:#0d3b2c66">⭐ Colours ✓ + score validated (≥ your level, now ${spLvl()}%): 5 min ${rate(all.filter(V))} · 1 min ${rate1(L0.filter(V))}<br><span class="m">Colours ✓ but score under the level: 5 min ${rate(all.filter(N))} · 1 min ${rate1(L0.filter(N))}</span></div>`; })() : '') +
      // 2.20.18: by the overall score at entry (the Desk's score for the set-up's side)
      (() => { const BD = [['no score', x => x.sc == null], ['under 80%', x => x.sc < 80], ['80–89%', x => x.sc >= 80 && x.sc < 90], ['90–93%', x => x.sc >= 90 && x.sc < STRONG], ['94%+', x => x.sc >= STRONG]].filter(([, f], j) => j || L0.some(f));
        if (!L0.some(x => x.sc != null)) return '<div class="m">By score: none recorded yet (pop-ups from 2.20.18 on record the score)</div>';
        const td = v => `<td>${v}</td>`, A0 = all, C1 = all.filter(x => x.cm === 1), C0 = L0.filter(x => x.cm === 1);
        return `<div style="margin-top:4px"><b style="font-size:13px">By overall score at entry</b><table><tr class="m"><td>Score</td><td>All (${tl})</td>${kd === 'dr' ? `<td>Colours ✓ (${tl})</td><td>Colours ✓ (1 min)</td>` : ''}</tr>` +
          BD.map(([nm, f]) => `<tr>${td(nm)}${td(rate(A0.filter(f)))}${kd === 'dr' ? td(rate(C1.filter(f))) + td(rate1(C0.filter(f))) : ''}</tr>`).join('') + '</table></div>'; })() +
      (byP.length > 1 ? `<div class="m">By pair: ${byP.map(([a, L]) => esc(nice(a)) + ' ' + rate(L)).join(' · ')}</div>` : '') +
      `<div style="max-height:240px;overflow:auto;margin-top:6px"><table><tr class="m"><td>Entry</td><td>Pair</td><td>Side</td><td>Score</td><td>Line</td><td>Result</td></tr>${L0.slice(-200).reverse().map(x =>
        `<tr${x.gone ? ' style="opacity:.6"' : ''}><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ CALL' : '▼ PUT'}</td><td${x.sc >= STRONG ? ` style="color:${STC};font-weight:800"` : ''}>${x.sc != null ? x.sc + '%' : '–'}</td><td>${px(A[x.a], x.L)}${kd === 'dr' && x.on ? ' <span class="m">· round</span>' : ''}${kd === 'dr' && x.cm != null ? (x.cm ? ' <span class="up">· colours ✓</span>' : ' <span class="m">· colours ✗</span>') : ''}${x.gone ? ' <span class="m">· gone</span>' : ''}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${rt(x)}${x.en != null && x.ex != null ? ' <span class="m">' + px(A[x.a], x.en) + ' → ' + px(A[x.a], x.ex) + '</span>' : ''}${x.r1 ? ' <span class="m">· 1 min ' + (x.r1 === 'win' ? 'won' : x.r1 === 'loss' ? 'lost' : 'draw') + '</span>' : ''}</td></tr>`).join('')}</table></div>` +
      (kd === 'rf' ? '' : `<div class="m">Faded rows: the banner popped down before the entry candle.</div>`);
  }
  const lrResHTML = () => spResHTML('lr') + spResHTML('dr') + spResHTML('rf');
  function spCSV(kd) { const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const out = [['date', 'entry_time', 'pair', 'side', 'score_pct', 'your_level', 'validated', 'line', 'on_round_price', 'colours_match', 'result_1min', 'trade_min', 'popped_at_sec', 'gone_before_entry', 'result', 'entry', 'exit', 'payout', 'result_3min', 'rsi']].concat(SPL[kd].map(x => { const d = new Date(x.T * 1000);
      return [d.toLocaleDateString(), d.toLocaleTimeString(), nice(x.a), x.dir > 0 ? 'CALL' : 'PUT', x.sc ?? '', x.lvl ?? '', x.cm === 1 && x.sc != null && x.sc >= (x.lvl || 85) ? 'yes' : '', x.L, x.on ? 'yes' : '', x.cm == null ? '' : x.cm ? 'yes' : 'no', x.r1 || '', (x.exp || 60) / 60, x.sec, x.gone ? 'yes' : '', x.res || '', x.en ?? '', x.ex ?? '', x.pay ?? '', x.r3 || '', x.rs ?? '']; }));
    const u = URL.createObjectURL(new Blob([out.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' })), el = document.createElement('a');
    el.href = u; el.download = SPX[kd].file + '-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  // the banner for one set-up: pops up when it appears, pops down when it goes (offset animations: the card is redrawn every second)
  function spBanner(kd, n, a, dir, G) {
    const S0 = SPST[kd], g0 = G[kd], t = qNow();
    if (g0) { if (!S0.on || S0.n !== n || S0.d !== g0.d) { Object.assign(S0, { on: 1, n, d: g0.d, since: t }); chBeep(kd + ':' + n + ':' + Math.floor(t / 60) + ':' + g0.d, kd); spRec(kd, n, g0, t); }
      else if (G.live && t % 60 >= GL_LIVE_S) spRec(kd, n, g0, t); S0.g = g0; }   // updates the score/colours of this minute's record; a new candle's set-up adds one
    else if (S0.on && S0.n === n) { S0.on = 0; S0.gone = t; spGone(kd, n, t); }
    const sh = g0 || (S0.n === n && S0.gone && t - S0.gone < 1.2 ? S0.g : null); if (!sh) return '';
    const off = (-(t - (g0 ? S0.since : S0.gone))).toFixed(2), lr = kd === 'lr';
    const anim = g0 ? `animation:lrin .45s cubic-bezier(.2,1.6,.4,1) ${off}s both,${lr ? 'stp' : 'drg'} .8s ease-in-out ${off}s infinite alternate` : `animation:lrout .9s ease-in ${off}s both`;
    const head = lr ? '💎 LEVEL + ROUND NUMBER' : '🔶 DOUBLE REJECTION', c1 = lr ? '#e9d2ff' : '#ffe2c2', c2 = lr ? '#d7b8ff' : '#ffc98f';
    const scN = spScore(n, sh.d), lv = spLvl(), val = !lr && sh.col && scN != null && scN >= lv;
    const scT = scN != null ? ` · score ${scN}% ${scN >= lv ? '✓' : '✗'} (level ${lv}%)` : '';
    const sub = lr ? `earlier ${sh.d > 0 ? 'support' : 'resistance'} ${px(a, sh.S)} on round ${px(a, sh.L)} · reversal candle turning ${sh.d > 0 ? 'up' : 'down'} · 1 min · info only`
      : `two candles rejected at ${px(a, sh.L)}${sh.on ? ' (round price)' : ''} · ${sh.cs || ''} ${sh.col ? '✓ colours match' : '✗ colours don\'t match'} · reversal ${sh.d > 0 ? 'up' : 'down'} · 5-minute trade · info only`;
    return `<div style="margin:0 0 5px;padding:5px 8px;border-radius:10px;border:${val ? '3px solid #2fd3a0' : '2px solid ' + SPX[kd].col};background:${lr ? 'linear-gradient(135deg,#3a1a5c,#1d0f30)' : 'linear-gradient(135deg,#5a3200,#2a1600)'};text-align:center;${anim}">
        <div style="font-size:15px;font-weight:900;color:${c1};letter-spacing:.02em">${head} · <span style="color:${sh.d > 0 ? '#2fd3a0' : '#ff6b70'}">${sh.d > 0 ? '▲ CALL' : '▼ PUT'}</span>${dir ? (sh.d === dir ? ' ✓' : ' ✗') : ''}</div>
        <div style="font-size:11px;color:${c2}">${sub}${scT}</div>${val ? '<div style="margin-top:3px;font-size:13px;font-weight:900;color:#2fd3a0">⭐ COLOURS ✓ + SCORE VALIDATED</div>' : ''}</div>`;
  }
  function infoCards(n, dir) {
    const a = A[n]; if (!a || !isLive(n)) return '';
    const cardS = 'border:1px solid #1b4a5c;border-radius:10px;padding:6px 8px;margin-bottom:6px;background:#0b3040';
    let out = '';
    const U = chJudge(a, 1), D = chJudge(a, -1);
    if (!U.wait && !D.wait) {
      const NM = LIVE() ? ['5m trend', '15m trend', 'RSI', 'MACD'] : ['1m trend', '5m trend', 'RSI', 'MACD', 'Strategy'];
      const det = i => { const u = U.C[i], d = D.C[i]; if (!u) return '';
        if (i === 2) return u.k.replace(/\s*\(.*\)/, '').replace(/^RSI /, '');
        if (i === 3) return u.k.replace(/^MACD /, '').replace(/its signal line/, 'signal');
        if (i === 4) return u.ok && d.ok ? 'none against' : (u.ok ? d.k : u.k).replace(/^Your strategy (shows the )?/i, '');
        return u.k.replace(/^(1m|5m|15m) trend:? ?/, '').replace(/\s*\(EMA.*\)/, '').replace(/\s*\(\d+ candles\)/, ''); };
      const mk = c => c.opt ? '<span style="color:#9cc0cc;font-size:11px">skip</span>' : `<span style="display:inline-block;width:18px;height:18px;line-height:18px;border-radius:9px;font-weight:900;font-size:12px;background:${c.ok ? '#2fd3a033' : '#ff6b7026'};color:${c.ok ? '#2fd3a0' : '#ff6b70'}">${c.ok ? '✓' : '✗'}</span>`;
      const pu = U.C.filter(c => c.ok && !c.opt).length, pd = D.C.filter(c => c.ok && !c.opt).length, tu = U.C.filter(c => !c.opt).length;
      const hl = d => dir === d ? 'background:#ffffff14;border-radius:6px;' : '';
      out += `<div style="${cardS}"><div style="display:grid;grid-template-columns:1fr 46px 46px;align-items:center;font-size:12px;gap:2px 0">
        <b style="color:#e6f4f8;font-size:13px">Your ${NM.length} checks${LIVE() ? ' · 5m' : ''}</b><b style="text-align:center;color:#2fd3a0;${hl(1)}">▲ ${pu}/${tu}</b><b style="text-align:center;color:#ff6b70;${hl(-1)}">▼ ${pd}/${tu}</b>` +
        NM.map((nm, i) => U.C[i] ? `<div style="border-top:1px solid #1b4a5c;padding-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span style="color:#e6f4f8">${nm}</span> <span class="m">${esc(det(i))}</span></div><div style="text-align:center;border-top:1px solid #1b4a5c;padding-top:2px;${hl(1)}">${mk(U.C[i])}</div><div style="text-align:center;border-top:1px solid #1b4a5c;padding-top:2px;${hl(-1)}">${mk(D.C[i])}</div>` : '').join('') + '</div></div>';
    }
    const G = glance(n);
    if (G && G.wait == null) {
      const SH = { rn: 'Round number', sw: 'Swing level', rh: 'RSI hook', ep: 'EMA 20 pullback', pw: 'Pin bar', dr: 'Double rejection', en: 'Engulfing' };
      const hits = G.out.filter(x => x.hit), up = hits.filter(x => x.hit.d > 0).length, dn = hits.length - up;
      const chip = x => { const h = x.hit, w = glRole(x.g) === 'w', c = h ? (h.d > 0 ? '#2fd3a0' : '#ff6b70') : '#1b4a5c', ag = h && dir ? (h.d === dir ? ' ✓' : ' ✗') : '';
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;border:1px solid ${c};border-radius:8px;padding:2px 6px;font-size:12px;background:${h ? c + '1f' : 'transparent'}">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${h ? '#e6f4f8' : '#7f9fab'}">${w ? '⚠' : '👍'} ${SH[x.g] || GLN[x.g] || x.g}</span><b style="color:${h ? c : '#4f6f7b'};white-space:nowrap">${h ? (h.d > 0 ? '▲ CALL' : '▼ PUT') + ag : '–'}</b></div>`; };
      const lrB = LIVE() ? '' : spBanner('lr', n, a, dir, G) + spBanner('dr', n, a, dir, G);   // 2.20.14 / 2.20.17 special set-ups (OTC modes only)
      out += `<div style="${cardS}">${lrB}<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><b style="color:#e6f4f8;font-size:13px">Chart glance</b><span class="m">${LIVE() ? '5m · ' : ''}${G.live ? 'forming ' + Math.floor(qNow() % BT()) + 's' : 'just closed'} · <b style="color:#2fd3a0">▲ ${up}</b> · <b style="color:#ff6b70">▼ ${dn}</b></span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${G.out.filter(x => SH[x.g]).map(chip).join('')}</div><div class="m" style="font-size:11px;margin-top:3px">👍 support (counts in the score) · ⚠ warn (vetoes when against)</div></div>`;
    }
    return out;
  }
  // 2.20.13: result card under the glance card: in the trade (counting down), then WIN / LOSS / DRAW
  function resCard() {
    const now = qNow(), L = (cfg.mode === 'score' ? scl : manl).filter(x => x.T && x.T <= now).sort((x, y) => y.T - x.T), x = L[0];
    if (!x) return '';
    const exp = x.exp || 60, end = x.T + exp, side = x.dir > 0 ? '▲ CALL' : '▼ PUT', sc = x.dir > 0 ? '#2fd3a0' : '#ff6b70';
    const tag = cfg.mode === 'score' ? (x.skip ? 'vetoed (not sent)' : x.pct != null ? 'score ' + x.pct + '%' : '') : (x.ok === true ? 'GO' : x.ok === false ? 'NO GO · not taken' : '') + (x.src && x.src !== 'candles' ? ' · 📡 ' + esc(x.src) : '');
    const what = `<b style="color:${sc}">${side}</b> <b style="color:#e6f4f8">${esc(nice(x.a))}</b> <span class="m">· ${hm(x.T)}${tag ? ' · ' + tag : ''}</span>`;
    const px = v => v == null ? '' : (+v).toFixed(Math.min(5, Math.max(2, (String(v).split('.')[1] || '').length)));
    const box = (bd, bg, body) => `<div style="border:2px solid ${bd};border-radius:12px;padding:6px 10px;margin-bottom:6px;background:${bg};text-align:center">${body}</div>`;
    if (now < end && !x.res) return box('#4aa3ff', '#0b2a40', `<div style="font-size:18px;font-weight:900;color:#4aa3ff">⏳ IN THE TRADE · result in ${Math.ceil(end - now)}s</div><div style="font-size:13px">${what}</div>`);
    if (!x.res) return now < end + 30 ? box('#1b4a5c', '#0b3040', `<div style="font-size:15px;font-weight:800;color:#9cc0cc">⌛ Waiting for the result…</div><div style="font-size:13px">${what}</div>`) : '';
    const R = ({ win: ['✅ WIN', '#2fd3a0'], loss: ['❌ LOSS', '#ff6b70'], draw: ['➖ DRAW', '#ffd84a'] }[x.res] || []).slice(); if (!R.length) return '';
    const fresh = now < end + 180;
    const nt = cfg.mode === 'score' ? x.skip : x.ok === false; if (nt) R[0] = { win: '✅ would have WON', loss: '❌ would have LOST', draw: '➖ would have been a DRAW' }[x.res];   // not taken
    return box(R[1], fresh ? R[1] + '22' : '#0b3040', `<div style="font-size:${fresh ? 24 : 16}px;font-weight:900;color:${R[1]}">${R[0]}${fresh ? '' : ' <span class="m" style="font-size:12px">· last result</span>'}</div><div style="font-size:13px">${what}</div>${x.en != null && x.ex != null ? `<div class="m" style="font-size:12px">${px(x.en)} → ${px(x.ex)}${x.src === 'candles' ? ' · from candles' : ''}</div>` : ''}`);
  }
  function drawCard() {
    const el = $('card'); if (!el) return;
    const on = cfg.mode === 'score' || MM(); if ($('sig')) $('sig').style.display = on ? 'none' : ''; if ($('pre')) $('pre').style.display = on ? 'none' : '';
    if (!on) { if (el.innerHTML) el.innerHTML = ''; { const rc = $('rcard'); if (rc && rc.innerHTML) { rc.innerHTML = ''; rc.dataset.h = ''; } } const c2 = $('cards'); if (c2 && c2.innerHTML) { c2.innerHTML = ''; c2.dataset.h = ''; } return; }
    let h = cfg.mode === 'score' ? sigBox() : manBox();
    if (!h) { const n = Object.keys(A).filter(isLive).length;
      h = `<div style="border:2px solid #1b4a5c;border-radius:12px;padding:12px 8px;margin-bottom:8px;text-align:center;background:#0b3040"><div style="font-size:20px;font-weight:900;color:#e6f4f8">${cfg.mode === 'score' ? '⏳ Waiting for a signal' : '✋ Waiting for your signal'}</div>` +
        `<div class="m">${cfg.mode === 'score' ? (+cfg.scAl ? `${n} pair${n === 1 ? '' : 's'} watched · alert at ${cfg.scAl}%+ · get ready from 30 s before the candle` : 'Pick a score level (bottom left) to get alerts') : 'Press ▲ UP or ▼ DOWN below, or a channel signal arrives: the check starts here'}</div></div>`; }
    if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; }
    { const z = cfg.mode === 'score' ? '1' : '.9'; if (el.style.zoom !== z) el.style.zoom = z; }   // 2.20.13: big card, fixed size
    const rc = $('rcard'); if (rc) { let x = ''; try { x = resCard(); } catch (e) {} if (rc.dataset.h !== x) { rc.innerHTML = x; rc.dataset.h = x; } }
    const c2 = $('cards'); if (c2) { const n = MM() && man && !man.late && A[man.a] ? man.a : sel, d = MM() && man && n === man.a ? man.dir : 0;
      let x = ''; try { x = n ? infoCards(n, d) : ''; } catch (e) {} if (c2.dataset.h !== x) { c2.innerHTML = x; c2.dataset.h = x; } }
  }
  function sigBox() {
    const now = qNow(), out = [];
    for (const n of Object.keys(scPre)) { const p = scPre[n];
      if (!p.done && now < p.T) { const S = liveScore(n, p.d), up = p.d > 0, low = S && S.pct < +cfg.scAl;
        out.push(`<div style="border:3px dashed #ffd84a;border-radius:12px;padding:8px;margin-bottom:8px;background:#2a2a10;text-align:center">
          <div style="font-size:15px;font-weight:900;color:#ffd84a">⏳ GET READY · wait for the final alert</div>
          <div style="font-size:22px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${up ? '▲ CALL' : '▼ PUT'} ${S ? S.pct + '%' : ''} <span style="color:#e6f4f8;font-size:16px">${nice(n)}</span></div>
          <div style="font-size:24px;font-weight:900;color:#fff">ENTER AT ${hms(p.T)} <span style="color:#ffd84a">· in ${Math.max(0, Math.ceil(p.T - now))}s</span></div>
          <div class="m">final alert at ${hms(p.T - scS())}${low ? ' · <b style="color:#ff6b70">score now under your level</b>' : ''}</div></div>`); }
      else if (p.no && now < p.noAt + 8) out.push(`<div style="border:3px solid #7a8a93;border-radius:12px;padding:8px;margin-bottom:8px;background:#1d2529;text-align:center">
          <div style="font-size:22px;font-weight:900;color:#ffd84a">✖ NO TRADE</div>
          <div style="font-size:16px;font-weight:800;color:#e6f4f8">${p.d > 0 ? 'CALL' : 'PUT'} ${nice(n)} · do not enter ${hms(p.T)}</div><div class="m">${esc(p.no)}</div></div>`);
    }
    const x = scA;
    if (x && !x.skip && now < x.T + 10) { const up = x.d != null ? x.d > 0 : x.dir > 0, st = isStrong(x.pct), col = st ? STC : up ? '#2fd3a0' : '#ff6b70';
      out.push(`<div class="${now < x.T ? (st ? 'stp' : 'scg') : ''}" style="border:3px solid ${col};border-radius:12px;padding:8px;margin-bottom:8px;background:${st ? '#2a1640' : up ? '#0c3a2e' : '#3a1418'};text-align:center">
          ${st ? `<div style="font-size:18px;font-weight:900;color:${STC}">💎 STRONG ${up ? 'BUY' : 'SELL'}</div>` : ''}
          <div style="font-size:30px;font-weight:900;color:${col}">${up ? '▲ CALL' : '▼ PUT'} ${x.pct}%</div>
          <div style="font-size:16px;font-weight:800;color:#e6f4f8">${nice(x.a)} · 1m trade${x.pay ? ' · ' + x.pay + '%' : ''}</div>
          <div style="font-size:24px;font-weight:900;color:#fff">${now < x.T ? `ENTER AT ${hms(x.T)} <span style="color:#ffd84a">· in ${Math.max(0, Math.ceil(x.T - now))}s</span>` : `In the trade · entered ${hms(x.T)}`}</div></div>`); }
    return out.join('');
  }
  function drawSc() {
    if (!root) return; const el = $('sca'); if (!el) return; const now = qNow(); { const r = $('scr'); if (r) r.style.display = 'none'; }
    if (cfg.mode === 'score') { el.style.display = 'none'; return; }   // 2.20.2: Score mode uses the box above the score boxes
    if (!scA || now > scA.T + scA.exp + 20) { el.style.display = 'none'; return; }
    const x = scA, up = x.dir > 0, S = scoreOf(x.chk, x.gl);
    el.style.display = ''; el.style.borderColor = isStrong(x.pct) ? STC : up ? '#2fd3a0' : '#ff6b70';
    el.innerHTML = `${isStrong(x.pct) ? '<div style="font-size:16px;font-weight:900;color:' + STC + '">💎 STRONG SIGNAL</div>' : ''}<div class="m">📊 Score alert · a glance only, not a tested signal · tap to close</div><div style="font-size:24px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${x.pct}% ${up ? '▲ CALL' : '▼ PUT'} <span style="color:#e6f4f8;font-size:18px">${nice(x.a)}</span></div>` +
      `<div>${now < x.T ? `enter at <b>${hms(x.T)}</b> · in ${Math.max(0, Math.ceil(x.T - now))}s · 1m trade` : x.res ? `${x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · ${px(A[x.a], x.en)} → ${px(A[x.a], x.ex)}` : `in the trade · ends in ${Math.max(0, Math.ceil(x.T + x.exp - now))}s`}</div>` +
      (S ? `<div class="m">${scTxt(S)}</div>` : '') + `<div style="text-align:left;font-size:12px;margin-top:3px">${x.chk.map(c => `<div style="color:${c[0] === '✓' ? '#2fd3a0' : c[0] === '✗' ? '#ff6b70' : '#9cc0cc'}">${esc(c)}</div>`).join('')}</div>` + glWarn(x.gl, x.dir);
    el.classList.toggle('scgo', now < x.T);
  }
  function manRes(m) {
    manl = get('manl', manl); const x = manl.find(y => y.id === m.id); if (x) { if (x.res) return; x.en = m.en; x.ex = m.ex; x.res = m.res; if (m.src) x.src = m.src; manSave(); }
    if (man && man.id === m.id) { man.res = m.res; man.en = m.en; man.ex = m.ex; }
    drawMan();
  }
  // a glance at the chart for the selected pair: long-wick pin bar, double rejection, round-number rejection
  // on the forming candle (once 40 s old) and the one before it, both directions. Information only: it is not part of GO / NO GO.
  // big candle: body at least 1.5x the normal candle range (ATR 14 before it) and most of the candle; its colour is its direction
  function judgeBC(a, i, I) { const body = Math.abs(I.c[i] - I.o[i]), rg = I.h[i] - I.l[i], at = I.at[i - 1] || I.at[i], d = Math.sign(I.c[i] - I.o[i]);
    return { ok: !!at && body >= 1.5 * at && body >= 0.6 * rg && (!FD || d === FD), sc: body >= 2.5 * at ? 5 : 4 }; }
  // zoom-free pin bar for the glance (2.14.10): no chart lines; the wick must be at least 2x a normal candle (ATR 14 before it)
  function glPin(a, i, I) {
    const o = I.o[i], h = I.h[i], l = I.l[i], c = I.c[i], rg = h - l, body = Math.abs(c - o), top = Math.max(o, c), bot = Math.min(o, c), at = I.at[i - 1] || I.at[i];
    let J = null;
    for (const d of (FD ? [FD] : [-1, 1])) { const wick = d < 0 ? h - top : bot - l, other = d < 0 ? bot - l : h - top, x = at ? wick / at : 0;
      const ok = !!at && rg > 0 && wick >= 2 * body && wick >= 0.6 * rg && other <= 0.25 * rg && x >= 2;
      const X = { d, ok, x, sc: x >= 3 ? 5 : 4 }; if (!J || X.ok > J.ok || (X.ok === J.ok && X.x > J.x)) J = X; }
    return J;
  }
  // engulfing (2.14.11): this candle's body covers the whole body of the candle before, opposite colours; its colour is its
  // direction. Its body must be at least half a normal candle; strong if it also covers the whole candle before (wicks too)
  function glEng(a, i, I) {
    const o = I.o[i], c = I.c[i], o1 = I.o[i - 1], c1 = I.c[i - 1], d = Math.sign(c - o), d1 = Math.sign(c1 - o1), at = I.at[i - 1] || I.at[i];
    const body = Math.abs(c - o), b1 = Math.abs(c1 - o1), top = Math.max(o, c), bot = Math.min(o, c), x = at ? body / at : 0;
    const ok = !!at && d !== 0 && d1 === -d && (!FD || d === FD) && top >= Math.max(o1, c1) && bot <= Math.min(o1, c1) && body > b1 && x >= 0.5;
    const full = top >= I.h[i - 1] && bot <= I.l[i - 1];
    return { d, ok, x, full, sc: full ? 5 : 4 };
  }
  // 2.16.6: a big candle points to a PULLBACK (the opposite way): on 581 days of USD/CAD 1m the next minutes went against a
  // big candle 51-52% of the time and with it only 48-49%
  function glBC(a, i, I) { const body = Math.abs(I.c[i] - I.o[i]), rg = I.h[i] - I.l[i], at = I.at[i - 1] || I.at[i], d = -Math.sign(I.c[i] - I.o[i]);
    return { d, ok: !!at && d !== 0 && body >= 1.5 * at && body >= 0.6 * rg && (!FD || d === FD), x: at ? body / at : 0, sc: body >= 2.5 * at ? 5 : 4 }; }
  // 2.16.6 Bollinger stretch (replaces engulfing, which tested 49-50%): the close is outside the Bollinger band (20, 2 sd),
  // pointing to a pullback: below the lower band = CALL, above the upper band = PUT. Strong outside 3 sd.
  // USD/CAD 1m test: 2 sd 51-52%, 3 sd 52-54% (3-minute trades best); a glance only, below break-even at 85% payout
  function glBB(a, i, I) {
    const u = I.bu[i], lo = I.bl[i], c = I.c[i]; if (!isFinite(u) || !isFinite(lo) || u <= lo) return { ok: false };
    const mid = (u + lo) / 2, sd = (u - mid) / 2, z = (c - mid) / sd, d = z < -2 ? 1 : z > 2 ? -1 : 0;
    return { d, z, ok: d !== 0 && (!FD || d === FD), sc: Math.abs(z) >= 3 ? 5 : 4 };
  }
  // 2.19.2: swing-level touch and RSI hook replace big candle and Bollinger stretch. With the score's checks (trend up,
  // RSI 50-75, MACD up for a CALL) those two could almost never agree with a signal, and a strong push made them say "against".
  // Swing-level touch: the last two 1m candles touched a known swing level (within 0.3 ATR) and this candle turns away
  // from it (closes that way, or its wick toward the level is at least its body). Same test as the bounce check.
  function glSW(a, i, I) {
    let J = { ok: false };
    for (const d of (FD ? [FD] : [1, -1])) { const b = bounce(I, i, d); if (b.ok) { const o = I.o[i], c = I.c[i], body = Math.abs(c - o), wk = d > 0 ? Math.min(o, c) - I.l[i] : I.h[i] - Math.max(o, c);
      J = { d, ok: true, L: b.lvl, sc: wk >= body ? 5 : 4 }; break; } }
    return J;
  }
  // RSI hook: fast RSI (7) pulled back 15+ points from its peak of the candles before (the dip) in the last 3 candles, and
  // now turns back by 3+. Measured from its own peak, not fixed levels: with the score's RSI 50-75 for a CALL, fixed 35/65
  // levels could almost never agree (simulated: 0.3% agree, 30% against; this way 13% agree, 16% against)
  function glRH(a, i, I) {
    const r = I.r7 || (I.r7 = rsi(I.c, 7)); if (!(i >= 7) || [0, 1, 2, 3, 4, 5, 6].some(k => isNaN(r[i - k]))) return { ok: false };
    const w = [r[i - 1], r[i - 2], r[i - 3]], pre = [r[i - 3], r[i - 4], r[i - 5], r[i - 6]], pk = Math.max(...pre), tr = Math.min(...pre); let J = { ok: false };
    for (const d of (FD ? [FD] : [1, -1])) { const mv = d > 0 ? pk - Math.min(...w) : Math.max(...w) - tr, ok = mv >= 15 && (d > 0 ? r[i] - r[i - 1] : r[i - 1] - r[i]) >= 3;
      if (ok) { J = { d, ok, from: d > 0 ? Math.min(...w) : Math.max(...w), now: r[i], sc: mv >= 25 ? 5 : 4 }; break; } }
    return J;
  }
  // 2.19.5 support patterns (with round number): EMA 20 pullback and break of the last candle; swing-level touch retired.
  // EMA 20 pullback: in the last 3 candles price came back to EMA 20 (within 0.25 ATR, or through it by up to 0.5 ATR)
  // and this candle closes back on the trend side, in the trend's colour (CALL: above EMA 20 and green)
  function glEP(a, i, I) {
    const e = I.e20, at = I.at[i] || I.at[i - 1]; if (!at || i < 3) return { ok: false }; let J = { ok: false };
    for (const d of (FD ? [FD] : [1, -1])) { let t = false;
      for (let j = i - 2; j <= i; j++) { const v = d > 0 ? I.l[j] - e[j] : e[j] - I.h[j]; if (v <= 0.25 * at && v >= -0.5 * at) t = true; }
      if (t && (d > 0 ? I.c[i] > e[i] && I.c[i] > I.o[i] : I.c[i] < e[i] && I.c[i] < I.o[i])) { J = { d, ok: true, x: Math.abs(I.c[i] - e[i]) / at, sc: 4 }; break; } }
    return J;
  }
  // break of the last candle: this candle's body is 0.6 ATR+ in the signal's direction and it closes beyond the candle
  // before (CALL: above its high; PUT: below its low), momentum resuming now
  function glBK(a, i, I) {
    const at = I.at[i - 1] || I.at[i]; if (!at || i < 2) return { ok: false }; let J = { ok: false };
    for (const d of (FD ? [FD] : [1, -1])) { const b = (I.c[i] - I.o[i]) * d;
      if (b >= 0.6 * at && (d > 0 ? I.c[i] > I.h[i - 1] : I.c[i] < I.l[i - 1])) { J = { d, ok: true, x: b / at, sc: b >= at ? 5 : 4 }; break; } }
    return J;
  }
  // 2.19.7 (your live results): support = round number, swing-level touch, RSI hook; warn = reversal set-ups that can
  // point against the signal: pin bar, double rejection, engulfing. EMA 20 pullback and break of last candle retired.
  const GL = [['rn', 'Round-number rejection', judgeRN], ['sw', 'Swing-level touch', glSW], ['rh', 'RSI hook', glRH], ['ep', 'EMA 20 pullback', glEP], ['pw', 'Long-wick pin bar', glPin], ['dr', 'Double rejection', judgeDR], ['en', 'Engulfing', glEng]];
  let glC = { k: '', v: null };
  // 2.15.5: every pattern must END on the current candle: the forming candle once it is 30 s old (55 s at the final
  // answer, 5 s before the next candle), else the candle that just closed. Double rejection = the candle before + this
  // one; engulfing = this one covering the one before. (Before: a pattern could also end on the candle before.)
  const GL_LIVE_S = 30;
  function glance(n) {
    const B = BT(), a = A[n], I0 = a && a.I[B], k0 = a && a.k[B]; if (!I0 || !k0 || k0.length < (B === 60 ? 58 : 52)) return { wait: k0 ? k0.length : 0 };
    const f = a.f[B], live = !!f && f.t > k0[k0.length - 1].t && qNow() - f.t >= GLS();
    const key = B + ':' + n + ':' + (+cfg.bStep || 0) + ':' + k0.length + ':' + k0[k0.length - 1].c + (live ? ':' + f.t + ':' + f.h + ':' + f.l + ':' + f.c : ''); if (glC.k === key) return glC.v;
    const k = live ? k0.concat([{ t: f.t, o: f.o, h: f.h, l: f.l, c: f.c }]) : k0, I = live ? calc(k) : I0;
    const out = [];
    for (const [g, nm, fn] of GL) {
      let hit = null;
      for (let ago = 0; ago < 1 && !hit; ago++) { const i = k.length - 1 - ago;
        for (const d of [1, -1]) { let J = null; FD = d; try { J = fn(a, i, I); } catch (e) {} finally { FD = 0; } if (J && (g === 'rn' ? J.C[0].ok && J.C[1].ok : J.ok)) { let strong = J.sc >= 5, ln = '';
              if (g === 'pw') ln = 'wick ' + J.x.toFixed(1) + '× a normal candle';
              else if (g === 'bb') { ln = 'close ' + Math.abs(J.z).toFixed(1) + ' sd ' + (J.z < 0 ? 'below' : 'above') + ' the middle, outside the ' + (J.z < 0 ? 'lower' : 'upper') + ' band → pullback'; strong = Math.abs(J.z) >= 3; }
              else if (g === 'ep') ln = 'back to EMA 20 and closing ' + (d > 0 ? 'above' : 'below') + ' it, ' + J.x.toFixed(1) + ' ATR away';
              else if (g === 'bk') ln = 'body ' + J.x.toFixed(1) + '× a normal candle, closing ' + (d > 0 ? 'above the last high' : 'below the last low');
              else if (g === 'sw') ln = 'touched swing level ' + px(a, J.L) + ', turning ' + (d > 0 ? 'up' : 'down');
              else if (g === 'rh') ln = 'RSI 7 ' + J.from.toFixed(0) + ' → ' + J.now.toFixed(0) + ', turning ' + (d > 0 ? 'up' : 'down');
              else if (g === 'bc') ln = 'body ' + J.x.toFixed(1) + '× a normal candle, ' + (d > 0 ? 'red' : 'green') + ' → pullback';
              else if (g === 'en') ln = (J.full ? 'covers the whole candle before' : 'covers the body before') + ' · body ' + J.x.toFixed(1) + '× a normal candle';
              else if (g === 'rn' || g === 'dr') { const { st, pt } = stepOf(a, I, i), at = I.at[i] || I.at[i - 1] || 0, L = J.L, R0 = Math.round(L / st) * st, on = Math.abs(L - R0) <= Math.max(2 * pt, 0.12 * at) + pt * 0.01;
                if (g === 'rn') ln = 'round price ' + px(a, J.L) + ' (every ' + Math.round(st / pt) + ' pts)';
                else { ln = on ? 'on round price ' + px(a, R0) : 'at ' + px(a, L) + ', not a round price'; strong = on; } }
              hit = { d, ago, live: live && ago === 0, strong, ln, L: J.L }; break; } } }
      out.push({ g, nm, hit });
    }
    // 2.20.14 LEVEL + ROUND NUMBER: the swing level being touched (an earlier trend's top or bottom, from the last 120 1m candles)
    // sits on the round line being rejected, both turning the same way. Info only: it adds nothing to the score.
    let lr = null; { const sw = (out.find(x => x.g === 'sw') || {}).hit, rn = (out.find(x => x.g === 'rn') || {}).hit;
      if (sw && rn && sw.d === rn.d && sw.L != null && rn.L != null) { const i = k.length - 1, { st } = stepOf(a, I, i), at = I.at[i] || I.at[i - 1] || 0;
        if (Math.abs(sw.L - rn.L) <= Math.max(st * 0.15, 0.3 * at)) lr = { d: sw.d, L: rn.L, S: sw.L }; } }
    // 2.20.17 DOUBLE REJECTION: two candles rejected at the same (nearest) line → reversal; info only
    // 2.20.19: the SECOND candle must also be a pin bar with its long wick at the line (PUT: long upper wick,
    // CALL: long lower wick): that wick at least 2x the body and 60% of the candle, the other wick at most 25%.
    let dr = null; { const h = (out.find(x => x.g === 'dr') || {}).hit; if (h && h.L != null && pinShape(k[k.length - 1], h.d)) { const i = k.length - 1, G1 = k[i - 1].c > k[i - 1].o, R1 = k[i - 1].c < k[i - 1].o, G2 = k[i].c > k[i].o, R2 = k[i].c < k[i].o;
      dr = { d: h.d, L: h.L, on: !!h.strong, col: h.d < 0 ? G1 && R2 : R1 && G2, cs: (G1 ? 'green' : R1 ? 'red' : 'doji') + ' → ' + (G2 ? 'green' : R2 ? 'red' : 'doji') }; } }   // 2.20.17 colours: PUT green→red, CALL red→green
    glC = { k: key, v: { out, live, lr, dr } }; return glC.v;
  }
  function pinShape(c, d) { const rg = c.h - c.l, body = Math.abs(c.c - c.o), top = Math.max(c.o, c.c), bot = Math.min(c.o, c.c);
    const wick = d > 0 ? bot - c.l : c.h - top, other = d > 0 ? c.h - top : bot - c.l;
    return rg > 0 && wick >= 2 * body && wick >= 0.6 * rg && other <= 0.25 * rg; }
  // one clear line: chart patterns AGAINST your signal (or with it)
  function glWarn(gl, dir) {
    if (!gl) return '';
    const nm = g => ({ bb: 'Bollinger stretch', en: 'Engulfing', pw: 'Long-wick pin bar', dr: 'Double rejection', rn: 'Round-number rejection', bc: 'Big candle', sw: 'Swing-level touch', rh: 'RSI hook', ep: 'EMA 20 pullback', bk: 'Break of last candle' })[g], arrow = d => d > 0 ? '▲ CALL' : '▼ PUT';
    if (gl.o.length) return `<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:#3a2a00;border:2px solid #ffb74a;color:#ffd84a;font-weight:800">⚠ Chart says the opposite: ${gl.o.map(nm).join(', ')} → ${arrow(-dir)}. Think twice before you take it.</div>`;
    if (gl.s.length) return `<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:#0d3b2c;border:2px solid #2fd3a0;color:#bff5df;font-weight:700">👍 Chart agrees: ${gl.s.map(nm).join(', ')} → ${arrow(dir)}</div>`;
    return '';
  }
  // 2.16.3: the two candles the glance reads (closed + forming, or the last two closed) with the round lines across them;
  // a line that a wick tip or body edge touches is lit amber
  function miniChart(n) {
    const B = BT(), a = A[n], k0 = a && a.k[B], I0 = a && a.I[B]; if (!k0 || k0.length < 3 || !I0) return '';
    const f = a.f[B], live = !!f && f.t > k0[k0.length - 1].t && qNow() - f.t >= GLS();
    const C = live ? [...k0.slice(-2), f] : k0.slice(-3), i = I0.c.length - 1;   // 2.16.8: 2 closed + the forming candle
    const { st, pt } = stepOf(a, I0, i), at = I0.at[i] || 0, tol = Math.max(Math.max(1, +cfg.rTol || 2) * pt, 0.12 * at);
    let lo = Math.min(...C.map(c => c.l)), hi = Math.max(...C.map(c => c.h));
    let L0 = Math.floor(lo / st - 1e-9), L1 = Math.ceil(hi / st + 1e-9); const every = Math.max(1, Math.ceil((L1 - L0) / 10));   // label at most ~10 lines
    const top = Math.max(hi, L1 * st), bot = Math.min(lo, L0 * st), W = 300, H = 110, pd = 6, y = v => pd + (top - v) / (top - bot || 1) * (H - 2 * pd);
    let g = '';
    for (let m = L0; m <= L1; m++) { const v = m * st, yy = y(v).toFixed(1);
      const hitT = C.some(c => [c.h, c.l, Math.max(c.o, c.c), Math.min(c.o, c.c)].some(p => Math.abs(p - v) <= tol));
      g += `<line x1="0" x2="${W - 70}" y1="${yy}" y2="${yy}" stroke="${hitT ? '#ffd84a' : '#2b5f74'}" stroke-width="${hitT ? 2 : 1}" ${hitT ? '' : 'stroke-dasharray="3 3"'}/><text x="${W - 66}" y="${(+yy + 4).toFixed(1)}" fill="${hitT ? '#ffd84a' : '#8fb3c2'}" font-size="11" font-family="monospace">${hitT || (m - L0) % every === 0 ? px(a, v) : ''}</text>`; }
    C.forEach((c, j) => { const x = 45 + j * 85, up = c.c >= c.o, col = up ? '#2fd3a0' : '#ff6b70', b1 = y(Math.max(c.o, c.c)), b2 = y(Math.min(c.o, c.c));
      g += `<line x1="${x}" x2="${x}" y1="${y(c.h).toFixed(1)}" y2="${y(c.l).toFixed(1)}" stroke="${col}" stroke-width="2"/><rect x="${x - 16}" y="${b1.toFixed(1)}" width="32" height="${Math.max(1.5, b2 - b1).toFixed(1)}" fill="${col}" rx="2"/><text x="${x}" y="${H - 1}" fill="#8fb3c2" font-size="10" text-anchor="middle">${j === C.length - 1 ? (live ? 'forming' : 'just closed') : j === C.length - 2 ? (live ? 'closed' : 'before') : 'before'}</text>`; });
    return `<div style="margin:4px 0"><svg viewBox="0 0 ${W} ${H + 4}" width="100%" style="max-width:${W}px;${cfg.mode === 'score' || MM() ? 'max-height:92px;display:block;margin:0 auto;' : ''}background:#071c26;border-radius:8px">${g}</svg><div style="display:flex;flex-wrap:wrap;gap:2px;align-items:center;margin-top:3px"><span class="m" style="margin-right:2px;font-size:11px">Lines</span>${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(v => `<button data-pts="${v}" style="padding:0 3px;min-height:0;height:18px;line-height:16px;min-width:0;font-size:10px;border-radius:6px;border:1px solid ${(+cfg.bStep || 0) === v ? '#ffd84a' : '#2b5f74'};background:${(+cfg.bStep || 0) === v ? '#ffd84a' : '#0b3040'};color:${(+cfg.bStep || 0) === v ? '#1e1400' : '#cfe7ef'};font-weight:${(+cfg.bStep || 0) === v ? 800 : 500};cursor:pointer">${v || 'Auto'}</button>`).join('')}${cfg.mode === 'score' || cfg.mode === 'man' ? '' : `<span class="m" style="font-size:11px">${+cfg.bStep ? 'pts' : '(Auto: ' + Math.round(st / pt) + ')'}</span>`}</div>${cfg.mode === 'bot' ? `<div style="display:flex;flex-wrap:wrap;gap:2px;align-items:center;margin-top:3px"><span class="m" style="margin-right:2px">Bot market</span>${[['range', 'Range (ATR)'], ['trend', 'Trend (5m)'], ['off', 'Off']].map(([v, t]) => { const on = (cfg.mkt || 'range') === v; return `<button data-mkt="${v}" style="padding:0 6px;min-height:0;height:20px;line-height:18px;min-width:0;font-size:11px;border-radius:6px;border:1px solid ${on ? '#c792ff' : '#2b5f74'};background:${on ? '#c792ff' : '#0b3040'};color:${on ? '#1e0533' : '#cfe7ef'};font-weight:${on ? 800 : 500};cursor:pointer">${t}</button>`; }).join('')}</div>` : ''}</div>`;
  }
  function glanceHTML(n, dir, saved) {
    const G = saved || glance(n);
    if (G.wait != null) return `<div class="m">Chart glance: collecting ${BTN()} candles ${G.wait}/${LIVE() ? 52 : 58}</div>`;
    return (saved ? '' : miniChart(n)) + (G.lr ? `<div style="margin-top:4px;padding:4px 8px;border-radius:8px;border:2px solid ${STC};background:#2a1645;color:#e9d2ff;font-weight:800">💎 Level + round number: ${G.lr.d > 0 ? '▲ CALL' : '▼ PUT'} · earlier ${G.lr.d > 0 ? 'support' : 'resistance'} ${px(A[n], G.lr.S)} on round ${px(A[n], G.lr.L)} · info only</div>` : '') + `<div class="m" style="margin-top:4px"><b style="color:#e6f4f8">Chart glance</b> · ${G.at ? 'as at FINAL ' + hms(G.at) + ' · ' : ''}${G.live ? 'forming candle (' + (G.sec != null ? G.sec : Math.floor(qNow() % 60)) + 's)' : 'just-closed candle'} + the one before · info only</div>` + G.out.map(x => !x.hit ? `<div class="m">· ${x.nm}: none</div>` :
      `<div style="font-size:13px"><b class="${x.hit.d > 0 ? 'up' : 'dn'}">${x.hit.d > 0 ? '▲' : '▼'} ${x.nm}</b> ${x.hit.d > 0 ? 'CALL' : 'PUT'}${x.hit.strong ? ' · strong' : ''}${x.hit.ln ? ' · <span class="m">' + x.hit.ln + '</span>' : ''} · ${x.hit.live ? 'forming candle' : 'just-closed candle'}${dir ? (x.hit.d === dir ? ' · <span class="up">same as your signal</span>' : ' · <span class="dn">opposite to your signal</span>') : ''}</div>`).join('');
  }
  // what the glance says about one signal: patterns pointing the same way, and the opposite way (null = not enough candles)
  function glTag(n, dir) { const G = glance(n); if (!G || G.wait != null) return null; const s = [], o = [];
    for (const x of G.out) if (x.hit) (x.hit.d === dir ? s : o).push(x.g); return G.lr ? { s, o, lr: G.lr.d === dir ? 1 : -1 } : { s, o }; }
  const GLN = { rn: 'Round number', sw: 'Swing-level touch', rh: 'RSI hook', pw: 'Long-wick pin bar', dr: 'Double rejection', en: 'Engulfing', ep: 'EMA 20 pullback', bk: 'Break of last candle (retired)', bb: 'Bollinger stretch (retired)', bc: 'Big candle (retired)' };
  const glGrp = gl => !gl ? 'un' : gl.s.length && !gl.o.length ? 'same' : gl.o.length && !gl.s.length ? 'opp' : gl.s.length ? 'mixed' : 'none';
  const glTxt = gl => !gl ? 'not enough 1m candles' : glGrp(gl) === 'none' ? 'no pattern' : [gl.s.length ? 'same way: ' + gl.s.map(g => GLN[g]).join(', ') : '', gl.o.length ? 'opposite: ' + gl.o.map(g => GLN[g]).join(', ') : ''].filter(Boolean).join(' · ');
  // results by what the glance said: same way / opposite / no pattern
  function glStats(L) { const d = L.filter(x => x.res === 'win' || x.res === 'loss'), f = g => { const e = d.filter(x => glGrp(x.gl) === g), w = e.filter(x => x.res === 'win').length; return { w, n: e.length }; };
    return { same: f('same'), opp: f('opp'), mixed: f('mixed'), none: f('none'), un: f('un') }; }
  // overall score (2.15.1, a glance only): your 5 checks (a skipped one does not count) + the support glance patterns (2.19.5: warn patterns add no points).
  // check passed = 1 point; pattern the same way = 1, no pattern = ½, pattern against = 0. As a % of the points possible.
  // 2.19.4 glance roles: a SUPPORT pattern counts in the score (same way 1, none ½, against 0); a WARN pattern adds no
  // points, it only warns (and vetoes, with the "Warn pattern against" filter on) when it points the other way
  const GLR0 = { rn: 's', sw: 's', rh: 's', ep: 's', pw: 'w', dr: 'w', en: 'w' };
  const glRole = g => ((cfg.glRole || {})[g] || GLR0[g] || 's');
  function scoreOf(chk, gl) {
    if (!chk || !chk.length || !gl) return null;
    const sup = GL.map(x => x[0]).filter(g => glRole(g) === 's'), s = gl.s.filter(g => sup.includes(g)).length, o = gl.o.filter(g => sup.includes(g)).length, none = sup.length - s - o;
    const pass = chk.filter(c => c.startsWith('✓')).length, tot = chk.filter(c => !c.startsWith('·')).length, warn = gl.o.filter(g => !sup.includes(g) && GL.some(x => x[0] === g));
    return { pct: Math.round(100 * (pass + s + 0.5 * none) / (tot + sup.length)), pass, tot, s, o, none, warn };
  }
  function liveScore(n, d) {
    const a = A[n]; if (!a) return null; const r = chJudge(a, d); if (r.wait) return null;
    return scoreOf(r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k), glTag(n, d));
  }
  // 2.20.0 STRONG: a score of 94%+ gets its own colour (violet), a 💎 mark and its own sound, in every mode
  // 2.25.0: both levels are yours (settings): 'strong' (default 94%) and the final Buy / Sell level (default 85%)
  let STRONG = [90, 92, 94, 96].includes(+cfg.stLv) ? +cfg.stLv : 94; const isStrong = p => p != null && p >= STRONG, STC = '#c77dff';
  const scCol = p => p >= STRONG ? STC : p >= 80 ? '#2fd3a0' : p >= 60 ? '#ffd84a' : '#ff6b70';
  // the moment an open pair's live score reaches 94%+: sound (once per pair, side and candle) and a notification
  function strongScan() {
    const T = Math.floor(qNow() / 60) * 60;
    for (const n in A) { if (!isLive(n)) continue;
      for (const d of [1, -1]) { let S = null; try { S = liveScore(n, d); } catch (e) {} if (!S || !isStrong(S.pct)) continue;
        const id = 'st:' + n + ':' + d + ':' + T; if (pinged.has(id)) continue; chBeep(id, 'st');
        try { if (window.Notification && Notification.permission === 'granted') new Notification(`💎 STRONG ${S.pct}%: ${d > 0 ? 'CALL' : 'PUT'} ${nice(n)}`, { body: 'Score reached ' + S.pct + '% on the live candle. A glance only.', tag: 'otcsd-st' }); } catch (e) {} } }
  }
  const scTxt = S => `checks ${S.pass}/${S.tot} · support ${S.s} same way, ${S.o} against, ${S.none} none` + (S.warn && S.warn.length ? ` · ⚠ warn: ${S.warn.map(g => GLN[g] || g).join(', ')}` : '');
  function scoreHTML(n, dir, saved) {
    // 2.19.9: bigger, brighter score boxes; the one at your score level glows
    const cp = (cfg.mode === 'score' || MM()) && !dir;   // 2.20.10: compact boxes
    const box = (lab, S, big, note) => { if (cp) { const st = S && isStrong(S.pct), at = S && +cfg.scAl && S.pct >= +cfg.scAl, c = S ? scCol(S.pct) : '#1b4a5c';
        return `<div class="${st ? 'stp' : ''}" style="flex:1;border-radius:10px;padding:3px 6px;background:${st ? 'linear-gradient(135deg,#5a189a,#240046)' : S ? c + '1f' : '#0b3040'};border:2px solid ${c};text-align:center${at || st ? ';box-shadow:0 0 ' + (st ? 18 : 10) + 'px ' + c : ''}">` +
          `<div style="display:flex;align-items:center;justify-content:center;gap:6px"><span style="font-size:13px;font-weight:800;color:#e6f4f8">${st ? '💎 ' : ''}${lab.replace(/^if /, '')}</span><span style="font:900 30px/1.1 ui-monospace,Menlo,Consolas,monospace;color:${S ? c : '#9cc0cc'}">${S ? S.pct + '%' : '--'}</span></div>` +
          `${S ? `<div style="font-size:11px;line-height:1.2;color:#9cc0cc;white-space:nowrap" title="checks passed · support patterns same way / against">${S.pass}/${S.tot} checks · +${S.s} −${S.o}</div>` : ''}${note || ''}</div>`; }
      const at = S && +cfg.scAl && S.pct >= +cfg.scAl, st = S && isStrong(S.pct), c = S ? scCol(S.pct) : '#1b4a5c'; return `<div class="${st ? 'stp' : ''}" style="flex:1;border-radius:10px;padding:6px 8px;background:${st ? 'linear-gradient(135deg,#5a189a,#240046)' : S ? c + '1f' : '#0b3040'};border:3px solid ${c};text-align:center${at || st ? ';box-shadow:0 0 ' + (st ? 22 : 14) + 'px ' + c : ''}">
      ${st ? '<div style="font-size:15px;font-weight:900;color:#fff;letter-spacing:.5px">💎 STRONG</div>' : ''}<div style="font-size:14px;font-weight:800;color:#e6f4f8">${lab}${at && !st ? ' · at your level' : ''}</div><div style="font:900 ${big ? 46 : 40}px/1.05 ui-monospace,Menlo,Consolas,monospace;color:${S ? c : '#9cc0cc'}">${S ? S.pct + '%' : '--'}</div>${S ? `<div class="m">${big ? scTxt(S) : `checks ${S.pass}/${S.tot} · support ${S.s} same, ${S.o} against`}</div>` : ''}${note || ''}</div>`; };
    const head = cfg.mode === 'score' || MM() ? `<div style="margin-top:4px">` : `<div style="margin-top:6px;padding-top:6px;border-top:1px solid #1b4a5c"><b style="color:#e6f4f8;font-size:16px">Overall score</b> <span class="m">· a glance only</span>`;
    if (dir) { const S = saved !== undefined ? saved : liveScore(n, dir); return head + `<div style="display:flex;gap:6px;margin-top:4px">${box((dir > 0 ? '▲ CALL' : '▼ PUT') + (saved !== undefined ? ' · as at FINAL' : ''), S, true)}</div></div>`; }
    const U = liveScore(n, 1), D = liveScore(n, -1);
    // 2.19.9: the score stays live (decide at the last second); during a score alert on this pair its side also shows
    // the score the alert was sent at, with an arrow if the live score is now lower or higher
    const L = cfg.mode === 'score' && scA && scA.a === n && qNow() < scA.T + scA.exp ? scA : null;
    const lk = (d, lab, S) => L && L.dir === d ? box(lab + ' · live', S, false, `<div style="font-size:13px;font-weight:800;color:${scCol(L.pct)}">alert was ${L.pct}%${S && S.pct < L.pct ? ' · now lower ↓' : S && S.pct > L.pct ? ' · now higher ↑' : ''}</div>`) : box(lab, S);
    return head + `<div style="display:flex;gap:6px;margin-top:4px">${lk(1, 'if ▲ CALL', U)}${lk(-1, 'if ▼ PUT', D)}</div>${U || D ? '' : '<div class="m">Needs 52 ' + BTN() + ' candles.</div>'}</div>`;
  }
  // 2.18.1: Score mode shows your 5 checks for both ways: what passed for CALL and for PUT
  function chkTable(n) {
    const a = A[n]; if (!a) return ''; const U = chJudge(a, 1), D = chJudge(a, -1); if (U.wait || D.wait) return '';
    const NM = ['1m trend', '5m trend', 'RSI', 'MACD', 'Strategy'];
    const mk = c => c.opt ? '<span style="color:#9cc0cc">skip</span>' : c.ok ? '<b style="color:#2fd3a0">✓</b>' : '<b style="color:#ff6b70">✗</b>';
    const det = i => { const u = U.C[i], d = D.C[i]; if (!u) return '';
      if (i === 2) return u.k.replace(/\s*\(.*\)/, '').replace(/^RSI /, '');
      if (i === 3) return u.k.replace(/^MACD /, '').replace(/its signal line/, 'signal');
      if (i === 4) return u.ok && d.ok ? 'no setup against' : (u.ok ? d.k : u.k).replace(/^Your strategy (shows the )?/i, '');
      return u.k.replace(/^(1m|5m|15m) trend:? ?/, '').replace(/\s*\(EMA.*\)/, '').replace(/its signal line/, 'signal'); };
    return `<table style="width:100%;border-collapse:collapse;margin-top:5px;font-size:12px"><tr class="m"><td style="text-align:left">Your 5 checks</td><td style="text-align:center;color:#2fd3a0">▲ CALL</td><td style="text-align:center;color:#ff6b70">▼ PUT</td></tr>` +
      NM.map((nm, i) => U.C[i] ? `<tr style="border-top:1px solid #1b4a5c"><td style="text-align:left;padding:2px 0">${nm} <span class="m">${esc(det(i))}</span></td><td style="text-align:center">${mk(U.C[i])}</td><td style="text-align:center">${mk(D.C[i])}</td></tr>` : '').join('') + '</table>';
  }
  // results by score: 80%+, 60–79%, under 60%
  function scStatsTxt(L) {
    const d = L.filter(x => x.res === 'win' || x.res === 'loss').map(x => ({ w: x.res === 'win', S: scoreOf(x.chk, x.gl) })).filter(x => x.S);
    if (!d.length) return ''; const f = (lo, hi) => { const e = d.filter(x => x.S.pct >= lo && x.S.pct < hi), w = e.filter(x => x.w).length; return `${w}/${e.length}${e.length ? ' (' + pct(w / e.length) + ')' : ''}`; };
    return `Score: 80%+ ${f(80, 101)} · 60–79% ${f(60, 80)} · under 60% ${f(0, 60)}`;
  }
  function glStatsTxt(L) { const S = glStats(L), f = o => `${o.w}/${o.n}${o.n ? ' (' + pct(o.w / o.n) + ')' : ''}`;
    const sc = scStatsTxt(L);
    const lr = (v => { const d = L.filter(x => (x.res === 'win' || x.res === 'loss') && x.gl && x.gl.lr === v); return { w: d.filter(x => x.res === 'win').length, n: d.length }; });
    const lt = lr(1).n || lr(-1).n ? ` · <span style="color:#c77dff">💎 Level + round number: same way ${f(lr(1))}${lr(-1).n ? ' · against ' + f(lr(-1)) : ''}</span>` : '';
    return S.same.n + S.opp.n + S.mixed.n + S.none.n ? (sc ? sc + ' · ' : '') + `Glance: same way ${f(S.same)} · opposite ${f(S.opp)} · no pattern ${f(S.none)}${S.mixed.n ? ' · both ways ' + f(S.mixed) : ''}${lt}` : ''; }
  function manStatsTxt() {
    if (!LIVE()) return '';   // 2.23.0: Manual shows only the confirmed-trade results below
    const ml = manl.filter(x => !!x.lv === LIVE()), L = ml.filter(x => x.res === 'win' || x.res === 'loss'), f = d => { const w = d.filter(x => x.res === 'win').length; return d.length ? `${w}/${d.length} (${pct(w / d.length)})` : '–'; };
    const pays = ml.filter(x => x.pay).map(x => x.pay), avg = pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : null;
    return L.length ? `Your ${LIVE() ? 'Live 5m' : 'manual'} trades: GO ${f(L.filter(x => x.ok === true))} · NO GO ${f(L.filter(x => x.ok === false))} · all ${f(L)}${avg ? ` · break-even ${pct(be(avg))}` : ''}${glStatsTxt(ml) ? '<br>' + glStatsTxt(ml) : ''} <button data-manclr="1" style="padding:1px 6px;font-size:11px">Clear</button>` : 'Your manual trades: none measured yet. Each press is scored from the prices: GO and NO GO separately.';
  }
  function drawMan() {
    if (!root || !MM()) return;
    manCheck();
    const now = qNow(), left = 60 - Math.floor(now % 60), s = sel && A[sel];
    $('manp').innerHTML = sel ? `<b style="font-size:14px">${nice(sel)}</b>${payOf(sel) ? ` <span class="m">${payOf(sel)}%</span>` : ''}${isLive(sel) ? '' : ' <span class="dn">no prices in this tab</span>'} ` : '<span class="m">Open the pair\'s chart in Quotex (1m)</span>';
    const el = $('mano'), side = d => d > 0 ? '▲ CALL' : '▼ PUT';
    if (manNote) el.innerHTML = `<div class="mo wt">${esc(manNote)}</div>`;
    else if (!man || (man.a !== sel && !man.src)) el.innerHTML = `<div class="m">${LIVE() ? 'Live pair mode: open the pair from your Double Rejection Bot signal in Quotex (5m chart), then press UP or DOWN before the next 5m candle opens. Checked on 5m candles for a 5 min trade: 5m trend, 15m trend, RSI and MACD on 5m, plus the 5m chart glance.' : 'Open the signal\'s pair in Quotex (1m chart), then press UP or DOWN before the next 1m candle opens.'} It keeps checking and gives the FINAL GO / NO GO 5 s before the candle (with a beep). GO = your checks agree, NO GO = skip it.</div>`;
    else if (man.late) el.innerHTML = `<div class="mo no"><div class="big">LATE</div><div>${side(man.dir)} ${nice(man.a)}: under 3 s left before ${hms(man.T)}. Skip this candle.</div>${A[man.a] ? glWarn(glTag(man.a, man.dir), man.dir) : ''}</div>`;
    else {
      const r = man.r || { wait: true }, k = man.kind || 'wait', inT = Math.ceil(man.T - now), end = man.T + man.exp;
      const head = (man.frozen && k !== 'wait' ? 'FINAL: ' : '') + (k === 'ok' ? '✅ GO' : k === 'no' ? '✖ NO GO' + (man.low != null ? ` <span style="font-size:14px;font-weight:600">score ${man.low}% is under your ${FIN()}%</span>` : '') : '… CHECKING') + (!man.frozen && k !== 'wait' ? ` <span style="font-size:14px;font-weight:600">so far · final in ${Math.max(0, Math.ceil(man.T - FINAL_S - now))}s</span>` : '');
      const when = !man.frozen || now < man.T ? `enter at ${hms(man.T)} · in ${Math.max(0, inT)}s · ${tfn(man.exp)} trade` : man.res ? `${man.res === 'win' ? '✅ WIN' : man.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · ${px(A[man.a], man.en)} → ${px(A[man.a], man.ex)}` : `in the trade · ends ${hms(end)} · in ${Math.max(0, Math.ceil(end - now))}s · final answer was given 5 s before entry`;
      // 2.18.6: one big answer on top: TAKE ▲ CALL / TAKE ▼ PUT (green) or SKIP (grey, red edge), readable at a glance
      const up = man.dir > 0, dcol = up ? '#2fd3a0' : '#ff6b70', fin = man.frozen && k !== 'wait', nFail = r.C ? r.C.filter(c => !c.ok && !c.opt).length : 0;
      const ban = k === 'ok' ? `<div class="vb go"><div class="vt">${fin ? 'FINAL · ' : 'so far · '}GO</div><div class="vw">TAKE <span style="color:#04211b;background:#fff;border-radius:8px;padding:0 8px">${up ? '▲ CALL' : '▼ PUT'}</span></div><div class="vt">${nice(man.a)}${!man.frozen || now < man.T ? ` · enter ${hms(man.T)} · in ${Math.max(0, inT)}s` : ''}</div></div>`
        : k === 'no' ? `<div class="vb no"><div class="vt">${fin ? 'FINAL · ' : 'so far · '}NO GO</div><div class="vw">✖ SKIP</div><div class="vt">don't trade <span style="color:${dcol};font-weight:900">${up ? '▲ CALL' : '▼ PUT'}</span> ${nice(man.a)} · ${nFail} check${nFail === 1 ? '' : 's'} against</div></div>`
        : `<div class="vb wt"><div class="vt">checking…</div><div class="vw" style="color:${dcol}">${up ? '▲ CALL' : '▼ PUT'}</div><div class="vt">${nice(man.a)} · answer in ${Math.max(0, Math.ceil(man.T - FINAL_S - now))}s</div></div>`;
      el.innerHTML = `<div class="mo ${k === 'ok' ? 'go' : k === 'no' ? 'no' : 'wt'}"><div class="big" style="font-size:16px">${head} <span style="font-size:15px">${side(man.dir)} ${nice(man.a)}</span></div>${man.src ? `<div style="font-weight:700;color:#4aa3ff">📥 Telegram signal · ${esc(man.src)}</div>` : ''}<div>${when}</div>` +
        (r.wait ? `<div class="m">Collecting ${BTN()} candles: ${r.n1 || 0}/52. Switch this pair's chart to ${BTN()} once so Quotex sends the history.</div>` : `<div class="m" style="white-space:pre-line;color:#e6f4f8">${esc(r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k).join('\n'))}</div>`) + (A[man.a] ? glWarn(man.frozen ? (manl.find(y => y.id === man.id) || {}).gl : glTag(man.a, man.dir), man.dir) : '') + `</div>`;
    }
    $('mans').innerHTML = manStatsTxt(); drawGlp();
  }
  // left column: the chart glance for the pair (manual: your pressed signal, frozen after FINAL)
  function drawGlp() {
    if (!root) return; const g = $('glp'); if (!g) return; try { drawCard(); } catch (e) {}
    { const tl = $('tmst'); if (tl) tl.innerHTML = tmLine(); }
    { const st = $('scst'); if (st) st.textContent = (cfg.mode === 'score' && +cfg.scAl ? `On: get ready from 30 s before the candle, final alert ${scS()} s before it, for a pair open in this tab at ${cfg.scAl}%+. ` : cfg.mode === 'score' ? 'Pick a level to get alerts. ' : 'Used in 📊 Score mode only: alerts and Telegram when a pair open in this tab reaches this score. A glance only (4-year USD/CAD test: 80%+ won 49%): try it on demo. ') + scAlStats(); }
    const head = n => `<div style="font-size:16px;font-weight:800;margin-bottom:4px">${n ? nice(n) : 'No pair yet'}${n && payOf(n) ? ` <span class="m">${payOf(n)}%</span>` : ''}</div>`;
    if (MM() && man && man.a === sel && !manNote && A[man.a]) { const rec = man.frozen ? manl.find(y => y.id === man.id) || {} : null;
      g.innerHTML = head(man.a) + scoreHTML(man.a, 0) + miniChart(man.a); }   // 2.20.7: both score boxes, like Score mode
    else if (sel && isLive(sel)) g.innerHTML = head(sel) + (cfg.mode === 'score' || MM() ? scoreHTML(sel, 0) + miniChart(sel) : glanceHTML(sel, 0) + scoreHTML(sel, 0));
    else g.innerHTML = head(sel) + `<div class="m">Open a pair's chart in Quotex (${BTN()}) to see the chart glance here.</div>`;
  }

  /* ---------------- alerts ---------------- */
  function times(s) {
    const now = Date.now() / 1000, entry = (s.lt || s.t) + s.d, exp = entry + s.p, late = now > entry + 2;
    return { now, entry, exp, late, txt: `${late ? 'Too late · ' : 'Place now · '}${s.p}s trade · enter by ${hms(entry)} · ends ${hms(exp)}` };
  }
  const fresh = s => Date.now() / 1000 - (s.lt || 0) < (s.d || 0) + 2;
  function ping(id, sig) {
    if (pinged.has(id)) return; pinged.add(id);
    if (sig && cfg.mode !== 'bot') return;   // TG and manual modes: our own signals stay in the list, no pop-up, sound or blinking tab
    if (sig) { bigAlert(sig); flashTitle(sig); }
    if (!cfg.snd || document.visibilityState !== 'visible') return;
    try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) {}
    try { const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .25); } catch (e) {}
  }
  // system notification (shows over other windows and apps); only the window that found the signal sends it
  function deskNote(sig) {
    if (cfg.mode !== 'bot' || !cfg.dn || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      const T = times(sig), n = new Notification(`${sig.dir > 0 ? '▲ BUY' : '▼ SELL'} ${nice(sig.a)} · ${tfn(sig.p)}`, { body: `${SN[sig.st || 'tb']}${RV(sig)} · ${lab(sig.st, sig.sc)}${sig.both ? ' · both agree' : ''}\nEnter by ${hms(T.entry)} · ends ${hms(T.exp)}`, tag: sig.id, requireInteraction: false });
      n.onclick = () => { try { window.focus(); } catch (e) {} n.close(); };
      setTimeout(() => n.close(), 20000);
    } catch (e) {}
  }
  let alertSig = null, alertTimer = null;
  function bigAlert(sig) { if (!cfg.big || !root || !fresh(sig)) return; alertSig = sig; clearTimeout(alertTimer); alertTimer = setTimeout(closeAlert, 15000); drawAlert(); }
  function closeAlert() { alertSig = null; if (root) { $('al').className = 'al'; $('p').classList.remove('alerting'); document.documentElement.style.removeProperty('overflow'); } }
  // 2.18.6: the big pop-up also for score alerts and ⚡ Trend pause signals (before, only bot signals used it)
  function bigShow(x, kind) {
    if (!cfg.big || !root) return;
    const until = kind === 'tp' ? x.T + 4 : x.T + 2;
    alertSig = { custom: kind, x, until }; clearTimeout(alertTimer); alertTimer = setTimeout(closeAlert, Math.max(3, until - qNow()) * 1000); drawAlert();
  }
  function drawAlert() {
    if (!root || !alertSig) return;
    if (alertSig.custom) { const { x, custom } = alertSig, el = $('al'), full = cfg.alw === 'window', now = qNow();
      el.className = 'al on ' + (x.dir > 0 ? 'bu' : 'se') + (full ? ' full' : ''); $('p').classList.toggle('alerting', !full);
      const left = Math.max(0, Math.ceil(x.T - now));
      el.innerHTML = `<div class="box"><div class="m">${custom === 'tp' ? '⚡ Trend pause · 15s candles' : `📊 Score alert ${x.pct}% · your level ${x.lvl}%`} · not a tested signal</div><div class="ad">${x.dir > 0 ? '▲ CALL' : '▼ PUT'}</div><div class="ap">${nice(x.a)}</div>` +
        `<div class="aw">${custom === 'tp' ? 'ENTER NOW' : left ? `Enter at ${hms(x.T)} · in ${left}s` : 'ENTER NOW'}</div><div>${x.exp}s trade${x.pay ? ' · payout ' + x.pay + '%' : ''}</div>` +
        `<div class="m" style="color:#e6f4f8">${x.chk.filter(c => c[0] !== '·').map(c => esc(c.replace(/\s*\(.*?\)/, ''))).join(' · ')}</div><div class="m">Tap to close</div></div>`;
      return; }
    const s = alertSig, T = times(s), el = $('al');
    const full = cfg.alw === 'window';
    el.className = 'al on ' + (s.dir > 0 ? 'bu' : 'se') + (full ? ' full' : ''); $('p').classList.toggle('alerting', !full);
    const sp = sigSc(s);
    el.innerHTML = `<div class="box">${isStrong(sp) ? `<div style="font-size:18px;font-weight:900;color:#fff;background:${STC};border-radius:8px;padding:2px 8px;margin-bottom:4px">💎 STRONG SIGNAL · score ${sp}%</div>` : sp != null ? `<div class="m">Overall score ${sp}%</div>` : ''}<div class="ad">${s.dir > 0 ? '▲ BUY' : '▼ SELL'}</div><div class="ap">${nice(s.a)}</div><div>${s.both ? '🔥🔥 DOUBLE SIGNAL: both strategies agree · ' : ''}${SN[s.st || 'tb']}${RV(s)} · ${lab(s.st, s.sc)} · tested ${pct(s.rate)} over ${s.n}</div><div class="aw">${T.txt}</div>${botInfo(s)}<div class="m" style="color:#e6f4f8">Expires in ${Math.max(0, Math.ceil(T.exp - T.now))}s</div><div class="m">Tap to close</div></div>`;
  }
  let titleTimer = null, baseTitle = null;
  function flashTitle(sig, txt) {
    if (baseTitle == null) baseTitle = document.title;
    const t = txt || `${sig.dir > 0 ? '▲ BUY' : '▼ SELL'} ${nice(sig.a)}`, end = Date.now() + 20000; let on = true;
    clearInterval(titleTimer);
    titleTimer = setInterval(() => { if (Date.now() > end) { clearInterval(titleTimer); document.title = baseTitle; baseTitle = null; return; } document.title = on ? t : baseTitle; on = !on; }, 800);
  }

  /* ---------------- panel ---------------- */
  const CSS = `
  :host{all:initial}
  .p{position:fixed;z-index:2147483647;width:680px;max-width:calc(100vw - 16px);font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#e6f4f8;background:#06222e;border:1px solid #1b4a5c;border-radius:14px;box-shadow:0 10px 30px #0008;overflow:hidden}
  .p.alerting{overflow:visible;min-height:280px}
  .h{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0b3040;cursor:move;touch-action:none;user-select:none}
  .h b{flex:1;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.md{border:0;border-radius:999px;padding:4px 10px;font-weight:800;font-size:12px;cursor:pointer;white-space:nowrap}.md.bot{background:#2fd3a0;color:#04211b}.md.tg{background:#4aa3ff;color:#031a33}.md.man{background:#ffb74a;color:#2a1600}.md.live{background:#4dabf7;color:#031a33}
  .vb{border-radius:12px;padding:8px 10px;text-align:center;margin-bottom:6px}.vb .vt{font-size:13px;font-weight:700}.vb .vw{font-size:34px;font-weight:900;line-height:1.1;letter-spacing:.5px}
  .vb.go{background:#2fd3a0;color:#04211b}.vb.no{background:#2a3138;color:#e6f4f8;border:4px solid #ff6b70}.vb.no .vw{color:#ff6b70}.vb.wt{background:#0b3040;color:#e6f4f8;border:2px dashed #ffd84a}
  #card>div{padding:4px 8px!important;margin-bottom:0!important;line-height:1.15}#card>div>div{margin:0!important}
  .man{border:1px solid #ffb74a88;border-radius:12px;padding:6px 8px;display:grid;gap:6px;margin-top:6px;background:linear-gradient(160deg,#173a48,#0b2732);box-shadow:0 4px 14px #0006}.man .mb{display:grid;grid-template-columns:1fr 1fr;gap:8px}.man .mb button{padding:5px 6px;font-size:17px;font-weight:900;letter-spacing:.5px;border-radius:12px;border:0;cursor:pointer;touch-action:manipulation;box-shadow:inset 0 -3px 0 #0004,0 3px 10px #0005;transition:transform .08s,filter .15s}.man .mb button:hover{filter:brightness(1.12)}.man .mb button:active{transform:translateY(2px)}.man .mb .u{background:linear-gradient(180deg,#45e6b3,#1fae84);color:#04211b}.man .mb .d{background:linear-gradient(180deg,#ff7d8f,#e0435b);color:#2a0008}.man select{background:#0b3040;color:#e6f4f8;border:1px solid #1b4a5c;border-radius:8px;padding:1px 4px;height:24px;font-size:12px}.man .row{margin:0}
  .mo{border-radius:10px;padding:8px 10px;display:grid;gap:3px}.mo.go{background:#0d3b2c;border:2px solid #2fd3a0}.mo.no{background:#3b0d16;border:2px solid #ff5d73}.mo.wt{background:#2a2410;border:2px solid #ffd84a}.mo .big{font-size:26px;font-weight:800;line-height:1.1}.rh{display:flex;gap:6px;align-items:center;margin-top:6px}.rh b{flex:1}.rh button{padding:3px 9px;font-size:12px}
  .clk{font:700 16px/1 ui-monospace,Menlo,Consolas,monospace;color:#e6f4f8;letter-spacing:.5px;white-space:nowrap}.clk small{font-size:11px;color:#8fb3bf;font-weight:600;margin-left:5px}.dot{width:8px;height:8px;border-radius:50%;background:#ff6b70}.dot.on{background:#2fd3a0}
  button{font:600 13px system-ui,sans-serif;color:#e6f4f8;background:#1b4a5c;border:0;border-radius:8px;padding:8px 10px;min-height:36px;cursor:pointer}
  .b{padding:12px;display:grid;gap:10px;max-height:86vh;overflow:auto}
  .top{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.lc,.rc{display:grid;gap:10px;min-width:0}
  .lc{border:1px solid #1b4a5c;border-radius:12px;padding:10px;font-size:14px}.lc .m{font-size:13px}
  .cd{border-radius:12px;padding:8px 12px;background:#0b3040;border:2px solid #1b4a5c;text-align:center}.cd .t{font-size:13px;color:#9cc0cc}.cd .n{font:800 44px/1.05 ui-monospace,Menlo,Consolas,monospace}
  .cd.soon{border-color:#ffd84a}.cd.soon .n{color:#ffd84a}.cd.now{border-color:#ff6b70;background:#3b0d16}.cd.now .n{color:#ff6b70}
  .mds{display:flex;gap:4px}.mds button{white-space:nowrap;padding:5px 10px;min-height:30px;font-size:12px;font-weight:800;border-radius:999px;background:#12384a;color:#9cc0cc}
  .mds button.on.score{background:#c792ff;color:#1e0533}.mds button.on.bot{background:#2fd3a0;color:#04211b}.mds button.on.tg{background:#4aa3ff;color:#031a33}.mds button.on.man{background:#ffb74a;color:#2a1600}.mds button.on.live{background:#4dabf7;color:#031a33}.mds button.awy{background:#2fd3a0;color:#04211b}
  .rz{position:absolute;right:0;bottom:0;width:22px;height:22px;cursor:nwse-resize;touch-action:none;z-index:4;color:#9cc0cc;font:700 16px/22px system-ui;text-align:center;background:#0b3040;border-radius:8px 0 12px 0;user-select:none}
  .p.one .top{grid-template-columns:1fr}.p.one .rc{order:-1}
  .h .clk{font-size:20px}.mor{width:100%;background:#0b3040;color:#9cc0cc}
  @media (max-width:760px){.top{grid-template-columns:1fr}.rc{order:-1}}
  .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  label{display:grid;gap:2px;font-size:12px;color:#9cc0cc}
  select,input{font:14px system-ui,sans-serif;color:#e6f4f8;background:#0b3040;border:1px solid #1b4a5c;border-radius:8px;padding:7px;min-height:36px;width:100%;box-sizing:border-box}
  .chk{display:flex;align-items:center;gap:8px;color:#e6f4f8;font-size:13px;margin-top:6px}.chk input{width:18px;min-height:0}
  .sig{border:1px solid #1b4a5c;border-radius:12px;padding:10px;display:grid;gap:4px}
  .sig.live{border-color:#ff2e7e;box-shadow:inset 0 0 0 1px #ff2e7e}
  .dir{font-size:34px;font-weight:800;line-height:1}
  .up{color:#2fd3a0}.dn{color:#ff6b70}.m{color:#9cc0cc;font-size:12px}
  .bar{height:8px;border-radius:4px;background:#1b4a5c;position:relative;overflow:hidden}.bar i{position:absolute;inset:0 auto 0 0;background:#2fd3a0}.bar i.bad{background:#ff6b70}.bar s{position:absolute;top:0;bottom:0;width:2px;background:#fff}
  .row{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline}
  table{width:100%;border-collapse:collapse;color:#e6f4f8;font-size:12px;font-variant-numeric:tabular-nums}td{padding:4px 2px;border-bottom:1px solid #1b4a5c}
  .scan tr{cursor:pointer}.scan tr.on td{background:#0b3040}.scan td:first-child{font-weight:700}
  .why{font-size:13px;color:#e6f4f8;line-height:1.4}
  pre{white-space:pre-wrap;word-break:break-all;font:11px ui-monospace,monospace;background:#0b3040;padding:6px;border-radius:6px;max-height:140px;overflow:auto;margin:4px 0}
  details summary{cursor:pointer;color:#9cc0cc}
  .tag{font-size:11px;font-weight:700;border-radius:5px;padding:1px 6px;background:#1b4a5c}.tag.hot{background:#ff2e7e;color:#fff}
  .pre{border:2px dashed #ffd84a;border-radius:12px;padding:8px 10px;margin-bottom:6px;color:#ffd84a;font-weight:700}.pre .m{font-weight:400}
  .al{position:absolute;inset:0;z-index:5;display:none;place-items:center;background:#06222ef2;border-radius:14px;cursor:pointer;min-height:280px}
  .al.on{display:grid}
  .box{background:#06222e;border:4px solid #fff;border-radius:16px;padding:18px 14px;text-align:center;display:grid;gap:6px;width:calc(100% - 20px);box-sizing:border-box;color:#fff}
  .bu .box{border-color:#2fd3a0}.se .box{border-color:#ff6b70}
  .ad{font-size:54px;font-weight:900;line-height:1}.bu .ad{color:#2fd3a0}.se .ad{color:#ff6b70}
  .ap{font-size:22px;font-weight:800}.aw{font-size:15px;font-weight:700;color:#ffd84a}
  .al.full{position:fixed;inset:0;z-index:10;border-radius:0;min-height:0;background:#06222ee0}
  .al.full .box{width:min(620px,92vw);padding:40px 24px;gap:12px;border-width:6px}
  .al.full .ad{font-size:min(120px,22vw)}.al.full .ap{font-size:42px}.al.full .aw{font-size:24px}.al.full div{font-size:20px}.al.full .m{font-size:16px}
  .op .box{border-color:#ffd84a}.op .ad{color:#ffd84a}.op.full{background:#3a300be6}
  .bu.full{background:#0b3a2ee6}.se.full{background:#3a0b14e6}
  .chb{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483647;display:none;max-width:min(900px,96vw);box-sizing:border-box;padding:10px 16px;border-radius:0 0 12px 12px;background:#06222e;color:#fff;font:15px/1.35 system-ui,sans-serif;border:3px solid #ffd84a;border-top:0;cursor:pointer;box-shadow:0 4px 16px #0008}
  .chb.on{display:block}.chb b{font-size:17px}.chb .x{opacity:.7;margin-left:8px}
  .chb.op{border-color:#ffd84a}.chb.op b{color:#ffd84a}.chb.bu{border-color:#2fd3a0}.chb.bu b{color:#2fd3a0}.chb.se{border-color:#ff6b70}.chb.se b{color:#ff6b70}
  .scg{animation:scgo .7s ease-in-out infinite alternate}
  .stp{animation:stp .8s ease-in-out infinite alternate}@keyframes stp{from{box-shadow:0 0 6px #c77dff}to{box-shadow:0 0 26px #e0aaff}}
  @keyframes drg{from{box-shadow:0 0 6px #ff9f43}to{box-shadow:0 0 26px #ffc98f}}@keyframes lrin{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}@keyframes lrout{0%{transform:scale(1);opacity:1}100%{transform:scale(.3);opacity:0;max-height:0;padding:0;margin:0}}
  #sca.scgo{animation:scgo .7s ease-in-out infinite alternate}@keyframes scgo{from{box-shadow:0 0 0 0 #ffd84a00}to{box-shadow:0 0 0 5px #ffd84acc}}
  @media (prefers-reduced-motion:no-preference){.al.on .box{animation:pop .25s ease-out}@keyframes pop{from{transform:scale(.85)}to{transform:scale(1)}}}
  `;
  const HTML = `<div class="p" id="p"><div class="h" id="h"><span class="dot" id="dot"></span><b title="OTC signal desk">Desk</b><span class="mds" id="mds"><button data-mode="man" title="You press UP or DOWN, the bot checks it (OTC, 1m)">✋ Manual</button><button data-mode="live" title="Live pairs: you press UP or DOWN, checked on the 5m chart for the next 5m candle">📈 Live</button><button data-mode="score" title="Alerts (and Telegram) only when a pair open in this tab reaches your score level">📊 Score</button></span><span class="mds"><button id="awy" title="Telegram alerts to your phone: off at the laptop, on when you are away (then only Telegram channel signals for pairs open in this tab, and their results)">📵 Phone off</button></span><button id="md" class="md" style="display:none"></button><span id="clk" class="clk" title="Quotex time (from its price ticks), and seconds to the next 1-minute candle"></span><button id="mn">–</button></div>
  <div class="b" id="b">
   <div class="top">
    <div class="lc" id="lc"><div id="glp"></div>
    <div class="man" id="man" style="display:none">
      <div class="row" style="gap:8px;align-items:center"><span id="manp" style="flex:1;font-size:14px"></span><span id="manlv" class="m" style="display:none">5 min trade · next 5m candle</span><label id="manxl" class="m" style="display:flex;gap:4px;align-items:center">Trade<select id="manx"><option value="60">1 min</option><option value="120">2 min</option><option value="180">3 min</option><option value="300">5 min</option></select></label></div>
      <div id="lsc"></div>
      <div class="mb"><button class="u" data-man="1">▲ UP</button><button class="d" data-man="-1">▼ DOWN</button></div>
      <div id="mano" style="display:none"></div>
    </div>
    <div id="card" style="margin-top:6px;zoom:.6"></div>
      <div style="margin-top:8px;padding-top:8px;border-top:1px solid #1b4a5c"><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8">Score level (📊 Score mode)<select id="scAl" style="width:auto"><option value="0">Off</option><option value="75">75% and up</option><option value="80">80% and up</option><option value="85">85% and up</option><option value="90">90% and up</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Final alert<select id="scS" style="width:auto"><option value="10">10 s before the candle</option><option value="7">7 s before</option><option value="5">5 s before</option><option value="0">At candle close (Score + Manual)</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Final Buy / Sell level<select id="finLv" style="width:auto"><option value="75">75%</option><option value="80">80%</option><option value="85">85%</option><option value="90">90%</option><option value="94">94%</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Strong level 💎<select id="stLv" style="width:auto"><option value="90">90%</option><option value="92">92%</option><option value="94">94%</option><option value="96">96%</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">🔶 Live GET READY<select id="lsRdy" style="width:auto"><option value="30">30 s before the close</option><option value="20">20 s before</option><option value="15">15 s before</option><option value="10">10 s before</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px"><input type="checkbox" id="vc" style="width:auto"> 🔊 Voice call (male): "Buy" / "Sell" at your final level, "Buy strong" at your strong level, else "Skip". Manual: GO needs the checks and your final level. Live: the bot and the Desk must both say GO</label><div class="m">At candle close: the final call comes the moment the candle before your trade closes, read on that closed candle. Enter at once and use Quotex's <b>time</b> setting (expiry at the end of that candle), not the 1:00 duration. Manual mode then also answers at the close (otherwise 5 s before). <select id="vsel" style="width:auto;max-width:190px"><option value="">🔊 Built-in Desk voice</option></select> <button id="vct" style="width:auto;padding:2px 8px">Test voice</button> <span id="vcs"></span></div>
      <div class="m" id="scst"></div><div class="m" id="tmst" style="margin-top:4px"></div><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="m" style="width:100%">Glance roles (tap to switch · Support counts in the score, Warn only warns):</span><span id="glroles" style="display:contents"></span><span class="m" style="width:100%;margin-top:4px">Bad-signal filters:</span><button data-scf="ga"></button><button data-scf="nw"></button><button data-scf="pa"></button><button data-scf="cr"></button></div><div class="m" id="scfr" style="white-space:pre-line"></div></div>
      <div id="tpw" style="display:none;margin-top:8px;padding-top:8px;border-top:1px solid #1b4a5c"><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8">⚡ Trend pause · 15s (Binodex)<select id="tpS" style="width:auto"><option value="0">Off</option><option value="30">On · 30s trades</option><option value="15">On · 15s trades</option></select></label>
      <div class="m">Quick trend, then one candle against it with a wick on the trend side: signal at its close, trade the trend. 1m trend must agree. Open the pair on Binodex's <b>15s</b> chart. Demo first.</div><div class="m" id="tpst"></div></div>
</div>
    <div class="rc">
    <div class="cd" id="cd"></div>
    <div id="cards"></div>
    <div id="rcard"></div>
    <div id="tpa" style="display:none;border:3px solid #ffd84a;border-radius:12px;padding:8px 10px;cursor:pointer;background:#0b3040"></div>
    <div id="scr" style="display:none;border:2px dashed #ffd84a;border-radius:12px;padding:8px 10px;background:#2a2a10;text-align:center"></div>
    <div id="sca" style="display:none;border:3px solid #2fd3a0;border-radius:12px;padding:8px 10px;display:none;gap:3px;cursor:pointer;background:#0b3040"></div>
    <div id="bst" style="margin:6px 0;padding:6px 8px;border:1px solid #1b4a5c;border-radius:8px;font-size:13px;color:#e6f4f8"><label style="display:flex;gap:6px;align-items:center">Round lines every<select id="bStep" style="width:auto"><option value="0">Auto</option>${[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(v => `<option value="${v}">${v} pts</option>`).join('')}</select></label><div class="m" id="bstm"></div></div>
    <div id="pre"></div>
    <div class="sig" id="sig"></div>
    </div>
   </div>
   <button class="mor" id="mor"></button>
   <div id="morb" style="display:grid;gap:10px">
    <div class="m" id="mans"></div>
    <div><div class="m">Scanning · pair, price, score, tested rate / signals</div><table class="scan" id="scan"></table></div>
    <div id="det"></div>
    <details id="setd"><summary>Settings</summary>
      <div class="g" style="margin-top:8px">
        <label style="grid-column:1/-1">Strategy<select id="sg"><option value="tb">Trend bounce (5 checks)</option><option value="pw">Long-wick pin bar</option><option value="dr">Double rejection at one line</option><option value="pd">Long-wick pin bar + double rejection</option><option value="fs">Fib pullback + SAR flip</option></select></label>
        <label>Signal candles<select id="tf"><option value="15">15 s (1m check)</option><option value="60">1 min (5m check)</option></select></label>
        <label>Trade length<select id="ex"><option value="15">15 s</option><option value="30">30 s</option><option value="60">1 min</option><option value="120">2 min</option><option value="180">3 min</option><option value="300">5 min</option></select></label>
        <label>Your delay<select id="dl"><option value="0">0 s</option><option value="1">1 s</option><option value="2">2 s</option><option value="3">3 s</option><option value="5">5 s</option></select></label>
        <label>Signal strength<select id="ms"><option value="5">Strong only</option><option value="4">Normal and strong</option></select></label>
        <label>Payout % (if not read)<input id="pa" type="number" min="1" max="100"></label>
        <label>Skip pairs paying under<select id="mp"><option value="0">Off</option><option value="70">70%</option><option value="75">75%</option><option value="80">80%</option><option value="85">85%</option><option value="90">90%</option></select></label>
        <label data-s="fs">Trend filter<select id="ftr"><option value="sig">Signal candles (above/below a rising/falling EMA 50)</option><option value="htf">Higher timeframe (5m for 1m) must agree</option><option value="off">Off</option></select></label>
        <label class="chk" data-s="fs"><input id="f3" type="checkbox">Skip the 3rd same-colour candle in a row</label>
        <label data-s="dr">Same line within<select id="dtl"><option value="0">Auto (12% of a normal candle)</option><option value="1">1 point</option><option value="2">2 points</option><option value="3">3 points</option><option value="5">5 points</option><option value="10">10 points</option><option value="20">20 points</option></select></label>
        <label data-s="dr">Trend before, at least<select id="dmn"><option value="3">3 candles</option><option value="4">4 candles</option><option value="5">5 candles</option><option value="6">6 candles</option><option value="8">8 candles</option></select></label>
        <label data-s="pw" style="display:none!important">Pin bar lines every<select id="pst"><option value="0">Auto (from candle size)</option><option value="5">5 points</option><option value="10">10 points (0.00010)</option><option value="20">20 points</option><option value="50">50 points</option><option value="100">100 points (0.00100)</option></select></label>
        <label data-s="pw" style="display:none">Trend must be opposite<select id="ptr"><option value="sig">Signal candles (EMA 20/50 before the pin)</option><option value="htf">Higher timeframe (1m for 15s, 5m for 1m)</option><option value="off">Off</option></select></label>
        <label data-s="pw" style="display:none!important"><span id="pstpl">Lines for this pair</span><select id="pstp"><option value="">Same as above</option><option value="0">Auto</option><option value="5">5 points</option><option value="10">10 points</option><option value="20">20 points</option><option value="50">50 points</option><option value="100">100 points</option></select></label>
      </div>
      <label class="chk" data-s="tb"><input id="mt" type="checkbox"><span id="mtl">Higher timeframe trend must agree</span></label>
      <label class="chk"><input id="ed" type="checkbox">Hide signals with no measured edge</label>
      <label class="chk"><input id="sn" type="checkbox">Sound on signal (also channel alerts, a bell for 💎 Level + round number and a chime for 🔶 Double rejection)</label>
      <label style="margin-top:6px">Signal alert<select id="bg"><option value="window">Whole window</option><option value="panel">In the panel</option><option value="off">Off</option></select></label>
      <label class="chk"><input id="dn" type="checkbox">Desktop notification (shows over other windows)</label>
      <label style="margin-top:6px">Get-ready alert (before the candle closes)<select id="pr"><option value="desk">Panel + desktop notification</option><option value="panel">Panel only</option><option value="off">Off</option></select></label>
      <div class="m" style="margin-top:6px" data-s="tb">Trend and Bounce are always required. Results count from the price after your delay.</div><div class="m" style="margin-top:6px" data-s="pw">Pin bar, any colour: a long upper wick = SELL, a long lower wick = BUY. The wick must be at least 2× a normal candle (the same at any chart zoom), most of the candle, with a small body. It is a reversal: SELL only after an uptrend, BUY only after a downtrend (Trend must be opposite). The signal comes only when the candle has closed. Minimum strength does not apply. Results count from the price after your delay.</div><div class="m" style="margin-top:6px" data-s="fs">Trades the end of a pullback in a trend. BUY: after an up-move, price pulls back into the Fibonacci zone of that move (38 to 79%) and Parabolic SAR flips back below the price (this or the previous candle). Filters: the trend (EMA 50 on the signal candles, or the higher timeframe), RSI (dipped to 45 or lower, now rising, below 65), no spike candle, and optionally not the 3rd same-colour candle in a row. SELL is the mirror. Signal when the candle closes; trade the next one. Results count from the price after your delay.</div><div class="m" style="margin-top:6px" data-s="dr">A short trend (from the number of candles you set, up to 12, moving 1.5 ATR or more), then two rejection candles in a row, any colour (pin bar with its wick toward the line, or a hammer with its body on the line; at least one must be a pin bar). Their wick tips or body edges must sit on the same line. The signal comes when the 2nd candle closes: trade the next candle the other way (SELL after an uptrend, BUY after a downtrend). Strong = one of them is a clear pin bar. Results count from the price after your delay.</div>
    </details>
    <details id="tgd"><summary>Telegram</summary>
      <div class="m" style="margin:6px 0">Your own bot: in Telegram, message @BotFather, send /newbot and copy the token here. Keep the token private.</div>
      <label>Bot token<input id="tgt" type="password" autocomplete="off" placeholder="123456:ABC..."></label>
      <div style="display:flex;gap:6px;margin-top:6px"><button id="tgc">Connect</button><button id="tgx">Send test</button><button id="tgu">Unlink</button></div>
      <div class="m" id="tgs" style="margin-top:6px"></div>
      <label class="chk"><input id="tg1" type="checkbox">Send signals</label>
      <label class="chk"><input id="tg2" type="checkbox">Send get-ready alerts</label>
      <label class="chk"><input id="tg3" type="checkbox">Send results (win/loss)</label>
      <div class="m" style="margin-top:10px"><b style="color:#e6f4f8">Channel signals</b>: read another channel's signals (pair, M1, time, call/put), check trend, momentum and your strategy, and get a PROCEED or SKIP screen here and in your Telegram. Works for a public channel, with the Telegram helper script 1.1. Enter its username, not its title: in Telegram open the channel → its name at the top → the @name or t.me/NAME line (for example QUOTEXSIGNALSBOT_M1). A channel that hides its page or blocks forwarding: use the Channel relay page (it passes its posts to your bot); channel names are then not needed here.</div>
      <label>Channel names<input id="chn" autocomplete="off" placeholder="usernames like QUOTEXSIGNALSBOT_M1, separated by commas"></label>
      <label class="chk"><input id="chon" type="checkbox">Read these channels and check their signals</label>
      <label>Channel alert<select id="chal"><option value="banner">Banner at the top (no flashing)</option><option value="big">Big screen, like signal alerts</option></select></label>
      <div class="m" id="chs" style="margin-top:4px;white-space:pre-line"></div>
    </details>
    <div id="res"></div>
    <details id="recd"><summary>📼 Candle recorder</summary><div class="m" id="recs">…</div><div style="margin-top:6px"><button id="recon"></button> <button id="recx">Export candles CSV</button> <button id="recc">Delete recorded candles</button></div></details>
    <details><summary>Connection details</summary><div class="m" id="dbg"></div><pre id="raw"></pre><button id="csv">Export CSV</button> <button id="csvt">Export TG + manual CSV</button> <button id="cp">Copy details</button> <button id="clr">Clear log</button> <span class="m" id="cpm"></span></details>
    <div class="m">Signals only. Tested = live results with your delay once there are 30, before that the check on Quotex's candle history. It is not a promise.</div>
   </div>
  </div></div>`;

  let root, $, host, timer;
  function syncControls() {
    if (!root) return;
    $('chn').value = cfg.chName || ''; $('chon').checked = !!cfg.chOn; $('chal').value = cfg.chAl === 'banner' ? 'banner' : 'big';
    $('sg').value = cfg.strat; $('ftr').value = cfg.fTrend || 'sig'; $('f3').checked = cfg.f3 !== false; $('dtl').value = String(cfg.dTol || 0); $('dmn').value = String(cfg.dMin || 5); $('ptr').value = cfg.pTrend; $('pst').value = cfg.pStep; { const o = (cfg.pStepP || {})[sel]; $('pstp').value = o == null ? '' : String(o); $('pstpl').textContent = sel ? 'Lines for ' + nice(sel) + ' only' : 'Lines for the selected pair'; $('pstp').disabled = !sel; } for (const el of root.querySelectorAll('[data-s]')) el.style.display = el.dataset.s.split(' ').some(x => ACT().includes(x)) ? '' : 'none';
    const ms = $('ms').options; ms[0].text = ACT().includes('tb') ? 'Strong only (5/5)' : 'Strong only'; ms[1].text = ACT().includes('tb') ? 'Normal and strong (4/5 and up)' : 'Normal and strong';
    $('tf').value = SP(); $('ex').value = cfg.exp; $('mtl').textContent = tfn(CP()) + ' trend must agree'; $('dl').value = cfg.del; $('ms').value = cfg.minS; $('pa').value = cfg.pay; $('mp').value = cfg.minPay;
    $('mt').checked = cfg.mtf; $('ed').checked = cfg.edge; $('sn').checked = cfg.snd; $('bg').value = cfg.big ? (cfg.alw === 'panel' ? 'panel' : 'window') : 'off'; $('pr').value = cfg.pre; $('tg1').checked = cfg.tgSig; $('tg2').checked = cfg.tgPre; $('tg3').checked = cfg.tgRes; $('tgt').placeholder = cfg.tgTok ? 'Saved · paste to replace' : '123456:ABC...'; $('dn').checked = cfg.dn && typeof Notification !== 'undefined' && Notification.permission === 'granted';
  }
  function mount() {
    if ((host && host.isConnected) || !document.body) return;
    clearInterval(timer);
    host = document.createElement('div'); host.id = 'otc-signal-desk';
    document.body.appendChild(host);
    root = host.attachShadow({ mode: 'open' });
    const st = document.createElement('style'); st.textContent = CSS; root.appendChild(st);
    const w = document.createElement('div'); w.innerHTML = HTML; root.appendChild(w.firstElementChild);
    $ = id => root.getElementById(id);
    const p = $('p');
    const al = document.createElement('div'); al.id = 'al'; al.className = 'al'; p.appendChild(al); al.addEventListener('click', () => { chA = null; closeAlert(); });
    const chb = document.createElement('div'); chb.id = 'chb'; chb.className = 'chb'; p.appendChild(chb); chb.addEventListener('click', () => { chA = null; chb.className = 'chb'; });
    if (!cfg.wide) { cfg.wide = 1; cfg.x = null; cfg.y = 10; put('cfg2', cfg); }   // 2.15: wider panel, back to the right corner once
    p.style.left = (cfg.x == null ? Math.max(8, innerWidth - Math.min(680, innerWidth - 16) - 10) : Math.min(cfg.x, innerWidth - 60)) + 'px';
    p.style.top = Math.min(cfg.y, innerHeight - 50) + 'px';
    $('b').style.display = cfg.min ? 'none' : '';
    // resize from the bottom-right corner (2.15.1); double-click the corner for the normal size
    const rz = document.createElement('div'); rz.className = 'rz'; rz.textContent = '⤡'; rz.title = 'Drag to make the panel bigger or smaller · double-click: normal size'; p.appendChild(rz);
    const fit = () => { const w = cfg.pw ? Math.max(380, Math.min(cfg.pw, innerWidth - 16)) : null; p.style.width = w ? w + 'px' : ''; p.classList.toggle('one', (w || 680) < 560);
      const ow = p.offsetWidth; if (p.offsetLeft + ow > innerWidth - 8) { cfg.x = Math.max(8, innerWidth - 8 - ow); p.style.left = cfg.x + 'px'; }   // keep it on screen: grow to the left
      $('b').style.maxHeight = cfg.ph ? Math.max(160, Math.min(cfg.ph, innerHeight - 60)) + 'px' : ''; $('b').style.height = cfg.ph ? $('b').style.maxHeight : ''; };
    fit();
    let rzd = null;
    rz.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); rzd = { x: e.clientX, y: e.clientY, w: p.offsetWidth, h: $('b').offsetHeight }; rz.setPointerCapture(e.pointerId); });
    rz.addEventListener('pointermove', e => { if (!rzd) return; cfg.pw = Math.round(rzd.w + e.clientX - rzd.x); cfg.ph = Math.round(rzd.h + e.clientY - rzd.y); fit(); });
    rz.addEventListener('pointerup', () => { if (!rzd) return; rzd = null; put('cfg2', cfg); });
    rz.addEventListener('dblclick', e => { e.stopPropagation(); cfg.pw = cfg.ph = null; fit(); put('cfg2', cfg); });
    addEventListener('resize', fit);
    syncControls();

    let drag = null;
    $('h').addEventListener('pointerdown', e => { if (e.target.id === 'mn') return; drag = { dx: e.clientX - p.offsetLeft, dy: e.clientY - p.offsetTop }; $('h').setPointerCapture(e.pointerId); });
    $('h').addEventListener('pointermove', e => { if (!drag) return; cfg.x = Math.max(0, Math.min(innerWidth - 60, e.clientX - drag.dx)); cfg.y = Math.max(0, Math.min(innerHeight - 40, e.clientY - drag.dy)); p.style.left = cfg.x + 'px'; p.style.top = cfg.y + 'px'; });
    $('h').addEventListener('pointerup', () => { drag = null; put('cfg2', cfg); });
    const drawMor = () => { $('morb').style.display = cfg.more ? 'grid' : 'none'; $('mor').textContent = cfg.more ? '▲ Hide results, pairs and settings' : '▼ Show results, pairs and settings'; };
    $('mor').addEventListener('click', () => { cfg.more = !cfg.more; put('cfg2', cfg); drawMor(); }); drawMor();
    const drawScf = () => { for (const b of root.querySelectorAll('[data-scf]')) { const on = scOn(b.dataset.scf); b.textContent = (on ? '✅ ' : '◻ ') + SCF[b.dataset.scf]; b.style.opacity = on ? 1 : .7; } const r = $('scfr'); if (r) { const t = scFRep(); r.textContent = t ? 'Measured on this setup\'s alerts:\n' + t : 'Off = warn only (⚠ in the message). On = no alert, still measured. Each filter\'s record shows in /glance.'; } };
    const drawRoles = () => { const el = $('glroles'); if (el) el.innerHTML = GL.map(([g]) => `<button data-glr="${g}">${glRole(g) === 's' ? '👍 Support' : '⚠ Warn'} · ${esc(GLN[g])}</button>`).join(''); };
    drawRoles(); $('glroles').addEventListener('click', e => { const b = e.target.closest('[data-glr]'); if (!b) return; const g = b.dataset.glr; cfg.glRole = Object.assign({}, GLR0, cfg.glRole || {}, { [g]: glRole(g) === 's' ? 'w' : 's' }); put('cfg2', cfg); drawRoles(); drawScf(); render(); });
    for (const b of root.querySelectorAll('[data-scf]')) b.addEventListener('click', () => { cfg.scF = Object.assign({}, cfg.scF || {}, { [b.dataset.scf]: !scOn(b.dataset.scf) }); put('cfg2', cfg); drawScf(); });
    drawScf(); setInterval(drawScf, 15000);
    for (const [id, k, d] of [['finLv', 'finLv', 85], ['stLv', 'stLv', 94], ['lsRdy', 'lsRdy', 30]]) { $(id).value = String(+cfg[k] || d); $(id).addEventListener('change', () => { cfg[k] = +$(id).value; if (k === 'stLv') STRONG = cfg.stLv; put('cfg2', cfg); render(); }); }
    $('scS').value = String(scS()); $('scS').addEventListener('change', () => { cfg.scS = +$('scS').value; put('cfg2', cfg); });
    $('vc').checked = cfg.voice !== false; $('vc').addEventListener('change', () => { cfg.voice = $('vc').checked; put('cfg2', cfg); if (cfg.voice) say('Voice on'); });
    $('vct').addEventListener('click', e => { e.preventDefault(); const n = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices().length : 0; vNote(n ? 'Testing… (' + n + ' voices found)' : 'Testing… (voices still loading)'); SAY.bad = []; say('Euro Dollar, buy strong', 0, true); });
    const vFill = () => { const el = $('vsel'); if (!el) return; const V = enVoices(), h = '<option value="">🔊 Built-in Desk voice</option><option value="auto">Chrome voice: Auto (male)</option>' + V.map(v => `<option value="${esc(v.name)}">${v.localService ? '💻 ' : '🌐 '}${esc(v.name)}</option>`).join(''); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } el.value = cfg.vSrc === 'auto' || V.some(v => v.name === cfg.vSrc) ? cfg.vSrc : ''; };
    vFill(); setTimeout(vFill, 1500); try { speechSynthesis.addEventListener('voiceschanged', vFill); } catch (e) {}
    $('vsel').addEventListener('change', () => { cfg.vSrc = $('vsel').value; put('cfg2', cfg); SAY.bad = []; SAY.ok = null; say('Euro Dollar, sell', 0, true); });
    $('scAl').value = String(+cfg.scAl || 0); $('scAl').addEventListener('change', () => { cfg.scAl = +$('scAl').value; put('cfg2', cfg); drawGlp(); });
    $('sca').addEventListener('click', () => { scA = null; drawSc(); });
    $('tpa').addEventListener('click', () => { tpA = null; drawTp(); });
    if (BDX) { $('tpw').style.display = ''; $('tpS').value = String(+cfg.tp || 0); $('tpS').addEventListener('change', () => { cfg.tp = +$('tpS').value; put('cfg2', cfg); $('tpst').innerHTML = tpStatsHTML(); }); $('tpst').innerHTML = tpStatsHTML(); setInterval(() => { const e = $('tpst'); if (e) e.innerHTML = tpStatsHTML(); }, 5000); }
    $('mans').addEventListener('click', e => { if (e.target.closest('[data-manclr]') && confirm('Clear your ' + (LIVE() ? 'Live 5m' : 'manual') + ' trade results?')) { manl = manl.filter(x => !!x.lv !== LIVE()); manSave(); drawMan(); } });
    $('mn').addEventListener('click', () => { cfg.min = !cfg.min; $('b').style.display = cfg.min ? 'none' : ''; put('cfg2', cfg); });

    const save = () => {
      const tf = +$('tf').value; if (tf !== SP()) { cfg.tf = tf; $('ex').value = tf; }   // new timeframe: trade length = one candle
      cfg.strat = $('sg').value; cfg.stratBy = Object.assign({}, cfg.stratBy, { [cfg.mode]: cfg.strat }); cfg.fTrend = $('ftr').value; cfg.f3 = $('f3').checked; cfg.dTol = +$('dtl').value; cfg.dMin = +$('dmn').value; cfg.pStep = +$('pst').value; cfg.pTrend = $('ptr').value;
      cfg.exp = +$('ex').value; cfg.del = +$('dl').value; cfg.minS = +$('ms').value; cfg.minPay = +$('mp').value; cfg.pay = Math.min(100, Math.max(1, +$('pa').value || 85));
      cfg.mtf = $('mt').checked; cfg.edge = $('ed').checked; cfg.snd = $('sn').checked; cfg.big = $('bg').value !== 'off'; if (cfg.big) cfg.alw = $('bg').value; cfg.dn = $('dn').checked; cfg.pre = $('pr').value;
      put('cfg2', cfg);
    };
    $('pstp').addEventListener('change', () => { if (!sel) return; cfg.pStepP = Object.assign({}, cfg.pStepP); const v = $('pstp').value; if (v === '') delete cfg.pStepP[sel]; else cfg.pStepP[sel] = +v; });   // runs before the save below
    for (const id of ['sg', 'ftr', 'f3', 'dtl', 'dmn', 'ptr', 'pst', 'pstp', 'tf', 'ex', 'dl', 'ms', 'pa', 'mp', 'mt', 'ed', 'sn', 'bg', 'dn', 'pr']) $(id).addEventListener('change', async () => {
      if (id === 'pr' && $('pr').value === 'desk' && typeof Notification !== 'undefined' && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (e) {} }
      if (id === 'dn' && $('dn').checked && typeof Notification !== 'undefined' && Notification.permission !== 'granted') { try { await Notification.requestPermission(); } catch (e) {} if (Notification.permission !== 'granted') { $('dn').checked = false; $('dn').parentNode.lastChild.textContent = 'Desktop notification: blocked by Chrome. Allow notifications from the icon left of the address bar, then tick again.'; } } save(); for (const n in A) { backtest(A[n]); A[n].J = {}; for (const g of ACT()) { const k = A[n].k[SPg(g)]; if (k.length) A[n].J[g] = judge(A[n], k.length - 1, g); } } syncControls(); if (id === 'sn' && cfg.snd) { pinged.delete('test'); ping('test'); } render(); });
    $('bStep').addEventListener('change', () => { cfg.bStep = +$('bStep').value; put('cfg2', cfg); drawMode(); });
    $('glp').addEventListener('click', e => { const mb = e.target.closest('[data-mkt]'); if (mb) { e.stopPropagation(); cfg.mkt = mb.dataset.mkt; put('cfg2', cfg); drawGlp(); return; } const b = e.target.closest('[data-pts]'); if (!b) return; e.stopPropagation(); cfg.bStep = +b.dataset.pts; put('cfg2', cfg); drawMode(); drawGlp(); });
    for (const id of ['tg1', 'tg2', 'tg3']) $(id).addEventListener('change', () => { cfg.tgSig = $('tg1').checked; cfg.tgPre = $('tg2').checked; cfg.tgRes = $('tg3').checked; put('cfg2', cfg); });
    $('tgc').addEventListener('click', async () => {
      const v = $('tgt').value.trim(); if (!v && !cfg.tgTok) { $('tgs').textContent = 'Paste the token first.'; return; }
      const old = cfg.tgTok; if (v) { cfg.tgTok = v; if (v !== old) { cfg.tgChat = null; put('tgoff', 0); } }
      $('tgs').textContent = 'Checking…';
      try { const me = await tgCall('getMe', {}); cfg.tgName = me.username || ''; put('cfg2', cfg); $('tgt').value = ''; put('tglead', null); tgBeat(); }
      catch (e) { if (v && tgErr === 'token') { cfg.tgTok = old; } put('cfg2', cfg); }
      syncControls();
    });
    $('chn').addEventListener('change', () => { cfg.chName = $('chn').value; cfg.chName = chNames().join(', '); $('chn').value = cfg.chName; put('cfg2', cfg); chStat = {}; });
    $('chal').addEventListener('change', () => { cfg.chAl = $('chal').value; put('cfg2', cfg); if (chA) { $('chb').className = 'chb'; if (!alertSig) closeAlert(); drawCh(); } });
    $('mds').addEventListener('pointerdown', e => e.stopPropagation());
    $('awy').addEventListener('pointerdown', e => e.stopPropagation());   // 2.17.1: the header (drag handle) took the press
    $('awy').addEventListener('click', e => { e.stopPropagation(); setAway(!cfg.away); });
    $('mds').addEventListener('click', e => { const x = e.target.closest('[data-mode]'); if (!x || x.dataset.mode === cfg.mode) return; e.stopPropagation(); setMode(x.dataset.mode); });
    $('md').addEventListener('click', e => { e.stopPropagation(); setMode(cfg.mode === 'man' ? 'live' : cfg.mode === 'live' ? 'score' : 'man'); });
    function setMode(mode) { cfg.mode = mode; if (man && !!man.lv !== LIVE()) { man = null; manNote = ''; }   /* 2.21.0: a Live check stays in Live mode */ if (mode === 'score' && !+cfg.scAl) { cfg.scAl = 80; $('scAl').value = '80'; } const st = cfg.stratBy[cfg.mode]; if (st !== cfg.strat) { cfg.strat = st; for (const n in A) { backtest(A[n]); A[n].J = {}; for (const g of ACT()) { const k = A[n].k[SPg(g)]; if (k.length) A[n].J[g] = judge(A[n], k.length - 1, g); } } syncControls(); } put('cfg2', cfg); if (cfg.mode !== 'bot' && alertSig) closeAlert(); if (cfg.mode !== 'tg') chHide(); drawMode(); render(); drawGlp(); }
    $('md').addEventListener('pointerdown', e => e.stopPropagation());
    $('man').addEventListener('pointerdown', e => e.stopPropagation());
    $('man').addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-man]'); if (b) manPress(+b.dataset.man);
      if (e.target.closest('[data-manclr]') && confirm('Clear your ' + (LIVE() ? 'Live 5m' : 'manual') + ' trade results?')) { manl = manl.filter(x => !!x.lv !== LIVE()); manSave(); drawMan(); } });
    $('lsc').addEventListener('click', e => LSC.click(e));
    $('manx').value = String(cfg.manExp || 60); $('manx').addEventListener('change', e => { cfg.manExp = +e.target.value; put('cfg2', cfg); });
    $('res').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return;
      if (b.dataset.r === 'hide') { cfg.resHide = !cfg.resHide; put('cfg2', cfg); render(); }
      else if (b.dataset.r === 'sccsv') scCsv();
      else if (b.dataset.r === 'manclr') { if (confirm('Clear your manual check results?')) { manl = manl.filter(x => x.lv); manSave(); render(); } }
      else if (b.dataset.r === 'lvclr') { if (confirm('Clear your Live pair check results?')) { manl = manl.filter(x => !x.lv); manSave(); render(); } }
      else if (b.dataset.r === 'lrclr' || b.dataset.r === 'drclr' || b.dataset.r === 'rfclr') { const kd = b.dataset.r.slice(0, 2); if (confirm('Clear all ' + SPX[kd].nm + ' results? Export CSV first if you want to keep them.')) { SPL[kd] = []; spSave(kd); if (kd === 'lr') lrl = SPL.lr; render(); } }
      else if (b.dataset.r === 'lrcsv' || b.dataset.r === 'drcsv' || b.dataset.r === 'rfcsv') spCSV(b.dataset.r.slice(0, 2));
      else if (b.dataset.r === 'scclr') { if (confirm('Clear all score alert results? Export CSV first if you want to keep them.')) { scl = []; scSave(); render(); } }
      else if (confirm('Clear all results: your signal log and the channel signal results? Export CSV first (Connection details) if you want to keep them.')) { log = []; put('log2', log); chl.length = 0; chSave(); scl = []; scSave(); for (const n in A) for (const g in A[n].st) A[n].st[g] = newSt(); render(); } });
    $('chon').addEventListener('change', () => { cfg.chOn = $('chon').checked; put('cfg2', cfg); chStat = {}; if (cfg.chOn) chRead().catch(() => {}); });
    $('tgx').addEventListener('click', () => { if (!cfg.tgChat) { $('tgs').textContent = 'Link your chat first: send /start to your bot.'; return; } tgSend('Test from OTC signal desk: Telegram is working.'); });
    $('tgu').addEventListener('click', () => { cfg.tgTok = ''; cfg.tgName = ''; cfg.tgChat = null; put('cfg2', cfg); put('tglead', null); put('tgoff', 0); tgLead = false; syncControls(); });
    $('scan').addEventListener('click', e => { const tr = e.target.closest('tr[data-a]'); if (tr) { setSel(tr.dataset.a); syncControls(); render(); } });
    $('clr').addEventListener('click', () => { if (confirm('Clear the whole signal log? Export it first if you want to keep it.')) { log = []; put('log2', log); render(); } });
    const recBtn = () => { $('recon').textContent = cfg.rec === false ? '● Resume recording' : '⏸ Pause recording'; }; recBtn(); $('recon').addEventListener('click', () => { cfg.rec = cfg.rec === false; put('cfg2', cfg); recBtn(); recStat(); });
    $('recx').addEventListener('click', recExport); $('recc').addEventListener('click', recClear); $('recd').addEventListener('toggle', () => { if ($('recd').open) { recFlush(); REC.n = null; setTimeout(recStat, 400); } });
    $('csv').addEventListener('click', exportCsv); $('csvt').addEventListener('click', exportTgCsv);
    $('cp').addEventListener('click', async () => {
      const t = `messages ${msgs}, ticks ${ticks}\nthis tab: ${Object.keys(A).map(n => n + ' 15s:' + A[n].k[15].length + ' 1m:' + A[n].k[60].length + ' 5m:' + A[n].k[300].length).join(', ')}\nother tabs: ${Object.keys(R).join(', ')}\n---\n` +
        log.filter(s => !s.hid).slice(0, 50).map(s => [hms(s.t), s.a, s.st || 'tb', tfn(s.tf || 15), s.dir > 0 ? 'BUY' : 'SELL', lab(s.st, s.sc), pct(s.rate), s.res || 'open'].join(' ')).join('\n') + '\n---\n' + raw.join('\n---\n');
      try { await navigator.clipboard.writeText(t); $('cpm').textContent = 'Copied'; } catch (e) { $('cpm').textContent = 'Copy blocked; select the text above'; }
    });
    timer = setInterval(render, 500); setInterval(drawClock, 200);
    const fast = () => { const t = Date.now(); if (TM.last) { const g = t - TM.last; if (g < 150) return; TM.gaps.push([t, g]); if (TM.gaps.length > 600) TM.gaps.shift(); } TM.last = t;
      manCheck(); scScan(); try { strongScan(); } catch (e) {} tpReady(); drawTp(); for (const n in A) if (isLive(n)) try { fmCheck(n); } catch (e) {} drawSc(); if (MM()) drawMan(); else drawGlp(); };
    setInterval(fast, 250);
    // 2.20.1 worker clock: keeps the alerts on time when this tab is hidden behind another tab or window
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'], { type: 'text/javascript' }))); w.onmessage = fast; TM.wk = true; } catch (e) { TM.wk = false; }
    drawMode();
    render();
  }

  const CKN = { tb: ['trend', 'bounce', 'rsi', 'macd', 'bollinger', 'htf'], rn: ['wick_shape', 'round_line', 'push', 'trend', 'rsi', 'htf'], bs: ['band_poke', 'wick', 'stochastic', 'level', 'not_runaway', 'htf'], pw: ['pin_shape', 'long_wick', 'htf'], dr: ['short_trend', 'rejection_1', 'rejection_2', 'one_pin', 'same_line', 'htf'], fs: ['trend', 'leg', 'fib_zone', 'sar_flip', 'filter', 'htf'] };
  // channel signals and manual presses: the check, what the glance said, and the result
  function exportTgCsv() {
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const rows = get('chl', chl).filter(x => x.T).map(x => ({ T: x.T, src: x.ch || 'forwarded', a: x.a ? nice(x.a) : x.key, dir: x.dir, exp: x.exp, chk: x.ok === true ? 'PROCEED' : x.ok === false ? 'SKIP' : 'not checked', gl: x.gl, chkd: x.chkd, res: x.res, pay: x.pay, claim: x.claim, sc: scoreOf(x.chk, x.gl) }))
      .concat(get('scl', scl).map(x => ({ T: x.T, src: 'Score alert', a: nice(x.a), dir: x.dir, exp: x.exp, chk: 'score ' + x.pct + '% (level ' + x.lvl + '%)', gl: x.gl, chkd: true, res: x.res, pay: x.pay, sc: scoreOf(x.chk, x.gl) })))
      .concat(get('manl', manl).map(x => ({ T: x.T, src: 'Manual', a: nice(x.a), dir: x.dir, exp: x.exp, chk: x.ok === true ? 'GO' : x.ok === false ? 'NO GO' : 'not checked', gl: x.gl, chkd: true, res: x.res, pay: x.pay, sc: scoreOf(x.chk, x.gl) }))).sort((x, y) => x.T - y.T);
    const out = [['entry_time_local', 'source', 'pair', 'direction', 'trade_s', 'check', 'glance', 'glance_same_way', 'glance_opposite', 'score_pct', 'payout', 'result', 'channel_claimed']].concat(rows.map(x => [new Date(x.T * 1000).toLocaleString(), x.src, x.a, x.dir > 0 ? 'CALL' : 'PUT', x.exp, x.chk,
      x.chkd ? { same: 'same way', opp: 'opposite', mixed: 'both ways', none: 'no pattern', un: 'not enough candles' }[glGrp(x.gl)] : '', x.gl ? x.gl.s.map(g => GLN[g]).join(' + ') : '', x.gl ? x.gl.o.map(g => GLN[g]).join(' + ') : '', x.sc ? x.sc.pct : '', x.pay || '', x.res || '', x.claim || '']));
    const u = URL.createObjectURL(new Blob([out.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' })), el = document.createElement('a');
    el.href = u; el.download = 'tg-and-manual-signals-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  function exportCsv() {
    const cols = ['signal_time_utc', 'signal_time_local', 'pair', 'strategy', 'candle', 'strength', 'direction', 'shown', 'held_back_reason', 'both_agree', 'payout', 'breakeven',
      'reverse', 'tested_rate', 'tested_n', 'tested_from', 'rsi', 'checks', 'trade_len_s', 'delay_s', 'min_strength', 'htf_check', 'round_step_pts', 'round_trend', 'round_rsi', 'min_payout',
      'entry', 'exit', 'result', 'checks_5', 'checks_passed', 'glance', 'score_pct', 'why'];
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const rows = log.slice().sort((x, y) => x.t - y.t).map(x => {
      const g = x.st || 'tb', ck = x.ck ? (CKN[g] || [...x.ck].map((_, k) => 'check' + (k + 1))).map((nm, k) => nm + ':' + (x.ck[k] === '1' ? 'ok' : x.ck[k] === '0' ? 'no' : 'off')).join(' ') : '', cf = x.cf || {};
      return [new Date(x.t * 1000).toISOString(), new Date(x.t * 1000).toLocaleString(), nice(x.a), ({ tb: 'trend_bounce', rn: 'round_number', bs: 'band_stochastic', pw: 'long_wick_pin_bar', dr: 'double_rejection', fs: 'fib_sar' })[g], tfn(x.tf || 15), lab(g, x.sc),
        x.dir > 0 ? 'BUY' : 'SELL', x.hid ? 'no' : 'yes', x.hid || '', x.both ? 'yes' : '', x.pay || '', x.pay ? (be(x.pay) * 100).toFixed(1) : '', x.rev ? 'yes' : '',
        x.rate == null ? '' : (x.rate * 100).toFixed(1), x.n, x.src || '', x.rsi == null ? '' : x.rsi, ck, x.p, x.d, cf.minS == null ? '' : cf.minS, cf.mtf == null ? '' : cf.mtf ? 'on' : 'off',
        g !== 'tb' ? (cf.rStep === 0 ? 'auto' : cf.rStep) : '', g === 'rn' && cf.rTrend != null ? (cf.rTrend ? 'on' : 'off') : '', g === 'rn' ? cf.rRsi || '' : '', cf.minPay || '',
        x.entry == null ? '' : x.entry, x.exit == null ? '' : x.exit, x.res || 'open', x.chk ? (x.go ? 'all passed' : 'not all') : '', x.chk ? x.chk.filter(c => c.startsWith('✓')).length + '/' + x.chk.filter(c => !c.startsWith('·')).length : '',
        x.chk ? glTxt(x.gl) : '', (S => S ? S.pct : '')(scoreOf(x.chk, x.gl)), x.why || ''].map(q).join(',');
    });
    const blob = new Blob([[cols.join(','), ...rows].join('\n')], { type: 'text/csv' }), u = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = u; el.download = 'otc-signals-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.csv';
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }

  function pairs() {
    const out = {}, now = Date.now();
    for (const n in R) if (now - R[n].ts < 15000) out[n] = Object.assign({ remote: true }, R[n]);
    for (const n in A) if (isLive(n)) out[n] = summary(n);
    return out;
  }

  function render() {
    if (!root) return;
    drawAlert(); drawCh();
    const now = Date.now() / 1000, P = pairs(), names = Object.keys(P).sort();
    $('dot').className = 'dot' + (names.length ? ' on' : '');
    if (!sel || !P[sel]) setSel(names.find(x => /(USDBRL|BRLUSD).*otc/i.test(x)) || names[0] || '');

    const live = cfg.mode === 'score' ? null : log.filter(s => !s.hid && !s.res && now < (s.lt || 0) + s.d + 2).sort((x, y) => y.t - x.t)[0];   // 2.20.2: no card once too late
    let h, cls = 'sig';
    if (live) {
      const good = live.rate != null && live.rate > be(live.pay) && live.n >= 30, T = times(live);
      cls += ' live';
      h = `<div class="m">${T.txt} · ends in ${Math.max(0, Math.ceil(T.exp - now))}s</div>
        <div class="row"><span class="dir ${live.dir > 0 ? 'up' : 'dn'}">${live.dir > 0 ? '▲ BUY' : '▼ SELL'}</span><span style="font-size:18px;font-weight:800">${nice(live.a)}</span><span class="tag">${lab(live.st, live.sc)}</span>${live.rev ? '<span class="tag hot">REVERSE</span>' : ''}<span class="tag">${tfn(live.tf || 15)} candles</span></div>
        <div class="why">${live.why}</div>${botInfo(live, true)}
        <div>Tested <b class="${good ? 'up' : 'dn'}">${pct(live.rate)}</b> over ${live.n}${live.src === 'history' ? ' (history)' : ''} · ${payTxt(live.pay)} · breakeven ${pct(be(live.pay))}${good ? '' : ' · <span class="dn">no measured edge</span>'}</div>
        <div class="bar"><i class="${good ? '' : 'bad'}" style="width:${(live.rate || 0) * 100}%"></i><s style="left:${be(live.pay) * 100}%"></s></div>`;
    } else if (!names.length) {
      h = `<div class="m">No prices yet</div><div>Open a Quotex chart. Every pair open in a Quotex tab is scanned here.</div>`;
    } else {
      h = `${cfg.mode === 'tg' ? '<div class="m" style="color:#4aa3ff">📡 TG trades: alerts come from the channel signals; the bot\'s own signals still show below without alerts.</div>' : cfg.mode === 'score' ? '<div class="m" style="color:#c792ff">📊 Score mode: alerts and Telegram only for score alerts (level at the bottom left); the bot\'s own signals still show below without alerts.</div>' : ''}<div class="m">${SN[cfg.strat]} · ${ACT().map(g => LET[g] + ' ' + tfn(SPg(g)) + ' candles, ' + tfn(EXg(g)) + ' trades' + (g === 'bs' && cfg.bRev ? ', REVERSE' : '')).join(' · ')} · ${cfg.minS < 5 ? 'normal and strong' : 'strong only'} · ${FM() ? 'market: ' + ({ range: 'range (ATR)', trend: 'trend (5m)', off: 'any' })[cfg.mkt || 'range'] + ' · ' : ACT().some(g => g !== 'bs') ? tfn(CP()) + (cfg.mtf ? ' must agree · ' : ' check off · ') : ''}${FM() ? 'signal 10 s before the open · result = next full candle' : cfg.del + 's delay'}</div><div style="font-size:18px;font-weight:700">Waiting for a signal on ${names.length} pair${names.length > 1 ? 's' : ''}</div>`;
    }
    $('sig').className = cls; $('sig').innerHTML = h;
    $('pre').innerHTML = cfg.pre === 'off' ? '' : pres.filter(x => now < x.end + 1 && !log.some(y => !y.hid && y.a === x.a && y.st === x.st && y.t === x.end)).map(x =>
      `<div class="pre">GET READY · ${x.dir > 0 ? '▲ BUY' : '▼ SELL'} ${nice(x.a)}?<div style="font-size:15px;font-weight:800;color:#ffd84a">Enter the ${hms(x.end)} candle · in ${Math.max(0, Math.ceil(x.end - now))}s</div><div class="m">${SN[x.st]}${RV(x)} · ${lab(x.st, x.sc)} so far. Only if the signal comes.</div></div>`).join('') +
      pres.filter(x => x.miss && now < x.end + 8).map(x => `<div class="pre" style="border-color:#7a8a93;color:#c9d6dc">NOT CONFIRMED · ${x.dir > 0 ? 'BUY' : 'SELL'} ${nice(x.a)} (${hms(x.end)}, closed ${x.cl})<div class="m">${esc(x.miss)}. No signal, do not trade it.</div></div>`).join('');

    $('scan').innerHTML = names.map(n => {
      const s = P[n], open = log.find(x => !x.hid && x.a === n && !x.res && now < (x.lt || 0) + x.d + x.p + 1);
      const gs = Object.keys(s.G || {}), two = gs.length > 1, pre = g => two ? `<span class="m">${LET[g]} </span>` : '';
      const sc = s.n < 56 ? `<span class="m">${s.n}/56</span>` : gs.map(g => { const x = s.G[g]; return x.sc == null ? '' : pre(g) + (g === 'rn' || g === 'pw' || g === 'dr' || g === 'fs' ? `<span class="${x.sig ? (x.d > 0 ? 'up' : 'dn') : 'm'}">${x.sig ? lab(g, x.sc) : x.nok + '/' + (x.tot || 4)}${x.d > 0 ? '▲' : '▼'}</span>` : `<span class="${x.sc >= cfg.minS ? (x.d > 0 ? 'up' : 'dn') : 'm'}">${x.sc}/5${x.d > 0 ? '▲' : '▼'}</span>`); }).join('<br>');
      const rt = gs.map(g => { const x = s.G[g]; return pre(g) + `<span class="${x.rate != null && x.rate > be(s.pay) && x.rn >= 30 ? 'up' : 'm'}">${pct(x.rate)}<span class="m"> /${x.rn}</span></span>`; }).join('<br>');
      return `<tr data-a="${n}" class="${n === sel ? 'on' : ''}"><td>${nice(n)}${s.pay ? `<span class="m"> ${s.pay}%</span>` : ''}</td><td>${s.px}</td><td>${sc}</td><td>${rt}</td><td>${open ? `<span class="tag hot">${open.dir > 0 ? 'BUY' : 'SELL'}</span>` : ''}</td></tr>`;
    }).join('');

    const s = P[sel];
    $('det').innerHTML = !s ? '' : `<div class="m"><b style="color:#e6f4f8">${nice(sel)}</b>${s.remote ? ' (from another tab)' : ''}</div>` +
      (s.n < 56 ? `<div class="m">Collecting candles: ${s.nTxt || s.n + '/56'}. Switch this pair's Quotex chart to ${s.need || tfn(SP())} once: Quotex sends the history and this fills at once.${SPS().includes(5) ? ' 5s candles also fill on their own in about 5 minutes.' : ''}</div>` :
        Object.keys(s.G || {}).map(g => `<div class="m"><b style="color:#e6f4f8">${SN[g]}</b> · last ${tfn(SPg(g))} candle · tested from ${s.G[g].src}<br>${s.G[g].chk}</div>`).join(''));

    const shownLog = log.filter(x => !x.hid), done = shownLog.filter(x => x.res === 'win' || x.res === 'loss'), w = done.filter(x => x.res === 'win').length, pl = (w * cfg.pay / 100 - (done.length - w)) * 10;
    const by = ['tb', 'rn', 'pw', 'dr', 'fs', 'bs', 'bsr'].flatMap(g => [5, 15, 60].flatMap(f => [5, 4].map(k => { const d = done.filter(x => (x.st || 'tb') + (x.rev ? 'r' : '') === g && x.sc === k && (x.tf || 15) === f), ww = d.filter(x => x.res === 'win').length; return d.length ? `${g === 'bsr' ? 'Band reverse' : GRP[g]} ${tfn(f)} ${lab(g === 'bsr' ? 'bs' : g, k)}: ${ww}/${d.length} (${pct(ww / d.length)})` : ''; }))).filter(Boolean).join('<br>');
    const pd = pres.filter(x => now > x.end + 3), ph = pd.filter(x => x.hit || log.some(y => !y.hid && y.a === x.a && y.st === x.st && y.t === x.end)).length;
    { const el = $('res'), h = cfResHTML(); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } }   // 2.20.3: score alert results only
    $('tgs').textContent = tgStatus(); $('chs').textContent = chStatus();
    $('dbg').textContent = `This tab: ${msgs} messages, ${ticks} price ticks · ${Object.keys(A).map(n => nice(n) + ' 15s:' + A[n].k[15].length + ' 1m:' + A[n].k[60].length + ' 5m:' + A[n].k[300].length).join(', ') || 'no pairs'} · other tabs: ${Object.keys(R).map(nice).join(', ') || 'none'}`;
    $('raw').textContent = raw.slice(0, 4).join('\n---\n');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  addEventListener('load', mount);
  setInterval(mount, 2000);
})();
