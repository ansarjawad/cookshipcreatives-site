/* Builds the static, crawlable pages: one page per industry (from the ad library in config.js),
   sitemap.xml and robots.txt. Run:  node scripts/build-seo.js   then commit the output.
   Why: index.html draws the library with JavaScript, so crawlers that don't run JS (most AI crawlers)
   see almost none of it. These pages put the same content in plain HTML. */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "config.js"), "utf8");
const { SITE, ADS, INDUSTRIES, FORMATS, PLANS, PHASES, STUDIO, LEARN } =
  new Function(src + "\nreturn {SITE,ADS,INDUSTRIES,FORMATS,PLANS,PHASES,STUDIO:typeof STUDIO!=='undefined'?STUDIO:null,LEARN:typeof LEARN!=='undefined'?LEARN:null};")();

const ORIGIN = "https://cookshipcreatives.com";
const TODAY = new Date().toISOString().slice(0, 10);
const slug = s => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const stageName = id => (PHASES.find(p => p.id === id) || {}).name || id;
const poster = a => a.video ? a.video.replace(/\.mp4$/i, ".webp") : null;
const fmtDesc = Object.fromEntries(FORMATS.map(f => [f.name, f.desc]));

const CSS = `:root{--cloud:#FFFBF3;--sky:#CDE9F6;--sun:#FFB938;--tomato:#E2553B;--tomato-deep:#B33A22;--teal:#17706F;--ink:#2A1A12;--ink-muted:#6B5446;--line:#EADFD2;--chip:#F1E8DC;--display:"Lilita One","Nunito",system-ui,sans-serif;--body:"Nunito",system-ui,sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--cloud);color:var(--ink);font:400 16px/1.55 var(--body)}img{max-width:100%;display:block}a{color:var(--tomato-deep)}
.wrap{max-width:1120px;margin:0 auto;padding:0 18px}h1,h2,h3{font-family:var(--display);font-weight:400;line-height:1.08;margin:0;text-wrap:balance}
h1{font-size:clamp(30px,5vw,52px)}h2{font-size:clamp(24px,3.6vw,34px)}h3{font-size:19px}
header{background:var(--cloud);border-bottom:1px solid var(--line)}header .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;padding-bottom:12px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font:400 20px var(--display);color:var(--ink);text-decoration:none}.brand img{width:34px;height:34px}
.btn{display:inline-block;background:var(--tomato-deep);color:#fff;text-decoration:none;font-weight:800;border-radius:999px;padding:10px 20px}
.hero{background:var(--sky);padding:44px 0 36px}.hero p{max-width:62ch;font-size:18px;color:var(--ink-muted)}.crumbs{font-size:14px;margin:0 0 14px}
section{padding:36px 0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:20px;margin-top:22px}
.card{background:#fff;border:1px solid var(--line);border-radius:20px;overflow:hidden}.card img{width:100%;aspect-ratio:9/16;object-fit:cover;background:var(--chip)}
.card div{padding:12px 14px 16px}.card p{margin:4px 0 0;font-size:14px;color:var(--ink-muted)}.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tags span{background:var(--chip);border-radius:999px;font-size:12px;font-weight:800;padding:3px 10px}
.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none;margin:16px 0 0}.chips a{display:block;background:var(--chip);border-radius:999px;padding:8px 16px;font-weight:800;text-decoration:none;color:var(--ink)}
footer{border-top:1px solid var(--line);padding:26px 0;font-size:14px;color:var(--ink-muted)}`;

