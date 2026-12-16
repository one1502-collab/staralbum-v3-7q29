'use strict'
const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false}),dialog=document.querySelector('dialog'),tabs=[...document.querySelectorAll('nav button')]
const {sin,cos,PI,random:r,sqrt,abs,min,max,hypot}=Math,T=PI*2,rand=()=>r()*2-1,cl=x=>max(0,min(1,x)),ease=x=>cl(x)**2*(3-2*cl(x))
let W,H,S,X,Y,dpr,mode=0,t=0,angle=0,drag=0,old=performance.now(),since=-4,flash=-4,turn=0
const weights=[1,0,0,0],prior=[1,0,0,0]
function resize(){
 W=innerWidth;H=innerHeight;dpr=min(devicePixelRatio,2,2200/max(W,H))
 canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)
 const short=H<=540,top=short?36:78,bot=short?65:152
 X=W/2;Y=(H+top-bot)/2;S=min(W*(W>920?.48:1.03),max(135,H-top-bot)*.98)
}
resize();onresize=resize
function sprite(n,paint){
 const img=document.createElement('canvas');img.width=img.height=n
 const c=img.getContext('2d');c.translate(n/2,n/2);c.scale(n/2,n/2);paint(c);return img
}
function glow(c,col){
 let g=c.createRadialGradient(0,0,0,0,0,1)
 for(const [p,a] of [[0,1],[.07,.8],[.19,.36],[.44,.13],[.7,.035],[1,0]])g.addColorStop(p,'rgba('+col+','+a+')')
 c.fillStyle=g;c.fillRect(-1,-1,2,2)
}
const gold=sprite(128,c=>glow(c,'255,181,68')),mist=sprite(256,c=>glow(c,'125,92,192'))
function spark(col){return sprite(128,c=>{
 glow(c,col);c.fillStyle='#fff4dc'
 for(let k=0;k<4;k++){c.rotate(PI/2);c.beginPath();c.moveTo(-.14,0);c.quadraticCurveTo(-.03,-.12,0,-.74);c.quadraticCurveTo(.03,-.12,.14,0);c.fill()}
})}
const lights=[spark('255,191,77'),spark('255,101,155'),spark('133,192,255')]
function stamp(im,x,y,size,alpha=1,rot=0){
 if(alpha<=.002||size<=0)return
 ctx.globalAlpha=cl(alpha)
 if(rot){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.drawImage(im,-size/2,-size/2,size,size);ctx.restore()}
 else ctx.drawImage(im,x-size/2,y-size/2,size,size)
}
function starPath(c,n,outer,inner){
 c.beginPath()
 for(let i=0;i<2*n;i++){let a=PI*i/n,l=i%2?inner:outer;c.lineTo(l*sin(a),-l*cos(a))}c.closePath()
}
const star=sprite(256,c=>{
 starPath(c,5,.86,.43);c.strokeStyle='#fff9cf';c.shadowColor='#ffda69';c.shadowBlur=18;c.lineWidth=.095;c.stroke();c.stroke();c.fillStyle='#ffe6ab79';c.fill()
})
const bow=sprite(160,c=>{
 for(let i=0;i<2;i++){
 c.scale(-1,1);let g=c.createLinearGradient(0,-.6,.2,.4)
 ;['#ff5565','#9f001e','#ed103c','#630015'].forEach((x,k)=>g.addColorStop(k/3,x));c.fillStyle=g
 c.beginPath();c.moveTo(0,0);c.lineTo(.24,.86);c.lineTo(.41,.58);c.lineTo(.75,.63);c.lineTo(.21,-.1);c.fill()
 c.beginPath();c.moveTo(0,-.08);c.bezierCurveTo(.91,-.9,1,-.59,.88,.15);c.quadraticCurveTo(.77,.39,0,0);c.fill()
 c.fillStyle='#690016';c.beginPath();c.ellipse(.52,.052,.36,.095,.12,0,T);c.fill()
 }
 c.fillStyle='#d30b37';c.fillRect(-.17,-.18,.34,.33)
})
const gift=sprite(100,c=>{
 c.fillStyle='#af0428';c.fillRect(-.7,-.46,1.4,1.25);c.fillStyle='#ed1535';c.fillRect(-.8,-.52,1.6,.35)
 c.fillStyle='#ffdc67';c.fillRect(-.13,-.53,.26,1.32);c.strokeStyle='#ffdc67';c.lineWidth=.085
 for(let i of [-1,1]){c.beginPath();c.ellipse(.24*i,-.66,.27,.12,-i*.45,0,T);c.stroke()}
})
function bauble(color){return sprite(72,c=>{
 let g=c.createRadialGradient(-.32,-.45,.01,0,0,.9)
 ;['#ffffec',color,'#4c0818',color].forEach((v,i)=>g.addColorStop([0,.29,.86,1][i],v))
 c.fillStyle=g;c.beginPath();c.arc(0,0,.9,0,T);c.fill()
})}
const dec=[bow,gift,bauble('#f01b35'),bauble('#ffc455')]
const pineTips=Array.from({length:12},(_,i)=>sprite(144,c=>{
 const greens=[['#043627','#115133','#0e422e'],['#0b5e3c','#24794f','#398655'],['#146042','#36875c','#5da870']][i%3]
 c.lineCap='round';c.strokeStyle='#73603b';c.lineWidth=.023;c.beginPath();c.moveTo(-.91,0);c.quadraticCurveTo(0,.15,.88,-.12);c.stroke()
 for(let j=0;j<70;j++)for(let side of [-1,1]){
  let u=j/70,x=-.93+1.7*u,y=.26*u-.38*u*u,h=(.34+r()*.22)*(1-u**3*.87)
  c.strokeStyle=greens[Math.floor(3*r())];c.lineWidth=.013+.012*r();c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.19,y+side*h*.29,x+h*.81,y+side*h*.71-.085);c.stroke()
 }
}))
const bell=sprite(96,c=>{
 c.scale(.023,.023)
 function paintBell(){

  c.fillStyle='#daa249';c.beginPath();c.arc(0,30,9,0,T);c.fill()
  let g=c.createLinearGradient(-30,0,30,0)
  ;['#b27332','#ffe49c','#fffadd','#e5b456','#965817'].forEach((x,i)=>g.addColorStop(i/4,x))
  c.fillStyle=g;c.beginPath();c.moveTo(-34,28);c.bezierCurveTo(-13,8,-31,-32,0,-32);c.bezierCurveTo(31,-32,13,8,34,28);c.fill()
  c.fillRect(-35,27,70,5);c.strokeStyle='#ffe09b';c.lineWidth=4;c.beginPath();c.arc(0,-36,5,0,T);c.stroke()
 }
 paintBell()
})
const berries=sprite(110,c=>{for(let [x,y] of [[-.34,-.12],[.3,-.29],[.09,.36]])c.drawImage(dec[2],x-.43,y-.43,.86,.86)})
const branches=Array.from({length:680},(_,i)=>{
 const a=i*2.399963,d=r()*T,k=sqrt(r()),radius=.282+.059*cos(d)*k+.011*sin(9*a)
 return {a,radius,z:.057*sin(d)*k,tilt:.69*cos(d)+rand()*.38,len:.084+r()*.066,id:Math.floor(4*r())*3+min(2,Math.floor((1+sin(d)*k)*1.5)),v:r()*T}
})
function pose(){
 let age=t-since,u=mode===2?ease((age-.09)/.88):1
 let yaw=(1-u)*1.86+.28*sin(angle*1.9)+.74*sin(drag),pitch=.13*sin(angle*2.4+.3)
 return {cy:cos(yaw),sy:sin(yaw),cp:cos(pitch),sp:sin(pitch),roll:.054*sin(angle*2.8),scale:1+.016*sin(2*t)-.15*(1-u),float:.015*sin(1.52*t)}
}
let poseNow
function projectRing(a,rad,z){
 const {cy,sy,cp,sp,roll,scale,float}=poseNow
 let x=rad*sin(a+roll),y=-rad*cos(a+roll),depth=z*cy-x*sy,zz=depth*cp+y*sp,k=S*scale/(1-.63*zz)
 return [X+k*(x*cy+z*sy),Y+k*(y*cp-depth*sp+float),zz,k]
}
function wreath(){
 const opacity=weights[2];if(opacity<.001)return
 const list=[],age=t-since
 for(const o of branches){
  let wave=sin(o.v+t*1.9+o.a),e=mode===2?1-ease((age-.12-o.id*.017)/.52):1-opacity
  let a=o.a+e*.43,rad=o.radius+wave*.006+e*.14*cos(o.v),z=o.z+e*.09*sin(o.v)
  let [x,y,d,k]=projectRing(a,rad,z)
  let tilt=o.tilt+wave*.11
  let [x1,y1]=projectRing(a+.13*cos(tilt),rad+.04*sin(tilt),z+.008*sin(o.v))
  list.push([d,pineTips[o.id],x,y,k*o.len*(.72+.28*abs(poseNow.cy)),opacity*(1-.68*e),Math.atan2(y1-y,x1-x)])
 }
 for(let i=0;i<29;i++){
  let a=.36+i*(T-.72)/28+.045*sin(34*i),k=i%8,im=k===2?bell:k===5?gift:k===7?bow:berries
  let [x,y,z,size]=projectRing(a,.271+.021*sin(i*16),.07)
  let sway=sin(t*2.4+i)*.12+.18*sin(12*i)
  list.push([z,im,x,y+size*.005*sin(i+t*2),size*(im===bow?.078:im===berries?.048:.06),opacity*smooth(1),sway])
 }
 list.sort((a,b)=>a[0]-b[0])
 for(const [,im,x,y,l,alpha,rot] of list)stamp(im,x,y,l,alpha,rot)
 for(let i=0;i<48;i++){
  const [x,y]=projectRing(i*2.4,.284+.04*sin(i*5),.071)
  stamp(lights[0],x,y,S*.049,opacity*(.54+.46*sin(i+t*2.5))**4)
 }
 let [x,y,z,k]=projectRing(0,.324,.088)
 stamp(bow,x,y,k*.206,opacity*smooth(.82),poseNow.roll+.05*sin(t*2))
 function smooth(l){return mode===2?ease((age-.27)/(.55*l)):1}
}
const veil=document.createElement('canvas');veil.width=420;veil.height=245
const vc=veil.getContext('2d')
let skyTick=-1
function aurora(f,light){
 if(t-skyTick>.045||skyTick<0){
  skyTick=t;vc.clearRect(0,0,420,245);vc.globalCompositeOperation='lighter'
  for(let j=0;j<2;j++){
   let a=t*.24+j*4,g=vc.createLinearGradient(0,-124,0,14)
   for(const [s,v] of [[0,0],[.45,.23],[.8,.68],[.89,1],[1,0]])g.addColorStop(s,'rgba('+(j?'92,113,251':'30,228,181')+','+v+')')
   vc.fillStyle=g
   for(let i=0;i<420;i++){
    let x=i/420,u=x*6.9+a+.59*sin(x*11-a),y=65+23*sin(u)+7*sin(2.4*u-a)+16*j
    vc.globalAlpha=(.32+.64*abs(x*2-1))*(.58+.18*sin(u*19)+.09*sin(46*u+a)+.1*sin(u*3))
    vc.setTransform(1,0,-.14+.09*sin(a),1,i,y);vc.fillRect(0,-124,1.2,139)
   }
   vc.resetTransform()
  }
 }
 ctx.globalAlpha=cl(light*(.55-.27*f));ctx.drawImage(veil,0,0,W,H*.86)

}
const powder=sprite(48,c=>{glow(c,'190,224,255');c.fillStyle='#f6fdff';c.beginPath();c.arc(0,0,.25,0,T);c.fill()})
const ice=sprite(80,c=>{
 glow(c,'162,210,255');c.strokeStyle='#e1f7ff';c.lineWidth=.075
 for(let i=0;i<6;i++){c.rotate(PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,.84);c.moveTo(-.22,.57);c.lineTo(0,.38);c.lineTo(.22,.57);c.stroke()}
})
function snowfall(near){
 const stop=min(700,180+W*H/2400)
 for(let i=near?0:42;i<(near?42:stop);i++){
  const [a,b,k,v,z]=sky[i+300],vel=near?49+v*53:17+v*37
  let x=a*(W+92)-46+sin(t*.64+z*14)*16+32*sin(t*.31+b*9),y=(b*(H+55)+t*vel)%(H+55)-27
  let alpha=(.53+.35*sin(k*9+t))*(1-.56*weights[1])*(.35+.65*cl(abs(x-X)/(.35*S)))
  stamp(near?i%3===0?ice:powder:powder,x,y,near?9+12*k:4+6*k,alpha,near?t*.6+z*4:0)
 }
}
const haze=sprite(160,c=>glow(c,'255,222,156'))
const twinkles=Array.from({length:330},()=>[r(),r(),r(),r(),r()])
function deepSky(f,light,density){
 const w=cl(.26+.78*f)*light
 for(let i=0;i<min(twinkles.length,(125+W*H/6100)*density);i++){
  const [a,b,z,k,p]=twinkles[i],depth=(z+t*.028)%1,scale=.72+depth*.69
  const x=X+((a-.5)*W+sin(t*.13+p*7)*17)*scale,y=H*(.5+(b-.5)*scale)+12*cos(t*.23+8*k)
  let m=sin(depth*PI)*(.55+.43*sin(t*(1.15+p)+k*64))*w
  const size=(5+k**3*18)*(.64+depth)
  stamp(haze,x,y,size*3.1,m*.69)
  stamp(lights[i%11===0?1:0],x,y,size,m*(.44+f),p*3+.15*t)
  if(i%6===0){
   stamp(gold,x,y,size*6,m*.44)
   for(let j=0;j<6;j++)stamp(lights[0],x+cos(j*7)*size*j*.34,y+sin(j*25)*size*j*.26,size*.44,m*.91,p)
  }
 }
}

