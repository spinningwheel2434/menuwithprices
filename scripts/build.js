const fs = require("fs");
const path = require("path");

const { SITE_URL, formatItemPrice } = require("../src/templates/layout");
const { renderHomePage } = require("../src/templates/home");
const { renderRestaurantPage } = require("../src/templates/restaurant");
const { renderCategoryPage } = require("../src/templates/category");
const {
  renderAllMenusPage,
  renderCategoriesIndexPage,
  renderAboutPage,
  renderHowWeSourcePage,
  renderContactPage,
  renderPrivacyPage,
  renderDisclaimerPage,
  renderNotFoundPage
} = require("../src/templates/static-pages");

const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const RESTAURANTS_DIR = path.join(DATA_DIR, "restaurants");
const DIST_DIR = path.join(ROOT_DIR, "dist");

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function writeOutput(relativePath, content) {
  const fullPath = path.join(DIST_DIR, relativePath);
  ensureDir(path.dirname(fullPath));
  fs.writeFileSync(fullPath, content, "utf8");
}

function enrichRestaurant(raw) {
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  let itemCount = 0;

  const normalizedCategories = raw.menuCategories.map((cat) => {
    let hasExplicitBestValue = cat.items.some((i) => i.bestValue === true);
    let cheapestPositivePrice = Infinity;
    for (const item of cat.items) {
      if (item.price > 0 && item.price < cheapestPositivePrice) {
        cheapestPositivePrice = item.price;
      }
    }

    const items = cat.items.map((item) => {
      itemCount++;
      if (item.price > 0) {
        if (item.price < minPrice) minPrice = item.price;
        if (item.price > maxPrice) maxPrice = item.price;
      }
      const bestValue = hasExplicitBestValue
        ? Boolean(item.bestValue)
        : item.price > 0 && item.price === cheapestPositivePrice;
      return { ...item, bestValue };
    });

    return { ...cat, items };
  });

  if (minPrice === Infinity) minPrice = 0;
  if (maxPrice === -Infinity) maxPrice = 0;

  return {
    ...raw,
    menuCategories: normalizedCategories,
    stats: {
      minPrice,
      maxPrice,
      itemCount,
      categoryCount: normalizedCategories.length
    }
  };
}

function buildTickerEntries(restaurants) {
  const bySlug = new Map(restaurants.map((r) => [r.slug, r]));
  const entries = [];

  // Pull explicitly flagged ticker items first in a curated order
  const featuredTickerTargets = [
    { slug: "dominos", itemName: "Breadsticks (1 piece)" },
    { slug: "taco-bell", itemName: "Crunchwrap Supreme" },
    { slug: "starbucks", itemName: "Iced Orange Cream Matcha" },
    { slug: "wendys", itemName: "Baconator Combo" },
    { slug: "mcdonalds", itemName: "Big Mac" },
    { slug: "chipotle", itemName: "Chicken Burrito Bowl" },
    { slug: "chick-fil-a", itemName: "Chick-fil-A Chicken Sandwich Meal" },
    { slug: "buffalo-wild-wings", itemName: "Boneless Wings (10 pc)" },
    { slug: "five-guys", itemName: "Cheeseburger (Two Patties)" },
    { slug: "pizza-hut", itemName: "Large Pepperoni Lover's Pizza" },
    { slug: "kung-fu-tea", itemName: "Brown Sugar Wow Milk (Regular)" },
    { slug: "dunkin", itemName: "Dozen Donuts (12 pc)" }
  ];

  for (const target of featuredTickerTargets) {
    const rest = bySlug.get(target.slug);
    if (!rest) continue;
    for (const cat of rest.menuCategories) {
      const found = cat.items.find((i) => i.name === target.itemName);
      if (found) {
        entries.push({
          restaurantSlug: rest.slug,
          restaurantName: rest.name,
          initials: rest.initials,
          color: rest.color,
          itemName: found.name,
          priceText: formatItemPrice(found),
          updatedMonth: rest.updatedMonth
        });
        break;
      }
    }
  }

  return entries;
}

