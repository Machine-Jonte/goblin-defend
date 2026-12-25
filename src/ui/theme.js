// The look every panel shares: planks, rope, vines, paper and potions, all
// drawn here as SVG and laid round the elements with border-image.
import titleFont from "../vendor/lilita-one/font.js";
const INK = "#2b1722";
const uri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}")`;
const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, color, width, more = "") => path(d, "none", `stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}`);
const outlined = (d, fill, width = 2.5) => path(d, fill, `stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"`);

// A frame of four planks, cut in nine by border-image: only its middles
// stretch, so those hold nothing but grain that runs along them.
function frame() {
  const post = x => outlined(`M${x} 16H${x + 17}V104H${x}Z`, "#5e3b40") + path(`M${x + 2} 17h4v86h-4z`, "#7d524c") + line(`M${x + 10} 30V92M${x + 14} 36V70`, "#452a33", 1.5);
  const plank = (y, flip) => {
    const top = flip ? "M2 3L10 1L112 2L118 4L116 11L119 17L115 23L8 22L1 20L4 12Z" : "M4 2L112 1L117 3L119 10L116 14L118 21L9 23L2 21L4 15L1 9Z";
    return `<g transform="translate(0 ${y})">${outlined(top, "#6b4543")}${path("M6 4H114V8H7Z", "#8b5d52")}${line("M8 13H20M96 14H112M24 17.5H96M102 18H110", "#4b2e36", 1.6)}<circle cx="12" cy="13" r="2.4" fill="#c9a27a" stroke="${INK}" stroke-width="1.4"/><circle cx="108" cy="12" r="2.4" fill="#c9a27a" stroke="${INK}" stroke-width="1.4"/></g>`;
  };
  return uri(120, 120, post(4) + post(99) + plank(0, false) + plank(96, true));
}
// One plank with ragged ends, for titles; or the painted board of a banner.
const board = (face, light, dark) => uri(160, 48, outlined("M9 3L150 2L157 6L153 15L158 24L154 32L157 43L148 46L12 45L3 42L7 33L2 23L6 14L3 6Z", face, 3)
  + path("M10 6H150V11H11Z", light) + line("M12 20H26M134 26H149M30 38H130M12 33H20", dark, 1.8)
  + line("M146 5L142 13L145 19M14 44L18 37L16 32", dark, 1.6));
// A thick button. The slime sits in two corners, where nothing stretches.
function slab(face, light, dark, slime) {
  let s = outlined("M8 3L112 2L117 7L116 41L111 46L7 45L3 40L4 8Z", face, 3) + path("M9 5.5H111L114 9V13H6V9Z", light) + path("M6 36H114V40L110 43.5H9L6 40Z", dark);
  if (slime) s += outlined("M2 4Q3 1 9 1H31Q35 5 29 8Q25 9 24 14Q21 19 18 13Q16 9 13 13Q13 24 9 25Q4 25 4 16Z", "#8fb04c", 2.2) + line("M7 5H22", "#c6dc86", 2)
    + outlined("M118 45Q117 47 111 47H90Q85 44 91 41Q97 40 98 35Q101 31 104 36Q107 38 108 33Q110 26 114 28Q117 30 117 35Z", "#7b9d40", 2.2) + line("M97 44H109", "#c6dc86", 1.6);
  return uri(120, 48, s);
}
// A torn sheet.
const sheet = (face, light) => uri(120, 120, outlined("M5 4L17 6L31 3L90 4L104 2L116 5L114 18L117 32L115 90L117 104L113 116L99 113L88 117L33 115L20 117L4 115L6 101L3 88L5 31L2 17Z", face, 2.2)
  + path("M8 8L30 7L90 8L111 7L110 11L30 11L9 13Z", light) + line("M109 98L104 110M10 104L17 111", "#8a6350", 1.3));
const cross = uri(44, 44, outlined("M5 3L38 5L41 9L39 39L35 41L6 40L3 36L4 7Z", "#6b4543") + path("M7 6H37V10H7Z", "#8b5d52") + line("M8 34H18M27 36H36", "#4b2e36", 1.6)
  + line("M14 15L30 31M30 15L14 31", INK, 7.5) + line("M14 15L30 31M30 15L14 31", "#f3e0b5", 3.2));
