// ==UserScript==
// @name         OTC Signal Desk
// @namespace    otc-signal-desk
// @version      2.29.0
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
   2.15.3: Under each score box (BUY / SELL): checks passed and glance patterns same / against.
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

  const DEF = { scan: false, scanMax: 10, best: true, brk: 2, chOn: false, quiet: false, mode: 'man', resHide: false, chAl: 'banner', chName: '', chLast: {}, chTz: {}, strat: 'tb', dTol: 0, dMin: 5, dStr: false, fTrend: 'sig', f3: true, pStep: 10, pStepP: {}, pTrend: 'sig', rStep: 0, rTol: 2, rTrend: true, rRsi: 'room', bExp: 15, bRev: false, tf: 15, exp: 15, del: 3, minS: 5, mtf: true, pay: 85, edge: false, snd: false, big: true, alw: 'window', dn: false, pre: 'desk', tgTok: '', tgName: '', tgChat: null, tgSig: true, tgPre: true, manExp: 60, stratBy: null, tgRes: true, minPay: 0, min: false, x: null, y: 80 };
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

  const BDX0 = /(^|\.)binodex\.app$/i.test(location.hostname);
  /* ---------------- read the prices the page receives (the scanner, 2.27.0, is the only part that sends) ---------------- */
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
  /* ---------------- 2.27.0 🛰 Scan all OTC pairs (Score mode, Quotex) ----------------
     The page's own requests are READ here (passed on unchanged) to find Quotex's connection and the pair your chart shows.
     With the scanner switched on, the Desk asks Quotex for other OTC pairs' prices with the same message the page sends when
     you click a pair (instruments/update): one request at a time, at least 1.2 s apart. It never touches trades. */
  const WSsend = typeof WebSocket !== 'undefined' && WebSocket.prototype.send;
  let QS = null, PAGE = '';
  const PAGE2 = new Set();
  if (WSsend && !BDX0) WebSocket.prototype.send = function (d) { try { pageSend(this, d); } catch (e) {} return WSsend.apply(this, arguments); };
  function pageSend(ws, d) {
    if (typeof d !== 'string' || !/^42\[/.test(d)) return;
    QS = ws;
    let m = d.match(/^42\["instruments\/update",\{"asset":"([^"]+)"/); if (m) { PAGE = m[1]; PAGE2.add(m[1]); if (A[m[1]]) chartOpened(m[1]); }
    m = d.match(/^42\["instruments\/unfollow","([^"]+)"/); if (m) PAGE2.delete(m[1]);
    m = d.match(/"currentAsset":\{"symbol":"([^"]+)"/); if (m) PAGE = m[1];
  }
  const INST = {};   // Quotex's pair list (the page receives it on load): name, payout, open
  function instList(j) {
    for (const r of j) { if (!Array.isArray(r) || !OTC(r[1])) continue;
      const pay = typeof r[5] === 'number' && r[5] >= 10 && r[5] <= 100 ? r[5] : null, open = typeof r[14] === 'boolean' ? r[14] : true;
      INST[r[1]] = { nm: typeof r[2] === 'string' ? r[2] : r[1], pay, open }; }
  }
  const OTC = n => /_otc$/i.test(String(n || ''));
  // forex only: both halves are real currencies (no gold, oil, crypto, indices or stocks)
  const FXC = new Set('USD EUR GBP JPY AUD CAD CHF NZD BRL INR PKR MXN ARS BDT COP DZD EGP IDR NGN PHP TRY ZAR SGD HKD CNH CNY KRW THB MYR VND SAR AED QAR KES LKR NOK SEK DKK PLN HUF CZK RUB ILS TWD CLP PEN UAH MAD TND JOD BHD OMR KWD'.split(' '));
  const FX = n => { const m = String(n || '').toUpperCase().match(/^([A-Z]{3})([A-Z]{3})_OTC$/); return !!m && FXC.has(m[1]) && FXC.has(m[2]); };
  const SCN = { req: {}, sent: 0, ws: null, t: 0, err: '' };
  const scanOn = () => !!cfg.scan && cfg.mode === 'score' && !BDX0;
  const isBg = n => scanOn() && !!SCN.req[n] && n !== PAGE && !PAGE2.has(n);
  const streaming = n => A[n] && Date.now() - (A[n].tT || 0) < 10000;
  function scanList() {
    return Object.keys(INST).filter(n => FX(n) && INST[n].open && (!cfg.minPay || !INST[n].pay || INST[n].pay >= cfg.minPay))
      .sort((x, y) => (INST[y].pay || 0) - (INST[x].pay || 0) || (!!SCN.req[y] - !!SCN.req[x]) || (x < y ? -1 : 1)).slice(0, Math.max(1, +cfg.scanMax || 10));
  }
  function qsSend(msg) {
    if (!QS || QS.readyState !== 1) { SCN.err = 'Quotex connection not found yet: reload the page or click any pair once'; return false; }
    try { WSsend.call(QS, msg); } catch (e) { SCN.err = 'send failed: ' + e.message; return false; }
    SCN.sent++; SCN.err = ''; return true;
  }
  function scanStep() {
    if (!scanOn()) { if (Object.keys(SCN.req).length) scanStop(); return; }
    if (QS !== SCN.ws) { SCN.ws = QS; SCN.req = {}; }            // new connection: ask again
    const now = Date.now(); if (now - SCN.t < 1200) return;       // at most one request every 1.2 s
    if (PAGE && A[PAGE] && !streaming(PAGE) && now - (SCN.pgT || 0) > 20000 && Object.keys(SCN.req).length) {   // your chart's pair stopped: ask for it again
      if (qsSend('42["instruments/update",{"asset":"' + PAGE + '","period":60}]')) { SCN.pgT = now; SCN.t = now; SCN.pgN = (SCN.pgN || 0) + 1; } return; }
    const list = scanList(); if (!list.length) { SCN.err = 'waiting for the pair list from Quotex (reload the page if this stays)'; return; }
    if (now - (SCN.pr || 0) > 3000) { SCN.pr = now;                  // pairs no longer in the list: stop them
      for (const n in SCN.req) if (!list.includes(n)) { if (n !== PAGE && !PAGE2.has(n)) qsSend('42["instruments/unfollow","' + n + '"]'); delete SCN.req[n]; } }
    const sec = qNow() % 60, win = sec >= 38 && sec <= 49;        // re-asks go just before the candle closes
    let n = list.find(x => !SCN.req[x] && x !== PAGE && !PAGE2.has(x));
    if (!n && win) n = list.filter(x => x !== PAGE && !PAGE2.has(x) && !streaming(x) && now - SCN.req[x] > 15000).sort((x, y) => SCN.req[x] - SCN.req[y])[0];
    if (!n) return;
    if (qsSend('42["instruments/update",{"asset":"' + n + '","period":60}]')) { SCN.req[n] = now; SCN.t = now; }
  }
  setInterval(() => { try { scanStep(); } catch (e) { SCN.err = String(e); } }, 300);
  function scanStop() {
    for (const n in SCN.req) if (n !== PAGE && !PAGE2.has(n)) qsSend('42["instruments/unfollow","' + n + '"]');
    SCN.req = {};
    if (PAGE) qsSend('42["instruments/update",{"asset":"' + PAGE + '","period":60}]');   // your chart's pair keeps streaming
  }
  function scanTxt() {
    if (BDX0) return 'Quotex only.';
    const list = scanList(), asked = list.filter(n => SCN.req[n]), live = asked.filter(streaming), pol = asked.filter(n => !streaming(n) && A[n] && Date.now() - A[n].last < 90000);
    return `${scanOn() ? '🟢 On' : cfg.scan ? '⚪ On, works in 📊 Score mode' : '⚪ Off'} · pair list: ${Object.keys(INST).length ? Object.keys(INST).filter(n => FX(n) && INST[n].open).length + ' open forex OTC pairs' : 'not received yet'}` +
      (scanOn() ? ` · asked ${asked.length}/${list.length} · streaming ${live.length} · polled ${pol.length} · requests ${SCN.sent}${SCN.err ? ' · ⚠ ' + SCN.err : ''}` : '');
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
    if (Array.isArray(j) && j.length > 10 && Array.isArray(j[0]) && typeof j[0][1] === 'string' && j.some(r => Array.isArray(r) && OTC(r[1]))) { instList(j); return; }
    walk(j, 0);
  }
  const ASSET = /^[A-Z0-9#]{3,14}(_otc)?$/i;
  const toSec = t => t > 1e12 ? t / 1000 : t;
  const isTime = t => typeof t === 'number' && toSec(t) > 1.5e9 && toSec(t) < 4e9;
  function walk(o, depth) {
    if (depth > 5 || o == null || typeof o !== 'object') return;
    if (Array.isArray(o)) {
      if (o.length >= 3 && typeof o[0] === 'string' && ASSET.test(o[0]) && isTime(o[1]) && typeof o[2] === 'number' && o[2] > 0) { if (A[o[0]]) A[o[0]].tT = Date.now(); tick(o[0], toSec(o[1]), o[2]); return; }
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
  function saveCache(n, P) { if (P < 60 && isBg(n)) return; const k = A[n] && A[n].k[P]; if (k && k.length) put(ckey(n, P), k.slice(P === 300 ? -300 : -400).map(c => [c.t, c.o, c.h, c.l, c.c])); }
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
    if (isNew && !isBg(name)) chartOpened(name);
    a.lastT = Math.max(a.lastT || 0, t);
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
    // 2.27.0: a scanned pair that does not stream: build its forming candle from the newest history prices
    if (isBg(name) && Date.now() - (a.tT || 0) > 5000 && Array.isArray(o.history)) { const nb = Math.floor(Date.now() / 60000) * 60 - 60;
      for (const r of o.history) if (Array.isArray(r) && isTime(r[0]) && typeof r[1] === 'number') { const t = toSec(r[0]); if (t >= nb && t > (a.lastT || 0)) tick(name, t, r[1]); } }
    a.last = Date.now(); if (!isBg(name)) chartOpened(name);
  }
  // you opened this pair's chart (its history came, or its prices started): show it at once, and drop the pair you left
  // (before 2.14.1 the old pair stayed selected until it had no prices for 15 s)
  // a pair stays listed while it gets prices; the pair you left goes 2 s after its last price (split charts keep both)
  let focus = null, focusAt = 0;
  const isLive = n => { const a = A[n], now = Date.now(); return !!a && ((now - a.last < 15000 && (n === focus || a.last > focusAt + 1000 || now - a.last < 2000)) || (isBg(n) && now - a.last < 90000)); };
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
  const payOf = n => { const a = A[n]; if (a && a.pay && Date.now() - a.payT < 60000) return a.pay; const r = R[n]; if (r && r.pay) return r.pay; const x = INST[n]; return x && x.pay ? x.pay : null; };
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
      return { S, txt: `\n<b>${d > 0 ? '🟢⬆️ if BUY' : '🔴⬇️ if SELL'}: ${S.pct}%</b>${lvl && S.pct >= lvl ? ' · <b>at your level</b>' : ''}\n${esc(J.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k).join('\n'))}\nglance: ${S.s} same way, ${S.o} against\n` }; };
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
  const tgB = d => d > 0 ? '🟢⬆️ BUY' : '🔴⬇️ SELL', tgC = d => d > 0 ? '🟢⬆️ BUY' : '🔴⬇️ SELL', TG_NO = '🟡✋ ';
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
  // 2.25.2 BUILT-IN VOICE: short recorded words (made offline with the open Kokoro TTS model, Apache 2.0, voice 'af_heart') played through the
  // same sound system as the tones, so it speaks even where Chrome's speech is silent (some Chromebooks). Default.
  const VCL = {"gap_to_fill":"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","get ready":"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","buy":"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","sell":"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xFwWqabSPnlHEkAtwlOBybd7iWnposidthqF2JI1wV02uEbsD+2VLa0QFN9guNo3IZxt94vXNjGajGtV7oNe//7wbHPbptdKhWEggZjyNVbaQGm9rFOJu///+rW4yblv9+U9r13mglS3Rzf3a8RvIa0v9SIi//NUxGwW6aLBnnmE8gNdE8gCHYBMdILdFFlP0AadpVzDHxh/GtQgCpGId7p/+reqtZunOLiIoZn/96+YyRgGMFTQFGrjgq1ks/b/f8qwgnuS1+paPKQlrogBxBXOEpSXVzf21hScqIiBLkuip0xV1L3z0oGkgSPE//NUxHsXkf7dvnjKlkgDFNGcaZBK3u+77G/tC8/rKcmHivM///Vu+lE6ndWDSPf/6rVlVnvznDjB2UyEaVyMdTsTuxq/f/0MlP/pYIwN4DL1/n/L1AVYfeogKiqCOZpSyaW6yRIzFyiRoc2GEvv1KwEtIGQkllyh//NUxIcauxbVvnmEulSy5opa+r6NdjTw2JsqUC1wvY+a0WxajRc7X97Sa0IRUvRGU7NqxB4mHQmHVdSt/UdW7XIAiC4jKgMPqk3///63MrO6P5XPVfWIiFUBIAzIE9nNWfl0CRgcWdxbWdzptifZa3mJ2yJGVz6N//NUxIcZydLSXnmK7oSZRYcTwHMVIqTRe9DOfaJKgwHmFkSJ+v//hm5+Okbv+O/KNs67///+v///5Sk2H0sMLMcwiDZ11forFnlhKEaPlj3/++dKoxl4KgqElQIEJEAF3Ac2T6/4DEBprCzP/G3TdlrP+Au4hCIL//NUxIobEjqdn09AAB0ckQrxFQxeGlAhsyLIeid8pA28RMPTLg5ouVIoi5fhyw6ysOIi5msxIDWXfymoQqTgjknR22MjIvJGX8uDSGCRNIuMXy4Xi8ZG1SSSv+gZlAho4CqSBPsgZpJJUjJSSXX/+kaHTh43QQTs//NUxIgp82phgZiQAJpU02rRrRrRRWijR//9EzcylNBFJNk0zUH+dEs7Iiw9TEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxEsAAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","buy strong":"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xOgs8/K2P09IA8M/453VXlo30XakM/B0wXpuEgFuZxxOle9oP2kduw3AXDGhISumFIR4dY2qKlsx845pHe9gs0d5WVnjxdYz5PRw9rWxAYSxFwxH3qW+4DlFxTP/8He38CfG//71ezJ59Aice6bBEk6LtWdG//NUxJ8rImaJvZl4APrNIKdFfp+ucYuxnUIVDNh3wByXbD9QEBVVAm6qqqt1VVVVm/VVVmZozMxezBgICAl2ZmZm////+qqszM3xv//ihQEFcqCoKgqCwd8RHqwVBVQNHeJgaBp+DT6wVDXxKdqBoGtQNBUFTv+I//NUxF0XoZqCP8MYAIGlTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxGkAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","sell strong":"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","skip":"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xE4WOZbI/kjE0iWVKglV//ViV38rU123/3wFaRV2dKyjREfonIYBUClw/gVBmzFsqyVZVhLIqLjiJjDUCFtUU2rKCvEhkYNVhNd0aEvn7n9OHsZTfjP7KVnf+aAhUB9K6KjGhC2nDjhOEDhWQX993a9lKor5//NUxGAXWdaEfsJGbG3bW3WgXot+hNMkGmhS8ZInylU5bgdvFzby4eIFDHGHKUZcoIqqQhVQQYYdB6FPchTHERUmVlfs8io3Sv2SrdWRqK6X3UQceYVIGx1hQaLMQSAVqDUNC/d2q6La6tBSLD4Pj9dn9//9dsIJ//NUxG0Xke6lv0woAlDjcCSwzDmVAubCTdn28EUOlL3aLRB8kU0GgdE0S0SIhJ6J0cKsgQIHp/yDDoQkxxwLKGOUHM+rx9XeFzE0KIzVdH3NO7h799/fMpQrSiZZ1FXd4vvB/if/60bRC0y3V7xjU76K0TYxi9fr//NUxHksCvLGX494AF9f/f/XD1WvorK7ZJnN5Erj7xb////f+/9///9+8gP4EJrs+ix90hvbEosei//8wDgjFBYOGwHVgGGe3pJHSBw4UF0lCGEpopKkt8yRNxDBKqQB+DURREB4SFavMmkabu/jf4WL41/lIx6p//NUxDMXGZLQ98lAAhwtx7f///9MOo+DQ+76GjCjRV7AE7R4if2/Ig+fOBYH3hELBn///Z/CSgy064PEVA4oYDqpakLGqoXRIVh5YGlDQFqtKlwUREFEuTESjOFcKuZ5elilTBtRF/70m2sUjkDkYOv/7ehsoCpC//NUxEEXGsrENkjE0p0mNM75z3//6eyucjJzC3BEQKCsx6PkK02s87UWBLLWiZCwQwOxHzh0ex+mXP0PlXIbHuqL7oEoNMgow7sFKhsWMJGcyGVVRyOhqOrPVChjMezk5dyfRSMkIAqZ7/6P//1ZCraKIOpj/9DE//NUxE8Xejqo10wQAAMioiOg11P/tupnbiszHE3NHsU5ss9/JJtNYwAH+WGYW7EzDrc2ciBT12Pf9RVPVK2UuyN4vAORVvywwXsh+GhBEhAEICaPclamUS5gw1GfRowzXIGCKHmZb1O5eq0b5yn2tMZ+BXD9TL9S//NUxFwsIo6SX5h4ALFCTzNWujuVpxs1bxWxWJs+pY0uHz6E+tVjcD8R2ZaPqqSKhidjXlew4sKE+3/iuu3RGKNvXxvuKeT53RWe89MV1WDBe1/x/XFL3vWsU68uhiZgzqoEgW+Mx1ROFAVjHVNVUv/2Zj1XVdmw//NUxBYSaNn4FcMYAKAmFElGNQEeGlHvSWPVHgaxEp+eER7lZb/WdEp2DUO1u//BVYKyx4t/8GoNSp0r/ZDsFX1MQU1FMy4xMDBVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxDcAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","u_s_d":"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","e_u_r":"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","g_b_p":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAIQAAEDgAExMTGhoaIiIiKSkpMDAwODg4Pz8/R0dHTk5OVVVVXV1dZGRkbGxsc3Nzenp6goKCiYmJkZGRmJiYn5+fp6enrq6utra2vb29xMTEzMzM09PT29vb4uLi6enp8fHx+Pj4////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCcQAAAAAAABA42M1X4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAQmAKdt0EQAEKQqCGAJdBA4CAYU6D4PggGDnP4P8oc4Pg+D/+IHfB8HwfB8HAQBAEAQB8/lAQBD/0A+f8QO/xA7/4Pg+UiAEHf84rXPbXS2XbXWtJI6SciEgtEq0n2ULw0GwUthNYk01BcYaWQQxylj5aC//NUxCggmb7uXYlAAkRDaBSBQkDo+RQk6Bp4oPEMRIcoW9rNJlliRvzdjJ+OUT3mKudEp7dyP4MGHQH2iNbHKHDEkUpcdPeX8ECjgig4t5oNkjS39T1iyBYywH/0IFg+XMkBzuEQnRXXbbW62tKhe1pEEbxNMYOE//NUxBAbwnLqXcZAAh6qOTgNYmnt2lrJdblNUiptoPJPD4KEDj1c9IntbiFkS8Rvx8RvF99o0zcsJR+4y1tL0mZqs9TvUiUnMmGi6nSe1a7rS3eY4IkexZouBkiwt/L6EJ5ccgmIyd5etn0IdoV3u3tsKUa5UWhH//NUxAwagb7u/MJGfk4/SbcLSjdTWxS0mUFJ7dvubTZlq8Yb785Za++coPQrLggQGTc4Lz3RkM+uJRCYXYhGsL/9s+sgtrYGsbunuIJBw2FLXdNDi0DlwFWod1f7PjIwF1MOJnzD6upEYiqJ+IqJqluYQDNIYZGL//NUxA0aab7fHEYGCAAfMwEUPWdHF0RQcRCFI0QQJFhXYVaGRJBFHp/zyTEMhOl4mhPmZr9p/pe/+Tk/VJ3QqOyMpTYuCirGvt6etEDrrFFjb9Khfa9zUqIVOpPA+5p2JDptiQ1l6kAXWpJ3h4eIN1ggRRTO/jyP//NUxA4ZwULXHMMQkMEohdhnxfo9SDKUOFSOCAzPKGJIURUXHSGJZ/AtgPG2WXmb/i6ruHkRBBElAHQhy0MgcnfEtcJClK3ysSgJYqCg9q1SoC//EsrK/kc76j3wKVlXB3gJ5YOrgQVA7kakCb2PSrKbT1CeSDN9//NUxBIZUaa+zsGG8NsymRiqNDsfjVR6TUvd+tD0CcrfAXfajTM3vNZnbzsS5x4wWeia1nk97pT41YA8vr35uWfp66VzHuABpJUqFHO/+SeVklovbd/ICLf///1bBUSFKoMAAnM0PAiITJEzFmAC1PmSmF/vGLYF//NUxBcWmcbC7IvEcN3C+M0P4t5eN/tpoj9AwsnQKEEeV2zAQvuUgGfKAg3VZlI3mY7/9VdyzHIz1YcILCqIqEDn///////+kugLhEeF6oM1pAHHu4ghPdK1BGAeg14lJzgCWnZlohCJuDYHwBT3fICoeFuKRA6A//NUxCcV2TK+TEvWIGMc1WjFn+2zn+isbzxolDf0TVR0GSEUBv4lEdQSw6JND/////9Ff/u184VUUPMazQqEACkpRWgqBEo2jbJBP4GYL7Xr5RjOnJOK2p/iiowyRyUBWE23/ikAydfHhvDOfrisTs/ahBslqc5w//NUxDoXifbLFnpFJEK7Kb2u31b/0/JN+b5VLc4iKDwYf/////p/LZZGKWCrzd2jCFWABhIy6jHAAVCf4t/YzfAGmS+2Ut5BxEYt/AdlZfUBgUxcIrXNksrCSKQTNgbkAgjW+EgeCG0cnaYQHBGvFYBOkioiCjQK//NUxEYXuOrK9nsGzDnt/9ZkyjQ0kKAaJYS//////+z878OvldLABhbkuDbDGlkN0I8LG/fdTI5OxH0JmtVucq6kjPZkYUZeoU+VSY/qhh19o3G6TFqvqv///qWv/fql1aJJhVL6pNQESA4YcSBBY8TcSiL+jUPB//NUxFIX2ea5f08YAkCg/////kjx3K50e73VAA1+s8ONuBEBGNc/hmqMDJYQ85hbLHAHmGovSy2Bos/FEXSdNysxeAAoA7A5QzfNzE3Nx6D9AbHAA3XuhTfFLuBkgByDx+gg1OLgE9iAYuxH5Mf3V8kiAIjMGqYs//NUxF0rhCKJk5mQAP/vvVQ0BbxmBplwmyRHPJ8MV////lYcA0yYNBmCiRM1NicJ7/////FyFQcwjRmyIi5yTPKL5UIeRMh5B///////9REzI0SZMzIuT5OFw0SWX2AgNL9/f0vH7/r/uB65hl2PXxTr6OWWkzid//NUxBoeearmX49YAM5etqhOgJkAWAhD+UjtBwYHCYqcM8sYgaLKGq9HShsNg341Mh0DpyXkFTYW0mpPPvndfyc//Jr198zLWf8ztVtkeEEISCsTHoq9vkvjIsPyv//ztp1Yoe/zizZ/7lsWKGCJPH3B8kBgzex8//NUxAsZggLCV884AIAmLkpp7ljC5DpQ2ZPh1I5WxcjWVMX4YwekdB4kzoEApElaFDtDHN4+R5h5E2Yadqg7zDPIHdfsd6G5g4e3/+Os1TySej/04DwzFfuve4//S7yriQlnkpPVJUmBjN22a+4iUbHefQOkeJc2//NUxBAa6dLOVnrFCgyJDUQYuShHutVzZ4KFCX1DsCYSs9IaHk1p12F2e8lnfYPC7vYY3MU+KfhWrTzsxYAcBK1PrupmvBp6yjGbAdFygTGBwChetP1BTevYrIejIfu/msKoMNnmyrj9kpDXWYh2HHOwX4styupT//NUxA8bSa7DHsPElANCFSFoWdXCAmDC0w1lCGEe46wYAqUfJUwglcOPWw4db1KShp8SVTuWZ38JV2UDFVOc7aq+iDmSQvUB9BXm9W1GN2FfGRVZQAvUSXzvuvGnSCrpb///V+XQxo9BZckqQIcVmhibGxwOam7S//NUxAwXURa6fsPEXNAHOf+jgguwWkbSiVp7PkE9LqIoBXDyry7EhJkeT1uXzsQch+l6H6aLtDDzUKuZlCilYdVqgKPoBP69DARqyIsj+CodOnvUOg0gRBz///EXh2pO5yOS27cAeE/mVyeHEUJZK0SENFAQ3j7L//NUxBkX6gKpv09AA9grpae5cWJrmGHKMORiUiYayQ9i9Yba2ta9pprnn57tV/471X///5W1lea/WVXcVEIAxLq1qVayLWrfX/98G9j+uVpT1wodUo89MMNMM584TgKsbbA0QUIP86NXldiaHghupAWheKHvY8F3//NUxCQglCKRkY9oAAvY5xy/zTBWwuYAKAKIJR+22SYw5LiYGif+3yQJQlBMzen//ty+bjCEos6X02////L5uPQeh4vm7nS+blz/////QaggSZTTlwlHaxn///////uowNDdM3NKaCCBfN3VJYohDHQVB9pitllp//NUxAwXmhKsy8xAAOsfNXbh/YUuLFK2nOy185IsMyhZgVCcBUQQlgRA5FA9FA9sgTC4fmuWL1LJHx/3y/zPdVSz3elslzy7zd/z/19x9x3NS9kHEGLQCv/5j3f///1KDSGQY1oiVE2CE0yFwcYs+WAEAGwgkCyi//NUxBgWQjaxjDBFhIMkztTXj5P/89nliXnTTURIM7M8Uv/7uCMwjGATBnCfKZDOQWRU/8q1SXoYtyOfbcRPRHt/q7P/2f9V7O6GVnkJd9bTlsbkkomu7gg0VYFVT2JgAAgYzjS1WdmIwAkDKewqtlORqjmKCeVF//NUxCoX6ZLmXtYEKnI23ZEdlnMQw/09KneJkxbH1/x4sDgTS7nmvUVbBUY2InkarP+bFTZiirp///ql1vE4gIGg5ZJG3JdG5J6Hj9WOGcbZsnhMpQUanuOg+tnnjwpcIgIlZMqXdPOTWqXs5zTzE1kx6HcmMW3T//NUxDUYEU7qXsGGlkaU/c//zX3ozhA7f3vcFmv77KUSiXkIaEoSBpPoI0Nyw8kL9mv///41VYiVEGAS7AVNzHhWuJbqhqxl0yJVy7Aca7nQv1k+ht9mU0T/mU0XLvXbNl7jt+5boUXtHl7CYuFnylCZZziySnqL//NUxD8W0UKs1g4MFACBgcvk+XGw6bORygZQFyf6v6Neg+j//9qRZvrVUCWFZBYrOZIPKDYCdYavQHgdTiSMf0LTgcUfCRYcw2a4QGUIduSQmhQzMpYTbvh4cuSphhEieQxJj55cUAKGfFyR5vu7hQ2sPg3iorJP//NUxE4WST6pbnjM7P/+zdrR//9X2ziHKoAiVVpRpYb2woHzJoyo/sjVwyHKqydnORJ7QFDJPbwyQh4ZGSHkh/S0pXsCEhxSqTcwYKB8iB0sOnyx8K1jySgbnvdbpeIkHn0iwUnf6fi5omwKqZkKqv/6PVyIApQS//NUxF8XMRa9lnpGpnlvmkdRJhoUEYEFSEsy+J1oMGyDs9ycE2MWy1QQ45DstrV+y0ZyqzTkowMUgpbom+6NR/a27nbR0f+juU17Ii6GBGQSpOKcBEFhBP7vHPu/g4dEgs1A4oXWlHRT/YVqYEcihAiUckgAkjUQ//NUxG0YEjbJl0kQAmTIf6RKEhMYGgJxAYAqR+L4Q8lw6gWAlwc4CAh7EwLzoFEdxTJAT4SkOeS5SHcVk0kjYwJcrJiJBGHOInCSL4jKBNIxqZGZDHAYDAEUeZ1iSMikdJYmmLrXHGXiUMFppnTVV16NFSMyQMEC//NUxHcsI86of49oAFDM3cwPWSMC8tlG1SzZNbr+mxfUgkmk7aK1mprb////////9a1N1+pSP+qumyCi4t03NPMMcLCRIBqAAf4flqe1EiQLrli+J9z43FKqB1YpfaU3pReIjQIQXI13Qbq85V7M7uQ/OmjEibs9//NUxDEXWia9l8woAhd/s9n+jrqY46dDLkZNzN8zMZaEUh3Ig4Tkng4R//l3nHdOTX+30fX99gWCFYuinY07LtJcjiQBWj/QDsdstOMlorWxF6OpmIiSuDCr96z7Ixb0KikIg49DqUw4cICxlIf6qRpyM6Z7XxlV//NUxD4XmarRv0koAhaUNSW+1540DYOm1jxQ5az++JAUCxsv/Dztv0V//3hJqgHkINQQaQVlgILPeRPUNVbE2MiCh1WlUDInDkC8XCU6hibTAVA9xINPZrzAWGvk+8Qfd51/SCE0lNIKO9TVeTUl/HGpDdvGllbc//NUxEop2lqJlZnAACRv5QS6alboVZyW/dmYxR1K9eMRjCrlaxlNe1b5urnEqfdrDL93qtr/3+OczY3lzv3KtSb5vfO//3sMMsO6///uGXe8/n/rWvr5U6Lflo/yiEG0pIFPbkf32r+tvRWALlkiFQqRaqFQRRWh//NUxA0X6PpcRckYAEOVJaWS1VVCzlKpRgICFNxmPqqzHQoCpRVXjMKDhYGlgqeBXxKd6gaDgiDsFX86JQ0WBo6IganfyoKnSoKxEdqBo8WPQV4KuWdnv8Ff8RdTy2CqTEFNRTMuMTAwqqqqqqqqqqqqqqqqqqqq","j_p_y":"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","a_u_d":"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","c_a_d":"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","c_h_f":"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","n_z_d":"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","b_r_l":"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","i_n_r":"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","p_k_r":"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","m_x_n":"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","a_r_s":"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","b_d_t":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAIQAAEDgAExMTGhoaIiIiKSkpMDAwODg4Pz8/R0dHTk5OVVVVXV1dZGRkbGxsc3Nzenp6goKCiYmJkZGRmJiYn5+fp6enrq6utra2vb29xMTEzMzM09PT29vb4uLi6enp8fHx+Pj4////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDvQAAAAAAABA4VsYpGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAATCCKJn0MQAAH+vksFG/EJQ4GBgYGHpyD4IagGflw+7UAz4Pg+D4IBjAb4Pg+CAIAgCAZ///93//9UuD4PvjAx+kEAQBAEAGD4Pg+HwQBAEHVh/ggqBJTccbjkkslEjgEYYAP08aF6Y9EKbUcrjwL4JiaK//NUxB4e0naaX49oAizfSL4QQFaC9Ga1jAMsdojJRJJarEAc5SMxzEkYl01MFpWUaHk1JEkSxNJEuqbz7JupzIkjYxMTUy/pmaZucNC4k9r0P9dZun1Mr///90CgdPpo0zA0NP7P8ub75SrDCDHDDD3XzDBvW1KB//NUxA0aSc7NlY9AAN9mSzoYRYc5DgEhk0cbBjIwGg48xQ5BgYLj0dJssch9FnjT+TYBolugShwfo/2nU4NBktxwkVNTxXLzERHGn9+h7//6jB/KLC4EAgwTmX0afpumrP//7z6v///01WBSlGmFRuy8bauLfmYd//NUxA4a06LrH884Acrp4SeMMYc0/q5vPiyHIF5TZwXEi5xztRDl9TE0Obx2ch101NRmNY5Tz7Gbb0/VjlMMRzdv9lOOpREW08+//////X6Wre/uf///712ecquarnWc40s7D0pjsjyof1WwNQJpeHcctkMLy51///NUxA0aMarbHnpG6CBBORPBXSuS+/8tpQz07cI8CbH/G2yEMQh4kI8SR38iQZ6kp/s1PoUEHclpRC6dd7tXKGp5Stn/M6PRjGUSt1reRSFY4sVf/9T/ZWQ0hp7bQ5/V9HexYimxigKpkwAhNKY9LyJAQnG0UT4D//NUxA8Zk9LPFHpFAU59f3RqDp/VTClx/8XOzTGu3RvApjdq/FCJTfQ4G+UoIQlDORupCM2UOTZFfNCi9LM/STRykIb27OvpqstXR//////6JRP/6I6////0//zHUhmLI8S/ZNX4AAPawrQMCY0FSNNwMlr2f8st//NUxBMcC/K6VMILSImPc/n1F2d/v5KKYVL9+pNonc1v67/qSx/90LTIVzmyCftsqo44P7o4sJQC0rbpds8MH+hPp7q/09CC7aqvtb3////pp/2/+v4x/719zN6LmIgg91edEtRs2J18eirgEFW2AASgBKiC+1DP//NUxA0XIerKXnmFCEBlze+JByOX+8GcZP+2wyBrxMTwE4iVTN2CBINt2emRvY9x7uH1WadJtjsYVqZWZlWYyf/LZ7f+0li4lhRPb/////6fim7PHiTA2GYie9764BADlJDu/yisb1uGTMGEJstVhvobLN4m4T2L//NUxBsXudbKX08QAL9Fc+jdUAgLKoYqOWljUFQw4CJRWmMY396PoY2YxalahtvR9W/rNI4mBQ0eEYKs2fjxj9aVnf/9531nvI6dHUDQFsgrABTMjbbVstlslGAQEEnMCwYakSp2YoWAiKGLEVvF8X8aDAjTEvWV//NUxCcgsv6OXZpQALvicNThqaeF4GYh1dFNRGEWMhoPDwvgoRmrCSIomceicLYtjw0nQ8svPyVzigqFp0zaibxofdScrXW46bs9LKjEinjcgMLKej///5OYhrn5iz/////8gJGe+8+l2n6/vv+/////6GA5HQwI//NUxA8byz76X4MoAShoLEDBAwhAAO+IMODkoYcQggRSTG87YgKdxN3zuTxR34WON877EfZqjn9FVUGMcb/Z/+PnWBw+cDi8X8yXQj/5vD5w+87kIIEcjBxqVW/Xa3//0DiNIHpx5n//Lcf5XSqhnrVNgGKNpbGb//NUxAoXqVLCXdgoALvgiWozKYjKktiJCPtFIffGno8rz7Pznz7QSZ6GE3ykO+guWxWPlUqipSw+mqexNzjG8QMqFWtqmCwk+HTrMSrQEtQNPqs9nbub9mz/o6PtRLm0GnWAk7fHq5rV3GEeVx8CmBHlOswSqElD//NUxBYX2VrXHnsGzPnFu2TwWsXc34boB3T/g8AcjdTxIEfWW9Ak5M+QUOOeo8+D86Fck9k/lMj2LOwO6IY7yrXBzoGggxZBgkbs///t/pv///6KjbUKQCKC0kkPusKiv2f4ztRC1/JIDtFaUyEL6RiHhWngynOL//NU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","c_o_p":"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","d_z_d":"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","e_g_p":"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","i_d_r":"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","n_g_n":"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iHdn4tLaU1rOiMQyPn7521+ggUjoOPu6jq38qJixR4kBkQCQAu/t9Qss88PPVlIZR92gza+j/hiZ//NUxLwXUNLFVnsMUkDXcrc1JRlSxmHCPltVdYrmYe6qRIrOs1BBGbrJ8bLsx9tySIVSJHmB07phHUzO18yGYxnqFBdJA7ahrA+PMESrL5olTaE0rBRiwGCZImx5n/+dO/azMv1zi3pQ1pxK3+fYHgyqiI1coc6R//NUxMkXQZ7RXnjKeiSEzI6u0H8OUnMHEjgEaEsSs3KRMyrntnqxhTUZhSrt7OpMfG7Pv/G1jRvUmOn/nROpQUJUVAbCVl4KiIHQSuWp+VUbQbEoGc////6vPTLnktEgFRssMCoiPEIq3O2Dlxd8DCyxAUuguhmD//NUxNcZST7JdnmKfpUWhB4QxQ4SwTfSPbFFuc2R/v+nqHpF5JcEpQ8raICqLdy34QggU4gEJJ8z/K9OWlDhQSkYjuj6ocxDkFl2ixcWONqAj7HqUbgVpZRHHw4lB8ggjvbWzoW6SszROoFm5E5Pd/9aYYmQighc//NUxNwYMbbA1kmGbnCEnjc87S9o0UlV208ERRP5nIFGokl/6h2SHWF8cGXqSMgJpUX+rW/Q6+VApXASR1GiplhEJEAyHQA0g84j/0+q0hRiADn/6PeT5oTHBfXVCAEx3/CdfVHZaQWoAIyiYgGYChznHJisNXtV//NUxOYbIeqcNsGEfl/Y29Vucpovla4BtctvZ+9EyiYBCz1RWRzWmucbRLazzD69xSlMV///10RUcqCTMd2YlC0KZkKQkmxm60Y//1/9V920VaoxVDCUdketVBMGRAMPG6nKCG5C5VWPtKtSTTf/USRYCxgfh6YH//NUxOQXSb7JvkjE8kpSScgwwXKWyT4lwVhIrIfGjvzpzok83AuQeZKNNI9x8X3GkwKF2kh5UjQ/MW+zO7Gn8FnwYxk1blI+whTHQAUFVlzcrnmVNJ5HBmXYETnYS4hrCL5/Ty/v///mqHjmW5xbez7YHEGscNQl//NUxPEdUxaMXtGE8DjXbX2Lfps+4eKhhc+ytcTl1FuBoqCJlFZYlq6tDCZL6lYlMxWM9HAROZ/MUMKBgJZqlQ0xjOaVH/zGmMX/+avAJ1VS5salxnPak12lWVdS+k2xqqGFDISAxIrARFJJlbr/////UBSK3SpF//NUxOYho57JvkDNzgaITiNzRKKhCNDR0oXUXUXOChZBNWzUlxeVNGlHFs9GnAYEBHmJqSk40soHDT+oWFf1iot+oWFf6xbWKf1C/9Yp/ULs/WKN/ULsxZn6xVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVV//NUxMoXslK5nkiG3lVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxNYTkOHwBEpMSFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","p_h_p":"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","t_r_y":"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b+wOvicC1LZiAVHvWVP5eBPL1d/qt/LKNb1g2tJsTlzN+67SuXYnTNdEzXXqj1rVVvnpkcEmrfm3//NUxCYXCurVdnmKltr/Yr9GqZ4UyFIbRr30ru7IxXVhF47V3X9l2PczaZ3QhLaGovT///8hDFOkrkqw/CbKbyf/9iqFJJKYm29JXfqwMfKJdsB8sY6UsVnUUn9LV9Iq+upskjVOp5hALUFYBgYCE4wqnuqu7jui//NUxDQXQS7WPmGQXmHis9C6ULKSrFBMWEoU+5d1Ztjh+US05+1RPurAQcsDdFTzoG//0f1LgMNT9o1iIuBq7ApkMEY62XbUXOvMtCNcBk0OppoqOd8+ZO087T6UKsiHd0sKk2v4+3MXLLM3pWsU3EW4CFg4Z6ps//NUxEIWqR601npMNF0CcxljEww6LDP/4jUbgdD5l3/y7y9baWXAAKQFG/pdVUcITNzS6w2NMsmAmCGOKBRo1Cct0fNbSknma1aKx1CwKQdA5xdV8y4kEBC5xmsOsS5CFj1OJWzccwaCAikBi6DQFFX2/+qbStyB//NUxFIX2Ra1nnmKcCVL//6qJRt0sUWBwPIKgEshTjn7dOmX5QjHNFXxFidljztr7KqUgbFARNj+VtG3P879+/cZPvJqMo0alLqLy3Uj5aLgDXMc2nW5frdN48XDMmC6efBkk8DBRaj5oLnGN/V6Cuz9v+7+v/O2//NUxF0XSZ61HnmEuNVIIu2Ictkr1aS5JGEVoKfd7WZS+tPRo1gfmuxFZpq8DZ2X6xZ3tLcv+kh0SEATauQJA1C4fAbz04wqERmYYPaJy4ECKHOLJ9KAiqIFtHpGfWnuGh5H//OsV32Vf6gGGEK4yR4eAyX+SsB///NUxGoXwRaptsJGbCgMxlIk1IGPChQXH2bt2tmk99dxrzBk+RuuWR695S0krNR2MTarkI5HDiUh36A0FR6QEPRN0zCg4KAYOQ5F4nu79OA55h3/1enc+zR6raySA0YBFY0GGkCEgBdQ4NXiWN/g4hgL7//tIYdK//NUxHYWqSa2f08YAJrX+JcQwcaiBEG4NzEx0CLGRFiBK8dhSIIUROheL1Re+IUAfwuiDfwbtC/pkmQExLpM/gmxURjBtDSKqJiRUurRRV/J8uDKB/yNIiOeMUxzI2MUnMVf8vny4XyiTBmTxoyzR6knUk9JL/+X//NUxIYr+3J9tZmIABEwKiBwqIqMDRNA0N1JGVSVSS6lo1o//+x9JI3qTSWimmimZ9wKlTudK0xBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxEEAAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","z_a_r":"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xxyD0EUFwo8UVo3+UmSgo4AXiAo535trP/j3IRO0WNH1AVUACQDQCQAAz2BoavP84TQFb3/gpyGX//NUxNQXCpa9nnmEVjL/FIgGBDwqq4m0NtAewQV0kvC9QGdRmAgYAwX6PwMaAEfA/BAAiAF0MHLYyU6vxGoGMwEQhaEGoiLCIJOitlf4NpBb0Q4LfhMhZwhMAaIVrXr1f+OYPQbMHTDkkaLhEZFUQmEjDL3/r//l//NUxOIYEfq5n08oArMBySIkOKREh0l4hpOEVKBPEOJ7/////IakTJKF0pF8gRWYxNByi6XiVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxOwqs3JJVZiYAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","s_g_d":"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","h_k_d":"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","c_n_h":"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","c_n_y":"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","k_r_w":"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","t_h_b":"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","m_y_r":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAIAAAD8AAExMTGxsbIyMjKioqMjIyOTk5QUFBSUlJUFBQUFhYWGBgYGdnZ29vb3Z2dn5+foaGho2NjY2VlZWcnJykpKSsrKyzs7O7u7vDw8PKysrK0tLS2dnZ4eHh6enp8PDw+Pj4////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQC4wAAAAAAAA/ARPNu5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAPKAK/F0AQAIdCZDZZXAHrbEAYg45x9QPvUGChyUORPlHe0Tg+Dhz+Iw/wQ6f8uD4Pg//4IOy4Pn//4gOfOf4IHP/5cPpABaiqogIxIUDWLig9KSHgRr7EGGP2yt/5HQtOhlrECSo7bwW15it/9Rsa+t0p//NUxC4hyZbJjZh4AP/e8YrrdvSSrXO23zaFPG3qI5Oe/5IC4w/rqr677G/jep/r23vVvEwhqiSsiAC55YnNCBLJULhriZYi+uad+l+H4+TcoMoUD4HsyimnCwJBsQs1DiKjYoWKVXBzxZPJJQwTlqfqvqCAHGTz//NUxBEcOVLG9dhYANFMpGq3F00TmnR4dG3tBl10VmUV7KsGI/U+0l2e48qf9GjRntj+E0mLOlPcy/+a2ctY/s7R8EElFajoq0BhgwhRj7va4VaQFjgIfyjpeGNq36FvgRdKLxW7M7k9I4iMJMBDY7ZmaRWOIpcF//NUxAsaOVbbHsPMUAuh+mlDxKusNonoXcbPgoEEoj0YwJ4hd99yJCP3NhP/lHp/s5mdquGw0J1CMN83f//zHy47olnKwsLDSqMnD7jR1RTV9cmJY06kWPf+/LfHVZTt5dj6NMe44tAnUlOTBECP2KGJxFIyKp8S//NUxA0X+PrS/npQxIyBWU9ZCzBBS7/hA1LRN8qJN8LIgbBBn4UF7V5YL7hFFxSvGh8S9rMEvWWyryoSC4CCtSlWkioSAnp04KsQRasJNWhiiX/7v6n/b/8aVtVO1BwikDEBJ5VOz5NQiPs71dJBIIV1xS7MKPs1//NUxBgd0ja+3sJE1IR3mptwpPe77Igaj/1CXPeEILSf1UKjXjZCZZ+/yp7W7FmWS2kRXwon5jP6eoCRGFgQFR1Y39f2bQBC6lYy+gYGn3kWpqZLHg1yxVq3cqGg7/1jIlBWHViLKqBqeBUEqshFNZbdHLhaLS3F//NUxAsaIZbWXnrFKvdxQzgRcbq1OwyU63vFixKNvh/ZwhZRIsHZvPc6h6lGDG22EhSLIvygjOtKmBYug2djmWvRoOMnUf//6+kDCtOUuVOuHHp/yOGiVoso+R///q/z8e4KCZQwmiOvUQqgNypzWTX/OyG5V/gh//NUxA0ZuZq2XspE7FQOFP4crxFK6e/k2pWJQ0v/XdNYaXb3lwWa270UEz/ZcPBU9VQQTz3Ng16ndvRStOUDEsHAxaa0X/LRnDCjq9JDAxQ8+rAxp35AND0u//QMDB///7lBZjDfL4DYARcEmop6dXeDO41GZrL9//NUxBEXUVKddNPGVBMCGs819EHBAIyaKxj7RrLSzGo1DFpcxAEXoDVUJHUojlyTLKmeRf93BBxIcDYhIRBM1P/63vJf/IH1OZuKApiD904kjVtOU/v9+MpVgTpv+SWSRxhao9EmFqG2867Fien4qUnYTPPJmL5W//NUxB4XWWLSPnmGjiYVfuzVL1sSxj/On3UitNombskLvCJgIjp2sQxlRJP1vd4cLtjX7xTOCdsHyg0CDBr4X/Ro02u///dl3sAaYoqf7OH1RV2coa+V+IPMGNLDPYOA2q4hFZFz5X1pWdqUZROEg62RF7RDDRHv//NUxCsXcJagCtPGbPtJJ//yrjrCwdOw6JcFUw4IgKMAoFCQVOnsO7NK3P4SDp0NCJ9hXZkRKJREuOKgJ9R6ViAS7aEm6lzdyCypymLnXmByFDWWVNM2FgNbpDBLLpvPlDLX2dxcmfsZBQz+CkG3Y39iCGax7a1c//NUxDgW6XalHsmK7PXp/0JzkVIgBOLn7P9KiYDfY3fJ+l35fomv///UPIA9RYhfZc8iZJJHJIHM5JVNzg7dAIEbkyXTHmpElVl1om1ae68DKArFLSUCxHkwp78OEXQo6vKFloaQ6ehnU9zDzxxoKBCTNqRMMUoO//NUxEcYqe7ZvmYO5tJo0Tdvbp+jM9SbjhNL84/71k+j91X/////SLJMUGGAJzm6nRcc9Vp2ZK7o7PX1ga7P2nSZfG7cxm3JdD3TqmSnbQrdKrcIRrAq7dCMjCYDCyRj3vy2z5vjdIZqc6QiMi6DqPY5trTLJn/J//NUxE8X2Y6xksGHLFMITP8kZ/s///WnrlE///01gRhQYmIt8+UGQPDOLNQxw/YOzkRQNxfU9MjxuC4Diws6FbakmRkqRPH/YrM7YLdLX7BCLHBXxYShw6BK1/TYsYOWJRC36VyaVRBRl2D1o//ua6+1idK0ooMy//NUxFoX8SrB7nsGeIliH0k4QYjGaUQrSgSZtSbh8hmcWhiOgv8Zzs/B7vi7oqpyu9ZGsNY7SiLaIbyh1KOzARrO5GqyNShhcKoW8igsyaQqVLrR6c01Icjm0ANjLW+iKnP//KXdf3vl9NgDh8WWwCAiuIWgkFjX//NUxGUW+SbaVkvKNnFn5RH9864Aoq4zIG0M6NBbWo0iP18TtpS73PtOjyfVezhc+jC34DhJJGnngvLK6xKXKqMF72KP6p6fQ/zTrzLepbanaVG046hJepZ9ej6tOWd/X9WtlTq3pWeSTcbDBxCg1YAQM47mBJkA//NUxHQa6jK6TMPOdEbDi4lEjErAziUJcKKZjnThB0KrOxg4Iu+xjo2eTOA6hIwt6ZMv+ZknKbAkig7UgxBQWKul0L/UTvPvUjZQpLA7cpWH/1/mHfu//Z+MLdiniirAAJFRACJThsiIQjCnWWi1Gk5USuLq0j1N//NUxHMWSSLC9nmGyHu3/z6rvGRuSzG71S2O3fdl97/c04ue4lpjvFb2RBqeoUxhGOTaeB5agSQoe5TXCa4xfovb/lQyRJMHP/nv//p2tFUXk7BEARmNi0CRKgS2rpJAeI5cAfqQYlYdCahl0ei0JgnkDRBiObBS//NUxIQXgSbGX08wAKCAShLlxElSVKi8XB7iZGhfLiDmxuaD2Jo+DuE/EsHuSBLGrpnEDE1OIFIojCjyNUkTIvGqZKmLO61D1QWsuTI+yaaCa6ltWi1npoMkyKCZqkhvTJtSaX6SZeJUl7fdNaTI/+73f+ozcxKh//NUxJEsC5rGX4xoAD4kTZJfUaL/f/S79aNrqMn/dI1PnhojJFhbzy5CKA5V2Qm7D8qkfZgkAg00ghSYpdsWMhNjQqRwHvaASxV1K5cLUIc2JBeEStEQcWu2qMs4kggAWAf5pRC6nNBri3ctl+HEdeV0cMrRa07T//NUxEsqMlqcq5jIADr//OtXt08vYhDmEdf1+b7DXFx3Xx5+4xLLD/v/Pyu5Ta+VOE4OFrLetZ805cXnMdTmGNeEvFGZTe+7rWdXeOH////5853WGH///W3jhX93/+t/WgdFQUM//9v63E3lUBmm5daNQWUjbMrn//NUxA0X0d7Zn88YAiXU2Y0KLpxrulYUbTrUbc8FJQoRhwENFUTxjOGZKWalOUpbZHEyzkYvvaTwEDUqp8MuLtz//t8Y2FEmmpxR8NHWI/6nlLrCJ0W5p4kUVUe+n/qVqciAeKO3XB1IxhRw6xyiSrctkLH6pUCi//NUxBgYYdLWPnjEvh83YLiKzMw4YCAGAun9GVRWtb2LIcj7vnmiwOxrSXrwuxHZmGRn+R1J3/PMYSlpIKIeSUWahX/pfvAwVIBCbUJSzAJpu/aaFvnVkkbQCjcd2tGNxgByKpWHoDNdOTSKyDKkFmlAMTVHPrWx//NUxCEX8traXnjEsnoI3EPoHBHmGRFZm7ZDsxGcWLQU7lTZlTaQgzyF/7NzNXlyHBHA01bL3yotL////69FOdnao5AfHtZE4z//vWnGULijtFwx4BRLajXROm4TBEltAwABvMOYd/Wt5x/PPJhF6VE2VDwW8ECY//NUxCwXkt7aPnmEflmKIQYrkNWZ9UanTpZTKhSs1/05unrV2OZK////////6tcp1ZyBybS8EHBcZFq1ov/lFYhACKalDkm4eIWDqlLUb0xMMXkta0RQNWhqWK5uq9ZdD3LNgraILrxjOa8NTgnTQcS3+9mWayIq//NUxDgXSd7BnmJEmvSJNVm2y8ylv6WBBVQKQRBmqtqx///5KYsCIajHLggrX5eH/XSq2YeXZb5dEgA2lEJHojhxdY0shthO2s1A5UFqxMRkbpRIUIFFBBLhApoc7k6cP7+hzm3lSv7bqqhjcTUOW5da+pFhh1CQ//NUxEUXYerNfkjK3pxVgWWBNlP/0+HW17tun0I4v+wlfbrCoWqgaA63NnMtmVngSihYZxpXK0JNM3yfzrHGmVvVdYcfH/8iRCY3Vyz/8I7LT5QQMQxg5RSiSG/92RWodxn0/uDRpZgYQ5QwL6//yAFBI/5YtpqW//NUxFIXqfa8/kmEmnv/18zahRICni9sWNWOpSMl6yfyzQvzc3H0vh65d3Vi5678cTb0JSMl2uNTd1ljkGWF9TK8SOh04NW/1nV53NNInqvuczB3Wc0lG++5UnNKEIHSxm7H/6BQBkxYZqq//2M0Uv6f0Sjggg8B//NUxF4W6f7NvmCHGsAKkd2qyQUNDkFKPKl2/TbeBCxOw6VssBhmt9U6/07ZmZ2GbWo9iMyVUNARHiJtj21gT5dpk2QPAl+0ECAPmylYHKGzyBoCEwBM7tvqrwOSPAcLppcJv//3tII6P+h1/aVqtylptXwsTNxp//NUxG0YAO6dn09gABbgXxKSztYB6IyaKkN4/UPQkltnr2IwTYUaVEwXLePbUcq5Wrs9r/q2YnS6ZVjG3Uboj1zX1YZUtZbFnyraCJOFIaf8pmW4//4fvHXLt259mpHa//vXbta/csWNb7Y+WUkmn60plsZtZU3///NUxHgrOkaaX4/AAP+OOrc1Uq4a1//+cNNbfnOnp69/V/XKYKB2K7QgTZy0Tnvaz+sSFDYIDFu6xQBkS41p32crqADzjIbF2R4lcDSg7O56JVgrLHiOWiI8VOgqdlfO8S9Z3g1fnrIK//qPf/iK///+WPFv/iVM//NUxDYNQAYuV8AYAEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","v_n_d":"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","s_a_r":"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","a_e_d":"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","q_a_r":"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","k_e_s":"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","l_k_r":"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","n_o_k":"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","s_e_k":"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","d_k_k":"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","p_l_n":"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","h_u_f":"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F3qWaZas7vuOPucyCVIhpaNK28jv+/ddCXjFlUxZe17I1Od20KhmMOVmfMDIVzoOEKObYcBYMnnR//NUxLgXIxrZfmDE9gAUFw+FUCQcCyHb///QRlCWf5ZRn5uOKryDBiW8i+FbO4FDQOf5X0aZq9XOhBxLrqyluUx1RF7OcrCnCiVab5dF4N0hnUqGQz//3WwYwkBMVKvaTLCJ4yz84/q1iIdDS/oylRSoItJh8Ttp//NUxMYaOlbE1mGE9gJAwCYySTVsmhSi/u7Y/tWvVddqe0f2tZ/q1s/NVdAUpEAtdu4eNtGZkpf98ZgWyVHJrq+eMgL/fkDO/AAAsU7XPOBz+i3+ueITI81LruHH98kPtf3td69NPoGLqbyyub5+mW77vonvEDuH//NUxMgXQebFlnmEPtVVtTiW6FITmrVk3j5lxYV0XQ+RFVWaMBYEzMkZjSbaq+cnmBNTzKvEL9KTk9evz1d6z5kQx2KQ4QmlqzqrK+862bp+/S6tqzMR2sjuivs1EISRN/rOepGGVQQQwe6i0iWjbDLERkS4bMHH//NUxNYay+aplmBHHWR7CA92kk2U3JDodHElkKcoMoC4KAIIKCoqI1zc9KPG4SRihVJcD6hiQlVclyg3ak0TJuG+6m1FALWHO2tP4kfZHTr1osGHX0HIwPB2yaerxicFAtXPhMwvEUAWgkHVXRiTAInhCsOw5cG2//NUxNUXa96tbBhFHdMrmIU8zDWLkmDY8vqye50vWcpThLq3eDasS36V9qvoqGZLaO1TozudkiGKxCKjshVbaR13vRGT6/7M/0+QSt5S0CpM3K/bZCV3RHsziRBpets3I1C1aLKIDyVDD0CsCKJuEImYDFHo7SOi//NUxOIWMIK2UjDMDNhAMlFgybECtdGp1XDEquFLc5GY/vmZtHk/X7Snnn8R6TDERkbUmpJ///P/+Wf3TPK0yggidpai7UGF/0cefPn0VigkEwPvhg4ZSgWZiqgCipBM1Km5I3G4km2SD8YnJDf2VCTjHbB6XiI8//NUxPQbo+KuMjFFKOhhZT0nATbLSFLK0hiwYoBsbwhzLK2TISgmXmSpKJI7mLK1qFaXh/Kp/h+ITZ2we2y34uXQHq51y754ussramWtlrStKqwdGG5geYXNNLs+tctMzMzMr9axqFw7av37PobJ0tW16Kdma7XJ//NUxPAaol6uU0YYAJzL6xGer2Ji27ebXL5rN33Hterr1Nr+zNd6Z2Z2ZmlEqk/gZi26R2K6akzMzNen2FS5lZVj7Yzn8smBGpbNquq8bVdVKMaiTVSZjUBAoaEQFDYlvEvwauBosHRKAg4DQ86IiwdqPf/iVcRL//NUxPAvw8qaW49gADpUxESj2eLHoKlXCIqdBUYeEqztZ0S//qfvlToNAIOiUYeEVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJwVGJH4o8MYAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","c_z_k":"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Aq5SX2EqKYmErg7f8KJUPUk5ESKjWuS/962tcwyQ0f///4yt8Ko0NVhBsC+rCDordEiFOXPcXJRQ//NUxBUXMSa8rnpG0kQQMFo2BQZkjC1YMK5SjVdpDfRRjNDkhAQoVxgSwguGPB8ePQbbh8+4LHV1+sLBtl3vF1LFNjjHEV3/9R9RpEgWIHQUU///oYUAQnouGvIJEwZbCvcMSoCli6qRgV51DoWJRbZcMaz4lief//NUxCMWkYq99npE7Fm58lnVmZzKvm4VWjsQoH6TSxaEBkSyEkKVlsn++vbBmTJz5OSmRpYcbUwDf//+tloc/r62lPtV4ocPc1upRkFg2vRLI4FgnVVxGMuYc66zStIBNELF4eip+Za6uBGcN9Gn322QKVY61pH///NUxDMVwY7Rd0wYAvw//29ApEInfjBUaFnnRgKU5H//rlBChTVLFZln1t1flp37LVcRAbxq//5JKABHi+srVFKUDCtQodpjxKWLvflW5pDd3+domRlL5JGFzS7dKcx+lxhhhm8ZBoP1OzGhmra4KqHHb4SggMt0//NUxEcp0vK9l5h4AiWgbyXOVdo2hlKhjTj1zL3BPxitaWCxZeLUlY2oj+OzwN5/l2+UsN7iuoT2ErMKjWt2fupLVk93sNFP6RFfbP//V7BaBBrr//s22/z4/////+ffH/z6/6tW3h1vv0zukdWQaV/n7mdJEAda//NUxAoX8jLI98kYAm4jNmCKJumoI7UfU5NZtAddZTOo/SyzJoamFxWPmg5ehx8DG3Y0hS/e99vzJ/eIhl/+XzlEshswJHBknI5d8ICxWnXCSmvgFqgIGmt7hEz//+8uZ/BlgG9Kna5mi/QHw8Mp6vpt9DYJWSvh//NUxBUW+gq49nmKdvkWCCSSUDqS5eNTw9aaeqk72YzLVJHsPF4fQMIUUM5raS/zN80SiIqYxNDqz3VyHqrO5iOKNTrd/+vh6R//rv3/us65BQZaQkH+Gna3Bk0vBJzxxZfNed/RVT41DnlpaK/+8gIsPGQmNwZ3//NUxCQXiZqxl08YApO5FIVZCi8GQU1mzagBGjMf/0vzn/+REQ7sHipIO2ulSgFGgZ5kypIe/5dZ333//66SLHQj29vWEQ5VREgdCYtDwcEwIFAoAAMMSCDr8MtQMUL8/2qOrfwiAwI1RvwqEYqBJpJX/EzGuLIL//NUxDAXQYKeX49AABTiv/h2DQB9B8DVUvn//KKZSaG+0az//wJRZN3/JjgWSTCH/5kNgkEw2GQGE0xBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxD4AAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","r_u_b":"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","i_l_s":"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","t_w_d":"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","c_l_p":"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","p_e_n":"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","u_a_h":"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","m_a_d":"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","t_n_d":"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oO/gkag/4e8jJUEaxMp/jWfajjNNHrs7lrwE6y8IAlu6/V+XiqSZ5nF7PigqUHiARAQAqBgIIcef//NUxD0XAQKyVoPGUKaVExQ1VRy8gDQjGIeXDYg/6xVqZGEvpwaPf//t7pGav6kaVZSKaIcMYU6BFB6o2IL0GtH2MtlTjcLKrbKc5n1YA8Kp6BWJFpw/Q/eft5kUSFuoh0Shxalz3hSExyeV/cMgX+jkrMkfqMjz//NUxEwWmZK9loPGUk3px37b/iv//9xbxDWt9aW7+ht6J+AnBHRRqBkJS81oXYy47+QF22GmccOid61I8ZZ1zHOhipu11Rrscdds7ZagioYpDtbouVN/52nKKI4dG/R7O1dpmzKjI3WipMav/3Q0P7ZH/b//9/8+//NUxFwXSprFlnpEjtQqkCa+b5o1NifjgMrMnqck3LV3QQEKu07PPPtIo2pICb2OrdvM7dj4CmuxsZEgICcKJElJMiDg9uqUq5m9zJGgUSHR3NhlAIBBgVOh1gHk6DCr/kev/dDXO6kKZ/R/mx+EZRmAqtT+LAwP//NUxGkXuabFlmGGig/I4tbaH0PUdx+MDUiRLmVP6NGv4LeZSqqqqqpRz9m/7u5ppppcMtOzSJrW6xQKSK28LAEFaHIAPsMrzbouGi5D+R///9n/rgYeE3Y0NAA8BpCl41ShbWJ8RkyUMPRUqRDnydTUOqdYs98B//NUxHUWeR6o7mPMZgo/Us6uZszfsf1edKKUbtQMlWBJ9Y2pYXNbzop5QUEpJJIAAAwLuET1G2mOdhNKaftLlOoUFP//MjnG40Vblv+B6orU7ayo5o5kxmYDhAy4hNqxkjYlU5HkT+ce/wNKKLek/vVDZNRFv239//NUxIYXESakVnjM0L43/t+xV5sIpCMLkLCIkNCz6DCTgBWs13Fr1mFGXrHxjCBob/KK9///US2ST0/+4DKqbdjtpb2t0UktdltkjYcE6F32AyW4ZNAlSrkjluS1E51AUt3+tsTl0SXlR+202p2JDRFCGmgaPhbh//NUxJQWkR7Jv0kwAizNdtOccbAWwkJd7Qs1YZLK5lrdhCjJaxQx+sU7D7KY7lbWNS+jkUEJrb4Wq6rbf94cKf/77g2HQrIl3OmsPvj/471yZquE8md/XtbVnJyW96prda43B8qEqFAXTrVfUU67OKmQTiiTPPWM//NUxKQpmlq+X5l4AkUCtYKablVdmwoCYKnRFLPqPCIOwViVxY8WBpYKjwV9cGlA1yrvqPf54segr1nSp36zv/4KwVlj3/4inv/+JUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxGgPACoUL8MYAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","j_o_d":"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","b_h_d":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAIAAAD8AAExMTGxsbIyMjKioqMjIyOTk5QUFBSUlJUFBQUFhYWGBgYGdnZ29vb3Z2dn5+foaGho2NjY2VlZWcnJykpKSsrKyzs7O7u7vDw8PKysrK0tLS2dnZ4eHh6enp8PDw+Pj4////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDLwAAAAAAAA/AIE4StQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAUGIqABUwYAASYJANAICIobP373miw4MFlJm7a9evfuWiIAABwMFwfB9bwQBAMROD8SAgCDoPg+flAQBDB8H8HAQ4Pn8HAQ4PvxIc/lHf+IHeU//63//UCCgANIvQPPf84uI4offLUTRDhk7rqbJbRIgPA//NUxBodWcrFlZhAANTslpLds0yAdPcwGggikFyeHbjTybSTyx9ScScKdYsIQej3is0OKD8vBbAiO9/LcUkaexnX/Er/y4orv/5AvLJEzKsr/OfTr4r/92cHsXYHknPrdPsnPmWH3pGVgMkzgBdjS0uEqaUROQhl//NUxA8aUS7BtdhYALzHFHp4pdnjKa1irvWnks70qTA7DWtQi4c5N/CRrc+1t+5I864vPMr4l8+iIHSH8aIgaBYU91amCdF//6w/iAgtbHiE0TCIbCNSk/6oUqexQGDxoPFSyA6gu9WwI1R4qo7VmjTDpRyiCzoQ//NUxBAbEV7THoPEXGKK7WlE5IifW8l1LxE+bKsllN+EJEsxN9iS5Y3O1vJHzrvWEW+oQAGNlduFRuxGqUvxI4hlijplwiFiAK+4RC94BAwdARij/RctWxk585sG/+LWitohceFZoNWlVaAmQ0eKjNT6QtKRWb8Z//NUxA4aUvrTHnrE6CCsr64JyCAdb+4JL9/+CHez/ekKQ+U7NZBuWshIh/iShGzQovlKdspQjc7HylQX1Ei/+UqnVjK3oqMZfskiVmu5E0//+//3RytpRvr8NLAz/6rveHQaQLB4Q2OV7ESFJdEQ5IQopnnjTLFJ//NUxA8bgdbCfsPKWLt7tnpewCeTOJWMmm/9nYPB36NihBxIbreFYabjvkVxXOc5tThwayvnFSMeR2upxAe+cYCDjkIW13RWqfSS832xZgzD6bIUY23/qtt89/MAX+noiaLoUAyYYHgM+kobkQUB0sYAUeQLmzFD//NUxAwaeabG/sME6P7dlQ6/CUkHRqVj91l0Lxg+Vyhn6BPd/WBwIJZt1hwS0bmFW72+wpXPhC9Q6GRZhMrRytKEKhneZRJRDGXf6vfBFTVWKOL3IOvnalKb8eAV//+Ixm5X/67hFizkCJaBMFGutAE2eNyytX/F//NUxA0Z4brO/sKFDJGs2/z8lVHnd2W7mQg6nEWsTCb81vXLqd0HZ3czQV5lxCc4Kg0bUbroIMbPePCXnFHZFIBr7fP6v4gx2OECqlmF4IHSwSlzG7RKvlv/sz2zoGu/p+ez10kvSYqhFCKAJdgKafMXyPcdd8+g//NUxBAXuRrSNnpNApmVvz5Q/BM8PZW1CIn1LQhjl9phUNPjDuQz+tQz8FGBaHciZe+pM/7JC1WkCKDpkoOJqpLP9AKgwkFhPFlkdP/U/8MSQqtgTlGjv///6yXAihrSW4/AgsR4FWLoZ+sMIAkjKJHHcKVVQYh4//NUxBwXcZ7aPmrK5tcpCkX/yCo1nZqg59Bg60weBWWhg/0MLstQ6GuiWJbnbq7+QdsIhwMLGVix+t0CuUrhf9TVioIId/9P///ct674RYAEikCqgBTm8tysqnJhV+174wdoU7hhNu0s7HDCECQ2f3JBbfn/IN52//NUxCkXufq6NsME0Pdeitl7o0TVO4wW5x4AKK8oQCWVTik5yP0+r9PIQGzdPOl3RUOMqwFDVmf///////+w/P1H1IBPDe5Q0mjawFQSO0R0iKy4Qyg/W4kv9q1kSYvmVjPo8yllEoblZQoCnUBbKperOU5f5jO+//NUxDUX2c61d0wQAmMql5pkK3+YxsK4qiJQRDR7wWAoBWIivj0RgdQAj0Bf////HnRFDQVOgzVoxuWRRuWz6bG1MUBAAnQPV4b8c7xnhAilZxqhyQD1Nq4ZDxA/bBJwDfC/stvUE0AmAXwjJjym59RiUk0RPxKx//NUxEAoAxaSX49oAIcYcpjzLhqWGamWbGCDBIAtAwAmYl450kEzz0Fu6DUC4XDQvkmS4mF2dR8uHkFX1qMnEYGQOcvm8yJQ+3/t/+SBQC8FBwvZsaceH////+Zm6DaZuxMEATP///9JxOUcH5JJJJJJJJJJE2jC//NUxAsZmpb6X4EQAhgwgxjGARjImRgcquY5RS3MwXBmYO/DFriy6Ahd38lKIpXZAT3qy/rPsrnW87nFu56MECEO5E7GFCFkOLdCQ78/nQ6f6+f4GfP/ntKACeWFUqeCBd4DBxw7+J0qmaeH9/12IAKggwEjEqIH//NUxA8ZQYLi/cNAAMcQZSRQCmanRcayX1jIt47q7lxVD8h8rxiXMtzpSUhBIoXKhgfJ3//P6KQaHwqDPUTSBRlbjDRz+WJkQMHgqi5nVmSSEi+K3rOzZ+t1mTo0vxrMK01JzLebmKptoCoYgCCODRqUNRIEHIIK//NUxBUXYZbnHBhFZGjg8E8NHhjBROTORfN8xIgcLIfwnSmao+Kaohf+ahpEeQcWcou0+KPQaiqyVeQlQ4wG4gsd1F8+co6uGepaLUcyO1RjtBodLvpoZmba6WMnNzhMKzte99FrNHrX6WVy5cuZgIUbZrDCq2sP//NUxCIXwZbi+mDE1p1YagThhRoWTHNm/jZuhnlKnr70czOVEBhFqXVkRKtUra4lOuCgNC4x7YskNX9XvLUFSPSN/sZR9BWy1ZlGmIiqqm3xEZIsKMkLIvVP3/Z+i0xVaWxEdQVWIodnnRKVOkhU6YI1REJVs6EC//NUxC4XyHKjG0YIAKCwOyrHBLlREBRg8FSLQLEysqPkSwTdevlRCIiUKkioBnodOvCQOkcSwEJSTyTNDAFVVUeDCECECEB0Gg0GIxHQsxS2pVHikUKijl+APCaKfXC7AAiBKD2L5R8AFATgvgBgaF01MfjkNCUO//NUxDklu/LvH49oA5LuitiU/KCbrM3MWc1pf0zdzegX00Hc+k//TTcwZAdg8Ev3p//mk6OMeZsMIaEoibkukgmpA3dqbq//93LjOboaCA9DE3M0mqNGfTTTZf///9kNv+r+Zrc8GAHqiRx2lkM26T6mURnGRiI4//NUxA0XIjbW+dlAAeJAgFZwAQXRLrtDnO0ljH/3n+sqmeSzJ91NTzD3/pXjXEIRcRDg8Exqg+PYXd4WfoQRjkOQ//t7X//z/1//+v/8KvfGUd+zEircFHT1kFBaIwe+YCU+Jyt3AqCFmw6wFd6VA06jxpYupGS1//NUxBsXQPa6NsHMzGmfhm2UoAgC2eI5nktTyPPNZH6ObeFhJiVDDaBKlBgAki6IgbTvgRg1nm4NIceq8FXeV/XpLsJI7f///2FEiwbKHCADWWAZ7Bax1BIKWq23SMAOIlrfCJYejq+uDgdnuhMvzg5Nwmbi0q6G//NUxCkXiaqyNsMGbHTW6Uk9gYkTAqCfXdCpzHVEyyKdP///+FEYG7t3jDTCOuveqJfepBt6zKwE/9Nn///xRZ4PVUNmqVp6J+sjWNWuG8pwa54EjJXFrCenNFu/fCjIWJMOyrvGp7NTIj7/Ghk36jJKkp1yJyKz//NUxDUXsgrFlnjE2vc5+///Z3/7NpOdXGs4yQSkYhEC1Zi54nUI3cQmPl3u/t/95NTG2FhEYU3ldQJeqY95bRJ7Lxhq4pXQo7pJSzYmH1zgiH2r4HvuJ68ZiY3dpId7IyPXI3/UKO/aoqCWJAowiZABFP0mgZa3//NUxEEXSTKxlsMGiKKLnhoVBp+kUCJr/b6Im+y4Xf/2/uUdWk8eWsYqNYFevExClbuDCwSKURtRUMFD04vOipJW49PqJzlF85qLU39L8an93Pm/czFVfRi5ASZInSxQOjSJIKIhIUJgKNC4DDSENsaoctfU8NxS//NUxE4XQS6gB1gwAJkjT+j/xbyrDP+3//0/6QCo3JHAUk27bZLGy6l4oAkuRdQ3GUTIbwXQOQ2jLQT5OC4G6hTgcgpTGErKZocFW8gIdBXEEcafclOp3kZxdwrwm1SObO1l/R+4ErjO+cZGe1Nqw5Eo2wJFVJeD//NUxFwq2rKtH494AGxqVxhf1wo2Nnde8TOI0D/218azr+umSBGeRH8d/5Y7nEeb///fwH0sn3//2+OqJrxfj/////5/19wtzfgr+5pwqDgcQTip/kF1Myv3xUT1IjI10jAVcUluAEYiECPQTw9i/IcyIlZNF2rl//NUxBseuiq1H49IAJM5vTqIFZCGSUJrhWNOAkAKiGRPxSJZMRQymxj3211owRUiJkyEl37sNRtmzTcaRdZproGPmZyuOvx/lGN+OfJsz3+PjFNms3e7/rfP//NnZulwIEP////zJ8kDUX+iLAaBpUI42kXMvYLM//NUxAsYCdKoV88YAqm5zK180v4rkj0PXNYrA1QKwc2AWHDrgR1mVcUZFVSeuxRlUpgIYpMQAADbAy/yUik//n/PKm0ItJ5eMl8eMSFXC/CmoUt4YV///zIyYSXf1X/piAhVgG9H3YlSAuT8DMOw6p4YoKSSzBs///NUxBUW8b649nmGUpxJKzEFY7xjaqtNVXh8P/523MzpkSFuS6h+F/03yJ5+2ZXInKGOWpYwiIhrqFH4NBpp8AgcQEnf/BBI7//v7CF+i1yHuxE9ApBbkvyxvMoHAcu2/vs9DE5bXPynWRU3xxIaK5vNEIl9+Fnn//NUxCQWyj69t0wYAtrm4MJSbNYdJiNcqf69s9effywgQZFX7l/5///y7wnrLa0CQQ555cb0rpE+gwdd//zumS9P+WUqAnxAvG/Q32IAHRE66ZFbdlQJ4IrDEBVmuupLnqyrCmgOJLicti3jdWRQ0glS4lwYMvZM//NUxDMkmiaJlZh4AFLxG4eiE/Vp1I239ZFUoG1QVTwsyFJ9Ow4mIW/muE2yYrjeWGLbHx///5mJhVeoVn2ITdAh3zvV/a1q+us5o9iP40D/6zTWMNpEqbPs6/9QJOCIePh9zP6LQLXFvizdFQWkiAQkjlEiWHEt//NUxAsSYEnYBcYYAJRxiQCBoOiUNiUFYiqDsTPBUNA0MBr8SrO/kVPEqjwiBqCq3Z0qdiL5b+dK/qPCJ/1nRL+o8W/Wd5WCrlHupUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","o_m_r":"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","k_w_d":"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","k_z_t":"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"};
  const VB = {}; let vbq = 0;
  // 2.27.3 pairs are spoken letter by letter: 'E U R  G B P' (one recording per currency code, key 'e_u_r';
  // an underscore joins the letters of one recording, and Chrome's voice reads it as spaced letters)
  const spkL = c => c.toLowerCase().split('').join('_');
  const spkQ = n => { const m = nice(String(n || '')).replace(/[^A-Z]/g, '').match(/^([A-Z]{3})([A-Z]{3})/); return m ? spkL(m[1]) + ' ' + spkL(m[2]) : nice(String(n || '')).replace(/\s*\(OTC\)/, '').replace('/', ' '); };
  async function vbLoad(w) { if (VB[w]) return VB[w]; const b = Uint8Array.from(atob(VCL[w]), c => c.charCodeAt(0)).buffer; VB[w] = await chAC.decodeAudioData(b); return VB[w]; }
  function sayClip(t) {   // false = a word it has no recording for
    const T = String(t).toLowerCase().match(/[a-z_]+,?/g) || [], W = [];   // the longest recorded phrase first: 'euro dollar', 'sell strong', 'get ready'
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
        const u = new SpeechSynthesisUtterance(String(t).replace(/_/g, ' ')); let started = false;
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
  const LFIN = () => [60, 65, 70, 75, 80, 85, 90].includes(+cfg.lsLv) ? +cfg.lsLv : 75;   // 2.26.1: Live mode's own level (default 75% = all 4 checks pass)
  function sayCall(id, d, pct, man, pre, fv) {
    if (said.has(id)) return; said.add(id);
    const w = (pre ? pre + ', ' : '') + (d > 0 ? 'Buy' : 'Sell'), g = fv ? ', gap_to_fill' : '';   // 2.29.0: an untested fair value gap ahead → "Buy, gap to fill"
    if (man === 'no') return say((pre ? pre + ', ' : '') + 'Skip');   // Manual: the voice says what the card says
    if (man === 'go') return say((pct != null && pct >= STRONG ? w + ' strong' : w) + g);
    if (pct != null && pct >= STRONG) say(w + ' strong' + g); else if (pct != null && pct >= FIN()) say(w + g); else say((pre ? pre + ', ' : '') + 'Skip');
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
    const side = x.dir > 0 ? '▲ BUY' : '▼ SELL', from = esc(x.ch || 'channel');
    if (kind === 'late') { el.innerHTML = `<div class="box"><div class="ad">LATE</div><div class="ap">${side} ${esc(chLabel(x))}</div><div>${from}: entry ${hms(x.T)} already passed. Skip it.</div>${m.who ? `<div class="m" style="color:#e6f4f8">${esc(m.who)}</div>` : ''}<div class="m">Tap to close</div></div>`; return; }
    if (kind === 'open') el.innerHTML = `<div class="box"><div class="ad">OPEN</div><div class="ap">${esc(chLabel(x))}</div><div>${from} says ${side}</div><div class="aw">Open this pair on the 1m chart: I'll check it at once</div><div class="m" style="color:#e6f4f8">${cnt}</div><div class="m">Tap to close</div></div>`;
    else el.innerHTML = `<div class="box"><div class="ad">${kind === 'ok' ? 'PROCEED' : 'SKIP'}</div><div class="ap">${side} ${esc(chLabel(x))}</div><div>${kind === 'ok' ? '✅ Your checks agree with' : '✖ Your checks do not agree with'} ${from}</div><div class="m" style="text-align:left;white-space:pre-line;color:#e6f4f8">${esc(m.r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k).join('\n'))}</div>${glWarn(m.gl, x.dir)}<div class="aw">${cnt}</div><div class="m">Tap to close</div></div>`;
  }
  // a steady strip at the top of the page: no overlay, no animation, the chart stays usable
  function drawChBanner() {
    const { x, kind, m } = chA, el = $('chb'), left = Math.max(0, Math.ceil(x.T - Date.now() / 1000));
    const side = x.dir > 0 ? '▲ BUY' : '▼ SELL', from = esc(x.ch || 'channel'), when = left > 0 ? `enter ${hms(x.T)} · in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'entry time now';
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
      chTg(`📥 <b>${esc(x.ch || 'Channel')}: ${x.dir > 0 ? '▲ BUY' : '▼ SELL'} ${esc(chLabel(x))}</b> · ${tfn(x.exp)} · enter at <b>${hms(x.T)}</b>${left > 0 ? ` (in ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')})` : ' (time already passed)'}${x.pay ? ' · ' + x.pay + '%' : ''}\n` +
        (m.r.ok ? (x.dir > 0 ? '🟢⬆️' : '🔴⬇️') + ' <b>PROCEED</b>: your checks agree' : TG_NO + '<b>SKIP</b>: your checks do not agree') + '\n' + esc(x.chk.join('\n')) + (x.gl && x.gl.o.length ? `\n⚠ <b>Chart says the opposite</b>: ${esc(x.gl.o.map(g => GLN[g]).join(', '))}${x.gl.s.length ? ' (same way: ' + esc(x.gl.s.map(g => GLN[g]).join(', ')) + ')' : ''}` : `\n👁 Glance (info only): ${esc(glTxt(x.gl))}`) + ((S => S ? `\n📊 Overall score ${S.pct}% (${scTxt(S)}) · a glance only` : '')(scoreOf(x.chk, x.gl))) + (x.pay ? `\nBreak-even at ${x.pay}%: ${pct(be(x.pay))}` : '') + '\n' + chStatsTxt(x.ch), x);
    } else if (m.stage === 2 && x.chkd && !x.sent2) {   // 2.17.3: a FINAL message 10 s before entry every time (before: only if it changed)
      const chg = m.r.ok !== x.ok;
      x.sent2 = true; x.ok = m.r.ok; x.chk = m.r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k); chSave();
      chTg(`${m.r.ok ? (x.dir > 0 ? '🟢⬆️' : '🔴⬇️') : TG_NO}<b>FINAL: ${m.r.ok ? 'PROCEED' : 'SKIP'}</b>${chg ? ' ⚠ <b>changed</b>' : ' (same as before)'} · ${esc(x.ch || 'channel')} ${x.dir > 0 ? 'BUY' : 'SELL'} <b>${esc(chLabel(x))}</b> · enter at <b>${hms(x.T)}</b>\n` + esc(x.chk.join('\n')), x);
    }
  }
  function chGotRes(m) {
    if (!tgLead) return;
    const x = chl.find(y => y.id === m.id); if (!x || x.res) return;
    x.en = m.en; x.ex = m.ex; x.res = m.res; if (m.src) x.src = m.src; chSave();
    chTg(`${m.res === 'win' ? '✅ WIN' : m.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · ${esc(x.ch || 'channel')} ${x.dir > 0 ? 'BUY' : 'SELL'} ${esc(chLabel(x))} · ${x.ok ? 'was confirmed (PROCEED)' : x.ok === false ? 'was NOT confirmed (SKIP)' : 'not checked in time'}${x.chkd ? ' · glance: ' + esc(glTxt(x.gl)) : ''}\n${px(A[x.a], m.en)} → ${px(A[x.a], m.ex)} (Quotex prices)\n` + chStatsTxt(x.ch), x);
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
      chTg(`⏰ <b>LATE · ${esc(chn || 'Channel')}: ${x.dir > 0 ? '▲ BUY' : '▼ SELL'} ${esc(chLabel(x))}</b> for ${hms(x.T)}, arrived ${x.late} s ${x.late >= 0 ? 'after' : 'before'} the entry time. Skip it.\n<i>${esc(who)}.</i>`); return true; }
    bc({ type: 'cq', x }); chQueue(x);
    setTimeout(() => { const y = chl.find(z => z.id === x.id); if (y && !y.chkd && !y.sent1) { y.sent1 = true; chSave();
      chTg(`📥 <b>${esc(chn || 'Channel')}: ${x.dir > 0 ? '▲ BUY' : '▼ SELL'} ${esc(chLabel(x))}</b> · ${tfn(x.exp)} · enter at <b>${hms(x.T)}</b>\n👉 <b>Open ${esc(chLabel(x))} in Quotex now</b> (1m chart). I'll check it as soon as it loads and send ✅ PROCEED or ✖ SKIP.`); } }, 3000);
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
      if (!r.wait) try { const S1 = scoreOf(rec.chk, rec.gl); sayCall(rec.id, man.dir, S1 ? S1.pct : null, kind === 'ok' ? 'go' : 'no', '', !!(rec.gl && rec.gl.fv === 1)); } catch (e) {}   // 2.22.1: Manual speaks the card's GO / NO GO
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
    const code = s => s.slice(3), lab = s => nice(code(s)), spk = s => spkL(s.slice(3, 6)) + ' ' + spkL(s.slice(6, 9));   // 2.27.3: letter by letter, like Score mode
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
    // 2.26.0 the Desk's real score on the scanner's own timeframe (1m: 1m + 5m trend, 5m: 5m + 15m trend): its checks
    // plus its chart glances (round number, swing-level touch, RSI hook, EMA 20 pullback support; reversal patterns the
    // other way are the 'Reversal set-up against' veto), worked out on the Quotex chart's candles when the pair is open
    // in this tab, else on Deriv's candles. Same formula as Manual and Score mode (scoreOf).
    function glOn(K, dec) { const I = DK.calc(K), i = K.length - 1, a = { nm: 'ls', dec, k: { 5: K, 15: K, 60: K, 300: K }, I: { 5: I, 15: I, 60: I, 300: I }, f: {}, J: {} }, out = [];
      for (const [g, , fn] of GL) for (const d of [1, -1]) { let J = null; FD = d; try { J = fn(a, i, I); } catch (e) {} finally { FD = 0; }
        if (J && (g === 'rn' ? J.C && J.C[0].ok && J.C[1].ok : J.ok)) { out.push({ g, d }); break; } }
      return out; }
    function deskScore(K, dec, d) { const C = verify(K, d), G = glOn(K, dec), gl = { s: G.filter(x => x.d === d).map(x => x.g), o: G.filter(x => x.d !== d).map(x => x.g) };
      const S = scoreOf(C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k), gl); return { C, gl, pct: S ? S.pct : null }; }
    // the pair open in this tab on Quotex (not OTC), with enough candles of this timeframe up to the one that just closed
    function qCandles(s, T) { const c = code(s); for (const n in A) { if (n.toUpperCase() !== c || !isLive(n)) continue; const a = A[n], k0 = a.k[TFc] || [], f = a.f[TFc];
      const k = f && f.t === T - TFc && (!k0.length || k0[k0.length - 1].t < f.t) ? k0.concat([{ t: f.t, o: f.o, h: f.h, l: f.l, c: f.c }]) : k0;
      if (k.length >= NEED && k[k.length - 1].t === T - TFc) return { K: k.slice(-400), dec: a.dec || 5 }; } return null; }
    function final(g, T) { const x = P[g.s]; if (!x) return;
      const k = x.f && x.f.t === T - TFc ? x.k.concat([x.f]) : x.k.length && x.k[x.k.length - 1].t === T - TFc ? x.k : null; if (!k) return;
      let r = null; try { r = setupAt(k.slice(-400), x.pip || 5); } catch (e) {}
      const held = !!(r && r.dr && r.dr.d === g.d), w = g.d > 0 ? 'buy' : 'sell', L = held ? lvl({ bo: r.dr.bo }) : g.L;
      const q = qCandles(g.s, T), src = q ? 'Quotex chart' : 'Deriv candles', K = q ? q.K : k.slice(-400), dec = q ? q.dec : x.pip || 5;
      let U = null, D = null; try { U = deskScore(K, dec, 1); D = deskScore(K, dec, -1); } catch (e) {}
      const M = g.d > 0 ? U : D, pU = U && U.pct || 0, pD = D && D.pct || 0, dd = pU === pD ? 0 : pU > pD ? 1 : -1, pct = M ? M.pct : null;
      // vetoes you switched on (Score mode settings): a reversal pattern the other way; the last 2 Live trades on this pair lost
      const vt = [], wa = M ? M.gl.o.filter(gg => glRole(gg) === 'w') : [];
      if (scOn('ga') && wa.length) vt.push('Reversal set-up against (' + wa.map(gg => GLN[gg]).join(', ') + ')');
      if (scOn('pa')) { const rs = manl.filter(y => y.ls && y.ok && y.a === code(g.s) && y.tf === TFc && (y.res === 'win' || y.res === 'loss') && y.T >= T - 20 * TFc).sort((y, z) => z.T - y.T).slice(0, 2); if (rs.length === 2 && rs.every(y => y.res === 'loss')) vt.push('Pause after 2 losses'); }
      const dGo = pct != null && dd === g.d && pct >= LFIN() && !vt.length, go = held && dGo;
      const chk = [(held ? '✓ ' : '✗ ') + '🔶 Bot: double rejection ' + (held ? 'held' : 'did not hold') + ' at the close',
        (dGo ? '✓ ' : '✗ ') + `📊 Desk: ${w} ${pct != null ? pct : '--'}% (your level ${LFIN()}%)` + (dd && dd !== g.d ? ' · the Desk favours ' + (dd > 0 ? 'buy' : 'sell') + ' ' + Math.max(pU, pD) + '%' : '') + ' · ' + src]
        .concat(vt.map(v => '✗ Veto: ' + v))
        .concat(M ? M.C.map(c => '   ' + (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k) : [])
        .concat(M ? ['   Glances: ' + (M.gl.s.length || M.gl.o.length ? [...M.gl.s.map(gg => '✓ ' + GLN[gg]), ...M.gl.o.map(gg => '✗ ' + GLN[gg] + ' (other way)')].join(', ') : 'none')] : []);
      manl.unshift({ id: 'ls:' + g.s + ':' + T, a: code(g.s), dir: g.d, T, exp: TFc, tf: TFc, lv: 1, ls: 1, v: 23, ok: go, bot: held, desk: dGo, pct, fin: LFIN(), src2: src, fb: vt, gl: M ? M.gl : null, L, chk, src: null }); manSave();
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
  const SCF = { ga: 'Reversal set-up against', fv: 'FVG ahead already filled', nw: 'Opposite candle forming', pa: 'Pause after 2 losses', cr: 'Back across EMA 20' };
  const SCF_GONE = ['nw', 'cr'];   // 2.26.0: 'Opposite candle forming' and 'Back across EMA 20' removed
  const scOn = k => { if (SCF_GONE.includes(k)) return false; const f = cfg.scF || {}; return k === 'ga' || k === 'fv' ? f[k] !== false : !!f[k]; };   // 2.29.0: the filled-FVG veto is on too   // 2.19.8: the reversal veto is on unless switched off
  function scFilters(n, d, T) {
    const a = A[n], I = a.I[60], k = a.k[60], i = I ? I.c.length - 1 : -1, f = a.f[60], out = []; if (i < 4) return out;
    // pa: the last 2 measured alerts on this pair in the last 20 minutes both lost (the market turned against the checks)
    const rs = scl.filter(x => x.a === n && (x.res === 'win' || x.res === 'loss') && x.T >= T - 1200).sort((x, y) => x.T - y.T).slice(-2);
    if (rs.length === 2 && rs.every(x => x.res === 'loss')) out.push('pa');
    const c0 = f && f.t > k[k.length - 1].t ? f : k[k.length - 1], pc = f && f.t > k[k.length - 1].t ? I.c[i] : I.c[i - 1];
    const e = I.e20[i], cl = [I.c[i], I.c[i - 1], I.c[i - 2], c0.c];
    // ga: any glance pattern points the other way (the glance as a veto, not a vote)
    const g = glTag(n, d); if (g && g.o.some(x => glRole(x) === 'w')) out.push('ga');
    // fv (2.29.0): a fair value gap on the signal's side was filled in the last 5 candles and no untested gap is left within reach
    try { if (!(g && g.fv === 1) && fvFilled(k, I, i, d)) out.push('fv'); } catch (e) {}
    return out;
  }
  // each filter: what it would have blocked and what it let through, this setup only
  function scFRep() {
    const L = scl.filter(x => x.fb && x.gv === GVc() && (x.res === 'win' || x.res === 'loss')); if (!L.length) return '';
    return Object.keys(SCF).filter(k => !SCF_GONE.includes(k)).map(k => { const b = L.filter(x => x.fb.includes(k)), p = L.filter(x => !x.fb.includes(k));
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
    const gone = why => { if (!pr) return; pr.done = true; pr.no = why; pr.noAt = qNow(); if (cfg.best && SHP[T] !== n) return; try { sayCall('sc:' + n + ':' + T, pr.d, null, 'no'); } catch (e) {} if (tgLead && cfg.tgChat && cfg.tgSig) tgA(`🟡✖️ <b>NO SIGNAL</b>: ${pr.d > 0 ? 'BUY' : 'SELL'} ${esc(nice(n))} did not hold (${esc(why)}). Do not enter at ${hms(T)}.`); };
    if (!isLive(n) || scLast[n] === T) return;
    const U = liveScore(n, 1), D = liveScore(n, -1); if (!U && !D) { if (left < 3) gone('no score'); return; } scLast[n] = T;
    const d = (U ? U.pct : 0) >= (D ? D.pct : 0) ? 1 : -1, S = d > 0 ? U : D;
    if (!S || S.pct < +cfg.scAl || (U && D && U.pct === D.pct)) { gone(S ? 'score fell to ' + S.pct + '%' : 'no score'); return; }
    if (pr && pr.d !== d) gone('it turned to ' + (d > 0 ? 'BUY' : 'SELL'));
    if (pr) pr.done = true;
    const r = chJudge(A[n], d);
    let fb = []; try { fb = scFilters(n, d, T); } catch (e) {}
    const skip = fb.some(k => scOn(k));
    const rec = { id: 'sc:' + n + ':' + T, a: n, dir: d, T, exp: 60, pay: payOf(n), pct: S.pct, lvl: +cfg.scAl, rdy: pr && pr.d === d ? Math.max(0, Math.round(pr.at)) : 0, gv: GVc(), v: 23, tm: scS(), fb, skip: skip || undefined, chk: r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k), gl: glTag(n, d) };
    scl.push(rec); scSave(); chTrack[rec.id] = { x: { id: rec.id, T, exp: 60, dir: d }, n, lastQ: A[n].px, sc: true };
    if (skip) { if (pr) { pr.no = 'vetoed: ' + fb.filter(k => scOn(k)).map(k => SCF[k]).join(', '); pr.noAt = qNow(); } if (tgLead && cfg.tgChat && cfg.tgSig) { const G = rec.gl, wa = G ? G.o.filter(g => glRole(g) === 'w').map(g => GLN[g]) : [];
      tgA(`🟡✖️ <b>NO SIGNAL: ${d > 0 ? 'BUY' : 'SELL'} ${esc(nice(n))}</b> · score ${S.pct}% · do not enter at ${hms(T)}\nVetoed: ${esc(fb.filter(k => scOn(k)).map(k => k === 'ga' && wa.length ? SCF[k] + ' (' + wa.join(', ') + ')' : SCF[k]).join(', '))}${pr ? '' : '\n<i>Measured anyway, to check the veto.</i>'}`); } drawSc(); return; }   // stopped by a filter you switched on: measured, not alerted
    if (cfg.best) { if (T < brkUntil) { rec.nb = T === lastPickT ? 'not best' : 'break'; scSave(); return; } rec.nb = 'pick'; scSave(); poolAdd({ rec, S, pay: rec.pay }); return; }
    scGo(rec, S, fb);
  }
  /* 2.27.0 🎯 one best signal at a time: every pair's final alert for the same candle is collected, the best is alerted,
     the others are kept (measured) but not shown; after the trade, cfg.brk candles of rest. */
  let POOL = { T: 0, c: [], tm: 0 }, brkUntil = get('brk', 0), lastPickT = 0;
  const SHP = {};   // the pair whose GET READY was shown, per candle
  const RDYS = {};  // 2.27.2: the pair whose GET READY was spoken, per candle (the final names the pair if it is another one)
  function poolAdd(c) {
    if (POOL.c.length && POOL.T !== c.rec.T) pick();
    POOL.T = c.rec.T; POOL.c.push(c);
    clearTimeout(POOL.tm); POOL.tm = setTimeout(pick, 400);
  }
  function pick() {
    const c = POOL.c; clearTimeout(POOL.tm); POOL = { T: 0, c: [], tm: 0 }; if (!c.length) return;
    const fvOf = x => !!(x.rec.gl && x.rec.gl.fv === 1);   // 2.29.0: a pair with an untested gap to fill in the signal's direction always ranks first
    for (const x of c) x.r = (fvOf(x) ? 100 : 0) + x.S.pct + (isStrong(x.S.pct) ? 5 : 0) + (x.pay || cfg.pay) / 20 + (x.rec.a === SHP[x.rec.T] ? 0.5 : 0);
    c.sort((x, y) => y.r - x.r);
    const w = c[0]; for (const x of c.slice(1)) x.rec.nb = 'not best';
    lastPickT = w.rec.T; brkUntil = w.rec.T + 60 + 60 * (+cfg.brk || 0); put('brk', brkUntil);
    delete w.rec.nb; w.rec.of = c.length; w.rec.pick = `${fvOf(w) ? '⚡ gap to fill · ' : ''}score ${w.S.pct}%${isStrong(w.S.pct) ? ' · strong' : ''}${w.pay ? ' · payout ' + w.pay + '%' : ''}`;
    scSave(); scGo(w.rec, w.S, w.rec.fb || []);
  }
  function scGo(rec, S, fb) {
    const d = rec.dir, n = rec.a, T = rec.T;
    scA = rec; chBeep(rec.id, 'sc'); sayCall(rec.id, d, S.pct, null, RDYS[T] === n ? '' : spkQ(n), !!(rec.gl && rec.gl.fv === 1)); drawSc(); scNote(rec);   // 2.19.9: in the Desk panel only, no full-screen alert
    if (tgLead && cfg.tgChat && cfg.tgSig) scMsg(rec, `${isStrong(S.pct) ? '💎💎 <b>STRONG</b> ' : ''}${tgC(d)} ${rec.gl && rec.gl.fv === 1 ? '⚡ <b>GAP TO FILL</b> ' : ''}📊 <b>Score alert ${S.pct}%: ${d > 0 ? 'BUY' : 'SELL'} ${esc(nice(n))}</b> · 1m · enter at <b>${hms(T)}</b>${rec.pay ? ' · ' + rec.pay + '%' : ''}\n${esc(scTxt(S))}\n${esc(glLines(rec.gl))}\n${esc(ckLine(rec.chk))}${fb.length ? '\n⚠ Filters warn: ' + esc(fb.map(k => SCF[k]).join(', ')) : ''}\n<i>A glance only, not a tested signal. ${esc(scAlStats())}</i>`);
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
      if (cfg.best && T < brkUntil) continue;
      scPre[n] = { T, d, pct: S.pct, at: T - qNow() };   // 2.27.3: when the score first reached your level (s before the candle)
      if (cfg.best && SHP[T]) continue;   // one GET READY per candle (the panel shows the best one)
      if (cfg.best) SHP[T] = n;
      try { chBeep('rdy:' + n + ':' + T, 'sc'); } catch (e) {}
      try { if (!said.has('rdy:' + n + ':' + T)) { said.add('rdy:' + n + ':' + T); RDYS[T] = n; const G = glTag(n, d); say(`Get ready, ${spkQ(n)}, ${d > 0 ? 'buy' : 'sell'}${G && G.fv === 1 ? ', gap_to_fill' : ''}`); } } catch (e) {}   // 2.27.2 (2.29.0: + gap to fill)
      if (tgLead && cfg.tgChat && cfg.tgSig) tgA(`⏳ Get ready: <b>${d > 0 ? '🟢 BUY' : '🔴 SELL'} ${esc(nice(n))}?</b>\n👉 <b>Enter the ${hms(T)} candle</b> (1m) · only after the final alert at ${hms(T - scS())}\nScore ${S.pct}% so far${fb.length ? '\n⚠ Filters warn: ' + esc(fb.map(k => SCF[k]).join(', ')) : ''}\n<i>Open the pair now. Enter only after the final alert.</i>`);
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
    if (tgLead && cfg.tgChat && cfg.tgRes && !x.skip && !x.nb) { const a = A[x.a];
      scResMsg(x, `${x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · 📊 Score alert ${x.pct}% ${x.dir > 0 ? '▲ BUY' : '▼ SELL'} ${esc(nice(x.a))} · entry ${hms(x.T)}\n${a ? px(a, x.en) + ' → ' + px(a, x.ex) : ''}${m.src ? ' (from the candle, live prices were missed)' : ''}\n${esc(glLines(x.gl))}\n${esc(glRecLine(x))}\n${esc(scAlStats())} · /glance for all patterns`); }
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
    const live = scl.filter(x => !x.skip && !x.nb), cur = M(live.filter(x => x.gv === GVc())), all = M(live);
    const pays = cur.filter(x => x.pay).map(x => x.pay), pay = pays.length ? pays.reduce((a, b) => a + b, 0) / pays.length : cfg.pay, B = be(pay);
    const rate = L => L.length ? `<b class="${W(L) / L.length > B ? 'up' : 'dn'}">${W(L)}/${L.length} · ${pct(W(L) / L.length)}</b>` : '<span class="m">none yet</span>';
    const bands = [['under 80%', x => x.pct < 80], ['80–89%', x => x.pct >= 80 && x.pct < 90], ['90%–' + (STRONG - 1) + '%', x => x.pct >= 90 && x.pct < STRONG], ['💎 ' + STRONG + '%+', x => x.pct >= STRONG]];
    const today = new Date().toDateString(), td = M(live.filter(x => new Date(x.T * 1000).toDateString() === today));
    const vet = M(scl.filter(x => x.skip));
    const dt = t => { const d = new Date(t * 1000); return (d.toDateString() === today ? '' : d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ') + hm(t); };
    const resTxt = x => x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : x.res === 'draw' ? '➖ DRAW' : qNow() < x.T + x.exp + 5 ? '⏳ running' : '… open the pair';
    return top +
      `<div style="font-size:14px;margin:4px 0">This setup: ${rate(cur)} <span class="m">· break-even ${pct(B)}${all.length > cur.length ? ' · all time ' + W(all) + '/' + all.length : ''} · today ${td.length ? W(td) + '/' + td.length : '0'}</span></div>` +
      `<div class="m">By score (this setup): ${bands.map(([t, f]) => `${t} ${rate(cur.filter(f))}`).join(' · ')}</div>` +
      (vet.length ? `<div class="m">Vetoed (not sent, measured anyway): would have won ${W(vet)}/${vet.length} · ${pct(W(vet) / vet.length)}</div>` : '') +
      `<div style="max-height:340px;overflow:auto;margin-top:6px"><table><tr class="m"><td>Time</td><td>Pair</td><td>Side</td><td>Score</td><td>Result</td></tr>${scl.slice(-300).reverse().map(x =>
        `<tr${x.skip ? ' style="opacity:.55"' : ''}><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ BUY' : '▼ SELL'}</td><td${isStrong(x.pct) ? ` style="color:${STC};font-weight:800"` : ''}>${isStrong(x.pct) ? '💎 ' : ''}${x.pct}%</td><td class="${x.skip ? '' : x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${x.skip ? 'vetoed · would ' + (x.res === 'win' ? 'win' : x.res === 'loss' ? 'lose' : x.res || '…') : resTxt(x)}</td></tr>`).join('')}</table></div>` +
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
        `<tr><td>${dt(x.T)}</td><td>${esc((x.ch || 'forwarded').slice(0, 18))}</td><td>${esc(chLabel(x))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ BUY' : '▼ SELL'}</td><td class="${x.ok === true ? 'up' : x.ok === false ? 'dn' : ''}">${x.ok === true ? '✅ PROCEED' : x.ok === false ? '✖ SKIP' : 'not checked'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}${x.src === 'candles' ? ' ·c' : ''}</td></tr>`).join('')}</table></div>` +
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
        return `<tr><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ BUY' : '▼ SELL'}</td><td class="${x.ok === true ? 'up' : x.ok === false ? 'dn' : ''}">${x.ok === true ? '✅ GO' : x.ok === false ? '✖ NO GO' : '–'}</td><td>${p != null ? p + '%' : '–'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}${x.src === 'candles' ? ' ·c' : ''}</td></tr>`; }).join('')}</table></div>` +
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
        return `<tr><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ BUY' : '▼ SELL'}</td><td class="${x.ok === true ? 'up' : x.ok === false ? 'dn' : ''}">${x.ok === true ? '✅ GO' : x.ok === false ? '✖ NO GO' : '–'}</td><td>${S ? S.pct + '%' : '–'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}${x.src === 'candles' ? ' ·c' : ''}</td></tr>`; }).join('')}</table></div>` +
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
    const C = sc ? base.filter(x => !x.skip && !x.nb && x.pct >= FIN()) : base.filter(x => x.ok === true), N = sc ? base.filter(x => x.skip || x.nb || x.pct < FIN()) : base.filter(x => x.ok === false);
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
      return `<tr><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ BUY' : '▼ SELL'}</td>${sc ? '' : `<td>${x.ls ? '🔶 ' + (x.tf / 60) + 'm' : x.src ? '📥 TG' : '✋ you'}</td>`}<td${p != null && p >= STRONG ? ` style="color:${STC};font-weight:800"` : ''}>${p != null ? (p >= STRONG ? '💎 ' : '') + p + '%' : '–'}${sc && x.skip ? ' · vetoed' : ''}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${res(x)}</td></tr>`; }).join('')}</table></div>`;
    const st = M(C.filter(x => (pc(x) || 0) >= STRONG));
    const cbox = `<div style="border:3px solid #2fd3a0;border-radius:12px;padding:8px 10px;margin:6px 0;background:#0b3a30">` +
      `<div style="font-size:16px;font-weight:800;color:#2fd3a0">✅ CONFIRMED · ${sc ? 'voice call' : lv ? 'Live: bot GO + Desk GO' : 'GO'}</div>` +
      `<div style="font-size:15px;margin:4px 0">${rate(M(C))} <span class="m">· 💎 ${STRONG}%+ ${rate(st)} · today ${(t => t.length ? W(t) + '/' + t.length : '0')(M(tdy(C)))} · break-even ${pct(B)}</span></div>` +
      (C.length ? tbl(C, 300) : `<div class="m">No confirmed trades yet.</div>`) + `</div>`;
    const nbox = `<div style="margin-top:8px;opacity:.85"><div style="font-size:14px;font-weight:700;color:#ffb4a8">✖ NOT CONFIRMED · ${sc ? 'vetoed, under ' + FIN() + '%, not best or in a break' : lv ? 'bot and Desk did not both say GO' : 'NO GO'}</div>` +
      `<div style="font-size:14px;margin:4px 0">Would have won ${rate(M(N))} <span class="m">· today ${(t => t.length ? W(t) + '/' + t.length : '0')(M(tdy(N)))}</span></div>` +
      (N.length ? tbl(N, 220) : '<div class="m">None yet.</div>') + `</div>`;
    // 2.27.3 timing edge: did the score form early and hold, or only at the last moment? All measured alerts (not vetoed)
    let tbox = '';
    if (sc) { const L = M(scl.filter(x => x.rdy != null && !x.skip)), G = [['Early · formed 20–30 s before', x => x.rdy >= 20], ['Middle · 10–20 s before', x => x.rdy > 0 && x.rdy < 20], ['At the final only', x => x.rdy === 0]];
      tbox = `<div style="margin-top:8px;border:1px solid #1b4a5c;border-radius:10px;padding:6px 8px"><div style="font-weight:800;color:#e6f4f8">⏱ When the score formed · every alert at your Score level, not vetoed</div>` +
        G.map(([nm, f]) => `<div style="font-size:14px">${nm}: ${rate(L.filter(f))}</div>`).join('') +
        `<div class="m">${L.length ? 'Trust a difference only after 50+ results in each row.' : 'Counted from Desk 2.27.3 on.'} Break-even ${pct(B)}.</div></div>`; }
    // 2.29.0 FVG: alerts with an untested gap to fill in the signal's direction, against the rest
    let fbox = '';
    if (sc) { const L = M(scl.filter(x => x.gl && x.gl.fv != null && !x.skip)), F = scl.filter(x => x.skip && (x.fb || []).includes('fv')), G = [['⚡ Gap to fill this way', x => x.gl.fv === 1], ['No gap within reach', x => x.gl.fv === 0], ['Gap the other way', x => x.gl.fv === -1]];
      fbox = `<div style="margin-top:8px;border:1px solid #ffd84a88;border-radius:10px;padding:6px 8px"><div style="font-weight:800;color:#ffd84a">⚡ Fair value gap · every alert at your Score level, not vetoed</div>` +
        G.map(([nm, f]) => `<div style="font-size:14px">${nm}: ${rate(L.filter(f))}</div>`).join('') +
        `<div style="font-size:14px">Skipped, gap already filled: ${rate(M(F))} <span class="m">(would have won)</span></div>` +
        `<div class="m">${L.length ? 'Trust a difference only after 50+ results in each row.' : 'Counted from Desk 2.29.0 on.'} Break-even ${pct(B)}.</div></div>`; }
    return top + cbox + tbox + fbox + nbox + `<div class="m">Counted from Desk 2.23.0 on. The result is the trade candle, from its open to its close.</div>`;
  }
  function scCsv() {
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const out = [['date', 'entry_time', 'pair', 'side', 'score_pct', 'your_level', 'strong', 'result', 'entry', 'exit', 'payout', 'vetoed', 'filters_warned', 'glance_same_way', 'glance_against', 'shown', 'score_formed_s_before', 'fvg']].concat(get('scl', scl).map(x => {
      const d = new Date(x.T * 1000); return [d.toLocaleDateString(), d.toLocaleTimeString(), nice(x.a), x.dir > 0 ? 'BUY' : 'SELL', x.pct, x.lvl, isStrong(x.pct) ? 'yes' : '', x.res || '', x.en ?? '', x.ex ?? '', x.pay || '', x.skip ? 'yes' : '', (x.fb || []).map(k => SCF[k]).join(' + '), x.gl ? x.gl.s.map(g => GLN[g] || g).join(' + ') : '', x.gl ? x.gl.o.map(g => GLN[g] || g).join(' + ') : '', x.skip ? 'vetoed' : x.nb === 'not best' ? 'not best' : x.nb === 'break' ? 'break' : x.pct >= FIN() ? 'yes (voice call)' : 'under final level', x.rdy == null ? '' : x.rdy ? x.rdy : 'at final', !x.gl || x.gl.fv == null ? '' : x.gl.fv === 1 ? 'gap to fill' : x.gl.fv === -1 ? 'gap other way' : (x.fb || []).includes('fv') ? 'filled' : 'none']; }));
    const u = URL.createObjectURL(new Blob([out.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' })), el = document.createElement('a');
    el.href = u; el.download = 'score-alerts-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  function scListHTML() {
    if (!scl.length) return '';
    return `<div class="m" style="margin-top:8px;color:#e6f4f8"><b>📊 Score alerts</b> · ${esc(scAlStats().replace(/^Score alerts,?\s*/, ''))}</div><table>${scl.slice(-10).reverse().map(x => `<tr><td>${hm(x.T)}</td><td>${nice(x.a)}</td><td>${x.pct}%</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? 'BUY' : 'SELL'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${x.skip ? 'skipped · ' : ''}${x.res || (qNow() > x.T + x.exp + 30 ? 'open the pair to measure' : 'running')}${x.src ? ' ·c' : ''}</td></tr>`).join('')}</table>${scl.some(x => x.src) ? '<div class="m">·c = measured from the candle (live prices were missed)</div>' : ''}`;
  }
  // 2.19.3: totals count this setup only (the glance patterns in use when the alert was sent); all time beside it
  const GVc = () => GL.filter(x => x[0] !== 'fv').map(x => x[0] + ':' + glRole(x[0])).join();
  // alerts sent by 2.19.2 have no tag: they start at the first alert whose glance used swing-level touch or RSI hook
  setTimeout(() => { try { if (scl.some(x => x.gv)) return; const g2 = scl.filter(x => x.gl && [...x.gl.s, ...x.gl.o].some(g => g === 'sw' || g === 'rh')); if (!g2.length) return;
    const T0 = Math.min(...g2.map(x => x.T)); for (const x of scl) if (x.T >= T0) x.gv = GVc(); scSave(); } catch (e) {} }, 0);
  function scAlStats() {
    const m = L => L.filter(x => !x.skip && !x.nb && (x.res === 'win' || x.res === 'loss')), all = m(scl), cur = m(scl.filter(x => x.gv === GVc()));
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
     giving back at most half of the candle before. Signal at the pause candle's close: BUY in an uptrend (SELL in a downtrend),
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
    tpA = rec; chBeep(rec.id, 'tp'); flashTitle(rec, `⚡ ${m.d > 0 ? '▲ BUY' : '▼ SELL'} ${nice(n)} NOW`); drawTp(); bigShow(rec, 'tp');
    if (tgLead && cfg.tgChat && cfg.tgSig) tgA(`${tgC(m.d)} ⚡ <b>Trend pause: ${m.d > 0 ? 'BUY' : 'SELL'} ${esc(nice(n))}</b> · 15s candles · ${exp}s trade · enter NOW (${hms(T)})${rec.pay ? ' · ' + rec.pay + '%' : ''}\n${esc(chk.join('\n'))}\n<i>Not a tested signal. ${esc(tpStatsTxt())}</i>`);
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
    if (x.take && tgLead && cfg.tgChat && cfg.tgSig) tgA(`⚡ Trend pause ${x.dir > 0 ? 'BUY' : 'SELL'} ${esc(nice(x.a))}: ${x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW'}\n${esc(tpStatsTxt())}`); }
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
    el.innerHTML = x.rdy ? `<div class="m">⚡ Trend pause · get ready</div><div style="font-size:20px;font-weight:900;color:#ffd84a">${up ? '▲ BUY' : '▼ SELL'} soon? <span style="color:#e6f4f8;font-size:16px">${nice(x.a)}</span></div><div>the pause candle closes in ${Math.max(0, Math.ceil(x.T - now))}s: the signal comes only if it still qualifies</div>`
      : `<div class="m">⚡ Trend pause · 15s candles · not a tested signal · tap to close</div><div style="font-size:24px;font-weight:900;color:${col}">${up ? '▲ BUY' : '▼ SELL'} <span style="color:#e6f4f8;font-size:18px">${nice(x.a)}</span></div>` +
        `<div>${now < x.T + 3 ? '<b>ENTER NOW</b>' : x.res ? (x.res === 'win' ? '✅ WIN' : x.res === 'loss' ? '❌ LOSS' : '➖ DRAW') + ` · ${px(A[x.a], x.en)} → ${px(A[x.a], x.ex)}` : `in the trade · ends in ${Math.max(0, Math.ceil(x.T + x.exp - now))}s`} · ${x.exp}s trade${x.pay ? ' · ' + x.pay + '%' : ''}</div>` +
        `<div style="text-align:left;font-size:12px;margin-top:3px">${x.chk.map((c, i) => `<div style="color:${c[0] === '✓' ? '#2fd3a0' : c[0] === '✗' ? (i ? '#ffd84a' : '#ff6b70') : '#9cc0cc'}">${esc(c)}${i ? '' : ' (required)'}</div>`).join('')}</div>`;
  }
  // 2.18.1: score level reached: tab title flashes and a system notification (if allowed in Settings) shows over other windows
  function scNote(x) {
    const t = `📊 ${x.pct}% ${x.dir > 0 ? '▲ BUY' : '▼ SELL'} ${nice(x.a)}`;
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
      if (p.no) return `<div style="color:#c9d6dc"><b style="color:#ffd84a">✖ NOT CONFIRMED</b> · ${p.d > 0 ? 'BUY' : 'SELL'} ${nice(p.n)} · <b>do not enter ${hms(p.T)}</b><div class="m">${esc(p.no)}</div></div>`;
      const S = liveScore(p.n, p.d), up = p.d > 0;
      return `<div class="m" style="color:#ffd84a">⏳ GET READY · wait for the final alert</div><div style="font-size:20px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${up ? '▲ BUY' : '▼ SELL'} <span style="color:#e6f4f8;font-size:16px">${nice(p.n)}</span> <span style="font-size:15px">${S ? S.pct + '%' : ''}</span></div>` +
        `<div style="font-size:17px;font-weight:900;color:#ffd84a">Enter the ${hms(p.T)} candle · in ${Math.max(0, Math.ceil(p.T - now))}s</div><div class="m">final alert at ${hms(p.T - scS())}${S && S.pct < +cfg.scAl ? ' · <span style="color:#ff6b70">score now under your level</span>' : ''}</div>`;
    }).join('<hr style="border:0;border-top:1px solid #444;margin:6px 0">');
  }
  // 2.20.2: one signal box in the panel, right above the two score boxes. Per candle: GET READY (which candle to enter),
  // then NO TRADE (shown 8 s) or the CALL / PUT alert with its % (💎 STRONG at 94%+), shown until 10 s into the trade
  // 2.20.6: the same card for Manual mode (your UP / DOWN or a channel signal): CHECKING -> GO (CALL/PUT %, 💎 STRONG at 94%+)
  // or NO GO, cleared soon after
  function manBox() {
    if (!MM() || !man || manNote) return '';
    const now = qNow(), up = man.dir > 0, side = up ? '▲ BUY' : '▼ SELL', src = man.src ? `<div style="font-weight:800;color:#4aa3ff">📡 from ${esc(man.src)}</div>` : '';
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
    if (!L0.length && kd === 'rf') return `<div class="rh" style="margin-top:10px"><b style="color:${X.col}">${X.nm}</b></div><div class="m">No RSI moves yet. Recorded when a 1m candle closes with RSI(14) just past 25 (BUY) or 75 (SELL), one per move, measured at 1, 3 and 5 minutes from the next candle. No pop-up.</div>`;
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
      (kd === 'rf' ? `<div style="font-size:13px;margin:3px 0">By trade length: 1 min ${rate1(L0)} · 3 min ${rate(L0.filter(x => x.r3 === 'win' || x.r3 === 'loss').map(x => ({ res: x.r3 })))} · 5 min ${rate(all)} · ▲ BUY (RSI under 25) ${rate(all.filter(x => x.dir > 0))} · ▼ SELL (RSI over 75) ${rate(all.filter(x => x.dir < 0))}</div><div class="m">One trade per RSI move: recorded when a 1m candle closes with RSI(14) just past 25 or 75, entry at the next candle, no pop-up. Backtest on 48 h of USD/BRL OTC: 1 min 70% (28W 12L), 5 min 57% (20W 15L).</div>` : `<div class="m">Still showing at entry ${rate(kept)} · popped down before entry ${rate(gone)}`) + (kd === 'dr' ? ` · on a round price ${rate(all.filter(x => x.on))} · not round ${rate(all.filter(x => !x.on))}</div><div style="font-size:13px;margin:3px 0">Colours match (▼ green→red · ▲ red→green): ${rate(all.filter(x => x.cm === 1))} · don't match ${rate(all.filter(x => x.cm === 0))}</div><div class="m">Same pop-ups on the next 1-min candle only: all ${rate1(L0)} · colours match ${rate1(L0.filter(x => x.cm === 1))} · don't match ${rate1(L0.filter(x => x.cm === 0))} · ▲ BUY ${rate(all.filter(x => x.dir > 0))} · ▼ SELL ${rate(all.filter(x => x.dir < 0))}` : '') + (kd === 'rf' ? '' : ` · measured as if taken, other filters ignored, ${tl} from the next candle</div>`) +
      (kd === 'dr' ? `<div style="font-size:13px;margin:3px 0">2nd candle a pin bar (rule from 2.20.19): ${rate(all.filter(x => x.pb))} · colours ✓ too ${rate(all.filter(x => x.pb && x.cm === 1))} · older pop-ups without the rule ${rate(all.filter(x => !x.pb))}</div>` : '') +
      // 2.20.18: double rejection with the right colours WHILE the score was validated (at or above your level) for the same side
      (kd === 'dr' ? (() => { const V = x => x.cm === 1 && x.sc != null && x.sc >= (x.lvl || spLvl()), N = x => x.cm === 1 && x.sc != null && !V(x);
        return `<div style="font-size:14px;margin:4px 0;border:2px solid #2fd3a0;border-radius:8px;padding:4px 8px;background:#0d3b2c66">⭐ Colours ✓ + score validated (≥ your level, now ${spLvl()}%): 5 min ${rate(all.filter(V))} · 1 min ${rate1(L0.filter(V))}<br><span class="m">Colours ✓ but score under the level: 5 min ${rate(all.filter(N))} · 1 min ${rate1(L0.filter(N))}</span></div>`; })() : '') +
      // 2.20.18: by the overall score at entry (the Desk's score for the set-up's side)
      (() => { const BD = [['no score', x => x.sc == null], ['under 80%', x => x.sc < 80], ['80–89%', x => x.sc >= 80 && x.sc < 90], ['90%–' + (STRONG - 1) + '%', x => x.sc >= 90 && x.sc < STRONG], ['💎 ' + STRONG + '%+', x => x.sc >= STRONG]].filter(([, f], j) => j || L0.some(f));
        if (!L0.some(x => x.sc != null)) return '<div class="m">By score: none recorded yet (pop-ups from 2.20.18 on record the score)</div>';
        const td = v => `<td>${v}</td>`, A0 = all, C1 = all.filter(x => x.cm === 1), C0 = L0.filter(x => x.cm === 1);
        return `<div style="margin-top:4px"><b style="font-size:13px">By overall score at entry</b><table><tr class="m"><td>Score</td><td>All (${tl})</td>${kd === 'dr' ? `<td>Colours ✓ (${tl})</td><td>Colours ✓ (1 min)</td>` : ''}</tr>` +
          BD.map(([nm, f]) => `<tr>${td(nm)}${td(rate(A0.filter(f)))}${kd === 'dr' ? td(rate(C1.filter(f))) + td(rate1(C0.filter(f))) : ''}</tr>`).join('') + '</table></div>'; })() +
      (byP.length > 1 ? `<div class="m">By pair: ${byP.map(([a, L]) => esc(nice(a)) + ' ' + rate(L)).join(' · ')}</div>` : '') +
      `<div style="max-height:240px;overflow:auto;margin-top:6px"><table><tr class="m"><td>Entry</td><td>Pair</td><td>Side</td><td>Score</td><td>Line</td><td>Result</td></tr>${L0.slice(-200).reverse().map(x =>
        `<tr${x.gone ? ' style="opacity:.6"' : ''}><td>${dt(x.T)}</td><td>${esc(nice(x.a))}</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? '▲ BUY' : '▼ SELL'}</td><td${x.sc >= STRONG ? ` style="color:${STC};font-weight:800"` : ''}>${x.sc != null ? x.sc + '%' : '–'}</td><td>${px(A[x.a], x.L)}${kd === 'dr' && x.on ? ' <span class="m">· round</span>' : ''}${kd === 'dr' && x.cm != null ? (x.cm ? ' <span class="up">· colours ✓</span>' : ' <span class="m">· colours ✗</span>') : ''}${x.gone ? ' <span class="m">· gone</span>' : ''}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${rt(x)}${x.en != null && x.ex != null ? ' <span class="m">' + px(A[x.a], x.en) + ' → ' + px(A[x.a], x.ex) + '</span>' : ''}${x.r1 ? ' <span class="m">· 1 min ' + (x.r1 === 'win' ? 'won' : x.r1 === 'loss' ? 'lost' : 'draw') + '</span>' : ''}</td></tr>`).join('')}</table></div>` +
      (kd === 'rf' ? '' : `<div class="m">Faded rows: the banner popped down before the entry candle.</div>`);
  }
  const lrResHTML = () => spResHTML('lr') + spResHTML('dr') + spResHTML('rf');
  function spCSV(kd) { const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const out = [['date', 'entry_time', 'pair', 'side', 'score_pct', 'your_level', 'validated', 'line', 'on_round_price', 'colours_match', 'result_1min', 'trade_min', 'popped_at_sec', 'gone_before_entry', 'result', 'entry', 'exit', 'payout', 'result_3min', 'rsi']].concat(SPL[kd].map(x => { const d = new Date(x.T * 1000);
      return [d.toLocaleDateString(), d.toLocaleTimeString(), nice(x.a), x.dir > 0 ? 'BUY' : 'SELL', x.sc ?? '', x.lvl ?? '', x.cm === 1 && x.sc != null && x.sc >= (x.lvl || 85) ? 'yes' : '', x.L, x.on ? 'yes' : '', x.cm == null ? '' : x.cm ? 'yes' : 'no', x.r1 || '', (x.exp || 60) / 60, x.sec, x.gone ? 'yes' : '', x.res || '', x.en ?? '', x.ex ?? '', x.pay ?? '', x.r3 || '', x.rs ?? '']; }));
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
        <div style="font-size:15px;font-weight:900;color:${c1};letter-spacing:.02em">${head} · <span style="color:${sh.d > 0 ? '#2fd3a0' : '#ff6b70'}">${sh.d > 0 ? '▲ BUY' : '▼ SELL'}</span>${dir ? (sh.d === dir ? ' ✓' : ' ✗') : ''}</div>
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
      const SH = { rn: 'Round number', sw: 'Swing level', rh: 'RSI hook', ep: 'EMA 20 pullback', pw: 'Pin bar', dr: 'Double rejection', en: 'Engulfing', fv: '⚡ FVG to fill' };
      const hits = G.out.filter(x => x.hit), up = hits.filter(x => x.hit.d > 0).length, dn = hits.length - up;
      const chip = x => { const h = x.hit, w = glRole(x.g) === 'w', c = h ? (h.d > 0 ? '#2fd3a0' : '#ff6b70') : '#1b4a5c', ag = h && dir ? (h.d === dir ? ' ✓' : ' ✗') : '';
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;border:1px solid ${c};border-radius:8px;padding:2px 6px;font-size:12px;background:${h ? c + '1f' : 'transparent'}">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${h ? '#e6f4f8' : '#7f9fab'}">${x.g === 'fv' ? '' : w ? '⚠' : '👍'} ${SH[x.g] || GLN[x.g] || x.g}</span><b style="color:${h ? c : '#4f6f7b'};white-space:nowrap">${h ? (h.d > 0 ? '▲ BUY' : '▼ SELL') + ag : '–'}</b></div>`; };
      const lrB = LIVE() ? '' : spBanner('lr', n, a, dir, G) + spBanner('dr', n, a, dir, G);   // 2.20.14 / 2.20.17 special set-ups (OTC modes only)
      out += `<div style="${cardS}">${lrB}<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><b style="color:#e6f4f8;font-size:13px">Chart glance</b><span class="m">${LIVE() ? '5m · ' : ''}${G.live ? 'forming ' + Math.floor(qNow() % BT()) + 's' : 'just closed'} · <b style="color:#2fd3a0">▲ ${up}</b> · <b style="color:#ff6b70">▼ ${dn}</b></span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${G.out.filter(x => SH[x.g]).map(chip).join('')}</div><div class="m" style="font-size:11px;margin-top:3px">👍 support (counts in the score) · ⚠ warn (vetoes when against) · ⚡ gap to fill (not in the score: first in the best pick, said in the voice)</div></div>`;
    }
    return out;
  }
  // 2.20.13: result card under the glance card: in the trade (counting down), then WIN / LOSS / DRAW
  function resCard() {
    const now = qNow(), L = (cfg.mode === 'score' ? scl : manl).filter(x => x.T && x.T <= now).sort((x, y) => y.T - x.T), x = L[0];
    if (!x) return '';
    const exp = x.exp || 60, end = x.T + exp, side = x.dir > 0 ? '▲ BUY' : '▼ SELL', sc = x.dir > 0 ? '#2fd3a0' : '#ff6b70';
    const tag = cfg.mode === 'score' ? (x.skip ? 'vetoed (not sent)' : x.nb ? (x.nb === 'break' ? 'break (not sent)' : 'not best (not sent)') : x.pct != null ? 'score ' + x.pct + '%' : '') : (x.ok === true ? 'GO' : x.ok === false ? 'NO GO · not taken' : '') + (x.src && x.src !== 'candles' ? ' · 📡 ' + esc(x.src) : '');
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
    if (cfg.best && brkUntil > now) out.push(`<div style="border:2px solid #7a8a93;border-radius:12px;padding:8px;margin-bottom:8px;background:#1d2529;text-align:center"><div style="font-size:18px;font-weight:900;color:#ffd84a">☕ ${+cfg.brk ? 'BREAK' : 'TRADE RUNNING'} until ${hms(brkUntil)} · ${Math.ceil(brkUntil - now)}s</div><div class="m">One trade at a time: ${+cfg.brk ? `the trade, then ${cfg.brk} candle${+cfg.brk === 1 ? '' : 's'} of rest` : 'until the trade ends'}.</div></div>`);
    let top = null; if (cfg.best) for (const n of Object.keys(scPre)) { const p = scPre[n]; if (p.done || now >= p.T) continue; const S = liveScore(n, p.d), G = glTag(n, p.d), v = (S ? S.pct : p.pct) + (G && G.fv === 1 ? 100 : 0); if (!top || v > top.v) top = { n, v, T: p.T }; }
    if (top) SHP[top.T] = top.n;
    for (const n of Object.keys(scPre)) { const p = scPre[n];
      if (cfg.best && SHP[p.T] !== n) continue;
      if (!p.done && now < p.T) { const S = liveScore(n, p.d), up = p.d > 0, low = S && S.pct < +cfg.scAl;
        out.push(`<div style="border:3px dashed #ffd84a;border-radius:12px;padding:8px;margin-bottom:8px;background:#2a2a10;text-align:center">
          <div style="font-size:15px;font-weight:900;color:#ffd84a">⏳ GET READY · wait for the final alert</div>${(G0 => G0 && G0.fv === 1 ? `<div style="font-weight:900;color:#ffd84a">⚡ GAP TO FILL ${up ? 'above' : 'below'}</div>` : '')(glTag(n, p.d))}
          <div style="font-size:22px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${up ? '▲ BUY' : '▼ SELL'} ${S ? S.pct + '%' : ''} <span class="pn" style="color:#e6f4f8;font-size:16px">${nice(n)}</span></div>
          <div style="font-size:24px;font-weight:900;color:#fff">ENTER AT ${hms(p.T)} <span style="color:#ffd84a">· in ${Math.max(0, Math.ceil(p.T - now))}s</span></div>
          <div class="m">final alert at ${hms(p.T - scS())}${isBg(n) ? ' · 🛰 scanned pair: open it in Quotex now' : ''}${low ? ' · <b style="color:#ff6b70">score now under your level</b>' : ''}</div></div>`); }
      else if (p.no && now < p.noAt + 8) out.push(`<div style="border:3px solid #7a8a93;border-radius:12px;padding:8px;margin-bottom:8px;background:#1d2529;text-align:center">
          <div style="font-size:22px;font-weight:900;color:#ffd84a">✖ NO TRADE</div>
          <div style="font-size:16px;font-weight:800;color:#e6f4f8">${p.d > 0 ? 'BUY' : 'SELL'} ${nice(n)} · do not enter ${hms(p.T)}</div><div class="m">${esc(p.no)}</div></div>`);
    }
    const x = scA;
    if (x && !x.skip && !x.nb && now < x.T + 10) { const up = x.d != null ? x.d > 0 : x.dir > 0, st = isStrong(x.pct), col = st ? STC : up ? '#2fd3a0' : '#ff6b70';
      out.push(`<div class="${now < x.T ? (st ? 'stp' : 'scg') : ''}" style="border:3px solid ${col};border-radius:12px;padding:8px;margin-bottom:8px;background:${st ? '#2a1640' : up ? '#0c3a2e' : '#3a1418'};text-align:center">
          ${st ? `<div style="font-size:18px;font-weight:900;color:${STC}">💎 STRONG ${up ? 'BUY' : 'SELL'}</div>` : ''}
          <div style="font-size:30px;font-weight:900;color:${col}">${up ? '▲ BUY' : '▼ SELL'} ${x.pct}%</div>
          <div style="font-size:16px;font-weight:800;color:#e6f4f8"><span class="pn">${nice(x.a)}</span> · 1m trade${x.pay ? ' · ' + x.pay + '%' : ''}</div>${x.gl && x.gl.fv === 1 ? `<div style="font-weight:900;color:#ffd84a">⚡ ULTRA · untested gap to fill ${up ? 'above' : 'below'}</div>` : ''}${x.pick ? `<div style="font-weight:800;color:#ffd84a">🎯 Best of ${x.of} this candle · ${esc(x.pick)}</div>` : ''}
          <div style="font-size:24px;font-weight:900;color:#fff">${now < x.T ? `ENTER AT ${hms(x.T)} <span style="color:#ffd84a">· in ${Math.max(0, Math.ceil(x.T - now))}s</span>` : `In the trade · entered ${hms(x.T)}`}</div></div>`); }
    return out.join('');
  }
  function drawSc() {
    if (!root) return; const el = $('sca'); if (!el) return; const now = qNow(); { const r = $('scr'); if (r) r.style.display = 'none'; }
    if (cfg.mode === 'score') { el.style.display = 'none'; return; }   // 2.20.2: Score mode uses the box above the score boxes
    if (!scA || now > scA.T + scA.exp + 20) { el.style.display = 'none'; return; }
    const x = scA, up = x.dir > 0, S = scoreOf(x.chk, x.gl);
    el.style.display = ''; el.style.borderColor = isStrong(x.pct) ? STC : up ? '#2fd3a0' : '#ff6b70';
    el.innerHTML = `${isStrong(x.pct) ? '<div style="font-size:16px;font-weight:900;color:' + STC + '">💎 STRONG SIGNAL</div>' : ''}<div class="m">📊 Score alert · a glance only, not a tested signal · tap to close</div><div style="font-size:24px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${x.pct}% ${up ? '▲ BUY' : '▼ SELL'} <span style="color:#e6f4f8;font-size:18px">${nice(x.a)}</span></div>` +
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
  // 2.29.0 FAIR VALUE GAP (FVG): three candles where the third does not overlap the first (gap = candle 1's high to
  // candle 3's low going up, candle 1's low to candle 3's high going down), from the last 120 1m candles, at least 0.1 ATR.
  // Untested = no candle since has traded into it. BUY: an untested gap ABOVE price within 3 ATR (price tends to go and
  // fill it); SELL: one BELOW. 1.5 ATR or closer = strong.
  function fvGaps(I, i) {
    const at = I.at[i] || I.at[i - 1], G = []; if (!at) return G;
    for (let j = Math.max(2, i - 120); j <= i; j++) {
      let lo = null, hi = null;
      if (I.l[j] > I.h[j - 2]) { lo = I.h[j - 2]; hi = I.l[j]; } else if (I.h[j] < I.l[j - 2]) { lo = I.h[j]; hi = I.l[j - 2]; }
      if (lo == null || hi - lo < 0.1 * at) continue;
      let t = -1; for (let m = j + 1; m <= i; m++) if (I.l[m] <= hi && I.h[m] >= lo) { t = m; break; }   // first candle that traded into it
      G.push({ j, lo, hi, t });
    }
    return G;
  }
  function glFV(a, i, I) {
    const at = I.at[i] || I.at[i - 1], c = I.c[i]; if (!at || i < 3) return { ok: false }; let J = { ok: false };
    for (const d of (FD ? [FD] : [1, -1])) { let best = null;
      for (const g of fvGaps(I, i)) { if (g.t >= 0) continue; const dist = d > 0 ? g.lo - c : c - g.hi; if (dist > 0 && dist <= 3 * at && (!best || dist < best.dist)) best = { dist, L: d > 0 ? g.lo : g.hi, g }; }
      if (best) { J = { d, ok: true, L: best.L, x: best.dist / at, sc: best.dist <= 1.5 * at ? 5 : 4 }; break; } }
    return J;
  }
  // the gap on the signal's side was just filled (in the last 5 candles, by a move that way) and no untested one is left
  function fvFilled(k, I, i, d) {
    const at = I.at[i] || I.at[i - 1]; if (!at) return false; const G = fvGaps(I, i), c = I.c[i];
    if (G.some(g => g.t < 0 && (d > 0 ? g.lo - c : c - g.hi) > 0 && (d > 0 ? g.lo - c : c - g.hi) <= 3 * at)) return false;
    return G.some(g => g.t >= i - 4 && (d > 0 ? I.c[g.t - 1] < g.lo || I.l[g.t - 1] < g.lo : I.c[g.t - 1] > g.hi || I.h[g.t - 1] > g.hi));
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
  const GL = [['rn', 'Round-number rejection', judgeRN], ['sw', 'Swing-level touch', glSW], ['rh', 'RSI hook', glRH], ['ep', 'EMA 20 pullback', glEP], ['pw', 'Long-wick pin bar', glPin], ['dr', 'Double rejection', judgeDR], ['en', 'Engulfing', glEng], ['fv', 'FVG to fill', glFV]];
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
              else if (g === 'fv') ln = 'untested gap ' + (d > 0 ? 'above' : 'below') + ' from ' + px(a, J.L) + ', ' + J.x.toFixed(1) + '× a normal candle away';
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
      dr = { d: h.d, L: h.L, on: !!h.strong, col: h.d < 0 ? G1 && R2 : R1 && G2, cs: (G1 ? 'green' : R1 ? 'red' : 'doji') + ' → ' + (G2 ? 'green' : R2 ? 'red' : 'doji') }; } }   // 2.20.17 colours: SELL green→red, BUY red→green
    glC = { k: key, v: { out, live, lr, dr } }; return glC.v;
  }
  function pinShape(c, d) { const rg = c.h - c.l, body = Math.abs(c.c - c.o), top = Math.max(c.o, c.c), bot = Math.min(c.o, c.c);
    const wick = d > 0 ? bot - c.l : c.h - top, other = d > 0 ? c.h - top : bot - c.l;
    return rg > 0 && wick >= 2 * body && wick >= 0.6 * rg && other <= 0.25 * rg; }
  // one clear line: chart patterns AGAINST your signal (or with it)
  function glWarn(gl, dir) {
    if (!gl) return '';
    const nm = g => ({ fv: 'FVG to fill', bb: 'Bollinger stretch', en: 'Engulfing', pw: 'Long-wick pin bar', dr: 'Double rejection', rn: 'Round-number rejection', bc: 'Big candle', sw: 'Swing-level touch', rh: 'RSI hook', ep: 'EMA 20 pullback', bk: 'Break of last candle' })[g], arrow = d => d > 0 ? '▲ BUY' : '▼ SELL';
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
    return (saved ? '' : miniChart(n)) + (G.lr ? `<div style="margin-top:4px;padding:4px 8px;border-radius:8px;border:2px solid ${STC};background:#2a1645;color:#e9d2ff;font-weight:800">💎 Level + round number: ${G.lr.d > 0 ? '▲ BUY' : '▼ SELL'} · earlier ${G.lr.d > 0 ? 'support' : 'resistance'} ${px(A[n], G.lr.S)} on round ${px(A[n], G.lr.L)} · info only</div>` : '') + `<div class="m" style="margin-top:4px"><b style="color:#e6f4f8">Chart glance</b> · ${G.at ? 'as at FINAL ' + hms(G.at) + ' · ' : ''}${G.live ? 'forming candle (' + (G.sec != null ? G.sec : Math.floor(qNow() % 60)) + 's)' : 'just-closed candle'} + the one before · info only</div>` + G.out.map(x => !x.hit ? `<div class="m">· ${x.nm}: none</div>` :
      `<div style="font-size:13px"><b class="${x.hit.d > 0 ? 'up' : 'dn'}">${x.hit.d > 0 ? '▲' : '▼'} ${x.nm}</b> ${x.hit.d > 0 ? 'BUY' : 'SELL'}${x.hit.strong ? ' · strong' : ''}${x.hit.ln ? ' · <span class="m">' + x.hit.ln + '</span>' : ''} · ${x.hit.live ? 'forming candle' : 'just-closed candle'}${dir ? (x.hit.d === dir ? ' · <span class="up">same as your signal</span>' : ' · <span class="dn">opposite to your signal</span>') : ''}</div>`).join('');
  }
  // what the glance says about one signal: patterns pointing the same way, and the opposite way (null = not enough candles)
  // 2.29.0: FVG is kept apart (fv: 1 gap to fill this way, -1 the other way, 0 none): it is not in the score or the glance stats
  function glTag(n, dir) { const G = glance(n); if (!G || G.wait != null) return null; const s = [], o = []; let fv = 0;
    for (const x of G.out) if (x.hit) { if (x.g === 'fv') fv = x.hit.d === dir ? 1 : -1; else (x.hit.d === dir ? s : o).push(x.g); } return G.lr ? { s, o, fv, lr: G.lr.d === dir ? 1 : -1 } : { s, o, fv }; }
  const GLN = { fv: 'FVG to fill', rn: 'Round number', sw: 'Swing-level touch', rh: 'RSI hook', pw: 'Long-wick pin bar', dr: 'Double rejection', en: 'Engulfing', ep: 'EMA 20 pullback', bk: 'Break of last candle (retired)', bb: 'Bollinger stretch (retired)', bc: 'Big candle (retired)' };
  const glGrp = gl => !gl ? 'un' : gl.s.length && !gl.o.length ? 'same' : gl.o.length && !gl.s.length ? 'opp' : gl.s.length ? 'mixed' : 'none';
  const glTxt = gl => !gl ? 'not enough 1m candles' : glGrp(gl) === 'none' ? 'no pattern' : [gl.s.length ? 'same way: ' + gl.s.map(g => GLN[g]).join(', ') : '', gl.o.length ? 'opposite: ' + gl.o.map(g => GLN[g]).join(', ') : ''].filter(Boolean).join(' · ');
  // results by what the glance said: same way / opposite / no pattern
  function glStats(L) { const d = L.filter(x => x.res === 'win' || x.res === 'loss'), f = g => { const e = d.filter(x => glGrp(x.gl) === g), w = e.filter(x => x.res === 'win').length; return { w, n: e.length }; };
    return { same: f('same'), opp: f('opp'), mixed: f('mixed'), none: f('none'), un: f('un') }; }
  // overall score (2.15.1, a glance only): your 5 checks (a skipped one does not count) + the support glance patterns (2.19.5: warn patterns add no points).
  // check passed = 1 point; pattern the same way = 1, no pattern = ½, pattern against = 0. As a % of the points possible.
  // 2.19.4 glance roles: a SUPPORT pattern counts in the score (same way 1, none ½, against 0); a WARN pattern adds no
  // points, it only warns (and vetoes, with the "Warn pattern against" filter on) when it points the other way
  const GLR0 = { rn: 's', sw: 's', rh: 's', ep: 's', pw: 'w', dr: 'w', en: 'w', fv: 'i' };   // 2.29.0: fv = info only, never in the score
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
        try { if (window.Notification && Notification.permission === 'granted') new Notification(`💎 STRONG ${S.pct}%: ${d > 0 ? 'BUY' : 'SELL'} ${nice(n)}`, { body: 'Score reached ' + S.pct + '% on the live candle. A glance only.', tag: 'otcsd-st' }); } catch (e) {} } }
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
    if (dir) { const S = saved !== undefined ? saved : liveScore(n, dir); return head + `<div style="display:flex;gap:6px;margin-top:4px">${box((dir > 0 ? '▲ BUY' : '▼ SELL') + (saved !== undefined ? ' · as at FINAL' : ''), S, true)}</div></div>`; }
    const U = liveScore(n, 1), D = liveScore(n, -1);
    // 2.19.9: the score stays live (decide at the last second); during a score alert on this pair its side also shows
    // the score the alert was sent at, with an arrow if the live score is now lower or higher
    const L = cfg.mode === 'score' && scA && scA.a === n && qNow() < scA.T + scA.exp ? scA : null;
    const lk = (d, lab, S) => L && L.dir === d ? box(lab + ' · live', S, false, `<div style="font-size:13px;font-weight:800;color:${scCol(L.pct)}">alert was ${L.pct}%${S && S.pct < L.pct ? ' · now lower ↓' : S && S.pct > L.pct ? ' · now higher ↑' : ''}</div>`) : box(lab, S);
    return head + `<div style="display:flex;gap:6px;margin-top:4px">${lk(1, 'if ▲ BUY', U)}${lk(-1, 'if ▼ SELL', D)}</div>${U || D ? '' : '<div class="m">Needs 52 ' + BTN() + ' candles.</div>'}</div>`;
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
    return `<table style="width:100%;border-collapse:collapse;margin-top:5px;font-size:12px"><tr class="m"><td style="text-align:left">Your 5 checks</td><td style="text-align:center;color:#2fd3a0">▲ BUY</td><td style="text-align:center;color:#ff6b70">▼ SELL</td></tr>` +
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
    const el = $('mano'), side = d => d > 0 ? '▲ BUY' : '▼ SELL';
    if (manNote) el.innerHTML = `<div class="mo wt">${esc(manNote)}</div>`;
    else if (!man || (man.a !== sel && !man.src)) el.innerHTML = `<div class="m">${LIVE() ? 'Live pair mode: open the pair from your Double Rejection Bot signal in Quotex (5m chart), then press UP or DOWN before the next 5m candle opens. Checked on 5m candles for a 5 min trade: 5m trend, 15m trend, RSI and MACD on 5m, plus the 5m chart glance.' : 'Open the signal\'s pair in Quotex (1m chart), then press UP or DOWN before the next 1m candle opens.'} It keeps checking and gives the FINAL GO / NO GO 5 s before the candle (with a beep). GO = your checks agree, NO GO = skip it.</div>`;
    else if (man.late) el.innerHTML = `<div class="mo no"><div class="big">LATE</div><div>${side(man.dir)} ${nice(man.a)}: under 3 s left before ${hms(man.T)}. Skip this candle.</div>${A[man.a] ? glWarn(glTag(man.a, man.dir), man.dir) : ''}</div>`;
    else {
      const r = man.r || { wait: true }, k = man.kind || 'wait', inT = Math.ceil(man.T - now), end = man.T + man.exp;
      const head = (man.frozen && k !== 'wait' ? 'FINAL: ' : '') + (k === 'ok' ? '✅ GO' : k === 'no' ? '✖ NO GO' + (man.low != null ? ` <span style="font-size:14px;font-weight:600">score ${man.low}% is under your ${FIN()}%</span>` : '') : '… CHECKING') + (!man.frozen && k !== 'wait' ? ` <span style="font-size:14px;font-weight:600">so far · final in ${Math.max(0, Math.ceil(man.T - FINAL_S - now))}s</span>` : '');
      const when = !man.frozen || now < man.T ? `enter at ${hms(man.T)} · in ${Math.max(0, inT)}s · ${tfn(man.exp)} trade` : man.res ? `${man.res === 'win' ? '✅ WIN' : man.res === 'loss' ? '❌ LOSS' : '➖ DRAW'} · ${px(A[man.a], man.en)} → ${px(A[man.a], man.ex)}` : `in the trade · ends ${hms(end)} · in ${Math.max(0, Math.ceil(end - now))}s · final answer was given 5 s before entry`;
      // 2.18.6: one big answer on top: TAKE ▲ CALL / TAKE ▼ PUT (green) or SKIP (grey, red edge), readable at a glance
      const up = man.dir > 0, dcol = up ? '#2fd3a0' : '#ff6b70', fin = man.frozen && k !== 'wait', nFail = r.C ? r.C.filter(c => !c.ok && !c.opt).length : 0;
      const ban = k === 'ok' ? `<div class="vb go"><div class="vt">${fin ? 'FINAL · ' : 'so far · '}GO</div><div class="vw">TAKE <span style="color:#04211b;background:#fff;border-radius:8px;padding:0 8px">${up ? '▲ BUY' : '▼ SELL'}</span></div><div class="vt">${nice(man.a)}${!man.frozen || now < man.T ? ` · enter ${hms(man.T)} · in ${Math.max(0, inT)}s` : ''}</div></div>`
        : k === 'no' ? `<div class="vb no"><div class="vt">${fin ? 'FINAL · ' : 'so far · '}NO GO</div><div class="vw">✖ SKIP</div><div class="vt">don't trade <span style="color:${dcol};font-weight:900">${up ? '▲ BUY' : '▼ SELL'}</span> ${nice(man.a)} · ${nFail} check${nFail === 1 ? '' : 's'} against</div></div>`
        : `<div class="vb wt"><div class="vt">checking…</div><div class="vw" style="color:${dcol}">${up ? '▲ BUY' : '▼ SELL'}</div><div class="vt">${nice(man.a)} · answer in ${Math.max(0, Math.ceil(man.T - FINAL_S - now))}s</div></div>`;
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
      el.innerHTML = `<div class="box"><div class="m">${custom === 'tp' ? '⚡ Trend pause · 15s candles' : `📊 Score alert ${x.pct}% · your level ${x.lvl}%`} · not a tested signal</div><div class="ad">${x.dir > 0 ? '▲ BUY' : '▼ SELL'}</div><div class="ap">${nice(x.a)}</div>` +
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
  .p.ph{left:0!important;width:100vw!important;max-width:100vw;border-radius:0 0 14px 14px;font-size:15px}
  .p.ph .top{grid-template-columns:1fr}.p.ph .rc{order:-1}.p.ph .rz{display:none}
  .p.ph .lc,.p.ph #bst{display:none}.p.ph.phm .lc,.p.ph.phm #bst{display:grid}
  .p.ph .b{max-height:78vh;padding:8px}.p.ph .h{flex-wrap:wrap;padding:8px}.p.ph .h b{flex:0 0 auto}
  .p.ph .cd .n{font-size:52px}.p.ph .pn{display:block;font-size:34px!important;font-weight:900;letter-spacing:1px;margin:2px 0}
  .phw{display:flex!important;gap:6px;align-items:center;font-size:13px;color:#e6f4f8}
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
      <div style="margin-top:8px;padding-top:8px;border-top:1px solid #1b4a5c"><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8">Score level (📊 Score mode)<select id="scAl" style="width:auto"><option value="0">Off</option><option value="75">75% and up</option><option value="80">80% and up</option><option value="85">85% and up</option><option value="90">90% and up</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Final alert<select id="scS" style="width:auto"><option value="10">10 s before the candle</option><option value="7">7 s before</option><option value="5">5 s before</option><option value="0">At candle close (Score + Manual)</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Final Buy / Sell level (Manual + Score)<select id="finLv" style="width:auto"><option value="75">75%</option><option value="80">80%</option><option value="85">85%</option><option value="90">90%</option><option value="94">94%</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Strong level 💎<select id="stLv" style="width:auto"><option value="90">90%</option><option value="92">92%</option><option value="94">94%</option><option value="96">96%</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">🔶 Live Buy / Sell level<select id="lsLv" style="width:auto"><option value="60">60%</option><option value="65">65%</option><option value="70">70%</option><option value="75">75% (all checks pass)</option><option value="80">80%</option><option value="85">85%</option><option value="90">90%</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">🔶 Live GET READY<select id="lsRdy" style="width:auto"><option value="30">30 s before the close</option><option value="20">20 s before</option><option value="15">15 s before</option><option value="10">10 s before</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px"><input type="checkbox" id="vc" style="width:auto"> 🔊 Voice call (male): "Buy" / "Sell" at your final level, "Buy strong" at your strong level, else "Skip". Manual: GO needs the checks and your final level. Live: the bot and the Desk must both say GO</label><div class="m">At candle close: the final call comes the moment the candle before your trade closes, read on that closed candle. Enter at once and use Quotex's <b>time</b> setting (expiry at the end of that candle), not the 1:00 duration. Manual mode then also answers at the close (otherwise 5 s before). <select id="vsel" style="width:auto;max-width:190px"><option value="">🔊 Built-in Desk voice</option></select> <button id="vct" style="width:auto;padding:2px 8px">Test voice</button> <span id="vcs"></span></div>
      <div class="m" id="scst"></div><div class="m" id="tmst" style="margin-top:4px"></div><div style="margin-top:8px;padding-top:6px;border-top:1px solid #1b4a5c"><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8"><input id="scan" type="checkbox" style="width:auto">🛰 Scan forex OTC pairs (asks Quotex for each pair's prices, like clicking it)</label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Pairs to scan (highest payout first)<select id="scmx" style="width:auto"><option value="5">5</option><option value="10">10</option><option value="15">15</option><option value="20">20</option><option value="30">30</option></select></label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px"><input id="best" type="checkbox" style="width:auto">🎯 One best signal at a time (all pairs)</label><label style="display:flex;gap:6px;align-items:center;font-size:13px;color:#e6f4f8;margin-top:4px">Break after each trade<select id="brk" style="width:auto"><option value="0">No break</option><option value="1">1 candle</option><option value="2">2 candles</option><option value="3">3 candles</option><option value="5">5 candles</option></select></label><div class="m" id="scnst"></div></div><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="m" style="width:100%">Glance roles (tap to switch · Support counts in the score, Warn only warns):</span><span id="glroles" style="display:contents"></span><span class="m" style="width:100%;margin-top:4px">Bad-signal filters:</span><button data-scf="ga"></button><button data-scf="pa"></button></div><div class="m" id="scfr" style="white-space:pre-line"></div></div>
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
  // 2.28.0 phone: a touch phone (shorter screen side under 600 px) gets a full-width compact panel and keeps the screen on.
  // Laptops and Chromebooks (short side 600+ px) keep the normal panel, even in a narrow window.
  const PHONE = (() => { try { return (matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPod/i.test(navigator.userAgent)) && Math.min(screen.width, screen.height) < 600; } catch (e) { return false; } })();
  let WL = null;
  async function wakeOn() {
    if (!PHONE || cfg.wake === false || WL || document.visibilityState !== 'visible') return;
    try { WL = await navigator.wakeLock.request('screen'); WL.addEventListener('release', () => { WL = null; wakeTxt(); }); } catch (e) { WL = null; }
    wakeTxt();
  }
  function wakeOff() { try { WL && WL.release(); } catch (e) {} WL = null; wakeTxt(); }
  function wakeTxt() { const el = $ && root && $('wkst'); if (!el) return; el.textContent = cfg.wake === false ? 'off' : !('wakeLock' in navigator) ? 'this browser cannot keep the screen on: set the phone\'s screen timeout to the longest' : WL ? '✅ screen stays on' : 'waiting: tap the page once'; }
  if (PHONE) { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wakeOn(); }); addEventListener('pointerdown', () => wakeOn(), true); }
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
    if (!cfg.wide) { cfg.wide = 1; cfg.x = null; cfg.y = 10; put('cfg2', cfg); }
    if (PHONE) { $('cd').after($('card'), $('rcard')); p.classList.add('ph'); const k = document.createElement('label'); k.className = 'phw'; k.innerHTML = '<input id="wk" type="checkbox" style="width:auto"> 📱 Keep the screen on (phone) · <span id="wkst"></span>'; $('morb').prepend(k); $('wk').checked = cfg.wake !== false; $('wk').addEventListener('change', () => { cfg.wake = $('wk').checked; put('cfg2', cfg); cfg.wake ? wakeOn() : wakeOff(); }); wakeTxt(); wakeOn(); }   // 2.15: wider panel, back to the right corner once
    p.style.left = (cfg.x == null ? Math.max(8, innerWidth - Math.min(680, innerWidth - 16) - 10) : Math.min(cfg.x, innerWidth - 60)) + 'px';
    p.style.top = Math.min(cfg.y, innerHeight - 50) + 'px';
    $('b').style.display = cfg.min ? 'none' : '';
    // resize from the bottom-right corner (2.15.1); double-click the corner for the normal size
    const rz = document.createElement('div'); rz.className = 'rz'; rz.textContent = '⤡'; rz.title = 'Drag to make the panel bigger or smaller · double-click: normal size'; p.appendChild(rz);
    const fit = () => { if (PHONE) { p.style.left = '0px'; p.style.width = ''; $('b').style.maxHeight = ''; $('b').style.height = ''; return; } const w = cfg.pw ? Math.max(380, Math.min(cfg.pw, innerWidth - 16)) : null; p.style.width = w ? w + 'px' : ''; p.classList.toggle('one', (w || 680) < 560);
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
    $('h').addEventListener('pointermove', e => { if (!drag) return; if (!PHONE) cfg.x = Math.max(0, Math.min(innerWidth - 60, e.clientX - drag.dx)); cfg.y = Math.max(0, Math.min(innerHeight - 40, e.clientY - drag.dy)); if (!PHONE) p.style.left = cfg.x + 'px'; p.style.top = cfg.y + 'px'; });
    $('h').addEventListener('pointerup', () => { drag = null; put('cfg2', cfg); });
    const drawMor = () => { p.classList.toggle('phm', !!cfg.more); $('morb').style.display = cfg.more ? 'grid' : 'none'; $('mor').textContent = cfg.more ? '▲ Hide results, pairs and settings' : '▼ Show results, pairs and settings'; };
    $('mor').addEventListener('click', () => { cfg.more = !cfg.more; put('cfg2', cfg); drawMor(); }); drawMor();
    const drawScf = () => { for (const b of root.querySelectorAll('[data-scf]')) { const on = scOn(b.dataset.scf); b.textContent = (on ? '✅ ' : '◻ ') + SCF[b.dataset.scf]; b.style.opacity = on ? 1 : .7; } const r = $('scfr'); if (r) { const t = scFRep(); r.textContent = t ? 'Measured on this setup\'s alerts:\n' + t : 'Off = warn only (⚠ in the message). On = no alert, still measured. Each filter\'s record shows in /glance.'; } };
    const drawRoles = () => { const el = $('glroles'); if (el) el.innerHTML = GL.filter(x => x[0] !== 'fv').map(([g]) => `<button data-glr="${g}">${glRole(g) === 's' ? '👍 Support' : '⚠ Warn'} · ${esc(GLN[g])}</button>`).join(''); };
    drawRoles(); $('glroles').addEventListener('click', e => { const b = e.target.closest('[data-glr]'); if (!b) return; const g = b.dataset.glr; cfg.glRole = Object.assign({}, GLR0, cfg.glRole || {}, { [g]: glRole(g) === 's' ? 'w' : 's' }); put('cfg2', cfg); drawRoles(); drawScf(); render(); });
    for (const b of root.querySelectorAll('[data-scf]')) b.addEventListener('click', () => { cfg.scF = Object.assign({}, cfg.scF || {}, { [b.dataset.scf]: !scOn(b.dataset.scf) }); put('cfg2', cfg); drawScf(); });
    drawScf(); setInterval(drawScf, 15000);
    for (const [id, k, d] of [['finLv', 'finLv', 85], ['stLv', 'stLv', 94], ['lsRdy', 'lsRdy', 30], ['lsLv', 'lsLv', 75]]) { $(id).value = String(+cfg[k] || d); $(id).addEventListener('change', () => { cfg[k] = +$(id).value; if (k === 'stLv') STRONG = cfg.stLv; put('cfg2', cfg); render(); }); }
    $('scS').value = String(scS()); $('scS').addEventListener('change', () => { cfg.scS = +$('scS').value; put('cfg2', cfg); });
    $('vc').checked = cfg.voice !== false; $('vc').addEventListener('change', () => { cfg.voice = $('vc').checked; put('cfg2', cfg); if (cfg.voice) say('Voice on'); });
    $('vct').addEventListener('click', e => { e.preventDefault(); const n = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices().length : 0; vNote(n ? 'Testing… (' + n + ' voices found)' : 'Testing… (voices still loading)'); SAY.bad = []; say('Euro Dollar, buy strong', 0, true); });
    const vFill = () => { const el = $('vsel'); if (!el) return; const V = enVoices(), h = '<option value="">🔊 Built-in Desk voice</option><option value="auto">Chrome voice: Auto (male)</option>' + V.map(v => `<option value="${esc(v.name)}">${v.localService ? '💻 ' : '🌐 '}${esc(v.name)}</option>`).join(''); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } el.value = cfg.vSrc === 'auto' || V.some(v => v.name === cfg.vSrc) ? cfg.vSrc : ''; };
    vFill(); setTimeout(vFill, 1500); try { speechSynthesis.addEventListener('voiceschanged', vFill); } catch (e) {}
    $('vsel').addEventListener('change', () => { cfg.vSrc = $('vsel').value; put('cfg2', cfg); SAY.bad = []; SAY.ok = null; say('Euro Dollar, sell', 0, true); });
    $('scAl').value = String(+cfg.scAl || 0); $('scAl').addEventListener('change', () => { cfg.scAl = +$('scAl').value; put('cfg2', cfg); drawGlp(); });
    $('sca').addEventListener('click', () => { scA = null; drawSc(); });
    $('scan').checked = !!cfg.scan; $('scmx').value = String(cfg.scanMax || 10); $('best').checked = cfg.best !== false; $('brk').value = String(cfg.brk ?? 2);
    $('scan').addEventListener('change', () => { cfg.scan = $('scan').checked; put('cfg2', cfg); if (!cfg.scan) scanStop(); });
    $('scmx').addEventListener('change', () => { cfg.scanMax = +$('scmx').value; put('cfg2', cfg); });
    $('best').addEventListener('change', () => { cfg.best = $('best').checked; put('cfg2', cfg); });
    $('brk').addEventListener('change', () => { cfg.brk = +$('brk').value; put('cfg2', cfg); });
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
    const out = [['entry_time_local', 'source', 'pair', 'direction', 'trade_s', 'check', 'glance', 'glance_same_way', 'glance_opposite', 'score_pct', 'payout', 'result', 'channel_claimed']].concat(rows.map(x => [new Date(x.T * 1000).toLocaleString(), x.src, x.a, x.dir > 0 ? 'BUY' : 'SELL', x.exp, x.chk,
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
    { const el = $('scnst'); if (el) { const t = scanTxt(); if (el.textContent !== t) el.textContent = t; } }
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
