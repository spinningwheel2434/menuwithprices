const { SITE_URL, escapeHtml, getRootPrefix, renderRestaurantCard, renderLayout } = require("./layout");

function renderAllMenusPage({ restaurants, stats }) {
  const canonicalPath = "/menus/";
  const rootPrefix = getRootPrefix(canonicalPath);
  const sorted = [...restaurants].sort((a, b) => a.name.localeCompare(b.name));
  const letters = Array.from(new Set(sorted.map((r) => r.name[0].toUpperCase())));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "All US Restaurant Menus A–Z",
    "itemListElement": sorted.map((r, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": `${r.name} Menu Prices`,
      "url": `${SITE_URL}/menu/${r.slug}/`
    }))
  };

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <span>All Menus (A–Z)</span>
        </nav>
        <h1>All Restaurant Menus (A–Z) – Menu With Prices</h1>
        <p style="max-width:760px;">Browse all ${stats.restaurantCount} US restaurant chains currently tracked in our database (${stats.itemCount.toLocaleString("en-US")} menu items priced). Filter by name below or jump by letter.</p>
        <p class="updated-text">Updated October 2026</p>

        <div class="search-wrap" style="margin-top:16px;">
          <input type="search" id="az-filter-input" class="search-input" placeholder="Filter restaurants on this page (e.g. Burger, Pizza, Taco)..." aria-label="Filter restaurant list" />
        </div>

        <div class="az-bar" aria-label="Jump by letter">
          ${letters.map((l) => `<a class="az-pill" href="#letter-${l}">${l}</a>`).join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div id="az-empty-msg" class="menu-disclaimer-box" style="display:none;">No restaurants matched your filter. Try clearing the search box to see all ${stats.restaurantCount} chains.</div>
        ${letters
          .map((letter) => {
            const group = sorted.filter((r) => r.name[0].toUpperCase() === letter);
            return `
              <div class="az-group" data-letter="${letter}" style="margin-bottom:32px;">
                <h2 id="letter-${letter}">${letter}</h2>
                <div class="card-grid">
                  ${group
                    .map((r) =>
                      renderRestaurantCard(r, rootPrefix).replace(
                        '<a class="restaurant-card"',
                        `<a class="restaurant-card az-card" data-name="${escapeHtml(r.name.toLowerCase())}" data-cat="${escapeHtml(r.primaryCategory.toLowerCase())}"`
                      )
                    )
                    .join("\n")}
                </div>
              </div>
            `;
          })
          .join("\n")}
      </div>
    </section>
  `;

  return renderLayout({
    title: "All Menus (A–Z) – Menu With Prices",
    description: `Browse our alphabetical A–Z directory of all ${stats.restaurantCount} US restaurant chains and ${stats.itemCount.toLocaleString("en-US")} menu items with 2026 price estimates on Menu With Prices.`,
    canonicalPath,
    currentNav: "menus",
    jsonLd,
    bodyHtml
  });
}

function renderCategoriesIndexPage({ categories, stats }) {
  const canonicalPath = "/categories/";
  const rootPrefix = getRootPrefix(canonicalPath);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Restaurant Menu Categories",
    "itemListElement": categories.map((c, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": `${c.name} Menus With Prices`,
      "url": `${SITE_URL}/category/${c.slug}/`
    }))
  };

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <span>Categories</span>
        </nav>
        <h1>Browse All ${stats.categoryCount} Cuisine Categories</h1>
        <p style="max-width:760px;">Compare US restaurant chain menus side by side across ${stats.categoryCount} cuisine and dining categories.</p>
        <p class="updated-text">Updated October 2026</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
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
    title: "Restaurant Categories – Menu With Prices",
    description: `Browse ${stats.categoryCount} US restaurant cuisine categories including Burgers, Pizza, Mexican, Coffee, Sandwiches, Chicken, and more on Menu With Prices.`,
    canonicalPath,
    currentNav: "categories",
    jsonLd,
    bodyHtml
  });
}

function renderAboutPage({ stats }) {
  const canonicalPath = "/about/";
  const rootPrefix = getRootPrefix(canonicalPath);

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <span>About</span>
        </nav>
        <h1>About Menu With Prices</h1>
        <p class="updated-text">Updated October 2026</p>
      </div>
    </section>

    <section class="section">
      <div class="container prose">
        <p><strong>Menu With Prices</strong> is an independent, unofficial price guide built for people in the United States who want a straightforward answer to a simple question: <em>how much will my meal cost before I order?</em></p>
        <p>We currently track <strong>${stats.restaurantCount} US restaurant chains</strong> and <strong>${stats.itemCount.toLocaleString("en-US")} menu items</strong> across <strong>${stats.categoryCount} cuisine categories</strong>, with every menu dated and every price presented as an estimate—nothing hidden behind an app download, account wall, or checkout flow.</p>

        <h2>Why we built this guide</h2>
        <ul>
          <li><strong>No login or app required:</strong> View full category-by-category menus directly in your browser.</li>
          <li><strong>Clear price conventions:</strong> Starting prices carry a <code>+</code> suffix, and the lowest-priced staple in each category is marked <strong>BEST VALUE</strong>.</li>
          <li><strong>Built-in bill planning:</strong> Every restaurant page includes an interactive Order, Tip &amp; Split Calculator so groups can estimate totals ahead of time.</li>
        </ul>

        <h2>Independent &amp; unofficial</h2>
        <p>Menu With Prices is not affiliated with, endorsed by, or connected to any restaurant brand listed on this site. All trademarks and restaurant names belong to their respective owners. Always confirm current pricing and hours with your local restaurant.</p>
      </div>
    </section>
  `;

  return renderLayout({
    title: "About – Menu With Prices",
    description: "Learn about Menu With Prices, an independent US restaurant menu price guide tracking chains, categories, and estimated meal costs.",
    canonicalPath,
    currentNav: "about",
    bodyHtml
  });
}

