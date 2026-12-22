// HandSpeak. Landmarks are in the original pixel coordinates of a single hand.
const edges=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const groups=['AEMNST','BDFIKRUVW','CO','GH','L','PQZ','X','YJ']
const chart={
 A:'Close your fist. Keep your thumb upright beside your index finger.',
 B:'Keep four fingers straight together with your thumb across your palm.',
 C:'Curve your fingers and thumb into an open C. Show the side of your hand.',
 D:'Point your index finger up. Touch the other fingertips to your thumb.',
 E:'Bend all four fingertips down above the folded thumb.',
 F:'Join your index fingertip and thumb. Extend the other three fingers.',
 G:'Point your index finger and thumb sideways, slightly apart.',
 H:'Extend the index and middle fingers together, pointing sideways.',
 I:'Lift only your little finger. Fold your thumb over the other fingers.',
 J:'Start with I. Trace a J in the air with your little finger.',
 K:'Raise the index and middle fingers apart. Place your thumb between them.',
 L:'Point up with your index finger and extend your thumb to the side.',
 M:'Fold three fingers over your thumb. Let the tip show beside the ring finger.',
 N:'Fold two fingers over your thumb. Let the tip show beside the middle finger.',
 O:'Curve your fingertips to meet your thumb. Show the opening from the side.',
 P:'Turn a K handshape downward. Keep the middle finger pointing down.',
 Q:'Turn a G handshape down with the thumb and index pointing down.',
 R:'Cross your index finger over the middle finger and fold the others.',
 S:'Make a fist. Place your thumb across the front of your fingers.',
 T:'Close your fist with the thumb between your index and middle fingers.',
 U:'Hold your index and middle fingers straight up and together.',
 V:'Raise the index and middle fingers apart. Tuck the thumb in.',
 W:'Lift and spread the index, middle and ring fingers. Hold your pinky down.',
 X:'Make a fist, then lift and hook your index finger.',
 Y:'Extend only your thumb and pinky. Keep the middle three folded.',
 Z:'Draw a Z with your index finger. Move across, diagonally down, then across.',
 0:'Curve all fingers to touch the thumb.',1:'Raise only the index finger.',2:'Extend the index and middle fingers in a V.',
 3:'Raise the thumb, index and middle fingers.',4:'Tuck in your thumb and lift four fingers.',5:'Open your hand and spread all five fingers.',
 6:'Touch the thumb to the pinky and extend the other fingers.',7:'Touch the thumb to the ring finger.',
 8:'Touch the thumb to the middle finger.',9:'Touch the thumb to the index finger.'
}
function inspect(points,cnn=[],mode='Letters',history=[]){
 const p=points, d=(i,j)=>distance(p[i],p[j]), palm=Math.max(1,d(0,9),d(5,17)), D=(i,j)=>d(i,j)/palm
 const sign=p[5].x<p[17].x?1:-1, x=i=>p[i].x*sign/palm, y=i=>p[i].y/palm
 const e=[8,12,16,20].map(i=>{
   const reach=d(i,i-3)/(d(i-3,i-2)+d(i-2,i-1)+d(i-1,i)+.0001)
   const ext=D(i,0)-D(i-2,0)
   return reach>.82 && ext>.08
 })
 const [a,b,c,f]=e, mask=e.map(Number).join('')
 const wide=D(4,5)>.62 && D(4,9)>.79, thumb=D(4,5)>.50 && D(4,9)>.69
 const side=Math.abs(x(8)-x(5))>Math.abs(y(8)-y(5))*1.18
 const indexDown=y(8)>y(5)+.25, spread=D(8,12)-D(6,10)>.125
 const top=cnn.length?cnn.indexOf(Math.max(...cnn)):-1
 const bucket=groups[top]||''
 const traced=(id,letter)=>{
   if(history.length<6)return false
   const seq=history.map(h=>h[id]), A=seq[0], Z=seq.at(-1)
   const thresh=palm*.29
   if(letter==='J'){
     const bottom=Math.max(...seq.map(v=>v.y))
     return bottom-A.y>thresh*1.3 && bottom-Z.y>thresh*.45 && Math.abs(A.x-Z.x)>thresh*.57
   }
   for(let i=1;i<seq.length-2;i++)for(let j=i+1;j<seq.length-1;j++){
     const B=seq[i],C=seq[j],q=Math.sign(B.x-A.x)
     if(Math.abs(B.x-A.x)>thresh && (B.x-C.x)*q>thresh*.7 && (Z.x-C.x)*q>thresh*.7 && C.y-B.y>thresh*.68 && Math.abs(A.y-B.y)<thresh && Math.abs(C.y-Z.y)<thresh)return true
   }
   return false
 }
 let label='',ambiguous=false
 if(mode==='Numbers'){
   if(mask==='1111')label=thumb?'5':'4'
   else if(mask==='1100')label=thumb?'3':'2'
   else if(mask==='1000')label='1'
   else if(mask==='0000' && D(4,8)<.40 && D(4,12)<.42 && (D(5,17)<.67 || D(4,9)>.38))label='0'
   else{
     const k=[20,16,12,8].findIndex(i=>D(i,4)<.36 && e.filter(Boolean).length>=2)
     if(k>=0)label=String(6+k)
   }
 }else if(mode==='Quick signs'){
   const moving=history.length>=5 && Math.max(...history.map(v=>v[8].x))-Math.min(...history.map(v=>v[8].x))>palm*.58
   if(mask==='1001'&&thumb)label='I love you'
   else if(mask==='1111'&&moving)label='Hello'
   else if(mask==='0000' && y(4)<Math.min(y(6),y(10),y(14),y(18))-.22)label='Thumbs up'
   else if(mask==='1100'&&spread)label='Peace'
 }else{
   switch(mask){
    case '1111': if(!wide)label='B';break
    case '1110':label='W';break
    case '0111':if(D(4,8)<.47)label='F';break
    case '0001':label=wide?'Y':traced(20,'J')?'J':'I';break
    case '1000':
     if(traced(8,'Z'))label='Z'
     else if(indexDown)label='Q'
     else if(side)label='G'
     else if(wide && Math.abs(x(4)-x(5))>.43)label='L'
     else label='D'
     break
    case '1100':
     if(y(12)>y(9)+.23)label='P'
     else if(side)label='H'
     else if(x(8)>x(12)+.025)label='R'
     else if(y(4)<y(9)-.05 && D(4,6)<.50 && spread)label='K'
     else label=spread?'V':'U'
     break
    case '0000': {
     if(y(4)<Math.min(y(6),y(10),y(14),y(18))-.42 && Math.abs(x(5)-x(17))<.32)break
     const gap=D(4,8), bent=y(6)<y(10)-.20 && y(8)<y(5)
     ambiguous=true
     if(bent && D(4,8)>.47 && (top===6 || y(6)<y(10)-.34))label='X'
     else if((top===2 || D(5,17)<.59) && D(4,12)<.32 && gap<.33)label='O'
     else if((top===2 || D(5,17)<.68) && gap>.39 && D(8,20)<.78)label='C'
     else if(x(4)<x(6)-.055 && y(4)<y(9)+.18)label='A'
     else if([8,12,16,20].every(i=>y(4)>y(i)+.005))label='E'
     else if(y(4)<y(14) && x(4)>x(14))label='M'
     else if(y(4)<y(14) && x(4)>x(10))label='N'
     else if(y(4)<y(14) && x(4)>x(6))label='T'
     else label='S'
     break
    }
   }
 }
 return {label,group:bucket,support:bucket.includes(label)&&!!label,ambiguous,mask}
}
class Hold {
 constructor(){this.clear()}
 clear(){this.current='';this.since=0;this.last='';this.count=0;this.missing=null}
 tick(label,t){
   if(!label){
     if(this.missing==null)this.missing=t
     if(t-this.missing>300){this.last='';this.current='';this.count=0}
     return {progress:0,accept:false}
   }
   this.missing=null
   if(label!==this.current){this.since=t;this.current=label;this.count=0}
   this.count++
   const move=['J','Z','Hello'].includes(label)
   const progress=move?1:Math.min(1,(t-this.since)/(label==='I'||label==='D'?1100:720),this.count/4)
   const accept=progress>=1 && this.last!==label
   if(accept)this.last=label
   return {progress,accept}
 }
}
function draw(context,p,style='live'){
 const net=style==='network'
 context.lineCap='round';context.lineJoin='round'
 context.lineWidth=net?4:3;context.strokeStyle=net?'#00ff00':'#72f5d4'
 for(const row of edges){
   context.beginPath()
   row.forEach((i,j)=>j?context.lineTo(p[i].x,p[i].y):context.moveTo(p[i].x,p[i].y))
   context.stroke()
 }
 context.fillStyle=net?'#0000ff':'#fff'
 for(let v of p){context.beginPath();context.arc(v.x,v.y,net?2:4,0,Math.PI*2);context.fill()}
}
function normalize(p){
 const bounds=axis=>{const a=p.map(v=>v[axis]);return [Math.min(...a),Math.max(...a)]}
 const [l,r]=bounds('x'),[t,b]=bounds('y'),k=200/Math.max(1,r-l,b-t)
 const dir=p[5].x<p[17].x?1:-1
 return p.map(v=>({x:Math.round(200+dir*k*(v.x-(l+r)/2)),y:Math.round(200+k*(v.y-(b+t)/2))}))
}
if(typeof module!=='undefined')module.exports={inspect,Hold,normalize,chart}

