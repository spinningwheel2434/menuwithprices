const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const RESTAURANTS_DIR = path.join(DATA_DIR, "restaurants");
const DIST_DIR = path.join(ROOT_DIR, "dist");

function assert(condition, message) {
  if (!condition) {
    throw new Error(`VALIDATION ERROR: ${message}`);
  }
}

function main() {
  const categories = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "categories.json"), "utf8")
  );
  assert(categories.length === 63, `Expected 63 categories, found ${categories.length}`);

  const categoryNames = new Set(categories.map((c) => c.name));
  const categorySlugs = new Set();
  for (const c of categories) {
    assert(c.name && c.slug && c.description, `Invalid category entry: ${JSON.stringify(c)}`);
    assert(!categorySlugs.has(c.slug), `Duplicate category slug: ${c.slug}`);
    categorySlugs.add(c.slug);
  }

  const files = fs.readdirSync(RESTAURANTS_DIR).filter((f) => f.endsWith(".json"));
  assert(files.length >= 20, `Expected at least 20 restaurants, found ${files.length}`);

  const restaurantSlugs = new Set();
  let totalItems = 0;

  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(path.join(RESTAURANTS_DIR, file), "utf8"));
    assert(data.name && data.slug, `${file}: missing name or slug`);
    assert(!restaurantSlugs.has(data.slug), `Duplicate restaurant slug: ${data.slug}`);
    restaurantSlugs.add(data.slug);

    assert(data.initials && data.initials.length <= 3, `${file}: invalid initials`);
    assert(data.color && /^#[0-9a-fA-F]{6}$/.test(data.color), `${file}: invalid color`);
    assert(
      categoryNames.has(data.primaryCategory),
      `${file}: unknown primaryCategory "${data.primaryCategory}"`
    );
    for (const c of data.categories) {
      assert(categoryNames.has(c), `${file}: unknown category "${c}"`);
    }
    assert(data.updatedMonth, `${file}: missing updatedMonth`);
    assert(data.shortDescription && data.about, `${file}: missing description/about`);
    assert(Array.isArray(data.tips) && data.tips.length >= 4, `${file}: need 4 tips`);
    assert(Array.isArray(data.faqs) && data.faqs.length >= 2, `${file}: need 2+ FAQs`);
    assert(Array.isArray(data.menuCategories) && data.menuCategories.length >= 1, `${file}: missing menuCategories`);

    for (const mc of data.menuCategories) {
      assert(mc.name && Array.isArray(mc.items) && mc.items.length > 0, `${file}: empty menuCategory`);
      for (const item of mc.items) {
        assert(item.name, `${file}: missing item name`);
        assert(typeof item.price === "number" && item.price >= 0, `${file}: invalid price on ${item.name}`);
        totalItems++;
      }
    }
  }

  // Verify built HTML files exist and contain zero forbidden brand strings
  assert(fs.existsSync(path.join(DIST_DIR, "index.html")), "dist/index.html missing");
  assert(fs.existsSync(path.join(DIST_DIR, "sitemap.xml")), "dist/sitemap.xml missing");
  assert(fs.existsSync(path.join(DIST_DIR, "robots.txt")), "dist/robots.txt missing");

  const walkHtml = (dir) => {
    let results = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) results = results.concat(walkHtml(full));
      else if (entry.name.endsWith(".html")) results.push(full);
    }
    return results;
  };

  const sitemapContent = fs.readFileSync(path.join(DIST_DIR, "sitemap.xml"), "utf8");
  const sitemapLocs = new Set(
    [...sitemapContent.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  );
  const seenTitles = new Set();
  const seenDescriptions = new Set();

  const htmlFiles = walkHtml(DIST_DIR);
  for (const htmlFile of htmlFiles) {
    const content = fs.readFileSync(htmlFile, "utf8");
    const is404 = path.basename(htmlFile) === "404.html";
    assert(
      !/live\s*menu\s*prices/i.test(content),
      `Forbidden competitor brand string found in ${htmlFile}`
    );
    assert(
      content.includes("Menu With Prices"),
      `Missing brand name "Menu With Prices" in ${htmlFile}`
    );
    const h1Matches = content.match(/<h1\b/gi) || [];
    assert(h1Matches.length === 1, `Expected exactly 1 H1 in ${htmlFile}, found ${h1Matches.length}`);

    // Verify stylesheet and script paths resolve to existing files in dist/
    const resolveAsset = (assetHref) =>
      assetHref.startsWith("/")
        ? path.join(DIST_DIR, assetHref.slice(1))
        : path.resolve(path.dirname(htmlFile), assetHref);

    const cssMatch = content.match(/<link rel="stylesheet" href="([^"]+)"/);
    assert(cssMatch, `Missing stylesheet link in ${htmlFile}`);
    const cssTarget = resolveAsset(cssMatch[1]);
    assert(fs.existsSync(cssTarget), `Broken stylesheet path ${cssMatch[1]} in ${htmlFile}`);

    const jsMatch = content.match(/<script src="([^"]+)"/);
    assert(jsMatch, `Missing script tag in ${htmlFile}`);
    const jsTarget = resolveAsset(jsMatch[1]);
    assert(fs.existsSync(jsTarget), `Broken script path ${jsMatch[1]} in ${htmlFile}`);

    // Verify essential SEO tags are intact and unique
    const titleMatch = content.match(/<title>([^<]+)<\/title>/i);
    assert(titleMatch, `Missing title in ${htmlFile}`);
    assert(!seenTitles.has(titleMatch[1]), `Duplicate title "${titleMatch[1]}" in ${htmlFile}`);
    seenTitles.add(titleMatch[1]);

    const descMatch = content.match(/<meta name="description" content="([^"]+)"/);
    assert(descMatch, `Missing meta description in ${htmlFile}`);
    const decodedDesc = descMatch[1]
      .replace(/&amp;/g, "&")
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"');
    assert(
      decodedDesc.length >= 110 && decodedDesc.length <= 160,
      `Meta description length (${decodedDesc.length}) out of 110-160 range in ${htmlFile}: ${decodedDesc}`
    );
    assert(
      !seenDescriptions.has(decodedDesc),
      `Duplicate meta description "${decodedDesc}" in ${htmlFile}`
    );
    seenDescriptions.add(decodedDesc);

    const robotsMatch = content.match(/<meta name="robots" content="([^"]+)"/);
    assert(robotsMatch, `Missing meta robots tag in ${htmlFile}`);

    const canonMatch = content.match(/<link rel="canonical" href="(https:\/\/menuwithprices\.info[^"]*)"/);
    if (is404) {
      assert(!canonMatch, `404.html should not have a canonical link`);
      assert(robotsMatch[1] === "noindex, follow", `404.html must be noindex, follow`);
    } else {
      assert(canonMatch, `Missing canonical in ${htmlFile}`);
      if (robotsMatch[1].startsWith("index")) {
        assert(sitemapLocs.has(canonMatch[1]), `Indexable URL missing from sitemap.xml: ${canonMatch[1]}`);
      } else {
        assert(!sitemapLocs.has(canonMatch[1]), `Noindex URL should not be in sitemap.xml: ${canonMatch[1]}`);
      }
    }

    assert(content.includes('<meta property="og:title"'), `Missing og:title in ${htmlFile}`);

    // Verify all internal <a href="..."> resolve to real files in dist/
    const hrefRegex = /<a\b[^>]*\bhref="([^"]+)"/gi;
    let hrefMatch;
    while ((hrefMatch = hrefRegex.exec(content)) !== null) {
      const href = hrefMatch[1];
      if (
        href.startsWith("#") ||
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("mailto:")
      ) {
        continue;
      }
      const cleanHref = href.split(/[?#]/)[0];
      const baseDir = cleanHref.startsWith("/") ? DIST_DIR : path.dirname(htmlFile);
      const relClean = cleanHref.startsWith("/") ? cleanHref.slice(1) : cleanHref;
      let targetPath = path.resolve(baseDir, relClean);
      if (fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
        targetPath = path.join(targetPath, "index.html");
      }
      assert(
        targetPath.startsWith(DIST_DIR) && fs.existsSync(targetPath) && fs.statSync(targetPath).isFile(),
        `Broken internal link href="${href}" in ${htmlFile} -> ${targetPath}`
      );
    }
  }

  console.log(
    `Validation PASSED: ${files.length} restaurants, ${categories.length} categories, ${totalItems} menu items, ${htmlFiles.length} HTML pages verified.`
  );
}

main();
