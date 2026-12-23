export function initialQuality(device = globalThis.navigator || {}, coarse = globalThis.matchMedia?.("(pointer: coarse)")?.matches) {
  const phone = coarse || /Android|iPhone|iPad|AppFold\/.*CFNetwork/i.test(device.userAgent || "") || device.maxTouchPoints > 1;
  if (!phone) return "high";
  return device.deviceMemory && device.deviceMemory <= 4 || device.hardwareConcurrency && device.hardwareConcurrency <= 4 ? "low" : "medium";
}
export const qualityRatio = (quality, ratio) => Math.min(ratio || 1, quality === "high" ? 2 : quality === "medium" ? 1.5 : 1);
export const shadowSize = quality => quality === "high" ? 2048 : quality === "medium" ? 1024 : 512;

export class QualityMonitor {
  constructor() { this.samples = 0; this.long = 0; this.started = 0; }
  sample(ms, now, quality) {
    if (!this.started) this.started = now;
    this.samples++;
    if (ms > 28) this.long++;
    if (now - this.started < 5000 || this.samples < 90) return quality;
    const downgrade = this.long / this.samples > .15;
    this.samples = this.long = 0;
    this.started = now;
    return downgrade ? quality === "high" ? "medium" : "low" : quality;
  }
}
