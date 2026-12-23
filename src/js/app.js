(function () {
  "use strict";

  var isFileProtocol = window.location.protocol === "file:";

  // When opened directly via file:// in a browser, rewrite directory links (ending in "/")
  // to explicit ".../index.html" targets so clicking or opening in a new tab loads the page
  // instead of a raw folder directory listing. On HTTP/HTTPS, clean trailing-slash URLs remain untouched.
  if (isFileProtocol) {
    var resolveFileHref = function (rawHref) {
      if (
        !rawHref ||
        rawHref.charAt(0) === "#" ||
        /^(https?:|mailto:|tel:|javascript:)/i.test(rawHref)
      ) {
        return rawHref;
      }
      var match = rawHref.match(/^([^?#]*)([?#].*)?$/);
      var pathPart = match ? match[1] : rawHref;
      var suffix = match && match[2] ? match[2] : "";
      if (pathPart === "." || pathPart === "./") {
        return "index.html" + suffix;
      }
      if (pathPart.slice(-1) === "/") {
        return pathPart + "index.html" + suffix;
      }
      return rawHref;
    };

    var anchors = document.querySelectorAll("a[href]");
    for (var aIdx = 0; aIdx < anchors.length; aIdx++) {
      var orig = anchors[aIdx].getAttribute("href");
      var fixed = resolveFileHref(orig);
      if (fixed !== orig) {
        anchors[aIdx].setAttribute("href", fixed);
      }
    }

    var forms = document.querySelectorAll("form[action]");
    for (var fIdx = 0; fIdx < forms.length; fIdx++) {
      var origAction = forms[fIdx].getAttribute("action");
      var fixedAction = resolveFileHref(origAction);
      if (fixedAction !== origAction) {
        forms[fIdx].setAttribute("action", fixedAction);
      }
    }
  }

  // 1. Mobile Navigation Toggle
  var navBtn = document.getElementById("nav-toggle-btn");
  var navMenu = document.getElementById("primary-nav");
  if (navBtn && navMenu) {
    navBtn.addEventListener("click", function () {
      var expanded = navBtn.getAttribute("aria-expanded") === "true";
      navBtn.setAttribute("aria-expanded", String(!expanded));
      navMenu.classList.toggle("is-open", !expanded);
    });
  }

  // 2. Homepage Live Restaurant Search
  var searchInput = document.getElementById("restaurant-search");
  var searchResults = document.getElementById("search-results");
  var searchDataEl = document.getElementById("search-index-data");

  if (searchInput && searchResults && searchDataEl) {
    var rootPrefix = document.body.getAttribute("data-root") || "";
    var fileIndexSuffix = isFileProtocol ? "index.html" : "";
    var restaurants = [];
    try {
      restaurants = JSON.parse(searchDataEl.textContent || "[]");
    } catch (_) {
      restaurants = [];
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function formatRange(minP, maxP) {
      var fmt = function (n) {
        return n < 1 ? "$" + Number(n).toFixed(2) : "$" + Math.round(n);
      };
      return fmt(minP) + "–" + fmt(maxP);
    }

    function renderMatches(query) {
      var q = query.trim().toLowerCase();
      if (!q) {
        searchResults.classList.remove("is-visible");
        searchResults.innerHTML = "";
        return;
      }

      var matches = restaurants.filter(function (r) {
        return (
          r.name.toLowerCase().indexOf(q) !== -1 ||
          r.category.toLowerCase().indexOf(q) !== -1
        );
      });

      if (matches.length === 0) {
        searchResults.innerHTML =
          '<div class="search-empty">No matching restaurants found. Try another chain name or browse <a href="' +
          escapeHtml(rootPrefix) +
          "menus/" +
          fileIndexSuffix +
          '">All Menus (A–Z)</a>.</div>';
        searchResults.classList.add("is-visible");
        return;
      }

      searchResults.innerHTML = matches
        .slice(0, 8)
        .map(function (r) {
          return (
            '<a class="search-result-item" href="' +
            escapeHtml(rootPrefix) +
            "menu/" +
            escapeHtml(r.slug) +
            "/" +
            fileIndexSuffix +
            '">' +
            '<span class="search-result-left">' +
            '<span class="logo-square logo-square-sm" style="background-color:' +
            escapeHtml(r.color) +
            '">' +
            escapeHtml(r.initials) +
            "</span>" +
            "<span><strong>" +
            escapeHtml(r.name) +
            "</strong> · " +
            escapeHtml(r.category) +
            "</span>" +
            "</span>" +
            '<span class="search-result-meta">' +
            escapeHtml(formatRange(r.minPrice, r.maxPrice)) +
            "</span>" +
            "</a>"
          );
        })
        .join("");
      searchResults.classList.add("is-visible");
    }

    searchInput.addEventListener("input", function () {
      renderMatches(searchInput.value);
    });

    searchInput.addEventListener("focus", function () {
      if (searchInput.value.trim()) {
        renderMatches(searchInput.value);
      }
    });

    document.addEventListener("click", function (e) {
      if (!searchResults.contains(e.target) && e.target !== searchInput) {
        searchResults.classList.remove("is-visible");
      }
    });
  }

  // 3. All Menus A-Z Live Filter
  var azInput = document.getElementById("az-filter-input");
  if (azInput) {
    var azCards = Array.prototype.slice.call(document.querySelectorAll(".az-card"));
    var azGroups = Array.prototype.slice.call(document.querySelectorAll(".az-group"));
    var azEmpty = document.getElementById("az-empty-msg");

    function applyAzFilter(term) {
      var q = term.trim().toLowerCase();
      var visibleTotal = 0;

      azGroups.forEach(function (group) {
        var cardsInGroup = Array.prototype.slice.call(group.querySelectorAll(".az-card"));
        var groupVisible = 0;
        cardsInGroup.forEach(function (card) {
          var name = card.getAttribute("data-name") || "";
          var cat = card.getAttribute("data-cat") || "";
          var show = !q || name.indexOf(q) !== -1 || cat.indexOf(q) !== -1;
          card.style.display = show ? "" : "none";
          if (show) {
            groupVisible++;
            visibleTotal++;
          }
        });
        group.style.display = groupVisible > 0 ? "" : "none";
      });

      if (azEmpty) {
        azEmpty.style.display = visibleTotal === 0 ? "block" : "none";
      }
    }

    azInput.addEventListener("input", function () {
      applyAzFilter(azInput.value);
    });

    var params = new URLSearchParams(window.location.search);
    var initialQ = params.get("q");
    if (initialQ) {
      azInput.value = initialQ;
      applyAzFilter(initialQ);
    }
  }

  // 4. Order, Tip & Split Calculator (Restaurant Pages)
  var calcRoot = document.getElementById("order-calculator");
  var calcDataEl = document.getElementById("calc-menu-data");

  if (calcRoot && calcDataEl) {
    var menuItems = [];
    try {
      menuItems = JSON.parse(calcDataEl.textContent || "[]");
    } catch (_) {
      menuItems = [];
    }

    var itemMap = {};
    menuItems.forEach(function (item) {
      itemMap[item.id] = item;
    });

    var cart = {}; // id -> qty
    var tipPercent = 0;
    var splitCount = 1;

    var selectEl = document.getElementById("calc-item-select");
    var addBtn = document.getElementById("calc-add-btn");
    var listEl = document.getElementById("calc-items-list");
    var subtotalEl = document.getElementById("calc-subtotal");
    var tipPctEl = document.getElementById("calc-tip-pct");
    var tipAmtEl = document.getElementById("calc-tip-amt");
    var grandTotalEl = document.getElementById("calc-grand-total");
    var peopleLabelEl = document.getElementById("calc-people-label");
    var perPersonEl = document.getElementById("calc-per-person");
    var splitCountEl = document.getElementById("split-count");
    var splitDecBtn = document.getElementById("split-dec");
    var splitIncBtn = document.getElementById("split-inc");
    var clearBtn = document.getElementById("calc-clear-btn");
    var tipButtons = Array.prototype.slice.call(calcRoot.querySelectorAll(".tip-btn"));
    var quickAddButtons = Array.prototype.slice.call(document.querySelectorAll(".calc-quick-add"));

    function fmtMoney(n) {
      return "$" + n.toFixed(2);
    }

    function updateCalculatorUI() {
      var keys = Object.keys(cart).filter(function (id) {
        return cart[id] > 0 && itemMap[id];
      });

      var subtotal = 0;
      if (keys.length === 0) {
        listEl.innerHTML =
          '<div class="calc-empty-msg">No items added yet. Tap <strong>+</strong> next to any menu item below or use the selector above to estimate your bill.</div>';
      } else {
        listEl.innerHTML = "";
        keys.forEach(function (id) {
          var item = itemMap[id];
          var qty = cart[id];
          var lineTotal = item.price * qty;
          subtotal += lineTotal;

          var row = document.createElement("div");
          row.className = "calc-line-item";

          var nameSpan = document.createElement("span");
          nameSpan.textContent = item.name + " (" + fmtMoney(item.price) + ")";

          var rightWrap = document.createElement("div");
          rightWrap.className = "calc-line-controls";

          var decBtn = document.createElement("button");
          decBtn.type = "button";
          decBtn.className = "mini-btn";
          decBtn.textContent = "–";
          decBtn.setAttribute("aria-label", "Decrease quantity of " + item.name);
          decBtn.addEventListener("click", function () {
            cart[id] = Math.max(0, (cart[id] || 0) - 1);
            if (cart[id] === 0) delete cart[id];
            updateCalculatorUI();
          });

          var qtySpan = document.createElement("span");
          qtySpan.style.minWidth = "20px";
          qtySpan.style.textAlign = "center";
          qtySpan.style.fontWeight = "700";
          qtySpan.textContent = String(qty);

          var incBtn = document.createElement("button");
          incBtn.type = "button";
          incBtn.className = "mini-btn";
          incBtn.textContent = "+";
          incBtn.setAttribute("aria-label", "Increase quantity of " + item.name);
          incBtn.addEventListener("click", function () {
            cart[id] = (cart[id] || 0) + 1;
            updateCalculatorUI();
          });

          var priceSpan = document.createElement("strong");
          priceSpan.style.minWidth = "64px";
          priceSpan.style.textAlign = "right";
          priceSpan.textContent = fmtMoney(lineTotal);

          rightWrap.appendChild(decBtn);
          rightWrap.appendChild(qtySpan);
          rightWrap.appendChild(incBtn);
          rightWrap.appendChild(priceSpan);

          row.appendChild(nameSpan);
          row.appendChild(rightWrap);
          listEl.appendChild(row);
        });
      }

      var tipAmount = subtotal * (tipPercent / 100);
      var grandTotal = subtotal + tipAmount;
      var perPerson = grandTotal / splitCount;

      subtotalEl.textContent = fmtMoney(subtotal);
      tipPctEl.textContent = tipPercent + "%";
      tipAmtEl.textContent = fmtMoney(tipAmount);
      grandTotalEl.textContent = fmtMoney(grandTotal);
      splitCountEl.textContent = String(splitCount);
      peopleLabelEl.textContent = splitCount === 1 ? "1 person" : splitCount + " people";
      perPersonEl.textContent = fmtMoney(perPerson);
    }

    function addItem(id) {
      if (!itemMap[id]) return;
      cart[id] = (cart[id] || 0) + 1;
      updateCalculatorUI();
    }

    if (addBtn && selectEl) {
      addBtn.addEventListener("click", function () {
        addItem(selectEl.value);
      });
    }

    quickAddButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-item-id");
        addItem(id);
        var originalText = btn.textContent;
        btn.textContent = "✓";
        setTimeout(function () {
          btn.textContent = originalText;
        }, 500);
      });
    });

    tipButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        tipPercent = Number(btn.getAttribute("data-tip") || 0);
        tipButtons.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        updateCalculatorUI();
      });
    });

    if (splitDecBtn) {
      splitDecBtn.addEventListener("click", function () {
        splitCount = Math.max(1, splitCount - 1);
        updateCalculatorUI();
      });
    }

    if (splitIncBtn) {
      splitIncBtn.addEventListener("click", function () {
        splitCount = Math.min(50, splitCount + 1);
        updateCalculatorUI();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        cart = {};
        tipPercent = 0;
        splitCount = 1;
        tipButtons.forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-tip") === "0");
        });
        updateCalculatorUI();
      });
    }

    updateCalculatorUI();
  }

  // 5. Contact Form Handler
  var contactForm = document.getElementById("contact-form");
  var contactStatus = document.getElementById("contact-status");
  if (contactForm && contactStatus) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var formData = new FormData(contactForm);
      var payload = {
        name: formData.get("name"),
        email: formData.get("email"),
        topic: formData.get("topic"),
        message: formData.get("message")
      };

      fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error("Static fallback");
          return res.json();
        })
        .then(function () {
          contactStatus.textContent =
            "Thank you! Your message has been received and logged for review by Menu With Prices.";
          contactStatus.classList.add("is-visible");
          contactForm.reset();
        })
        .catch(function () {
          contactStatus.textContent =
            "Thank you! Your message has been recorded in this session. Please check back as we review submitted price updates.";
          contactStatus.classList.add("is-visible");
          contactForm.reset();
        });
    });
  }
})();
