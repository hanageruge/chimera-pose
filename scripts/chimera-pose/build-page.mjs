import { slots as fusionSlots } from './page/fusion.js'
// Builds the page: node build-page.mjs
//   out/site/         a folder for any static server (relative paths, no outside requests)
//   out/chimera-pose.html  the same as one self-contained file
// THREE_FULL (or THREE_DIR, or the repository's node_modules) = a three 0.159 package with examples/.
import './build.mjs'
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { HEADS } from './animal.js'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('./', import.meta.url)), studio = here + '../pose-studio/', out = here + 'out/', page = out + 'page/', site = out + 'site/'
const read = f => readFileSync(f, 'utf8'), json = f => JSON.parse(read(f))

const three = [process.env.THREE_FULL, process.env.THREE_DIR, here + '../../node_modules/three']
  .find(d => d && existsSync(d + '/examples/jsm/controls/OrbitControls.js') && existsSync(d + '/build/three.module.min.js') && json(d + '/package.json').version.startsWith('0.159.'))
if (!three) throw Error('set THREE_FULL to a three 0.159 package with examples/')

// ---------------------------------------------------------------- the data
// Only material that needs no credit goes in; anything else stops the build.
const FREE = ['CC0-1.0', '自作（JINTAI 3D）', 'own work']
const ledger = json(studio + 'page/ledger.json').assets, poseLedger = json(studio + 'page/poses-ledger.json'), used = []
const free = (what, a) => { if (!a || !FREE.includes(a.license)) throw Error('unknown or unfree material: ' + what + ' ' + a?.license); return a.license }
used.push({ what: 'skin (MakeHuman)', license: free('body', ledger.body) }, { what: 'bones (Blender Studio, Human Base Meshes)', license: free('bones', ledger.bones) })

const pick = (o, keys) => Object.fromEntries(keys.split(' ').filter(k => o[k] !== undefined).map(k => [k, o[k]]))
const rigs = json(page + 'rig.json'), packed = {}
for (const who of ['man', 'woman']) {
  const d = json(page + `body-${who}.json`), b = json(page + `bones-${who}.json`), rig = { ...rigs[who] }
  delete rig.flesh; delete rig.balls; delete rig.muscles
  const parts = [d.parts.find(p => p.name === 'skin' && p.face), d.parts.find(p => p.name === 'eyes')].map(p => pick(p, 'name face count lo size p j w f'))
  packed[who] = gzipSync(JSON.stringify({ data: { format: d.format, floor: d.floor, bones: d.bones, parts }, bones: pick(b, 'count lo size p j w f'), rig }), { level: 9 })
}

