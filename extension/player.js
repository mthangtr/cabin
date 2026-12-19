const menuCSS=`button,select{font:inherit;color:inherit;cursor:pointer;border:0;background:transparent}
#entry{display:grid;place-items:center;width:100%;height:100%;color:#fff;position:relative;padding:0}
#entry svg{width:24px;height:24px;filter:drop-shadow(0 1px 2px #0005)}
#entry.on:after{content:"";position:absolute;top:calc(50% + 11px);width:20px;height:3px;background:#f03;border-radius:2px}
#entry.loading svg{animation:pulse 1s infinite alternate}
@keyframes pulse{to{opacity:.45}}
section{position:fixed;inset:auto;margin:0;border:0;max-height:70vh;overflow:auto;text-align:left;font:500 14px Roboto,Arial,sans-serif;background:rgba(28,28,28,.96);color:white;border-radius:12px;padding:8px 0;box-shadow:0 4px 24px #0004;width:min(312px,95vw);color-scheme:dark}
label,#power{display:flex;align-items:center;justify-content:space-between;padding:0 16px;height:44px;box-sizing:border-box;width:100%;cursor:pointer}
label:hover,#power:hover{background:#ffffff1a}
#power:after{content:"";width:36px;height:20px;border-radius:16px;background:radial-gradient(circle at 10px,#fff 7px,transparent 8px),#666}
#power[aria-checked=true]:after{background:radial-gradient(circle at 26px,#fff 7px,transparent 8px),#f03}
small{display:block;padding:0 16px 10px;color:#ccc;font-size:12px;border-bottom:1px solid #ffffff24}
select{text-align:right;max-width:60%;font-size:13px}
input{margin:0;accent-color:#f03}input[type=range]{width:52%;height:4px}
`
const host=document.createElement('div')
host.style.cssText='display:inline-flex;align-items:center;height:100%;vertical-align:top;pointer-events:auto'
const ui=host.attachShadow({mode:'closed'})
host.className='ytp-button'
ui.innerHTML=`<style>${menuCSS}</style>
<button id="entry" popovertarget="panel" aria-label="Cabin · Thuyết minh tiếng Việt" title="Thuyết minh tiếng Việt">
<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M5 8h2.5l2.4 6 2.3-6h2.5l-3.5 8H8.6zM16 8h2.4v8H16z"/></svg>
</button><section popover id="panel"><button role="switch" aria-checked="false" id="power">Thuyết minh tiếng Việt</button><small>Cabin</small>
<label>Tự động bật <select><option value="manual">Tắt</option><option value="all">Mọi video</option><option value="channel">Theo kênh</option></select></label>
<label>Bật cho kênh này <input type="checkbox"></label>
<label>Giọng đọc <select id="speaker"><option value="mai_anh">Mai Anh</option><option value="ngoc_huyen">Ngọc Huyền</option><option value="linh">Linh · macOS</option></select></label>
<label>Âm gốc <input type="range" min="0" max="100" value="10"></label>
<label>Tiếng Việt <input type="range" min="0" max="100" value="100"></label></section>`
const [remember,original,voice]=ui.querySelectorAll('input')
const speaker=ui.querySelector('#speaker')
speaker.onchange=()=>{
  chrome.storage.local.set({speaker:speaker.value})
  if(enabled)toggle(true)
}
const button=ui.querySelector('#power'),statusBox=ui.querySelector('small'),mode=ui.querySelector('select')
let id='',channel='',video,rows=[],enabled=false,epoch=0,current,base=null,clips=new Map()
const entry=ui.querySelector('#entry'),panel=ui.querySelector('#panel')
entry.onclick=()=>{
  const box=host.getBoundingClientRect()
  if(enabled)report()
  panel.style.right=Math.max(8,innerWidth-box.right)+'px'
  panel.style.bottom=Math.max(8,innerHeight-box.top+12)+'px'
}
for(const type of ['click','mousedown','dblclick'])host.addEventListener(type,e=>e.stopPropagation())
panel.addEventListener('keydown',e=>{
  if(e.key!=='Escape')e.stopPropagation()
})
panel.addEventListener('toggle',()=>{
  if(!panel.matches(':popover-open')&&ui.activeElement===entry)entry.blur()
})
const pending=new Set(),failed=new Set()
let held=false,events,focusIndex=-1
function status(s){
  s=s||'Cabin'
  if(statusBox.textContent!==s)statusBox.textContent=s
  const label=enabled?'on'+(held?' loading':''):''
  if(entry.className!==label)entry.className=label
  const title=enabled&&panel.matches?.(':popover-open')?statusBox.title:s==='Cabin'?'Thuyết minh tiếng Việt':s
  if(entry.title!==title)entry.title=title
}
function newStats(){
  return {starts:0,holds:0,cuts:0,peak:0,started:null,origin:0}
}
let stats=newStats()
function report(){
  const elapsed=stats.started===null?0:(performance.now()-stats.started)/1000
  statusBox.title=stats.starts+' câu · '+stats.holds+' lần chờ · '+stats.cuts+
    ' câu ngắt · lệch tối đa '+stats.peak+' ms · '+(video.currentTime-stats.origin).toFixed(1)+' s video / '+elapsed.toFixed(1)+' s'
}
function hold(){
  if(!video.paused){
    if(stats.starts&&!held)stats.holds++
    held=true
    video.pause()
  }
  silence()
}
function resume(){
  if(!held)return
  held=false
  video.play().catch(()=>status('Nhấn phát để tiếp tục'))
}
function fail(message){
  toggle(false)
  status(message)
}
function silence(){
  current?.pause()
  current=null
  if(base!==null)video.volume=base
  base=null
}
function toggle(on){
  stats=newStats()
  const token=++epoch
  silence()
  rows=[]
  clips.clear()
  pending.clear()
  failed.clear()
  enabled=on
  button.setAttribute('aria-checked',String(on))
  status(on?'Đang lấy phụ đề…':'')
  if(!on){resume();return}
  tick()
  chrome.runtime.sendMessage('/transcript/'+id).then(({data,error})=>{
    if(token!==epoch)return
    if(!data?.length){toggle(false);status(error||'Không có phụ đề Anh');return}
    rows=data
    tick()
  }).catch(()=>{if(token===epoch)fail('Lỗi kết nối')})
}
button.onclick=()=>toggle(!enabled)
mode.onchange=()=>{chrome.storage.local.set({mode:mode.value});auto()}
remember.onchange=()=>{
  chrome.storage.local.set({[channel]:remember.checked,mode:'channel'})
  mode.value='channel'
  auto()
}
function auto(){toggle(mode.value==='all'||mode.value==='channel'&&remember.checked)}
async function prepare(i){
  const token=epoch
  pending.add(i)
  try{
    const {data,error}=await chrome.runtime.sendMessage('/speech/'+id+'/'+i+'?voice='+speaker.value)
    if(token!==epoch)return
    if(error){if(i===focusIndex)fail(error);else failed.add(i);return}
    const audio=new Audio('data:audio/wav;base64,'+data)
    audio.onerror=()=>{if(token===epoch&&clips.get(i)===audio)fail('Lỗi audio')}
    clips.set(i,audio)
  }catch{
    if(token===epoch&&i===focusIndex)fail('Lỗi kết nối')
    else if(token===epoch)failed.add(i)
  }finally{if(token===epoch)pending.delete(i)}
}
// A cue ending is not evidence that the speaker stopped. Release the
// original track only inside a long break, with smooth ramps on both sides.
function mixOriginal(t,previousEnd,nextStart){
  if(video.paused&&!held){silence();return}
  const gap=nextStart-previousEnd
  const release=gap<=4?0:Math.min(1,Math.max(0,Math.min(
    (t-previousEnd-.8)/1.2,(nextStart-t-.45)/.75
  )))
  if(release===1){
    if(base!==null)video.volume=base
    base=null
    return
  }
  if(base===null)base=video.volume
  const floor=original.value/100
  const smooth=release*release*(3-2*release)
  const target=base*original.value/100+base*(1-floor)*smooth
  if(Math.abs(video.volume-target)>.0001)video.volume=Math.min(1,target)
}
function tick(){
  if(!enabled)return
  if(!chrome.runtime.id){toggle(false);return}
  if(video.ended||document.querySelector('#movie_player.ad-showing')){silence();resume();return}
  if(!rows.length){hold();status('Đang lấy phụ đề…');return}
  const t=video.currentTime
  const i=rows.findIndex(r=>r.end>t)
  if(i<0){
    current?.pause()
    current=null
    mixOriginal(t,rows.at(-1).end,Infinity)
    resume()
    return
  }
  focusIndex=i
  // Keep recent audio for replay. A seek can jump ahead of a pending prefetch.
  if(clips.size>30){
    for(const k of clips.keys())if(k<i-8||k>i+14)clips.delete(k)
  }
  if(!video.seeking&&!clips.has(i)&&!pending.has(i)&&pending.size<2)prepare(i)
  if(!pending.size&&!video.seeking&&clips.has(i)){
    const horizon=video.paused&&!held?22:Math.max(45,55*video.playbackRate)
    for(let k=i+1;k<Math.min(rows.length,i+14)&&rows[k].start<t+horizon;k++){
      if(!clips.has(k)&&!failed.has(k)){prepare(k);break}
    }
  }
  const a=clips.get(i),r=rows[i]
  const near=t>=r.start-.45
  const ready=a?.readyState>=3&&a.duration>0
  if((near||held)&&!ready){hold();status('Đang dịch…');return}
  if(current!==a&&current){
    if(!video.seeking&&!current.ended&&current.duration-current.currentTime>.03)stats.cuts++
    current.pause()
    current=null
  }
  mixOriginal(t,rows[i-1]?.end??-Infinity,r.start)
  if(!video.seeking)resume()
  status(ready?'Tiếng Việt · '+(speaker.selectedOptions?.[0]?.textContent||''):'Đang dịch…')
  if(!ready||video.paused||video.seeking||video.readyState<3||t<r.start){
    current?.pause()
    return
  }
  const speed=Math.max(1,a.duration/(r.end-r.start))
  const entering=current!==a
  const pos=(t-r.start)*speed
  if(a.ended&&pos>a.duration-.3)return
  if(entering){
    if(stats.started===null){stats.started=performance.now();stats.origin=t}
    stats.starts++
    report()
  }
  current=a
  a.volume=base*voice.value/100
  a.muted=video.muted
  // Correct normal decoder latency gently instead of skipping a syllable.
  const drift=pos-a.currentTime
  if(!entering&&!a.paused)stats.peak=Math.max(stats.peak,Math.round(Math.abs(drift)*1000))
  if((entering||a.paused)&&Math.abs(drift)>.12||Math.abs(drift)>.55)a.currentTime=pos
  const adjustment=Math.abs(drift)>.065&&!entering?Math.max(-.08,Math.min(.12,drift*.65)):0
  const rate=Math.min(4,speed*video.playbackRate*(1+adjustment))
  if(a.playbackRate!==rate)a.playbackRate=rate
  if(a.paused)a.play().catch(err=>{if(current===a&&err.name!=='AbortError'){fail('Bấm Bật để thử lại')}})

}
function scan(){
  const next=location.pathname==='/watch'?new URL(location.href).searchParams.get('v'):null
  const player=document.querySelector('#movie_player video')
  if(next!==id||player!==video){
    events?.abort()
    held=false
    toggle(false)
    id=next;video=player;channel=''
    host.remove()
    if(!id||!video)return
    events=new AbortController()
    for(const name of ['play','pause','seeking','seeked','waiting','playing','ended'])
      video.addEventListener(name,tick,{signal:events.signal})
    remember.disabled=true
    remember.checked=false
    if(mode.value==='all')auto()
  }
  if(!id||!video)return
  const settings=document.querySelector('#movie_player .ytp-right-controls .ytp-settings-button')
  if(settings&&host.parentNode!==settings.parentNode)settings.before(host)
  if(channel)return
  const flex=document.querySelector('ytd-watch-flexy')
  if(flex?.getAttribute('video-id')!==id)return
  const key=flex.querySelector('#owner #channel-name a[href]')?.pathname
  if(!key)return
  channel=key
  chrome.storage.local.get(key).then(p=>{
    if(channel!==key)return
    remember.disabled=false
    remember.checked=!!p[key]
    if(mode.value==='channel'&&remember.checked&&!enabled)auto()
  })
}
chrome.storage.local.get(['mode','speaker']).then(p=>{
  speaker.value=p.speaker||'ngoc_huyen'
  mode.value=p.mode||'manual'
  scan()
  setInterval(scan,400)
  setInterval(tick,40)
})
