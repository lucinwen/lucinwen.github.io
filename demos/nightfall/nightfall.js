const by=id=>document.getElementById(id),strip=by('list'),player=by('movie'),compare=by('compare')
let index=0
const pad=n=>String(n).padStart(2,'0')
for(const [i,p] of photos.entries()){
 const b=document.createElement('button')
 const num=document.createElement('span');num.className='num';num.textContent=p[1]?pad(i+1):'▶'
 b.append(num,document.createTextNode(p[0]));b.onclick=()=>show(i);strip.appendChild(b)
}
const wipe=by('wipe'),split=by('split'),slider=by('slider')
const stage=document.querySelector('figure')
let origin=null,dragged=false
stage.addEventListener('dragstart',e=>{if(!slider.hidden)e.preventDefault()})
stage.addEventListener('pointerdown',e=>{
 if(slider.hidden||e.button!==0||!e.isPrimary)return
 origin=e.clientX;dragged=false
})
stage.addEventListener('pointermove',e=>{
 if(origin===null||!e.isPrimary||!e.buttons)return
 if(!dragged&&Math.abs(e.clientX-origin)<6)return
 if(!dragged){stage.setPointerCapture(e.pointerId);dragged=true}
 const box=stage.getBoundingClientRect()
 wipe.value=100*(e.clientX-box.left)/box.width
 wipe.oninput()
})
window.addEventListener('pointerup',()=>{origin=null})
window.addEventListener('pointercancel',()=>{origin=null;dragged=false})
stage.addEventListener('click',e=>{if(dragged){e.preventDefault();dragged=false}},true)
wipe.oninput=()=>{split.hidden=!+wipe.value;split.style.setProperty('--pos',wipe.value+'%')}
function frame(previous){
 const [name,file,title,copy,before]=photos[index]
 const oldFolder=before?.includes('/')?'':file.startsWith('Sun54/')?'Day54/':file==='JadeDoor'?'Bay54/':'Walk54/'
 const src=(previous?oldFolder+before:file.includes('/')?file:'Final54/'+file)+'.webp'
 slider.hidden=previous||!before
 stage.classList.toggle('pair',!slider.hidden)
 origin=null;dragged=false
 if(!slider.hidden) by('base').src=oldFolder+before+'.webp'
 wipe.value=0;wipe.oninput()
 by('image').src=src;by('image').alt=previous?'改动前的实机画面':title;by('raw').href=src
 compare.textContent=previous?'返回新版':'查看原版'
 compare.setAttribute('aria-pressed',previous);by('tag').hidden=!previous
 by('title').textContent=previous?'同机位 · 原版':title
 by('copy').textContent=previous?'相同机位与画质。动态灯光、车流和行人会随拍摄时间变化。':copy
}
compare.onclick=()=>frame(compare.getAttribute('aria-pressed')!=='true')
function show(n){
 index=(n+photos.length)%photos.length
 const [name,file,title,copy,before]=photos[index]
 origin=null;dragged=false
 stage.classList.toggle('pair',!!before)
 split.hidden=slider.hidden=true;player.pause();player.hidden=!!file;by('raw').hidden=!file;compare.hidden=!before
 by('tag').hidden=true
 if(file)frame(false)
 else{by('title').textContent=title;by('copy').textContent=copy}
 by('count').textContent=pad(index+1)+' / '+pad(photos.length)
 Array.from(strip.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 const selected=strip.children[index]
 const sc=strip.getBoundingClientRect(),r=selected.getBoundingClientRect()
 if(r.bottom>sc.bottom)strip.scrollTop+=r.bottom-sc.bottom
 if(r.top<sc.top)strip.scrollTop+=r.top-sc.top
 if(r.right>sc.right)strip.scrollLeft+=r.right-sc.right
 if(r.left<sc.left)strip.scrollLeft+=r.left-sc.left
}
by('next').onclick=()=>show(index+1);by('prev').onclick=()=>show(index-1)
document.addEventListener('keydown',e=>{
 if(e.target===player||e.target===wipe)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}
})
new ResizeObserver(()=>{by('group').style.height=by('viewer').getBoundingClientRect().height+'px'}).observe(by('viewer'))
show(0)