const sky=Array.from({length:3100},()=>[r(),r(),r(),r(),rand()])
function background(){
 const f=mode===2?prior[1]*(1-ease((t-since)/.85)):weights[1],density=+$('density').value/100,light=+$('light').value/100
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle='rgb('+(2+6*f)+','+(5+2*f)+','+(4+23*f)+')';ctx.fillRect(0,0,W,H)
 ctx.globalCompositeOperation='lighter'
 aurora(f,light);snowfall(false);deepSky(f,light,density)
 if(f>.01)for(let i=0;i<6;i++)stamp(mist,W*(i/5+.08*sin(t*.1+i)),H*(.46+.22*cos(i*4+t*.08)),max(W,H)*1.25,.094*f)
 const count=min(sky.length,(W*H/590+810)*density)
 for(let i=0;i<count;i++){
  const [a,b,z,k,v]=sky[i],pulse=.54+.44*sin(v*32+t*(1+k*2))
  let x=((a+turn*.055*z+sin(t*.12+v*9)*.014+10)%1)*W,y=((b+t*.004*(.2+z))%1)*H
  let alpha=(.46+.43*f)*light*(.24+pulse*.76)
  if(i%41===0)stamp(gold,x,y,18+z*32,alpha*.54)
  else if(z>.75&&f>.01){
   let size=(5+25*k**4)*(1+.45*sin(t+v*8))
   stamp(lights[i%9===0?1:i%6===0?2:0],x,y,size,alpha*f,.5*v+.35*t)
   if(k>.77)stamp(gold,x,y,size*3,.36*f*alpha)
  }else{ctx.fillStyle=i%3?'#ffe1a5':'#fffaec';ctx.globalAlpha=cl(alpha);ctx.fillRect(x,y,.5+z,.5+z)}
 }
 // Distant and near flares move at different speeds through the star field.
 for(let i=0;i<58;i++){
  const [a,b,z,k,v]=sky[i],d=(z+t*.043)%1,p=d**2
  let x=X+(a-.5)*W*(.75+p*1.6)+sin(t*.25+k)*28,y=H*(.5+(b-.5)*(.75+p*1.6))
  let m=sin(d*PI)*light*(.64+.36*sin(t*1.8+v*12))
  stamp(gold,x,y,24+150*p,m*(.28+f*.66))
  stamp(lights[i%6?0:1],x,y,8+69*p,m*(.14+.8*f),.65+t*.11)
 }
 if(f<.99&&weights[2]<.99){
  ctx.save();ctx.translate(X,Y+S*.46);ctx.scale(1,.1);stamp(gold,0,0,S*.98,.8*(1-f)*(1-weights[2]));ctx.restore()
  ctx.globalAlpha=.21*(1-f)*(1-weights[2]);ctx.strokeStyle='#cd933d';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(X,Y+S*.46,S*.344,S*.043,0,0,T);ctx.stroke()
 }
}
const N=16500,points=[],colors=['#087247','#41b477','#8cdc87','#a9e9ae','#ffe89d','#fffadd','#ea2841','#bb1027']
function heart(a,k){return [.407*sin(a)**3*k,-.025*k*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))-.045,0]}
const outline=[[0,0]]
for(let i=1;i<=800;i++){
 let a=heart(i*T/800,1),b=heart((i-1)*T/800,1)
 outline.push([outline[i-1][0]+hypot(a[0]-b[0],a[1]-b[1]),i*T/800])
}
function evenHeart(u){
 const dist=u*outline[800][0]
 return heart(outline.find(x=>x[0]>=dist)[1],1)
}
function coords(i,orn=false){
 let a=r()*T,u=sqrt(r()),q=u*8+.15*sin(5*a+u),f=q-Math.floor(q),radius=(.013+u*.326)*(.66+.34*f**2)*(.35+.65*sqrt(r()))
 if(orn){u=.14+.79*((i*.37137+.015*sin(i))%1);a=i*2.4;radius=.021+u*.29}
 let tree=[radius*cos(a),-.415+.84*u,radius*sin(a)]
 let b=orn?i*2.4:r()*T,h=orn?.285+rand()*.032:.295+rand()*.084
 let wreath=[cos(b)*h,sin(b)*h,.055*rand()]
 let m=evenHeart(r()),scale=sqrt(r());m[0]*=scale;m[1]*=scale;m[2]=rand()*.15
 return [tree,[rand()*.96,rand()*.86,rand()*.65],wreath,m]
}
for(let i=0;i<N;i++)points.push({targets:coords(i),k:r(),p:r()*T,z:rand(),c:i%10<6?i%4:i%10<9?4+i%2:6})
const ornaments=Array.from({length:66},(_,i)=>({targets:coords(i,true),kind:i%9===0?0:i%7===0?1:i%2+2}))
let cs=[],sn=[]
function project(targets,seed){
 let x=0,y=0,z=0
 for(let i=0;i<4;i++){
  let a=weights[i];if(a<.0001)continue
  let p=targets[i],xx=p[0]*cs[i]-p[2]*sn[i],zz=p[2]*cs[i]+p[0]*sn[i]
  x+=xx*a;y+=p[1]*a;z+=zz*a
 }
 let scatter=mode===2?.065*sin(PI*cl((t-since)/.48)):sin(PI*cl((t-since)/1.55))*.22
 if(scatter>0){x+=scatter*cos(seed);y+=scatter*sin(seed)}
 let scale=1/(1-.45*z)
 return [X+S*x*scale,Y+S*(y+.053*z)*scale,z]
}
function particles(){
 const [tree,space,ring,love]=weights,br=+$('light').value/100
 ctx.globalCompositeOperation='lighter'
 for(let i=0;i<N;i++){
  let p=points[i],fade=(1-ring)*(1-space*(i%12?1:.49))
  if(fade<.008)continue
  let [x,y,z]=project(p.targets,p.p)
  let tw=.5+.5*sin(t*(1.4+p.k)+p.p*14),sz=(.42+p.k**4*1.55+tw*.44)*min(1.44,S/420+.25)
  let bright=fade*(.21+.67*tw)*(.78+z)*br
  ctx.fillStyle=colors[space+love>.48?i%12<9?4+i%2:i%7:ring>.6?i%4:p.c]
  ctx.globalAlpha=cl(bright*(ring>.6?.74:1));ctx.fillRect(x,y,sz,sz)
  if(i%67===0)stamp(lights[i%2],x,y,sz*8,bright*tw)
 }
 if(tree>.005){
  for(let i=0;i<1680;i++){
   let u=i/1680,a=u*4.85*T+angle+turn,k=.024+u*.325,z=sin(a),[l,m,n]=sky[i]
   let x=X+S*(k*cos(a)+(l-.5)*.018),y=Y+S*(u*.84-.415+(m-.5)*.018+z*k*.083)
   let b=tree*(.58+.39*z)*br
   if(i%9===0)stamp(gold,x,y,S*.063,b*.58)
   ctx.fillStyle='#ffe2a0';ctx.globalAlpha=cl(b);ctx.fillRect(x,y,1+n,1+n)
  }
  let x=X,y=Y-S*.46
  stamp(gold,x,y,S*.33,tree*.78);stamp(lights[0],x,y,S*.14,tree*.15)
  stamp(star,x,y,S*.102,tree*(.83+.16*sin(3*t)))
 }
 ctx.globalCompositeOperation='source-over'
 for(let i=0;i<ornaments.length;i++){
  let o=ornaments[i],[x,y,z]=project(o.targets,i)
  let size=S*[.071,.055,.027,.023][o.kind]*(1+z)
  stamp(dec[o.kind],x,y,size,tree*cl(.77+z*2),.23*sin(i+t*.65))
 }
 wreath()
}
const labels=[['THE CHRISTMAS TREE','让美好，慢慢聚拢'],['A SEA OF STARS','每一颗星，都有故事'],['THE CHRISTMAS WREATH','把祝福，织成花环'],['ALL THE LOVE','把心意，藏进星光']]
let media=[],focus=0,hits=[],timer,audio,muted=true
function toast(msg,duration=3200){clearTimeout(timer);$('tip').hidden=false;$('tip').textContent=msg;timer=setTimeout(()=>$('tip').hidden=true,duration)}
function notes(freqs){
 if(muted||!audio)return
 freqs.forEach((f,i)=>{
 const o=audio.createOscillator(),v=audio.createGain(),s=audio.currentTime+i*.084
 o.frequency.value=f;v.gain.setValueAtTime(0,s);v.gain.linearRampToValueAtTime(.07,s+.009);v.gain.exponentialRampToValueAtTime(.0001,s+1.42)
 o.connect(v).connect(audio.destination);o.start(s);o.stop(s+1.45)})
}
$('sound').onclick=async()=>{
 audio??=new AudioContext();await audio.resume();muted=!muted;$('sound').textContent=muted?'音效关':'音效开';notes([659,988,1318])
}
function select(n){
 dialog.close()
 panel.hidden=true
 if(n!==mode){drag=0;since=t;for(let i=0;i<4;i++)prior[i]=weights[i];mode=n;notes([[392,523,784],[523,659,784,1047,1568],[659,784,988],[784,659,523]][n])}
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
 $('eng').textContent=labels[n][0];$('caption').textContent=labels[n][1]
}
const panel=document.querySelector('section')
tabs.forEach((b,i)=>b.onclick=()=>select(i));select(0)
$('settings').onclick=()=>panel.hidden=!panel.hidden
$('album').onclick=()=>$('files').click()
function ball(img){
 return sprite(160,c=>{
 c.save();c.beginPath();c.arc(0,0,.91,0,T);c.clip();let k=min(img.width,img.height)
 c.drawImage(img,(img.width-k)/2,(img.height-k)/2,k,k,-.93,-.93,1.86,1.86)
 let g=c.createRadialGradient(-.1,-.1,.28,0,0,.91)
 g.addColorStop(0,'#2c18081a');g.addColorStop(.71,'#14071466');g.addColorStop(1,'#ffdf8aa9');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 c.strokeStyle='#ffdb82';c.lineWidth=.068;c.stroke()
 c.beginPath();c.arc(0,0,.951,0,T);c.strokeStyle='#fff8d9';c.lineWidth=.018;c.stroke()
 c.fillStyle='#fffcecaf';c.beginPath();c.ellipse(-.42,-.55,.25,.078,-.56,0,T);c.fill()
 })
}
let revision=0
async function load(files){
 let rev=++revision,arr=[]
 for(const item of files){
  if(rev!==revision)return
  let img=new Image(),url=typeof item==='string'?item:URL.createObjectURL(item)
  try{
   img.src=url;await img.decode()
   if(typeof item!=='string'){
    let s=min(1,1600/max(img.width,img.height)),o=document.createElement('canvas')
    o.width=img.width*s;o.height=img.height*s;o.getContext('2d').drawImage(img,0,0,o.width,o.height)
    url=o.toDataURL('image/jpeg',.89);URL.revokeObjectURL(img.src)
   }
   arr.push({url,icon:ball(img)})
  }catch{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}
 }
 if(rev!==revision)return
 if(!arr.length)return toast('照片读取失败，请选择 JPG 或 PNG')
 media=arr;focus=0
 if(typeof files[0]!=='string'){select(1);toast('已载入 '+arr.length+' 张 · 仅本次页面可见')}
}
const samples=Array.from({length:23},(_,i)=>'示例照片/'+String(i+1).padStart(2,'0')+'.jpg')
load(samples)
$('reset').onclick=()=>{load(samples);panel.hidden=true}
$('files').onchange=e=>{const a=Array.from(e.target.files);if(a.length)load(a.slice(0,32));e.target.value=''}
function photos(){
 hits=[]
 const n=media.length
 const sw=poseNow.sy
 const settle=ease((t-since-.18)/.98)
 const [tree,sea,ring,love]=mode===2?prior.map((v,i)=>v*(1-settle)+(i===2?settle:0)):weights
 for(let i=0;i<n;i++){
  let u=(i+.5)/n,a=u*T*3.67+angle+turn,rad=.055+.28*u,z=sin(a)
  let x=X+S*rad*cos(a),y=Y+S*(-.32+.72*u+z*.023)
  let j=i*2.39996+sin(t*.08)*.14+turn*.48,r=.105+.345*sqrt(u)
  let sx=X+cos(j)*r*W*.96,sy=Y+sin(j)*r*min(H*.72,S*1.52)+sin(t*.51+2*i)*6
  let b=(T-.65)*u-PI+.325+.025*sin(angle),m=evenHeart(i/n)
  const [rx,ry]=projectRing(PI-b,.354+.006*sin(t*1.8+i),.066)
  x=x*tree+sx*sea+rx*ring+(X+S*m[0])*love
  y=y*tree+sy*sea+ry*ring+(Y+S*m[1])*love
  let fly=mode===2?.17*sin(PI*settle):sin(PI*cl((t-since)/1.55))
  x+=fly*S*.22*sin(i);y+=fly*S*.19*cos(i)
  let size=min(52,max(24,S*.08)),d=size*(tree*(.18+.51*cl(z))+sea*(.55+.65*(.5+.5*sin(t*.54+i*3)))+ring*(min(.61,3.9*S/(n*min(52,max(24,S*.08))))+.12*sw*sin(b))+love*.72)
  let opacity=cl(1-tree+tree*cl(.04+z*.93))
  if(opacity>.3)hits.push({x,y,i,d})
  ctx.globalCompositeOperation='lighter';stamp(gold,x,y,d*(3+sea),opacity*(.47+sea*.49));ctx.globalCompositeOperation='source-over'
  stamp(media[i].icon,x,y,d,opacity)
  stamp(lights[0],x-d*.26,y-d*.37,d*.58,opacity*(.56+.4*sin(t*2+i)))
 }
}
function openPhoto(i){
 if(!media.length)return
 focus=(i+media.length)%media.length;$('photo').src=media[focus].url
 document.querySelector('#controls span').textContent=(focus+1)+' / '+media.length
 if(!dialog.open){dialog.showModal();flash=t;notes([1047,1319,1568])}
 document.querySelector('figure').animate([{opacity:.1,transform:'scale(.54)'},{opacity:1,transform:'scale(1)'}],{duration:360,easing:'ease-out'})
}
$('prev').onclick=()=>openPhoto(focus-1);$('next').onclick=()=>openPhoto(focus+1);$('close').onclick=()=>dialog.close()
let backdropPress=false
dialog.onpointerdown=e=>{backdropPress=e.target===dialog}
dialog.onclick=e=>{if(backdropPress&&e.target===dialog)dialog.close();backdropPress=false}
let finger
$('photo').onpointerdown=e=>{finger=e.clientX;e.target.setPointerCapture(e.pointerId)}
$('photo').ondragstart=e=>e.preventDefault()
$('photo').onpointerup=e=>{if(abs(e.clientX-finger)>30)openPhoto(focus+Math.sign(finger-e.clientX))}
onkeydown=e=>{if(dialog.open&&['ArrowRight','ArrowLeft'].includes(e.key))openPhoto(focus+(e.key==='ArrowRight'?1:-1))}
let touch=null
canvas.onpointerdown=e=>{
 if(!panel.hidden){panel.hidden=true;return}
 touch=[e.clientX,e.clientY,drag];canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{if(touch)drag=touch[2]+(e.clientX-touch[0])*5/S}
canvas.onpointercancel=()=>touch=null
canvas.onpointerup=e=>{
 if(!touch)return
 if(hypot(e.clientX-touch[0],e.clientY-touch[1])<9){
 let best=Infinity,id=-1
 for(let o of hits){let d=hypot(e.clientX-o.x,e.clientY-o.y);if(d<max(20,o.d*.62)&&d<best){id=o.i;best=d}}
 if(id>=0)openPhoto(id);else if(mode===0)select(1);else if(mode===1)select(0)
 }
 touch=null
}
function animate(now){
 let dt=min(.08,(now-old)/1000);old=now;t+=dt;angle+=dt*.29*$('speed').value/100
 turn=drag;let u=mode===2?ease((t-since)/.55):ease((t-since)/1.55)
 for(let i=0;i<4;i++){
  weights[i]=prior[i]*(1-u)+(mode===i?u:0)
  let a=[angle+turn,angle*.23+turn,.1*sin(angle)+.3*sin(drag),.24*sin(angle)+.3*sin(drag)][i]
  cs[i]=cos(a);sn[i]=sin(a)
 }
 poseNow=pose();background();particles();photos();snowfall(true)
 if(t-flash<.48){ctx.globalCompositeOperation='lighter';stamp(gold,X,Y,max(W,H)*3,(1-(t-flash)/.48)**3)}
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)

let worker,stream,epoch=0,busy=false,held='',count=0,locked='',lastStep=0
const video=$('camera')
function stopHands(msg){
 epoch++;worker?.terminate();worker=null;stream?.getTracks().forEach(x=>x.stop());stream=null
 video.srcObject=null;video.hidden=true;$('hands').textContent='手势';busy=false;held=locked='';count=0
 if(msg)toast(msg,5200)
}
function classify(p,guess){
 if(!p)return ''
 const dist=(i,j)=>hypot(p[i*2]-p[j*2],p[i*2+1]-p[j*2+1])
 const up=[8,12,16,20].map(k=>dist(k,0)>1.12*dist(k-2,0))
 if(guess==='fist')return 'tree'
 if(dist(4,8)<.32*dist(0,9))return 'pinch'
 if(up[0]&&up[1]&&!up[2]&&!up[3])return 'ring'
 if(up.filter(Boolean).length===3)return 'heart'
 if(guess==='point')return 'point'
 return guess==='palm'?'sea':''
}
function recognize(m){
 let name=classify(m.pts,m.gesture)
 if(name!==held){held=name;count=0}
 if(++count<4)return
 if(name==='point'&&dialog.open){
  let x=1-m.pts[16]
  if(t-lastStep>.86&&(x<.25||x>.75)){lastStep=t;openPhoto(focus+(x<.25?-1:1))}
 }
 if(name===locked)return
 locked=name
 const map={tree:0,sea:1,ring:2,heart:3}
 if(name in map)select(map[name])
 if(name==='pinch'&&hits.length){
  let x=(1-m.pts[16])*W,y=m.pts[17]*H
  let near=hits.reduce((a,b)=>hypot(x-a.x,y-a.y)<hypot(x-b.x,y-b.y)?a:b)
  openPhoto(near.i)
 }
}
$('hands').onclick=async()=>{
 if(worker||stream||busy)return stopHands()
 if(location.protocol==='file:'||!window.isSecureContext||!navigator.mediaDevices)return toast('手势需要安全连接。请用「启动手势版」打开，或使用 HTTPS。',5500)
 let token=++epoch;busy=true;$('hands').textContent='取消';toast('正在准备手势识别，请允许摄像头')
 try{
  const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480},height:{ideal:360}},audio:false})
  if(token!==epoch){feed.getTracks().forEach(x=>x.stop());return}
  stream=feed;video.srcObject=stream;video.hidden=false;await video.play()
  if(token!==epoch)return
  worker=new Worker('js/hand-worker.js',{type:'module'})
  worker.onerror=()=>stopHands('识别模块未加载，请用新版 Edge 或 Chrome 打开')
  async function frame(){
   if(token!==epoch)return
   try{
    let bitmap=await createImageBitmap(video)
    if(token!==epoch){bitmap.close();return}
    worker.postMessage({type:'frame',bitmap,ts:performance.now()},[bitmap])
   }catch{if(token===epoch)stopHands('无法读取画面，请检查摄像头权限')}
  }
  worker.onmessage=({data:m})=>{
   if(m.type==='error')return stopHands('识别失败，请尝试新版 Edge 或 Chrome')
   if(m.type==='ready'){$('hands').textContent='关手势';toast('握拳成树 · 张掌星海 · 剪刀手花环 · 三指爱心',4800)}
   if(m.type==='result')recognize(m)
   setTimeout(frame,55)
  }
  worker.postMessage({type:'init'})
 }catch{if(token===epoch)stopHands('未能开启摄像头，仍可触摸操作')}
}
addEventListener('pagehide',()=>stopHands())

