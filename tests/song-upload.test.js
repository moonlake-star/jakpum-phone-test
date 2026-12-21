// (12/12 사용자 '곡서랍 곡 넣기에 파일 업로드로도') 📁 파일로 넣기 → 곡 폴더에 올리고 song.json upload 표시(윈드 서버가 그 파일을 나눔)
const fs = require("fs"), path = require("path"), assert = require("assert");
const H = require("./_teacher.js")();
assert.ok(H.includes('<input id="slF" type="file" multiple accept="audio/*,video/*'), "파일 고르기");
assert.ok(H.includes('await uploadFile(fid, "올린원곡." + ext, file,') && H.includes('upload: { id: up, name: file.name.slice(0, 120), size: file.size }, status: "queued"'), "올리고 upload로 표시");
assert.ok(H.includes('const big = files.filter(f => f.size > 300 * 1048576); if (big.length) return toast('), "크기 제한");
console.log("song-upload ok");
