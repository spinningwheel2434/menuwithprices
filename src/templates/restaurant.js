const {
  SITE_URL,
  escapeHtml,
  getRootPrefix,
  formatPriceNumber,
  formatItemPrice,
  renderRestaurantCard,
  renderLayout
} = require("./layout");

function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function renderRestaurantPage({ restaurant, relatedRestaurants, categorySlugMap }) {
  const canonicalPath = `/menu/${restaurant.slug}/`;
  const rootPrefix = getRootPrefix(canonicalPath);
  const { stats } = restaurant;
  const lowStr = formatPriceNumber(stats.minPrice);
  const highStr = formatPriceNumber(stats.maxPrice);
  const primaryCatSlug = categorySlugMap.get(restaurant.primaryCategory) || slugify(restaurant.primaryCategory);

  const calcItems = [];
  const structuredLines = [];
  let itemIdCounter = 0;

  const menuSectionsHtml = restaurant.menuCategories
    .map((cat) => {
      const catId = slugify(cat.name);
      const isCatering = cat.name.toLowerCase() === "catering";

      const rowsHtml = cat.items
        .map((item) => {
          const id = `item-${++itemIdCounter}`;
          const priceLabel = formatItemPrice(item);
          const structuredPrice = item.priceDisplay
            ? item.priceDisplay
            : `${formatPriceNumber(item.price)}${item.isStartingPrice ? "+" : ""} USD`;
          structuredLines.push(`${item.name}: ${structuredPrice}`);

          if (item.price > 0) {
            calcItems.push({
              id,
              name: item.name,
              price: Number(item.price),
              category: cat.name
            });
          }

          return `
            <tr>
              <td class="menu-item-name">
                ${escapeHtml(item.name)}${item.bestValue ? '<span class="badge-best-value">BEST VALUE</span>' : ""}
              </td>
              <td class="menu-item-price-cell">
                <div class="menu-price-wrap">
                  <span class="menu-price">${escapeHtml(priceLabel)}</span>
                  ${
                    item.price > 0
                      ? `<button type="button" class="mini-btn calc-quick-add" data-item-id="${id}" title="Add ${escapeHtml(item.name)} to calculator" aria-label="Add ${escapeHtml(item.name)} to calculator">+</button>`
                      : ""
                  }
                </div>
              </td>
            </tr>
          `;
        })
        .join("\n");

      return `
        <section class="menu-category-block" aria-labelledby="cat-${escapeHtml(catId)}">
          <h2 id="cat-${escapeHtml(catId)}">${escapeHtml(cat.name)}</h2>
          ${
            isCatering
              ? `<p class="catering-intro">${escapeHtml(restaurant.name)} offers catering for groups and events at many US locations. Package availability and pricing vary by store, so treat the prices below as a starting estimate and confirm with your local location before ordering.</p>`
              : ""
          }
          <table class="menu-table">
            <caption class="sr-only">${escapeHtml(restaurant.name)} ${escapeHtml(cat.name)} prices</caption>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </section>
      `;
    })
    .join("\n");

  const jumpPillsHtml = restaurant.menuCategories
    .map(
      (cat) =>
        `<a class="jump-pill" href="#cat-${escapeHtml(slugify(cat.name))}">${escapeHtml(cat.name)}</a>`
    )
    .join("\n");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Restaurant",
        "name": restaurant.name,
        "servesCuisine": restaurant.categories,
        "priceRange": `$${lowStr}–$${highStr}`,
        "url": `${SITE_URL}${canonicalPath}`,
        "hasMenu": {
          "@type": "Menu",
          "name": `${restaurant.name} Menu`,
          "hasMenuSection": restaurant.menuCategories.map((cat) => ({
            "@type": "MenuSection",
            "name": cat.name,
            "hasMenuItem": cat.items.map((item) => ({
              "@type": "MenuItem",
              "name": item.name,
              "offers": {
                "@type": "Offer",
                "price": Number(item.price).toFixed(2),
                "priceCurrency": "USD"
              }
            }))
          }))
        }
      },
      {
        "@type": "FAQPage",
        "mainEntity": restaurant.faqs.map((faq) => ({
          "@type": "Question",
          "name": faq.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.a
          }
        }))
      }
    ]
  };

  const formatSample = (count) =>
    calcItems
      .slice(0, count)
      .map((i) => `${i.name} ($${formatPriceNumber(i.price)})`)
      .join(", ");

  const baseDescPrefix = `${restaurant.name} Menu Prices (${restaurant.updatedMonth}): ${stats.itemCount} items in ${stats.categoryCount} categories ($${lowStr}–$${highStr})`;
  let metaDescription = `${baseDescPrefix}, including ${formatSample(2)}.`;
  if (metaDescription.length > 160) {
    metaDescription = `${baseDescPrefix}, including ${formatSample(1)}.`;
  }
  if (metaDescription.length > 160) {
    const firstItemName = calcItems[0] ? calcItems[0].name : "popular favorites";
    metaDescription = `${baseDescPrefix}, including ${firstItemName}.`;
  }
  if (metaDescription.length > 160) {
    metaDescription = `${baseDescPrefix}. Check 2026 US estimates on Menu With Prices.`;
  }

  const bodyHtml = `
    <!-- 1. PAGE HEADER -->
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <a href="${rootPrefix}category/${escapeHtml(primaryCatSlug)}/">${escapeHtml(restaurant.primaryCategory)}</a>
          <span aria-hidden="true">/</span>
          <span>${escapeHtml(restaurant.name)}</span>
        </nav>

        <div class="restaurant-title-row">
          <span class="logo-square logo-square-lg" style="background-color: ${escapeHtml(restaurant.color)}">${escapeHtml(restaurant.initials)}</span>
          <div>
            <h1>${escapeHtml(restaurant.name)} Menu Prices</h1>
            <div class="restaurant-meta-row">
              <a class="badge-category" href="${rootPrefix}category/${escapeHtml(primaryCatSlug)}/">${escapeHtml(restaurant.primaryCategory)}</a>
              <span class="updated-text">Updated ${escapeHtml(restaurant.updatedMonth)}</span>
            </div>
          </div>
        </div>

        <div class="restaurant-stats-grid">
          <div class="stat-box">
            <div class="stat-box-value">$${lowStr}–$${highStr}</div>
            <div class="stat-box-label">Price range</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-value">${stats.itemCount}</div>
            <div class="stat-box-label">Menu items listed</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-value">${stats.categoryCount}</div>
            <div class="stat-box-label">Categories</div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. ABOUT {RESTAURANT} -->
    <section class="section">
      <div class="container prose" style="max-width:860px;">
        <h2>About ${escapeHtml(restaurant.name)}</h2>
        <p>${escapeHtml(restaurant.about)}</p>
        <p>Below you'll find ${stats.itemCount} menu items across ${stats.categoryCount} categories, with prices ranging from $${lowStr} to $${highStr}. Actual prices can differ by city, state, and whether you order in-store, through the app, or via a delivery service — use this as a planning guide rather than a final quote.</p>
      </div>
    </section>

    <!-- 3. ORDER, TIP & SPLIT CALCULATOR -->
    <section class="section" aria-labelledby="calc-heading">
      <div class="container">
        <h2 id="calc-heading">Order, Tip &amp; Split Calculator</h2>
        <div class="calc-card" id="order-calculator">
          <script id="calc-menu-data" type="application/json">${JSON.stringify(calcItems)}</script>
          <div class="calc-controls">
            <div class="calc-field">
              <label for="calc-item-select">Add a menu item (or tap + in the menu tables)</label>
              <div class="calc-add-row">
                <select id="calc-item-select" class="calc-select">
                  ${calcItems
                    .map(
                      (i) =>
                        `<option value="${escapeHtml(i.id)}">${escapeHtml(i.name)} — $${formatPriceNumber(i.price)}</option>`
                    )
                    .join("\n")}
                </select>
                <button type="button" class="btn-primary" id="calc-add-btn">+ Add</button>
              </div>
            </div>

            <div class="calc-field">
              <label>Tip percentage</label>
              <div class="tip-buttons" role="group" aria-label="Select tip percentage">
                <button type="button" class="tip-btn is-active" data-tip="0">0%</button>
                <button type="button" class="tip-btn" data-tip="10">10%</button>
                <button type="button" class="tip-btn" data-tip="15">15%</button>
                <button type="button" class="tip-btn" data-tip="18">18%</button>
                <button type="button" class="tip-btn" data-tip="20">20%</button>
              </div>
            </div>

            <div class="calc-field">
              <label>Split between</label>
              <div class="split-stepper">
                <button type="button" class="stepper-btn" id="split-dec" aria-label="Decrease people">–</button>
                <span class="stepper-value" id="split-count">1</span>
                <button type="button" class="stepper-btn" id="split-inc" aria-label="Increase people">+</button>
              </div>
            </div>
          </div>

          <div class="calc-items-list" id="calc-items-list">
            <div class="calc-empty-msg">No items added yet. Tap <strong>+</strong> next to any menu item below or use the selector above to estimate your bill.</div>
          </div>

          <div class="calc-summary">
            <div>
              <div class="calc-metric-label">Subtotal</div>
              <div class="calc-metric-val" id="calc-subtotal">$0.00</div>
            </div>
            <div>
              <div class="calc-metric-label">Tip (<span id="calc-tip-pct">0%</span>)</div>
              <div class="calc-metric-val" id="calc-tip-amt">$0.00</div>
            </div>
            <div>
              <div class="calc-metric-label">Grand total</div>
              <div class="calc-metric-val is-total" id="calc-grand-total">$0.00</div>
            </div>
            <div>
              <div class="calc-metric-label">Per person (<span id="calc-people-label">1</span>)</div>
              <div class="calc-metric-val" id="calc-per-person">$0.00</div>
            </div>
          </div>

          <div class="calc-actions">
            <p class="calc-disclaimer">Estimate only — taxes, fees, and delivery charges are not included.</p>
            <button type="button" class="btn-link-muted" id="calc-clear-btn">Clear calculator</button>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. MENU TABLES -->
    <section class="section">
      <div class="container">
        <nav class="jump-nav" aria-label="Jump to menu category">
          ${jumpPillsHtml}
        </nav>

        ${menuSectionsHtml}

        <!-- 5. DISCLAIMER PARAGRAPH -->
        <div class="menu-disclaimer-box">
          This is an independent, unofficial guide to ${escapeHtml(restaurant.name)}'s menu. Prices vary by location and change over time — not affiliated with or endorsed by ${escapeHtml(restaurant.name)}. <a href="${rootPrefix}how-we-source-data/">See how we source this data</a>. Hours also vary by location — find your nearest store's hours.
        </div>
      </div>
    </section>

    <!-- 6. TIPS FOR ORDERING -->
    <section class="section">
      <div class="container prose" style="max-width:860px;">
        <h2>Tips for ordering at ${escapeHtml(restaurant.name)}</h2>
        <ul class="tips-list">
          ${restaurant.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join("\n")}
        </ul>
      </div>
    </section>

    <!-- 7. FREQUENTLY ASKED QUESTIONS -->
    <section class="section">
      <div class="container">
        <h2>Frequently asked questions about ${escapeHtml(restaurant.name)} prices</h2>
        <div class="faq-list">
          ${restaurant.faqs
            .map(
              (faq) => `
            <div class="faq-item">
              <h3>${escapeHtml(faq.q)}</h3>
              <p>${escapeHtml(faq.a)}</p>
            </div>`
            )
            .join("\n")}
        </div>
      </div>
    </section>

    <!-- 8. STRUCTURED MENU DATA (for SEO) -->
    <section class="section">
      <div class="container">
        <h2>Menu</h2>
        <ul class="structured-menu-list">
          ${structuredLines.map((line) => `<li>${escapeHtml(line)}</li>`).join("\n")}
        </ul>
      </div>
    </section>

    <!-- 9. RELATED MENUS -->
    <section class="section">
      <div class="container">
        <div class="section-header">
          <h2>Related menus</h2>
          <a href="${rootPrefix}category/${escapeHtml(primaryCatSlug)}/">More ${escapeHtml(restaurant.primaryCategory)} menus →</a>
        </div>
        <div class="card-grid">
          ${relatedRestaurants.map((r) => renderRestaurantCard(r, rootPrefix)).join("\n")}
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: `${restaurant.name} Menu Prices`,
    description: metaDescription,
    canonicalPath,
    jsonLd,
    bodyHtml
  });
}

module.exports = { renderRestaurantPage };
