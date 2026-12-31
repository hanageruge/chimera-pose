// How the hide looks: scales, plates, folds and claws drawn by the shader from noise. No picture files.
import * as T from 'three'

const PARS = `
uniform vec3 hideMain, hideCover, hideBelly;
varying vec3 vRest, vHide; varying float vFront;
vec3 hash3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  float a = hash3(i).x, b = hash3(i + vec3(1, 0, 0)).x, c = hash3(i + vec3(0, 1, 0)).x, d = hash3(i + vec3(1, 1, 0)).x,
    e = hash3(i + vec3(0, 0, 1)).x, g = hash3(i + vec3(1, 0, 1)).x, h = hash3(i + vec3(0, 1, 1)).x, k = hash3(i + 1.).x;
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z); }
// x: height of the scale (0 in the groove), y: a number of its own. Only the eight nearest cells are searched: quick on a phone.
vec2 scales(vec3 p) { vec3 i = floor(p - .5), f = p - i; float a = 8., b = 8., own = 0.;
  for (int k = 0; k < 8; k++) {
    vec3 g = vec3(k & 1, (k >> 1) & 1, k >> 2), h = hash3(i + g), r = g + .2 + h * .6 - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; own = h.x; } else if (d < b) b = d; }
  return vec2(smoothstep(0., .42, sqrt(b) - sqrt(a)), own); }
`

// Curvature in the posed geometry, before the small-scale normal detail.
// Give the tucked edges a contact shadow and let raised ridges catch light.
const BUMP = `
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  float curve = (dot(dFdx(normal), sx) + dot(dFdy(normal), sy)) / max(dot(sx,sx) + dot(sy,sy), 1e-10);
  float recess = smoothstep(3., 100., -curve);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(height) * r1 + dFdy(height) * r2));
`

