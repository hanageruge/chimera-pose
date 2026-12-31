// The landing page is static. Use the editor's own saved-state format for each link.
import { copyFileSync, cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { SPECIES } from '../out/page/lineage.js'
import { animals } from '../out/page/fauna.js'
import { QUADS } from '../out/page/quad-layout.js'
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
const fiend = link('fiend',{e:{...SPECIES.fiend.e, neck:[-26,7,0], jaw:[17], chest:[-2,7,0], shoulderR:[38,53,11]}})
const total = [2,7,4,4,2,3,6,3,6,3,3,7,30,15,25].reduce((a,b)=>a*b,1).toLocaleString('en-US')
const paths = {
  arrow:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7-7-7 7 7 7',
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
    const title=t('Chimera Pose｜骨格から怪物をつくる3Dツール','Chimera Pose | 3D creature creator')
    const desc=t('オオカミや角竜を含む19種の原型から骨格とポーズを決めて、絵の下描きに。スマホとPCのブラウザで使えます。','Build a creature from 19 starting forms. Pose it and export a drawing reference right in your browser.')
    const n=poses.toLocaleString('en-US')
    const brand=`<a class="brand" href="#top"><img src="media/mark.svg" alt="" width="38" height="38">Chimera Pose</a>`
    const gallery=Object.entries(order).map(([id,name])=>`<a class="beast" data-id="${id}" href="${link(id)}">
       <img src="media/${id}.webp" width="520" height="620" alt="" loading="lazy" decoding="async">
       <span>${t(W.races[id],name)}${icon('out')}</span></a>`).join('\n')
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
<meta name="theme-color" content="#0b0e10">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="../icon-180.png">
<link rel="alternate" hreflang="${t('en','ja')}" href="${t('en.html','index.html')}">
<link rel="stylesheet" href="style.css">
<script defer src="page.js"></script>
</head>
<body>
<header><div class="wrap bar">
${brand}
<nav aria-label="${t('ページ内','Page sections')}"><a href="#creatures">${t('原型を選ぶ','Creatures')}</a><a href="#guide">${t('使い方','How it works')}</a><a href="#about">${t('素材と出典','Sources')}</a></nav>
<a class="lang" href="${t('en.html','index.html')}" lang="${t('en','ja')}" aria-label="${t('English','日本語')}">${icon('globe')}${t('EN','日本語')}</a>
<a href="../" class="launch">${t('アプリを開く','Open editor')}${icon('out')}</a>
</div></header>
<main>
<section class="hero">
<div class="art"><img src="media/chimera.webp" fetchpriority="high" alt="${t('枝角を持ち、鋭い牙をむいた青いうろこの魔獣','A blue scaled fiend bares its teeth under branching antlers')}" width="2080" height="1440"></div>
<div class="wrap intro">
<p class="eyebrow">3D CREATURE CREATOR</p>
<h1>${t('骨格から、<br>怪物をつくる。','Build a beast<br>from the bones.')}</h1>
<p class="lead">${t('<span>角を伸ばし、腕を増やし、ポーズをつける。</span><span>スマホやPCで、絵の下描きに使える一体を。</span>', 'Grow antlers, add arms and strike a pose. Make a drawing reference on your phone or computer.')}</p>
<div class="actions"><a href="${fiend}" class="primary">${t('魔獣で始める','Create a fiend')}${icon('arrow')}</a>
${trailer?`<a class="watch" href="trailer.mp4" aria-haspopup="dialog"><i>${icon('play')}</i>${t('紹介動画','Trailer')} <small>0:36</small></a>`:''}</div>
<p class="meta">${t('登録・インストール不要','No signup or install. Editor in Japanese.')}</p>
</div></section>
<section class="wrap gallery" id="creatures">
<div class="sectionhead">
<div><h2>${t('19種の原型から選ぶ','Choose a starting form')}</h2>
<p>${t('好きな姿を選んで、3Dで編集できます。','Choose a creature to edit it in 3D.')}</p></div>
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
<h3>${t('翼を広げる、とぐろを巻く、ひれを振る','Spread wings, coil a tail or turn a fin')}</h3>
${Object.entries({bird:t('鳥型・ワシ','Eagle'),snake:t('蛇型・コブラ','Cobra'),fish:t('魚型・サメ','Shark')}).map(([id,name])=>`<a class="beast" data-fauna="${id}" href="${link(id)}">
<img src="media/${id}.webp" width="1080" height="720" alt="" loading="lazy" decoding="async"><span>${name}${icon('out')}</span></a>`).join('')}
</div>
</section>
<section class="wrap guide" id="guide">
<div class="directions">
<p class="eyebrow">${t('使い方','How it works')}</p>
<h2>${t('骨を変え、<wbr>動きをつける。','Shape it. Pose it.')}</h2>
<ol>
<li><h3>${t('骨格を変える','Change the skeleton')}</h3><p>${t('「骨格」で首の長さや腕の本数を調整。「骨だけ」に切り替えると、皮膚の下の形を確かめられます。','In 骨格, change neck length or the number of arms. Select 骨だけ to reveal the skeleton.')}</p></li>
<li><h3>${t('偶然の形を試す','Try a mutation')}</h3><p>${t('「おまかせ」で新しい姿に。「突然変異」なら、今の一体から生まれた9つの候補を見比べられます。','Use おまかせ for a random creature, or 突然変異 to compare nine variations of your current one.')}</p></li>
<li><h3>${t('ポーズを決める','Set a pose')}</h3><p>${t('人型は'+n+'件、動物はそれぞれ6つの姿勢から選べます。「関節を動かす」で動かしたい点をドラッグ。背景をなぞると視点が回ります。','Choose from '+n+' humanoid poses or six poses for each animal. In 関節を動かす, drag a joint to adjust it. Drag the background to orbit.')}</p></li>
</ol></div>
<a class="screen" href="${link('minotaur',{e:{...SPECIES.minotaur.e,elbowL:[95]}})}"><img src="media/editor.webp" loading="lazy" alt="${t('ミノタウルスの左肘を95度に曲げた編集画面','Editor showing a minotaur with its left elbow bent')}" width="1590" height="1209"><span>${t('このミノタウルスを動かす','Pose this minotaur')} ${icon('arrow')}</span></a>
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
${faq(t('組み合わせは何通り？','How many combinations are there?'),t('二足型で、骨や指の本数、パーツ、色、質感など15項目を掛け合わせると、理論上は'+total+'通りです。細かな長さの調整やポーズは除いています。見た目が似る組み合わせもあります。','For two-legged creatures, fifteen settings such as bone counts, body parts, color and surface yield '+total+' theoretical combinations. This excludes poses and fine adjustments. Some choices may look alike.'))}
${faq(t('一部だけ標準に戻すには？','How do I reset just one part?'),t('「骨格」で「標準と違う部位だけ表示」を選ぶと、原型や「おまかせ」で変わった部位も分かります。部位を選んで「標準に戻す」を押すと、ほかの部位はそのまま残ります。直前の操作だけを戻すには「取り消し」を使います。','In the Skeleton tab (骨格), turn on 標準と違う部位だけ表示 to show changes, including those made by presets or Randomize. Choose one part and tap 標準に戻す to reset it. Use 取り消し to undo your last action.'))}
${faq(t('スマホで動きが重いときは？','How can I edit on a slower phone?'),t('「骨だけ」で大まかな形を決めてから「皮膚で覆う」に戻すと、つまみを動かす間の計算が軽くなります。体形やポーズは端末内で計算します。','Adjust the proportions in 骨だけ (bones only), then switch back to 皮膚で覆う (skin). The editor computes the shape and pose on your device.'))}
${faq(t('モデルの制約と素材の出典','Model limitations and sources'),t('形や関節の可動範囲は創作用の推定です。極端な体形や多腕では体が重なることがあります。外部の造形素材はCC0、人型のポーズはCC0の477件と自作の1,495件です。四足の骨格と自然物、鳥・蛇・魚のモデル、動物のポーズは自作です。','Shapes and joint ranges are estimates for drawing. Extreme proportions and extra limbs can intersect. External 3D assets are CC0. The humanoid library includes 477 CC0 and 1,495 original poses. The quadruped rig, animal poses, natural materials and the eagle, cobra and shark models are original.')+' <a href="../sources.json">'+t('素材台帳','Asset list')+'</a> · <a href="../vendor/three-LICENSE.txt">Three.js / OrbitControls (MIT)</a>')}
</section>
</main>
<footer class="wrap"><div>${brand}<p>${t('作者','By')} <a href="https://x.com/hanageruge">@hanageruge</a> 　<a href="https://hanageruge.github.io/karada-pose/">Karada Pose</a> 　<a href="https://jintai3d.com/">JINTAI 3D</a></p></div>
<a class="primary" href="../">${t('アプリを開く','Open editor')}${icon('arrow')}</a></footer>
${trailer?`<dialog aria-label="${t('Chimera Pose 紹介動画','Chimera Pose film')}"><button class="close" aria-label="${t('閉じる','Close')}">${icon('close')}</button><video controls playsinline preload="none" aria-label="${t('紹介動画、日英字幕と音楽付き、36秒','36-second trailer with Japanese and English captions and music')}"></video></dialog>`:''}
</body>
</html>`)
  }
}
