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
  // 2.25.2 BUILT-IN VOICE: short recorded words (made offline with the open Kokoro TTS model, Apache 2.0, voice 'am_michael') played through the
  // same sound system as the tones, so it speaks even where Chrome's speech is silent (some Chromebooks). Default.
  const VCL = {"aussie canadian":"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","aussie dollar":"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","aussie kiwi":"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","aussie swiss":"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","aussie yen":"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","buy":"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","buy strong":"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","dollar canadian":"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","dollar peso":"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HI5RSS1BkfOhZiPVEezgTod2Mvuh7N/1qkcpJf6fpuZWZyA9+hJ///zoRP9kR3JGOYgUwoYoCJEQ//NUxMAYekKMfnhHGEP///yCDAFW0jzfke3gB0nJeJSC5oAgp05OROG4mjrFdMfX4cZdFTHeCwoGhm+xM7prdTKx2kVhniSkbVjDmAP/lsECg6eN+IgmgURuYJxgGKnA+kw6i/6a1N9wCLDjZYmVOH0lzCf///So//NUxMkYqu6VFnpEPsUEVwqF8HIYkEHgdEOTDGXhjDcYXIbzjQ6pk06U3FH/yvNqrST7JsSrtRn2Kfo6POMp0MXNLcqlKM5gG7Teqfd1Zv9jGfuR2epATiMgaA4iG041//EI2700hM6dLRZaTEFNRaqqhNK3Asgs//NUxNEZqV6BvsMGTMAUguhMxmkuUrx7JGewpZo3ITPFzsJP6i/v4ZYYsUKJmI0TP/6//+XXqVgwJDwWU3j3nSP//+vX9pEqrKq0fnfJVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxNUXad5sfMpErFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxNwRydZENHhEvFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","dollar swiss":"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ij/6iNIkZmhVJo1MjwuQxSMjEuoqSSot//IgaE0gauTiZfL5ByGEGLrmCKOkj6KST0f//WgmkpkW//NUxKQrs3J9vY+IAFums6ZLLnCWePRZTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxGAAAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","dollar yen":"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xMEXYfrJHnmEGANyQa46VFrrXxsLRQNY6JYo3e/NrtbXzJ1iYCuSIsHdYxS1PuaNAwoYN0bn//+RHQYCwMYq1LcLHU/b6iRAeRXXT/CT6+Inpnpo6epsUzrda3/+HxoqSgZEJV77arAVJ/gF5ShW8tz1iI0h//NUxM4XShbBvlJKGNZIWVqrVtTqcLWgebQlRLDhQx2lKrFbRXVkDoj/6N1LyiRTiEH1YsxDsRkSu3+3+66GOjnEou4JQaVKcM1i3qQdhUj/5Zf6+SURJy3/1gq49eACBOQYQYMHQXATCqBBI/0LkMy9rBlGfX2X//NUxNsW8VqgVnsGPJrqr7enjXuoiUVywNzyl1206a9v99qroVyGhLgIjA8tf0vr2ZUeaYcjnHHmjpQuMOK1a6f/Z987c5xaaLmlUoiD7pUOGh1+5U3/6FUkirhEsRtBVYwRb+dVCDsMKFO2jjSmTK9BNhLypU6X//NUxOoZKn6VFnpEPEL0PapseXW2x6uM9/9X8PzwZKF1WbTNk6xUpWpl/WZpdxxdV9aqmZmemW/+ZMHEXVrbmS5qZAQnCJBya//+ln/3toKwzgMIMKVg4gcZmBkZVBQULFqP/62xVbMRuQK/9KoAAWIAkxNd0WYQ//NUxPAckjJwVsMOfBPCECkZChCiNnl0r0jgpeIJ/fnzUmC5EOKer3oqPOR6kOlVEQ+Ag8jf/S59yIdGS/tIZBcOmOaxVQlvv/5eshyJeXMZdlnGQE8WcFv/6/XxUkFg//RVAAdjAQEbdlEjQiiTCBh0mo6eveaX//NUxOgcimZ9nsMGnGjZE2zHGG53PW4ZkVBKJEO7vXoLFA0QHFisToKARbQann713RJxCRxaAwJRU9/n+SEURKSf/3L/73YxhUEAqmCZpy7zZyGAARFz7/XxRR+boOuqoCghMheuFMW5RgToCaOFDTlOZDlcKhUK//NUxOAXymZ+XnpKPIiFQqFJKhQoUMcr+yElSCwGjSrNWRVVVPeZIyCkaokArAISce+VBUFQ2DRZ4NAqdwZhrUDQNQZBVzoldiaWPFmlf/UFQVBUFQV//K//xpZ5ZUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVV//NUxOsbQgZ2XnpGWFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxOkY4PpQAnpMdFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","dollar zloty":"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","euro aussie":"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w0Ig7FjLi6j+OceOczf9XVP/9SBFP2nchSTwjUKRJ3olNf///anPI+pGadDmZXMyXYn///9lKo8A//NUxOgdiZqq/tmKnBUtsQRUcSfDwnYIjKIuwGSTWa6sWTLsdlLb7xSUGJbm1J/VTqXZ1qWBRADGvcz//lYqGEWRy/5Uun/6t/7bVLElMiuTPXJDcqDOlQSEQ///uRFxgVOgwIdBEl9kjYYEMUYEnAAXIhkENzWt//NUxNwb++a6XnoE3sKjBoG4xjOSsVr0i/f73veiUdoPGOAqUM4uf7E1KPgDjkCKCAj2b02zOqBgsScKV2mU9vR02/+zf/1Z2nVyzVZCGOMZ///+stID3dg5KXP//YUaMgCFYh1IIuqkiXg7EYeRFLB6pKq9Kieq//NUxNcY+mK6XklHOnWwneMRjZnU6SS1HxNTTT/wtk8SKkCqiYQQeF+FZ6///+rhpD4x0Mdlml/rQ9J2m/7//Q/IOgoZaginCAjuMdFRv6f////8lVsztfWwtg24HDZz3/0Dg3UMvfUgIQgOohNoZ+BzHOnVYyry//NUxN4W8laifGDE0Knyte7bfiBqBDcVdDeUH4ZIFw8PqIvb/ibmHoWNAWAWBqRYda//9rHHH6lTMOu9TX/+sJaxdfX//f///9rF0xpKMqOOZrBn/+32piq8VIjACGQEd//pCsWFguogNlxoJpSSt61ttAAIJDCZ//NUxO0bm1KOfmIE3KGA0qqqWojtecSFadJdDzokp1L2dInT63UpA3NCQHGbLPqSTLpk9bEVKgY2QNjUmxkTIsmZFBtgZCG8j6KyJqLsKwWaagvkH2JAc0mloGA0w9kLhiGk8koqE+I5G+ThOjlGY5JOE8TJsml6//NUxOkbWj6BvU9AAJ10V9GgmtBNaCb+gcWuttaSR1AyQZ7s6RkmXll1aKSX1L2esoLb+j6nRV/qfWgjQUtSCP63TS/Qmt3nsqSo5aoTz6JJORAJJKt/Y4lhxKnljiUtVf52///8z5xjqcFAJKnmZOBgEicSrz6J//NUxOYuk5ZyXZiQAB3UDIa/xLiVbqzolxLxKGxK6V6zv//+oGhgd/9R7iLlj3K1TEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJYTWSIcIcYwAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","euro canadian":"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","euro dollar":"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","euro kiwi":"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","euro pound":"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","euro swiss":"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","euro yen":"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xG0X2WbWXmGEnORrmmHGKSXm+WXSCcserJMZwFjIblbY5lRynBiAo41VTVP0R1MYSRTzN6b1//t7eFiwgxxlJRv///1TWqUlHGTzHOFHnd6U8q/ev51WvQHXkxtpEXY3HW1ywurNCLR+IKqbAWNoZTackXLf//NUxHgXgrrNnlmEHn3MZJqVfsSb/z3R8dTwnarckOivs/+ZHEjDQWyGcv9EGQVNs5HjWxEhADw+Rd+dlRFw7iL8l/zwd/v/JQ1VAltCk5ze3GZZe6xUHMOrFM1jSTJoEqqGp52Zjv3TFAIdec7HRq6iGRbtIpAB//NUxIUVyZrBvkmKntLf//lvVSyq6egQQQ4cNNOgYDU5IWeaBwF1uSXWRUEBELPpN2Oo7bPSAVdXupZ939UGlQ2rSUFUzvx7w0FMOIWm/lBHkR4SwRiLKKQl3/xKXLxEgCJry/5aaHE3OTQq4GZF/+V8+dOIn/5d//NUxJgX0ZqRtsGEXMzkhsBBTDxgvf/mxRgo0wJwQGHHzgARKZsx/7iaHB5Njx9n+tUAGy4pt+96OdpCQ1JkPEJ1+9gnScrj4Mxdbdz52nkEABiSdM+ZVtOZFilmmcUVBCf/X1oc5lIVnfVpnMMwsLBYTtxK72gU//NUxKMXEZaNvsGGWOguSEp0qdEJ7ASovZWr/0raW/CaAUm2chHkf+H4M5dECifaDZq/GaWbnpVjUnOfhhzHVyazt5EYGwjAAQ1Vm1TjCTKpCOuX+aGDLS//7//jiqdKoyq+f+ItadeJJUZTELrSM80qGtV2oUH7//NUxLEWaZ6GVnmElCUtQz/3Wq9TyVUSU0KgyQ1ZQqMAmJarcj88wdusIyaafqTT0vf5/pivptOW60ajUNiRVK4k+DCmhTH1o17bwC7TpQFYqWpBe1Wx5lDQzFGbVN2RRide6MSyrZ+rZ59bN0pJukhdSzI8Mo3v//NUxMIYCaqKX1hAABx3jj9jduU5Xu093devXo86fOrjV/dX/x1qtNbsY3+Y//9psKfWH9sFziniI8DVH6kGBAwMAQMljxayiG7Kv0PEbwfh8uf5U6JZ1arCzFgSBImVQuIgSYCwJE1oWVhViJE1ccWREGFHVJgI//NUxMwrCjZYMZnAAAQdEowOcRfBXrduEuJVnazpLEvnf/0qPVHhFiJT6j3Lf//R53iXztVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxIoRiJHYDckYAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","get ready":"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","kiwi dollar":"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","kiwi yen":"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","pound aussie":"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ikyuTR8meKWIcQAihialJLymT5uQ4co2MVoq+FiIj0AdElFLkUWakOJo3Lv49jgTJwfzYcRigXjI//NUxLEXyjayX0koAvkyY/0CIE4XSJlkrEEMmMlJLoq/8tF8uuQIrFwxKp0tk+l0VskpzFH/8oHiodJ8rLJYwOizTUnxjDQgTGSnMVoqvrV//+TxAUSkkpmUT58ypEVKP7B6FUxBTUUzLjEwMFVVVVVVVVVVVVVV//NUxLwp03JICZqAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxH8AAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","pound canadian":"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","pound dollar":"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","pound kiwi":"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","pound swiss":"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","pound yen":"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","sell":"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FIUiWgAoAI8AmAIDCTUSSZGCVkXRKSNUStF5anmtNuYp5bTQKAhKIg2dIhoKjxgFASSpEkRInQqM//NUxJwWwSLKXkmGWhwFSssRJMOngqMHgIshLWMOj6vSSZ/p+dGf2u11TEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxKwXWNo8AMPMBFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","sell strong":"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","skip":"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"};
  const VB = {}; let vbq = 0;
  async function vbLoad(w) { if (VB[w]) return VB[w]; const b = Uint8Array.from(atob(VCL[w]), c => c.charCodeAt(0)).buffer; VB[w] = await chAC.decodeAudioData(b); return VB[w]; }
  function sayClip(t) {   // false = a word it has no recording for
    const T = String(t).toLowerCase().match(/[a-z]+,?/g) || [], W = [];   // the longest recorded phrase first: 'euro dollar', 'sell strong', 'get ready'
    for (let i = 0; i < T.length; i++) { const a = T[i].replace(',', ''), b = T[i + 1] && T[i + 1].replace(',', ''); if (b && VCL[a + ' ' + b] && !/,$/.test(T[i])) { W.push([a + ' ' + b, /,$/.test(T[i + 1]) ? .2 : .08]); i++; } else W.push([a, /,$/.test(T[i]) ? .2 : .08]); }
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