// The middle of the two eyes locates the muzzle and brow even on a scaled
// head. Shade by distance to the nearer socket. No screen-space landmarks.
const COLOUR = `
  float fwHide = length(fwidth(vRest));
  float washLow = noise3(vRest * 9.5) - .5;
  float mottling = noise3(vRest * 37. + washLow * .64) - .5;
  float grain = (noise3(vRest * 210.) - .5) * (1. - smoothstep(.002, .009, fwHide));
  float orbitDist = min(distance(vRest, socketA.xyz) / socketA.w, distance(vRest, socketB.xyz) / socketB.w);
  float socketShade = 1. - smoothstep(1.12, 2.5, orbitDist);
  float cheek = 1. - smoothstep(2.1, 6.8, orbitDist);
  float tone = clamp(vHide.z, -1., 1.);
  float throat = smoothstep(.22, .91, tone + washLow * .22);
  float claw = smoothstep(.24, .62, vHide.y);
  float mouth = smoothstep(.8, 1.3, vHide.y);
  float ivory = smoothstep(2.2, 2.45, vHide.y);
  float thick = smoothstep(.46, .93, vHide.x + .17 * mottling);
  float mantle = smoothstep(.15, .68, vHide.x + .2 * mottling);
  vec3 dye = mix(hideMain, hideCover, mantle * .89);
  dye = mix(dye, hideBelly, throat * mix(.36, .19, mantle));
  float value = dot(dye, vec3(.27, .58, .15));
  dye = mix(dye, value * vec3(.79, .94, 1.12), .28);
  // Cool shadowed root, warmer variation at the surface.
  dye *= vec3(.84, .88, .93) + washLow * vec3(.52, .46, .35) + .29 * mottling + .20 * grain;
  dye *= (1. - .51 * smoothstep(.05, 1., -tone)) * (1. - .54 * socketShade);
  vec3 coat = dye;
  float height = 0.;
  float coatRough = .58;
  float coatSheen = 0.;
`
// Narrower stones at the brow, larger on the cheek. Broad ventral plates
// outlast the small scales; they are present in every finish.
const PLATES = `
  if (plateShare > 0.) {
    vec3 q = vRest;
    q.y += .16 * q.z - .18 * abs(q.x);
    q += vec3(.0019, .0034, -.0015) * mottling;
    vec2 pattern = vec2(.5);
    if (thick < 1.) {
      vec2 fine = scales(q * vec3(71., 86., 61.));
      vec2 coarse = scales(q * vec3(42., 54., 37.) + .62);
      pattern = mix(coarse, fine, max(cheek, smoothstep(-.35, .28, washLow + mottling * .35)));
    }
    if (thick > 0.) {
      vec3 shell = vRest - vec3(0., .48 * vRest.x * vRest.x, 0.) + .004 * mottling;
      vec2 plate = scales(shell * mix(vec3(21., 25., 23.), vec3(16., 34., 20.), smoothstep(-.1, .42, vFront)));
      pattern = mix(pattern, plate, thick);
    }
    float fade = 1. - smoothstep(.003, .018, fwHide / (1. + thick));
    float crown = smoothstep(.01, .54, pattern.x);
    float lip = crown * (1. - smoothstep(.35, .91, pattern.x));
    float raised = pattern.y - .5;
    float ridges = .42 + .58 * crown + .19 * lip + raised * .34;
    coat *= mix(1., ridges, fade * plateShare);
    height += (mix(.00118, .00265, thick) * (.72 * crown + .33 * pattern.x + .12 * lip)
              * (1. + .42 * raised) + .00033 * grain) * fade * plateShare;
    coatRough = mix(.69, .44 + .13 * mottling - .1 * raised, crown);
  }
`
// The thinner membrane catches broad, broken highlights. The low relief
// in the wash turns the reflected light without making a plastic outline.
const SMOOTH = `
  float finishShare = 1. - .31 * mantle;
  float film = noise3(vRest * vec3(63., 48., 62.) + .8 * washLow) - .5;
  coat *= vec3(1.01, .96, .99) + vec3(.32, .11, .16) * film + vec3(.04, -.05, .0) * mottling;
  coatRough = mix(coatRough, .365 + .105 * mottling + .115 * film + .07 * grain, finishShare);
  height += (.00038 * film + .00064 * mottling + .00017 * grain) * finishShare;
  coatSheen = finishShare * (.92 + .36 * film);
`
// On the cheeks the nap sweeps from the muzzle past the eye towards the
// ear. Elsewhere it follows the length of the limbs in the bind pose.
const FUR = `
  vec3 p = vRest;
  vec3 head = .5 * (socketA.xyz + socketB.xyz);
  float headSpan = max(.06, distance(socketA.xyz, socketB.xyz));
  vec3 localP = p - head;
  float faceShare = smoothstep(-1.32, -.48, localP.y / headSpan)
                  * (1. - smoothstep(1.1, 1.9, abs(localP.x) / headSpan));
  float flow = faceShare * (1.07 + .18 * sin(localP.z * 17.) + .24 * washLow);
  float cs = cos(flow), sn = sin(flow);
  p.yz = mat2(cs, sn, -sn, cs) * localP.yz;
  p.x *= 1. + .21 * clamp(vRest.y, -.72, .94);
  p.z += (.021 * socketShade + .01 * sin(p.y * 8. + p.x * 12.)) * faceShare;
  p.xz += vec2(.008, .018) * washLow + .004 * vec2(1., -.65) * mottling;
  float tuft = (noise3(p * vec3(108., 19., 108.)) - .5) * (1. - smoothstep(.004, .016, fwHide));
  p.xz += .005 * tuft * vec2(1., -.47);
  float lock = (noise3(p * vec3(310., 44., 310.) + 3.7) - .5) * (1. - smoothstep(.0013, .007, fwHide));
  float fibre = 0.;
  if (fwHide < .0035) fibre = (noise3(p * vec3(845., 78., 845.) - 2.4) - .5) * (1. - smoothstep(.0005, .0035, fwHide));
  float strands = .68 * tuft + 1.04 * lock + 1.16 * fibre;
  float tips = smoothstep(.13, .54, strands);
  float nap = clamp(.74 + strands + .24 * tips, .21, 1.9);
  float finishShare = (1. - .29 * mantle) * (1. - .76 * socketShade);
  coat *= mix(vec3(1.), vec3(nap) * vec3(.94, .98, 1.02) + tips * vec3(.24, .18, .11), finishShare);
  coatRough = mix(coatRough, .89, finishShare);
  height += (.0031 * tuft + .0015 * lock + .00058 * fibre) * finishShare;
  coatSheen = finishShare * nap;
`
const DETAILS = `
  coat = mix(coat, vec3(.02, .015, .014) * (.94 + .31 * grain), claw);
  coat = mix(coat, vec3(.057, .009, .012) * (.8 + .4 * mottling), mouth);
  coat = mix(coat, vec3(.47, .365, .21), ivory);
  height *= 1. - claw;
  coatSheen *= 1. - claw;
  coatRough = mix(coatRough, .42, claw);
  diffuseColor.rgb = coat;
`
// A restrained cool light from above, over the shoulder, catches narrow
// outlines without illuminating the undersides of the jaw or forearms.
const LIGHT = `
  vec3 eyeDir = normalize(vViewPosition);
  vec3 wn = inverseTransformDirection(normal, viewMatrix);
  float grazing = 1. - clamp(dot(normal, eyeDir), 0., 1.);
  float sky = smoothstep(-.67, .67, wn.y - .38 * wn.x);
  float softRim = grazing * grazing * (.11 + .89 * sky);
  outgoingLight *= (1. - .56 * recess) * mix(vec3(.55, .60, .71), vec3(.97, .99, 1.), sky);
  outgoingLight += vec3(.036, .054, .092) * softRim * (1. - claw);
`
const GLOSS = `
  vec3 bounce = inverseTransformDirection(reflect(-eyeDir, normal), viewMatrix);
  float strip = smoothstep(.57, .95, dot(bounce, normalize(vec3(-.83, .61, .34))))
              * (1. - smoothstep(.02, .4, abs(dot(bounce, normalize(vec3(.34, 0., .83))))));
  outgoingLight += vec3(.075, .093, .14) * coatSheen * (strip + .57 * softRim) * (1. - .6 * recess);
`
const SHEEN = `
  outgoingLight += coatSheen * (.009 + .44 * softRim) * mix(hideBelly, vec3(.4, .49, .63), .36);
`

