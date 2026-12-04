const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const base='https://fuyugakuru.github.io/rift-atlas/';
const excluded=new Set(['account.html','player.html','community-builds.html','404.html']);
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const entries=[];
for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.html')).sort()){
 if(excluded.has(file)||/^google[a-z0-9]+\.html$/i.test(file))continue;
 const full=path.join(root,file);let html=fs.readFileSync(full,'utf8');
 if(/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html))continue;
 const url=base+(file==='index.html'?'':file),localized=/src=["']i18n\.js/.test(html);
 html=html.replace(/\s*<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'').replace(/\s*<link\b[^>]*rel=["']alternate["'][^>]*hreflang=["'][^"']*["'][^>]*>/gi,'');
 let tags='<link rel="canonical" href="'+esc(url)+'">';
 if(localized)for(const [lang,href] of [['ru',url],['en',url+'?lang=en'],['x-default',url]])tags+='<link rel="alternate" hreflang="'+lang+'" href="'+esc(href)+'">';
 html=html.replace(/i18n\.js(?:\?[^"']*)?/g,'i18n.js?v=20261204-search').replace(/<\/head>/i,tags+'</head>');fs.writeFileSync(full,html);
 const variants=localized?[url,url+'?lang=en']:[url];
 for(const href of variants){const links=localized?[['ru',url],['en',url+'?lang=en'],['x-default',url]].map(([lang,u])=>'<xhtml:link rel="alternate" hreflang="'+lang+'" href="'+esc(u)+'"/>').join(''):'';entries.push('<url><loc>'+esc(href)+'</loc>'+links+'</url>')}
}
fs.writeFileSync(path.join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+entries.join('\n')+'\n</urlset>\n');console.log(entries.length+' public language URLs');
