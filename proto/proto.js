// Makes the wireframe boards clickable. The flow map in flows.js says, per
// board, where each control leads; this file only carries out what it says.
// Every board still reads correctly when this script does not run.
(function () {
  "use strict";

  var doc = window.document;
  var FLOWS = window.TE_FLOWS || { boards: {}, common: [], menus: {} };
  var page = decodeURIComponent(
    window.location.pathname.split("/").pop() || "",
  );
  var BOARD = page.replace(/\.html$/, "");
  var CONF = FLOWS.boards[BOARD] || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- small helpers ----------

  function text(el) {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }

  function store(kind, key, value) {
    try {
      var s = kind === "local" ? window.localStorage : window.sessionStorage;
      if (value === undefined) return s.getItem(key);
      if (value === null) s.removeItem(key);
      else s.setItem(key, value);
    } catch {
      return null;
    }
    return null;
  }

  function boardUrl(name) {
    var parts = name.split("#");
    return parts[0] + ".html" + (parts[1] ? "#" + parts[1] : "");
  }

  // A decision on a signal other than the one drawn: the boards of that path
  // show its name in place of the drawn one ("the subject").
  var SUBJECT = FLOWS.subject || { base: "", keep: [], apply: [], detail: [] };

  function setSubject(name) {
    store("session", "te-subject", name && name !== SUBJECT.base ? name : null);
  }

  function go(name, arrivalToast, status) {
    if (arrivalToast)
      store("session", "te-toast", JSON.stringify(arrivalToast));
    if (status) store("session", "te-status", status);
    var target = name.split("#")[0];
    if (
      SUBJECT.detail.indexOf(BOARD) >= 0 &&
      SUBJECT.keep.indexOf(target) >= 0
    ) {
      var h1 = doc.querySelector("main h1");
      setSubject(h1 ? text(h1) : null);
    }
    window.location.href = boardUrl(name);
  }

  function isTyping(el) {
    if (!el) return false;
    var tag = el.tagName;
    if (
      tag === "INPUT" &&
      /^(radio|checkbox|file|button|submit|reset)$/.test(el.type)
    )
      return false;
    return (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      el.isContentEditable === true
    );
  }

  function disabled(el) {
    return (
      el.disabled === true ||
      el.getAttribute("aria-disabled") === "true" ||
      el.hasAttribute("disabled")
    );
  }

  // ---------- themes ----------

  var TOKENS = {
    light: {
      surface: "#fbfaf7",
      raised: "#ffffff",
      sunken: "#f1efe9",
      text: "#1d1b18",
      muted: "#5c574f",
      line: "#d9d5cb",
      control: "#8a8478",
      accent: "#1e4f8a",
      "on-accent": "#ffffff",
      "accent-soft": "#e3ecf6",
      rise: "#0f6b52",
      fall: "#9c3428",
      warn: "#7a5200",
      "warn-soft": "#fbf0d6",
      gap: "#e6e2d8",
      "logo-star": "#a5382a",
    },
    dark: {
      surface: "#171614",
      raised: "#201f1c",
      sunken: "#100f0e",
      text: "#f2efe8",
      muted: "#b3ada1",
      line: "#3a3833",
      control: "#7f796e",
      accent: "#8db8ec",
      "on-accent": "#10233b",
      "accent-soft": "#1e3049",
      rise: "#6cc9ab",
      fall: "#f0998c",
      warn: "#e8be68",
      "warn-soft": "#3a2e12",
      gap: "#2c2a26",
      "logo-star": "#f0a08f",
    },
    hc: {
      surface: "#ffffff",
      raised: "#ffffff",
      sunken: "#ffffff",
      text: "#000000",
      muted: "#333333",
      line: "#000000",
      control: "#000000",
      accent: "#003a80",
      "on-accent": "#ffffff",
      "accent-soft": "#ffffff",
      rise: "#004d38",
      fall: "#7a1005",
      warn: "#5c3d00",
      "warn-soft": "#ffffff",
      gap: "#d0d0d0",
      "logo-star": "#7a1005",
    },
  };
  var THEME_NAMES = {
    auto: "خودکار",
    light: "روشن",
    dark: "تیره",
    hc: "کنتراست بالا",
  };

  // The light value of each token, to find tokens in the light boards.
  var LIGHT_TO_TOKEN = {};
  Object.keys(TOKENS.light).forEach(function (name) {
    var v = TOKENS.light[name];
    if (!LIGHT_TO_TOKEN[v]) LIGHT_TO_TOKEN[v] = name;
  });

  function hex2(n) {
    var h = Number(n).toString(16);
    return h.length === 1 ? "0" + h : h;
  }

  function toHex(color) {
    var m = /^#([0-9a-f]{3})$/i.exec(color);
    if (m) {
      return (
        "#" +
        m[1]
          .split("")
          .map(function (c) {
            return c + c;
          })
          .join("")
          .toLowerCase()
      );
    }
    if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase();
    m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color);
    if (m) return "#" + hex2(m[1]) + hex2(m[2]) + hex2(m[3]);
    return null;
  }

  // Maps every token color in a CSS value to the chosen theme. The property
  // decides between the two light tokens that share white.
  function mapValue(prop, value, theme) {
    var palette = TOKENS[theme];
    var own = prop.indexOf("--") === 0 ? prop.slice(2) : null;
    return value.replace(
      /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/gi,
      function (found) {
        var hex = toHex(found);
        if (!hex) return found;
        var token = own && palette[own] ? own : LIGHT_TO_TOKEN[hex];
        if (!token) return found;
        if (
          token === "raised" &&
          (prop === "color" || prop === "--on-accent")
        ) {
          token = "on-accent";
        }
        if (/^rgba/i.test(found)) {
          var alpha = /,\s*([\d.]+)\s*\)$/.exec(found);
          var t = palette[token];
          if (alpha) {
            return (
              "rgba(" +
              parseInt(t.slice(1, 3), 16) +
              ", " +
              parseInt(t.slice(3, 5), 16) +
              ", " +
              parseInt(t.slice(5, 7), 16) +
              ", " +
              alpha[1] +
              ")"
            );
          }
        }
        return palette[token];
      },
    );
  }

  function mapCss(css, theme) {
    return css.replace(
      /(^|[;{\s])(--[a-z-]+|[a-z-]+)(\s*:\s*)([^;{}]+)/gi,
      function (all, lead, prop, colon, value) {
        return lead + prop + colon + mapValue(prop.toLowerCase(), value, theme);
      },
    );
  }

  var originals = null;

  function collectOriginals() {
    originals = { styles: [], attrs: [], sheets: [] };
    doc.querySelectorAll("[style]").forEach(function (el) {
      if (el.closest("[data-te-ui]")) return;
      originals.styles.push([el, el.getAttribute("style")]);
    });
    doc.querySelectorAll("[fill],[stroke],[stop-color]").forEach(function (el) {
      ["fill", "stroke", "stop-color"].forEach(function (a) {
        if (el.hasAttribute(a))
          originals.attrs.push([el, a, el.getAttribute(a)]);
      });
    });
    doc.querySelectorAll("style:not([data-te-ui])").forEach(function (el) {
      originals.sheets.push([el, el.textContent]);
    });
  }

  function systemTheme() {
    if (window.matchMedia("(prefers-contrast: more)").matches) return "hc";
    if (window.matchMedia("(prefers-color-scheme: dark)").matches)
      return "dark";
    return "light";
  }

  function chosenTheme() {
    var t = store("local", "te-theme");
    return THEME_NAMES[t] ? t : "auto";
  }

  function applyTheme() {
    var base = CONF.theme || "light";
    var choice = chosenTheme();
    var theme = choice === "auto" ? systemTheme() : choice;
    doc.documentElement.setAttribute(
      "data-te-theme",
      base === "light" ? theme : base,
    );
    if (base !== "light") return;
    if (!originals) {
      if (theme === "light") return;
      collectOriginals();
    }
    originals.styles.forEach(function (o) {
      o[0].setAttribute(
        "style",
        theme === "light" ? o[1] : mapCss(o[1], theme),
      );
    });
    originals.attrs.forEach(function (o) {
      o[0].setAttribute(
        o[1],
        theme === "light" ? o[2] : mapValue(o[1], o[2], theme),
      );
    });
    originals.sheets.forEach(function (o) {
      o[0].textContent = theme === "light" ? o[1] : mapCss(o[1], theme);
    });
    doc.documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
    doc.documentElement.style.backgroundColor =
      theme === "light" ? "" : TOKENS[theme].surface;
  }

  function setTheme(choice) {
    store("local", "te-theme", choice);
    var base = CONF.theme || "light";
    var theme = choice === "auto" ? systemTheme() : choice;
    if (base !== "light" && theme !== base && CONF.themeBoards) {
      go(CONF.themeBoards[theme] || CONF.themeBoards.light);
      return;
    }
    applyTheme();
    labelThemeButtons();
    toast("نما: " + THEME_NAMES[choice]);
  }

  function labelThemeButtons() {
    var choice = chosenTheme();
    var shown = CONF.theme && CONF.theme !== "light" ? CONF.theme : choice;
    controls().forEach(function (el) {
      if (/^نما:/.test(text(el))) el.textContent = "نما: " + THEME_NAMES[shown];
    });
  }

  // ---------- shared interface parts: toast and menus ----------

  function injectStyle() {
    var css = [
      ":root{--te-raised:#ffffff;--te-text:#1d1b18;--te-muted:#5c574f;--te-line:#d9d5cb;--te-control:#8a8478;--te-accent:#1e4f8a;--te-accent-soft:#e3ecf6}",
      ":root[data-te-theme=dark]{--te-raised:#201f1c;--te-text:#f2efe8;--te-muted:#b3ada1;--te-line:#3a3833;--te-control:#7f796e;--te-accent:#8db8ec;--te-accent-soft:#1e3049}",
      ":root[data-te-theme=hc]{--te-raised:#ffffff;--te-text:#000000;--te-muted:#333333;--te-line:#000000;--te-control:#000000;--te-accent:#003a80;--te-accent-soft:#ffffff}",
      "[data-te-row]{cursor:pointer}",
      "[data-te-row]:hover>*{background:var(--te-accent-soft)}",
      "[data-te-row]:focus-within{outline:2px solid var(--te-accent);outline-offset:-2px}",
      "[data-te-card]{cursor:pointer}",
      "[data-te-card]:focus-within{outline:2px solid var(--te-accent);outline-offset:2px}",
      ".te-toast{position:fixed;inset-block-end:24px;inset-inline-start:24px;z-index:1000;max-width:min(480px,calc(100vw - 48px));box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:12px 16px;border:1px solid var(--te-control);border-radius:10px;background:var(--te-raised);color:var(--te-text);font:15px/24px Vazirmatn,system-ui,sans-serif;box-shadow:rgba(29,27,24,0.16) 0 8px 32px}",
      ".te-toast[hidden]{display:none}",
      ".te-toast button,.te-menu [role^=menuitem]{font:inherit;color:var(--te-accent);background:none;border:0;min-height:40px;padding:8px 12px;border-radius:6px;cursor:pointer}",
      ".te-toast button{border:1px solid var(--te-control);color:var(--te-text)}",
      ".te-menu{position:absolute;z-index:1001;min-width:200px;box-sizing:border-box;display:flex;flex-direction:column;padding:4px;border:1px solid var(--te-control);border-radius:10px;background:var(--te-raised);box-shadow:rgba(29,27,24,0.16) 0 8px 32px;font:15px/24px Vazirmatn,system-ui,sans-serif}",
      ".te-menu [role^=menuitem]{display:flex;align-items:center;gap:8px;text-align:start;color:var(--te-text);width:100%}",
      ".te-menu [role^=menuitem]:hover,.te-menu [role^=menuitem]:focus{background:var(--te-accent-soft)}",
      ".te-menu .te-check{inline-size:16px;color:var(--te-accent)}",
      ".te-menu .te-note{padding:8px 12px;font-size:13px;line-height:20px;color:var(--te-muted)}",
      ".te-toast :focus-visible,.te-menu :focus-visible{outline:2px solid var(--te-accent);outline-offset:2px}",
      ".te-evidence{margin-block:8px;padding:12px 16px;border:1px solid var(--te-line);border-radius:10px;background:var(--te-raised);font-size:15px;line-height:24px}",
      "@media (prefers-reduced-motion:no-preference){.te-toast,.te-menu{transition:opacity 120ms}}",
    ].join("\n");
    var style = doc.createElement("style");
    style.setAttribute("data-te-ui", "");
    style.textContent = css;
    doc.head.appendChild(style);
  }

  var toastBox = null;
  var toastTimer = null;

  function toast(message, action) {
    if (!toastBox) {
      toastBox = doc.createElement("div");
      toastBox.className = "te-toast";
      toastBox.setAttribute("role", "status");
      toastBox.setAttribute("data-te-ui", "");
      toastBox.hidden = true;
      doc.body.appendChild(toastBox);
    }
    toastBox.textContent = "";
    var span = doc.createElement("span");
    span.textContent = message;
    toastBox.appendChild(span);
    if (action) {
      var b = doc.createElement("button");
      b.type = "button";
      b.textContent = action.label;
      b.addEventListener("click", function () {
        go(action.go, action.toast);
      });
      toastBox.appendChild(b);
    }
    toastBox.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(
      function () {
        toastBox.hidden = true;
      },
      action ? 10000 : 5000,
    );
  }

  var openMenuState = null;
  var swapped = new WeakMap();

  function closeMenu(returnFocus) {
    if (!openMenuState) return;
    var s = openMenuState;
    openMenuState = null;
    s.menu.remove();
    s.trigger.setAttribute("aria-expanded", "false");
    if (returnFocus) s.trigger.focus();
  }

  function openMenu(trigger, items, label) {
    if (openMenuState && openMenuState.trigger === trigger) {
      closeMenu(true);
      return;
    }
    closeMenu(false);
    var menu = doc.createElement("div");
    menu.className = "te-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("data-te-ui", "");
    menu.setAttribute(
      "aria-label",
      label || text(trigger).replace("▾", "").trim(),
    );
    var radio = items.some(function (i) {
      return i.checked !== undefined;
    });
    items.forEach(function (item) {
      if (item.note) {
        var n = doc.createElement("p");
        n.className = "te-note";
        n.textContent = item.note;
        menu.appendChild(n);
        return;
      }
      var b = doc.createElement("button");
      b.type = "button";
      b.setAttribute("role", radio ? "menuitemradio" : "menuitem");
      if (radio)
        b.setAttribute("aria-checked", item.checked ? "true" : "false");
      b.tabIndex = -1;
      var mark = doc.createElement("span");
      mark.className = "te-check";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = item.checked ? "✓" : "";
      b.appendChild(mark);
      b.appendChild(doc.createTextNode(item.label));
      b.addEventListener("click", function () {
        closeMenu(true);
        item.run();
      });
      menu.appendChild(b);
    });
    doc.body.appendChild(menu);
    var r = trigger.getBoundingClientRect();
    var top = r.bottom + window.scrollY + 4;
    var width = menu.offsetWidth;
    var right = r.right + window.scrollX;
    var leftEdge = Math.max(
      8,
      Math.min(right - width, window.innerWidth - width - 8),
    );
    menu.style.top = top + "px";
    menu.style.left = leftEdge + "px";
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", "true");
    openMenuState = { menu: menu, trigger: trigger };
    var first =
      menu.querySelector("[aria-checked=true]") ||
      menu.querySelector("[role^=menuitem]");
    if (first) first.focus();
  }

  function menuKeys(e) {
    if (!openMenuState) return false;
    var items = Array.prototype.slice.call(
      openMenuState.menu.querySelectorAll("[role^=menuitem]"),
    );
    var i = items.indexOf(doc.activeElement);
    if (e.key === "Escape") {
      closeMenu(true);
    } else if (e.key === "ArrowDown") {
      items[(i + 1) % items.length].focus();
    } else if (e.key === "ArrowUp") {
      items[(i - 1 + items.length) % items.length].focus();
    } else if (e.key === "Home") {
      items[0].focus();
    } else if (e.key === "End") {
      items[items.length - 1].focus();
    } else if (e.key === "Tab") {
      closeMenu(false);
      return false;
    } else {
      return false;
    }
    e.preventDefault();
    return true;
  }

  // ---------- menus that the flow map does not need to name ----------

  function notDrawn(what) {
    return function () {
      toast(what + " در این وایرفریم‌ها کشیده نشده است.");
    };
  }

  function choiceMenu(trigger, prefix, choices, onPick) {
    var current = text(trigger).replace(prefix, "").replace("▾", "").trim();
    openMenu(
      trigger,
      choices.map(function (c) {
        return {
          label: c,
          checked: c === current,
          run: function () {
            onPick(c, current);
          },
        };
      }),
      prefix.replace(":", "").trim(),
    );
  }

  function headerMenu(trigger) {
    var t = text(trigger);
    var M = FLOWS.menus || {};
    if (/^نما:/.test(t)) {
      var choice =
        CONF.theme && CONF.theme !== "light" ? CONF.theme : chosenTheme();
      openMenu(
        trigger,
        ["auto", "light", "dark", "hc"].map(function (k) {
          return {
            label: THEME_NAMES[k],
            checked: k === choice,
            run: function () {
              setTheme(k);
            },
          };
        }),
        "نما",
      );
      return true;
    }
    if (/^زبان:/.test(t) || t === "English") {
      if (t === "English") {
        notDrawn("صفحه‌های انگلیسی")();
        return true;
      }
      choiceMenu(trigger, "زبان:", ["فارسی", "English"], function (c, cur) {
        if (c !== cur) notDrawn("صفحه‌های انگلیسی")();
      });
      return true;
    }
    var filters = M.filters || {};
    for (var key in filters) {
      if (t.indexOf(key) === 0) {
        var prefix = key;
        choiceMenu(trigger, prefix + ":", filters[key], function (c) {
          trigger.textContent = prefix + ": " + c + " ▾";
          toast(
            "در محصول، فهرست با «" +
              c +
              "» پالایش می‌شود و پالایه در نشانی صفحه می‌ماند.",
          );
        });
        return true;
      }
    }
    var switchers = M.switchers || {};
    for (var s in switchers) {
      if (t.indexOf(s) === 0 && t.indexOf("▾") > 0) {
        var conf = switchers[s];
        choiceMenu(trigger, s, conf.choices, function (c, cur) {
          if (c === cur) return;
          if (conf.go && conf.go[c]) go(conf.go[c]);
          else notDrawn(conf.what.replace("{}", c))();
        });
        return true;
      }
    }
    if (t.indexOf("▾") > 0 && trigger.closest("header")) {
      openMenu(
        trigger,
        (M.account || []).map(function (i) {
          return {
            label: i.label,
            run: function () {
              go(i.go);
            },
          };
        }),
        "حساب",
      );
      return true;
    }
    return false;
  }

  // ---------- the flow map ----------

  function controls() {
    return Array.prototype.slice
      .call(doc.querySelectorAll("a, button, [role=button], summary"))
      .filter(function (el) {
        return !el.closest("[data-te-ui]");
      });
  }

  // A rule's key is the start of the control's text, with "@n" for the n-th
  // control that starts with it.
  function ruleFor(el) {
    var t = text(el);
    var lists = [CONF.c || [], FLOWS.common || []];
    for (var l = 0; l < lists.length; l++) {
      var rules = lists[l];
      for (var i = 0; i < rules.length; i++) {
        var key = rules[i][0];
        var nth = 0;
        var at = key.lastIndexOf("@");
        if (at > 0) {
          nth = parseInt(key.slice(at + 1), 10) - 1;
          key = key.slice(0, at);
        }
        if (t !== key && t.indexOf(key + " ") !== 0 && t.indexOf(key) !== 0)
          continue;
        if (at > 0) {
          var same = controls().filter(function (c) {
            var ct = text(c);
            return ct === key || ct.indexOf(key) === 0;
          });
          if (same[nth] !== el) continue;
        }
        return l === 0
          ? { action: rules[i][1], index: i }
          : { action: rules[i][1] };
      }
    }
    return null;
  }

  function run(action, el) {
    if (typeof action === "string") {
      go(action);
      return;
    }
    if (action.go) {
      go(action.go, action.toast, action.status);
      return;
    }
    if (action.press) {
      var on = el.getAttribute("aria-pressed") !== "true";
      el.setAttribute("aria-pressed", on ? "true" : "false");
      if (action.press !== true)
        toast(on ? action.press : action.unpress || action.press);
      return;
    }
    if (action.select) {
      var group = el.parentElement;
      group.querySelectorAll("a, button").forEach(function (b) {
        if (b === el) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
        b.style.fontWeight = b === el ? "600" : "";
      });
      if (typeof action.select === "string") toast(action.select);
      return;
    }
    if (action.done) {
      el.textContent = action.done;
      el.setAttribute("aria-disabled", "true");
      if (action.toast) toast(action.toast);
      return;
    }
    if (action.swap) {
      var old = text(el);
      el.textContent = action.swap;
      var row = el.closest("li, tr");
      if (row) row.style.opacity = row.style.opacity ? "" : "0.6";
      swapped.set(el, {
        swap: old,
        toast: action.back || action.toast,
        back: action.toast,
      });
      if (action.toast) toast(action.toast);
      return;
    }
    if (action.menu) {
      openMenu(
        el,
        action.menu.map(function (m) {
          return {
            label: m.label,
            checked: m.checked,
            run: function () {
              if (m.go) go(m.go, m.toast);
              else if (m.toast) toast(m.toast);
            },
          };
        }),
        action.label,
      );
      return;
    }
    if (action.toast) toast(action.toast, action.action);
  }

  // ---------- in-place behaviors ----------

  // Only one piece of evidence is open on a page at a time.
  function setEvidence(ref, on) {
    ref.setAttribute("aria-expanded", on ? "true" : "false");
    var sentence = ref.previousElementSibling;
    if (sentence && sentence.classList.contains("s"))
      sentence.classList.toggle("s-on", on);
    var id = ref.getAttribute("aria-controls");
    var aside = id ? doc.getElementById(id) : null;
    if (aside) {
      aside.hidden = !on;
      aside.style.display = on ? "" : "none";
    }
    return aside;
  }

  function evidence(ref) {
    var open = ref.getAttribute("aria-expanded") === "true";
    doc.querySelectorAll("button.ref[aria-expanded]").forEach(function (b) {
      setEvidence(b, false);
    });
    doc.querySelectorAll(".te-evidence").forEach(function (m) {
      m.remove();
    });
    if (open) return;
    if (setEvidence(ref, true)) return;
    var n = text(ref).replace(/[[\]]/g, "");
    var digits = "۰۱۲۳۴۵۶۷۸۹";
    var index = parseInt(
      n.replace(/[۰-۹]/g, function (d) {
        return String(digits.indexOf(d));
      }),
      10,
    );
    var source = doc.querySelectorAll("ol.sources > li")[index - 1];
    var box = doc.createElement("div");
    box.className = "te-evidence";
    box.setAttribute("data-te-ui", "");
    box.setAttribute("role", "note");
    box.textContent =
      "[" +
      n +
      "] " +
      (source ? text(source).replace("دیدن در منبع", "").trim() : "");
    var para = ref.closest("p") || ref.parentElement;
    para.insertAdjacentElement("afterend", box);
  }

  function feedback(btn) {
    var group = btn.closest(".feedback, [role=group]");
    if (!group) return false;
    var answers = group.querySelectorAll("button[aria-pressed]");
    if (btn.hasAttribute("aria-pressed")) {
      answers.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      toast(
        "پاسخ شما ثبت شد: «" +
          text(btn) +
          "». با پاسخ دیگری جای آن را می‌گیرد.",
      );
      return true;
    }
    if (/^پس گرفتن پاسخ/.test(text(btn))) {
      answers.forEach(function (b) {
        b.setAttribute("aria-pressed", "false");
      });
      toast("پاسخ شما پس گرفته شد.");
      return true;
    }
    return false;
  }

  // ---------- rows and cards ----------

  function realHref(a) {
    var h = a.getAttribute("href");
    return h && h !== "#" && h.charAt(0) !== "#" ? h : null;
  }

  function makeRow(row, target, kind) {
    var link = null;
    row.querySelectorAll("a[href]").forEach(function (a) {
      if (!link && realHref(a)) link = a;
    });
    if (!link && target) {
      var cell = row.querySelector("th") || row.querySelector("td") || row;
      link = doc.createElement("a");
      link.href = boardUrl(target);
      link.style.color = "inherit";
      while (cell.firstChild) link.appendChild(cell.firstChild);
      cell.appendChild(link);
    }
    if (!link) return;
    if (target) link.setAttribute("href", boardUrl(target));
    row.setAttribute(kind === "card" ? "data-te-card" : "data-te-row", "");
    row.addEventListener("click", function (e) {
      if (
        e.target.closest("a, button, input, select, textarea, label, summary")
      )
        return;
      link.click();
    });
  }

  function wireRows() {
    var rules = CONF.rows || [];
    rules.forEach(function (r) {
      var nodes = doc.querySelectorAll(r[0]);
      nodes.forEach(function (row, i) {
        var t = Array.isArray(r[1]) ? r[1][i] : r[1];
        if (t !== null) makeRow(row, t || null, r[2]);
      });
    });
    if (CONF.autoRows === false) return;
    doc.querySelectorAll("tbody tr").forEach(function (tr) {
      if (tr.hasAttribute("data-te-row")) return;
      var links = Array.prototype.filter.call(
        tr.querySelectorAll("a[href]"),
        realHref,
      );
      if (links.length) makeRow(tr, null);
    });
  }

  // ---------- keys ----------

  function rowLinks() {
    var list = CONF.list
      ? doc.querySelectorAll(CONF.list)
      : doc.querySelectorAll("[data-te-row], [data-te-card]");
    return Array.prototype.map
      .call(list, function (r) {
        return r.tagName === "A" ? r : r.querySelector("a[href]");
      })
      .filter(Boolean);
  }

  function clickByText(start) {
    var el = controls().filter(function (c) {
      return text(c).indexOf(start) === 0 && !disabled(c);
    })[0];
    if (el) el.click();
    return Boolean(el);
  }

  // The row last moved to with J and K: decisions by key act on it.
  var lastRow = -1;

  function rowName(link) {
    var walker = doc.createTreeWalker(link, window.NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      var t = node.nodeValue.replace(/\s+/g, " ").trim();
      if (t) return t;
    }
    return "";
  }

  function dialog() {
    return doc.querySelector("[role=dialog][aria-modal=true]");
  }

  // Esc in a dialog presses its cancel, or its way back.
  function dialogEscape(e) {
    var d = dialog();
    if (!d || e.key !== "Escape") return false;
    var out = Array.prototype.filter.call(
      d.querySelectorAll("a, button"),
      function (c) {
        return /^(انصراف|بازگشت|بستن)/.test(text(c));
      },
    )[0];
    if (!out) return false;
    e.preventDefault();
    out.click();
    return true;
  }

  function onKey(e) {
    if (menuKeys(e)) return;
    if (dialogEscape(e)) return;
    if (isTyping(e.target) || e.ctrlKey || e.metaKey) return;
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.altKey) {
      var alt = (CONF.altKeys || {})[
        e.code === "ArrowUp"
          ? "ArrowUp"
          : e.code === "ArrowDown"
            ? "ArrowDown"
            : key
      ];
      if (alt && clickByText(alt)) e.preventDefault();
      return;
    }
    if (key === "j" || key === "k") {
      var links = rowLinks();
      if (!links.length) return;
      var i = links.indexOf(doc.activeElement);
      var next = key === "j" ? i + 1 : i - 1;
      if (i < 0) next = key === "j" ? 0 : links.length - 1;
      next = Math.max(0, Math.min(links.length - 1, next));
      links[next].focus();
      lastRow = next;
      e.preventDefault();
      return;
    }
    if (key === "?") {
      go("00-state-keys");
      return;
    }
    if (key === "f") {
      var f = controls().filter(function (c) {
        return /^وضعیت:/.test(text(c));
      })[0];
      if (f) {
        f.click();
        e.preventDefault();
      }
      return;
    }
    var keys = CONF.keys || {};
    if (keys[key]) {
      var k = keys[key];
      if (k.radio) {
        var radios = doc.querySelectorAll(k.radio);
        var r = radios[parseInt(key, 10) - 1];
        if (r) {
          r.click();
          r.focus();
        }
      } else {
        if (CONF.list) {
          var rows = rowLinks();
          var at = rows.indexOf(doc.activeElement);
          if (at < 0) at = lastRow;
          setSubject(at > 0 ? rowName(rows[at]) : null);
        }
        clickByText(k);
      }
      e.preventDefault();
    }
  }

  // ---------- clicks ----------

  function onClick(e) {
    var el = e.target.closest("a, button, [role=button], summary");
    if (!el || el.closest("[data-te-ui]")) {
      if (openMenuState && !e.target.closest(".te-menu")) closeMenu(false);
      return;
    }
    if (openMenuState && el !== openMenuState.trigger) closeMenu(false);
    if (disabled(el)) {
      e.preventDefault();
      return;
    }
    var found = ruleFor(el);
    var rule = swapped.get(el) || (found && found.action);
    if (rule) {
      e.preventDefault();
      run(rule, el);
      return;
    }
    if (el.tagName === "SUMMARY") return;
    if (el.tagName === "BUTTON" && headerMenu(el)) {
      e.preventDefault();
      return;
    }
    if (el.classList.contains("ref") && el.hasAttribute("aria-expanded")) {
      e.preventDefault();
      evidence(el);
      return;
    }
    if (el.tagName === "BUTTON" && feedback(el)) {
      e.preventDefault();
      return;
    }
    if (el.hasAttribute("aria-pressed")) {
      e.preventDefault();
      el.setAttribute(
        "aria-pressed",
        el.getAttribute("aria-pressed") === "true" ? "false" : "true",
      );
      return;
    }
    if (el.tagName === "A" && realHref(el)) return;
    // Nothing in the map: say so, so a missing rule is easy to find.
    e.preventDefault();
    el.setAttribute("data-te-unmapped", "");
    toast("این کار در نقشه‌ی جریان وایرفریم‌ها نیامده است.");
  }

  // ---------- start ----------

  function arrive() {
    var status = store("session", "te-status");
    if (status) {
      store("session", "te-status", null);
      var line = doc.querySelector("main [role=status] > span");
      if (line) line.textContent = status;
    }
    var subject = store("session", "te-subject");
    if (subject && SUBJECT.apply.indexOf(BOARD) >= 0) {
      var walker = doc.createTreeWalker(doc.body, window.NodeFilter.SHOW_TEXT);
      // The two names trade places, so the drawn one can stand for the other.
      var swap = function (t) {
        return t
          .split(SUBJECT.base)
          .map(function (part) {
            return part.split(subject).join(SUBJECT.base);
          })
          .join(subject);
      };
      var node;
      while ((node = walker.nextNode())) {
        var v = node.nodeValue;
        if (v.indexOf(SUBJECT.base) >= 0 || v.indexOf(subject) >= 0)
          node.nodeValue = swap(v);
      }
      doc.title = swap(doc.title);
    }
    if (SUBJECT.keep.indexOf(BOARD) < 0) setSubject(null);
    var d = dialog();
    if (d) {
      var field = Array.prototype.filter.call(
        d.querySelectorAll("input, textarea, select"),
        function (f) {
          return (
            !f.disabled && f.type !== "hidden" && f.getClientRects().length
          );
        },
      )[0];
      if (field && field.type === "radio") {
        var checked = d.querySelector(
          "input[name='" + field.name + "']:checked",
        );
        if (checked) field = checked;
      }
      if (!field) {
        field = d.querySelector("h1, h2, h3") || d;
        field.setAttribute("tabindex", "-1");
      }
      field.focus({ preventScroll: true });
    }
  }

  // Rules that match no control, and rules that send a real link somewhere
  // other than its href. The click-through check reports both.
  function audit() {
    var used = {};
    var overrides = [];
    controls().forEach(function (el) {
      var found = ruleFor(el);
      if (!found || found.index === undefined) return;
      used[found.index] = true;
      var a = found.action;
      var target = typeof a === "string" ? a : a.go;
      var href = el.tagName === "A" ? realHref(el) : null;
      if (
        href &&
        (!target || href.split("#")[0] !== boardUrl(target).split("#")[0])
      )
        overrides.push(
          text(el) +
            ": " +
            href +
            " → " +
            (target ? boardUrl(target) : "in place"),
        );
    });
    var unused = (CONF.c || [])
      .filter(function (r, i) {
        return !used[i];
      })
      .map(function (r) {
        return r[0];
      });
    return { unused: unused, overrides: overrides };
  }

  function start() {
    injectStyle();
    applyTheme();
    labelThemeButtons();
    wireRows();
    doc.querySelectorAll("header button").forEach(function (b) {
      if (text(b).indexOf("▾") > 0 || /^(زبان|نما):/.test(text(b))) {
        b.setAttribute("aria-haspopup", "menu");
        b.setAttribute("aria-expanded", "false");
      }
    });
    doc.addEventListener("click", onClick);
    doc.addEventListener("keydown", onKey);
    arrive();
    var waiting = store("session", "te-toast");
    if (waiting) {
      store("session", "te-toast", null);
      try {
        var t = JSON.parse(waiting);
        if (typeof t === "string") toast(t);
        else toast(t.text, { label: t.label, go: t.go, toast: t.toast });
      } catch {
        toast(waiting);
      }
    }
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) {
      mq.addEventListener("change", function () {
        if (chosenTheme() === "auto") applyTheme();
      });
    }
    try {
      if (window.parent !== window) {
        window.parent.postMessage({ teBoard: BOARD }, "*");
      }
    } catch {
      // The gallery cannot be told; the board still works.
    }
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  window.TE_PROTO = {
    board: BOARD,
    toast: toast,
    reduceMotion: reduceMotion,
    audit: audit,
  };
})();