// animal skulls: every part must be in the ledger, CC0, with its source page, and be the very file that was recorded
const animals = json(here + 'animals/sources.json'), parts = {}
for (const file of readdirSync(here + 'animals/parts')) {
  const id = file.replace('.json', ''), text = read(here + 'animals/parts/' + file), from = animals.heads[id], sha = createHash('sha256').update(text).digest('hex')
  if (!from?.length) throw Error('animal part without a source entry: ' + id)
  for (const a of from) {
    if (a.licence !== 'CC0-1.0' || !/^https:\/\/3d\.si\.edu\/object\/3d\//.test(a.page ?? '') || !a.id || !a.title || !a.changes || !/^[0-9a-f]{64}$/.test(a.sha256 ?? '')) throw Error('incomplete or unfree source for animal part ' + id)
    used.push({ what: 'animal skull: ' + a.title, license: a.licence, from: a.page, changes: a.changes, sha256: a.sha256 })
  }
  if (animals.parts[id] !== sha) throw Error('animal part differs from the ledger: ' + id)
  parts[id] = JSON.parse(text)
  // the head's hide: made by our own code from exactly this part
  const hide = read(here + `animals/hide-parts/${id}.json`)
  if (animals.hides?.[id] !== createHash('sha256').update(hide).digest('hex') || JSON.parse(hide).from !== sha) throw Error('head hide differs from the ledger or its part: ' + id)
  parts[id].hide = JSON.parse(hide)
}
used.push({ what: 'hides of the animal heads (made from the skulls above; ears, nose, lips and trunk are our estimate)', license: 'own work' })
for (const id of HEADS.slice(1)) if (!parts[id]) throw Error('no animal part ' + id)
used.push({ what: 'quadruped rig, procedural bodies, six poses and rock, crystal and root growths', license: 'own work' })
packed.animals = gzipSync(JSON.stringify(parts), { level: 9 })

const catalog = json(studio + 'poses/lib/catalog.json'), old = new Map(json(studio + 'page/poses.json').map(f => [f.source[0], f])), shelf = new Map(json(studio + 'page/poses-lib.json').map(f => [f.source, f]))
const rows = [], licences = {}
for (const [id, c] of Object.entries(catalog)) {
  if (c.for !== 'all') continue
  const a = shelf.get(id), f = old.get(id), key = id.startsWith('pose/') && id.slice(5), row = { id, ja: c.ja, view: c.view ?? 0 }
  const l = free(id, poseLedger[id] ?? ledger[id]); licences[l] = (licences[l] ?? 0) + 1
  const words = [...(a?.keywords ?? []), ...(c.keywords ?? [])]; if (words.length) row.words = [...new Set(words)].join(' ')
  if (a) { row.angles = a.angles; if (a.fist) row.fist = a.fist; if (a.handShape) row.handShape = a.handShape }
  else if (f) { const { format, root, contacts, q, grip, girdle, source } = f; row.frame = { format, root, contacts, q, grip, girdle, source }; if (f.air) row.air = true }
  else if (['stand', 'oneleg', 'armsup', 'squat', 'lunge'].includes(key)) row.key = key
  else throw Error('no pose for ' + id)
  rows.push(row)
}
used.push({ what: `poses (${rows.length})`, license: 'CC0-1.0', provenance: licences })
packed.poses = gzipSync(JSON.stringify(rows), { level: 9 })

// ---------------------------------------------------------------- the code: the modules as one plain script
const plain = text => text.replace(/^[ \t]*\/\*\*[\s\S]*?\*\/[ \t]*\n/gm, '').replace(/^[ \t]*\/\/.*\n/gm, '')
for (const [from, to] of [[here+'page/horse.js','horse.js'],[here+'page/myth.js','myth.js'],[here + 'page/maps.js','maps.js'],[here + 'page/lineage.js','lineage.js'], [here + 'page/crest.js','crest.js'], [here + 'page/engine.js', 'engine.js'], [here + 'page/words.js', 'words.js'], [here + 'page/thumbs.js', 'thumbs.js'], [here + 'page/hide-material.js', 'hide-material.js'], [here + 'page/ui.js', 'ui.js'], [here + 'support.js', 'support.js'], [here + 'animal-hide.js', 'animal-hide.js'], [here + 'hoof-foot.js', 'hoof-foot.js'], [here + 'limbs.js', 'limbs.js'], [here + 'limbs-pose.js', 'limbs-pose.js'], [here + 'page/pose-edit.js', 'pose-edit.js'], [studio + 'page/library-codec.js', 'codec.js'], [three + '/examples/jsm/controls/OrbitControls.js', 'OrbitControls.js']]) copyFileSync(from, page + to)

const quadCommon=['quad-layout.js','quad-rig.js','bird-plan.js','snake-plan.js','fish-plan.js','quad-poses.js','fusion.js','fusion-tail-plan.js','fusion-human-plan.js','fusion-wing-plan.js','fusion-head-plan.js','fusion-cross-plan.js','fusion-legs-plan.js','fusion-talons-plan.js','fusion-horse-plan.js','fusion-plan.js','fusion-spine.js','fusion-fore-plan.js','fauna.js']
const quadWork=['quad-kit.js','quad-body.js','quad-head.js','quad-nature.js','rig-ports.js','bird-mesh.js','snake-mesh.js','fish-mesh.js','fusion-human.js','fusion-tail.js','fusion-wing.js','fusion-head.js','fusion-fin.js','fusion-cross.js','fusion-legs.js','fusion-talons.js','fusion-arms.js','fusion-horse.js','fusion-fore.js','fusion-mesh.js','quad-engine.js']
used.push({what:'Bird, cobra and shark skeletal layouts, surfaces, attachment frames and editable poses. Independently generated, no third-party creature meshes or motion clips.',license:'own work'})
const quadUI=['quad-controls.js','fusion-controls.js','accents.js','pairing.js','pair-controls.js','roulette-audio.js','roulette.js','spotlight.js','tutorial.js']
used.push({what:'Modular chimeras: original armoured humanoid, shared waist ring, articulated tails, head branches and wings. Original poses and presets.',license:'own work'})
for(const file of [...quadCommon,...quadWork,...quadUI]) copyFileSync(here+'page/'+file,page+file)
used.push({what:'Full-body creature finishes, generated relief, plumage, material samples and hybrid images. Drawn by this project from the rest mesh, without downloaded textures.',license:'own work'})
used.push({what:'Four-legged skeletons, beast, horned dinosaur body and poses. Dinosaur head derived from the Triceratops skull and mandible listed above.',license:'own work'})

function transform(text, file) {
  const code = plain(text)
    .replace(/^import\s+(?:\*\s+as\s+(\w+)|\{([^}]*)\})\s+from\s+'([^']+)';?/gm, (_, all, names, from) => {
      const at = `__req('${from.replace('./', '')}')`
      return all ? `const ${all} = ${at}` : `const {${names.replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2')}} = ${at}`
    })
    .replace(/^export\s*\{[^}]*\};?/gm, '')
    .replace(/^export\s+(?=(?:async\s+)?(?:function|class|const|let)\b)/gm, '')
  if (/^(import|export)\b/m.test(code)) throw Error('cannot bundle ' + file)
  return code
}
const RUNTIME = "const __m = {}, __c = {}\nconst __req = n => { if (n === 'three') return THREE; let e = __c[n]; if (!e) { e = __c[n] = {}; __m[n](e) } return e }\n"
async function modules(names) {
  let text = RUNTIME
  for (const n of names) {
    const exported = n === 'OrbitControls.js' ? ['OrbitControls'] : Object.keys(await import(page + n))
    text += `__m['${n}'] = exports => {\n${transform(read(page + n), n)}\nObject.assign(exports, { ${exported.join(', ')} })\n}\n`
  }
  return text
}
const engineCode = `;(() => {\n${await modules(['spine.js', 'touch.js', 'muscle.js', 'foot.js', 'limits.js', 'hold.js', 'grip.js', 'pose.js', 'codec.js', 'eyes.js', 'limbs.js', 'made-parts.js', 'animal.js', 'hoof-foot.js', 'make.js', 'limbs-pose.js', 'tail-pose.js', 'pose-format.js', 'joints.js', 'collar.js', 'hide.js', 'animal-hide.js', 'support.js', 'crest.js', 'horse.js', 'myth.js', ...quadCommon, ...quadWork, 'engine.js'])}
const { createEngine } = __req('engine.js')
if (typeof document === 'undefined') { const run = createEngine((m, t) => postMessage(m, t)); onmessage = e => run(e.data); postMessage({ type: 'ready' }) }
else globalThis.monsterEngine = createEngine
})()\n`
const uiCode = `;(() => {\n${await modules(['spine.js', 'eyes.js', 'limbs.js', 'made-parts.js', 'animal.js', 'hoof-foot.js', 'make.js', 'hide.js', 'words.js', 'thumbs.js', 'hide-material.js', 'pose-format.js', 'pose-edit.js', 'lineage.js', 'maps.js', ...quadCommon, ...quadUI, 'OrbitControls.js'])}\n;(async () => {\n${transform(read(page + 'ui.js'), 'ui.js')}\n})()\n})()\n`

