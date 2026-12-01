/* Idempotent: rewrites the SEO head tags and the static crawlable block in index.html. Run after build-seo.js. */
const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const f=path.join(root,"index.html");let h=fs.readFileSync(f,"utf8");
const src=fs.readFileSync(path.join(root,"config.js"),"utf8");
const {SITE,PLANS,SINGLE}=new Function(src+"\nreturn {SITE,PLANS,SINGLE};")();
const inds=JSON.parse(fs.readFileSync(path.join(__dirname,"industries.json"),"utf8"));
const O="https://cookshipcreatives.com";
const title="AI Animated Video Ads for DTC Brands | Cookshipcreatives";
const desc="Cookshipcreatives makes AI animated video ads for DTC and social brands, built for every stage of how people buy. Packages from $"+PLANS[0].price.toLocaleString("en-US")+". Browse 100+ ad examples by industry.";
const money=n=>"$"+n.toLocaleString("en-US");
const faqs=[
 ["What does Cookshipcreatives make?","Animated video ads for social media and DTC brands. Every ad is built around your brand and aimed at one of four buying stages: Trigger, Exploration, Evaluation or Purchase."],
 ["How much do animated ads cost?",`Packages: ${PLANS.map(p=>`${p.name} is ${p.ads} ads for ${money(p.price)}`).join("; ")}. A single custom video ad is ${money(SINGLE.base)} for up to ${SINGLE.includedSeconds/60} minutes, then ${money(SINGLE.extraPerSec)} per extra second.`],
 ["How long are the ads?",`Package ads run from ${SINGLE.minSeconds} seconds up to ${SINGLE.includedSeconds/60} minutes. A single custom video can be up to ${SINGLE.maxSeconds/60} minutes.`],
 ["Which industries do you have ad examples for?","The ad library covers "+inds.map(i=>i.name.toLowerCase()).join(", ")+". Each industry has its own page with examples."],
 ["How do I start?","Book a discovery call, or choose a package and check out. Both are on this page."],
];
const ld={"@context":"https://schema.org","@graph":[
 {"@type":"WebSite","@id":O+"/#website",url:O+"/",name:"Cookshipcreatives"},
 {"@type":"ProfessionalService","@id":O+"/#org",name:"Cookshipcreatives",url:O+"/",logo:O+"/assets/cookie.webp",image:O+"/assets/coopers-waving.webp",email:SITE.email,
  description:"AI animated video ad studio for DTC and social brands.",
  sameAs:["https://www.instagram.com/cookshipcreatives/","https://www.tiktok.com/@cookshipcreatives","https://www.youtube.com/@cookshipcreatives","https://www.facebook.com/cookshipcreatives","https://www.linkedin.com/company/cookshipcreatives/","https://www.threads.com/@cookshipcreatives","https://x.com/getcookship"],
  makesOffer:PLANS.map(p=>({"@type":"Offer",name:p.name+" package: "+p.ads+" animated video ads",price:String(p.price),priceCurrency:"USD",url:p.checkout}))},
 {"@type":"FAQPage",mainEntity:faqs.map(([q,a])=>({"@type":"Question",name:q,acceptedAnswer:{"@type":"Answer",text:a}}))}]};
const e=s=>s.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
const headBlock=`<!--seo:start-->
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${O}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cookshipcreatives">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${O}/">
<meta property="og:image" content="${O}/assets/coopers-waving.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<!--seo:end-->`;
if(h.includes("<!--seo:start-->")) h=h.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/,()=>headBlock);
else h=h.replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>\s*<meta property="og:title"[^>]*>\s*<meta property="og:description"[^>]*>\s*<meta property="og:image"[^>]*>/,headBlock);
const body=`<!--seo-body:start-->
  <section id="seo-info" aria-labelledby="seo-h" style="padding:56px 0;background:var(--white)">
    <div class="wrap">
      <p class="eyebrow">Ad examples by industry</p>
      <h2 id="seo-h">Animated video ads for every kind of brand</h2>
      <ul style="list-style:none;padding:0;margin:18px 0 34px;display:flex;flex-wrap:wrap;gap:8px">
${inds.map(i=>`        <li><a href="/ads/${i.slug}/" style="display:block;background:var(--chip);border-radius:999px;padding:8px 16px;font-weight:800;text-decoration:none;color:var(--ink)">${e(i.name)} (${i.count})</a></li>`).join("\n")}
      </ul>
      <h2 style="font-size:clamp(22px,3vw,30px)">Prices</h2>
      <ul style="line-height:1.8;max-width:70ch">
${PLANS.map(p=>`        <li><b>${p.name}:</b> ${p.ads} animated video ads, ${money(p.price)}</li>`).join("\n")}
        <li><b>Single custom video ad:</b> ${money(SINGLE.base)} for up to ${SINGLE.includedSeconds/60} minutes, then ${money(SINGLE.extraPerSec)} per extra second</li>
      </ul>
      <h2 style="font-size:clamp(22px,3vw,30px);margin-top:30px">Questions</h2>
${faqs.map(([q,a])=>`      <h3 style="margin:18px 0 4px;font-size:18px">${e(q)}</h3>\n      <p style="margin:0;max-width:70ch;color:var(--ink-muted)">${e(a)}</p>`).join("\n")}
    </div>
  </section>
<!--seo-body:end-->`;
if(h.includes("<!--seo-body:start-->")) h=h.replace(/<!--seo-body:start-->[\s\S]*?<!--seo-body:end-->/,()=>body);
else h=h.replace(/\n<\/main>/,()=>"\n  "+body+"\n\n</main>");
fs.writeFileSync(f,h);console.log("ok",h.includes("<!--seo:start-->"),h.includes("<!--seo-body:start-->"));