// Keep the palette, finish and thick plates. Compile only the chosen effect.
const appearance = id => ['ghost', 'zombie', 'alien', 'burrow'].includes(id) ? id : ''
// The skin and eyelid materials share a pair of eye bounds for the active
// character. Only the alien's lid shader reads them. The eyes stay spherical.
const eyeBounds = [0, 1].map(() => ({
  centre: new T.Vector3(0, 10, 0), radius: new T.Vector3(.01, .01, .01)
}))
const ALMOND = `
  vec3 socketCentre = position.x > 0. ? leftCentre : rightCentre;
  vec3 halfSize = position.x > 0. ? leftSize : rightSize;
  vec3 unitLid = (position - socketCentre) / halfSize;
  // Sweep the outer canthus upwards. Reproject onto the original shell
  // so the inner edge still hugs the eye when the opening narrows.
  float rimWeight = smoothstep(.28, .67, unitLid.z) * (1. - smoothstep(-.92, -.1, extra.z));
  float tip = smoothstep(.1, .89, abs(unitLid.x));
  float lidY = unitLid.y * (1. - .51 * tip) + .26 * sign(socketCentre.x) * unitLid.x;
  lidY = mix(unitLid.y, lidY, rimWeight);
  float lidZ = sqrt(max(.001, dot(unitLid.yz, unitLid.yz) - lidY * lidY));
  if (rimWeight > 0.) transformed.yz = socketCentre.yz + vec2(lidY, lidZ) * halfSize.yz;
`
const CELADON = `
  // Lift the blue pigment towards pale jade; other swatches retain their hue.
  float jade = smoothstep(.016, .09, hideMain.b - hideMain.g) * smoothstep(.018, .057, hideMain.g - hideMain.r);
  float glaze = dot(coat, vec3(.23,.67,.1));
  vec3 pearl = mix(coat * 1.21 + glaze * vec3(.26,.57,.63), glaze * vec3(2.05,4.44,3.63), jade);
  coat = pearl * (1. - .23 * socketShade) * (1. - .14 * mantle);
  height *= mix(.42, 1., max(mantle, plateShare));
  coatRough = mix(coatRough, .395, .37 * (1. - mantle));
  // Bilateral pinpricks of light: brighter on the temples and shoulders.
  vec3 constellation = vec3(abs(vRest.x), vRest.yz) * 31. + vec3(.34,.7,.26);
  vec3 glintCell = hash3(floor(constellation));
  float starDist = length(fract(constellation) - .5 - (glintCell - .5) * .38);
  float lens = .073 + .08 * glintCell.z;
  float AAstar = clamp(fwHide * 12., .015, .16);
  float maskStar = smoothstep(.01, .47, glintCell.x + .36 * cheek) * (1. - claw)
                 * (1. - socketShade) * (1. - .69 * mantle) * (1. - smoothstep(.006, .021, fwHide));
  float points = (1. - smoothstep(lens - AAstar, lens + AAstar, starDist)) * maskStar;
  float hazeStar = (1. - smoothstep(0., .31, starDist)) * maskStar;
`
const STAR_LIGHT = `
  outgoingLight += vec3(.07,.91,.82) * (.22 * hazeStar + .085 * softRim) + vec3(.52,1.,.98) * points;
`
// A second, larger set of fractured slabs crosses the scales. Mineral
// seams catch light along one lip; deep fissures stay nearly charcoal.
const BEDROCK = `
  vec3 slab = vRest * vec3(13., 18., 14.);
  slab.y += .43 * slab.x + .28 * slab.z;
  slab += vec3(.23,-.3,.12) * mottling;
  vec2 faceRock = scales(slab);
  float resolutionRock = 1. - smoothstep(.008,.031,fwHide);
  float faultRock = (1. - smoothstep(.012,.24,faceRock.x)) * resolutionRock;
  float rimRock = (1. - smoothstep(.025,.19,abs(faceRock.x - .29))) * resolutionRock;
  float iron = smoothstep(.66,.97,faceRock.y + .32 * mottling);
  float strata = sin((vRest.y + .27 * vRest.x - .09 * vRest.z + .008 * washLow) * 370.);
  float rockMix = (.51 + .49 * max(plateShare, mantle)) * (1. - .43 * cheek);
  vec3 basalt = mix(coat, vec3(dot(coat,vec3(.32,.5,.18))), .39);
  basalt *= (.56 + .58 * faceRock.y + .11 * strata * resolutionRock + .48 * grain);
  basalt += vec3(.18,.077,.02) * iron * (.25 + rimRock);
  basalt *= 1. - .83 * faultRock;
  coat = mix(coat, basalt, rockMix) * (1. - .47 * socketShade);
  height += rockMix * (.0011 * rimRock - .0034 * faultRock + .00066 * grain + .00027 * strata * resolutionRock);
  coatRough = mix(coatRough, .86 - .29 * iron, .79 * rockMix);
`
const MINERAL_LIGHT = `
  outgoingLight *= 1. - .44 * recess;
  outgoingLight += vec3(.33,.091,.008) * iron * rimRock * rockMix * (1. - claw);
`
const MIST = `
  // Follow the original surface through the pose. Long wisps separate
  // into smaller curls towards the end of the floating train.
  float trail = 1. - smoothstep(trainEnd, .09, vRest.y);
  vec3 eddy = vRest;
  eddy.x += .048 * sin(6. * eddy.y + 3. * eddy.z) + .069 * washLow;
  eddy.z += .053 * sin(8. * eddy.y - 4. * eddy.x) + .027 * mottling;
  float gas = noise3(eddy * vec3(21., 6., 21.));
  float wisp = noise3(eddy * vec3(46., 13., 46.) + gas * 1.9);
  float vapour = smoothstep(.1, .91, .66 * gas + .34 * wisp + .15 * washLow);
  float energy = .7 + .43 * vapour;
  float litSkin = dot(coat, vec3(.24,.63,.13));
  coat = (.66 * coat + litSkin * vec3(.39, .87, 1.13)) * energy;
  coatRough = mix(coatRough, .51, .34);
`
const GHOST_LIGHT = `
  // The glow follows the broad silhouette, not each individual scale.
  float frost = 1. - abs(dot(ghostNormal, eyeDir));
  float edgeGlow = smoothstep(.12, .98, frost);
  float spirit = (1. - .75 * recess) * (1. - .68 * socketShade) * (1. - .96 * mouth);
  vec3 aura = mix(vec3(.21, .79, 1.), normalize(hideMain + vec3(.021)), .27);
  outgoingLight *= .88;
  outgoingLight += aura * spirit * (.068 + .16 * vapour * trail + .59 * edgeGlow);
  outgoingLight += vec3(.2, .67, 1.) * socketShade * .14;
  outgoingLight += vec3(.39, .87, 1.) * smoothstep(.69, 1., frost) * .29;
  float trainAlpha = smoothstep(trainEnd, .18, vRest.y + (.095 + .21 * trail) * (vapour - .48));
  float ghostAlpha = trainAlpha * (.86 + .12 * vapour) * (1. - .52 * edgeGlow);
  // The face is solid enough to conceal the far eye through the skull.
  ghostAlpha = mix(ghostAlpha, 1., smoothstep(.35, .55, vRest.y) * (1. - .26 * edgeGlow));
  ghostAlpha *= gl_FrontFacing ? 1. : .21;
  if (ghostAlpha < .012) discard;
  diffuseColor.a *= ghostAlpha;
`
const PARCHMENT = `
  // Broken patches of lichen, with narrow dark creases and a lighter,
  // curled edge. A warped contour breaks across (not around) the scales.
  vec3 pith = vRest + vec3(.031, -.013, .04) * washLow + vec3(.004, .007, -.004) * mottling;
  float bloom = noise3(pith * vec3(20., 15., 25.)) + .45 * mottling + .15 * grain;
  float patchiness = smoothstep(.52, .79, bloom);
  float spots = smoothstep(.54, .8, noise3(pith * 94.) + .34 * grain + .31 * mottling);
  float fault = noise3(pith * vec3(22., 9., 16.) + 9.7) + .23 * mottling - .51;
  float AA = clamp(fwidth(fault), .001, .14);
  float cracks = (1. - smoothstep(.006, .025 + AA, abs(fault))) * .055 / (.055 + AA);
  cracks *= smoothstep(.28, .61, bloom) * (1. - smoothstep(.005, .022, fwHide));
  float peeling = (1. - smoothstep(.01, .057 + AA, abs(fault + .063))) * patchiness;
  float powder = smoothstep(.39, .82, -washLow + grain * .24 + .3 * bloom);
  float dryValue = dot(coat, vec3(.27, .62, .11));
  vec3 ash = mix(coat * vec3(.85, 1.08, .97), vec3(.89, 1.06, .82) * dryValue, .46);
  ash = mix(ash, dryValue * vec3(.45, .49, .33), .81 * patchiness);
  ash *= 1. - .58 * spots;
  ash += vec3(.082, .081, .06) * (powder + .61 * peeling);
  ash *= (1. - .91 * cracks) * (1. - .59 * socketShade) * (1. - .37 * smoothstep(.31, .91, -tone));
  coat = ash;
  height += .00068 * peeling - .00155 * cracks - .00048 * spots + .00022 * grain;
  coatRough = mix(coatRough, .89, .55 + .32 * patchiness);
  coatSheen *= .46;
`
const DEAD_LIGHT = `
  outgoingLight *= 1. - .37 * recess;
  outgoingLight = mix(outgoingLight, vec3(.014, .013, .009), .58 * mouth * (1. - ivory));
`

