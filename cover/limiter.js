// 미리보기 소리도 저장할 때와 같은 리미터를 지나가게 함
import { Limiter } from "./core.mjs";
registerProcessor("cover-limiter", class extends AudioWorkletProcessor {
  constructor() { super(); this.m = new Limiter(sampleRate); }
  process(inp, out) { const i = inp[0], o = out[0]; if (i && i.length) { o[0].set(i[0]); o[1].set(i[1] || i[0]); } this.m.process(o[0], o[1]); return true; }
});
