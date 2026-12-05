const locales = [['en-US', 'en', 'rss.xml'], ['zh-CN', 'zh-CN', 'zh/rss.xml']]

function xml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[char])
}

function line(value) {
  return value.replace(/[\r\n]+/g,' ').replace(/[\\\[\]]/g,'\\$&')
}

export function publicationMode(args, manifest) {
  if (!args.length) return false
  if (args.length !== 1 || args[0] !== '--publication') throw new Error('Usage: node scripts/export-site.mjs [--publication]')
  if (manifest.review || !manifest.founder || !manifest.projects.some(row=>row.visibility==='public') ||
    !manifest.posts.some(row=>row.status==='published')) {
    throw new Error('Publication requires approved public founder, project and article content')
  }
  return true
}

export function discovery(manifest, publication = false) {
  const { site, pages } = manifest
  const origin = site.origin
  const projects = manifest.projects.filter(row=>row.visibility==='public')
  const posts = manifest.posts.filter(row=>row.status==='published')
  const projectIds = new Set(projects.map(row=>row.id))
  const postIds = new Map(posts.map(row=>[row.id + ':' + row.lang,row]))
  const eligible = pages.filter(page=>{
    const lang = page.locale==='en-US'?'en':'zh-CN'
    if (page.kind==='project') return projectIds.has(page.id)
    if (page.kind==='post') return postIds.has(page.id+':'+lang)
    if (page.kind==='category') return posts.some(row=>row.lang===lang && row.category===page.id)
    if (page.kind==='tag') return posts.some(row=>row.lang===lang && row.tags.includes(page.id))
    if (page.kind==='series') return posts.some(row=>row.lang===lang && row.series===page.id)
    return true
  })
  const current = new Set(eligible.map(page=>page.path))
  const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n'
  const files = new Map([
    ['robots.txt','User-agent: *\nAllow: /\n' + (publication ? 'Sitemap: '+origin+'/sitemap.xml\n' : '')],
    ['sitemap.xml', declaration + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
      eligible.map(page => {
        const locales = page.locale === 'en-US' ? [['en',page.path],['zh-CN',page.alternate]] : [['en',page.alternate],['zh-CN',page.path]]
        const links = current.has(page.alternate) ? locales.map(([lang,path])=>
          '<xhtml:link rel="alternate" hreflang="'+lang+'" href="'+xml(origin+path)+'"/>').join('') : ''
        return '<url><loc>'+xml(origin+page.path)+'</loc>'+links+'</url>'
      }).join('\n') + '\n</urlset>\n'],
    ['site-data/projects.json', JSON.stringify(projects.map(row=>({
      id:row.id, name:row.name, category:row.category, tags:row.tags,
      pages:Object.fromEntries(eligible.filter(page=>page.kind==='project' && page.id===row.id)
        .map(page=>[page.locale,origin+page.path])),
      repository:row.links.repository, docs:row.links.docs, maturity:row.maturity, license:row.license,
    })),null,2)+'\n'],
  ])
  const list = (rows) => rows.map(page => '- ['+line(page.title)+']('+origin+page.path+'): '+line(page.summary??page.description)).join('\n')
  files.set('llms.txt','# '+line(site.name)+'\n\n> '+line(site.summary.en)+'\n\n## Projects\n\n'+
    list(eligible.filter(page=>page.kind==='project'))+'\n\n## Articles\n\n'+list(eligible.filter(page=>page.kind==='post'))+'\n')
  for (const [locale,lang,path] of locales) {
    const articles = eligible.filter(page=>page.kind==='post' && page.locale===locale).map(page=>({
      page, post:postIds.get(page.id+':'+lang),
    })).sort((a,b)=>b.post.publishedAt.localeCompare(a.post.publishedAt) || a.page.path.localeCompare(b.page.path,'en'))
    const home = origin + (lang==='en'?'/blog/':'/zh/blog/')
    const items = articles.map(({page,post})=>'<item><title>'+xml(page.title)+'</title><link>'+xml(origin+page.path)+
      '</link><guid>'+xml(origin+page.path)+'</guid><description>'+xml(page.summary??page.description)+'</description><dc:creator>'+
      xml(post.author === manifest.founder?.id ? manifest.founder.name : site.name)+'</dc:creator><pubDate>'+
      new Date(post.publishedAt+'T00:00:00Z').toUTCString()+'</pubDate></item>').join('\n')
    files.set(path,declaration+'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>\n<title>'+xml(site.name)+
      '</title><link>'+xml(home)+'</link><description>'+xml(site.summary[lang])+'</description><language>'+lang+
      '</language><atom:link href="'+xml(origin+'/'+path)+'" rel="self" type="application/rss+xml"/>\n'+items+'\n</channel></rss>\n')
  }
  return files
}
