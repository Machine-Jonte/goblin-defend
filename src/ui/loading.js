// The black screen with the ember, over everything until what is behind it has been
// drawn. Its markup and looks are in index.html, there before any script is.
const COVER_MS = 220, REVEAL_MS = 700;
const nextFrame = () => new Promise(requestAnimationFrame);
export class LoadingScreen {
  constructor(el) {
    this.el = el;
    // Whether nothing shows through: only then may the scene behind it change.
    this.covered = !el.hidden;
    this.turn = 0;
  }
  // What it is waiting for, once that takes a moment.
  waitFor(text) {
    const note = this.el.querySelector(".slow"), usual = note.textContent;
    const say = (words, delay) => { note.textContent = words; note.style.animationDelay = delay; };
    const timer = setTimeout(say, 1500, text, "0s");
    return () => { clearTimeout(timer); say(usual, ""); };
  }
  async cover() {
    const turn = ++this.turn, from = this.el.hidden ? 0 : getComputedStyle(this.el).opacity;
    this.el.hidden = false;
    this.el.style.pointerEvents = "";
    await this.fade(from, 1, COVER_MS);
    if (turn === this.turn) this.covered = true;
  }
  // Call it once the scene has been drawn.
  async reveal() {
    if (this.el.hidden) return;
    const turn = ++this.turn;
    this.el.classList.remove("over"); // it came to life after all
    // The picture is made in a worker: give the page the frame to take it over in.
    await nextFrame(); await nextFrame();
    if (turn !== this.turn) return;
    this.covered = false;
    this.el.style.pointerEvents = "none";
    await this.fade(getComputedStyle(this.el).opacity, 0, REVEAL_MS);
    if (turn === this.turn) this.el.hidden = true;
  }
  fail(error) {
    if (!this.el.hidden && this.el.classList.contains("over")) return;
    this.turn++;
    this.fading?.cancel();
    this.el.hidden = false;
    this.el.style.opacity = 1;
    this.el.style.pointerEvents = "";
    this.el.querySelector(".why").textContent = error?.message || String(error);
    this.el.classList.add("over");
  }
  fade(from, to, duration) {
    this.fading?.cancel();
    this.el.style.opacity = to;
    this.fading = this.el.animate({ opacity: [from, to] }, { duration, easing: "ease-in-out" });
    return this.fading.finished.catch(() => {}); // cancelled: another turn has begun
  }
}
