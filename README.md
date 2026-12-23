# Menu With Prices

Independent US restaurant menu price guide — real menus, real price estimates, dated and organized by cuisine.

## Quick Start

```bash
# 1. Build the static site into dist/
node scripts/build.js

# 2. Validate all JSON data, schemas, HTML output, and branding rules
node scripts/validate-data.js

# 3. Start the local web server (serves clean URLs at http://localhost:3000/)
node server.js
```

## Scaling to 370+ Restaurants

1. Add a new `<restaurant-slug>.json` file under `data/restaurants/` matching the schema used by existing files (e.g. `data/restaurants/buffalo-wild-wings.json`).
2. Run `node scripts/build.js` and `node scripts/validate-data.js`.
3. The homepage live stats, A–Z directory, category counts, `sitemap.xml`, and JSON-LD structured data update automatically.