// three as a plain script that sets the global THREE
const min = read(three + '/build/three.module.min.js'), last = /export\s*\{([^}]*)\};?\s*$/.exec(min)
if (!last || /^\s*import\b/.test(min)) throw Error('unexpected three.module.min.js')
const threeCode = `var THREE = (() => {\n${min.slice(0, last.index)}\nreturn { ${last[1].split(',').map(x => { const [a, b] = x.trim().split(/\s+as\s+/); return b ? `${b}: ${a}` : a }).join(', ')} }\n})()\n`
const licence = read(three + '/LICENSE')
const cc0 = read(here + '../../LICENSE')

// How each build reads its data and starts the engine. A worker where one can start, else the same code on the page.
const hostCommon = `const noWorker = () => { try { return /[?&]noworker/.test(location.search) } catch { return false } }
const startWorker = (url, receive) => new Promise((done, fail) => {
  if (noWorker()) return fail()
  const w = new Worker(url), t = setTimeout(fail, 20000)
  w.onerror = () => { clearTimeout(t); fail() }
  w.onmessage = e => { if (e.data.type !== 'ready') return; clearTimeout(t); w.onmessage = m => receive(m.data); w.onerror = x => receive({ type: 'error', message: x.message }); done({ post: (m, give) => w.postMessage(m, give) }) }
})
const onPage = receive => { const run = globalThis.monsterEngine(m => setTimeout(() => receive(m))); return { post: m => setTimeout(() => run(m), 16) } }
const addScript = props => new Promise((done, fail) => { const s = Object.assign(document.createElement('script'), props); s.onload = done; s.onerror = fail; document.head.append(s); if (!props.src) done() })
`
const siteHost = `;(() => {
${hostCommon}
const get = async f => { const r = await fetch(new URL(f, document.baseURI)); if (!r.ok) throw Error(f); return r.arrayBuffer() }
globalThis.monsterHost = {
  data: sex => get('data/' + sex + '.bin'),
  poses: async () => JSON.parse(await new Response(new Blob([await get('data/poses.bin')]).stream().pipeThrough(new DecompressionStream('gzip'))).text()),
  engine: async receive => { try { return await startWorker('worker.js', receive) } catch { await addScript({ src: 'worker.js' }); return onPage(receive) } }
}
})()\n`
const singleHost = `;(() => {
${hostCommon}
const text = id => document.getElementById(id).textContent
const data = id => Uint8Array.from(atob(text('data-' + id)), c => c.charCodeAt(0)).buffer
globalThis.monsterHost = {
  data: async sex => data(sex),
  poses: async () => JSON.parse(await new Response(new Blob([data('poses')]).stream().pipeThrough(new DecompressionStream('gzip'))).text()),
  engine: async receive => {
    // WebKit can assign file pages an opaque origin, where a blob worker
    // cannot read its own script. Use the inline engine directly in that case.
    let url
    try {
      url = URL.createObjectURL(new Blob([text('three'), text('engine')], { type: 'text/javascript' }))
      if (location.protocol !== 'file:' || !url.startsWith('blob:null/')) return await startWorker(url, receive)
    } catch { /* use the inline engine below */ }
    finally { if (url) URL.revokeObjectURL(url) }
    await addScript({ textContent: text('engine') })
    return onPage(receive)
  }
}
})()\n`