function renderHowWeSourcePage() {
  const canonicalPath = "/how-we-source-data/";
  const rootPrefix = getRootPrefix(canonicalPath);

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <span>How We Source Data</span>
        </nav>
        <h1>How We Source Data</h1>
        <p class="updated-text">Updated October 2026</p>
      </div>
    </section>

    <section class="section">
      <div class="container prose">
        <p>Restaurant menu prices in the United States vary significantly by city, state, franchise operator, and ordering channel. Here is how Menu With Prices collects, formats, and dates menu pricing data.</p>

        <h2>1. Primary sources</h2>
        <p>We review publicly accessible US online ordering menus, regional chain price disclosures, and published delivery platform listings (such as DoorDash and Uber Eats). Whenever a restaurant's figures rely primarily on delivery platform listings rather than in-store menu boards, we state that explicitly in the restaurant's About section.</p>

        <h2>2. Price formatting rules</h2>
        <ul>
          <li><strong>USD ($X.XX):</strong> All prices are listed in US dollars.</li>
          <li><strong>The "+" suffix:</strong> A price ending in <code>+</code> (for example, <code>$15.39+</code>) indicates a starting or base price that increases with larger sizes, extra toppings, combo upgrades, or regional markups.</li>
          <li><strong>Exact prices:</strong> Prices without a <code>+</code> reflect a single listed standard price observed at the time of review.</li>
          <li><strong>BEST VALUE badge:</strong> Highlights the lowest-priced or highest-value standard item(s) within each menu category.</li>
        </ul>

        <h2>3. Why your local store may differ</h2>
        <p>Independent franchisees set their own prices, and locations inside airports, stadiums, universities, and high-cost metro downtowns commonly charge 10% to 30% above suburban averages. Delivery apps also often add menu markups on top of service and delivery fees.</p>

        <h2>4. Update dates &amp; corrections</h2>
        <p>Every restaurant page displays the month and year its menu estimates were last reviewed. Spot an outdated price or missing item? Let us know on our <a href="${rootPrefix}contact/">Contact page</a>.</p>
      </div>
    </section>
  `;

  return renderLayout({
    title: "How We Source Data – Menu With Prices",
    description: "Learn how Menu With Prices collects US restaurant menu estimates, marks starting prices, highlights best-value items, and dates every menu.",
    canonicalPath,
    currentNav: "source",
    bodyHtml
  });
}

function renderContactPage() {
  const canonicalPath = "/contact/";
  const rootPrefix = getRootPrefix(canonicalPath);

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <span>Contact</span>
        </nav>
        <h1>Contact Menu With Prices</h1>
        <p class="updated-text">Updated October 2026</p>
      </div>
    </section>

    <section class="section">
      <div class="container prose">
        <p>Have a price correction, a restaurant suggestion, or feedback about Menu With Prices? Send us a note below. Please include the restaurant name, city/state, and whether the price you saw was in-store, drive-thru, or on a delivery app.</p>

        <form class="contact-form" id="contact-form">
          <div>
            <label for="contact-name">Your name</label>
            <input type="text" id="contact-name" name="name" required placeholder="Alex Morgan" />
          </div>
          <div>
            <label for="contact-email">Email address</label>
            <input type="email" id="contact-email" name="email" required placeholder="alex@example.com" />
          </div>
          <div>
            <label for="contact-topic">Topic</label>
            <select id="contact-topic" name="topic">
              <option value="price-correction">Report a price update or correction</option>
              <option value="request-chain">Request a US restaurant chain</option>
              <option value="general">General feedback</option>
            </select>
          </div>
          <div>
            <label for="contact-message">Details</label>
            <textarea id="contact-message" name="message" rows="5" required placeholder="Restaurant name, city/state, item name, and observed price..."></textarea>
          </div>
          <div>
            <button type="submit" class="btn-primary">Send message</button>
          </div>
          <div id="contact-status" class="form-status" role="status"></div>
        </form>
      </div>
    </section>
  `;

  return renderLayout({
    title: "Contact – Menu With Prices",
    description: "Contact Menu With Prices to report a US restaurant menu price update, suggest a missing restaurant chain, or share feedback on our guide.",
    canonicalPath,
    bodyHtml
  });
}

