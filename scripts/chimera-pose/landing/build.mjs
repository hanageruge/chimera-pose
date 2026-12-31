// The landing page is static. Use the editor's own saved-state format for each link.
import { copyFileSync, cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { prologue, mixingTable, wingExample } from './showcase.mjs'
import { SPECIES } from '../out/page/lineage.js'
import { animals } from '../out/page/fauna.js'
import { QUADS } from '../out/page/quad-layout.js'
import { breeds, presetFusion, exchange, coreCount } from '../out/page/fusion.js'
import { W } from '../page/words.js'
const order = {
  fiend:'Fiend', minotaur:'Minotaur', alien:'Alien', dragon:'Dragonkin', centaur:'Centaur',
  ghost:'Ghost', burrow:'Burrower', holy:'Sacred beast', giant:'Horned giant', mutant:'Mutant',
  zombie:'Zombie', titan:'Giant', dwarf:'Dwarf', beast:'Beastfolk'
}
const link = (id, edits = {}) => {
  const data = { ...(animals[id]??QUADS[id]??SPECIES[id]), k:'hide', ...edits }
  return '../#m=' + Buffer.from(JSON.stringify(data)).toString('base64url')
}
const run = link('minotaur',{p:'lib/0320', e:{ jaw:[2], body:[0,16,1], gripR:[57], gripL:[34], neck:[-9,-8,-3], shoulderR:[-39,34,3], elbowR:[57], shoulderL:[53,22,13], elbowL:[82], forearmL:[10], wristL:[-5,-14] }})
// Keep the component choices in sync with the six images exported from the editor.
const chimeras = {
  griffin: ['Griffin', 'ワシの頭と翼、獣の脚', 'Eagle head and wings, wolf paws', {base:'saur',face:'fish',wings:'bat'}, 'サメの頭、竜の翼、恐竜の脚', 'Shark head, dragon wings, dinosaur legs'],
  lamia: ['Lamia', '人の上半身、蛇の下半身', 'Human torso, coiled serpent tail', {wings:'bird',face:'snake',limbs:'claws'}, 'コブラの頭、羽の翼、4本の腕', 'Cobra head, feathered wings, four arms'],
  mermaid: ['Mermaid', '人の上半身、魚の尾びれ', 'Human torso, fish tail', {wings:'bat',face:'wyrm'}, '竜の頭と翼、魚の尾びれ', 'Dragon head and wings, fish tail'],
  drake: ['Winged dragon', '竜の頭と翼、恐竜の脚', 'Dragon head and wings, dinosaur legs', {base:'paws',face:'bird',limbs:'legs',wings:'none'}, 'ワシの頭、恐竜の胴、6本の脚', 'Eagle head, dinosaur torso, six legs'],
  cerberus: ['Cerberus', '3つのオオカミの頭、獣の脚', 'Three wolf heads, wolf paws', {wings:'bird',face:'snake'}, '3つのコブラの頭、羽の翼', 'Three cobra heads, feathered wings'],
  hydra: ['Hydra', '3つのコブラの頭、恐竜の脚', 'Three cobra heads, dinosaur legs', {wings:'bat',face:'wolf',limbs:'claws'}, '3つのオオカミの頭、竜の翼、鉤爪の腕', 'Three wolf heads, dragon wings, clawed arms']
}
const fusionLink = (id, changed = false, material = 'none') => {
  const state = presetFusion(id)
  if (changed) for (const [slot,value] of Object.entries(chimeras[id][3])) {
    state.w = exchange(state.w,slot,value)
    if (!state.w) throw Error(`Incompatible ${slot} on ${id}`)
  }
  if(changed&&state.w.heads==='three'){
    state.w=exchange(state.w,'leftFace',state.w.face)
    state.w=exchange(state.w,'rightFace',state.w.face)
  }
  if (material !== 'none') Object.assign(state.w,{nature:material,density:.8,growth:1})
  return '../#m='+Buffer.from(JSON.stringify(state)).toString('base64url')
}
const paths = {
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', down:'M12 4v16m-7-7 7 7 7-7', arrow:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7-7-7 7 7 7',
  out:'M5 19 19 5M6 5h13v13', close:'M5 5l14 14M19 5 5 19',
  play:'M8 5v14l11-7z', globe:'M2 12h20M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20'
}
const icon = id => `<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="${id==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
export function buildLanding(site, poses, trailer) {
  const dest = site+'lp/', src = f => new URL(f,import.meta.url)
  mkdirSync(dest,{recursive:true})
  cpSync(src('media/'),dest+'media/',{recursive:true})
  for(const f of ['style.css','page.js']) copyFileSync(src(f),dest+f)
  // Keep the privately scored film outside the repository and the normal build.
  if (trailer) copyFileSync(trailer,dest+'trailer.mp4')
  if (Object.keys(SPECIES).length !== Object.keys(order).length ||
      Object.keys(order).some(id=>!SPECIES[id] || !W.races[id])) throw Error('Update the creature gallery')
  for (const en of [false,true]) {
    const t=(ja,english)=>en?english:ja
    const title=t('Chimera Pose｜骨格を組み合わせてキメラをつくる3Dツール','Chimera Pose | 3D creature creator')
    const desc=t('トリケラトプスに魚の尾、ワシに蛇の胴。3Dで怪物をつくり、そのまま作品に使ったり、画像とプロンプトをAIに渡したり。組み合わせの仕組みも自分のアプリに活かせます。','Mix heads, wings and limbs, try whole-body finishes and pose your chimera in a browser. Export a drawing reference on your phone or computer.')
    const n=poses.toLocaleString('en-US')
    const brand=`<a class="brand" href="#top"><img src="media/mark.svg" alt="" width="38" height="38">Chimera Pose</a>`
    const gallery=Object.entries(order).map(([id,name])=>`<a class="beast" data-id="${id}" href="${link(id)}">
       <img src="media/${id}.webp" width="520" height="620" alt="" loading="lazy" decoding="async">
       <span>${t(W.races[id],name)}${icon('out')}</span></a>`).join('\n')
    const materials = [
      ['none','元の外皮','Original'],['rock','岩石','Stone'],['crystal','結晶','Crystal'],['roots','樹木','Wood']
    ]
    const previews = changed => Object.entries(chimeras).map(([id,[enName,jaParts,enParts,,altJA,altEN]])=>{
      const name=t(breeds[id][0],enName)
      return `<a class="hybrid" data-fusion="${id}" href="${fusionLink(id,changed)}"><img src="media/${id}${changed?'-custom':''}.webp" loading="lazy" decoding="async" width="1080" height="720" alt="">
       <span><strong>${changed?t(name+'の交換例',enName+' remix'):name}</strong>${icon('out')}</span>
       <small>${changed?t(altJA,altEN):t(jaParts,enParts)}</small></a>`
    }).join('\n')
    const modes=[
      ['minotaur-out',t('透過PNG','Transparent PNG'),t('背景を抜いた画像を、絵のレイヤーに重ねられます。','Layer a cutout of the creature over your canvas.')],
      ['minotaur-depth-out',t('深度画像','Depth'),t('手前を白く、奥を黒くして、体の前後関係を表します。','Lighter areas are closer to the camera. Darker areas sit farther away.')],
      ['minotaur-edge-out',t('輪郭画像','Outline'),t('白地に黒い線で、角や手足の輪郭を取り出します。','Black lines on white trace the horns, limbs and silhouette.')]
    ]
    const faq = (name,body)=>`<details><summary>${name}</summary><p>${body}</p></details>`
    writeFileSync(dest+t('index.html','en.html'),`<!doctype html>
<html lang="${t('ja','en')}" id="top">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#090909">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="../icon-180.png">
<link rel="alternate" hreflang="${t('en','ja')}" href="${t('en.html','index.html')}">
<link rel="stylesheet" href="style.css">
<script defer src="page.js"></script>
</head>
<body>
<header><div class="wrap bar">
${brand}
<nav aria-label="${t('ページ内','Page sections')}"><a href="#mix">${t('組み合わせる','Mix bodies')}</a><a href="#idea">${t('活用例','Ideas')}</a><a href="#guide">${t('使い方','How it works')}</a><a href="#creatures">${t('ほかの原型','More creatures')}</a></nav>
<a class="lang" href="${t('en.html','index.html')}" lang="${t('en','ja')}" aria-label="${t('English','日本語')}">${icon('globe')}${t('EN','日本語')}</a>
<a href="../" class="launch">${t('アプリを開く','Open editor')}${icon('out')}</a>
</div></header>
<main>
${prologue(t,icon,trailer)}
${mixingTable(t,icon)}
<section class="wrap hybrids" id="hybrids">
<div class="hybrid-head">
<div><h2>${t('基本の組み合わせは<wbr>'+coreCount.toLocaleString('en-US')+'通り',coreCount.toLocaleString('en-US')+' core combinations')}</h2>
<p>${t('頭だけの交換もできます。原型と交換例を比べて、好きな姿から始めよう。','Swap a single head or an entire torso. Compare six originals with their remixes, then open any creature to edit it.')}</p></div>
<div class="picks" hidden role="group" aria-label="${t('部位の交換前と交換後','Before and after part swaps')}">
<button type="button" aria-pressed="true">${t('原型','Originals')}</button><button type="button" aria-pressed="false">${t('交換例','Remixes')}</button>
</div></div>
<div class="creature-grid">${previews(false)}</div>
<div class="creature-grid" hidden>${previews(true)}</div>
</section>
<section class="wrap finishes" id="finishes">
<div class="finish-copy">
  <h2>${t('全身を、<wbr>岩や結晶に。','Feathers, stone or crystal?')}</h2>
  <p>${t('同じグリフォンのまま、くちばしから翼の先、後ろ脚まで素材を切り替えてみよう。','Switch the material on the same griffin, from its beak and wingtips to its hind legs.')}</p>
  <a class="textlink" href="${fusionLink('griffin')}">${t('この姿で編集','Edit this griffin')}${icon('out')}</a>
</div>
<div class="figure">
<div class="art">
${materials.map(([id,ja,english],i)=>`<a data-material="${id}" href="${fusionLink('griffin',false,id)}" aria-label="${t(ja+'のグリフォンを編集','Edit griffin, '+english.toLowerCase()+' finish')}"${i?' hidden':''}><img src="media/griffin${i?'-'+id:''}.webp" loading="lazy" decoding="async" alt="${t('翼を広げたグリフォン','Griffin with outstretched wings')}" width="1080" height="720"></a>`).join('')}
</div>
<div class="material-picker" hidden>
<p id="material-title">${t('全身の素材','Body finish')}</p>
<div class="picks" role="group" aria-labelledby="material-title">
${materials.map(([id,ja,english],i)=>`<button type="button" aria-pressed="${!i}">${t(ja,english)}</button>`).join('')}
</div></div></div>
</section>
<section class="wrap guide" id="guide">
<div class="directions">
<p class="eyebrow">${t('使い方','How it works')}</p>
<h2>${t('翼を残して、<br>ほかを変える。','Keep your favorite parts. <wbr>Change the rest.')}</h2>
<ol>
<li><h3>${t('部位を交換して固定する','Swap and lock parts')}</h3><p>${t('「つくる」で左右の絵を押して組み合わせます。「部位」で残すものを固定し、鎖骨の長さや背骨の数を調整できます。','In つくる (Create), tap each image to choose a half. In 部位 (Parts), lock a part, change shoulder width or add vertebrae.')}</p></li>
<li><h3>${t('突然変異を試す','Choose a mutation')}</h3><p>${t('体形を変える「小変異」、部位・骨格・素材の変異、すべてを組み合わせる「完全変異」があります。「突然変異」で最大9体を見比べられます。','Choose proportions, parts, skeleton, material or a mix of all four. Tap 突然変異 (Mutate) to compare up to nine variations.')}</p></li>
<li><h3>${t('翼や尾を動かす','Pose the wings or tail')}</h3><p>${t('「ポーズ」で「合体した体を動かす」を選びます。翼の付け根を選んで角度を変えたり、大きな点を引っ張って手足を動かしたりできます。','In ポーズ (Pose), select 合体した体を動かす and drag a large dot. Each chimera also has six preset poses. Drag the background to orbit.')}</p></li>
</ol></div>
<a class="screen" href="${wingExample}"><img src="media/wing-editor.webp" loading="lazy" alt="${t('三つ首の獣の左の翼を動かす編集画面','Controls for the left wing of the three-headed beast')}" width="1590" height="1209"><span>${t('三つ首の獣を動かす','Pose this three-headed beast')} ${icon('arrow')}</span></a>
</section>
<section class="wrap gallery" id="creatures">
<div class="sectionhead">
<div><h2>${t('ほかの原型19種','19 more starting forms')}</h2>
<p>${t('人型は'+n+'件、動物はそれぞれ6つの姿勢から選べます。','Choose from '+n+' humanoid poses or six poses for each animal.')}</p></div>
<div class="arrows" hidden>
<button aria-label="${t('前の原型へ','Previous creatures')}" aria-controls="strip">${icon('back')}</button>
<button aria-label="${t('次の原型へ','Next creatures')}" aria-controls="strip">${icon('arrow')}</button>
</div></div>
<div class="strip" id="strip">${gallery}</div>
<div class="fourleg">
<div><h3>${t('四足の骨格で動かす','Pose a quadruped')}</h3>
<p>${t('前脚と後脚を一本ずつ動かし、首から尾まで姿勢を調整できます。岩石、結晶、樹木に切り替えると、頭から尾まで全身の素材が変わります。','Move each paw independently and pose the spine from neck to tail. Turn the entire creature into stone, crystal or living wood.')}</p></div>
${Object.entries({wolf:t('四足獣型・オオカミ','Wolf'),trike:t('四足恐竜型・トリケラトプス','Triceratops')}).map(([id,name])=>`<a class="beast" data-quad="${id}" href="${link(id)}">
<img src="media/${id}.webp" width="960" height="562" alt="" loading="lazy" decoding="async"><span>${name}${icon('out')}</span></a>`).join('')}
</div>
<div class="fauna">
<h3>${t('翼を広げる、<wbr>とぐろを巻く、<wbr>ひれを振る','Spread wings, coil a tail or turn a fin')}</h3>
${Object.entries({bird:t('鳥型・ワシ','Eagle'),snake:t('蛇型・コブラ','Cobra'),fish:t('魚型・サメ','Shark')}).map(([id,name])=>`<a class="beast" data-fauna="${id}" href="${link(id)}">
<img src="media/${id}.webp" width="1080" height="720" alt="" loading="lazy" decoding="async"><span>${name}${icon('out')}</span></a>`).join('')}
</div>
</section>
<section class="wrap export">
<div class="output" data-mode="0">
${modes.map(([id,label],i)=>`<img src="media/${id}.webp" width="768" height="1024" loading="lazy" alt="${t('走るミノタウルス','Running minotaur')} / ${label}" ${i?'hidden':''}>`).join('')}
</div>
<div class="formats">
<p class="eyebrow">${t('保存','Export')}</p>
<h2>${t('同じポーズを、<wbr>3つの下絵に。','One pose, three guides.')}</h2>
<p>${t('好きな角度を決めたら「保存」へ。絵を描くときも、画像生成AIに構図を伝えるときも使えます。','Choose a camera angle and open 保存. Make a sketch reference or guide an image generator.')}</p>
<div class="switch" role="group" aria-label="${t('書き出しの見本','Export preview')}">
${modes.map(([,name],i)=>`<button aria-pressed="${!i}">${name}</button>`).join('')}
</div>
<div class="captions" aria-live="polite">${modes.map(([,name,body],i)=>`<p ${i?'hidden':''}>${body}</p>`).join('')}</div>
<a href="${run}" class="textlink">${t('このポーズで開く','Open this pose')} ${icon('arrow')}</a>
</div></section>
<section id="about" class="wrap info">
<h2>${t('Chimera Poseについて','About Chimera Pose')}</h2>
${faq(t('スマホでも使える？','Can I use it on my phone?'),t('スマホでもパソコンでも、ブラウザからすぐに使えます。登録やインストールは不要です。','Open it in a browser on your phone or computer. No signup or installation required. The editor controls are in Japanese.'))}
${faq(t('組み合わせは何通り？','How many combinations are there?'),t('キメラの基本構成は胴3種 × 中央の頭13種 × 下半身7種 × 翼3種 × 追加の肢5種 × 頭の数2種で、合計'+coreCount.toLocaleString('en-US')+'通りです。三つ首の左右の種類、前脚の交換、尾の先、骨の追加、体形、素材、ポーズは含みません。','There are '+coreCount.toLocaleString('en-US')+' basic combinations of 3 torsos, 13 central heads, 7 lower bodies, 3 wing options, 5 extra limb options and 2 head counts. Side heads, forelimb swaps, tail tips, additional bones, proportions, materials and poses are extra.'))}
${faq(t('人型の一部だけ標準に戻すには？','How do I reset one humanoid part?'),t('「部位」で「標準と違う部位だけ表示」を選ぶと、原型や「おまかせ」で変わった部位も分かります。部位を選んで「標準に戻す」を押すと、ほかの部位はそのまま残ります。直前の操作だけを戻すには「取り消し」を使います。','In the Parts tab (部位), turn on 標準と違う部位だけ表示 to show changes, including those made by presets or Randomize. Choose one part and tap 標準に戻す to reset it. Use 取り消し to undo your last action.'))}
${faq(t('スマホで動きが重いときは？','How can I edit on a slower phone?'),t('「骨だけ」で大まかな形を決めてから「皮膚で覆う」に戻すと、つまみを動かす間の計算が軽くなります。体形やポーズは端末内で計算します。','Adjust the proportions in 骨だけ (bones only), then switch back to 皮膚で覆う (skin). The editor computes the shape and pose on your device.'))}
${faq(t('モデルの制約と素材の出典','Model limitations and sources'),t('形や関節の可動範囲は創作用の推定です。極端な体形や多腕では体が重なることがあります。外部の造形素材はCC0、人型のポーズはCC0の477件と自作の1,495件です。自作のコード、造形、ポーズ、素材、画像、文書にもCC0を適用します。紹介動画と音楽は対象外です。','Shapes and joint ranges are estimates for drawing. Extreme proportions and extra limbs can intersect. External 3D assets are CC0. The humanoid library includes 477 CC0 and 1,495 original poses. Our original code, models, rigs, poses, materials, images and documentation are also dedicated under CC0. The trailer and music are excluded.')+' <a href="../sources.json">'+t('素材台帳','Asset list')+'</a> · <a href="../LICENSE.txt">CC0 1.0</a> · <a href="../vendor/three-LICENSE.txt">Three.js / OrbitControls (MIT)</a>')}
</section>
</main>
<footer class="wrap"><div>${brand}<p>${t('作者','By')} <a href="https://x.com/hanageruge">@hanageruge</a> 　<a href="https://github.com/hanageruge/chimera-pose">GitHub</a> 　<a href="https://hanageruge.com/${t('','en/')}works/karada-pose">Karada Pose</a> 　<a href="https://jintai3d.com/">JINTAI 3D</a> 　<a href="https://hanageruge.com/${t('works','en#things')}">${t('作ったもの','More projects')}</a></p></div>
<a class="primary" href="../">${t('アプリを開く','Open editor')}${icon('arrow')}</a></footer>
${trailer?`<dialog aria-label="${t('Chimera Pose 紹介動画','Chimera Pose film')}">
  <button class="cast-toggle" aria-controls="cast-menu" aria-expanded="false">
    <span>${t('映像の怪物を選ぶ','Choose a creature')}</span>
    <span hidden>${icon('back')}${t('映像に戻る','Back to trailer')}</span>
  </button>
  <button class="close" aria-label="${t('閉じる','Close')}">${icon('close')}</button>
  <video controls playsinline preload="none" aria-label="${t('紹介動画、日英字幕と音楽付き、36秒','36-second trailer with Japanese and English captions and music')}"></video>
  <div id="cast-menu" hidden>
    <h2>${t('この姿で編集','Edit a creature')}</h2>
    <div class="cast-list"></div>
    <button class="resume">${icon('play')}<span>${t('続きから見る','Resume trailer')}</span><span hidden>${t('もう一度見る','Replay trailer')}</span></button>
  </div>
</dialog>`:''}
</body>
</html>`)
  }
}
