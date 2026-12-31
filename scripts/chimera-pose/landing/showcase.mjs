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
    <p class="lead">${t('<span>頭と体を選び、翼や腕を足す。</span><span>そのまま使っても、描き変えても。</span>','Mix heads and bodies, add wings or extra arms, then pose your creature in 3D. Use it as it is or make it your own.')}</p>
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
  const prompt = (up,low) => {
    const head = {
      trike:t('トリケラトプスの三本の角と大きな襟飾り','three horns and broad frill of a triceratops'),
      raptor:t('ワシのくちばしと大きく広げた翼','hooked beak and outstretched wings of an eagle'),
      hydra:t('竜、オオカミ、コブラの三つの頭と竜の翼','dragon, wolf and cobra heads and the dragon wings')
    }[up]
    const scene = {
      fish:t('魚の尾をひと振りして、沈んだ神殿の門をくぐるところ。深い海の光に、うろこの縁が青く光る。','Show it flicking its fish tail as it passes through a sunken temple gate. Blue light catches the edges of its scales.'),
      snake:t('蛇の胴を古い石柱に巻きつけて、霧の森を見下ろしている。木漏れ日が背中にまだらに落ちる。','Coil its serpentine body around a ruined stone pillar overlooking a misty forest. Dapple its back with sunlight.'),
      paws:t('獣の脚で雪原を蹴って、こちらへ駆けてくる。夕日に染まった雪煙が足元から舞い上がる。','Show it bounding towards us on wolf legs across a snowfield, kicking up powder that catches the last light of sunset.')
    }[low]
    return t(`添付画像の${head}を残してください。${scene}全身が見える構図で、古い怪物図鑑のような細密な水彩画にしてください。`,
      `Keep the ${head} from the reference image. ${scene} Paint the whole creature in detailed watercolors, as if for an old bestiary.`)
  }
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
    <div class="pair-actions">
      <a class="get-image" href="media/cross-trike-fish.webp" download>${t('透過PNGを保存','Save transparent PNG')}${icon('download')}</a>
      <a href="#idea">${t('プロンプト例','Example prompt')}${icon('down')}</a>
    </div>
  </div>
  <div class="pair-view" aria-live="polite">
    ${Object.keys(top).flatMap(up=>Object.keys(base).map(low=>pair(up,low))).join('')}
  </div>
</section>
<section class="wrap ideas" id="idea" aria-labelledby="idea-heading">
  <div class="idea-copy">
    <h2 id="idea-heading">${t('組み合わせは、<wbr>ひとつのアイデア。','A combination is just the beginning.')}</h2>
    <p>${t('気に入ったら、そのまま作品に。色や形を描き変えて、あなたの世界に住む一体にしてもいい。','Use the creature as it is, or redraw its shape and colors to fit the world you imagine.')}</p>
    <p>${t('どこに住んで、どう動く？　保存した画像にあなたのプロンプトを添えて、画像生成AIに渡してみてください。思いもよらない怪物が生まれるかもしれません。','Where does it live? How does it move? Give an image generator the picture and your own prompt. You might discover a creature you never imagined.')}</p>
  </div>
  <div class="example">
    <label for="prompt">${t('プロンプト例','Example prompt')}<span id="chosen-pair" aria-live="polite">${top.trike} × ${base.fish}</span></label>
    <textarea id="prompt" rows="3" spellcheck="false">${prompt('trike','fish')}</textarea>
    <div class="prompt-actions" hidden>
      <a href="#mix">${t('組み合わせを変える','Change the pair')}</a>
      <button type="button" id="copy-prompt">${t('プロンプトをコピー','Copy prompt')}</button>
    </div>
    <small role="status">${t('書き換えて使えます。画像や文章はAIに自動送信されません。','Edit the prompt before copying. Nothing is automatically sent to an AI service.')}</small>
    <template id="examples">${Object.entries(crosses).map(([id,{w}])=>{
      const [u,l]=id.split('-')
      const parts={frame:w.frame,face:w.face,base:w.base,wings:w.wings,fore:w.fore??'legs',heads:w.heads,leftFace:w.leftFace,rightFace:w.rightFace,limbs:w.limbs,fin:w.fin??'plain'}
      return `<span data-id="${id}" data-parts='${JSON.stringify(parts)}'>${prompt(u,l)}</span>`
    }).join('')}</template>
  </div>
</section>
<section class="wrap reuse">
  <div>
    <h2>${t('仕組みごと、<wbr>あなたの作品に。','Build the idea into your own tools.')}</h2>
    <p>${t('たとえば、ゲームで「頭は竜のまま、脚だけを入れ替える」。そんなキャラクターづくりの仕組みを、自分のアプリやシステムに取り入れてもかまいません。','Imagine a game where players keep a dragon’s head and swap its legs. You can use the same approach to build a creature creator into your app or game.')}</p>
    <p>${t('Chimera Poseの自作コードと造形、見本画像はCC0です。','Our original Chimera Pose code, models and sample images are dedicated to the public domain under CC0.')} <a href="#about">${t('素材と利用条件','Sources and licenses')}</a></p>
    <a class="textlink" href="https://github.com/hanageruge/chimera-pose/blob/main/scripts/chimera-pose/page/fusion.js">${t('組み合わせのコードを見る','Explore the mixing code')}${icon('out')}</a>
  </div>
  <div class="recipe" hidden>
    <h3>${t('選んだ部位のデータ','Selected parts')}</h3>
    <pre><code></code></pre>
    <a class="textlink" download>${t('部位の設定を保存（JSON）','Save parts as JSON')}${icon('download')}</a>
    <small>${t('部位の種類を記録した設定例です。3Dモデルやポーズは含みません。','A sample set of part choices. No 3D mesh or pose is included.')}</small>
  </div>
</section>`
}
