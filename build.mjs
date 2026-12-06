// 말랑도감 정적 사이트 빌더 (외부 의존성 없음, Node 18+)
//   node build.mjs           → dist/ 생성
//   node build.mjs --serve   → 빌드 후 http://localhost:8788 에서 미리보기
//
// 구조
//   src/layouts/base.html     공통 <head>/뼈대
//   src/partials/*.html       헤더·푸터 등 조각 ({{> name}} 으로 삽입)
//   src/pages/**/*.html       일반 페이지 (파일 경로 = URL, 맨 위 --- 메타 --- )
//   src/templates/*.html      데이터로 자동 생성되는 페이지 템플릿 (icon, category)
//   src/icons/*.svg           캐릭터 원본 ({{body}}, {{accent}} 가 색상 토큰)
//   src/static/images/*.png   PNG 이미지 항목 (icons.json 에서 "type": "image" 로 등록, tools/slice-sheet.py 로 생성)
//   src/data/icons.json       캐릭터 이름·설명·태그·카테고리
//   src/static/**             그대로 복사되는 파일 (_headers, favicon, 도구 등)
//   assets/**                 CSS / JS / 이미지 (그대로 복사)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');
const write = (file, text) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); };
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonForHtml = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const site = JSON.parse(read('site.config.json'));
const data = JSON.parse(read('src', 'data', 'icons.json'));
const today = new Date().toISOString().slice(0, 10);
const baseUrl = site.url.replace(/\/$/, '');

// ---------- 데이터 준비 ----------
const catById = Object.fromEntries(data.categories.map((c) => [c.id, c]));
const icons = data.icons.map((i) => {
  if (!catById[i.category]) throw new Error(`알 수 없는 카테고리: ${i.id} → ${i.category}`);
  if (i.type === 'image') {
    if (!existsSync(join(SRC, 'static', 'images', `${i.id}.png`))) throw new Error(`PNG 파일 없음: src/static/images/${i.id}.png`);
    return { ...i, body: '', accent: '', svg: '' };
  }
  const file = join(SRC, 'icons', `${i.id}.svg`);
  if (!existsSync(file)) throw new Error(`SVG 파일 없음: src/icons/${i.id}.svg`);
  return { ...i, svg: readFileSync(file, 'utf8') };
});
// 도감에서 같은 카테고리끼리 모여 보이도록 카테고리 순서대로 정렬 (JSON 안에서는 어디에 추가해도 됨)
const catOrder = data.categories.map((c) => c.id);
icons.sort((a, b) => catOrder.indexOf(a.category) - catOrder.indexOf(b.category));
const fillTpl = (tpl, body, accent) => tpl.replaceAll('{{body}}', body).replaceAll('{{accent}}', accent);
const inlineSvg = (icon, label = false) =>
  fillTpl(icon.svg, icon.body, icon.accent)
    .replace(' width="128" height="128"', '')
    .replace('<svg ', label ? `<svg role="img" aria-label="${esc(icon.name)}" ` : '<svg aria-hidden="true" focusable="false" ');

// ---------- 템플릿 엔진 ----------
const partials = {};
for (const f of readdirSync(join(SRC, 'partials'))) partials[f.replace(/\.html$/, '')] = read('src', 'partials', f);
const TAG = /\{\{\s*(>\s*)?([@\w.\-]+)\s*\}\}/g;
function render(tpl, vars, depth = 0) {
  if (depth > 5) throw new Error('partial 중첩이 너무 깊습니다');
  return tpl.replace(TAG, (m, inc, key) => {
    if (inc) {
      if (!(key in partials)) throw new Error(`partial 없음: ${key}`);
      return render(partials[key], vars, depth + 1);
    }
    return key in vars ? String(vars[key]) : '';
  });
}
function parseFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: text.slice(m[0].length) };
}

// ---------- 공통 변수 / 조각 생성 ----------
const imgTag = (icon, label) => `<img src="/images/${icon.id}.png" alt="${label ? esc(icon.name) : ''}" width="512" height="512" loading="${label ? 'eager' : 'lazy'}" decoding="async">`;
const art = (icon, label = false) => (icon.type === 'image' ? imgTag(icon, label) : inlineSvg(icon, label));
const card = (icon) =>
  `<li class="card" data-cat="${icon.category}" data-search="${esc([icon.name, ...icon.tags, catById[icon.category].name].join(' ').toLowerCase())}">` +
  `<a href="/icons/${icon.id}/"><span class="card-art">${art(icon)}</span><span class="card-name">${esc(icon.name)}</span>` +
  `<span class="card-cat">${esc(catById[icon.category].name)}</span></a></li>`;
