// Each WebP is rendered from its linked editor state. Keep these links static so
// viewing the introduction never loads the editor, its meshes or its renderer.
import {readFileSync} from 'node:fs'
const {cast, crosses} = JSON.parse(readFileSync(new URL('./specimens.json',import.meta.url)))
const editor = recipe => '../#m='+Buffer.from(JSON.stringify(recipe)).toString('base64url')

export const wingExample = editor(cast.hydra)

export function prologue(t,icon,trailer) {
  const portraits = [
    ['minotaur',t('ミノタウルス','Minotaur'),t('赤い日食を背に、長い角を張って吠える牛頭の怪物','A horned minotaur roars in front of a red eclipse')],
    ['trike',t('トリケラトプス × 魚','Triceratops × Fish'),t('三本の角を持つ恐竜の胴に魚の尾が続く','A triceratops with a long fish tail')],
    ['hydra',t('竜 × オオカミ × コブラ','Dragon × Wolf × Cobra'),t('竜の翼を広げて牙をむく三つ首の獣','A three-headed beast bares its fangs and spreads its wings')],
    ['raptor',t('ワシ × 蛇','Eagle × Serpent'),t('蛇の胴をくねらせて翼を広げるワシ','An eagle in flight with a serpentine body')]
  ]
  return `<section class="hero" aria-labelledby="headline">
<div class="wrap stage">
  <div class="portraits" aria-live="polite">
    ${portraits.map(([id,name,alt],i)=>`<a class="portrait" data-cast="${id}" href="${editor(cast[id])}"${i?' hidden':''}>
      <picture>
        <source media="(max-width: 640px)" srcset="media/mobile-${id}.webp">
        <img src="media/eclipse-${id}.webp" alt="${alt}" width="1600" height="1280" ${i?'loading="lazy" decoding="async"':'fetchpriority="high"'} draggable="false">
      </picture>
      <span class="film-credit"><strong>${name}</strong><span>${t('この姿で編集','Edit creature')}${icon('out')}</span></span>
    </a>`).join('')}
  </div>
  <div class="intro">
    <h1 id="headline">${t('<span>骨から、</span><span>怪物をつくる。</span>','<span>Build a monster.</span> <span>Bone by bone.</span>')}</h1>
    <p class="lead">${t('<span>頭と体を選び、翼や腕を足す。</span><span>3Dでポーズを決めて、絵の下描きに。</span>','Mix heads and bodies, add wings or extra arms, then pose your creature in 3D for a drawing reference.')}</p>
    ${trailer?`<a class="watch" href="trailer.mp4" aria-haspopup="dialog"><i>${icon('play')}</i>${t('映像を見る','Watch trailer')} <small>0:36</small></a>`:`<a class="textlink" href="#mix">${t('組み合わせを試す','Try a combination')}${icon('down')}</a>`}
  </div>
  <div class="reel" role="group" hidden aria-label="${t('表示する怪物を選ぶ','Choose a creature')}">
    ${portraits.map(([id,name],i)=>`<button type="button" aria-label="${name}" aria-pressed="${!i}"><img src="media/still-${id}.webp" width="240" height="192" alt=""></button>`).join('')}
  </div>
</div></section>`
}

export function mixingTable(t,icon) {
  const top = {trike:t('トリケラトプス','Triceratops'),raptor:t('ワシ','Eagle'),hydra:t('三つ首の獣','Three heads')}
  const base = {fish:t('魚の尾','Fish tail'),snake:t('蛇の胴','Serpent'),paws:t('獣の脚','Wolf legs')}
  const group = (key,label,choices)=>`<div class="pair-group" role="group" aria-label="${label}">
    <span>${label}</span>
    ${Object.entries(choices).map(([id,name],i)=>`<button type="button" aria-pressed="${!i}" data-${key}="${id}">${name}</button>`).join('')}
  </div>`
  const pair = (up,low) => {
    const id=up+'-'+low, title=top[up]+' × '+base[low]
    return `<a data-pair="${id}" href="${editor(crosses[id])}"${id==='trike-fish'?'':' hidden'}>
      <img src="media/cross-${id}.webp" width="1280" height="840" alt="${title}" loading="lazy" decoding="async">
      <span>${t('この組み合わせでつくる','Edit this combination')}${icon('arrow')}</span>
    </a>`
  }
  return `<section class="wrap mixer" id="mix" aria-labelledby="mix-title">
  <div class="pair-copy">
    <h2 id="mix-title">${t('上半身 × 下半身','Upper × lower body')}</h2>
    <p>${t('ワシに蛇の胴をつなげたら？　上下の組み合わせで変わるシルエットを見比べよう。','What if an eagle had a serpent’s body? Pick one option in each row to see how the silhouette changes.')}</p>
  </div>
  <div class="pair-controls" hidden>
    ${group('upper',t('上半身','Upper'),top)}
    ${group('lower',t('下半身','Lower'),base)}
  </div>
  <div class="pair-view" aria-live="polite">
    ${Object.keys(top).flatMap(up=>Object.keys(base).map(low=>pair(up,low))).join('')}
  </div>
</section>`
}
