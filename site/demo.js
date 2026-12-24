/* Playable field shared by the three proposals: a real textarea with grey text drawn behind it.
   Tab takes a word, ` takes all, Esc dismisses. Tab is only captured while grey text is showing,
   so keyboard users can always leave the field. */
(function () {
  "use strict";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  window.MRDemo = function (root, opt) {
    var ta = root.querySelector("textarea"), mirror = root.querySelector("[data-mirror]");
    mirror.innerHTML = '<span class="m-t"></span><span class="m-h"></span><span class="m-c"></span><span class="m-g"></span>\u200b<span class="m-n"><kbd class="kc">Tab</kbd>takes it down the page</span><span class="try m-p">Now press Tab</span>';
    // A screen reader hears what the grey text shows: the mirror is hidden from it, and a script’s edits to a field are not read out.
    var aloud = document.createElement("span"), hear = 0; aloud.className = "vh"; aloud.setAttribute("role", "status"); root.appendChild(aloud);
    var t = mirror.children[0], h = mirror.children[1], g = mirror.children[3];
    var ghost = "", fresh = "", hushed = false, manual = false, run = 0, seen = false, ready = false, rest = 0, said = "", wrote = false, touched = false;

    function render() {
      // `fresh` is the piece just accepted, kept apart so a page can highlight it.
      if (fresh && !ta.value.endsWith(fresh)) fresh = "";
      t.textContent = ta.value.slice(0, ta.value.length - fresh.length); g.textContent = ghost;
      if (h.textContent !== fresh || press.now) { h.textContent = fresh; h.classList.remove("hit"); if (fresh) { void h.offsetWidth; h.classList.add("hit"); } }
      root.classList.toggle("has-ghost", !!ghost);
      // A finished sentence rests for a moment, and then Tab carries it down the page. Escape says no,
      // and whoever only passes through the field with Tab is never asked.
      var done = wrote && manual && !ghost && !hushed && ta.value.trim().length > 3 && ta.selectionStart === ta.value.length;
      if (done !== !!said || (done && said !== ta.value)) {
        said = done ? ta.value : ""; clearTimeout(rest); offer(done && !!press.now); if (done && !ready) rest = setTimeout(offer, 400, true);
      }
      clearTimeout(hear); if (manual) hear = setTimeout(function () { aloud.textContent = (fresh ? fresh.trim() + ". " : "") + (ghost ? "Suggestion: " + ghost.trim() : ready ? "Tab takes it down the page." : ""); }, 600);
      if (opt.onchange) opt.onchange(ta.value, ghost);
    }
    function offer(on) { ready = on; root.classList.toggle("ready", on); }
    function think() {
      var end = ta.selectionStart === ta.value.length || document.activeElement !== ta;
      ghost = hushed || !end ? "" : Predict.suggest(ta.value, opt.max ? opt.max() : 7);
      render();
    }
    function flash(k) {
      document.querySelectorAll('[data-key="' + k + '"]').forEach(function (b) {
        b.classList.add("down"); setTimeout(function () { b.classList.remove("down"); }, 140);
      });
    }
    function press(k) {
      flash(k);
      if (k === "esc") { hushed = true; ghost = ""; return render(); }
      if (!ghost) { if (ready && opt.onnext) opt.onnext(); return; }
      fresh = k === "all" ? ghost : Predict.nextWord(ghost);
      ta.value += fresh; if (opt.onaccept) opt.onaccept(fresh.trim());
      ta.selectionStart = ta.selectionEnd = ta.value.length;
      hushed = false; press.now = true; think(); press.now = false;
    }
    function takeOver() { if (manual) return; manual = true; run++; root.classList.add("manual"); if (opt.ontake) opt.ontake(); }

    root.addEventListener("pointerdown", function () { touched = true; setTimeout(function () { touched = false; }, 400); });
    ta.addEventListener("focus", function () {
      wrote = touched;
      if (!manual) { takeOver(); ta.value = ""; }
      hushed = false; think();
    });
    ta.addEventListener("input", function () { wrote = true; takeOver(); hushed = false; think(); });
    ["click", "keyup"].forEach(function (e) { ta.addEventListener(e, function (ev) {
      if (ev.key === "Escape") return;
      think();
    }); });
    ta.addEventListener("keydown", function (e) {
      if (!(ghost || ready) || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      var k = e.key === "Tab" && !e.shiftKey ? "tab" : e.key === "`" || e.code === "Backquote" ? "all" : e.key === "Escape" ? "esc" : "";
      if (k && (ghost || k !== "all")) { e.preventDefault(); press(k); }
    });
    (opt.keys || root).querySelectorAll("[data-key]").forEach(function (b) {
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () { wrote = true; takeOver(); var k = b.dataset.key; if (ghost || ready || k === "esc") return press(k);
        flash(k); hushed = false; think(); if (!ghost) { ta.value = "Thanks for"; think(); }   // a key always has something to do
      });
    });

    async function play(script) {
      var id = ++run, live = function () { return id === run && !manual; };
      ta.value = ""; hushed = false; think();
      for (var i = 0; live() && i < script.length; i++) {
        var s = script[i], a = s[1];
        while (live() && (!seen || document.hidden)) await sleep(300);
        if (s[0] === "type") for (var n = 0; live() && n < a.length; n++) { ta.value += a[n]; think(); await sleep(46 + Math.random() * 50); }
        else if (s[0] === "tab") for (var j = 0; live() && j < a; j++) { await sleep(j ? 230 : 620); if (live()) press("tab"); }
        else if (s[0] === "all" || s[0] === "esc") { await sleep(800); if (live()) press(s[0]); }
        else await sleep(a);
      }
      // Between two examples the field lies empty, so it reads as a place to write and not as a film.
      if (live()) { ta.value = ""; think(); await sleep(3400); }
      if (live() && opt.ondone) opt.ondone();
    }
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; }, { threshold: 0.2 }).observe(root);
    render();
    return {
      think: think, press: press, still: still,
      isManual: function () { return manual; }, text: function () { return ta.value; },
      set: function (v) { takeOver(); ta.value = v; hushed = false; ta.focus({ preventScroll: true }); ta.selectionStart = ta.selectionEnd = v.length; think(); },
      play: function (script) {
        if (manual) return think();
        if (!still) return play(script);
        ta.value = script[0][1]; think();
      }
    };
  };

  /* Sample material for the two illustrations. Real suggestions come from the model and vary. */
  window.MRSample = {
    before: "hey can u send me the report by tmrw, its kinda urgent",
    rewrites: [
      ["Improve", "Hey, could you send me the report by tomorrow? It's fairly urgent."],
      ["Shorten", "Report by tomorrow, please. It's urgent."],
      ["More formal", "Could you please send me the report by tomorrow? The matter is rather urgent."],
      ["More casual", "Hey! Mind sending the report over by tomorrow? Bit of a rush, sorry!"],
      ["Fix grammar", "Hey, can you send me the report by tomorrow? It's kind of urgent."],
      ["Summarize", "Needs the report by tomorrow."],
      ["Translate", "Oi, você pode me mandar o relatório até amanhã? É meio urgente."]
    ],
    lengths: [["Short", 2, "1 to 2 words"], ["Medium", 4, "2 to 4 words"], ["Long", 7, "4 to 7 words"], ["Very long", 10, "7 to 10 words"], ["Extra long", 15, "10 to 15 words"]]
  };
})();