// The selected material replaces the entire skin in the bind frame, including
// the jaw, legs, feet and end of the tail. Local relief is independent of it.
const WILD_SURFACE = {
  skin:`
    coat=mix(dye,vec3(.39,.19,.115)*(.84+.32*tone+.12*mottling),.44);
    coat*=1.-.58*socketShade;
    height=.00051*grain+.00028*mottling; coatRough=.54+.13*grain;
  `,
  pelt:`float plateShare=0.;`+FUR+`
    coat=mix(coat,coat*vec3(1.28,1.18,1.14),.48+tone*.48);
    coatSheen*=1.42;
  `,
  plume:`
    vec3 vane=vRest*vec3(19.,12.,15.);
    vane.z+=.37*vane.y;
    vec2 overlap=scales(vane+.16*washLow);
    float streak=noise3(vRest*vec3(219.,34.,72.)+1.3*washLow);
    vec3 petrol=mix(vec3(.023,.034,.072),vec3(.012,.22,.185),overlap.y);
    coat=mix(dye,petrol,.54)*(.4+.75*overlap.x+.44*streak+.56*tone);
    height=.0022*overlap.x+.0013*streak;
    coatRough=.49;coatSheen=1.25;
  `,
  shell:`
    vec3 hull=vRest*vec3(5.,8.,6.);
    hull.y+=.21*hull.z;
    vec2 carapace=scales(hull+.09*mottling);
    float bevel=smoothstep(.008,.21,carapace.x);
    float edgePlate=1.-smoothstep(.035,.22,abs(carapace.x-.23));
    coat=(.51*dye+vec3(.11,.043,.018)*(.9+.5*carapace.y))*(.08+bevel*(.49+.97*carapace.y)+edgePlate*.38);
    height=.01*bevel+.0017*edgePlate+.0005*grain;
    coatRough=.31+.15*carapace.y;coatSheen=.51;
  `,
  decay:PARCHMENT,
  specter:`
    float ebb=noise3(vRest*vec3(12.,3.,14.)+.9*washLow);
    coat=(dye*.24+vec3(.014,.12,.165))*(.21+ebb);
    coatRough=.73;
  `,
  ice:`
    vec2 floes=scales(vRest*vec3(6.,3.,5.)+.34*washLow);
    float crack=1.-smoothstep(.0,.065,floes.x);
    float fog=smoothstep(.22,.83,floes.y+.34*mottling+.18*grain);
    coat=mix(.24*dye+vec3(.012,.135,.24),vec3(.54,.76,.87),.68*fog+.32*crack);
    height=.0014*floes.x-.0017*crack+.0007*grain;
    coatRough=.17+.35*fog;coatSheen=1.61;
  `,
  lava:`
    vec2 crust=scales(vRest*vec3(9.,10.,9.)+.36*washLow+.11*mottling);
    float glow=(1.-smoothstep(.004,.112,crust.x))*(.35+.78*crust.y+.17*mottling);
    coat=(vec3(.016,.011,.014)+.047*dye)*(.71+.56*crust.y+.33*grain);
    height=.006*crust.x+.0021*grain-.004*glow;
    coatRough=.82;
  `,
  rock:`
    vec3 slab=vRest*vec3(8.6,10.,8.5)+.37*washLow+.12*mottling;
    vec2 chips=scales(slab);
    float groove=1.-smoothstep(.005,.15,chips.x);
    float rim=smoothstep(.08,.32,chips.x)*(1.-smoothstep(.32,.64,chips.x));
    float grit=noise3(vRest*84.+1.4*washLow)-.5;
    float cleft=abs(noise3(vRest*vec3(13.,23.,11.)+.36*mottling)-.58);
    float seam=(1.-smoothstep(.007,.052,cleft))*(1.-smoothstep(.005,.014,fwHide));
    vec3 basalt=mix(vec3(.041,.038,.039),vec3(.23,.201,.153),.52+washLow+.23*grit);
    coat=(.76*basalt+.24*dye)*(.61+.62*chips.y+.52*grit+.69*grain+.25*rim);
    coat=(coat+.047*seam)*(1.-.9*groove)*(1.-.61*socketShade);
    height=.0065*chips.x+.003*rim+.0032*grit+.0011*grain-.001*seam;
    coatRough=.8-.21*rim;
  `,
  crystal:`
    vec3 gemP=vRest*vec3(9.,8.,10.);
    gemP.y+=.44*gemP.z;
    vec2 gems=scales(gemP+.14*washLow);
    float edge=1.-smoothstep(.003,.09,gems.x);
    float facet=clamp(gems.y+.08*mottling,0.,1.);
    float band=.5+.5*sin(26.*vRest.y+54.*vRest.z+2.*washLow);
    vec3 mineral=mix(vec3(.002,.018,.041),vec3(.034,.47,.53),facet*facet);
    coat=mineral*(.73+1.4*hideMain)*(.54+.45*gems.x+.057*band);
    coat=mix(coat,vec3(.19,.66,.65),edge*(.07+.31*facet));
    coat*=1.-.71*socketShade;
    height=.0039*gems.x+.0013*facet+.00026*band;
    coatRough=.19+.12*facet;
    coatSheen=.85;
  `,
  roots:`
    // Growth lines run along the trunk and turn down the legs.
    vec3 axis=vRest;
    float vertical=1.-smoothstep(.4,.79,vRest.y);
    axis.yz=mat2(1.-vertical,-vertical,vertical,1.-vertical)*axis.yz;
    axis.x+=.037*washLow+.007*mottling;
    axis.y+=.036*washLow-.004*mottling;
    float furrow=noise3(axis*vec3(49.,51.,6.)+washLow*.25);
    float fiber=noise3(axis*vec3(163.,147.,23.)+furrow*.56)-.5;
    float crest=smoothstep(.22,.73,furrow+.27*fiber);
    float split=1.-smoothstep(.14,.34,furrow+.19*fiber);
    vec3 wood=mix(vec3(.024,.009,.006),vec3(.28,.138,.052),crest);
    wood*=.72+.49*mottling+.68*fiber+.74*grain;
    float moss=smoothstep(.17,.47,washLow+.28*mottling+.09*grain);
    coat=mix(wood,vec3(.064,.089,.023)+.084*dye,moss)*(.74+1.16*hideMain);
    coat*=(1.-.76*split)*(1.-.68*socketShade);
    height=.0057*crest+.002*fiber+.0007*grain-.0029*split;
    coatRough=.89-.17*crest;
  `
}
const WILD_CATCH = {
  lava:`outgoingLight+=vec3(1.86,.22+.31*glow,.014)*glow*glow;`,
  specter:`outgoingLight+=vec3(.27,.95,1.15)*(.12*ebb+1.32*softRim);diffuseColor.a=clamp(.36+.47*ebb+.19*softRim,.21,.97);`,
  ice:`outgoingLight+=vec3(.43,.75,.92)*(.13*crack+.55*softRim);`,
  plume:`outgoingLight+=vec3(.01,.27,.31)*softRim;`,
  rock:`outgoingLight+=vec3(.36,.084,.01)*groove*smoothstep(.16,.48,washLow+.17*grit)*(1.-claw);`,
  crystal:`outgoingLight+=vec3(.044,.42,.47)*(.48*softRim+.29*edge*facet+.08*facet*facet)*(1.-claw);`,
  roots:''
}

