/* Sign-ups: newsletter emails and the SMS opt-in pop-up.
 * ---------------------------------------------------------------------------
 * Loaded on every page by analytics.js. Plain JavaScript on purpose.
 *
 * window.r2rSubscribe(email, placement) -> Promise<boolean>
 *     Adds an email to Zeffy through /api/subscribe.
 * window.r2rSaveName(email, firstName) -> Promise<boolean>
 *     Adds a first name to that contact, if it doesn't have one yet.
 * window.r2rOpenSms(placement)
 *     Opens Zeffy's own SMS opt-in form. Phone numbers must go through that
 *     form: it is what records the ticked consent boxes.
 *
 * THE POP-UP: a small card slides in WAIT milliseconds after a page opens. It
 * comes back on every page until the visitor closes it or opens the form, then
 * stays away for good. The full form only loads if they say yes.
 *
 * TO TURN THE POP-UP OFF: set AUTO to false.
 * TO CHANGE THE FORM OR ITS CONSENT WORDING: edit it in Zeffy.
 */
(function () {
  var AUTO = true;
  var FORM = "https://www.zeffy.com/embed/newsletter-form/sign-up-for-our-newsletter-5029";
  var TERMS = "/privacy#sms";
  var WAIT = 3000;
  var KEY = "r2r_sms_prompt_closed";

  function track(name, data) { try { if (window.track) window.track(name, data); } catch (e) {} }
  function seen() { try { return !!window.localStorage.getItem(KEY); } catch (e) { return false; } }
  // Remembers that this visitor closed the card, so it stays away.
  function remember() { try { window.localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }

  function post(fields) {
    var trap = document.querySelectorAll('input[name="botcheck"]'), bot = "";
    for (var i = 0; i < trap.length; i++) bot += trap[i].value || "";
    fields.botcheck = bot;
    return fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
  }

  window.r2rSaveName = function (email, name) {
    return post({ email: email, first_name: name }).then(function (r) {
      if (r.ok) track("newsletter_name", {});
      return r.ok;
    }).catch(function () { return false; });
  };

  window.r2rSubscribe = function (email, placement) {
    return post({ email: email }).then(function (r) {
      if (r.ok) track("newsletter_signup", { placement: placement });
      return r.ok;
    }).catch(function () { return false; });
  };

  function styles() {
    if (document.getElementById("r2r-sms-css")) return;
    var s = document.createElement("style");
    s.id = "r2r-sms-css";
    s.textContent =
      "#r2r-sms-card{position:fixed;right:20px;bottom:20px;z-index:80;width:min(340px,calc(100vw - 32px));box-sizing:border-box;" +
      "background:#241634;color:#fff;border:1px solid oklch(0.5 0.15 305 / 0.5);border-radius:18px;padding:20px;" +
      "box-shadow:0 2px 6px rgba(10,4,18,.25),0 20px 50px -12px rgba(10,4,18,.55);font-family:var(--font-ui,'Inter Tight',system-ui,sans-serif);animation:r2r-sms-in .5s cubic-bezier(0.2,0.8,0.3,1) both}" +
      "#r2r-sms-card .r2r-sms-top{display:flex;align-items:center;gap:14px;margin:0 28px 12px 0}" +
      "#r2r-sms-card img{flex:none;width:72px;height:72px;border-radius:50%;object-fit:cover;object-position:50% 22%;box-shadow:0 0 0 2px #241634,0 0 0 4px oklch(0.72 0.14 305)}" +
      "#r2r-sms-card h2{font-family:var(--font-display,inherit);font-size:20px;line-height:1.2;letter-spacing:-.01em;font-weight:600;margin:0;color:#fff;text-wrap:balance}" +
      "#r2r-sms-card p{font-size:14px;line-height:1.5;margin:0 0 16px;color:oklch(0.86 0.03 300)}" +
      ".r2r-sms-yes{border:0;border-radius:999px;background:oklch(0.54 0.17 305);color:#fff;font-family:inherit;font-size:14px;font-weight:600;line-height:1;min-height:44px;padding:0 22px;cursor:pointer;transition:transform .12s ease,background .2s ease}" +
      ".r2r-sms-no{border:0;background:none;color:oklch(0.86 0.03 300);font-family:inherit;font-size:14px;min-height:44px;padding:0 14px;border-radius:999px;cursor:pointer;transition:background .2s ease}" +
      ".r2r-sms-x{position:absolute;top:8px;right:8px;width:40px;height:40px;border:0;border-radius:50%;background:none;color:inherit;font-size:22px;line-height:1;cursor:pointer;transition:background .2s ease}" +
      ".r2r-sms-yes:hover{background:oklch(0.60 0.17 305)}.r2r-sms-no:hover{background:rgba(255,255,255,.1);color:#fff}.r2r-sms-x:hover{background:rgba(128,90,160,.22)}" +
      ".r2r-sms-yes:active,.r2r-sms-no:active{transform:scale(.97)}" +
      ".r2r-sms-yes:focus-visible,.r2r-sms-no:focus-visible,.r2r-sms-x:focus-visible{outline:2px solid currentColor;outline-offset:2px}" +
      "#r2r-sms-dialog{position:fixed;inset:0;z-index:200;background:rgba(15,7,25,.72);display:grid;place-items:center;padding:16px}" +
      "#r2r-sms-box{animation:r2r-sms-in .35s cubic-bezier(0.2,0.8,0.3,1) both;position:relative;width:min(560px,100%);height:min(700px,calc(100vh - 32px));height:min(700px,calc(100dvh - 32px));background:#d2adf3;color:#1a1025;border-radius:18px;overflow:hidden;display:flex;flex-direction:column}" +
      "#r2r-sms-box .r2r-sms-bar{flex:none;height:48px}" +
      "#r2r-sms-box iframe{flex:1;width:100%;border:0;background:#d2adf3}" +
      "#r2r-sms-box .r2r-sms-foot{flex:none;margin:0;padding:12px 20px 14px;text-align:center;font-family:var(--font-ui,'Inter Tight',system-ui,sans-serif);font-size:14px;line-height:1.4;border-top:1px solid rgba(26,16,37,.16)}" +
      ".r2r-sms-note{display:block;margin:0 0 10px;font-size:13px;color:#1a1025;text-wrap:balance}.r2r-sms-done{display:block;min-height:40px;margin:0 auto 10px;padding:0 20px;border:1.5px solid rgba(66,43,91,.55);border-radius:999px;background:none;color:#422b5b;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:background .2s ease}.r2r-sms-done[hidden]{display:none}.r2r-sms-done:hover{background:rgba(255,255,255,.4)}.r2r-sms-done:focus-visible{outline:2px solid #1a1025;outline-offset:2px}" +
      "#r2r-sms-box .r2r-sms-foot a{color:#422b5b;font-weight:600;text-decoration:underline;text-underline-offset:3px}#r2r-sms-box .r2r-sms-foot a:hover{color:#1a1025}#r2r-sms-box .r2r-sms-foot a:focus-visible{outline:2px solid #1a1025;outline-offset:3px;border-radius:4px}" +
      "@keyframes r2r-sms-in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}" +
      // Phones: compact, since it stays until closed.
      "@media (max-width:640px){#r2r-sms-card{right:12px;left:12px;bottom:12px;width:auto;padding:12px 14px}#r2r-sms-card .r2r-sms-top{gap:12px;margin:0 32px 8px 0}#r2r-sms-card img{width:44px;height:44px}#r2r-sms-card h2{font-size:17px}#r2r-sms-card p{display:none}.r2r-sms-x{top:4px;right:4px}}" +
      "@media (prefers-reduced-motion:reduce){#r2r-sms-card,#r2r-sms-box{animation:none}}";
    document.head.appendChild(s);
  }

  function button(cls, text, label, fn) {
    var b = document.createElement("button");
    b.type = "button"; b.className = cls; b.textContent = text;
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", fn);
    return b;
  }

  function closeCard() {
    var c = document.getElementById("r2r-sms-card");
    if (c) c.remove();
  }

  window.r2rOpenSms = function (placement) {
    if (document.getElementById("r2r-sms-dialog")) return;
    styles(); closeCard(); remember();
    track("sms_form_open", { placement: placement });
    var back = document.activeElement, overflow = document.body.style.overflow;
    var wrap = document.createElement("div"); wrap.id = "r2r-sms-dialog";
    var box = document.createElement("div"); box.id = "r2r-sms-box";
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Sign up for text alerts");
    function close() {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", onBlur);
      wrap.remove(); document.body.style.overflow = overflow;
      if (back && back.isConnected && back.focus) back.focus();
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    var bar = document.createElement("div"); bar.className = "r2r-sms-bar";
    var x = button("r2r-sms-x", "\u00d7", "Close", close);
    bar.appendChild(x);
    var f = document.createElement("iframe");
    f.src = FORM; f.title = "Text alert sign-up form";
    // Zeffy's form can only show the policy address as plain text, so the
    // clickable version lives here, right under it.
    var foot = document.createElement("p"); foot.className = "r2r-sms-foot";
    var a = document.createElement("a");
    a.href = TERMS; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Read our text message terms and privacy policy";
    foot.appendChild(a);
    // Zeffy doesn't tell this page when the form is sent, so it can't close
    // itself. Once someone starts filling it in, offer a way out. It is
    // worded and styled so nobody mistakes it for Zeffy's Submit button.
    var done = button("r2r-sms-done", "Signed up? Close this window", null, close);
    done.hidden = true;
    foot.insertBefore(done, a);
    // Zeffy won't accept the form without its email box ticked, whatever the
    // box's label says. Remove this note if that box is ever removed in Zeffy.
    var note = document.createElement("span"); note.className = "r2r-sms-note";
    note.textContent = "The email box has to stay ticked for the form to go through. You can unsubscribe from emails anytime.";
    foot.insertBefore(note, done);
    function onBlur() { setTimeout(function () { if (document.activeElement === f) done.hidden = false; }, 0); }
    window.addEventListener("blur", onBlur);
    box.appendChild(bar); box.appendChild(f); box.appendChild(foot); wrap.appendChild(box);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.body.appendChild(wrap);
    x.focus();
  };

  function showCard() {
    if (document.getElementById("r2r-sms-card")) return;
    styles();
    track("sms_prompt_view", { page: location.pathname });
    var c = document.createElement("aside"); c.id = "r2r-sms-card";
    c.setAttribute("aria-label", "Text alerts");
    var h = document.createElement("h2"); h.textContent = "Get a text when a dog needs help";
    var p = document.createElement("p"); p.textContent = "Rescue news and urgent alerts. Reply STOP anytime.";
    function dismiss() { track("sms_prompt_dismiss", {}); remember(); closeCard(); }
    c.appendChild(button("r2r-sms-x", "\u00d7", "Close", dismiss));
    var top = document.createElement("div"); top.className = "r2r-sms-top";
    var img = document.createElement("img"); img.src = "/assets/kronk-after-snow.jpg"; img.alt = ""; // Kronk; decorative
    top.appendChild(img); top.appendChild(h);
    c.appendChild(top); c.appendChild(p);
    c.appendChild(button("r2r-sms-yes", "Sign me up", null, function () { window.r2rOpenSms("popup"); }));
    c.appendChild(button("r2r-sms-no", "No thanks", null, dismiss));
    document.body.appendChild(c);
  }

  // The deploy-time snapshot must not bake the card into the page.
  if (!AUTO || navigator.webdriver === true || seen()) return;
  function tryShow() {
    if (seen()) return;
    // Wait if something else is open (a dog's profile, the menu) or being typed in.
    if (document.body.style.overflow === "hidden" || document.getElementById("r2r-sms-dialog") ||
        /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test((document.activeElement || {}).tagName || "")) {
      setTimeout(tryShow, 1500); return;
    }
    showCard();
  }
  setTimeout(tryShow, WAIT);
})();
