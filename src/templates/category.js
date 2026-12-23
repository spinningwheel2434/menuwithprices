const { SITE_URL, escapeHtml, getRootPrefix, formatRangeShort, renderRestaurantCard, renderLayout } = require("./layout");

function renderCategoryPage({ category, restaurants, allCategories }) {
  const canonicalPath = `/category/${category.slug}/`;
  const rootPrefix = getRootPrefix(canonicalPath);
  const sorted = [...restaurants].sort((a, b) => a.name.localeCompare(b.name));

  let overallLow = null;
  let overallHigh = null;
  for (const r of sorted) {
    if (overallLow === null || r.stats.minPrice < overallLow) overallLow = r.stats.minPrice;
    if (overallHigh === null || r.stats.maxPrice > overallHigh) overallHigh = r.stats.maxPrice;
  }

  const rangeSummary =
    overallLow !== null && overallHigh !== null
      ? ` Menu items in this category range from ${formatRangeShort(overallLow, overallHigh)}.`
      : "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": `${category.name} Menus With Prices`,
    "itemListElement": sorted.map((r, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": `${r.name} Menu Prices`,
      "url": `${SITE_URL}/menu/${r.slug}/`
    }))
  };

  const otherCategories = allCategories.filter((c) => c.slug !== category.slug).slice(0, 16);

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <a href="${rootPrefix}categories/">Categories</a>
          <span aria-hidden="true">/</span>
          <span>${escapeHtml(category.name)}</span>
        </nav>

        <h1>${escapeHtml(category.name)} Menus With Prices</h1>
        <p style="max-width:760px;">${escapeHtml(category.description)}${escapeHtml(rangeSummary)} Compare estimated prices side by side and confirm exact totals with your local restaurant.</p>
        <p class="updated-text">Updated October 2026 • ${sorted.length} ${sorted.length === 1 ? "restaurant" : "restaurants"} listed</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        ${
          sorted.length > 0
            ? `<div class="card-grid">
                ${sorted.map((r) => renderRestaurantCard(r, rootPrefix)).join("\n")}
              </div>`
            : `<div class="menu-disclaimer-box">
                We are actively expanding the <strong>${escapeHtml(category.name)}</strong> directory. No US chains have been published in this category yet — check back soon or <a href="${rootPrefix}menus/">browse all available menus (A–Z)</a>.
              </div>`
        }
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <h2>Explore other cuisine categories</h2>
          <a href="${rootPrefix}categories/">All ${allCategories.length} categories →</a>
        </div>
        <div class="category-grid">
          ${otherCategories
            .map(
              (c) => `
            <a class="category-link-card" href="${rootPrefix}category/${escapeHtml(c.slug)}/">
              <span class="category-name">${escapeHtml(c.name)}</span>
              <span class="category-count">${c.count}</span>
            </a>`
            )
            .join("\n")}
        </div>
      </div>
    </section>
  `;

  const chainLabel = sorted.length === 1 ? "1 chain listed" : `${sorted.length} chains listed`;
  const metaDescription =
    sorted.length > 0 && overallLow !== null && overallHigh !== null
      ? `Compare ${category.name} menu prices across US chains (${chainLabel}, ${formatRangeShort(overallLow, overallHigh)}). Updated 2026 estimates on Menu With Prices.`
      : `Compare ${category.name} restaurant menu prices across US chains (0 chains listed yet). Updated 2026 estimates on Menu With Prices.`;

  return renderLayout({
    title: `${category.name} Menus With Prices`,
    description: metaDescription,
    canonicalPath,
    currentNav: "categories",
    robots: sorted.length > 0 ? "index, follow" : "noindex, follow",
    jsonLd,
    bodyHtml
  });
}

module.exports = { renderCategoryPage };