export function hideMaterial({ lids = false } = {}) {
  const colours = { hideMain: { value: new T.Color() }, hideCover: { value: new T.Color() }, hideBelly: { value: new T.Color() } }
  const sockets = { socketA: { value: new T.Vector4(0, 10, 0, .01) }, socketB: { value: new T.Vector4(0, 10, 0, .01) } }
  const trainEnd = { value: -.64 }
  const m = new T.MeshStandardMaterial({ roughness: .66, side: T.DoubleSide })
  let finish = 'scales', spirit = ''
  m.customProgramCacheKey = () => 'creature-hide-' + finish + spirit + (lids && spirit === 'alien' ? '-lid' : '')
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, colours, sockets)
    s.vertexShader = 'attribute vec3 extra; varying vec3 vRest, vHide; varying float vFront;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vHide = extra; vFront = normal.z;')
    const fur = finish === 'fur', original = finish === 'scales'
    const ghost = spirit === 'ghost', zombie = spirit === 'zombie'
    const alien = spirit === 'alien', burrow = spirit === 'burrow'
    if (alien && lids) {
      Object.assign(s.uniforms, {
        leftCentre: { value: eyeBounds[0].centre }, leftSize: { value: eyeBounds[0].radius },
        rightCentre: { value: eyeBounds[1].centre }, rightSize: { value: eyeBounds[1].radius }
      })
      s.vertexShader = 'uniform vec3 leftCentre, rightCentre, leftSize, rightSize;\n' +
        s.vertexShader.replace('vRest = position;', ALMOND + 'vRest = transformed;')
    }
    if (ghost) {
      s.uniforms.trainEnd = trainEnd
      s.fragmentShader = 'uniform float trainEnd;\n' + s.fragmentShader
    }
    const share = original ? '1.' : spirit ? '.71 * mantle' : fur ? '.36 * mantle' : '.32 * mantle'
    const paint = WILD_SURFACE[finish] ? COLOUR + WILD_SURFACE[finish] + DETAILS : COLOUR + 'float plateShare = ' + share + ';\n' + PLATES + (original ? '' : fur ? FUR : SMOOTH)
      + (ghost ? MIST : zombie ? PARCHMENT : alien ? CELADON : burrow ? BEDROCK : '') + DETAILS
    const light = LIGHT + (WILD_CATCH[finish] || '') + (original ? '' : fur ? SHEEN : GLOSS)
      + (ghost ? GHOST_LIGHT : zombie ? DEAD_LIGHT : alien && !lids ? STAR_LIGHT : burrow ? MINERAL_LIGHT : '')
    s.fragmentShader = 'uniform vec4 socketA, socketB;\n' + PARS + s.fragmentShader
      .replace('#include <map_fragment>', paint)
      .replace('#include <normal_fragment_maps>', (ghost ? 'vec3 ghostNormal = normal;\n' : '') + BUMP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(coatRough, .28, .96);')
      .replace('#include <opaque_fragment>', light + '#include <opaque_fragment>')
  }
  m.setHide = (list, kind = 'scales', species) => {
    Object.keys(colours).forEach((k, i) => colours[k].value.set(list[i]))
    const next = Object.hasOwn(WILD_SURFACE,kind) ? kind : kind === 'fur' ? (lids ? 'smooth' : 'fur') : kind === 'smooth' ? 'smooth' : 'scales'
    const fx = appearance(species)
    if (finish !== next || spirit !== fx) {
      finish = next; spirit = fx
      // Depth still hides the face behind the skull. Draw the translucent
      // surface once; otherwise both sides of a fold double its opacity.
      m.transparent = (fx === 'ghost'||next==='specter') && !lids
      m.forceSinglePass = m.transparent
      m.needsUpdate = true
    }
  }
  // eyeballs() concatenates two identical grids. Their bounds survive
  // looking to the side, asymmetric eye sizes and a change of head.
  m.setSockets = (points, surface) => {
    if (surface?.length && spirit === 'ghost') {
      let low = 0
      for (let i = 1; i < surface.length; i += 3) low = Math.min(low, surface[i])
      trainEnd.value = Math.min(-.22, low * .93)
    }
    if (!points?.length || points.length % 6) return
    const n = points.length / 2
    for (const [j, socket] of [sockets.socketA, sockets.socketB].entries()) {
      let x = Infinity, y = Infinity, z = Infinity, X = -Infinity, Y = -Infinity, Z = -Infinity
      for (let i = j * n; i < (j + 1) * n; i += 3) {
        x = Math.min(x, points[i]); y = Math.min(y, points[i + 1]); z = Math.min(z, points[i + 2])
        X = Math.max(X, points[i]); Y = Math.max(Y, points[i + 1]); Z = Math.max(Z, points[i + 2])
      }
      socket.value.set((x + X) * .5, (y + Y) * .5, (z + Z) * .5, Math.max(.001, (X - x + Y - y + Z - z) / 6))
      if (!lids) {
        eyeBounds[j].centre.set(socket.value.x, socket.value.y, socket.value.z)
        eyeBounds[j].radius.set(Math.max(.001, (X-x)/2), Math.max(.001, (Y-y)/2), Math.max(.001, (Z-z)/2))
      }
    }
  }
  return m
}