const rope = uri(24, 10, `<rect y="1" width="24" height="8" fill="#c99a62" stroke="${INK}" stroke-width="1.6"/>` + line("M2 8L7 2M10 8L15 2M18 8L23 2", "#7e5638", 1.8));
const hanging = uri(10, 24, `<rect x="1.5" y="-2" width="7" height="28" fill="#c99a62" stroke="${INK}" stroke-width="1.6"/>` + line("M2.5 6L7.5 2M2.5 14L7.5 10M2.5 22L7.5 18", "#7e5638", 1.8));
export const potion = color => uri(44, 60, outlined("M17 16V27Q5 32 5 43Q6 57 22 57Q38 57 39 43Q39 32 27 27V16Z", "#b9cdb0") + path("M8 40Q15 36 22 40T36 40Q38 55 22 54.5Q7 54 8 40Z", color)
  + line("M10.5 42Q12 34 18 31", "#f4fbe6", 2.6) + `<circle cx="27" cy="46" r="2.4" fill="#fff8"/><circle cx="20" cy="49.5" r="1.6" fill="#fff8"/>`
  + outlined("M14 13H30V19H14Z", "#d9b98a", 2) + outlined("M15 3L28 2L30 13H15Z", "#a5764f", 2.2) + line("M19 6L20 10M25 5V9", "#6f4a38", 1.4));

// A stem along a curve, its leaves by turns on either side of it.
function vine(w, h, [a, b, c, d], leaves, berries = []) {
  const at = t => [0, 1].map(i => a[i] * (1 - t) ** 3 + 3 * b[i] * t * (1 - t) ** 2 + 3 * c[i] * t * t * (1 - t) + d[i] * t ** 3);
  const stem = `M${a}C${b} ${c} ${d}`;
  let s = line(stem, INK, 6) + line(stem, "#6d8a48", 3);
  for (let i = 0; i < leaves; i++) {
    const t = (i + .4) / leaves, [x, y] = at(t), [u, v] = at(Math.min(1, t + .02));
    const turn = Math.atan2(v - y, u - x) * 180 / Math.PI + (i % 2 ? 58 : -58), size = .82 + (i * 7 % 5) * .09;
    s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)}) scale(${size.toFixed(2)})">${outlined("M0 0C3 -8 13 -10 22 0C14 8 4 8 0 0Z", i % 3 ? "#8fae5a" : "#a3bf68", 2)}${path("M3 -1C6 -6 13 -7 19 -1Z", "#bcd483")}${line("M3 0H16", "#4e6b38", 1.3)}</g>`;
  }
  for (const [x, y, r] of berries) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#cf3a45" stroke="${INK}" stroke-width="2"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .28}" fill="#ffc9bd"/>`;
  return uri(w, h, s);
}
const VINE_TOP = vine(150, 110, [[146, 26], [100, 6], [26, 14], [22, 104]], 9, [[56, 34, 6], [66, 43, 6.5], [53, 47, 5.5]]);
const VINE_SIDE = vine(56, 170, [[34, 166], [4, 120], [52, 60], [24, 8]], 9, [[36, 132, 6], [28, 143, 6.5]]);

