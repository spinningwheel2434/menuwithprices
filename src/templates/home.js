const { SITE_URL, escapeHtml, getRootPrefix, renderRestaurantCard, renderLayout } = require("./layout");

function renderHomePage({ restaurants, categories, tickerEntries, stats }) {
  const canonicalPath = "/";
  const rootPrefix = getRootPrefix(canonicalPath);

  // Prioritize the 9 highlighted popular cards + key national chains in Popular Menus grid
  const prioritySlugs = [
    "carvel-ice-cream",
    "checkers",
    "hot-head-burritos",
    "buffalo-wild-wings",
    "burgerfi",
    "larrys-giant-subs",
    "pizza-hut",
    "home-run-inn",
    "kung-fu-tea",
    "mcdonalds",
    "chipotle",
    "chick-fil-a",
    "taco-bell",
    "starbucks",
    "wendys"
  ];

  const bySlug = new Map(restaurants.map((r) => [r.slug, r]));
  const popularList = [];
  for (const slug of prioritySlugs) {
    if (bySlug.has(slug)) popularList.push(bySlug.get(slug));
  }
  for (const r of restaurants) {
    if (!prioritySlugs.includes(r.slug) && popularList.length < 15) {
      popularList.push(r);
    }
  }

  const renderTickerItem = (entry) => `
    <a class="ticker-item" href="${rootPrefix}menu/${escapeHtml(entry.restaurantSlug)}/">
      <span class="logo-square logo-square-sm" style="background-color: ${escapeHtml(entry.color)}">${escapeHtml(entry.initials)}</span>
      <span><strong>${escapeHtml(entry.restaurantName)}</strong> – ${escapeHtml(entry.itemName)} – <span class="ticker-price">${escapeHtml(entry.priceText)}</span></span>
      <span class="ticker-date">Updated ${escapeHtml(entry.updatedMonth)}</span>
    </a>
  `;

  // Duplicate ticker list once for seamless horizontal scrolling
  const tickerHtml = [...tickerEntries, ...tickerEntries].map(renderTickerItem).join("");

  const searchIndex = restaurants.map((r) => ({
    name: r.name,
    slug: r.slug,
    initials: r.initials,
    color: r.color,
    category: r.primaryCategory,
    minPrice: r.stats.minPrice,
    maxPrice: r.stats.maxPrice,
    updatedMonth: r.updatedMonth
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "name": "Menu With Prices",
        "url": `${SITE_URL}/`,
        "potentialAction": {
          "@type": "SearchAction",
          "target": `${SITE_URL}/menus/?q={search_term_string}`,
          "query-input": "required name=search_term_string"
        }
      },
      {
        "@type": "ItemList",
        "name": "Popular US Restaurant Menus",
        "itemListElement": popularList.map((r, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": `${r.name} Menu Prices`,
          "url": `${SITE_URL}/menu/${r.slug}/`
        }))
      }
    ]
  };

  const bodyHtml = `
    <!-- 1. HERO -->
    <section class="hero">
      <div class="container">
        <h1>Restaurant Menu Prices 2026 – Menu With Prices</h1>
        <p class="hero-tagline">Real menus. Real prices. Independently tracked.</p>
        <p class="hero-positioning">A straightforward, independent price guide for US restaurant chains — every menu dated, every price sourced as an estimate, nothing hidden behind an app or login.</p>
        <p class="hero-intro">Browse US restaurant menus with typical price estimates, organized by cuisine, so you can compare burger chains, pizza chains, and coffee shops side by side before you order. Every restaurant page shows a category-by-category breakdown with a last-updated date.</p>

        <div class="stats-row" aria-label="Database statistics">
          <span class="stat-pill">${stats.restaurantCount.toLocaleString("en-US")} restaurants</span>
          <span class="stat-divider" aria-hidden="true">•</span>
          <span class="stat-pill">${stats.categoryCount.toLocaleString("en-US")} categories</span>
          <span class="stat-divider" aria-hidden="true">•</span>
          <span class="stat-pill">${stats.itemCount.toLocaleString("en-US")} menu items priced</span>
          <span class="stat-divider" aria-hidden="true">|</span>
          <span class="stat-note">${stats.restaurantCount.toLocaleString("en-US")} restaurant menus tracked and growing</span>
        </div>

        <div class="search-wrap">
          <form class="search-form" action="${rootPrefix}menus/" method="get" role="search">
            <label for="restaurant-search" class="sr-only">Search restaurants by name</label>
            <input
              type="search"
              id="restaurant-search"
              name="q"
              class="search-input"
              placeholder="Search restaurants by name (e.g. McDonald's, Chipotle, Buffalo Wild Wings)..."
              autocomplete="off"
              aria-label="Search restaurants by name"
            />
          </form>
          <div id="search-results" class="search-results" role="region" aria-live="polite"></div>
          <script id="search-index-data" type="application/json">${JSON.stringify(searchIndex)}</script>
        </div>
      </div>
    </section>

    <!-- 2. RECENTLY UPDATED MENUS — LIVE PRICE TICKER -->
    <section class="section" aria-label="Recently updated menus">
      <div class="container">
        <div class="section-header">
          <div class="section-title-group">
            <h2>Recently updated menus</h2>
            <span class="badge-live">LIVE</span>
          </div>
          <span class="updated-text">Typical US price estimates by menu item</span>
        </div>
        <div class="ticker-viewport">
          <div class="ticker-track">
            ${tickerHtml}
          </div>
        </div>
      </div>
    </section>

    <!-- 3. POPULAR MENUS -->
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Popular menus</h2>
            <p style="margin-bottom:0;">High-demand menus readers check most often</p>
          </div>
          <a href="${rootPrefix}menus/">View all ${stats.restaurantCount} menus (A–Z) →</a>
        </div>
        <div class="card-grid">
          ${popularList.map((r) => renderRestaurantCard(r, rootPrefix)).join("\n")}
        </div>
        <div class="section-cta">
          <a class="btn-outline" href="${rootPrefix}menus/">Browse All Menus (A–Z)</a>
        </div>
      </div>
    </section>

    <!-- 4. EXPLANATORY SECTION -->
    <section class="section">
      <div class="container prose" style="max-width:820px;">
        <h2>A menu price guide built for quick answers</h2>
        <p>When you just want to know how much a Chipotle bowl, a Chick-fil-A combo, or a family pizza order costs before stepping into the drive-thru, you shouldn't have to download an app, create an account, or start a mock delivery checkout. Menu With Prices puts straightforward US price estimates on a single page so you can budget quickly.</p>
        <p>Every restaurant page lists a complete category-by-category breakdown with current price estimates, an interactive order and tip calculator, and a visible last-updated date. You can also browse by cuisine below to compare burger chains, pizza chains, Mexican spots, and coffee shops side by side.</p>
      </div>
    </section>

    <!-- 5. BROWSE BY CUISINE / CATEGORY -->
    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Browse by cuisine</h2>
            <p style="margin-bottom:0;">${categories.length} cuisine and dining categories</p>
          </div>
          <a href="${rootPrefix}categories/">Category directory →</a>
        </div>
        <div class="category-grid">
          ${categories
            .map(
              (cat) => `
            <a class="category-link-card" href="${rootPrefix}category/${escapeHtml(cat.slug)}/">
              <span class="category-name">${escapeHtml(cat.name)}</span>
              <span class="category-count">${cat.count}</span>
            </a>`
            )
            .join("\n")}
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: "Restaurant Menu Prices 2026 – Menu With Prices",
    description: `Browse ${stats.restaurantCount} US restaurant chains and ${stats.itemCount.toLocaleString("en-US")} menu items across ${stats.categoryCount} cuisine categories with 2026 price estimates on Menu With Prices.`,
    canonicalPath,
    jsonLd,
    bodyHtml
  });
}

module.exports = { renderHomePage };