/** Longitudinal grooves use the rest normal: they turn around the branch
 *  as it tapers. Growth marks cross them at much wider intervals. */
export function hornMaterial() {
  const m = new T.MeshStandardMaterial({ roughness: .49, side: T.DoubleSide })
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute float extra; varying vec3 vRest, vGrain; varying float vHorn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vHorn = extra; vGrain = normal;')
    s.fragmentShader = 'varying float vHorn; varying vec3 vGrain;\n' + PARS + s.fragmentShader
      .replace('#include <map_fragment>', `
        float horn = smoothstep(.1, .72, vHorn);
        float fine = 1. - smoothstep(.06, .46, length(fwidth(vGrain)));
        float stripe = noise3(vGrain * 7.5 + vRest * 26.);
        float streak = (noise3(vGrain * 16. + vRest * 52.) - .5) * fine;
        float band = noise3(vRest * vec3(44., 153., 63.) + .4 * stripe) - .5;
        float ridge = smoothstep(.2, .77, stripe + .51 * streak);
        float height = (.00088 * ridge + .0004 * band + .0003 * streak) * fine * horn;
        vec3 ivory = vec3(.5, .36, .2) * (.89 + .26 * band + .19 * stripe);
        vec3 keratin = mix(vec3(.045, .026, .018), vec3(.195, .127, .08), ridge);
        keratin *= (.9 + .44 * streak + .49 * band) * (1. - .56 * smoothstep(.79, .97, vHorn));
        diffuseColor.rgb = mix(ivory, keratin, horn);`)
      .replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = .52 - .14 * ridge + .09 * band;')
      .replace('#include <opaque_fragment>', `
        float point = smoothstep(60., 240., curve) * horn;
        outgoingLight *= (1. - .58 * recess) * (.89 + .68 * point);
        outgoingLight += vec3(.044, .039, .032) * point * (.5 + .5 * ridge);
        #include <opaque_fragment>`)
  }
  return m
}

