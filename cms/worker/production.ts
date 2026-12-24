export const origin = 'https://www.emmasiddons.com';
export const pages = ['/', '/about-me/', '/how-i-can-help-you/', '/services-and-fees/', '/off-market-homes-hertfordshire/', '/contact/'];
const aliases = new Map([
  ['/aboutemma/', '/about-me/'],
  ['/how-can-emma-help-you/', '/how-i-can-help-you/'],
  ['/home-new/', '/'],
  ['/v2/', '/'],
]);

// Only the production domain serves an indexable site. Keep preview hosts isolated.
export function productionRoute(url: URL) {
  if (!['emmasiddons.com', 'www.emmasiddons.com'].includes(url.hostname)) return;
  const path = url.pathname.replace(/\/index\.html$/, '/');
  const slash = path.endsWith('/') ? path : path + '/';
  const canonical = aliases.get(slash) ?? (pages.includes(slash) ? slash : url.pathname);
  if (url.origin !== origin || canonical !== url.pathname) {
    return Response.redirect(origin + canonical + url.search, 301);
  }
  if (path === '/robots.txt') {
    return new Response('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /*?preview=\n\nSitemap: ' + origin + '/sitemap.xml\n',
      {headers: {'Content-Type':'text/plain; charset=utf-8'}});
  }
  if (path === '/sitemap.xml') {
    const entries = pages.map(page => '<url><loc>' + origin + page + '</loc></url>').join('\n');
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries + '\n</urlset>',
      {headers: {'Content-Type':'application/xml; charset=utf-8'}});
  }
}

export function publicMetadata(rewriter: HTMLRewriter, path: string) {
  rewriter.on('meta[name="robots"]', {element(el){el.setAttribute('content','index, follow');}});
  rewriter.on('link[rel="canonical"]', {element(el){el.setAttribute('href',origin+path);}});
  rewriter.on('meta[property="og:url"]', {element(el){el.setAttribute('content',origin+path);}});
  for (const selector of ['meta[property="og:image"]','meta[name="twitter:image"]']) {
    rewriter.on(selector, {element(el){
      const src = el.getAttribute('content');
      if (src) el.setAttribute('content', origin + new URL(src,origin).pathname);
    }});
  }
}