// ---------------------------------------------------------------- write
// Embed the same small portraits in the web and standalone builds.
const pairIcon=(key,value)=>'data:image/webp;base64,'+readFileSync(here+'page/pair-art/'+key+'-'+value+'.webp').toString('base64')
const pairArt=Object.fromEntries(['face','base'].map(key=>[key,Object.fromEntries(Object.keys(fusionSlots[key].choices).map(value=>[value,pairIcon(key,value)]))]))
for(const [group,key] of [['upper','face'],['body','base']]){
  pairArt[group]=Object.fromEntries(Object.keys(fusionSlots[key].choices).map(v=>[v,pairIcon(group,v)]))
}
pairArt.donor=Object.fromEntries(readdirSync(here+'page/pair-art/').filter(n=>n.startsWith('donor-')&&n.endsWith('.webp'))
  .sort().map(n=>{const id=n.slice(6,-5);return [id,pairIcon('donor',id)]}))
const html = read(here + 'page/index.html')
  .replace('id="pairGrid"', "id=\"pairGrid\" data-art='"+JSON.stringify(pairArt)+"'")
  .replace('CHIMERA_MARK','data:image/svg+xml;base64,'+readFileSync(here+'landing/media/mark.svg').toString('base64'))
  .replace(/FUSION_ART_([a-z]+)/g,(_,id)=>'data:image/jpeg;base64,'+readFileSync(here+'page/fusion-art/'+id+'.jpg').toString('base64')), css = read(here + 'page/style.css')
