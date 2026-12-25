// The sound settings, the same in the match's menu and on the menu screens.
const LEVELS = { volume: "Volume", effects: "Effects", music: "Music" };

export const SOUND_CSS = `
.sound-settings { margin:0; padding:2px 6px; color:var(--paper-ink); font-size:14px; font-weight:800; line-height:18px; text-shadow:none; }
.sound-settings legend { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
.sound-settings .sound-on { position:relative; display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:44px; font-family:var(--title); font-weight:400; font-size:19px; cursor:pointer; }
.sound-settings .sound-on input { position:absolute; inset:0; margin:0; opacity:0; cursor:pointer; }
.sound-settings .sound-on input:checked ~ .switch .on, .sound-settings .sound-on input:not(:checked) ~ .switch .off { color:var(--cream); background:linear-gradient(#9cbd61,#6f9440 35%); text-shadow:0 1px 0 #0008; }
.sound-settings .sound-on input:not(:checked) ~ .switch .off { background:linear-gradient(#db5b58,#b9333d 35%); }
.sound-settings .sound-on input:focus-visible ~ .switch { outline:2px solid var(--paper-ink); outline-offset:2px; }
.sound-settings .sound-volume-label { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.sound-settings output { min-width:4ch; text-align:right; font-variant-numeric:tabular-nums; }
`;

// id: what the ids of its inputs start with, as both copies are on the page.
export const soundSettings = id => `<fieldset class="sound-settings paper"><legend>Sound</legend><label class="sound-on"><input id="${id}-on" type="checkbox">Sound<span class="switch" aria-hidden="true"><b class="on">On</b><b class="off">Off</b></span></label>${Object.entries(LEVELS).map(([part, name]) => `<div class="sound-volume-label"><label for="${id}-${part}">${name}</label><output id="${id}-${part}-value" for="${id}-${part}"></output></div><input id="${id}-${part}" data-part="${part}" class="sound-level rope" type="range" min="0" max="100" step="1">`).join("")}</fieldset>`;

// details: the menu they are in. The other copy may have changed them since it was last open.
export function bindSoundSettings(details, sound) {
  const on = details.querySelector(".sound-on input"), levels = details.querySelectorAll(".sound-level");
  const refresh = () => {
    on.checked = !sound.muted;
    for (const input of levels) {
      const value = sound[input.dataset.part];
      input.value = String(value);
      details.querySelector(`#${input.id}-value`).value = `${value}%`;
      input.setAttribute("aria-valuetext", `${value}%`);
    }
  };
  refresh();
  details.addEventListener("toggle", refresh);
  on.onchange = () => {
    sound.setMuted(!on.checked);
    refresh();
  };
  for (const input of levels) input.oninput = () => {
    sound.setLevel(input.dataset.part, Number(input.value));
    refresh();
  };
}
