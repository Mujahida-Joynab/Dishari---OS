export async function ocr(form){
 const image=form.querySelector('input[type=file]').files[0],out=form.querySelector('output')
 if(!image||image.size>5000000||!['image/jpeg','image/png'].includes(image.type))throw Error('Select a PNG or JPEG up to 5 MB.')
 const bitmap=await createImageBitmap(image)
 if(bitmap.width*bitmap.height>16000000)throw Error('Crop the photo first.')
 bitmap.close()
 out.textContent='OCR…'
 if(!window.Tesseract)await new Promise((ok,no)=>{
  const tag=document.createElement('script');tag.src='/ocr/tesseract.min.js';tag.onload=ok;tag.onerror=()=>no(Error('OCR load failed'));document.head.append(tag)
 })
 const root=location.origin+'/ocr/'
 let w
 try{
  w=await Tesseract.createWorker(['ben','eng'],1,{workerPath:root+'worker.min.js',workerBlobURL:false,corePath:root+'tesseract-core-lstm.wasm.js',langPath:root,logger:m=>out.textContent=m.status+' '+Math.round(m.progress*100)+'%'})
  const {data}=await w.recognize(image)
  form.elements.question.value=data.text.slice(0,900)
  form.elements.question.dispatchEvent(new Event('input',{bubbles:true}))
  out.textContent='লেখা যাচাই করো · Check the text before sending (900 characters max).'
 }finally{if(w)await w.terminate()}
}
export async function movie(form){
 const text=form.elements.question.value.trim()
 if(!text||!window.MediaRecorder||!MediaRecorder.isTypeSupported('video/webm'))throw Error('Enter text and use a WebM-capable browser.')
 const area=form.querySelector('#video'),c=document.createElement('canvas'),ctx=c.getContext('2d')
 c.width=960;c.height=540;area.replaceChildren(c)
 await document.fonts.ready
 ctx.font='34px Trail, sans-serif'
 let lines=[],line=''
 for(const word of text.split(/\s+/)){
  if(ctx.measureText(word).width>840)throw Error('Shorten long words.')
  if(ctx.measureText(line+' '+word).width>840){lines.push(line);line=''}
  line=(line+' '+word).trim()
 }
 lines.push(line)
 const stream=c.captureStream(10),r=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[]
 r.ondataavailable=e=>chunks.push(e.data)
 r.onstop=()=>{
  stream.getTracks().forEach(t=>t.stop())
  const video=document.createElement('video'),a=document.createElement('a')
  video.controls=true;a.href=video.src=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}))
  a.download='Dishari.webm';a.textContent='Download WebM';area.replaceChildren(video,a)
 }
 r.start()
 for(let i=0;i<lines.length;i+=5){
  ctx.fillStyle='#10392e';ctx.fillRect(0,0,960,540)
  ctx.fillStyle='#f5ba6f';ctx.fillText('দিশারী   /   '+(1+i/5)+' · '+Math.ceil(lines.length/5),60,85)
  ctx.fillStyle='#fff';lines.slice(i,i+5).forEach((l,j)=>ctx.fillText(l,60,172+j*62))
  await new Promise(ok=>setTimeout(ok,4500))
 }
 r.stop()
}