// Keep the location, movement, pupil outline and a trace of the chosen
// iris colour. Light is confined to the facing surface of each eye.
const GHOST_EYES = `
        float corona = (1. - smoothstep(.2, 1.1, radius)) * front;
        vec3 glow = vec3(.31, .83, 1.) + .2 * iris;
        outgoingLight = outgoingLight * .23 + glow * corona * (.56 + .52 * lidShadow);
        outgoingLight += vec3(.62, .75, .78) * (1. - smoothstep(.0, .62, radius)) * front;
        outgoingLight *= 1. - .34 * pupil;
`
const CLOUDY_EYES = `
        float layer = .5 + .5 * sin(5. * at.x + 4. * sin(6. * at.y + .7) + 8. * radius);
        vec3 haze = mix(vec3(.245, .297, .227), vec3(.52, .56, .47), layer * .29 + .41 * inIris);
        haze += .066 * iris + .04 * streak;
        float scatterLight = (1. - smoothstep(.4, 1.19, radius)) * (.26 + .74 * lidShadow);
        outgoingLight = mix(outgoingLight, haze * scatterLight * (1. - .34 * pupil), .74 * front);
`
const OBSIDIAN_EYES = `
        // Black extends across the sclera. The inner pupil retains its
        // own depth and the chosen size, even within a nearly black iris.
        float obsidian = 1. - smoothstep(.021, .052, max(iris.r, max(iris.g, iris.b)));
        vec3 eyeReflection = reflect(-normalize(vViewPosition), normalize(normal));
        float horizon = smoothstep(-.03,.09,eyeReflection.y) * (1. - smoothstep(.09,.64,eyeReflection.y));
        float panel = smoothstep(.76,.97,dot(eyeReflection,normalize(vec3(-.57,.52,.74))))
                    * (1. - smoothstep(.038,.11,abs(eyeReflection.x + .57)));
        float glassEdge = pow(1. - clamp(dot(normalize(vViewPosition),normalize(normal)),0.,1.), 3.);
        vec3 glass = vec3(.0022,.004,.0065) + vec3(.004,.01,.014) * inIris * darkRim;
        glass *= 1. - .88 * pupil;
        outgoingLight = mix(outgoingLight, glass + outgoingLight * .16, obsidian);
        outgoingLight += vec3(.34,.68,.82) * (.056 * horizon + .38 * panel + .15 * glassEdge)
                       * (.42 + .58 * lidShadow);
`
const MINER_EYES = `
        float embers = inIris * (1. - pupil) * darkRim * (.75 + streak);
        outgoingLight *= mix(.46, 1.07, inIris);
        outgoingLight += iris * vec3(.49,.63,.28) * embers * (.45 + .55 * lidShadow);
`

/** Shadowed upper iris, copper fibres, dark limbal ring and a small
 *  corneal reflection. Keep all three pupil shapes and the iris controls. */
