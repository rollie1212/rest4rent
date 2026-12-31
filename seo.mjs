export const languages=['cs','ru','en']
export const root=lang=>lang==='cs'?'':'/'+lang
export const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const names=['prodej-kavarny-praha-vinohrady-120-m2','prodej-baru-praha-zizkov-65-m2','prodej-bistra-praha-vinohrady-100-m2','prodej-dark-kitchen-praha-ip-pavlova','prodej-obchodu-praha-8']
export function slugFor(p){
 const title=p.title.cs.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,74).replace(/-+$/,'')
 return (title||'praha')+'-'+p.id
}
export const pathFor=p=>'/nabidky/'+(p.slug||slugFor(p))
export const imageFor=p=>p.photos?.length?'/media/'+p.photos[0]+'.webp':'/'+p.image+'.webp'
export const sectionFor=p=>({1:'flats',2:/\bbaru?\b/i.test(p.title.cs)&&!/kavár/i.test(p.title.cs)?'bars':'cafes',3:'restaurants',4:'bistros',5:'shops'})[p.category]
export const paths={business:'/prodej-podniku-praha',flats:'/prodej-bytu-praha',cafes:'/prodej-kavarny-praha',restaurants:'/prodej-restaurace-praha',bars:'/prodej-baru-praha',bistros:'/prodej-bistra-praha',shops:'/prenechani-provozovny',valuation:'/odhad-ceny-bytu-praha',sell:'/prodat-podnik',about:'/o-nas',journal:'/journal'}
export const available=(p,l)=>Boolean(p.title[l]&&(!p.description.cs||p.description[l]))
export function sitemap(base,articles,properties){
 const entries=['/',...Object.values(paths),...articles.map(a=>'/journal/'+a[0])].map(path=>({path,languages}))
 for(const p of properties)if(!p.demo)entries.push({path:pathFor(p),languages:languages.filter(lang=>available(p,lang)),date:p.updated_at})
 return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries.map(e=>e.languages.map(l=>'<url><loc>'+esc(base+root(l)+e.path)+'</loc>'+(e.date?'<lastmod>'+e.date.toISOString()+'</lastmod>':'')+'</url>').join('')).join('')+'</urlset>'
}
export function head({base,path,lang,title,desc,image,kind,entity,crumbs,property,extra=[]}){
 const url=base+root(lang)+path, name=title+' | rest4rent'
 const locales=languages.filter(l=>!property||available(property,l))
 const robots=property&&(property.demo||!locales.includes(lang))?'<meta name="robots" content="noindex">':''
 const agent={'@type':'RealEstateAgent','@id':base+'/#rest4rent',name:'rest4rent',url:base+'/',areaServed:'Praha'}
 const person=extra.find(item=>item['@type']==='Person')
 if(kind==='AboutPage'&&person)agent.founder={'@id':person['@id']}
 const graph=[agent,{'@type':kind,name:kind==='WebSite'?'rest4rent':title,description:desc,url,image:base+image,inLanguage:lang,publisher:{'@id':agent['@id']},...entity},...extra]
 if(crumbs.length>1)graph.push({'@type':'BreadcrumbList',itemListElement:crumbs.map(([label,href],i)=>({'@type':'ListItem',position:i+1,name:label,item:base+root(lang)+href}))})
 const tags={'og:title':name,'og:description':desc,'og:url':url,'og:image':base+image,'og:type':kind==='Article'?'article':'website','og:site_name':'rest4rent','og:locale':{cs:'cs_CZ',en:'en_GB',ru:'ru_RU'}[lang]}
 return `<title>${esc(name)}</title>${robots}<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}">
 ${Object.entries(tags).map(([k,v])=>`<meta property="${k}" content="${esc(v)}">`).join('')}
 <meta name="twitter:card" content="summary_large_image">
 ${[...locales,'x-default'].map(l=>`<link rel="alternate" hreflang="${l}" href="${esc(base+root(l==='x-default'?'cs':l)+path)}">`).join('')}
 <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>`
}