function selectRelatedRestaurants(current, allRestaurants) {
  const others = allRestaurants.filter((r) => r.slug !== current.slug);
  const scored = others.map((other) => {
    let score = 0;
    if (other.primaryCategory === current.primaryCategory) score += 10;
    const shared = other.categories.filter((c) => current.categories.includes(c)).length;
    score += shared * 3;
    return { restaurant: other, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.restaurant.name.localeCompare(b.restaurant.name);
  });

  return scored.slice(0, 6).map((s) => s.restaurant);
}

function main() {
  // Clean dist directory
  if (fs.existsSync(DIST_DIR)) {
    fs.rmSync(DIST_DIR, { recursive: true, force: true });
  }
  ensureDir(DIST_DIR);

  const rawCategories = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "categories.json"), "utf8")
  );

  const restaurantFiles = fs
    .readdirSync(RESTAURANTS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const restaurants = restaurantFiles.map((file) => {
    const raw = JSON.parse(fs.readFileSync(path.join(RESTAURANTS_DIR, file), "utf8"));
    return enrichRestaurant(raw);
  });

  const categorySlugMap = new Map(rawCategories.map((c) => [c.name, c.slug]));

  // Count restaurants per category (matching any category in restaurant.categories or primaryCategory)
  const categoriesWithCounts = rawCategories.map((cat) => {
    const members = restaurants.filter(
      (r) => r.primaryCategory === cat.name || r.categories.includes(cat.name)
    );
    return {
      ...cat,
      count: members.length,
      restaurants: members
    };
  });

  const totalItems = restaurants.reduce((acc, r) => acc + r.stats.itemCount, 0);
  const stats = {
    restaurantCount: restaurants.length,
    categoryCount: rawCategories.length,
    itemCount: totalItems
  };

  const tickerEntries = buildTickerEntries(restaurants);

  // Copy static assets
  const cssContent = fs.readFileSync(path.join(ROOT_DIR, "src", "styles", "main.css"), "utf8");
  const jsContent = fs.readFileSync(path.join(ROOT_DIR, "src", "js", "app.js"), "utf8");
  writeOutput("assets/main.css", cssContent);
  writeOutput("assets/app.js", jsContent);

  const sitemapUrls = [];
  const addUrl = (locPath, priority) => {
    sitemapUrls.push({ loc: `${SITE_URL}${locPath}`, priority });
  };

  // 1. Homepage
  writeOutput(
    "index.html",
    renderHomePage({
      restaurants,
      categories: categoriesWithCounts,
      tickerEntries,
      stats
    })
  );
  addUrl("/", "1.0");

  // 2. Restaurant pages
  for (const restaurant of restaurants) {
    const relatedRestaurants = selectRelatedRestaurants(restaurant, restaurants);
    const html = renderRestaurantPage({
      restaurant,
      relatedRestaurants,
      categorySlugMap
    });
    writeOutput(`menu/${restaurant.slug}/index.html`, html);
    addUrl(`/menu/${restaurant.slug}/`, "0.9");
  }

  // 3. Category pages (include only populated categories in sitemap.xml; empty ones carry noindex, follow)
  for (const cat of categoriesWithCounts) {
    const html = renderCategoryPage({
      category: cat,
      restaurants: cat.restaurants,
      allCategories: categoriesWithCounts
    });
    writeOutput(`category/${cat.slug}/index.html`, html);
    if (cat.count > 0) {
      addUrl(`/category/${cat.slug}/`, "0.8");
    }
  }

  // 4. Static pages
  writeOutput("menus/index.html", renderAllMenusPage({ restaurants, stats }));
  addUrl("/menus/", "0.8");

  writeOutput(
    "categories/index.html",
    renderCategoriesIndexPage({ categories: categoriesWithCounts, stats })
  );
  addUrl("/categories/", "0.8");

  writeOutput("about/index.html", renderAboutPage({ stats }));
  addUrl("/about/", "0.5");

  writeOutput("how-we-source-data/index.html", renderHowWeSourcePage());
  addUrl("/how-we-source-data/", "0.6");

  writeOutput("contact/index.html", renderContactPage());
  addUrl("/contact/", "0.4");

  writeOutput("privacy-policy/index.html", renderPrivacyPage());
  addUrl("/privacy-policy/", "0.3");

  writeOutput("disclaimer/index.html", renderDisclaimerPage());
  addUrl("/disclaimer/", "0.4");

  // 404 fallback page (excluded from sitemap)
  writeOutput("404.html", renderNotFoundPage());

  // 5. robots.txt & sitemap.xml
  writeOutput(
    "robots.txt",
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
  );

  const today = new Date().toISOString().slice(0, 10);
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  writeOutput("sitemap.xml", sitemapXml);

  console.log(
    `Built Menu With Prices -> ${restaurants.length} restaurants, ${rawCategories.length} categories, ${totalItems} menu items, ${sitemapUrls.length} pages in dist/.`
  );
}

main();
