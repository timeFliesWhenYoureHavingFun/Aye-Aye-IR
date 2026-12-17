/* Aye-Aye-IR search: plain-language filter + steerable similarity dial. */
(function () {
  "use strict";

  var REVERB_ORDER = ["dry", "short", "medium", "long", "epic"];
  var SIZE_ORDER = ["intimate", "small", "medium", "large", "vast"];
  var CRITERION_LABELS = { reverb: "reverb time", material: "material", size: "size", character: "character" };

  var spaces = window.SPACES || [];
  var query = "";
  var referenceId = null;
  var criterion = "reverb";

  var $ = function (id) { return document.getElementById(id); };
  var qInput = $("q"), dial = $("dial"), results = $("results"),
      resultCount = $("resultCount"), empty = $("empty");

  function haystack(s) {
    return [s.name, s.city, s.country, s.spaceType, s.size, s.reverbClass]
      .concat(s.character, s.materials, s.uses, [s.context, s.description])
      .filter(Boolean).join(" ").toLowerCase();
  }

  function editDistance(a, b) {
    var m = a.length, n = b.length, d = [], i, j, cost;
    for (i = 0; i <= m; i++) { d[i] = [i]; for (j = 1; j <= n; j++) d[i][j] = i === 0 ? j : 0; }
    d[0] = []; for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[m][n];
  }

var SYNONYMS = {"sombre": ["dark"], "chaleureux": ["warm"], "chaleureuse": ["warm"], "intime": ["intimate"], "feutré": ["smooth", "warm"], "feutre": ["smooth", "warm"], "sec": ["dry", "short"], "sèche": ["dry", "short"], "caverneux": ["boomy", "vast", "long"], "caverneuse": ["boomy", "vast", "long"], "brillant": ["bright"], "brillante": ["bright"], "aéré": ["airy"], "aere": ["airy"], "aérien": ["airy"], "réverbérant": ["echoey", "long"], "reverberante": ["echoey", "long"], "étouffé": ["dark", "dry"], "etouffe": ["dark", "dry"], "doux": ["smooth", "warm"], "douce": ["smooth", "warm"], "dur": ["bright", "echoey"], "dure": ["bright", "echoey"], "vif": ["bright", "echoey"], "vive": ["bright", "echoey"], "perçant": ["harsh", "sharp"], "percant": ["harsh", "sharp"], "aigu": ["sharp", "bright"], "grave": ["boomy"], "mort": ["dry"], "morte": ["dry"], "cathédrale": ["epic", "long", "vast"], "cathedrale": ["epic", "long", "vast"], "église": ["epic", "long", "boomy"], "eglise": ["epic", "long", "boomy"], "grotte": ["boomy", "echoey"], "énorme": ["vast", "large"], "enorme": ["vast", "large"], "vaste": ["vast"], "grand": ["large", "vast"], "grande": ["large", "vast"], "petit": ["small", "intimate"], "petite": ["small", "intimate"], "minuscule": ["intimate", "small"], "exigu": ["small", "dense"], "spacieux": ["airy", "vast"], "spacieuse": ["airy", "vast"], "douillet": ["homey", "intimate", "warm"], "douillette": ["homey", "intimate", "warm"], "accueillant": ["warm", "homey"], "endormi": ["sleepy"], "paisible": ["sleepy"], "calme": ["sleepy"], "grenier": ["loft", "small"], "bois": ["wood"], "boisé": ["wood"], "béton": ["concrete"], "beton": ["concrete"], "pierre": ["concrete"], "plâtre": ["plaster"], "platre": ["plaster"], "amphithéâtre": ["theater"], "amphitheatre": ["theater"], "école": ["education"], "ecole": ["education"], "université": ["education"], "culturel": ["cultural"], "culturelle": ["cultural"], "somber": ["dark"], "moody": ["dark"], "dim": ["dark"], "shadowy": ["dark"], "gloomy": ["dark"], "muted": ["dark", "dry"], "mellow": ["warm"], "crisp": ["bright", "sharp"], "brilliant": ["bright"], "rumbling": ["boomy"], "rich": ["lush"], "close": ["intimate"], "snug": ["intimate"], "reverberant": ["echoey", "long"], "echoing": ["echoey"], "washy": ["echoey", "long"], "silky": ["smooth"], "piercing": ["harsh"], "shrill": ["harsh"], "crowded": ["dense"], "packed": ["dense"], "open": ["airy"], "spacious": ["airy", "vast"], "drowsy": ["sleepy"], "calm": ["sleepy"], "homely": ["homey"], "comfy": ["homey", "intimate"], "giant": ["vast"], "immense": ["vast"], "monumental": ["epic"], "extended": ["long"], "flat": ["dry"], "sterile": ["dry"], "compact": ["small"], "theatre": ["theater"], "timber": ["wood"], "cedar": ["wood"], "cement": ["concrete"], "attic": ["loft", "small"], "cavernous": ["vast", "boomy", "long", "epic"], "cathedral": ["epic", "long", "vast", "boomy"], "churchy": ["epic", "long", "boomy"], "dead": ["dry"], "dry": ["dry"], "bathroom-y": ["bright", "echoey"], "bathroom": ["bright", "echoey"], "tiled": ["bright", "echoey"], "shower": ["bright", "echoey"], "cozy": ["warm", "intimate", "homey"], "cosy": ["warm", "intimate", "homey"], "muffled": ["dark", "dry"], "tinny": ["bright", "harsh"], "muddy": ["boomy", "dark", "dense"], "live": ["long", "echoey", "bright"], "lively": ["long", "echoey", "bright"], "ringing": ["echoey", "long"], "huge": ["vast", "large"], "massive": ["vast", "large"], "enormous": ["vast", "large"], "tiny": ["intimate", "small"], "cramped": ["small", "dense"], "hollow": ["echoey", "airy"], "soft": ["warm", "smooth", "lush"], "glassy": ["bright"], "woody": ["wood"], "wooden": ["wood"], "stone": ["concrete"], "stony": ["concrete"], "institutional": ["bright", "airy", "echoey", "concrete"], "bare": ["bright", "echoey", "airy"], "cluttered": ["dense"], "full": ["lush", "warm"], "voluminous": ["vast", "long"], "wet": ["long", "echoey"], "tight": ["dry", "short"], "warehouse": ["vast", "concrete", "echoey"], "basement": ["dark", "small", "concrete"], "cellar": ["dark", "small", "concrete"], "lofty": ["loft", "airy"]};

  function matchesQuery(s) {
    var q = query.trim().toLowerCase();
    if (!q) return true;
    var hay = haystack(s);
    var tokens = hay.split(/[^a-z0-9]+/).filter(Boolean);
    var wordMatches = function (w, allowFuzzy) {
      if (hay.indexOf(w) !== -1) return true;
      if (!allowFuzzy || w.length < 4) return false;
      return tokens.some(function (t) { return Math.abs(t.length - w.length) <= 1 && editDistance(w, t) <= 1; });
    };
    return q.split(/\s+/).every(function (w) {
      if (wordMatches(w, true)) return true;
      return (SYNONYMS[w] || []).some(function (syn) { return wordMatches(syn, false); });
    });
  }

  function steps(a, b) { return Math.abs(a - b); }

  function distance(ref, other) {
    if (criterion === "reverb") {
      if (!ref.reverbClass || !other.reverbClass) return null;
      return steps(REVERB_ORDER.indexOf(ref.reverbClass), REVERB_ORDER.indexOf(other.reverbClass));
    }
    if (criterion === "size") {
      if (!ref.size || !other.size) return null;
      return steps(SIZE_ORDER.indexOf(ref.size), SIZE_ORDER.indexOf(other.size));
    }
    var pool = criterion === "material" ? "materials" : "character";
    if (!ref[pool].length || !other[pool].length) return null;
    return -other[pool].filter(function (t) { return ref[pool].indexOf(t) !== -1; }).length;
  }

  function matchReason(ref, other) {
    if (criterion === "reverb") {
      if (!other.reverbClass || !ref.reverbClass) return "Reverb not tagged yet";
      var d = steps(REVERB_ORDER.indexOf(ref.reverbClass), REVERB_ORDER.indexOf(other.reverbClass));
      return d === 0 ? "Reverb: " + other.reverbClass + ", same as reference"
        : "Reverb: " + other.reverbClass + ", " + d + " step" + (d > 1 ? "s" : "") + " from " + ref.reverbClass;
    }
    if (criterion === "size") {
      if (!other.size || !ref.size) return "Size not tagged yet";
      var d2 = steps(SIZE_ORDER.indexOf(ref.size), SIZE_ORDER.indexOf(other.size));
      return d2 === 0 ? "Size: " + other.size + ", same as reference"
        : "Size: " + other.size + ", " + d2 + " step" + (d2 > 1 ? "s" : "") + " from " + ref.size;
    }
    var pool = criterion === "material" ? "materials" : "character";
    var label = criterion === "material" ? "material" : "character";
    if (!ref[pool].length || !other[pool].length) return "Not tagged yet";
    var shared = other[pool].filter(function (t) { return ref[pool].indexOf(t) !== -1; });
    return shared.length ? "Shared " + label + ": " + shared.join(", ") : "No shared " + label;
  }

  function reference() {
    return spaces.find(function (s) { return s.id === referenceId; }) || null;
  }

  function decayCurve(s) {
    if (!s.rt60Seconds || !s.reverbClass) {
      return "";
    }
    var W = 280, H = 80, span = Math.min(s.rt60Seconds * 1.25, 8), pts = [];
    for (var i = 0; i <= 56; i++) {
      var t = (span * i) / 56;
      var db = (-60 * t) / s.rt60Seconds;
      pts.push(((t / span) * W).toFixed(1) + "," + (Math.min((-db / 66) * H, H)).toFixed(1));
    }
    var floorY = (60 / 66) * H;
    return '<figure class="curve" role="img" aria-label="Reverb decay for ' + s.name +
      ': falls 60 decibels in ' + s.rt60Seconds + ' seconds">' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<line x1="0" y1="' + floorY + '" x2="' + W + '" y2="' + floorY + '" class="curve-floor"/>' +
      '<polyline points="' + pts.join(" ") + '" class="curve-line"/></svg>' +
      '<figcaption>RT60 ' + s.rt60Seconds + "s, class " + s.reverbClass + ". 0 to -60 dB.</figcaption></figure>";
  }

  function card(s, ref) {
    var isRef = ref && ref.id === s.id;
    var tags = [s.spaceType,
      s.size ? "size: " + s.size : null,
      s.reverbClass ? "reverb: " + s.reverbClass : null]
      .concat(s.materials, s.character).filter(Boolean);
    var html = '<article class="card' + (isRef ? " card-ref" : "") + '">' +
      "<h3>" + s.name + '</h3><p class="place">' + (s.city ? s.city + ", " + s.country : "Location being confirmed") + "</p>";
    html += tags.length
      ? '<p class="chips">' + tags.map(function (t) { return '<span class="chip">' + t + "</span>"; }).join("") + "</p>"
      : '<p class="pending">Acoustic tags in progress.</p>';
    html += "<p>" + s.description + "</p>" + decayCurve(s);
    if (ref && !isRef) html += '<p class="why"><span>Why it matches: </span>' + matchReason(ref, s) + "</p>";
    html += '<div class="actions"><button type="button" class="refbtn" data-id="' + s.id + '">' +
      (isRef ? "Clear reference" : "Find similar spaces") + "</button>";
    html += s.zenodoUrl
      ? '<a class="zenodo" href="' + s.zenodoUrl + '">Zenodo record</a>'
      : '<span class="zenodo-pending">Zenodo record in preparation, DOI lands here when the upload completes.</span>';
    return html + "</div></article>";
  }

  function render() {
    var ref = reference();
    var filtered = spaces.filter(matchesQuery);
    var ordered = filtered;
    if (ref) {
      var rest = filtered.filter(function (s) { return s.id !== ref.id; });
      var comparable = [], pending = [];
      rest.forEach(function (s) {
        var d = distance(ref, s);
        (d === null ? pending : comparable).push({ s: s, d: d });
      });
      comparable.sort(function (a, b) { return a.d - b.d; });
      ordered = (matchesQuery(ref) ? [ref] : [])
        .concat(comparable.map(function (x) { return x.s; }), pending);
    }
    dial.hidden = !ref;
    if (ref) $("dialLegend").textContent = "Spaces similar to " + ref.name + ", by";
    empty.hidden = ordered.length !== 0;
    resultCount.textContent = ordered.length + " of " + spaces.length +
      " space" + (spaces.length === 1 ? "" : "s") +
      (query.trim() ? ' matching "' + query.trim() + '"' : "") +
      (ref ? ", ordered by " + CRITERION_LABELS[criterion] : "");
    results.innerHTML = ordered.map(function (s) { return card(s, ref); }).join("");
    Array.prototype.forEach.call(results.querySelectorAll(".refbtn"), function (btn) {
      btn.addEventListener("click", function () {
        referenceId = (referenceId === btn.getAttribute("data-id")) ? null : btn.getAttribute("data-id");
        render();
      });
    });
  }

  qInput.addEventListener("input", function () { query = qInput.value; render(); });
  $("clearSearch").addEventListener("click", function () { qInput.value = ""; query = ""; render(); qInput.focus(); });
  Array.prototype.forEach.call(dial.querySelectorAll("[data-criterion]"), function (btn) {
    btn.addEventListener("click", function () {
      criterion = btn.getAttribute("data-criterion");
      Array.prototype.forEach.call(dial.querySelectorAll("[data-criterion]"), function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      render();
    });
  });

  render();
})();

/* Let the title mascot look toward a mouse without reacting to touch. */
(function () {
  "use strict";

  var face = document.querySelector(".title-face");
  if (!face) return;
  var pupils = Array.from(face.querySelectorAll(".title-face-pupil"), function (pupil) {
    var center = pupil.querySelector("circle");
    return { node: pupil, x: center.cx.baseVal.value, y: center.cy.baseVal.value };
  });
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reach = 7; // SVG units. Pupil radius plus reach stays inside either eye.
  var frame = 0;
  var x, y;

  function look() {
    frame = 0;
    var matrix = face.getScreenCTM();
    if (!matrix) return;
    var cursor = new DOMPoint(x, y).matrixTransform(matrix.inverse());
    pupils.forEach(function (eye) {
      var dx = cursor.x - eye.x, dy = cursor.y - eye.y;
      var factor = reach / Math.max(52, Math.hypot(dx, dy));
      eye.node.style.transform = "translate(" + (dx * factor) + "px, " + (dy * factor) + "px)";
    });
  }

  function reset() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    pupils.forEach(function (eye) { eye.node.style.removeProperty("transform"); });
  }

  window.addEventListener("pointermove", function (event) {
    if (event.pointerType !== "mouse" || reducedMotion.matches) return;
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = window.requestAnimationFrame(look);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", reset);
  window.addEventListener("blur", reset);
  reducedMotion.addEventListener("change", reset);
})();
