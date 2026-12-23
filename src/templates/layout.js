function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getRootPrefix(canonicalPath) {
  const segments = String(canonicalPath || "/")
    .split("/")
    .filter(Boolean);
  return segments.length === 0 ? "" : "../".repeat(segments.length);
}

function formatPriceNumber(price) {
  return Number(price).toFixed(2);
}

function formatItemPrice(item) {
  if (item.priceDisplay) {
    return item.priceDisplay;
  }
  const formatted = `$${formatPriceNumber(item.price)}`;
  return item.isStartingPrice ? `${formatted}+` : formatted;
}

function formatRangeShort(low, high) {
  const fmt = (n) => {
    if (n < 1) return `$${n.toFixed(2)}`;
    return Number.isInteger(n) ? `$${n}` : `$${Math.round(n)}`;
  };
  return `${fmt(low)}–${fmt(high)}`;
}

function renderRestaurantCard(restaurant, rootPrefix = "/") {
  const rangeStr = formatRangeShort(restaurant.stats.minPrice, restaurant.stats.maxPrice);
  const href = `${rootPrefix}menu/${escapeHtml(restaurant.slug)}/`;
  return `
    <a class="restaurant-card" href="${href}">
      <div>
        <div class="card-top">
          <span class="logo-square" style="background-color: ${escapeHtml(restaurant.color)}">${escapeHtml(restaurant.initials)}</span>
          <div>
            <h3 class="card-title">${escapeHtml(restaurant.name)}</h3>
            <span class="card-cat">${escapeHtml(restaurant.primaryCategory)}</span>
          </div>
        </div>
        <p class="card-desc">${escapeHtml(restaurant.shortDescription)}</p>
      </div>
      <div class="card-footer">
        <span class="card-range">${escapeHtml(rangeStr)}</span>
        <span class="card-updated">${escapeHtml(restaurant.updatedMonth)}</span>
      </div>
    </a>
  `;
}

const SITE_URL = "https://menuwithprices.info";

function renderLayout({
  title,
  description,
  canonicalPath,
  currentNav = "",
  robots = "index, follow",
  omitCanonical = false,
  jsonLd = null,
  useAbsoluteRoot = false,
  bodyHtml
}) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const rootPrefix = useAbsoluteRoot ? "/" : getRootPrefix(canonicalPath);
  const homeHref = rootPrefix || "./";
  const navItems = [
    { href: `${rootPrefix}menus/`, label: "All Menus (A–Z)", key: "menus" },
    { href: `${rootPrefix}categories/`, label: "Categories", key: "categories" },
    { href: `${rootPrefix}how-we-source-data/`, label: "How We Source Data", key: "source" },
    { href: `${rootPrefix}about/`, label: "About", key: "about" }
  ];

  const jsonLdScript = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : "";

  const canonicalTag = omitCanonical
    ? ""
    : `\n  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`;
  const ogUrlTag = omitCanonical
    ? ""
    : `\n  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="${escapeHtml(robots)}" />${canonicalTag}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Menu With Prices" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />${ogUrlTag}
  <link rel="stylesheet" href="${rootPrefix}assets/main.css" />
  ${jsonLdScript}
</head>
<body data-root="${escapeHtml(rootPrefix)}">
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand-link" href="${homeHref}">
        <span class="brand-mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 5h16" />
            <path d="M4 12h16" />
            <path d="M4 19h10" />
            <circle cx="19" cy="19" r="2.2" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <span class="brand-text">
          <span class="brand-title">Menu With Prices</span>
          <span class="brand-subtitle">US Restaurant Price Guide</span>
        </span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" id="nav-toggle-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
        <span>Menu</span>
      </button>
      <nav class="site-nav" id="primary-nav" aria-label="Primary navigation">
        ${navItems
          .map(
            (item) =>
              `<a href="${item.href}"${currentNav === item.key ? ' aria-current="page"' : ""}>${escapeHtml(item.label)}</a>`
          )
          .join("\n        ")}
      </nav>
    </div>
  </header>

  <main>
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-top">
        <div>
          <strong>Menu With Prices</strong> — Real menus. Real prices. Independently tracked.
        </div>
        <nav class="footer-links" aria-label="Footer navigation">
          <a href="${rootPrefix}menus/">All Menus (A–Z)</a>
          <a href="${rootPrefix}categories/">Categories</a>
          <a href="${rootPrefix}about/">About</a>
          <a href="${rootPrefix}how-we-source-data/">How We Source Data</a>
          <a href="${rootPrefix}contact/">Contact</a>
          <a href="${rootPrefix}privacy-policy/">Privacy Policy</a>
          <a href="${rootPrefix}disclaimer/">Disclaimer</a>
        </nav>
      </div>
    </div>
  </footer>

  <script src="${rootPrefix}assets/app.js" defer></script>
</body>
</html>
`;
}

module.exports = {
  SITE_URL,
  escapeHtml,
  getRootPrefix,
  formatPriceNumber,
  formatItemPrice,
  formatRangeShort,
  renderRestaurantCard,
  renderLayout
};