function renderPrivacyPage() {
  const canonicalPath = "/privacy-policy/";
  const rootPrefix = getRootPrefix(canonicalPath);

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <span>Privacy Policy</span>
        </nav>
        <h1>Privacy Policy</h1>
        <p class="updated-text">Updated October 2026</p>
      </div>
    </section>

    <section class="section">
      <div class="container prose">
        <p>Menu With Prices is designed to be used without accounts, logins, or personal profiles.</p>
        <h2>Information we process</h2>
        <ul>
          <li><strong>Browsing &amp; calculator usage:</strong> Search filtering and the Order, Tip &amp; Split Calculator run locally in your browser without sending your meal selections to a server.</li>
          <li><strong>Contact submissions:</strong> If you submit a price correction or feedback through our Contact form, we use your name, email address, and message solely to review and respond to your inquiry.</li>
          <li><strong>Standard server logs:</strong> Like most websites, standard web server access logs may temporarily record IP addresses, requested URLs, and browser user agents for reliability and security.</li>
        </ul>
        <h2>Third-party links</h2>
        <p>This site does not require third-party app logins. If we reference external restaurant brands, those brands operate under their own privacy policies.</p>
      </div>
    </section>
  `;

  return renderLayout({
    title: "Privacy Policy – Menu With Prices",
    description: "Privacy Policy for Menu With Prices — no account or app download required to browse US restaurant menu prices.",
    canonicalPath,
    bodyHtml
  });
}

function renderDisclaimerPage() {
  const canonicalPath = "/disclaimer/";
  const rootPrefix = getRootPrefix(canonicalPath);

  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${rootPrefix}">Home</a>
          <span aria-hidden="true">/</span>
          <span>Disclaimer</span>
        </nav>
        <h1>Disclaimer</h1>
        <p class="updated-text">Updated October 2026</p>
      </div>
    </section>

    <section class="section">
      <div class="container prose">
        <h2>Independent &amp; unofficial guide</h2>
        <p><strong>Menu With Prices</strong> is an independent, unofficial informational resource. We are not affiliated with, sponsored by, endorsed by, or officially connected with any restaurant chain, franchisee, or delivery platform mentioned on this website. All restaurant names, logos, and menu item names are trademarks of their respective owners.</p>

        <h2>Price estimates only</h2>
        <p>All menu prices listed on Menu With Prices are estimates intended for meal planning and price comparison. Actual prices vary by state, city, franchise owner, time of day, seasonal promotions, and ordering method (dine-in, drive-thru, pickup, or third-party delivery). Taxes, local surcharges, service fees, and tips are not included in listed item prices.</p>

        <h2>Always confirm locally</h2>
        <p>Because restaurant prices and menu availability change frequently, always verify final prices, ingredients, and store hours directly with your local restaurant before ordering.</p>
      </div>
    </section>
  `;

  return renderLayout({
    title: "Disclaimer – Menu With Prices",
    description: "Read the pricing and non-affiliation disclaimer for Menu With Prices. All US restaurant menu prices are estimates and vary by location.",
    canonicalPath,
    bodyHtml
  });
}

function renderNotFoundPage() {
  const bodyHtml = `
    <section class="restaurant-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <span>Page Not Found</span>
        </nav>
        <h1>404 – Page Not Found</h1>
        <p style="max-width:760px;">We could not find that menu, category, or page on Menu With Prices.</p>
      </div>
    </section>

    <section class="section">
      <div class="container prose">
        <p>Try one of these sections to find the restaurant menu prices you are looking for:</p>
        <ul>
          <li><a href="/">Homepage &amp; Restaurant Search</a></li>
          <li><a href="/menus/">All Restaurant Menus (A–Z)</a></li>
          <li><a href="/categories/">Browse All 63 Cuisine Categories</a></li>
          <li><a href="/how-we-source-data/">How We Source Data</a></li>
        </ul>
      </div>
    </section>
  `;

  return renderLayout({
    title: "Page Not Found – Menu With Prices",
    description: "The requested page could not be found on Menu With Prices. Browse all US restaurant menus and cuisine categories.",
    canonicalPath: "/404.html",
    robots: "noindex, follow",
    omitCanonical: true,
    useAbsoluteRoot: true,
    bodyHtml
  });
}

module.exports = {
  renderAllMenusPage,
  renderCategoriesIndexPage,
  renderAboutPage,
  renderHowWeSourcePage,
  renderContactPage,
  renderPrivacyPage,
  renderDisclaimerPage,
  renderNotFoundPage
};
