chrome.runtime.onMessage.addListener((path,sender,reply)=>{
  if(!/^\/(transcript\/[\w-]{11}|speech\/[\w-]{11}\/\d+\?voice=(mai_anh|ngoc_huyen|linh))$/.test(path)) return
  fetch('http://127.0.0.1:8765'+path).then(async r=>{
    if(!r.ok) throw Error(r.status===422?'Không lấy được phụ đề Anh':'Lỗi xử lý '+r.status)
    reply({data:await r.json()})
  }).catch(e=>reply({error:e.message==='Failed to fetch'?'Hãy mở Cabin.command':e.message}))
  return true
})