const gridOf = (list, id = '') => `<ul class="grid"${id ? ` id="${id}"` : ''}>${list.map(card).join('')}</ul>`;
const adSlot = () =>
  site.adsenseClient && site.adsenseSlot
    ? `<aside class="ad" aria-label="광고"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(site.adsenseClient)}" data-ad-slot="${esc(site.adsenseSlot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></aside>`
    : '';
const globals = {
  'site.name': esc(site.name),
  'site.tagline': esc(site.tagline),
  'site.url': baseUrl,
  'site.email': esc(site.contactEmail),
  'site.operator': esc(site.operator),
  'site.effectiveDate': esc(site.effectiveDate),
  year: new Date().getFullYear(),
  icon_count: icons.length,
  category_count: data.categories.length,
  '@icon_grid': gridOf(icons, 'grid'),
  '@category_chips': data.categories.map((c) => `<button type="button" class="chip" data-cat="${c.id}">${esc(c.name)}</button>`).join(''),
  '@category_cards': data.categories
    .map((c) => {
      const list = icons.filter((i) => i.category === c.id);
      return `<li class="cat-card"><a href="/category/${c.id}/"><span class="cat-art">${list.slice(0, 3).map((i) => art(i)).join('')}</span><strong>${esc(c.name)}</strong><span>${list.length}개 캐릭터</span></a></li>`;
    })
    .join(''),
  '@ad': adSlot(),
  '@hero_art': ['cat', 'bunny', 'penguin', 'strawberry', 'ghost'].map((id) => icons.find((i) => i.id === id)).filter(Boolean).map((i) => art(i)).join(''),
};

// ---------- 페이지 수집 ----------
const pages = [];
function walk(dir, base = '') {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, base + name + '/');
    else if (name.endsWith('.html')) {
      const { meta, body } = parseFrontMatter(readFileSync(full, 'utf8'));
      let path;
      if (meta.out) path = '/' + meta.out;
      else if (name === 'index.html') path = '/' + base;
      else path = '/' + base + name.replace(/\.html$/, '') + '/';
      pages.push({ ...meta, path, body, vars: {} });
    }
  }
}
walk(join(SRC, 'pages'));

