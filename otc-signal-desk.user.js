// ==UserScript==
// @name         OTC Signal Desk
// @namespace    otc-signal-desk
// @version      2.27.1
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
  const VCL = {"aussie canadian":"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","aussie dollar":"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","aussie kiwi":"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","aussie swiss":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAJAAAEaAAEREYGBgfHx8mJiYsLDMzMzo6OkFBQUhITk5OVVVVXFxcY2NjampxcXF3d3d+fn6FhYyMjJOTk5mZmaCgoKenrq6utbW1u7u7wsLJycnQ0NDX19fd3d3k5Ovr6/Ly8vn5+f//AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQD4gAAAAAAABGgg6l9XAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAYCALBd0EYApGAqFJLg/Lg+is+oHz5QEATB8HwfD/WDgIOiAHwfB8HwICAISAPg+D71g+D4Pg+CAIHCn/1h/+sHw+CAIf/Lg+D4P//EAIAgCYPg+D4PggCAIBhIPg+Hw+CAIAgGKwfD6qiQCoVewvIASYr//NUxAoagabEC494AMv7GP48Ccwi4XVDUOFVF2oHy9AU1yKIHAJuLeVytLmDZCBqRDRFVWb6TY4bPGVkC7m2tkGW0GG/0zwpous2zrEL1xVzhLy71Mr3tWGVQwX1o2PBg7lg3n//uwuOwdxH6WYYsBquaUTVg0bg//NUxAsZ6ZbaN89YArSEfHSuedyrQ5uJ0bwRuV4rTdC8R8/sigJFGOcNx3qIPMrc5tfpfy1jKlVlv3W2uLbxDns73WyIhNaWbpZDGmL13vZ1GAuPb+p8V0/3O6kABQqkxU/CBMy6nu68raIEZWZaaTIQyqr2CgCd//NUxA4ZUYrSNnoHIiUj/CHJTdOdpCEfnszYFet0ciiAaglDrNDeHm4PNa2CNpsHJBn7J+wN36g1+Nf2pIXDN+H1z8kTwoHPt/WdDoeiDc6br0Pq/+msRREH4Sb5XX/vcH3+uxXABxMSa3Q/wZUiRe/u24qwc/V1//NUxBMa0569RsILMusOHL/3qHQxbv9wdFEEuxAmFqZYCzNx6fZQKhDD95yTKj9hRHWiq9mm/uIJn1R5/tNVij/tUU5Ee//3quLnVWQ5BhJAPfUQb/////rb1qvRb/Xf+b+v/8UVoBAVjsJ7S5UpCAzlnvuVYmSD//NUxBIaOYK15sPG7O577SssTz38xAIwMmle8RfVhg6hyMLcaCPjuTqMuyb6/tCf73rOmF3Ugg5mtVShszC5fStfkLY1UFUFAURKebggQCDydb5R3/6PBr7f//9qGCDJFDgRIJQDASxuu/SI1Vr2lIhISreuoGRV//NUxBQbgZrSvnpGULlReCRr7ypY1+rGP/ZjypBWphQwFlSLqqZhc+ZKVPVRjoYGUbznT/L/oMSCpYKk1oQPLvpEruo4LvciFnXlCbQeDCCjoYagQEy9pw4QOTkewmz/LoZIA+lNC7qwlABg6Szbj2qEx1HY45/n//NUxBEZE/a4AFBNPH38T5fll///IT//y67+fzqZ/Rc/02H8j0JKZGRp6LZZpf5r7M7WZaJJ23cq8OIkiItsgmpaqMwgitLNPNWpoeiBf/w5SDPWUomegTAhxbJmMLpCKs1tdf9LRKAcwt4Bh39bJlGfsi8vrfKQ//NUxBcWu8bGXDBHXdychvN687WbnjsRGNlwaL/kHq///myjd88iYP///dfH9L8vL//3X+zerXOFurjsXnFFXLN0Y2dkbIGbAIhBWFrswAolsf+hmcL9raANCZtHug4PCQGohDpQaHYYPBo8PEN8e7XefP//zvVE//NUxCcW2oMKfkBHpwuLkB4OJHuKXKuXp8anuLsiCWAZRF8lmTjJdPv/Jb7/9MhZIHNHBDSu8Bhhh4UQGWIDqzUqJjSm5tS7buS0sDD2Ghp8CiKOLFi6j+y6rcn5l+KuWMgg5Frpy6Ol7vJl9LQ2E60KTbUIjCQz//NUxDYW8UK6KNDY0AMRXWNtv3oysPNJN/0CTMPd1dU8LIZWPBUFWso/9P///02kZ35uyh4cvoFzByWyqS1Gfm2oa2mvVWBojJrSfHko3mxl/ZBZtTZA01Ip4a9IZf//jrUlBQoNAtENhYMKOYOwrRlZlb/+8spp//NUxEUXUcLGVsIEnEhjCLDU6EpxH//V///9bKH+RpZpSkViSqqiCLS2AdMApNSQXUTfDoJysMcWAy8EHyD5mSWs5ZnCdlmIFcQOqlFt6akRR7//NrL+WoeaCBwkUOWiXIPNPQWPDn+VaSFHhoGlGkwg0Q1FXmf///NUxFIXiSq6VsDM0Oj/////0KQZaH1mTFWAgO26AwtArnbNcZGr2zbm07V64RTm8BGABJdiV9E6K1UQkieTWhDmZmVhRlKz35nZ1Xv//////+nIp6EI+gQGYQohXABAnFRofB8oJHT5AH4IAMPYYLuetP///SpA//NUxF4XGlbGVsIEbCaIZQ4wOjxWUOmPdHV1O1FV6t//flqpGEkCYeERo7k/+nK//9aVkyN1SiNLft53/tn3Dfp3L+n8vdC+BrCE5yyePRkOxV68Qm7d7L291z37nsQPJKNTPtn1sip6Kd1fafbf6/tdWV2xCojB//NUxGwbq97BjCmF6cfoZcvbbb07ACiTDMDJ0MGcVTy/MSUOlot4pQzn//dWMTOH1taZf2fv/O9+/+l97UmRiEIeSxzM/SY5XohFs6qR5Tddu07wXZ0+Rsjp0ZdG9iHkOdVDq4ictjuHFgdKiLiad4pd/2MFoM0F//NUxGgW6/LWXBgFpIjQmxtpHpWBEwspKbIEZNBs2PX/ju4oWBRMTrAziJBx0QmiQIiWKiiYKm/w9R+nl31Chgspika49cfaNaEH6l1PpFyFzipMwSF2i7RbTOtFix0R1bbJZK25GsVfCc/ZfxdW6eyNhSgcnZ9F//NUxHcXyMbbHBmGDERJfPyLQ3b9GSnRCCaZ8aU5PbxzEBMjGENMhdDkU5N2f8sjTqExerIKB9ehKHLdllMpiqhWmK7GMxBoCJGZ7c/a7/////9ioKTakKkAfMaDgGtgrAO1HZxwpHBLWpurXEpZEscRE4JiGPqA//NUxIIXaibiWmGKfnzO1r9rKsMulOA12yVvWOezVSn///3sMmFFXctbDs6GmZEsmSIkyxKzEQFookv5aS///rRocIgKWQQqRJEm6pIHOT+Oc2CogOTUmp4NUAwBtEDG4CAY+zRYHYlm71hQbhqAi4oVRR6qrKTM//NUxI8XkY6+XEMHBHOVYiozkLBoQmwK9u9L23mAyUiL9Js20sokWQo9Ku8iz+sJu/////hfSlN7JuX9S8MVvh4LR7aEAQAzqSMyjRpdYdQxGUzXBIWHZcjwaUBhbkwiD7GC7hlpjV4ECQGQ4wBHxiFFGmuQbFrc//NUxJsWuQKllsMGbsQ5SV7NPbtOE9dCLlPlIjwQgCDAGLJp3kb2j5nvXK/7by06INEMQDEh8+D4gFgg72f//////8vtMhgWpIgmgAApakIFesXajdAxMglVCtQBSRSdZ9AsQtDDs6Ww4EKYmJgcXJ7dEqVxhJ4W//NUxKsfeZaEAN5MeOBln4VQV47xJgEA43zCGGnWNHo1GEHbLtka8nUmjiA70YjIgIWZeyvbcsncItyf6bnCZd6orQChC/di+e5n/3YdiKWQttH1kD7Jhn//6qQ0F2sdLm0iD////QodglFSAY914qViBQgaFOTI//NUxJgiOgK1lsPSslsNMxUQTAtusv2aWtqXxu+t7tm+M97aMxOT6aymJaPpDSRE0OaOc5ehUhxZiDCQs4hDR6lJR2jtf6n/ZlQwgpxZ//2o41FGoBikESHIp/////T+MJqcTQbdavKqHDEKkAWgK36wgAEwfkLm//NUxHobavq8tnoLZxUd61K89gUndlZvBKMFdRaXiR0OCiukzPAhg8z6+iSqhgFRDIorVNnSyI9bVYKCI4KxzIyf+b6LdToVRZ0xQ0+zyyjQMs6kFSgMDw0fQp9P//pqkKQWlYJ1jknEcQyh8ApD8hQlUKC8rQy+//NUxHcXkjbRlgsEFp7WeWmssXpP1UmyzNSY7e+LBoz/qrGc6x/1LNyzPp3h0v+aqTQVUZyKohT83+171O7LR39BlAA2UE5D8X1qXPf////7Vl5gEmWCrXeKmCwmYqCzTYzsq3DkqjYrEsPU1Bgggo1d83/W+61W//NUxIMXcka89mDFGt6fKyrOgeIZD/PWfJlobztRJcFJP5Uwog2zRDYVOkO92kupeEHSBNH/c0TAVv/4g0pFC565+uoynZ0xxhZVRdue51k1GJ6mCnKY7rc793NroiGOV0MrXKvS7/3FRDU/r9l9GsromhLLb9T+//NUxJAW0S6kNsMMTPlPne/OdznIRj6KfQin2oTas7tQjaMrwjAYHP3kGXQcTJrOIcQtrnJYEWFDUsKAlKj3MUh3aUzzoQzkSdqrZb/zXavor2d9f1pelEc+HH/MrzvIu5MZGFy4u1eTMu9prTHRwZxZIka76VS5//NUxJ8W8vKkKnmEMKVs90yYhV1DkhRPGzFswTeE3u2tsbVWlE4yMT0zx1vpG1tW1bCkbHty+MqFvz/VdG5xdxX8dktRvUcBjj0VlH97x4eYntvEX580u3+KLGZbyywolJqqh4Z42+21CBTi0JgzJosjm+sPCMTM//NUxK4mI+qtjBDfqVdUhZ8Mu/SuZPTH+2m829o+LplL///n/3L///+eRtI8AppZZS58yGbKSu/tQ8+8+6jZU7UiHWlXPYrCpToOkszrTUWq/ruhbh16aRtBOWLNTp/aR5KR242phmtoiH37fAMiDUZU5nyYyzWS//NUxIAbK/LS/hhNdbmjBkD4q4nVkV1kh2Grkf6nPrZlTzZiPhMlqqG//9evP8pS96ppedb6Kyohyey99LN9HSrP/f7fv+lS3SjOjAnAj4xjTh3nXM6LkpqYqHh4Xe2SDKYpAlKeYhSDET6q7zrnaVZt6UycyHqF//NUxH4Xe0bPHDDEvM7LrXHUwQnVCMNTx+OBes6sWaIMECYubHA+FTjhZ9HTIVdy2JfayuKtgMn6+hwBP49ykHVXxZrTIqiPOgHFlmKYiFh3h3vtkpQCFIE89kzH06MPmkjsIbVEXY4sE7IzK9mUg0SRR7JKtUYY//NUxIsX8M7PHDDHAIQqNlWqkqVFdF6vX6sQ7G1cpJf9v+l9d6OXWh0dnBmDOa22uEoq5a7f8Nfq/zyjX0hyTEk7ac2qU7oAAijLYX04f4gfyhPyFYB4NIsSS3gbwPDwPoHh+i3DMDIsLgJTqpCQ6EnFIMkIOkki//NUxJYXMlbPHUYQAJj8QYanh5k1OiRcmD8mRR3NH0tPEC2kovFNQ6tpqdmzj0z//qkIO4hR2H2S+CpQdw/Hmpf/P+3VSJBIEMsHSNZ0k21VY8Ump1E41v///Go96JUoTh3+nLDiDzVnO5ysX/H/////5aikqqd3//NUxKQqw1qSU49YAEpCQsDPf+oQCkIQmYUIUQmYUQoheQpjP/QwEaFAXKJCQdEpUFToiPA0e+s6JZ4rKhpR7iXSs70FTpb+VOljwiPfyuDSg7+WUHf/Ue/rOlZMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqq//NUxGQR8MHYD8EQAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxIcAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxJQAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq","aussie yen":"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ql5cckcoZJn3kFHS2zVVL+F/qGPYVGKmhNrfyNc9QYsIVlf/fR////1Hv5XmIlrDSgh4BULtc+0+//NUxMQXGZasrHpG0K04i8yEjBxOaFr6nSoKMNssuVfK4iini4qZVhLXdrlBqGqr02eNvNl64nG7a2c7258Um3zv+OOi75wsUUDKlPazh7/W7O3qJkFA45RkFRY4Mb//7yj+L6YIdClE7JMc2kPGLhU+oepZADXJ//NUxNIXme6gVnmGzGu7I8KQknADSAnPXhFYQLEx77f3MWWncRHxjJ+7UHGviJ03eMZSHHkhq/dv6e2iogoMKzR5ZyuPFwWADDjCYcjVKf/pgppsFKAu9yg2IhdIxBB3/8ID9R7eukbSla52SUtugpBDNB87KX+C//NUxN4X8TKk/sJMcgl5KWHVgX4iMRhVjAwQhAUvX3f/+81FHhAu4ny4OoGEhQ8NGInItmhjhE00L4X+n1/QX10Di8YTvPRojDIQBdvRVcchgnSrEzP9/rJHEnxBL2xA8hZbb6FxwQdVIFigkxpcVDDAhRJjfKaZ//NUxOkbIdKg/sGKnrtqV0sZv03Y6/kTrPBf7fxQ4qY0JTj4Ko0MDweBMPBcpx4wnqUaTm5/rt7bGB0KiiCKOMVLzE43c+32apIOYOnTR0u4EnkN/7fo///9kvSWDsLB0dbqzj8a9QuQkFjkibkiYtscckkbAARS//NUxOcbCbKllsmGljl0CgakP8gVJQQqAkLlkHGKaw81jc0k1JLEsicGZdxg+Qqpq3sqeHkq/Lfv7MK4YS8OV9Kpx45///hz0zkU2tP++j0qeWO3duEO/WmatmVX4GDmzrwO1GJbmz6pX13Lesu47bq3W0/dykyt//NUxOUawaaQN1lAAM1uQs5hqpyMv9LuZZb1/d7np6MzdDh3f8xqRKN3JFLLFftqkl93FAK2fHv+QGljIsYBwOIItaqvxjgZqFAVYCJhR4FXFXA0878GpU6CpYOiV4Kyx4GgKCpbzvlniVx7oWd9Z0t8FVB1fv9b//NUxOUrakKiX5nAAoRfTf6jxXqeIviKd9R4rUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxKIRaFW8JcMYAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","buy":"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","buy strong":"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xOgs8/K2P09IA8M/453VXlo30XakM/B0wXpuEgFuZxxOle9oP2kduw3AXDGhISumFIR4dY2qKlsx845pHe9gs0d5WVnjxdYz5PRw9rWxAYSxFwxH3qW+4DlFxTP/8He38CfG//71ezJ59Aice6bBEk6LtWdG//NUxJ8rImaJvZl4APrNIKdFfp+ucYuxnUIVDNh3wByXbD9QEBVVAm6qqqt1VVVVm/VVVmZozMxezBgICAl2ZmZm////+qqszM3xv//ihQEFcqCoKgqCwd8RHqwVBVQNHeJgaBp+DT6wVDXxKdqBoGtQNBUFTv+I//NUxF0XoZqCP8MYAIGlTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxGkAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","dollar canadian":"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","dollar peso":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAJQAAEhgAEREXFxceHh4lJSsrKzIyMjk5Pz8/RkZGTExMU1NaWlpgYGBnZ25ubnR0dHt7gYGBiIiIj4+PlZWcnJyjo6OpqbCwsLe3t729xMTEysrK0dHR2Nje3t7l5eXs7PLy8vn5+f//AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDSQAAAAAAABIYzmqw6gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAVomKkw0EQAOAhGMY3gAMYxjG8YxjGN+c5znep/5CEIQmpCEb5G/+QhCfkIQhznO/85zvQ5z5zn0IEEEnAwAAACTnO/1Od+hAgAIOLB8/8Rv9YPh/4IcRh/5QMf8Bh9YzEKza5JWrY3CUJRVViXQ+NMTIr//NUxBQbYWL6XY9IAlCFW6iJJed6c7F0iYExWiICS0OLY7M2SC3XmiMB96bT6hmbZmLrtzrhZbsf0xr7zZ4rL1/zDQZKtk4QQmqh+hBxqnKET9n9QJHQ8bcUku2j/CB9TTjb+e/+lcDDGghQA461tsRgDAtL9MSi//NUxBEaMTbBr9h4AJc70PX3QTpy/KOlywcCDozQJlyVvk5xS9ZjshPIt+wF0SsHNWxVzV+Yf+s7h5vfyYh5+vfdrRsH1og8ZzggEJgHl6NJgPgIQiG9/Le8diX////3fo+mSFXDLgGkCvfJ5ztrlZJpoUBV/a25//NUxBMbaZ7KVsMHBI1+MUrxSPvfrpCv7O5VEO5bFyIYtIFjXx/r8gdEuz3pVnTmMX1SyKMW7Xp46EP2SdXzyP+edY0RcTjCrqlyQFq6IiZR/o2bug4o+91amr4oybtd6+gqNmwoOHqAiAMxcLVah1guqjnM9uii//NUxBAbAZa17oYGPCK4xtzSaVeV9rOkisXEeSXt1BKFgWDx7FOVhU3F9U01FgAQokKcL6nWFKaYUSx/Y+kxRB3M5yMsKuZaqTK4QWZ8aS9wLK6kF7XgBW+e6k/T2CA68H1I/Zmc56Uo4CYAN0rnM0Wg/AkQIOfX//NUxA8Z8ZrCNnjFKND6BG0vnyF+CMKDW+tg9ke+wolccSsp4TEy2x4BOIveoXsRoSqoKkqq35HKVHGITVP/AXAyjAmZ9GnK30JKHFHkh/Z/6tyrTcVU0SRBGKdCZ47fnRKp+7BilAAAk2hAdRlFXxjbdEfwGaL4//NUxBIbElKyXsPK7GrtAMQpsany8LwcmcrbmEqiy22FQI4T0KkOzMGlal5+4kz4fT75zo7nPO8QXoT6GUd/7jOlBX6fEtVKw5/T/9P/q3zqyKpRjJQImp///K0t2vyuv9/xCtYNACqUEAFSVIpRFKjUNOIWGgHj//NUxBAaYnrOXn4FCl/nCSKT/e4RC4/38JOmMa8MwwxdR5LrwOgwSVz+8JYnXP593HIXLOXrmJxfqV/V/OUDf/z/o2Ryen7kf///nBhFOwIOAmcCKFGs44BUaT//Y3//7uIAhHwG+qwAASrEAqADFxW0FaBB4/0p//NUxBEX4gbKXnlHaMQ8xf64MMcU/8jAoa7/xVintv1P8yVAysTIVAq4kmmN8lXkVWTQgJV0Yhn/8gs/nbnT7qVhAYAK/kpfFOxEIPSRAgUMz////////6tTGJrgCEkdmgASxSF8jLBffVWMGeVhk6hQwAs9QYAx//NUxBwWUP7KNnoYkNr0MD5pd2KOcs/Kh2Oo+k8Sy8IJZPTgCAPiWFIk3yrT2fzTNkAnDZkXIq/GAE4IgMIT3////////2srxGNqwEgC3JgE921ZJ+RgdT2O/NFiZ3FshtqGuWBJkZ9P5/qc7UWRmfWiSWzRYBCW//NUxC0Xge7BfnmEtqfOVkf/L9r0MxqPVpjARwEEKKAgT7+rUlQBQoUSGhg7PAX/3oJKBpdn////+p8Gn+kwVP/+GNyuDG/ACZwHqwUbgtaVWU5h2M1Lb81YlPy3GtbpdZQ38NdLTLQszT0xIqb+v1tarz+m+q31//NUxDoX+daAX1lAAFr1O3DTN7axKlL8XP8/xIgAucWB2HS4wRFQCaUqyYVyif/////TxeKOu2b8mt8YjUtkAGeTRy3/l25V0sLnBFQ9/6mYmiIDLln6SCC0xHA+QxCBzIgb9NTGmH8DfA1eIIify5/e6ewsgzGU//NUxEUnbCKIAZiQABDzEZsh//tv46DUbBByKE0TpPiU//7NvtaXjMaJEhOg1ByRkzcihAx2///v9vtJIZgyKZbLZODnkFHGTBJk2T5Nm///////+XxkCbNi8QRNigRA0M1Fc0L6FDXAawdCBCQDwalZCtMqhjky//NUxBIXMZ6xhclAAOvI44Urvm/D2Khoi+E1mulyoOFji2UQAggRIGDzz5furYik+q9+X6nnf/92csXPGCiWW9ttQYP3UW9P8JmDdrb/0N2G/2U2roVYVoIbBIAQOrtYfpknFj67DmTFWnLpkx/MN7vrqW1xU11x//NUxCAYYhKsAFsNRPhbHIEjFozHBacL1y/GwLgYSu3lRgE4+fU5qnx5hpg1qJAo8jV7Fb/u/M9fEise6OectEXQsRzH/6HV///+w1R+6kTCQU/qDL2FsVOVhUaGgsGNBgqBrE4BUndsEDcKrLmy4fMlMdjVntt///NUxCkXqjLO9sDEdFWikQXKnRVOEIcjqlEKS2v7O9CzkPr/9dKu2YxjL4MBhEuhttAtuzZdweC2aScmP///yaZg1SMZP/QpVI7/nbKJIaUMcKClZbezFJHEn8RGyi4bAwa+cQQlul5ahBJnoIFai/OTkrdBaMu8//NUxDUXearONsJEqrOnXlQAM7MmtzGqwwpyICCagnnostZOgSz5UJuWdWd//v//y+n+/+8wpo1f1L4BhM7cuoEGAuEq1fjPSEU6889NKLWutBkTXU0oBap2FZdR+zm0bqnUkbtffyYnVYVDwn2NnSRzRIYYapd1//NUxEIXUS66RsKStJt4rs38eEpEY4b/+z////2eUUfBYJlVtNiNp6qiDSa2QXK0lh7P9kPB1ohWwSA3B/DFfHwms621k0VG9LoynO+vBRjYiBKLUmUBJ0O1ZeUwukMKZBXnBK78FUwVNg0HXMEwIgYBgUFD9JVv//NUxE8W8R7WVnlFAv/Of/1N//rJ1szldSaijVoh0AFc4BLllHgGgKyqZWCUMhYdVTE+Z9sM1EK/RrN+7GFtXgTkztoT95CBxKtVjlqipQit5aX/b//k92IiopuzzoyMc/ecxFclRbQI7Sk+Kf////9BFJ2AVipG//NUxF4XclLGfoMEOMcJdsI5dZqBtAgEQxkM7OsyrRpX+3//scjMUzL/+HVn//yW8HICHoSUE2bLMagTR5jGQACCwvRYDSQ7g4X0HJk0+QmiZMnXKiHjtm4fviCBBydmISEXj4WEcAcICAAPkS9hTkNM5n/6aftX//NUxGsVwvbiXhBNHf/qV5f9f6P+lzlKKmMqPWNdxyvS7IuZWoRRUhlGDYiZTCZJVDs5yhOeU9LF2x5VS51RUIVJ9XiAiCCDjBVxSWwms5hz1WaGd7rrba0TkJGkBZJtJRgW5/+5XTyVn3fn4h5Nxpf/55tJrbfX//NUxH8WC/LjHBALbOTwpdkyO9iQIRHbKHu9/+QTbJ/////RU5Z5+//////+u5x87UmOMzIrRo+VpbPvWCVodnfbW2yPGJGJjho8KNgIw+qUVC4jYQOYpTIag2SJ2kkKF0iyIYXELCHomOVDefrKHHPJ2LL53aNB//NUxJEVo+rm+jBFfvWJwu9//Y9InHDDKx4OHAGLlgRb9tj+roD8iHYRoipXurF/cHUqt9tttttkaLfyujTkRQEmOuFAKDvfLKV/44/l7IHWQZPlRe2v4u/8e/j36EBJYsQGJImlj0RpyRdAOZSWv//yo+a40xej//NUxKUX2O7m+jJGcu3//+vR9ylKJMWiIkzf/ztpU6///8JSru0O1XHCnHCqH5ykRUH/KyhBSyCrn9B0gxcmmFnIT4MWIl41qDG7oQGgJyAqiFGkKQoNJpgeRibjdkwkRoSAWB7V9YjrIbUiYiPFu5LrxV93GsC5//NUxLAXylryXMGEskR6kqsYMfFrPKqBERzWhSq4GlbOSu3AN81PZco9gOob6GumIAoysjWw1HtLER9U6EJyQrmGZJPJtRa5o4WLBMo8cOi4F+9ANGvskVvBxrHC3DzCL0qaKJAoGSD6kRURAA8Y0f//99XEBZVo//NUxLsWaSq2SsJGzMbikE63DUQh7PB57WyVCT0ZREg4OVjcLkOM8zuN3exE8WgK5me+FWuytPuCM8dilG1ZbL/3Z0PrS3//fNUps55FvdPMn/+iyAjh4arUIFiu2KuPf//ogEOe3ZJzGiCO4DjU5Sp17EEaGeRK//NUxMwXCMK9bnmSxs1SCW0eJT5NphZ/QsHkotVWESCkoJCmvI2mbC5z/c+RrJKN37G7m9vjV5+3u57rEVQ/bf/////XY9mZJbScCpG3O//9IJmTqCDK1P/s4MuDvrUe9mpCBAFAqStxuNyONsAZCH8BlveNKEri//NUxNoWgoa9VmGFIk8SO60DJrtPQCI0kJWDqb0rU4wn2+Dlg8AMUj409p+UvKgXRoJhy2KO5bTSch2JA4anLFWAtabOg86WC736ijrtOcGHbdLTrxYfYhLaRCkUDSrd/G/Jqk60yJZ394vpJ4Bkj6Q4/cPoVMMf//NUxOsagf6490wwAmkF+x+NelitPZ/W860ipYZmcZbOzEojk3Fok3mOG+///8klFFTb5////SxiX2+n+oYUe92tTANofl26lbJVEgiJZKrFK7aBAGz4z7C8gFGgxBsyUFVU6C0AKZZWxFQ5gj9sRYgAWkJBYnQK//NUxOwvElalv5jAAuC4H6YQ7QAoUT65eLT6LDS/NEnLYxPl9zYUe4sbYnUwh6eSR1RCxFiVjCh7Asm3mLtiX1Y3sqpVraSoWXyUdZiO72lu9VbMWF7h9Cg0XLE0N8+K4ZnyoQ1ytvUFcQbIcrtwrZr//1fHf/////NUxJorwlKxv5l4Av/UJ5M0YmG///9Zcqz////rYDhwGYAFG23LrJqMhiHDkCclJIwt7SwP4SpblI8b1HRvZsSNj4NSBLDc2XL0bo2OPp7Jd09kqVdPffdPq74fo7dzmPqf+qpsNVWdyy4iN7Hf99XU6hda7V0g//NUxFYdaeKtH89YAjJMB0qcNNPjv7VZ3WRYaQDHsM7f+27lgdBudNIXKBhSi6Kdt2u/91PJWgXUAVBqXwNCUApU8uju/NjpcTj6PvoivFIhykWMU6uZTXOc6kilBC0dhiyqx5w7g1DsVu7vejzmeLCoqV/VlZhQ//NUxEsc+/LJv0wQA7BuMCsRwYhCFIhCGV73f///rToWh3V6qd//3df////+36Za1aQ7gIUbBGjKZKmuu0tl31tbgAfY4nGeHLHZZUYuaaJERLFrx6INjirK3mhJklyOiKnlkuyHrkVydTI4pSYGcvClDpP83Ulg//NUxEIn2dqSX5l4ALo0F8YXB/kvySVisXbMLkay5meZQ1YpXelU4M+bRFOeiplfM00WG8j/bFiDe9K0ljR/84xAS6me51+u6szduaPLIUBMWD7tgIH258CA6BBU3zFF/prhEaEEtQ01/UoKJmbWta1uyWVq3joy//NUxA0WENpAC8wwAHWjInGUZyCIEQoSAQliSVm68kSMsSASLEiVc0FAIMgqIjx1YKuBpwNHhKGxKdUDX6niWCrhEe4K/4ig08Shsq5QNf5XqPf/iL//5WpMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxB8AAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxIoAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq","dollar swiss":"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","dollar yen":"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a8qEqJMIcqOAt2Q32QxwrG6RLARuPFnPYpqwmApHsiYShlBM7ljLWCy2/XyrWCo0EgOAod///9MS//NUxK4XEbq0tnmE7MO6w1cIiMq6GjwiPUEEEXh97/tbdb7vfsBQAp0bx0AKmuNxLJv0n1FWBSFNRFoD+mUed7AFAC50x01xo7sJkMqXc5ZbBxIcaJMxiINwWNL6WCkHHGYcueRxsGBjEjfph69G4xV0nkdC288b//NUxLwXOPK9l0wQAvZXKYO7FGkylwpuao4BaZU53/9QJrOOf97L5D3//99uXohA8rsXvxtM+lS7H7hun//lTxzc7FsopYtSu5lrn//5b+9e////+gz+0JT////tSkC0oymxL9rqM+Vonh4rKXlb7beYi1jxIb6F//NUxMor6lLK/5nAAhbw8W0wgymtV1RGc5lXZHOhbIKmszFZzpLONIDzf///W5GHHGoKufYjNdkZDkasl3LZJH//8yaU/1bVUkQUQ50I4wrGSRbU2//9/c/Egq7XAem1JRyyXUN6lRLDNQqtUc/oASjkAgIIoqAY//NUxIUae569v88oArI64gQX+ifzHOAycW52uaBGlDtXKZGXdlWoX6d4X//7/uYgYIId4hIpmVcOJTwNpWANzCAYREDveJP+Gv1zYg5eoM3ej2kEkBOH1QkR16uYymrTHFiJEy3kacmzfu2qSnm39lUDPbBucJwq//NUxIYZUd6xnnmGatyDRDGOhYhFsIPSmsLOEILQGGhsRB4NBEEMd62XFb//vbbHmxNDjEIN0IR+uT/lUQ82NTjkHnTo/P/d9fx/XURog2ZqraqPelGCiSnH44yJ7jT6fr+XuUbUDwVP+nKZAQOkSapNy1RFK2Aq//NUxIsgypaQV1lAANtTqbtbYAYwLw7TFlVocKnJcahhNh7H+XMOVXH8WZutgz3hvk9SiHCeoUK8IYOhrUQhb5tSCGs05fz7VN3sVMn1JGlQ1xDShMblDXi2k1U72I4H6qWKsGKqg4REDDXCGq6Gk2Npg41WsHG9//NUxHIrSnKSX494AFWATgYpCW1IsMXVEOmrf3rfG8vdYtb/eYbe8jV1rVK0gXVtY12xSPs/PgzQabth9CDarfGgIQ3c9EK0VaAC3q7qryM2zdKBgJdmPqqb5gwEwNHhL5Y9Pan1AzLHl8sHOCqw1xF/8Rcqd//E//NUxC8OcJY5VcMQAF1u5X/Lee4K3fiJTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxGAAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","dollar zloty":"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","euro aussie":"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xJIXWQ7K/NZQKCWKA6JFItXBhFQDCSnB57DoVcMUR/86p7ix5eJRF/7xKwfs////+u0cmbckkNuyOpftEWgIkcF1ohLz4+V604pftsa93nEih6B08Mbwes/U3B1re33shEYEQEQtXVzu8iMlP+11dTLyWk29//NUxJ8XOVK1nsDSnD2V1NM9bYJSDaj3///qy3afaaJO+Hf83USm+QpUJcehQ8VgHEC4fARGtk0Jl2/Zjp3K74iuQVSYExEq6szf5LDP/2W0SoUGAgLGKbv6E0ZmYyUv+m7hEry0zSbGRf+tqsG3OKqs0MIzCipI//NUxK0WajLFtmDE6jWnSb///7Gu1foUTCbvGgCk9tAEnw1521sEzAey6nEtNyrW1tW+y4biRJWPd7Zh15ia9bUpLltbE37y1dFc9vvXbkUTg4KBHHGjpQUl39B12PX7/llQpMarBwTU7cy//ngsSgp7mhZuLPjj//NUxL4Yej6xlmBGogv////ik0wi0kEPpl4pjEAgI74WfYU9ktQFGaILEO1iVSKTrLqE5Qs4ZYzvd1QX9Sw8DhxJM0xxRI0mtmGXad3xC3FfQ2jJxUubIPJsXC4K11hoCxEv0pTnMs7iZChWtR3++wpzlKUpSRlY//NUxMcbsjahvnmGvH6zqy//s3/yXV///b+iUQ5qlZuv3+miGNVqle+FASVP4SeIYCt2l9WF8BCPKFDZnubTQKZvMzvfV7HzbgMLkONxMPCZiM5p0OKfrd7uhlIIC0WZhZGMdSFdZ2Vk/+6iJCqERrohSsxapl/v//NUxMMdu+qcdnoE9ZzJQXdTIjCBFl121OyWu3fRPZ7KhnJAJ5L/ZxwuNlUoZVPf44kAklNX/UPQCXpV/gZEgRUAlZkfLvBuIY0XxMmLfkVJohwzohB5l8P4FpYHLo1w1QAkZktAxSI38DOwM7DjBkRyxSglExZI//NUxLcaOjql308oAMkziv4hMF6QbzA2aEbChQuZGVJ569df/jKlgpF8bhaLY4SAlAmzP1Kq//8uE+bDmmJAjMfB4rHi6ZLMSxX////+TZsRUuuiUSBJlIjh3FAgJgRv/VVMQU1FMy4xMDBVVVVVVVVVVVVVVVVV//NUxLkom3ZIAZiYAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxIEAAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","euro canadian":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAALwAAFsgADQ0SEhgYHR0iIigoLS0yMjI3Nz09QkJHR0xMUlJXV1xcXGFhZ2dsbHFxd3d8fIGBhoaGjIyRkZaWm5uhoaamq6uwsLC2tru7wMDGxsvL0NDV1dvb2+Dg5eXq6vDw9fX6+v//AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQC+QAAAAAAABbIB9ASVAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAVWfKE+0kQAARaTiDdUCgBAMBhhcVgAAwGGM/8Jz3znOcyE8hGP+pyE/nf1Ocjf/9J/t//kIQhDnOc5znOAAAAAAAAAAgD4Pg+D4EBAAO//yhz//0YgBAHwfB8//0qBLlktttsFtkYRNWkmTnyHRxY2EsJ//NUxBUcWmbSXY8oAlaoAPSwqiEqtEFuKgURBV1YYYyq5Kq0pZjfdnuURKUWFnUxzMpkMrlKrixi89/v5ndVbszynKjHapyamRFr79r6EOw1UEHMwwmeNEBLlXu+qf3aPNi4s9ftQz/9NSCVLbbGyM9NRAIUuUTf//NUxA4aqnLKW8tAAuHd28gjKvOQ/ip3q/4qUr0v/qbfmOO5U/4mPdL4qK1m+qh2j3vX5+p+K/6KVUMywcJejw8HxG3Wl2rkZjtWldPN7jzwQG1m1rU7VRqDT3HJNtDL+fkmWCYOG1Z/QqtJniHfWNMNTGcE+GIG//NUxA4bGl7qfHpKnkknfndIrM7ujt4iE4IKkx8raiBHhuZInKSmpwstjU4F3seB02pZOICRGww9opN+QI2RCNc4CERjOzS63Qg/sq/1bMhS2P0+qfuYq3VmOQowE1r////2RbfbQ9QYQv01cHWoeZiPo5iMWDB+//NUxAwamRLbHH4YKAaImeYn5hBElwajMtg9EAeO+6iAmP+cejyI8frl6RRO1XGCLdQlo6J2oBI7DgvAzCQKDk0RoDsV1l33EDtAsPW3eBC+eKnfEQXY9yEUaW//+mpH9n+lzEqfQae6Lb1qkhF0h5eUdXQgYOsz//NUxAwaaX7XHsvEmD9ppCteG/rINBIMmv4bS2BB1pifLkKIYmf0WXpGOcsjOHAKXGpGFNGEQxUBshCwAAQvdLT1fuE2QoYRRzfb5USybe0hjsObI/49QYFSR0/VLf//7/7v/22220jLrk2AAgCMkByS4AvJbx/B//NUxA0aMfLG/sJE7LkRPz/LFBoIPA/M9x44Edycq70qjPb+KgiJ296RIBs3SoBRYnn/1i6PaVNjkzgxQZX6t9dJnbqpLopXZSlYzkT+nhxQU4lolh3CR9H/+////Ut9tevw4hrUHUidzCAYFooGC0ViSthVgPT3//NUxA8XofK6HnpFJPpDCOA89bxOMIBjjYx1KJql87zyQpefGISKJMjPfsKhD7toRU7I0iAlXUz+gVtSoRPvmmRtBZX5W+vpZH5wxBgS7/////v/+o9572pDsAFVjAATfyoAZrbztX2qFkbG+/WKjG+35tLsWaP///NUxBsXgd66FsPOmuEOQis/2eBEs3j7chonjJTyDvWp/8XKFG4x8lgDn+abyreOnJ7p7ub5NvZf/RlGzlrbNermpZmKo////78lSjezZh2wol/5NbOE0bZsvEFfCKn1rcQbzhv4qvlL//xMWNPat+3MIPCORr5S//NUxCgW6ZrWPn4KzvGtaxruUwvW53SCAIDN1Fv/snqYX9l87dTlOqHUf9gjx0urv3pt1ui3/////34KpJMy63qIEAmppVMAnDWM2N0YmvnEEU9nx8aMN7v3wVJra3TUo6L5g3byePJn+roo4HO2uKHiMz86YzmH//NUxDcWsYLOPnmFRsFR3795PIToS2oucv/Sw8ERcWU6t+GNjJIm5H/////+Ye5mOsAAtyTML2t/tsibtjfcZUgAYtnnqiGWtA1l8PSGV+K5K+kKPmokCvvj5bELt9WbgqFLveGsb4B5N6M69XT1Obzz+eTY9ThE//NUxEcXceK5fMPO0AGM2ePnf/PVHaOC2927////k///7dmyyCAWtUAFpAxUiVw0p8xIGGlF7kaARmJo+m8nbjj6hl/rNnUM5Fp9a2Yb7/+G5Yje0c7zgHk+W3p9l4coGob+P3e1492u9BtbDEAQEcVEQIf7iw4o//NUxFQXYX7F/IPQ1Gfb/////////oqgAAKMBMQVF+P+rOTGw/V0hCt69v5kQrDLSKzlmku/XOczW2413XcGZxq1v+Rwv+163PijNu8CAHQMofVHtnsT5n9PuXOcxf//RvQd01o0////6v+//cIC4ne0LYbq1YRM//NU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xOwv6v6yX5h4A6tcqqqzX7Mzf/+36qqkgtUDQNYK/4iBoGQVBUNYiBoGj39Z3LA0JQVBUFQWBoO/EQMuTEFNRTMuMTAwVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJcXgYppdcZAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","euro dollar":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAJgAAEpAAEBAXFxcdHSQkJCoqKjExNzc3Pj4+RERKSkpRUVdXV15eXmRka2trcXFxeHh+fn6FhYuLi5KSkpiYn5+fpaWlq6uysrK4uLi/v8XFxczM0tLS2dnZ39/m5ubs7Ozz8/n5+f//AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEGAAAAAAAABKQRpbJ0QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAXSdKAM08QAFzIQ0y3lzUa4G4GoEwWD8Ohk1e973pT/+lKHOfnOchCEIQm+c5zv/7nOefkIRv/+hCEbOQgAAAAgjSEIQgAAEGHP4kBD+XD/39YPv//9YPggoEAwUBCD4PgAEAQDCoAgvXXbbbbWNoo/Uy5//NUxA0a+hbaXY8oAj4qVeAzGWasyHuI91EbEETYxQUzh0wiLjFMVSnV4opiGaqXV3d1dkI5RajqQ66oMTnXakSV/PbM26v0IdL67VshqqzaRdonLtFxMXHuHAD/Z+s/9FmKlUtv+xz/6WoRIbvltsaI/OWaG4+i//NUxAwYwjLOW8woAkqIRCPPYPQOoB6P0nnf35mItCSV893/ezv9kUfY//1O53jLoyNfRv/69LK4CCKmZxzZj0Z2V0FQskQGTgcWbu6m7q/KYYD0Pidz0zRp8mIS7AoFxoDX7TCmupurrxkh5ve1ktoDRsGp31Le//NUxBQbwdbLGsMGkECTUUVWAgUEhkwVY4dU5zf2X8vX1YWLFFsTCOKHP9aoG+TnXECBdfO1EQqcpxPI///ynKe9L+/6sLFgT4ogWQga1+PEYmKiEX/v+tdZBy/4RPTSmTQeLnw4K+uAVb2qu79jvTBMF/VWBEt1//NUxBAaETLfHDYSELeE+lYbjNBlyjwVPDRSKIsAcVt0kZDdzQskR6c5Nigub9mBIA4vlJvIImZgHIxWjCgfR0qw0yu+0lsXXGzm7Y4gEyL1P4utxH75b+7/9n//22Kdjr2xWYqVkiVxWHiarpgApzk1u49JQnnz//NUxBIcIerbHsvEnBoEqjj1Em5R/BLet49T9JgcE1KvVwrHmbMTA1xtPmIlY7CkTlzeP99LeVDTRLmX9riN0F9E3JaacwCJRjGt3KVnZ0ruY5UUyrf/9mMzAhaA6gcu7////////QxzlqFlkAMBujQCkvAJYGti//NUxAwaAgbK/npFRPhMgZJvnvU0DX/1Uuobz3d4bUdYsEL/CeX4//blEhFcZaiClgeZVIRScJIbYpGF792tP/lb/6IpCdm1Kpq7Al/bQgz1ViGZ3LFNgb/9TP///+jPaFhYTrLji9Ic/ACFLBWvpAAXt5TUsSTt//NUxA8ZkeLGfsPKmC3d7/+tGxpWeM1lFNc/8egmpLS3qSOcpMnfz/szzikQpyIUQId6ug1zALeVlH1yB4DNRts1CD00U3oZpt07Y51aqv6C+ucXTU9n////+3/6n++lrJd1QxXwBg2qgB5d4UUNOAAqSPXPsjpZ//NUxBMWqf65dsPKllWfXpAZi196vgdWp8yKQlC1n3Xk0HVHxmzxMKr6nAorWpyt/8z75d7NrdOVf6/+5lYyiKM4q5j+vhUM9////0ftpJaDiXncisAACQN3swBQLEn8QxBAEtgvfmwPRr4dyjymXLWNZpCvFLp7//NUxCMXkOqyPn4QdJlDC5KGdrZ8mXad62jng4AY1tHFVr5g4eLcYeE4qCqYlcGRLek8KEgx8DaA2AiP0/////9/7vb0ua9DqsAFkckTsCLUmVLFMCqSasLaCNGfD2BlzBloCRDgeomBAMUq5IdAPdU4JWX8YBAt//NUxC8XAe69nooFCt4CAe9ooRG1f0Z3orunf1X6en/+ykVSMEFRNZZre6smCVf//6hn//8glRvEa8AGrZAB5a6QEEC2WpRcCeITE+JhNji18vyfrP32A6axfhEImG+u/OdHX14ERvNVjwuEINOWzeA8S1spntdt//NUxD4XaYq5XIvOfAxUWY9+jbqeUU8cGB4nlw+4qJT04eDH////////d29Voogyts4ABN670EmIUn4WC6DFWGZlbwvySz02p0g5f3YJ//eR9bUNzmtv+Hu273kfPrUblyTxHIWSsWOlc3j4cyET8xitMVVcjTnE//NUxEsWEebKHnlHiYBQkmz//o/WowsTe/6VoooQnUASH72aWgSFGFIpTy+xa8gd6OvUkrjLe0ulqxX8KR5L2HduHFVxgRgtD013GHek16TCwySQHQ9XRoQ1mibru+Y7/qqoUz20//FFRERYdfR////////di9KV//NUxF0XodK2FMIFELqlyAACjJmoAF7PDo5R5eyV+BDNoWP5PowbvOVmCzv5wU59TFT7xMN3mr2kYGORwmP0t5KquHDUkI////8yaFdekRMcFbI1yzxUJFVhujf//////9lD62LKi5YcWsOE1Yh3rakvAC1eTQ5l//NUxGkXUZa1vsJGyNoUoB+EtW/PAVSFTehS7ppBV1/ov/0Us20JqsEZRE5GWukC60sXSjOSFt+wupvUirHLWVj8IHPVDjjv/v1+1VDmIGhGMK5gVFs9yrcfdX///////44VO5apQHcjSUn+0nrSghLQ9cXymjd9//NUxHYY8iLNnnpOvl73UbD7do2H35lFUVlLR2qxlLqXQ3VjPcRcvRS/ZM03/+qXdDOY7VVDCIFBQ8QPDWdcRd5IDA0VV+3h3O7v/lvV/8qkJnZIOlG5JZKxZbNoKriKRCAJJAqw4kdQ+iaftfMHI/shv6a5otm6//NUxH0Wef69v08oAu2UUExhxGx5+it2EOBMwv4c92fUt1sOdISQD0C4INQzFNAwQjCD0PBaBMBkf++mJmOc3J5LqC1/3dSkzpfHmcUXBLx5iYEiS4w485O//QQNFu1k1IQSQL4SAwhQMBwDwL493MP//7+uy3ZO//NUxI4sJBq6X5hoA2iakIc8nDwKaI8yUHASglgjH//////+aDIL9M3cvvSZMlFak3/um28SoGr1gUgcBeBJ1EZAuApAEAHIWAg4sbE2NigdanjSZ2aq1EZxQ1U3eExABQJTxoiiTBqLNJqqqE3w5+m9MLnD9v1r//NUxEgpm+LWXc9AAPZvlfyUOtw5GSHtCx3rQsdjTBFKBsLCw0GoNTEYoGwlEU4Vm1gWOk1fgfJpQfObIrB0k1DU1rTSsE0ULHTUezeq0UvDTV6s1zXkisiorUFNr8/sztf9M1sLWqr9/JtVYANirftJxS7zPSW1//NUxAwaaZ7KVsJE7CWrNCy2W2crjZnWpoDFDJqwvOA11xfWwuVf1w3nYXJ2y5PiIURgKzy9M47ZwnYIAHREkpUsKIfX/vWfeFYzjjhJm1wKrAUOpsiugjWdnc9/Q5beV2pd/V/9KSoqFEqARzsVPrTIyd+e9aqn//NUxA0Zwg6xZMPLBJ2vvum2udSnVr3byICmBTb00gHSrXi+URgBgeN5bUc1NTYPJzttsdxsTZlUWS5hWyh5lqCDrCJdyP2apHzpIcYZTTdP+1Co/KXUVaz/9r+vbb6a1HivXGp/loEAw0KBT1LhSL1jZiFzkyci//NUxBEXaSa17mPQxMTXNSSVljKtP0fkVFvRzJNubT5CiWrCGQLHWLUzM968SqpPA9apVKV81WuHalpORO485v40Oljz3lYSW4Ff/+14mMqkBGLLHc2np/9FYpI2iiFL3Q6vE0QIGubyOBjHsYmrxzeCNqtyq9Lx//NUxB4XqYa+vnmFABNZVxkOD5mRRT7ySBgcxrcZ6wyVW+qeV8xmzGVLFRu62YxGYy3hmNi65oPGM/T6miEPXjQum3/81WPIC1R7//9Kk8VipAcid1nCVzE0ugRRcj4H4GwpYeWcn55biFqVBB2FtWPAR846wgWx//NUxCoXga7K/nsGxFBKwsE3k3OE36MdzmZVv+Lo5r7r/nfK/0wvYDYWZB0d63fet0uq7/+kmq2T75AAleJ9P5SJptAmSJoQPTNTbIDMMbDWiB5WwuQWZRHHUYZJBbjkRfeK7F5Fp7WFYUp/kDkAjV4OhnZw1buD//NUxDcXMWbSXnjFDmZtf0eAtlDMiKNU2KugkcNf/+ks0EwVN////8X/+tAHEbHTTgsihQBUtrjss3ijUF0YmgPAATKIIRNIiISOTGpFUCgQMFL9JAIDXL9nQKu/3UozN8Zulc///XVlFhVjKpN/e9XqCnhprN39//NUxEUX4Z7BvkmGWiWEp6WHiEJjzKP//qPN42xbp0Cp+Wt36AxBagG9YGJ+AjH5FEwdocDwOh+2SLYkuLC+rWGlpbbZXwLImz+lL06a5oXkjv8eI7uaf5P//lXgAAAH3dSQAI5P//4ICcocb/WB3hj+qIzywfA4//NUxFAXOUKsVnsGPlSkQRPv92QrC4fEChsD//8ibQ8cE43hdaUqYkI6Wk0sDy+qLd4YbvO0g9a6NR8aMI4qrccwlVL27p9e3x1X8f2NqgiA0XgpqcrMQkhGIdTncTV3I///r+c7GayOyuyx7hn////9n6XIkJOS//NUxF4Wcla8VGILLDjggBLyBiCNetU2tYjQcnJlsurYvBk8mqgZePhBkQejciSlpVDnw+HufDGw9CY2csNYHlQdtFzT0m2bMLjc6mibtmpuJjd///39dXVsejpgUSgmbBr//56x9stlKSZJwpGy2vCiQUABbRIx//NUxG8XAgbhv0NYAq2wykOYNSDiJTNmfms3ZW0IXeLyltfK4M0QN4by3KjVSwpIesniVJpVQJhIG8boA+F+XokZLwK4vhwM5IWJOqj6plhXYXwaBcxUCPqKDAboTkuWKeDaz7qNgeKhTqNd4ziFK9rZXPfbyxND//NUxH4q4layX5h4AB9ubzURvfw2FO71bE7NK2M7c+e2///hFwPJWVcP//3uvh97Xz3/7f//+vWf/pWAhzK5JifmjYEGTP9J9FmpDt48xKWzxZZx/HktoLZ7unKUTaTEnZAEUencnrVpkpoRZ6WVha1hsCNizQix//NUxD0X0Saoz8wwAgDDATlf0OFpxAcoe7BP/wlLjwwKBICC3r//r/UkN/eJwOPVjmq4BuPayMwV66IKEQ6kijXomgRTPss1ZyE1Dd+2qp+Y1OXMmjiu9CGsqEk0Zocd1Pu1EZu7nEV6u7ndDsqMm+12fWHNZz3u//NUxEgZ0sbFnkmEXorIbilMVVfWT/nPKYyk3VyoNQ//5nEzZkNgvNZX/KIVQcaTjQLcm0lWVsA1qTlogDBpcsksvPQkkJ0JoXIRAiDjs6KRdc6hH0FYUCh5SGEUjiOeYVQ4YM9nZ/2Xhl5Z8CBghy/5fXNoflME//NUxEsbMsbGXmGGdjLjMlM8FmRxEJ7//5/+2imiygTV8jCxwa3//9dt9Gn/YBmLZNACdwtYVxCA17kFmdpMTXu2y6yrcVMePyjUz05t1uuNko0TkiUSjh80ByukuSjzZtKZuWt/////6/5bbaNFDAPi2UgIykYd//NUxEkYoZKdl0xYAAhBcPtYFX0/pyrmPEjyRJgF/b///MCr+IKlKEgiDQtaAUaA4kAtxlpLsf6xysRdqAf9ChlzxP1/h0oYkE4CkR5Ec8c0T+I8DUxXRiCki4upROEUFtCAjHSwK8I+FbfAZKQcRkGIRolYOiGT//NUxFEsEoJ2VZiYACGEOL5S/IIkRQtkCKw4SacsnzVIw1+JoMwJQZNNy4oc4Y4ZU8ampPF1CrVqlkdRFRqitSTIAOO5fkkRU4ZlxR1ReMb//lE+xdAgkNsCRARiwFYdMDl/8VAruzqgWNFqFQWDgegNyFXFnnRL//NUxAsOuAG9l8MYAGeo9WdqfxFDWny0SrcIh50S//LKeJZ4j//iJZ0lPL/6niWeI/9TxKVOiJ50l/1nVExBTUUzLjEwMKqqqqqqqqqqqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxDsAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxJQAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq","euro kiwi":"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","euro pound":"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xI8X2jrBvnmEcqwsqOUz8wUgMSnU7Nl3EQNEQkDQGKAkirbpTFv+z6l2GxougSA2WMg2k///b1mVUJVORS27Xa736fP1DKxALaiUlrYtBASnZpPlsgcWtSYsjccfSbI9EZoOACAREeOKPnQDzxwe4MypOh/D//NUxJoX4TKQf1oQANDphYdZuiHsnoDwokiQSDTc0Y00HYTCe44RllXzPbjkKvebm58dByo+XU6zVH4QOV3sY97zRbHR////e/23W+5qwT7omeCIdPn//+X9fH/f38e99/9oHDibyfeXtJ5up//////////////9//NUxKUrxBrWX5hYA2gcNCQc2vqGHA9yNW3W67SyytNASRgZjmhzWXMf5lZx+KJQ1TKsHcO4KkyaTCBEYoRaCbKIgTr1WIHrRolJOWHeuSrcalyiRDoNOGPvq0y41c86O1kmroNjVt/xsivo7KspokAiuNuz63T///NUxGErs3LiW49YAhzV1BweCqiWsaGpuZB4tt0idaTE1ridZGpRd3Fua/LjpS9I0PoD8iPB+/prp49sonXf//Ht/mUaIdZBBpYVoDvUOqyh4aGHhcS3clF2KZBJJJJJBJJJJCmASopCcuGchGMYJypah0MmyT/l//NUxB0fU7LWX4EoAGuosoviIo1NQkzJvdsgCj1SZg8Pfxhy2VEUKmrSNQyKVklILTSmGDwFFRMMcp45lY4qNVq6WaVS1L1mMW1p0a7myX/RFeoshnpSi4gNlKro5tf+YjJYbcYfLq4YFSkq6lWW7WXSjbXWayxQ//NUxAoZaiLmX4NoAiYcDAhIGjAwwoCaoY6KRwxTLo8TTl+aGhumklUkismmRdUfLoN4nEFHUkmjy8ZmZNNUS7q51V1tJAxQddFST/rZX0UEHNqKX/qZFB1rV1soxFSv/Q/5Kn/+dt9aGCEoUkWCsseIrOloNHip//NUxA8VKAIU18EYANEoaUDSjwlceLB2JVgqdER4Gngq5R78GlHiqjwiPawV/1B0qGxKGhEDVn4lWdU/BWDSgaeVOoxLBWWPCJ/yp0r+o8Ij0S1MQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxCUAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJAAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","euro swiss":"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","euro yen":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAIwAAESgAEhIZGRkgICAnJycuLi41NTU8PENDQ0pKSlFRUVhYWF9fX2ZmZm1tdHR0e3t7goKCiYmJkJCQl5eXnp6lpaWsrKyzs7O6urrBwcHIyMjPz9bW1t3d3eTk5Ovr6/Ly8vn5+f//AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDxgAAAAAAABEo+F1xXgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAQwC6UfUkYAAW5bQL2ggQILIwTDba6MP4OAgCDoPg+D4PmqIYB8Dg+D78QHP4If5SGFg+fLh+pH/WD4f/9Hg+D7/5cP/h//icPy58AAJyWy222tgokUqqZBn8HJUOYvSwtxxKI7KGlUWF4dACg4WCKihU8//NUxCggMeLGXY9AAsBqKqc7vCirkFFOKyjTVXdyzh8eDcQxsyTDNCUMlP+k+I4ruEaVRpG0yNKVJbfZJv/8SQ2QZgwfe54XUFniNJytH6y3YVFXB52HlFqhpun0pILOHYa5Og0hEFVYaKqvmRenrWCDvgxWGMSF//NUxBIciwbHHc8QAGs+ExssslIFP8w93BEFudpGWdRa3cjfOe50dGBnA3t1/60nSZPe1tk7+zkIrEYGLFiGIjBDqfc4uroAMSx0YhDAEGphBdH1bahEOhGr1f1Ugg4MQOdQQSiI3hhytawqhKpiXx6ir1iOt12O//NUxAoaOeLKeHpGeNJucbyvFrVaKKs97cipOJ/aS9/xXbm6bc1scsz0HYI68zSucANghIDHCbFxIIv0WIYqWbHU10y3+Znf0pFUIXCGUkKsYFz5lJpbgk94qfONf7f7vQ2hluPF26E0sh0dYSapaqq9a4mxHbnT//NUxAwaSSbfHk5YLAMqx5fTNxR0OpgiEh+lhhW8mRbJeKo75y1My+w48njO4ImE7yg7D+ieDm3taHAA5+QFIlktedoTTE669FN3jI1oK/bEo4JfxQAi7/5JgayolAWa//+e///UxC3yFiqIOhqRxNCxupdkjbhl//NUxA0amP6+UssekNT6sTLAD3RCVHHnNAuPjeTZMDdXtpTBW2/2viMFC200EwRY0q/7CXg60LkP5WBfD0oXO98KOHwaCtodBdoagGuEgILjAEA1dZRtAgWMdo///////lhK2ZfhOCTmKbWUAARzVg6y9hkNcWrV//NUxA0aW9bK/n4LCY7QeO//kXUDh8v7QQUp96p7HyNuI6rthFC29feMdXeEIuczlzpM5nv/XcIvz9zQBB5v/Knsok2tn9WfuZm0/34s5mOjmkaY/////9f////9f/////209EoYc77gaqgAATekc4AIRaDoD7B3//NUxA4YqZK2PpvO0JLmQs0EbVTjlAITFvvHO9QbiVwfgrjlvEB6T0VLYxOcE/wWCr1u0qrH9B29mYKC1zT3jXoYZ+b0q3052Srd0NBZQdecD89s/7tX///3+r7SKc8m0DWoAAiWinAEI/LGVNJDaVdf14wLVGnL//NUxBYXYequHsLFJCv0DNgwMgy1YrKwy3PluZL1qw3qHT7q7TBdV6ZuB8oOxqwPvNb7KX/sZRt0VNfb/LM9F//2RyAyARsHDj6tb///////9nd5ZYQAMNyN0FtFb5wJAHnX9yjHl/mEPgelx312GrQmLbth0M0///NUxCMWa+bGHnmFC+eSJVLQqqzw4SbBgQfv6nT/kp60fb/cjPRLP//t6FOYhCN9//+tP////////////293stukHJKIgjYHLZBVFoR0QNhG/YCAR/1eEZPMlJXDs+/OhJxZpt4mW8g1OpogQgeBCGECAhGqf5m9//NUxDQWaf7ePlsKjlFqdDyKjEU5GIUPi40Pit6/+09EuKrO43V////+r//6csrcsNydyIQI2YCi+/wLaUtNc9EbaiIPwGIeW1uD4Hr6nCcku9ZhkyjxeZlQnfLb2/OTY5W9pgv4VCm4F+OIM2vXex/8y39zXzH3//NUxEUW+YbJfHsMusC1ggLI4mad/es8BZbb/////////wpcpqgdYuNvgN1lizHIoOon5XpAcrR0iOM03H4bCUHE5TRxI1jEAAFnkAQFfQV6kN1QyGIKwAkpIKAueD50CBB6nP6ngAWeCIv/qDQHCqN/KfCoXKra//NUxFQXMP7ePnlS7jif//////ueVogEpMqAb2FjNupMbsoa2IENtn9RExWLeGLWnVy3HFiMGv4hgk9aljJd1puJsoYupvdU0MBGi2zilyKUvT/Ze5SspSbf2ZlGZWlKUYSnn7KvU/yP/////6WvNUoHm0CFFGiT//NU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","get ready":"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","kiwi dollar":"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","kiwi yen":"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eJbkZjRKIW0kbIsh+SEYsNUO3W4//2YkuLi7Xjs23PKvio67qkRmEiK3/URF//1//1otINeXV30u//NUxJ0VIOrJnmCGgqng0bYJpFe2b/ozXpQpCAtFQsxH//6VIKTEg5qIR8ZzXuo03emUdmYoRlSajaADz2NwQbJxRS/6sUWQJHPo7kR6PFhIRuUmiHZFMciL///97HOKkC4SFTg8BAgFQiTgan///eTIgiYAQLBI//NUxLMXoe6o/sJQZvL2P/9OUUsm+Lcc2ui4gWJIQ5XoqoE9S24hIOIPtsZPOeMnxjYzeHXzy52PnRtEQwoNIzMvuQ6E/1P//1E3OTUsrfqiLJRP2v3q+p+Re9Xqc7nP6f9ff0q5Fek5Gf6vIyEqd//X/3qiuQBz//NUxL8Wca6gNspKboeqMCAlwzC7HmWBnoqK5m8UZxx5cynFUiPoSIQPdKkOKMqVlThDadBpZNtt5kiZneWzGMpHM/7uxHGZEnXRHNzQzfiZugkRtIho2y4bIQ13B8EATBgoABRZ8XB////+NeNHNExz1f3llhdB//NUxNAZi+q9nnmKe0SbpRxy6juUaE5cyMslWEmk7JU4hdNrqFLOGVK9PUJQrIKga2Nqrsq6t///aqRaWqeWeZJnQcGu6//l/////Mu9ModHDswOLyUibYpl7eZD01llCD7DHkdfSzFbxd3lakIOVGFKg0GBQAAr//NUxNQaAZak/sJGfCAgNNM/6qD7vg7OvEDy08FDge4hgESgG/iFhdjB1BY6QEZEGx4QlJAc4dPi5g4oKiA3wKCMyaCOhbhZvwEaIOE2Dni4xYCLEBH48RYs/jmgOMEUjuJIdg0EydGOLtv9APlFsC0ojSfNSTQM//NUxNcYEsbKP0YYAo2JorTFnS/55Mm3I0bJBxfERKbk0mYEyYEClE8iJTvy5kuTTNsKqe19qm/4stys2zqqtVUn//9VdmboYCFGFAROwCAgJBgIVQoEBCjCgImBgoCJIMBNqGAhRhQFdgoCpMBHgWBoqCpYFToN//NUxOEqWjZtnZiQADwWDqw0pv/8NT0RPErhCCqg6sGniVwq5UxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxKIToYFMA8AYAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","pound aussie":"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xOcakf6htsDKsLRjAqPBdcwGU1770P6yJB5ONLm9hCEWyj5KOeHGaVQwRk/ANxkaFrFPEWYbWqoMHdaW3RToJVxl02xDrYmBEzolFqvTmjmBlzqbt6EyRaWwdDnEe53SJRYfxs+vsX9DXFntafWz5LeiFqLL//NUxOcZAZ7Nv0xAAhNySRaLlwi2+f++gw4Ckdx5tfWN5spor2FPvOv///////n43n/////618//4///+KWzF3p7WmKfVJIX1yDlVQkAHJgMkA/okSJBTkdNIkSJEFAIBBgEFEkq/6lK2pSm9DGMUrZSlKZ9Sh0A//NUxO4wS3aKX5l4AEAQ8Z5jGMZkMYz//T1KUOh06b+Hf/4hQUFBR0UFd//8UG//yv/xQZ/5BQLFBQUGCgoKTEFNRTMuMTAwVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJcXgY5tt8YoAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","pound canadian":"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","pound dollar":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAHwAAD0gAFBQUHBwcJCQkKysrMzMzMzs7O0NDQ0tLS1NTU1NbW1tiYmJqampycnJ6enp6goKCioqKkpKSmZmZmaGhoampqbGxsbm5ucHBwcHJycnQ0NDY2Njg4ODg6Ojo8PDw+Pj4////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQC0QAAAAAAAA9I5S6i5gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAAUmDacAUkYABWjb2CBAQCgEw2TtjgQDIPg+fKA+D4Pg+DgIAgCByUBA5ygIA+H8uD4P/WDgIBisEAQd/4DB8P1A+D4Pg+a4PggGOoEAQOdQJh//+XB//ygY4IKGvjr/9888lsxFB9E0tqI5L3MTZ+nssPd//NUxBgdisbRlYlAAIOCxAB+qpBOi0CxRHbUq1jFGfUoRIgju2EAYZZdieMR2qYb62+3mjIq/5XWvnpIfabjw7OeP/9l2lan97r7/lrp9ou+VriYa4v+P/Pxzp84vSND8kWaecVgrb//7wBVl2cgTCURm+ByCulT//NUxAwa6abaXcNAAE0zNSCd07pnGLClSLohu8//CYsJRpYcGkiAWxIjkE7W5gqwHioQtnohKx9pde3E/jJjQfDHDifPng4GUgqBQVCixYVYSHNOlf9RVRI+9ZXT6gKKs6B6ACgLOaJU+yGosrdbfJW5tXYZ/SQC//NUxAsacQLWNsJGUAUoQ+1LJzBMG06crTF/eu3ib4cycF0FTK/uFDxY7M0go9XrBQERDgFCITFRKTU8dU8UZAxoFSnvAJ4GpFTwUiIeZRJWJy31oEreZsmpYkJGMwI4HSMVdrdnryAsPMgG+eKUAAV2qWMzNLAD//NUxAwasYrKVsMG6PYUWN/rfbhkcC0PvOYx9l+9/OsxhcWjzvcBv/yWwnVffiGL6xV1oDZssGdVSglfhlrRiFmpcQtSZOff+oMZDQseOu7iwcuETIpdYGnw6FNP+r5jYwVmm3SxhH9vz5WmpCJZBVnWmeO5PQXc//NUxAwYCY7ONntFAh7z6xYzS5enw9G9N/lhC9PO1ct54JujSoPxsiyhQE/sP5RRNVL5S+ok3Q4A/OAEaQqE7jOYS+763BEJY1yDuavDU1+nn1KCJvo+V0B/yxVIDZfexlWgtAkKOIqdpsitc/gqQlj3G4xogNNt//NUxBYbolLOXnpFRn+A+2/fzgqDHx85RSX3SqebEKcOtUjD5dvIM3KiSG+SoAQ3eUsRQqOb+rehTroKGRu3qX//b6Zj68iP5CmBBlWMWFzJ5B4Yv9bt2mr/zf4TKtOuFQSegTkl4QCrgVADRYQ3x/1hDkBlnc8I//NUxBIZUeq1lsvUkgiUSKaxpxBwm9r/SeBhOmdo03KcPb+FrLeSFpY1DQDQ0asRQL47VBkDxhmhUkb/0byM7zideh36f/ui8rq7883gMUB9yhBX/////Y8EzcWLnnIlFdRG1HLY3Lc4aiZgM5cB/i1xu/cUOEfr//NUxBcYAdriXnoFJjau6TpYZvXtpuqG2/aCqYT7MsAwmc94QDxU2/QMC0xbAjLSUKX0frVeFE36//09RcjHig1ajv/+If+e1Nqqq//xFlXXiKRrERukJKWpuKvWyH07YLtg9wbkf6jnIHnOvjASMfsXr2wXp/zz//NUxCIXAwLSXnsKxgtt8xjVMBVSdC9FMalnMZ1f6Khjcz3/+v/VGKtnWhaOJ3bczrdWq////X///Pa6UnHqbr/6P227yejA9uRSTWxuRW3V+uFUh2ZzPCxFqWexzpnvo6tvt65lz0tV7jha/5Xi1FTUlUj2k1ap//NUxDEX6dLBv1hAAna1rZqi6qI/X6Sf9F5//qn+bbqGYICKyzy74d1GP/X/63CLwK+z/+yocoOoJODKJSRtdrsdsslbDFQCAI4po7EjQqnpafCUFrITZZjWJS42FUobMYwjJycfjg+Ir3NVx+TyEiLHgR28uYYj//NUxDwmTCLeX4lQAkF4jUQw9anzDJinqQFSUZj0XEv/PcboxGPzy9zD5jE43+3bZzmPMU9XMJHHgWhVFsqK6HkBG///+3PQzsePGHo3MLE5hiKRlBYLjT///3PRjNv/84Tyhrkh5vehG9Wu3/azW1tgIxHb2Uyz//NUxA0W6Tb+XdlIAuDGWtPO9wMGDAQe0PYIVJogodKhwJ9+GkOpF7HvSOaw3hAx4dJjzRlwmABZs22iytuF799X9qF1clECyqVkTmf2xILBztYSoiUFn6xE8OpACARIKUoQvXAApaMaqFVCQtlYoQP3WqKQIWoo//NUxBwXUMbCRgvQGKyJAKXvwGCqy5oJjFsHAdNXvNqdE4TnJRwoTDSzVi1YLjwVMFXe4DQEGXCrJ+q/5ao91ZlsH/FFvs/p/0fXWJBzKqKuiqaTl0lWXu/hLixMecjl6ynhwjvVPogKhO2CJjGQPTKwlJOiCG3U//NUxCkXoibiPnqEspW4PqV+DfoHOmT1+fo/s+7iOh/1rRLgjutTJoKOuJcn7c2d8hfV2LzJZ+VrETw0adr11/PBqsIKBagClzvcYy7wmRdj9zPCGRtS0lKG38lzOlu4wScqmsGrWj4TY+qbsbDoEXod+IVn31d7//NUxDUYodK+PnnFIGGPPM3/JqU3eYroaIc1395RE48RlYmKAKQF3/9delbmVrbWJO3z29pb54tR4frIBi537PWUB+ZDDU46YYeEfqAxCWWauPAjwGZfYgaFOiY6kSpTVkonzq33ExZtCPyP6P1bqhlSQGZzjBxR//NUxD0X8UatRMPKyM+UfKwigo5nchHX7gGDjQQcZ/+Dq57/IrHn69X3yv2Wkwwy4gdABlgTsibLiNgThGrT06B3vq2HwDBDib0Qny9FxmjsbtWxYd2RmfXMjEiMAkAb2nuFLwzV/8wpinOKV3uQB7GkKnnTP8NQ//NUxEgWMU7CXnhHEPLAUiHm//s/rd7K/+n9QehmhAADu5ktDtPEfgf4rUwl7HEpFQ4ASxpKHQaWMmBHJsvxAyJWd/KzM2daGcyKTMVSlIbZ71//ZQIukDeEhUAwVOCj5ar/KxRh0TECAqJXXf//1NFzxrrb92DW//NUxFoX0UqtvnpEjKDpEsDbagA5IpJI3OcJoMvF9ApuFawgFogHJnLzr9qvU3nurAxCO99bjWcigZ0n1t9G///RhMDuPJsYjZOes5iO0/X6Nnt/yN9J0Z5CMdwm76/5RP/PxZ456+5enn/VbmoBvWkD4nKu8prM//NUxGUWsmK8fmDLIE8P0+2J85GSnVskBCwbIpVBHkoTZyShMRRLI6gSvChJG4FFEOZrotl2Wd9OSBggEcCHQyM9T92O8Di0VmVP9s/0q5ERAYsIWlmGxEa////////rkJfuakoZrYkyvla8DdOZl0bIcHnBeN+P//NUxHUXQha4VHpEsHm4mdb7jzUOiim1uTHyDshUWgUgJxOIBOCCqolUBXvnEQOsILZbrueeErjR4+sFd6ToiJfZDQUJBNqwyGm////o/oLVgKZStUOpOjwOkdcJTMaEMrlOtNBiqUEUBpoZ1nfs1XmItW5JHGKN//NUxIMW2Oa4FnsMTHBhqCZHFz0DlV9pLfLd+KnYKtET0pXHgEBPAX7g6xxYSuJU//6G0qaCSVu+z//+8i8kBaQf3gJ7L4FsDiqISyNPKi1FkKRlbveyZxRmeltxqvIqkAiRxbsl5RBoOGV3yrpZua9ld1KykSDj//NUxJIWORqwrnmSsvdv/TFHqpxSqRhiIquhG9V///TSf////////////T2tKYOiagBm5Kjb3b+ZdDngio5MenWUJSwqNvQoq5lBLUxx8usXO5vN0PiChKMWzWSrCgfIue0/nlEFz5cDogVzAcIiwOU9a2EQoUBk//NUxKQXE/LA9kjE6jhcMMc7V93ZIoQTe6In/R//+vUGNrSwsTplRFvgY2/46QYOBMXN1pJIbGlUcTZFIxIXuZcOZ5RTSxkNTJtuzwyr6Q4DpGDO66kQFxzU/FXAyVQBhEHWq4x6eARVYkHhg+R1i7w//DAg9bXZ//NUxLIX4RbBnnpQNiI4FU8BBATgIr5J9WHIi62VJJtHmKJBqVefk+yt7d+Wy5l1UQBUQbuR7yK7qZZHlELhBYVWve7uy1O0llRXKm7IkjgCo4M9ERv5mK5Ssurir2r3/d056IM+8aBQ/oPpf/FCX9Gn8r6+hSpy//NUxL0XWO7KPnjEekl1slkqLSklbklgjYehx487rdIaYjCaR+k8WcBzBgcOM2ZeuQexiH6eZfp0AZ11z0a7V+3jeeK0341B8VPfWqK3MV8iC3vVdGZt4bF/LrWC/J0tpvI6HZ5vMW7m3bePpWS6JbVc01VjJH2+//NUxMoXSmbOX0kQAo+oLU/7xVt+8+k+2dSMmvBjXw87v0v9/f0oI9H7g5/Wc6s0MCHM8VofTxqueJYr//CqjF/tYEIZLp9YVzxBdSZAJKb+SJEjLVPc0iRxiREiRIyxxIBAICJUuN7Mx9VdVVVUBAWqqpcZVVS2//NUxNcqmnK6X5h4AmZVUvVVZv///4wYCAVO8RA0DQNREHeJQVdhqDIKuBoGm/Kgq7/xEe/8GTv8THvgqkxBTUUzLjEwMKqqqqqqqqqqqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxJcW6ZZthcYYAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxJQAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxJQAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq","pound kiwi":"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xKEfQbKYLsMMvMWibpbNs/W9WzjNKz1hSwMunJ9Fkb2BXvWk8TFK46T+ZUgdKeO1dvFG2McR9FjBisdn+7OqKiHEGuppYVDkV5jtg2OyHIndltdXIczIyL/+6/6LT//9jNsbRFTCSHZ1XcqPVW1EbM60XsYo//NUxI8lA/aMBMPEvCDgAth1BUQ16BjcaO2NK0Feh5S5pSgCxpZCqdtXCxlAyKDb22i6XlLanFh8czG4+pwy0vW/KS3ItkqjaY2SCYVkAdgidYfh6EwpAyze2Uz3v+uf1QfvFfevEwW3/NcNF7OvjiomrLNKLGkB//NUxGYhElacbsJQuMHG1I7k+q16v0lSW08wgcdQPf3iosFxURsNAtSCxOoCWITNAKtJK2UjNSQUPwLEX9s1p6NRGK1IYQChxCCKluFTeS03b5Gu2Yz5n//t2knJJwAP54FBZSxycCjiKn+O7a5Ui/M/k3bikhHs//NUxEwdWk6cdsmGvOsyPy/9oTvKggSAGyg3PgsgZMFifeKg+9yllrRn4bT5YRGtM76v8saCtWHIlLq05bsLeT5LjVLOfHW43FLVqiGokFRAq9mDYQDCaO99EcrTeiDFDHVU+r5ZqzCg8T81L/z/+cKYJhIR00an//NUxEEXqh7WX0kYAvL///eprIo8IGRK0ACcazxVgHF1VuZ/T///9diwkkRYCUApWCkhhqoACwCGNrlbNrI7R0ii86wO/YS3zcmH7lKSae7UFUU5H/iNFDQ0drys0uRQaGhPWBrS6Z+mqYdLy0c1D7sIY1aWrYho//NUxE0rIoJ2VZnAABSlfdj+s123O5f9bPH/+q6L8zmeVd0YhWsWsq2+Vtd/5qCow/mde3PYTM1M40mHa3/v8df//fszkiuVb05S8w5jXptxqeosdY59///Hf///+O8rAYP7RLlv/6Oyz2EeiqRIkSKVoUM0LKQq//NUxAsWWVG0AclIABU8Qgi8QgFAyGWSwBgBOCwAg01aFCh1VDlS1VDMhFIpZpEKhVALAkTWhQs+MY5KW3HbjGMaWRZJoeCpaIgaKhsSgrBr2fkSp0FQ0oGlA1VMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVV//NUxBwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxIcAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","pound swiss":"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","pound yen":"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","sell":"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xFwWqabSPnlHEkAtwlOBybd7iWnposidthqF2JI1wV02uEbsD+2VLa0QFN9guNo3IZxt94vXNjGajGtV7oNe//7wbHPbptdKhWEggZjyNVbaQGm9rFOJu///+rW4yblv9+U9r13mglS3Rzf3a8RvIa0v9SIi//NUxGwW6aLBnnmE8gNdE8gCHYBMdILdFFlP0AadpVzDHxh/GtQgCpGId7p/+reqtZunOLiIoZn/96+YyRgGMFTQFGrjgq1ks/b/f8qwgnuS1+paPKQlrogBxBXOEpSXVzf21hScqIiBLkuip0xV1L3z0oGkgSPE//NUxHsXkf7dvnjKlkgDFNGcaZBK3u+77G/tC8/rKcmHivM///Vu+lE6ndWDSPf/6rVlVnvznDjB2UyEaVyMdTsTuxq/f/0MlP/pYIwN4DL1/n/L1AVYfeogKiqCOZpSyaW6yRIzFyiRoc2GEvv1KwEtIGQkllyh//NUxIcauxbVvnmEulSy5opa+r6NdjTw2JsqUC1wvY+a0WxajRc7X97Sa0IRUvRGU7NqxB4mHQmHVdSt/UdW7XIAiC4jKgMPqk3///63MrO6P5XPVfWIiFUBIAzIE9nNWfl0CRgcWdxbWdzptifZa3mJ2yJGVz6N//NUxIcZydLSXnmK7oSZRYcTwHMVIqTRe9DOfaJKgwHmFkSJ+v//hm5+Okbv+O/KNs67///+v///5Sk2H0sMLMcwiDZ11forFnlhKEaPlj3/++dKoxl4KgqElQIEJEAF3Ac2T6/4DEBprCzP/G3TdlrP+Au4hCIL//NUxIobEjqdn09AAB0ckQrxFQxeGlAhsyLIeid8pA28RMPTLg5ouVIoi5fhyw6ysOIi5msxIDWXfymoQqTgjknR22MjIvJGX8uDSGCRNIuMXy4Xi8ZG1SSSv+gZlAho4CqSBPsgZpJJUjJSSXX/+kaHTh43QQTs//NUxIgp82phgZiQAJpU02rRrRrRRWijR//9EzcylNBFJNk0zUH+dEs7Iiw9TEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxEsAAANIAcAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV","sell strong":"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","skip":"SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAAGAAADAAAGhoaGiQkJCQuLi4uODg4OEJCQkJMTExMVlZWVlZgYGBgampqanR0dHR+fn5+iIiIiJKSkpKSnJycnKampqawsLCwurq6usTExMTOzs7OztjY2Nji4uLi7Ozs7Pb29vb/////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDuAAAAAAAAAwAg5CQjAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NUxAARQFaUV0kYAAJhAoqt0QAgCAYJLIwQBAUMZOewRo2wfD8H85UCAY/Lg+D/y/B8EHfy7ygIFDmkEAQDGXB8H4PxACH/+D7//g47//+D7yAiI44Y3JI2o1JSBJsu/tdNwgJDa723eKHoNj8ES29Yqkw5iA83//NUxCYfGd7KXZgwAEPyTTWK9o3HyTgAQs4JGquSvy0CoMY314OfP3WvM+frIs3zdx9b/1JxcRG9/RxhReM7b+5+oUFjHURBp9CkuZhC+jqFwgpZ7pMIXo3W+obLr35QD1DxyqCYU5E44YvYjdCP4K9G1/UiOzPX//NUxBQak/LKW88QAP1jWaQr2vQBZiSqtNvbVEnfaqEmX36aVTnzMZP///0/r//P+T69NPJ7/1f1nkU7MZNTEOednOHFMOFFqcOHBHqcrsiuZnnOQqMoGIUW7qHHw5yAzhxZqrLNrJrLY/RijE0HeBACWUJ49PHB//NUxBQby+bqXFhHt7khSjbQUex1uYjNP4eYLLrUyrlsPc1CodumXuM9jYqYl7uqfPOs5v/TVqSzuv1QhK2S5ODnyGMSnLI2p0GMgMEaG//3Rf72SLfxU/oa+0ddSQObCE8aoR1xYTPVuuu1tktspDck8HQeCsse//NUxA8a2bruXEGGNiyk9gmHcLWUMVdMYhjrUOyR/nu4sOaKkJFlDzojLQbfj0PTtSXuh03uZoT+7278JA4eBxd/r4IR72NPUiggADkOsKBjlAQCIeEogIIIdDUIGC5lhBrlJegDXVRRarpJLJZJIJAOcb6rZjwO//NUxA4a6ULqXU9gAvxA1FxLJSPalrWtas9t0gn6XyFxfHWkZ43QzHjVBbA4PZaHReSwTLxUierHB+dem0+cma5+88QetJU8kU/+Ir14GCQUDwsNLDXBws248k0JXfQdWCoqyuLdP//u+L0Fya7bTbKV7XKZhwsJ//NUxA0bGbquX4lAAIAKyhjSAbPpXA0zUJQ/Z5zRXizoLSqdaU2K5PEqTPF3I66uRUKN6X3I0Xv/Gs7/fvFGTb3zf8TrM15KgATehTiCDsYDYoIg6aF6CuHhh6NrDpLqkUf4nYMPNN3c2ql9apYIZYZIIIIAYLs0//NUxAsZcmLRlYZAAPKrk+Kou+q8Eli57DT2fd3MI2a4uZdE4iYj/sUlxcJACbZKxz85wlADg1CMUFuhpYu/seNvUxx1mMZzF3/3/3/UPn+WL2m6TV1Vv9/H3dl0M//+Hfv41RyZ/6JRgAKSwwtYRqCxEjDwYOCs//NUxBAYuaLGJdpAAFYzlBoJAtT3zenbps+ZdlFn1iYLvXstv9K/4W5+xDEfhyQDulbjb+Jk6lWJF4Ka+Pr4nuWjexjw//skkHWSwNA152n5SUUCjtPX//8Y7BBTh6s5gCAAyoV0BQL2J8hCwynHeKjDE0WtSwEg//NUxBgXMTbOznsMhJSvvMQHfvZ5yXYxDG/71te7bWaHRWUZAyjTUis7u9/fJrlWCVYQOVESsDCEVd6Iu5RBarQ7Jf/+WqZ0lkhEb//6fgU3rYCAIGIA+pldlIARB5slYqvAQTh1RvGxD3mMpTifeGxiKLXop0/E//NUxCYW8aLGBnoE9rNCVcXxTUhAC4CB4ehDTDYqFukjzy7H0rPPNv/6veJCYb6duTq0pB+Bmfto+Z/fEp3///8yYYcAHqHNmS4Mgm4YTSaJ+A0XH4HIDlOGJKHGN5RbbQsiRyymt3RZc+Hkt8lakok0RXCofXwa//NUxDUXeSrF5npQwMUTaD5llYcoON1Hn/U00A/7ojFhoZGGTJT/1delTPBFlH//6Sz7cRKUiBCbE72sqQgE58DzD/rDvlclD+LepuUS04O1ScFyWFUgaufZjsIyfOkN0kqsiflIkUfrK3dULrK5sz//9GNQWYCh//NUxEIXoZLFTsJE0qK+jXARpLVcRWf8OLOzagEHU7wZDizv//z34alaEFpuKT+3+SzQgPoRSNx2SJpDaFclqQEaxl+quwEsoCAjS8bVSNVY1+plKGMBCi1K3Kn/+Z4oGKdQNG+h0sJXHSMSu3s/VPCErSWWCpY9//NUxE4WOZbI/kjE0iWVKglV//ViV38rU123/3wFaRV2dKyjREfonIYBUClw/gVBmzFsqyVZVhLIqLjiJjDUCFtUU2rKCvEhkYNVhNd0aEvn7n9OHsZTfjP7KVnf+aAhUB9K6KjGhC2nDjhOEDhWQX993a9lKor5//NUxGAXWdaEfsJGbG3bW3WgXot+hNMkGmhS8ZInylU5bgdvFzby4eIFDHGHKUZcoIqqQhVQQYYdB6FPchTHERUmVlfs8io3Sv2SrdWRqK6X3UQceYVIGx1hQaLMQSAVqDUNC/d2q6La6tBSLD4Pj9dn9//9dsIJ//NUxG0Xke6lv0woAlDjcCSwzDmVAubCTdn28EUOlL3aLRB8kU0GgdE0S0SIhJ6J0cKsgQIHp/yDDoQkxxwLKGOUHM+rx9XeFzE0KIzVdH3NO7h799/fMpQrSiZZ1FXd4vvB/if/60bRC0y3V7xjU76K0TYxi9fr//NUxHksCvLGX494AF9f/f/XD1WvorK7ZJnN5Erj7xb////f+/9///9+8gP4EJrs+ix90hvbEosei//8wDgjFBYOGwHVgGGe3pJHSBw4UF0lCGEpopKkt8yRNxDBKqQB+DURREB4SFavMmkabu/jf4WL41/lIx6p//NUxDMXGZLQ98lAAhwtx7f///9MOo+DQ+76GjCjRV7AE7R4if2/Ig+fOBYH3hELBn///Z/CSgy064PEVA4oYDqpakLGqoXRIVh5YGlDQFqtKlwUREFEuTESjOFcKuZ5elilTBtRF/70m2sUjkDkYOv/7ehsoCpC//NUxEEXGsrENkjE0p0mNM75z3//6eyucjJzC3BEQKCsx6PkK02s87UWBLLWiZCwQwOxHzh0ex+mXP0PlXIbHuqL7oEoNMgow7sFKhsWMJGcyGVVRyOhqOrPVChjMezk5dyfRSMkIAqZ7/6P//1ZCraKIOpj/9DE//NUxE8Xejqo10wQAAMioiOg11P/tupnbiszHE3NHsU5ss9/JJtNYwAH+WGYW7EzDrc2ciBT12Pf9RVPVK2UuyN4vAORVvywwXsh+GhBEhAEICaPclamUS5gw1GfRowzXIGCKHmZb1O5eq0b5yn2tMZ+BXD9TL9S//NUxFwsIo6SX5h4ALFCTzNWujuVpxs1bxWxWJs+pY0uHz6E+tVjcD8R2ZaPqqSKhidjXlew4sKE+3/iuu3RGKNvXxvuKeT53RWe89MV1WDBe1/x/XFL3vWsU68uhiZgzqoEgW+Mx1ROFAVjHVNVUv/2Zj1XVdmw//NUxBYSaNn4FcMYAKAmFElGNQEeGlHvSWPVHgaxEp+eER7lZb/WdEp2DUO1u//BVYKyx4t/8GoNSp0r/ZDsFX1MQU1FMy4xMDBVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxDcAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NUxJQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV"};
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
  const LFIN = () => [60, 65, 70, 75, 80, 85, 90].includes(+cfg.lsLv) ? +cfg.lsLv : 75;   // 2.26.1: Live mode's own level (default 75% = all 4 checks pass)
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
  const SCF = { ga: 'Reversal set-up against', nw: 'Opposite candle forming', pa: 'Pause after 2 losses', cr: 'Back across EMA 20' };
  const SCF_GONE = ['nw', 'cr'];   // 2.26.0: 'Opposite candle forming' and 'Back across EMA 20' removed
  const scOn = k => { if (SCF_GONE.includes(k)) return false; const f = cfg.scF || {}; return k === 'ga' ? f.ga !== false : !!f[k]; };   // 2.19.8: the reversal veto is on unless switched off
  function scFilters(n, d, T) {
    const a = A[n], I = a.I[60], k = a.k[60], i = I ? I.c.length - 1 : -1, f = a.f[60], out = []; if (i < 4) return out;
    // pa: the last 2 measured alerts on this pair in the last 20 minutes both lost (the market turned against the checks)
    const rs = scl.filter(x => x.a === n && (x.res === 'win' || x.res === 'loss') && x.T >= T - 1200).sort((x, y) => x.T - y.T).slice(-2);
    if (rs.length === 2 && rs.every(x => x.res === 'loss')) out.push('pa');
    const c0 = f && f.t > k[k.length - 1].t ? f : k[k.length - 1], pc = f && f.t > k[k.length - 1].t ? I.c[i] : I.c[i - 1];
    const e = I.e20[i], cl = [I.c[i], I.c[i - 1], I.c[i - 2], c0.c];
    // ga: any glance pattern points the other way (the glance as a veto, not a vote)
    const g = glTag(n, d); if (g && g.o.some(x => glRole(x) === 'w')) out.push('ga');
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
    const rec = { id: 'sc:' + n + ':' + T, a: n, dir: d, T, exp: 60, pay: payOf(n), pct: S.pct, lvl: +cfg.scAl, gv: GVc(), v: 23, tm: scS(), fb, skip: skip || undefined, chk: r.C.map(c => (c.opt ? '· ' : c.ok ? '✓ ' : '✗ ') + c.k), gl: glTag(n, d) };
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
  function poolAdd(c) {
    if (POOL.c.length && POOL.T !== c.rec.T) pick();
    POOL.T = c.rec.T; POOL.c.push(c);
    clearTimeout(POOL.tm); POOL.tm = setTimeout(pick, 400);
  }
  function pick() {
    const c = POOL.c; clearTimeout(POOL.tm); POOL = { T: 0, c: [], tm: 0 }; if (!c.length) return;
    for (const x of c) x.r = x.S.pct + (isStrong(x.S.pct) ? 5 : 0) + (x.pay || cfg.pay) / 20 + (x.rec.a === SHP[x.rec.T] ? 0.5 : 0);
    c.sort((x, y) => y.r - x.r);
    const w = c[0]; for (const x of c.slice(1)) x.rec.nb = 'not best';
    lastPickT = w.rec.T; brkUntil = w.rec.T + 60 + 60 * (+cfg.brk || 0); put('brk', brkUntil);
    delete w.rec.nb; w.rec.of = c.length; w.rec.pick = `score ${w.S.pct}%${isStrong(w.S.pct) ? ' · strong' : ''}${w.pay ? ' · payout ' + w.pay + '%' : ''}`;
    scSave(); scGo(w.rec, w.S, w.rec.fb || []);
  }
  function scGo(rec, S, fb) {
    const d = rec.dir, n = rec.a, T = rec.T;
    scA = rec; chBeep(rec.id, 'sc'); sayCall(rec.id, d, S.pct, null); drawSc(); scNote(rec);   // 2.19.9: in the Desk panel only, no full-screen alert
    if (tgLead && cfg.tgChat && cfg.tgSig) scMsg(rec, `${isStrong(S.pct) ? '💎💎 <b>STRONG</b> ' : ''}${tgC(d)} 📊 <b>Score alert ${S.pct}%: ${d > 0 ? 'BUY' : 'SELL'} ${esc(nice(n))}</b> · 1m · enter at <b>${hms(T)}</b>${rec.pay ? ' · ' + rec.pay + '%' : ''}\n${esc(scTxt(S))}\n${esc(glLines(rec.gl))}\n${esc(ckLine(rec.chk))}${fb.length ? '\n⚠ Filters warn: ' + esc(fb.map(k => SCF[k]).join(', ')) : ''}\n<i>A glance only, not a tested signal. ${esc(scAlStats())}</i>`);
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
      scPre[n] = { T, d, pct: S.pct };
      if (cfg.best && SHP[T]) continue;   // one GET READY per candle (the panel shows the best one)
      if (cfg.best) SHP[T] = n;
      try { chBeep('rdy:' + n + ':' + T, 'sc'); } catch (e) {}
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
    return top + cbox + nbox + `<div class="m">Counted from Desk 2.23.0 on. The result is the trade candle, from its open to its close.</div>`;
  }
  function scCsv() {
    const q = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const out = [['date', 'entry_time', 'pair', 'side', 'score_pct', 'your_level', 'strong', 'result', 'entry', 'exit', 'payout', 'vetoed', 'filters_warned', 'glance_same_way', 'glance_against', 'shown']].concat(get('scl', scl).map(x => {
      const d = new Date(x.T * 1000); return [d.toLocaleDateString(), d.toLocaleTimeString(), nice(x.a), x.dir > 0 ? 'BUY' : 'SELL', x.pct, x.lvl, isStrong(x.pct) ? 'yes' : '', x.res || '', x.en ?? '', x.ex ?? '', x.pay || '', x.skip ? 'yes' : '', (x.fb || []).map(k => SCF[k]).join(' + '), x.gl ? x.gl.s.map(g => GLN[g] || g).join(' + ') : '', x.gl ? x.gl.o.map(g => GLN[g] || g).join(' + ') : '', x.skip ? 'vetoed' : x.nb === 'not best' ? 'not best' : x.nb === 'break' ? 'break' : x.pct >= FIN() ? 'yes (voice call)' : 'under final level']; }));
    const u = URL.createObjectURL(new Blob([out.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' })), el = document.createElement('a');
    el.href = u; el.download = 'score-alerts-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }
  function scListHTML() {
    if (!scl.length) return '';
    return `<div class="m" style="margin-top:8px;color:#e6f4f8"><b>📊 Score alerts</b> · ${esc(scAlStats().replace(/^Score alerts,?\s*/, ''))}</div><table>${scl.slice(-10).reverse().map(x => `<tr><td>${hm(x.T)}</td><td>${nice(x.a)}</td><td>${x.pct}%</td><td class="${x.dir > 0 ? 'up' : 'dn'}">${x.dir > 0 ? 'BUY' : 'SELL'}</td><td class="${x.res === 'win' ? 'up' : x.res === 'loss' ? 'dn' : ''}">${x.skip ? 'skipped · ' : ''}${x.res || (qNow() > x.T + x.exp + 30 ? 'open the pair to measure' : 'running')}${x.src ? ' ·c' : ''}</td></tr>`).join('')}</table>${scl.some(x => x.src) ? '<div class="m">·c = measured from the candle (live prices were missed)</div>' : ''}`;
  }
  // 2.19.3: totals count this setup only (the glance patterns in use when the alert was sent); all time beside it
  const GVc = () => GL.map(x => x[0] + ':' + glRole(x[0])).join();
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
      const SH = { rn: 'Round number', sw: 'Swing level', rh: 'RSI hook', ep: 'EMA 20 pullback', pw: 'Pin bar', dr: 'Double rejection', en: 'Engulfing' };
      const hits = G.out.filter(x => x.hit), up = hits.filter(x => x.hit.d > 0).length, dn = hits.length - up;
      const chip = x => { const h = x.hit, w = glRole(x.g) === 'w', c = h ? (h.d > 0 ? '#2fd3a0' : '#ff6b70') : '#1b4a5c', ag = h && dir ? (h.d === dir ? ' ✓' : ' ✗') : '';
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;border:1px solid ${c};border-radius:8px;padding:2px 6px;font-size:12px;background:${h ? c + '1f' : 'transparent'}">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${h ? '#e6f4f8' : '#7f9fab'}">${w ? '⚠' : '👍'} ${SH[x.g] || GLN[x.g] || x.g}</span><b style="color:${h ? c : '#4f6f7b'};white-space:nowrap">${h ? (h.d > 0 ? '▲ BUY' : '▼ SELL') + ag : '–'}</b></div>`; };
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
    let top = null; if (cfg.best) for (const n of Object.keys(scPre)) { const p = scPre[n]; if (p.done || now >= p.T) continue; const S = liveScore(n, p.d), v = S ? S.pct : p.pct; if (!top || v > top.v) top = { n, v, T: p.T }; }
    if (top) SHP[top.T] = top.n;
    for (const n of Object.keys(scPre)) { const p = scPre[n];
      if (cfg.best && SHP[p.T] !== n) continue;
      if (!p.done && now < p.T) { const S = liveScore(n, p.d), up = p.d > 0, low = S && S.pct < +cfg.scAl;
        out.push(`<div style="border:3px dashed #ffd84a;border-radius:12px;padding:8px;margin-bottom:8px;background:#2a2a10;text-align:center">
          <div style="font-size:15px;font-weight:900;color:#ffd84a">⏳ GET READY · wait for the final alert</div>
          <div style="font-size:22px;font-weight:900;color:${up ? '#2fd3a0' : '#ff6b70'}">${up ? '▲ BUY' : '▼ SELL'} ${S ? S.pct + '%' : ''} <span style="color:#e6f4f8;font-size:16px">${nice(n)}</span></div>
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
          <div style="font-size:16px;font-weight:800;color:#e6f4f8">${nice(x.a)} · 1m trade${x.pay ? ' · ' + x.pay + '%' : ''}</div>${x.pick ? `<div style="font-weight:800;color:#ffd84a">🎯 Best of ${x.of} this candle · ${esc(x.pick)}</div>` : ''}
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
      dr = { d: h.d, L: h.L, on: !!h.strong, col: h.d < 0 ? G1 && R2 : R1 && G2, cs: (G1 ? 'green' : R1 ? 'red' : 'doji') + ' → ' + (G2 ? 'green' : R2 ? 'red' : 'doji') }; } }   // 2.20.17 colours: SELL green→red, BUY red→green
    glC = { k: key, v: { out, live, lr, dr } }; return glC.v;
  }
  function pinShape(c, d) { const rg = c.h - c.l, body = Math.abs(c.c - c.o), top = Math.max(c.o, c.c), bot = Math.min(c.o, c.c);
    const wick = d > 0 ? bot - c.l : c.h - top, other = d > 0 ? c.h - top : bot - c.l;
    return rg > 0 && wick >= 2 * body && wick >= 0.6 * rg && other <= 0.25 * rg; }
  // one clear line: chart patterns AGAINST your signal (or with it)
  function glWarn(gl, dir) {
    if (!gl) return '';
    const nm = g => ({ bb: 'Bollinger stretch', en: 'Engulfing', pw: 'Long-wick pin bar', dr: 'Double rejection', rn: 'Round-number rejection', bc: 'Big candle', sw: 'Swing-level touch', rh: 'RSI hook', ep: 'EMA 20 pullback', bk: 'Break of last candle' })[g], arrow = d => d > 0 ? '▲ BUY' : '▼ SELL';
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
