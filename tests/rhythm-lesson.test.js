const fs = require("fs"), assert = require("assert"), vm = require("vm");
const html = fs.readFileSync(__dirname + "/../teacher/rhythm.html", "utf8");
const page = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const scripts = [...html.matchAll(/<script>([^]*?)<\/script>/g)].map(x => x[1]);
new vm.Script(scripts.join("\n"));
const scope = {};
vm.runInNewContext(scripts[0].split("const $ =")[0], scope);
const {findBeat, makeGrid, intervals, scheduleGaps, estimate} = scope;
const g = makeGrid({meter:"4/4", bpm:120, offset:.25}, 14);
const z = intervals(g, [{bar:4,beat:1,size:1,scale:"bar"}, {bar:6,beat:2,size:2,scale:"beat"}]);
assert.strictEqual(z[0].a.t,6.25);
assert.strictEqual(z[0].b.t,8.25);
assert.strictEqual(z[1].b.t,11.75);
assert.strictEqual(findBeat(g.flat, .2), -1);
assert.strictEqual(g.flat[findBeat(g.flat, 8.25)].bar, 5);
assert.strictEqual(intervals(g,[{bar:7,beat:1,size:2,scale:"bar"}]).length,0);
const events = [];
scheduleGaps({setValueAtTime:(v,t)=>events.push([v,t]), linearRampToValueAtTime:(v,t)=>events.push([v,t])},z,7,100);
assert.deepStrictEqual(events.slice(1,4), [[0,100],[0,101.25],[1,101.254]]);
assert.strictEqual(makeGrid({meter:"3/4",bpm:60,offset:0},12).bars[1][0].t,3);
assert.strictEqual(makeGrid({meter:"6/8",bpm:60,offset:0},12).bars[1][0].t,2);
assert.strictEqual(makeGrid({meter:"4/4",bpm:100,bars:[[0,.4,.8,1.2],[1.6,2],[2.5,3,3.7,4.5]]},6).bars[2][0].t,2.5);
assert.throws(()=>makeGrid({bars:[[0,.5,.5]],meter:"4/4"},10));
const data = new Float32Array(16000*16), buf={sampleRate:16000,duration:16,getChannelData:()=>data};
assert.strictEqual(estimate(buf),null);
for(let k=0;k<32;k++)data[k*8000]=k%4?.5:1;
assert.strictEqual(estimate(buf).bpm,120);
for(const bpm of [60,72,84,96,105,128,135,144]){
  const x = new Float32Array(16000*35);
  for(let k=0;k<100;k++)x[Math.round((.38+k*60/bpm)*16000)]=k%4?.55:1;
  const result=estimate({sampleRate:16000,duration:35,getChannelData:()=>x});
  assert.ok(Math.abs(result.bpm-bpm)<.1 && Math.abs(result.offset-.38)<.01, bpm + " BPM");
}
assert.ok(page.includes('id="rhythmOpen"') && page.includes('openRhythmLesson(x)') && page.includes('frame.src = "./rhythm.html"'));
assert.ok(!/localStorage|indexedDB|XMLHttpRequest|fetch\(|sendBeacon/.test(html));
const messages=[];
let Recorder;
vm.runInNewContext(html.split('id="pcmCode">')[1].split("</script>")[0],{
  currentFrame:0,registerProcessor:(name,r)=>Recorder=r,
  AudioWorkletProcessor:class {constructor(){this.port={postMessage:m=>messages.push(m)};}}
});
const rec=new Recorder({processorOptions:{start:20,end:110}});
rec.process([[new Float32Array(128).fill(.3)], [new Float32Array(128).fill(.5)]]);
assert.strictEqual(messages[0].data.length,90);
assert.ok(Math.abs(messages[0].data[0]-.464)<.001);
assert.ok(messages[1].done);
console.log("rhythm-lesson OK");

// A cancelled Back must not trigger Brand's automatic skip of unchanged parent DOM.
let JSDOM;
try { ({JSDOM}=require("jsdom")); } catch { console.log("rhythm back: jsdom 없음"); }
if (JSDOM) (async()=>{
  const dom=new JSDOM("<!doctype html><body></body>",{url:"https://example.test/teacher/",runScripts:"outside-only",pretendToBeVisual:true});
  const w=dom.window;
  try {
    w.eval(fs.readFileSync(__dirname+"/../brand.js","utf8"));
    w.pauseOthers=()=>{};
    w.eval(page.slice(page.indexOf("function openRhythmLesson("),page.indexOf("// (11/05 사용자) 선생님도 발성")));
    w.openRhythmLesson();
    const frame=w.document.getElementById("rhythmLesson");
    let prompts=0, close, exited=0;
    frame.contentWindow.rhythmLesson={attach:f=>{close=f;},canLeave:()=>++prompts>2,shutdown:()=>exited++};
    frame.onload();
    for(const n of [1,2]){
      w.history.back();
      await new Promise(resolve=>setTimeout(resolve,410));
      assert.strictEqual(prompts,n);
      assert.ok(frame.isConnected);
    }
    close();
    assert.strictEqual(exited,1);
    assert.ok(!frame.isConnected);
    console.log("rhythm back OK");
  }finally{w.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
