/*
  Climate Connections: one-time feedback card
  ------------------------------------------------
  How to use:
    1. Add this file to your site with a script tag:  src="survey.js"
    2. Right after the results and the flashcard appear, call:
         showClimateSurvey(flashcardElement, { puzzleId: 'puzzle-03' });
       The card opens as a pop-up once the results are showing.
    3. Paste your Google Apps Script URL into CONFIG.endpoint (see apps-script.gs).

  Behaviour:
    - Shows once per browser, ever (even if dismissed or ignored).
    - Each tap is saved straight away, so partial answers still count.
    - Opens as a centred pop-up over the page; × (or Esc) dismisses it.
*/
(function () {
  'use strict';

  const CONFIG = {
    // Paste your Google Apps Script web app URL here.
    // Until you do, answers are only printed to the browser console.
    endpoint: 'https://script.google.com/macros/s/AKfycbz3dzK052ZMtDyENP0FE_ITv-tocY_h-uF4s__ZpEe60N3W7-GFiK1Y5kl0eratNnFP8w/exec',
    storageKey: 'cc_survey_shown_v1', // change the version to show it to everyone again
    delayMs: 400,        // pause after the flashcard appears
    thanksHideMs: 2500,  // how long "Thanks!" stays before the card fades out
  };

  const TEXT = {
    intro: 'Quick one: help me decide if Climate Connections comes back 👇',
    q1: 'Would you play this again if it came back as a daily puzzle?',
    q1Options: [
      ['daily', 'Daily'],
      ['sometimes', 'Sometimes'],
      ['probably_not', 'Probably not'],
    ],
    q2: 'Would you chip in to keep it going?',
    q2Options: [
      ['100_per_month', '₹100 a month'],
      ['one_time_tip', 'A one-time tip'],
      ['play_not_pay', "I'd play, but not pay"],
    ],
    q3: 'Want a heads-up when the daily puzzles are back?',
    emailPlaceholder: 'you@email.com',
    emailButton: 'Notify me',
    skip: 'No thanks',
    thanks: 'Thanks! 🌱',
  };

  /* ---------- helpers ---------- */

  function alreadyShown() {
    try { return localStorage.getItem(CONFIG.storageKey) === '1'; } catch (e) { return false; }
  }
  function markShown() {
    try { localStorage.setItem(CONFIG.storageKey, '1'); } catch (e) { /* private mode etc. */ }
  }
  function makeId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function send(data) {
    if (!CONFIG.endpoint || CONFIG.endpoint.indexOf('PASTE') === 0) {
      console.log('[survey]', data);
      return;
    }
    // text/plain avoids a CORS preflight, which Apps Script can't answer
    fetch(CONFIG.endpoint, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data),
    }).catch(function () { /* never bother the player with errors */ });
  }
  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------- styles (edit the --ccs-* variables to match your site) ---------- */

  function injectStyles() {
    if (document.getElementById('ccs-styles')) return;
    const css = `
      .ccs-overlay{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;
        padding:16px;box-sizing:border-box;background:rgba(20,28,22,.45);opacity:0;transition:opacity .3s ease}
      .ccs-overlay.ccs-in{opacity:1}
      .ccs-card{position:relative;box-sizing:border-box;width:100%;max-width:420px;margin:0;
        box-shadow:0 12px 40px rgba(0,0,0,.25);
        padding:16px 44px 16px 16px;border-radius:14px;
        background:var(--ccs-bg,#f2f7f1);color:var(--ccs-text,#1d2b22);
        border:1px solid var(--ccs-border,rgba(0,0,0,.08));font:inherit;text-align:left;
        opacity:0;transform:translateY(8px);transition:opacity .3s ease,transform .3s ease}
      .ccs-card.ccs-in{opacity:1;transform:none}
      .ccs-card.ccs-out{opacity:0;transform:translateY(4px)}
      .ccs-close{position:absolute;top:6px;right:6px;width:34px;height:34px;border:0;border-radius:8px;
        background:transparent;color:inherit;opacity:.55;font-size:22px;line-height:1;cursor:pointer}
      .ccs-close:hover,.ccs-close:focus-visible{opacity:1}
      .ccs-intro{margin:0 0 6px;font-size:.85em;opacity:.75}
      .ccs-q{margin:0 0 12px;font-weight:600;line-height:1.35}
      .ccs-choices{display:flex;flex-wrap:wrap;gap:8px}
      .ccs-btn{flex:1 1 auto;min-height:40px;padding:8px 14px;border-radius:999px;
        border:1px solid var(--ccs-accent,#2f7d4f);background:transparent;color:var(--ccs-accent,#2f7d4f);
        font:inherit;font-size:.92em;cursor:pointer;transition:background .15s,color .15s}
      .ccs-btn:hover,.ccs-btn:focus-visible{background:var(--ccs-accent,#2f7d4f);color:#fff}
      .ccs-email{display:flex;gap:8px}
      .ccs-email input{flex:1;min-width:0;min-height:40px;padding:8px 12px;box-sizing:border-box;
        border-radius:10px;border:1px solid rgba(0,0,0,.2);font:inherit;font-size:16px}
      .ccs-email .ccs-btn{flex:0 0 auto;background:var(--ccs-accent,#2f7d4f);color:#fff}
      .ccs-skip{display:inline-block;margin-top:8px;padding:4px 0;border:0;background:none;color:inherit;
        opacity:.65;font:inherit;font-size:.85em;text-decoration:underline;cursor:pointer}
      .ccs-thanks{margin:0;font-weight:600;text-align:center}
      @media (prefers-reduced-motion: reduce){.ccs-card,.ccs-overlay{transition:none}}
    `;
    const style = el('style');
    style.id = 'ccs-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ---------- the card ---------- */

  function showClimateSurvey(anchor, opts) {
    opts = opts || {};
    if (!anchor || alreadyShown() || document.querySelector('.ccs-card')) return;
    markShown(); // once shown, never again, even if ignored

    injectStyles();

    const state = { responseId: makeId(), puzzle: opts.puzzleId || '' };
    let step = 'q1';

    const overlay = el('div', 'ccs-overlay');
    const card = el('section', 'ccs-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', 'Quick feedback');
    overlay.appendChild(card);
    const close = el('button', 'ccs-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss');
    const body = el('div', 'ccs-body');
    body.setAttribute('aria-live', 'polite');
    card.append(close, body);

    close.addEventListener('click', function () {
      if (step !== 'done') send(Object.assign({}, state, { dismissedAt: step }));
      hide();
    });

    function onKey(e) { if (e.key === 'Escape') close.click(); }
    document.addEventListener('keydown', onKey);

    function hide() {
      document.removeEventListener('keydown', onKey);
      card.classList.remove('ccs-in');
      card.classList.add('ccs-out');
      overlay.classList.remove('ccs-in');
      setTimeout(function () { overlay.remove(); }, reducedMotion() ? 0 : 300);
    }

    function save(fields) {
      Object.assign(state, fields);
      send(state);
    }

    function choices(options, onPick) {
      const wrap = el('div', 'ccs-choices');
      options.forEach(function (opt) {
        const b = el('button', 'ccs-btn', opt[1]);
        b.type = 'button';
        b.addEventListener('click', function () { onPick(opt[0]); });
        wrap.appendChild(b);
      });
      return wrap;
    }

    function goTo(next) { step = next; render(); }

    function render() {
      body.replaceChildren();

      if (step === 'q1') {
        body.append(
          el('p', 'ccs-intro', TEXT.intro),
          el('p', 'ccs-q', TEXT.q1),
          choices(TEXT.q1Options, function (v) {
            save({ playAgain: v });
            goTo(v === 'probably_not' ? 'done' : 'q2');
          })
        );

      } else if (step === 'q2') {
        body.append(
          el('p', 'ccs-q', TEXT.q2),
          choices(TEXT.q2Options, function (v) {
            save({ chipIn: v });
            goTo('q3');
          })
        );

      } else if (step === 'q3') {
        const form = el('form', 'ccs-email');
        const input = el('input');
        input.type = 'email';
        input.required = true;
        input.placeholder = TEXT.emailPlaceholder;
        input.autocomplete = 'email';
        input.setAttribute('aria-label', 'Email');
        const btn = el('button', 'ccs-btn', TEXT.emailButton);
        btn.type = 'submit';
        form.append(input, btn);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!input.checkValidity()) { input.reportValidity(); return; }
          save({ email: input.value.trim() });
          goTo('done');
        });
        const skip = el('button', 'ccs-skip', TEXT.skip);
        skip.type = 'button';
        skip.addEventListener('click', function () { goTo('done'); });
        body.append(el('p', 'ccs-q', TEXT.q3), form, skip);

      } else {
        body.append(el('p', 'ccs-thanks', TEXT.thanks));
        setTimeout(hide, CONFIG.thanksHideMs);
      }
    }

    render();

    const delay = opts.delayMs != null ? opts.delayMs : CONFIG.delayMs;
    setTimeout(function () {
      // Pop-up over the page (the anchor only marks that the results are showing)
      document.body.appendChild(overlay);
      requestAnimationFrame(function () {
        overlay.classList.add('ccs-in');
        card.classList.add('ccs-in');
      });
    }, delay);
  }

  // For testing: showClimateSurvey.reset() lets you see the card again
  showClimateSurvey.reset = function () {
    try { localStorage.removeItem(CONFIG.storageKey); } catch (e) {}
  };

  window.showClimateSurvey = showClimateSurvey;
})();