const head = ({ title, desc, path: p, extra = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${ORIGIN}${p}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cookshipcreatives">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${ORIGIN}${p}">
<meta property="og:image" content="${ORIGIN}/assets/coopers-waving.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/cookie.webp">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@400;600;800&display=swap" rel="stylesheet">
<style>${CSS}</style>
${extra}
</head>`;

const industries = INDUSTRIES.map(i => ({ ...i, slug: slug(i.name), ads: ADS.filter(a => a.industry === i.name) })).filter(i => i.ads.length);

function industryPage(ind) {
  const p = `/ads/${ind.slug}/`;
  const title = `Animated Video Ads for ${ind.name} Brands | Cookshipcreatives`;
  const formats = [...new Set(ind.ads.map(a => a.format))];
  const styles = [...new Set(ind.ads.map(a => a.visual))];
  const desc = `${ind.desc} See ${ind.ads.length} animated ad example${ind.ads.length > 1 ? "s" : ""} for ${ind.name.toLowerCase()} brands, in ${styles.slice(0, 3).join(", ").toLowerCase()} and more.`.slice(0, 300);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": ORIGIN + p, url: ORIGIN + p, name: title, description: ind.desc, isPartOf: { "@id": ORIGIN + "/#website" },
        mainEntity: { "@type": "ItemList", numberOfItems: ind.ads.length, itemListElement: ind.ads.map((a, n) => ({ "@type": "ListItem", position: n + 1, name: a.title })) } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Cookshipcreatives", item: ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: "Ad library", item: ORIGIN + "/#library" },
        { "@type": "ListItem", position: 3, name: ind.name, item: ORIGIN + p } ] },
    ],
  };
  const cards = ind.ads.map(a => {
    const img = poster(a);
    return `<article class="card">${img ? `<img src="/${esc(img)}" alt="${esc(`${a.title}: ${a.visual} ${a.format.toLowerCase()} example for ${ind.name.toLowerCase()}`)}" loading="lazy" width="270" height="480">` : ""}<div><h3>${esc(a.title)}</h3><p>${esc(a.credit || "")}</p><div class="tags" style="padding:0"><span>${esc(a.visual)}</span><span>${esc(a.format)}</span><span>${esc(stageName(a.stage))} stage</span></div></div></article>`;
  }).join("\n");
  const fmtList = formats.map(f => `<li><b>${esc(f)}.</b> ${esc(fmtDesc[f] || "")}</li>`).join("");
  const others = industries.filter(o => o.slug !== ind.slug).map(o => `<li><a href="/ads/${o.slug}/">${esc(o.name)}</a></li>`).join("");
  return `${head({ title, desc, path: p, extra: `<script type="application/ld+json">${JSON.stringify(ld)}</script>` })}
<body>
<header><div class="wrap"><a class="brand" href="/"><img src="/assets/cookie.webp" alt="" width="34" height="34"><span>Cookshipcreatives</span></a><a class="btn" href="/#packages">See packages</a></div></header>
<main>
<div class="hero"><div class="wrap">
<p class="crumbs"><a href="/">Cookshipcreatives</a> › <a href="/#library">Ad library</a> › ${esc(ind.name)}</p>
<h1>Animated video ads for ${esc(ind.name.toLowerCase())} brands</h1>
<p>${esc(ind.desc)}</p>
</div></div>
<section><div class="wrap">
<h2>${ind.ads.length} animated ad example${ind.ads.length > 1 ? "s" : ""} in ${esc(ind.name.toLowerCase())}</h2>
<p style="max-width:62ch;color:var(--ink-muted)">Each example is tagged by buying stage (Trigger, Exploration, Evaluation, Purchase), visual style and ad format, so you can see what fits where your customer is. Play any of them in the <a href="/#library">full ad library</a>.</p>
<div class="grid">
${cards}
</div></div></section>
<section style="background:#fff"><div class="wrap">
<h2>Ad formats used in ${esc(ind.name.toLowerCase())}</h2>
<ul style="max-width:70ch;line-height:1.7">${fmtList}</ul>
</div></section>
<section><div class="wrap">
<h2>Want ads like these for your ${esc(ind.name.toLowerCase())} brand?</h2>
<p style="max-width:62ch;color:var(--ink-muted)">Packages start at $${PLANS[0].price.toLocaleString("en-US")} for ${PLANS[0].ads} animated video ads of 15 seconds to 2 minutes each, built around your brand. Or order a single custom ad. <a href="/#packages">See packages and prices</a>.</p>
<p><a class="btn" href="${esc(SITE.calLink)}">Book a call</a></p>
<h2 style="margin-top:34px;font-size:22px">More industries</h2>
<ul class="chips">${others}</ul>
</div></section>
</main>
<footer><div class="wrap">© ${new Date().getFullYear()} Cookshipcreatives · <a href="/">Home</a> · <a href="/privacy.html">Privacy Policy</a></div></footer>
<script src="/config.js"></script><script src="/analytics.js"></script>
</body>
</html>
`;
}

for (const ind of industries) {
  const dir = path.join(root, "ads", ind.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), industryPage(ind));
}

const urls = [["/", "1.0"], ...industries.map(i => [`/ads/${i.slug}/`, "0.7"]), ["/privacy.html", "0.2"]];
fs.writeFileSync(path.join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(([u, pr]) => `  <url><loc>${ORIGIN}${u}</loc><lastmod>${TODAY}</lastmod><priority>${pr}</priority></url>`).join("\n") + `\n</urlset>\n`);
fs.writeFileSync(path.join(root, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

// Home page: the industry link list that gets injected into index.html between the markers (also used for the FAQ/JSON-LD check)
fs.writeFileSync(path.join(__dirname, "industries.json"), JSON.stringify(industries.map(i => ({ name: i.name, slug: i.slug, count: i.ads.length })), null, 1));
console.log("pages:", industries.map(i => `${i.slug}(${i.ads.length})`).join(" "));
