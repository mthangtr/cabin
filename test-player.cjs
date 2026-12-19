const vm=require('node:vm'),assert=require('node:assert/strict')
const ui={querySelector:()=>({setAttribute(){},addEventListener(){}}),querySelectorAll:()=>[{}, {value:10},{value:100}]}
const ctx=vm.createContext({performance,document:{createElement:()=>({style:{},addEventListener:()=>{},attachShadow:()=>ui}),querySelector:()=>null},
 chrome:{runtime:{id:'test'},storage:{local:{get:()=>new Promise(()=>{})}}},assert})
vm.runInContext(require('fs').readFileSync('extension/player.js','utf8')+`
enabled=true;video={volume:.8,readyState:4,currentTime:2,playbackRate:1}
const clip={readyState:4,duration:6,paused:true,currentTime:0,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}}
rows=[{start:1,end:5}]
clips.set(0,clip)
tick()
assert.equal(clip.currentTime,1.5)
assert.equal(clip.playbackRate,1.5)
assert.equal(video.volume,.08)
// A small decoder delay must not cause a hard seek across spoken audio.
clip.currentTime=1.25
tick()
assert.equal(clip.currentTime,1.25)
assert(clip.playbackRate>1.5&&clip.playbackRate<=1.69)
assert.equal(stats.peak,250)
video.paused=true
tick()
assert.equal(video.volume,.8)
assert(clip.paused)
video.paused=false
video.currentTime=4
tick()
assert.equal(clip.currentTime,4.5)
video.pause=()=>video.paused=true
video.play=()=>{video.paused=false;return Promise.resolve()}
clip.readyState=0
tick()
assert(video.paused&&held)
clip.readyState=4
tick()
assert(!video.paused&&!held)
video.currentTime=.8
tick()
assert.equal(video.volume,0)
video.paused=true
tick()
assert(!held)
toggle(false)
assert.equal(video.volume,.8)
assert(clip.paused)
`,ctx)
