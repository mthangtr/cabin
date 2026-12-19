const host=document.createElement('div')
host.style.cssText='display:inline-flex;align-items:center;height:100%;vertical-align:top;pointer-events:auto'
const ui=host.attachShadow({mode:'closed'})
ui.innerHTML=`<style>
#entry{background:transparent;color:white;font:600 14px system-ui;padding:0 8px;height:100%;text-shadow:0 1px 4px black}
#entry.on{color:#93ffda}
section{position:fixed;inset:auto;margin:0;border:1px solid #ffffff25;max-height:70vh;overflow:auto;text-align:left;font:14px system-ui;background:#142427;color:white;border-radius:16px;padding:10px;box-shadow:0 4px 24px #0004}
button,select{border:none;border-radius:9px;padding:8px;background:#acf4d5;color:#13332a;font-weight:bold;cursor:pointer}
summary{cursor:pointer;padding:6px}label,small{display:block;margin:10px 4px}input{vertical-align:middle;accent-color:#55cd98}
</style><button id="entry" popovertarget="panel">Cabin</button><section popover id="panel"><button id="power">Cabin · Bật</button> <small></small>
<select><option value="manual">Thủ công</option><option value="all">Tự bật mọi video có phụ đề Anh</option><option value="channel">Theo kênh</option></select>
<label><input type="checkbox"> Tự bật cho kênh này</label>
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
  panel.style.right=Math.max(8,innerWidth-box.right)+'px'
  panel.style.bottom=Math.max(8,innerHeight-box.top+12)+'px'
}
for(const type of ['click','keydown','mousedown','dblclick'])host.addEventListener(type,e=>e.stopPropagation())
const pending=new Set(),failed=new Set()
let held=false,events,focusIndex=-1
function status(s){
  if(statusBox.textContent!==s)statusBox.textContent=s
  const label=held?'Cabin …':enabled?'Cabin ✓':'Cabin'
  if(entry.textContent!==label)entry.textContent=label
  entry.title=s||'Cabin'
  entry.className=enabled?'on':''
}
function hold(){
  if(!video.paused){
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
  const token=++epoch
  silence()
  rows=[]
  clips.clear()
  pending.clear()
  failed.clear()
  enabled=on
  button.textContent=on?'Cabin · Tắt':'Cabin · Bật'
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
function tick(){
  if(!enabled)return
  if(!chrome.runtime.id){toggle(false);return}
  if(video.ended||document.querySelector('#movie_player.ad-showing')){silence();resume();return}
  if(!rows.length){hold();status('Đang lấy phụ đề…');return}
  const t=video.currentTime
  const i=rows.findIndex(r=>r.end>t)
  if(i<0){silence();resume();return}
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
  if(current!==a&&current){current.pause();current=null}
  if(!near||video.paused&&!held){silence()}
  else{
    if(base===null)base=video.volume
    // Keep the original track quiet across the gap before speech and after a short dub.
    const lead=t<r.start+.18
    const tail=a?.ended&&t-r.start>=a.duration-.3
    const target=lead||tail?0:base*original.value/100
    if(Math.abs(video.volume-target)>.001)video.volume=target
  }
  if(!video.seeking)resume()
  status(ready?'Tiếng Việt · '+(speaker.selectedOptions?.[0]?.textContent||''):'Đang dịch…')
  if(!ready||video.paused||video.seeking||video.readyState<3||t<r.start){
    current?.pause()
    return
  }
  const speed=Math.max(1,a.duration/(r.end-r.start))
  const pos=(t-r.start)*speed
  if(a.ended&&pos>a.duration-.3)return
  current=a
  a.volume=base*voice.value/100
  a.muted=video.muted
  a.playbackRate=Math.min(4,speed*video.playbackRate)
  if(Math.abs(a.currentTime-pos)>.22)a.currentTime=pos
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