export const THEME_CSS = `
@font-face { font-family:"Lilita One"; src:url(${titleFont}) format("truetype"); font-display:block; }
:root { --gold:#ffd04d; --gold2:#c98a12; --ink:${INK}; --cream:#f7e6bd; --plum:#38222f; --plum2:#291823; --paper:#cfa67d; --paper-ink:#3a2028; --teal:#6f9a86;
  --title:"Lilita One", ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif;
  --plain:ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif;
  --frame:${frame()}; --plank:${board("#6b4543", "#8b5d52", "#4b2e36")}; --banner:${board("#7f9b4c", "#a3bd68", "#5a7338")};
  --red:${slab("#b9333d", "#db5b58", "#8b2430")}; --slime:${slab("#b9333d", "#db5b58", "#8b2430", true)}; --green:${slab("#6f9440", "#9cbd61", "#4f6f2f")}; --wood:${slab("#77504a", "#99695a", "#573840")}; --dark:${slab("#432a36", "#5c3d46", "#321e29")};
  --sheet:${sheet("#cfa67d", "#e4c49b")}; --sheet-red:${sheet("#cf8f72", "#e8b294")}; --cross:${cross}; --rope:${rope}; --hanging:${hanging}; --vine-top:${VINE_TOP}; --vine-side:${VINE_SIDE}; }
.wood-frame { border:16px solid transparent; border-image:var(--frame) 24 / 20px / 3px stretch; background:linear-gradient(var(--plum),var(--plum2)) padding-box; }
/* Titles: a plank nailed over the top of the frame, or a painted banner. */
.sign { margin:0; padding:2px 8px 4px; border:solid transparent; border-width:8px 22px; border-image:var(--plank) 12 24 fill / 10px 20px stretch; font-family:var(--title); font-weight:400; line-height:1.05; text-align:center; color:var(--cream); text-shadow:0 2px 0 var(--ink), 0 0 2px var(--ink); }
.sign.painted { border-image-source:var(--banner); }
.slab { font-family:var(--title); font-weight:400; letter-spacing:.02em; color:var(--cream); text-shadow:0 2px 0 #0007, 0 0 2px #0009; background:none; border:solid transparent; border-width:8px 14px; border-image:var(--wood) 14 36 fill / 14px 36px stretch; cursor:pointer; transition:transform .08s, filter .08s; }
.slab:hover:not([disabled]) { filter:brightness(1.09); }
.slab:active:not([disabled]) { transform:translateY(2px); filter:brightness(1.14); }
.slab[disabled] { filter:grayscale(.75) brightness(.72); cursor:default; }
.slab.red { border-image-source:var(--red); } .slab.slimy { border-image-source:var(--slime); } .slab.green { border-image-source:var(--green); }
.cross { flex:none; width:44px; height:44px; padding:0; border:0; background:var(--cross) center / 34px no-repeat; cursor:pointer; }
.cross:hover { filter:brightness(1.15); }
.slab:focus-visible, .cross:focus-visible { outline:3px solid var(--gold); outline-offset:1px; }
.paper { border:9px solid transparent; border-image:var(--sheet) 14 fill / 12px / 2px stretch; color:var(--paper-ink); }
.vine, .potion { position:absolute; pointer-events:none; background:center / contain no-repeat; }
.vine.top { width:112px; height:82px; background-image:var(--vine-top); }
.vine.side { width:42px; height:128px; background-image:var(--vine-side); }
.potion { width:34px; height:46px; }
.potion::before { content:""; position:absolute; left:50%; bottom:calc(100% - 7px); width:7px; height:var(--drop,20px); margin-left:-3px; background:var(--hanging) center top / 7px 17px repeat-y; z-index:-1; }
.potion.lime { background-image:${potion("#86bb3c")}; } .potion.blue { background-image:${potion("#3f9ac2")}; } .potion.amber { background-image:${potion("#e6972f")}; } .potion.rosy { background-image:${potion("#d8414f")}; }
/* A switch shows both words, and lights the one that holds. */
.switch { display:inline-flex; gap:0; padding:0 3px; border:solid transparent; border-width:4px 5px; border-image:var(--dark) 14 30 fill / 9px 16px stretch; }
.switch > * { min-width:44px; padding:5px 7px; font-family:var(--title); font-weight:400; font-size:15px; line-height:20px; text-align:center; color:#8a6a6c; background:none; border:0; border-radius:3px; cursor:pointer; }
.switch > .lit { color:var(--cream); background:linear-gradient(#9cbd61,#6f9440 35%); text-shadow:0 1px 0 #0008; }
.switch > .lit.off { background:linear-gradient(#db5b58,#b9333d 35%); }
/* A slider is a rope with a potion on it. */
input[type="range"].rope { -webkit-appearance:none; appearance:none; display:block; box-sizing:border-box; width:100%; height:44px; margin:0; padding:0; border:0; background:none; cursor:pointer; touch-action:pan-y; }
input[type="range"].rope::-webkit-slider-runnable-track { height:10px; border-radius:5px; background:var(--rope) left center / 24px 10px repeat-x; }
input[type="range"].rope::-moz-range-track { height:10px; border-radius:5px; background:var(--rope) left center / 24px 10px repeat-x; }
input[type="range"].rope::-webkit-slider-thumb { -webkit-appearance:none; width:28px; height:38px; margin-top:-17px; border:0; background:${potion("#86bb3c")} center / contain no-repeat; }
input[type="range"].rope::-moz-range-thumb { width:28px; height:38px; border:0; background:${potion("#86bb3c")} center / contain no-repeat; }
input[type="range"].rope:focus-visible { outline:2px solid var(--gold); outline-offset:-2px; border-radius:6px; }
`;