const tplIcon = parseFrontMatter(read('src', 'templates', 'icon.html'));
const tplIconImage = parseFrontMatter(read('src', 'templates', 'icon-image.html'));
const tplCat = parseFrontMatter(read('src', 'templates', 'category.html'));
for (const icon of icons) {
  const cat = catById[icon.category];
  const isImg = icon.type === 'image';
  const related = [...icons.filter((i) => i.category === icon.category && i.id !== icon.id), ...icons.filter((i) => i.category !== icon.category && i.id !== icon.id)].slice(0, 6);
  const url = `${baseUrl}/icons/${icon.id}/`;
  pages.push({
    path: `/icons/${icon.id}/`,
    title: `${icon.name} - 무료 귀여운 ${cat.name} 이미지 ${isImg ? 'PNG' : 'PNG·SVG'} 다운로드`,
    description: `${icon.story.split('.')[0]}. ${isImg ? '' : '색상을 바꿔 '}${isImg ? 'PNG' : 'PNG·SVG'}로 무료 다운로드하세요.`,
    parent: `/category/${cat.id}/|${cat.name}`,
    scripts: isImg ? 'image-page' : 'icon-page',
    crumbName: icon.name,
    body: (isImg ? tplIconImage : tplIcon).body,
    vars: {
      icon_name: esc(icon.name),
      icon_id: icon.id,
      icon_story: esc(icon.story),
      icon_category: esc(cat.name),
      icon_category_id: cat.id,
      icon_tags: icon.tags.filter((t) => /[가-힣]/.test(t)).map((t) => `<li>#${esc(t)}</li>`).join(''),
      icon_ideas: icon.ideas.map((t) => `<li>${esc(t)}</li>`).join(''),
      icon_svg: art(icon, true),
      icon_body: icon.body,
      icon_accent: icon.accent,
      icon_json: jsonForHtml({ id: icon.id, name: icon.name, body: icon.body, accent: icon.accent, svg: icon.svg }),
      related_grid: gridOf(related),
      share_x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(icon.name + ' - ' + site.name)}&url=${encodeURIComponent(url)}`,
      share_fb: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
  });
}
for (const cat of data.categories) {
  const list = icons.filter((i) => i.category === cat.id);
  pages.push({
    path: `/category/${cat.id}/`,
    title: `${cat.name} 캐릭터·아이콘 모음 (${list.length}종, 무료)`,
    description: `${cat.intro.split('.')[0]}. ${cat.name} 캐릭터 ${list.length}종을 무료로 내려받으세요.`,
    parent: '/|도감',
    body: tplCat.body,
    vars: {
      cat_name: esc(cat.name),
      cat_intro: esc(cat.intro),
      cat_count: list.length,
      cat_grid: gridOf(list),
      other_cats: data.categories.filter((c) => c.id !== cat.id).map((c) => `<li><a href="/category/${c.id}/">${esc(c.name)}</a></li>`).join(''),
    },
  });
}

// ---------- 출력 ----------
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
cpSync(join(ROOT, 'assets'), join(DIST, 'assets'), { recursive: true });
if (existsSync(join(SRC, 'static'))) cpSync(join(SRC, 'static'), DIST, { recursive: true });

const layout = read('src', 'layouts', 'base.html');
const sitemap = [];
for (const page of pages) {
  const isHome = page.path === '/';
  const is404 = page.path === '/404.html';
  const canonical = baseUrl + page.path;
  const title = isHome ? `${site.name} - ${site.tagline}` : `${page.title} | ${site.name}`;
  const description = page.description || site.description;
  const content = render(page.body, { ...globals, ...page.vars });

  // 구조화 데이터
  const ld = [];
  if (isHome) ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: baseUrl + '/', inLanguage: site.lang, description: site.description });
  if (!isHome && !is404) {
    const crumbs = [{ name: '홈', path: '/' }];
    if (page.parent) { const [p, n] = page.parent.split('|'); crumbs.push({ name: n, path: p }); }
    crumbs.push({ name: page.crumbName || page.title.split(' - ')[0], path: page.path });
    ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: baseUrl + c.path })) });
  }
  if (page.faq) {
    const faqs = [...content.matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)];
    if (faqs.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f[1].replace(/<[^>]+>/g, '').trim(), acceptedAnswer: { '@type': 'Answer', text: f[2].replace(/<[^>]+>/g, '').trim() } })) });
  }
  if (page.path.startsWith('/guide/') && page.path !== '/guide/')
    ld.push({ '@context': 'https://schema.org', '@type': 'Article', headline: page.title, description, inLanguage: site.lang, dateModified: today, author: { '@type': 'Organization', name: site.operator }, mainEntityOfPage: canonical });

  const noindex = page.noindex === 'true' || is404;
  const scripts = (page.scripts || '').split(',').map((s) => s.trim()).filter(Boolean);
  const html = render(layout, {
    ...globals,
    lang: site.lang,
    title: esc(title),
    description: esc(description),
    canonical: is404 ? '' : `<link rel="canonical" href="${canonical}">`,
    robots: noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">',
    og_url: canonical,
    og_type: page.path.startsWith('/guide/') && page.path !== '/guide/' ? 'article' : 'website',
    locale: site.locale,
    theme_color: site.themeColor,
    jsonld: ld.map((o) => `<script type="application/ld+json">${jsonForHtml(o)}</script>`).join('\n'),
    adsense: site.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(site.adsenseClient)}" crossorigin="anonymous"></script>` : '',
    page_scripts: scripts.map((s) => `<script type="module" src="/assets/js/${s}.js"></script>`).join('\n'),
    body_class: page.bodyClass || '',
    content,
  });
  const out = is404 ? join(DIST, '404.html') : join(DIST, page.path, 'index.html');
  write(out, html);
  if (!noindex) sitemap.push(page.path);
}

// 클라이언트용 데이터 (스튜디오 등에서 사용)
write(join(DIST, 'assets', 'data', 'icons.json'), JSON.stringify({ categories: data.categories, icons: icons.map(({ id, name, category, body, accent, svg, type }) => ({ id, name, category, body, accent, svg, type: type || 'svg' })) }));
// 사이트맵 / robots / ads.txt
write(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.sort().map((p) => `  <url><loc>${baseUrl}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
if (site.adsenseClient) write(join(DIST, 'ads.txt'), `google.com, ${site.adsenseClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
console.log(`빌드 완료: 페이지 ${pages.length}개 (사이트맵 ${sitemap.length}개) → dist/`);

// ---------- 로컬 미리보기 ----------
if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };
  createServer((req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = join(DIST, p);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404, { 'Content-Type': types['.html'] }); return res.end(readFileSync(join(DIST, '404.html'))); }
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  }).listen(8788, () => console.log('http://localhost:8788'));
}
