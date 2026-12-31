// Render the same page for the author's portfolio. Only that host carries the
// optional film. The editor stays at the GitHub Pages project URL.
import { mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync } from 'node:fs'
import { buildLanding } from './build.mjs'

const origin = 'https://hanageruge.com'
const app = 'https://hanageruge.github.io/chimera-pose/'
const assetPath = '/chimera-pose/'
const ja = '/works/chimera-pose'
const en = '/en'+ja

export function portfolioHtml(html, locale) {
  const canonical = origin+(locale==='ja'?ja:en)
  const alternate = locale==='ja'?en:ja
  const title = html.match(/<title>([^<]+)<\/title>/)[1]
  const description = html.match(/<meta name="description" content="([^"]+)">/)[1]
  const meta = `<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="ja" href="${origin+ja}">
<link rel="alternate" hreflang="en" href="${origin+en}">
<link rel="alternate" hreflang="x-default" href="${origin+ja}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${origin+assetPath}media/eclipse-hydra.webp">
<meta property="og:image:alt" content="${locale==='ja'?'竜とオオカミとコブラの三つ首の獣':'Winged beast with dragon, wolf and cobra heads'}">
<meta property="og:locale" content="${locale==='ja'?'ja_JP':'en_US'}">
<meta name="twitter:card" content="summary_large_image">`
  return html.replace(/<link rel="alternate" [^>]*>/,meta)
    .replace(/href="(?:index|en)\.html"/,'href="'+alternate+'"')
    .replace('href="../icon-180.png"','href="'+assetPath+'media/mark.svg"')
    .replaceAll('href="../','href="'+app)
    .replace(/(href|src|srcset)="(media\/|trailer\.mp4|style\.css|page\.js)/g,'$1="'+assetPath+'$2')
}

export function buildPortfolio(root, poses, trailer) {
  buildLanding(root,poses,trailer)
  for (const [locale,path,file] of [['ja',ja,'index.html'],['en',en,'en.html']]) {
    const html=readFileSync(root+'lp/'+file,'utf8')
    unlinkSync(root+'lp/'+file)
    mkdirSync(root+(locale==='ja'?'works':'en/works'),{recursive:true})
    writeFileSync(root+path.slice(1)+'.html',portfolioHtml(html,locale))
  }
  renameSync(root+'lp',root+'chimera-pose')
}
