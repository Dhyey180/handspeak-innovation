// All frames and keypoints stay in the browser. One detector and one network per tab.
const requestJSON=async(path,body)=>{
 const res=await fetch('/api/'+path,body===undefined?{}:{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}})
 if(!res.headers.get('Content-Type')?.includes('json'))throw Error('The local server is unavailable. Restart HandSpeak.')
 const json=await res.json()
 if(!res.ok)throw Error(json.error||'Request failed.')
 return json
}
function script(src){
 return new Promise((resolve,reject)=>{
 const s=document.createElement('script')
 s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Resource unavailable. Check camera setup.'))
 document.head.appendChild(s)
 })
}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
let predictor,tracker,cvLoad,visionJob
async function createCNN(shapes){
 if(!window.tf)await script('/vendor/tf.min.js')
 await tf.ready()
 const response=await fetch('/api/weights')
 if(!response.ok)throw Error('The original Keras model could not be read.')
 const floats=new Float32Array(await response.arrayBuffer())
 const net=tf.sequential()
 for(const n of [32,32,16,16]){
   net.add(tf.layers.conv2d({filters:n,kernelSize:3,activation:'relu',...(net.layers.length?{}:{inputShape:[400,400,3]})}))
   net.add(tf.layers.maxPooling2d({poolSize:[2,2],strides:[2,2]}))
 }
 net.add(tf.layers.flatten())
 for(const n of [128,96,64,8])net.add(tf.layers.dense({units:n,activation:n===8?'softmax':'relu'}))
 let idx=0
 const weights=shapes.map(s=>{const count=s.reduce((a,b)=>a*b,1);const result=tf.tensor(floats.subarray(idx,idx+count),s);idx+=count;return result})
 if(idx!==floats.length)throw Error('Wrong model length')
 net.setWeights(weights);tf.dispose(weights)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=400
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 function pixels(points){
   const p=normalize(points)
   if(window.cv?.Mat && window.cv?.line){
     const m=new cv.Mat(400,400,cv.CV_8UC3,new cv.Scalar(255,255,255))
     try{
       const pts=p.map(v=>new cv.Point(v.x,v.y))
       for(const edge of edges)for(let j=1;j<edge.length;j++)cv.line(m,pts[edge[j-1]],pts[edge[j]],new cv.Scalar(0,255,0),3)
       for(const pt of pts)cv.circle(m,pt,2,new cv.Scalar(0,0,255),1)
       return tf.tensor3d(new Uint8Array(m.data),[400,400,3],'float32')
     }finally{m.delete()}
   }
   ctx.fillStyle='#fff';ctx.fillRect(0,0,400,400);draw(ctx,p,'network')
   return tf.browser.fromPixels(canvas).toFloat()
 }
 return async points=>{
   const out=tf.tidy(()=>net.predict(pixels(points).expandDims(0)))
   try{return Array.from(await out.data())}finally{out.dispose()}
 }
}
async function initVision(config,message){
 if(tracker && predictor)return
 if(visionJob)return visionJob
 visionJob=(async()=>{
   let s=await requestJSON('status')
   if(!s.vision&&!s.loading){await requestJSON('retry',{});await pause(300);s=await requestJSON('status')}
   for(let i=0;!s.vision && s.loading && i<100;i++){
     message('Preparing the hand tracker · '+Object.values(s.files).filter(v=>v==='ready').length+' / 5 files')
     await pause(700);s=await requestJSON('status')
   }
   if(!s.vision)throw Error('Connect to the internet once to set up the hand tracker, then retry. You can also use Personal signs offline.')
   if(!cvLoad)cvLoad=(async()=>{
     for(let i=0;!s.opencv&&s.loading&&i<40;i++){await pause(800);s=await requestJSON('status')}
     if(s.opencv)await script('/vision/opencv.js')
   })().catch(()=>{cvLoad=null})
   message('Loading the HandSpeak model…')
   if(!predictor)predictor=await createCNN(config.shapes)
   if(!tracker){
     const mp=await import('/vision/vision_bundle.mjs')
     tracker=await mp.HandLandmarker.createFromOptions({wasmLoaderPath:'/vision/vision_wasm_internal.js',wasmBinaryPath:'/vision/vision_wasm_internal.wasm'},
      {baseOptions:{modelAssetPath:'/vision/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.48,minHandPresenceConfidence:.48,minTrackingConfidence:.5})
   }
 })()
 try{await visionJob}finally{visionJob=null}
}
// Optional offline template classifier. Store a normalized foreground mask, never an image.
class Personal {
 constructor(){
   this.buf=document.createElement('canvas');this.buf.width=this.buf.height=80
   this.ctx=this.buf.getContext('2d',{willReadFrequently:true})
   this.bg=null;this.features=null
   this.examples=readLocal('hs-shapes',[])
 }
 capture(){this.bg=this.raw?.slice()||null;this.features=null}
 teach(label){
   if(!this.features||!label.trim())return false
   this.examples=[...this.examples,{vector:this.features,label:label.trim().slice(0,26)}].slice(-100)
   saveLocal('hs-shapes',this.examples);return true
 }
 reset(){this.examples=[];saveLocal('hs-shapes',[])}
 classify(frame,c){
   const size=Math.round(Math.min(frame.videoWidth,frame.videoHeight)*.76)
   const x=(frame.videoWidth-size)/2,y=(frame.videoHeight-size)/2
   c.strokeStyle='#83ffe1';c.lineWidth=3;c.strokeRect(x,y,size,size)
   this.ctx.drawImage(frame,x,y,size,size,0,0,80,80)
   const raw=this.raw=this.ctx.getImageData(0,0,80,80).data
   const empty=tip=>{this.features=null;return {label:'',tip}}
   if(!this.bg)return empty('Keep the box empty, then select Set background.')
   let n=0,l=80,t=80,r=0,b=0;const mask=[]
   for(let i=0;i<6400;i++){
     const pos=i*4
     if([0,1,2].reduce((s,k)=>s+Math.abs(this.bg[pos+k]-raw[pos+k]),0)<114)continue
     const u=i%80,v=Math.floor(i/80)
     n++;l=Math.min(u,l);t=Math.min(v,t);r=Math.max(r,u);b=Math.max(b,v);mask.push([u,v])
   }
   if(n<230 || n>4750 || r-l<8 || b-t<12)return empty('Place one hand in the box. Keep the background still.')
   const vec=new Array(256).fill(0),scale=Math.max(r-l+1,b-t+1)/16
   for(const [u,v] of mask){
      const col=Math.floor(8+(u-(r+l)/2)/scale),row=Math.floor(8+(v-(t+b)/2)/scale)
      vec[row*16+col]+=1/(scale*scale)
   }
   this.features=vec.map(x=>+Math.min(1,x).toFixed(2))
   const ranks=this.examples.map(e=>({label:e.label,d:e.vector.reduce((s,val,i)=>s+Math.abs(val-this.features[i]),0)/256})).sort((a,b)=>a.d-b.d)
   const best=ranks[0],other=ranks.find(e=>e.label!==best?.label)
   if(!best)return {label:'',tip:'Name this pose and select Teach to save it.'}
   if(best.d>.135||other&&other.d-best.d<.014)return {label:'',tip:'No clear match. Recreate a saved pose or teach it again.'}
   return {label:best.label,tip:'Matched your saved pose.'}
 }
}
async function runCamera(video,canvas,config,mode,personal,notify,stop,streamFn){
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Open the localhost link from START.bat in Chrome or Edge.')
 if(mode!=='Personal signs')await initVision(config,tip=>notify({tip}))
 if(stop())return
 const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false})
 if(stop()){stream.getTracks().forEach(t=>t.stop());return}
 streamFn(stream);video.srcObject=stream;await video.play()
 const w=canvas.width=video.videoWidth,h=canvas.height=video.videoHeight
 const ctx=canvas.getContext('2d'), gate=new Hold()
 const memory=[];let last=-1,lastCNN=-1e5,cnn=[],lastPose=null,job=false,epoch=0
 let lastTip=0
 while(!stop()){
   if(!stream.active)throw Error('Camera disconnected. Start it again.')
   if(last===video.currentTime || document.hidden){await pause(90);continue}
   last=video.currentTime;const now=performance.now()
   ctx.clearRect(0,0,w,h)
   let result
   if(mode==='Personal signs')result=personal.classify(video,ctx)
   else{
     const res=tracker.detectForVideo(video,now)
     if(res.landmarks.length){
       const pts=res.landmarks[0].map(v=>({x:v.x*w,y:v.y*h,z:v.z*w}))
       draw(ctx,pts)
       const size=Math.max(distance(pts[0],pts[9]),distance(pts[5],pts[17]))
       if(size<45 || pts.some(v=>v.x<3 || v.y<3 || v.x>w-3 || v.y>h-3)){
         result={label:'',tip:size<45?'Move your hand closer.':'Move your whole hand into the frame.'}
       }else{
         memory.push({t:now,pts});while(memory[0].t<now-960)memory.shift()
         if(mode==='Letters'&&!job && now-lastCNN>450){
           lastCNN=now;job=true;const key=epoch
           predictor(pts).then(scores=>{if(epoch===key){cnn=scores;lastPose=normalize(pts)}}).catch(()=>{cnn=[];lastPose=null}).finally(()=>job=false)
         }
         const fresh=lastPose && normalize(pts).every((v,i)=>distance(v,lastPose[i])<44)
         result=inspect(pts,fresh?cnn:[],mode,memory.map(h=>h.pts))
         result.tip=result.label?'Hold steady to confirm.':'Show a supported sign facing the camera.'
         if(result.ambiguous && !result.support)result.tip='Similar fist shapes are hard to distinguish. Check the letter.'
       }
     }else{memory.length=0;epoch++;lastPose=null;result={label:'',tip:'Bring one hand into view.'}}
   }
   const event=gate.tick(result.label,now)
   if(now-lastTip>90 || event.accept){notify({...result,...event,live:true});lastTip=now}
   await pause(55)
 }
}
async function cloudRecord(onDone,onError){
 const stream=await navigator.mediaDevices.getUserMedia({audio:true})
 let ac,src,node,timer,stopped=false
 try{
   ac=new AudioContext({sampleRate:16000})
   await ac.resume()
   src=ac.createMediaStreamSource(stream);node=ac.createScriptProcessor(4096,1,1)
   const pieces=[]
   node.onaudioprocess=e=>{
     const input=e.inputBuffer.getChannelData(0)
     const pcm=Int16Array.from(input,x=>clamp(x,-1,1)*32767)
     pieces.push(String.fromCharCode(...new Uint8Array(pcm.buffer)))
   }
   src.connect(node);node.connect(ac.destination)
   const finish=async(cancel=false)=>{
     if(stopped)return;stopped=true;clearTimeout(timer)
     stream.getTracks().forEach(t=>t.stop());node.disconnect();src.disconnect();await ac.close()
     if(cancel)return
     try{onDone((await requestJSON('speech',{audio:btoa(pieces.join(''))})).text)}
     catch(e){onError(e.message)}
   }
   timer=setTimeout(()=>finish(),15000);return finish
 }catch(e){stream.getTracks().forEach(t=>t.stop());if(ac)ac.close();throw e}
}

