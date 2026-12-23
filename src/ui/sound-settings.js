// The sound settings, the same in the match's menu and on the menu screens.
const LEVELS = { volume: "Volume", effects: "Effects", music: "Music" };

export const SOUND_CSS = `
.sound-settings { margin:8px 0 4px; padding:8px; border:0; border-top:1px solid #c6a363; color:#fff1ce; font-size:13px; line-height:18px; }
.sound-settings legend { padding:0 4px; font-weight:900; }
.sound-settings .sound-mute { display:flex; align-items:center; gap:8px; min-height:44px; cursor:pointer; }
.sound-settings .sound-mute input { width:20px !important; height:20px; margin:0; padding:0 !important; flex:none !important; accent-color:var(--gold); }
.sound-settings .sound-volume-label { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.sound-settings output { min-width:4ch; text-align:right; font-variant-numeric:tabular-nums; }
.sound-settings .sound-level { display:block; width:100%; height:44px; margin:0 !important; accent-color:var(--gold); cursor:pointer; touch-action:pan-y; }
.sound-settings input:focus-visible { outline:2px solid #fff1ce; outline-offset:2px; }
`;

// id: what the ids of its inputs start with, as both copies are on the page.
export const soundSettings = id => `<fieldset class="sound-settings"><legend>Sound</legend><label class="sound-mute"><input id="${id}-muted" type="checkbox">Mute sounds</label>${Object.entries(LEVELS).map(([part, name]) => `<div class="sound-volume-label"><label for="${id}-${part}">${name}</label><output id="${id}-${part}-value" for="${id}-${part}"></output></div><input id="${id}-${part}" data-part="${part}" class="sound-level" type="range" min="0" max="100" step="1">`).join("")}</fieldset>`;

// details: the menu they are in. The other copy may have changed them since it was last open.
export function bindSoundSettings(details, sound) {
  const mute = details.querySelector(".sound-mute input"), levels = details.querySelectorAll(".sound-level");
  const refresh = () => {
    mute.checked = sound.muted;
    for (const input of levels) {
      const value = sound[input.dataset.part];
      input.value = String(value);
      details.querySelector(`#${input.id}-value`).value = `${value}%`;
      input.setAttribute("aria-valuetext", `${value}%`);
    }
  };
  refresh();
  details.addEventListener("toggle", refresh);
  mute.onchange = () => {
    sound.setMuted(mute.checked);
    refresh();
  };
  for (const input of levels) input.oninput = () => {
    sound.setLevel(input.dataset.part, Number(input.value));
    refresh();
  };
}