export function eyeMaterial() {
  const u = { iris: { value: new T.Color() }, kind: { value: 0 } }
  const m = new T.MeshStandardMaterial({ roughness: .315 })
  let spirit = ''
  m.customProgramCacheKey = () => 'creature-eye-' + spirit
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = 'attribute vec4 extra; varying vec4 vEye;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEye = extra;')
    s.fragmentShader = 'uniform vec3 iris; uniform int kind; varying vec4 vEye;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 at = vEye.xy;
        float front = step(0., vEye.z), radius = length(at), soft = .65 * fwidth(radius) + .004;
        const float IRIS = ${spirit === 'burrow' ? '.61' : '.7'};
        float inIris = (1. - smoothstep(IRIS - soft, IRIS + soft, radius)) * front;
        float r = radius / IRIS;
        float spin = atan(at.y, at.x + 1.e-6);
        float resolve = 1. - smoothstep(.055, .19, length(fwidth(at)));
        float streak = resolve * (.14 * sin(spin * 31. + 3. * sin(spin * 9.) + r * 3.)
                     + .12 * sin(spin * 63. + 1.8 * sin(spin * 17.) - r * 4.));
        float lidShadow = 1. - .79 * smoothstep(-.26, .54, at.y + .29 * at.x * at.x);
        float darkRim = 1. - .86 * smoothstep(.72, .97, r);
        vec3 colour = iris * (.39 + .55 * smoothstep(.12, .76, r) + streak) * darkRim;
        colour *= mix(vec3(.58, .37, .26), vec3(1.1, .98, .9), smoothstep(.21, .68, r));
        float P = vEye.w * IRIS;
        vec2 hole = kind == 0 ? vec2(.22 * P, min(.96 * IRIS, .96 * P + .1)) : kind == 1 ? vec2(min(.9 * IRIS, .46 * P)) : vec2(min(.94 * IRIS, .82 * P + .06), .26 * P);
        float d = length(at / hole);
        float edge = min(.58, .64 * fwidth(d)) + .012;
        float pupil = (1. - smoothstep(1. - edge, 1. + edge, d)) * inIris;
        colour *= .44 + .56 * smoothstep(.93, 1.32, d);
        vec3 sclera = mix(vec3(.031, .015, .011), vec3(.008, .005, .004), smoothstep(.7, 1.2, radius));
        diffuseColor.rgb = mix(mix(sclera, colour, inIris), vec3(.002, .001, .0011), pupil);`)
      .replace('#include <opaque_fragment>', `
        { vec3 n = normalize(normal);
          float glint = smoothstep(.993, .9995, dot(n, normalize(vec3(-.24, .27, .95))));
          float reflection = smoothstep(.91, .99, dot(n, normalize(vec3(-.32, .32, .92))));
          outgoingLight = outgoingLight * lidShadow + vec3(.61, .69, .83) * (glint + .052 * reflection); }
        ${spirit === 'ghost' ? GHOST_EYES : spirit === 'zombie' ? CLOUDY_EYES : spirit === 'alien' ? OBSIDIAN_EYES : spirit === 'burrow' ? MINER_EYES : ''}
        #include <opaque_fragment>`)
  }
  m.setEyes = (colour, k, species) => {
    const next = appearance(species)
    if (spirit !== next) { spirit = next; m.needsUpdate = true }
    u.iris.value.set(colour)
    // The amber picker is a swatch; the iris is darker copper in depth.
    if (u.iris.value.getHex() === 0xd9961e) u.iris.value.set(0xc37632)
    u.kind.value = k
  }
  return m
}

// Grain follows the bind surface. A single height attribute shades mineral
// tips separately from the base without any textures or extra render pass.
export function growthMaterial(kind) {
  const gem=kind==='crystal', stone=kind==='rock'
  const m=new T.MeshStandardMaterial({roughness:gem?.23:stone?.78:.88,metalness:gem?.25:.04,flatShading:gem||stone})
  const grain=`
    float strata=noise3(vRest*vec3(12.,24.,10.));
    float grain=noise3(vRest*74.+1.4*strata)-.5;
    float speck=(noise3(vRest*226.)-.5)*(1.-smoothstep(.003,.013,length(fwidth(vRest))));
    float tip=clamp(vGrowth,0.,1.);
  `
  const paint=gem?`
    float cloud=smoothstep(.32,.72,strata+.21*grain);
    float band=sin(36.*vGrowth+3.*strata);
    vec3 gemTint=mix(vec3(.006,.023,.044),vec3(.02,.31,.35),smoothstep(.03,.72,tip));
    diffuseColor.rgb=mix(gemTint,vec3(.49,.92,.86),smoothstep(.74,1.,tip)*(.81+.18*cloud));
    diffuseColor.rgb*=.74+.48*cloud+.075*band;
    float height=.00010*grain;
  `:stone?`
    float vein=1.-smoothstep(.009,.07,abs(strata+.21*grain-.59));
    vec3 rockTint=mix(vec3(.036,.038,.048),vec3(.22,.191,.144),strata+.43*grain);
    diffuseColor.rgb=(rockTint+.062*vein)*(.24+.77*smoothstep(.02,.82,tip))*(.93+.94*grain+.8*speck);
    float height=.0037*grain+.0011*speck-.0012*vein;
  `:`
    float fiber=noise3(vRest*vec3(133.,32.,95.)+strata)-.5;
    diffuseColor.rgb=mix(vec3(.033,.017,.011),vec3(.25,.127,.058),strata+.38*grain)*(.81+.65*fiber+.34*speck);
    float height=.0016*fiber+.0006*grain;
  `
  m.customProgramCacheKey=()=>'growth-'+kind
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute float extra; varying vec3 vRest; varying float vGrowth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRest=position;vGrowth=extra;')
    s.fragmentShader='varying float vGrowth;\n'+PARS+s.fragmentShader
      .replace('#include <map_fragment>',grain+paint)
      .replace('#include <normal_fragment_maps>',BUMP)
      .replace('#include <opaque_fragment>',(gem?`
        float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
        outgoingLight+=vec3(.03,.36,.4)*tip*(rim+.3*tip*tip);
      `:'')+'\n#include <opaque_fragment>')
  }
  return m
}
