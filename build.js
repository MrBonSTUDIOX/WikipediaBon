// Builds character pages, llms files and sitemap from the database inside index.html
const fs=require("fs"),vm=require("vm");
const SITE="https://wikipediabon.com",html=fs.readFileSync("index.html","utf8");
const img=html.match(/const IMG=\{[\s\S]*?\};/)[0];
const a=html.indexOf("const MRBON="),b=html.indexOf("const ORDER=",a);
if(a<0||b<0)throw new Error("Character database not found in index.html");
const list=vm.runInNewContext(img+"\n"+html.slice(a,b)+"\n;BUILTIN");
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const text=d=>{d=String(d||"");return d[0]==="@"?fs.readFileSync(d.slice(1).split("?")[0],"utf8").trim():d.trim()};
const full=c=>c.phases?c.phases.map(p=>`# ${p.n}\n\n${text(p.d==="="?c.description:p.d)}`).join("\n\n"):text(c.description);
const body=t=>t.split(/\n\s*\n/).map(x=>x.split("\n").map(l=>/^#+ /.test(l)?`<h2>${esc(l.replace(/^#+ /,""))}</h2>`:l.trim()?`<p>${esc(l)}</p>`:"").join("")).join("\n");
const abs=p=>p&&!/^(data|https?):/.test(p)?SITE+"/"+p.replace(/^\.?\//,""):p||"";
const chars=list.map(c=>({name:c.name,rarity:c.rarity,slug:slug(c.name),img:abs(c.photoURL),hash:String(c.id||"").replace(/^b-/,""),text:full(c)}));
const url=c=>`${SITE}/characters/${c.slug}`;
function page(path,title,desc,content,ld){return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,"\\u003c")}</script>
<style>body{margin:0;padding:16px;background:#0d1020;color:#f3efe8;font:16px/1.6 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:22px;border-radius:28px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);overflow-wrap:anywhere}img{display:block;max-width:100%;max-height:420px;margin:auto}a{color:#8fc2ff}</style>
</head><body><main><nav><a href="/">WikipediaBon</a> · <a href="/characters/">All characters</a></nav>
${content}
</main></body></html>\n`}
fs.mkdirSync("characters",{recursive:true});
const links=chars.map(c=>`<li><a href="/characters/${c.slug}">${esc(c.name)}</a> — ${esc(c.rarity)}</li>`).join("\n");
for(const c of chars){
  const desc=`${c.name} (${c.rarity}): `+c.text.split("\n").filter(l=>l.trim()&&!l.startsWith("#")).join(" ").slice(0,140);
  fs.writeFileSync(`characters/${c.slug}.html`,page(`/characters/${c.slug}`,`${c.name} — WikipediaBon`,desc,
`<article><h1>${esc(c.name)}</h1><p><b>Rarity:</b> ${esc(c.rarity)}</p>${c.img?`<img src="${esc(c.img)}" alt="${esc(c.name)}">`:""}
${body(c.text)}</article>${c.hash?`<p><a href="/#${esc(c.hash)}">Open in the gallery</a></p>`:""}
<h2>Other characters</h2><ul>${links}</ul>`,
  {"@context":"https://schema.org","@type":"Article",headline:c.name,description:desc,image:c.img||undefined,url:url(c),inLanguage:"en",publisher:{"@type":"Organization",name:"MrBon StudioX"}}));
}
fs.writeFileSync("characters/index.html",page("/characters/","All characters — WikipediaBon","All characters of the MrBon universe.",`<h1>All characters</h1><ul>${links}</ul>`,{"@context":"https://schema.org","@type":"CollectionPage",name:"All characters",url:SITE+"/characters/"}));
const head="# WikipediaBon\n\n> English-language encyclopedia of fictional characters from the MrBon universe. Created by Asadullah Elchoev (MrBon StudioX).\n\n";
fs.writeFileSync("llms.txt",head+`Full text: ${SITE}/llms-full.txt\n\n## Characters\n\n`+chars.map(c=>`- [${c.name}](${url(c)}) — ${c.rarity}`).join("\n")+"\n");
fs.writeFileSync("llms-full.txt",head+chars.map(c=>`---\n\n## ${c.name}\n\nRarity: ${c.rarity}\nPage: ${url(c)}\n\n${c.text.replace(/^#+ /gm,"### ")}\n`).join("\n"));
const urls=["/","/characters/","/privacy-policy.html","/contact.html",...chars.map(c=>"/characters/"+c.slug)];
fs.writeFileSync("sitemap.xml",`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync("robots.txt",`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log("Built",chars.length,"characters");