rmSync(site, { recursive: true, force: true }); mkdirSync(site + 'data', { recursive: true }); mkdirSync(site + 'vendor', { recursive: true })
const install = "<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<meta name=\"mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-title\" content=\"Chimera Pose\">\n<meta name=\"apple-mobile-web-app-status-bar-style\" content=\"default\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"icon-180.png\">\n<link rel=\"icon\" type=\"image/png\" href=\"icon-180.png\">\n<link rel=\"manifest\" href=\"app.webmanifest\">"
for (const file of ['icon-180.png', 'icon-192.png', 'icon-512.png', 'app.webmanifest']) copyFileSync(here + 'page/' + file, site + file)
writeFileSync(site + 'index.html', html.replace('<!--install-->', install).replace('<!--style-->', '<link rel="stylesheet" href="style.css">').replace('<!--script-->', '<script src="vendor/three.js"></script>\n<script src="app.js"></script>'))
writeFileSync(site + 'style.css', css)
writeFileSync(site + 'app.js', siteHost + uiCode)
writeFileSync(site + 'worker.js', "if (typeof importScripts === 'function') importScripts('vendor/three.js')\n" + engineCode)
writeFileSync(site + 'vendor/three.js', threeCode)
writeFileSync(site + 'vendor/three-LICENSE.txt', licence)
for (const [n, b] of Object.entries(packed)) writeFileSync(site + `data/${n}.bin`, b)
// Keep the source ledgers intact. Declare the terms for the included work here.
for (const item of used) {
  if (item.license === 'own work' || item.license === '自作（JINTAI 3D）') {
    item.provenance = item.license
    item.license = 'CC0-1.0'
  }
}
used.push({what:'Original Chimera Pose code, rigs, models, materials, poses, images, design and documentation. The separate trailer and soundtrack are excluded.', license:'CC0-1.0', file:'LICENSE.txt'})
writeFileSync(site + 'LICENSE.txt', cc0)
used.push({ what: 'three.js 0.159 and OrbitControls', license: 'MIT', file:'vendor/three-LICENSE.txt' })
writeFileSync(site + 'sources.json', JSON.stringify(used, null, 1) + '\n')

const inline = (id, code, type) => { if (/<\/script|<!--/i.test(code)) throw Error('cannot inline ' + id); return `<script${id ? ` id="${id}"` : ''}${type ? ` type="${type}"` : ''}>\n${code}</script>\n` }
const single = html.replace('<!--install-->', '<link rel="icon" href="data:,">').replace('<!--style-->', () => `<!-- Original Chimera Pose work: CC0-1.0. Third-party terms are preserved.
${cc0}
-->
<!-- three.js and OrbitControls:\n${licence}-->\n<style>\n${css}</style>`).replace('<!--script-->', () =>
  Object.entries(packed).map(([n, b]) => inline('data-' + n, b.toString('base64') + '\n', 'text/plain')).join('') +
  inline('three', threeCode) + inline('engine', engineCode, 'text/plain') + inline('', singleHost + uiCode))
writeFileSync(out + 'chimera-pose.html', single)

// nothing personal and no repository path may be in the page
for (const [name, text] of [['chimera-pose.html', single], ['app.js', read(site + 'app.js')], ['worker.js', read(site + 'worker.js')], ['poses', JSON.stringify(rows)]]) {
  const bad = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\/(?:Users|Volumes|home)\/|jintai3d|scripts\/pose/i.exec(text.replace(/JINTAI 3D/g, ''))
  if (bad) throw Error(`${name} contains a local identifier at offset ${bad.index}`)
}
const size = Buffer.byteLength(single)
if (size > 14e6) throw Error('chimera-pose.html is over 14 MB')
console.log(`built ${out}chimera-pose.html ${(size / 1e6).toFixed(2)} MB; site/: data ${Object.entries(packed).map(([n, b]) => n + ' ' + (b.length / 1e6).toFixed(2)).join(', ')} MB; ${rows.length} poses`)

// Build the separate lightweight introduction alongside the unchanged editor URL.
const { buildLanding } = await import('./landing/build.mjs')
const trailer = process.argv.indexOf('--trailer')
if (trailer !== -1 && !process.argv[trailer + 1]) throw Error('Specify a local film file after --trailer')
buildLanding(site, rows.length, trailer === -1 ? null : process.argv[trailer + 1])

// --portfolio writes a separate tree for hanageruge.com, leaving site/ clean.
const portfolio = process.argv.indexOf('--portfolio')
if (portfolio !== -1) {
  const film=process.argv[portfolio+1]
  if (!film || trailer!==-1) throw Error('Use --portfolio <local trailer.mp4> on its own')
  const {buildPortfolio}=await import('./landing/portfolio.mjs')
  rmSync(out+'portfolio/',{recursive:true,force:true})
  buildPortfolio(out+'portfolio/',rows.length,film)
}
