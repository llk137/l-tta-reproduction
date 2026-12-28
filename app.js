'use strict';
const $=id=>document.getElementById(id), all=sel=>[...document.querySelectorAll(sel)];
const navLinks=all('nav a');
function menu(open){$('nav').classList.toggle('open',open);$('menu').setAttribute('aria-expanded',open);$('menu').textContent=open?'×':'☰';$('menu').setAttribute('aria-label',open?'Close menu':'Open menu')}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function locate(){let k=0;navLinks.forEach((a,i)=>{if($(a.hash.slice(1)).getBoundingClientRect().top<=117)k=i});if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)k=4;navLinks.forEach((a,i)=>a.classList.toggle('active',i===k))}
addEventListener('scroll',locate,{passive:true});locate();
const movie=$('movie'),video=movie.querySelector('video');$('watch').onclick=()=>{movie.showModal();video.play().catch(()=>{})};$('close').onclick=()=>movie.close();movie.onclose=()=>video.pause();movie.onclick=e=>{if(e.target===movie&&e.clientX<movie.getBoundingClientRect().left||e.target===movie&&e.clientX>movie.getBoundingClientRect().right)movie.close()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('bib').textContent);$('copy').textContent='Copied'}catch{const range=document.createRange();range.selectNodeContents($('bib'));getSelection().removeAllRanges();getSelection().addRange(range);$('copy').textContent='Selected. Press Ctrl+C to copy.'}};
const sources=new Map();
function sprite(k,i){
 const id=DB.domains[k].id+'-'+Math.floor(i/32);
 if(!sources.has(id)){
  const img=new Image();img.src='assets/samples/'+id+'.png';
  sources.set(id,img.decode().then(()=>img).catch(err=>{sources.delete(id);throw err}));
  if(sources.size>65)sources.delete(sources.keys().next().value);
 }
 return sources.get(id);
}
function drawCrop(c,img,i){c.getContext('2d').drawImage(img,(i%32)*32,0,32,32,0,0,32,32);c.classList.remove('loading')}
const stages=[
 ['Start with a test image','This ship is one of our held-out CIFAR-10-C images. Switch the corruption to see how the same object changes. This demonstration uses the original 32 × 32 pixels; the network takes a 224 × 224 crop.','Input · 32 × 32'],
 ['Separate shapes from detail','The Haar transform takes sums and differences over each 2 × 2 patch. The upper left shows coarse structure. The other bands show changes along the two axes and the diagonals. Mid-gray represents zero detail.','Level 1 · Four 16 × 16 bands'],
 ['Split every band again','The second pass decomposes all four bands, including the fine details. Each group of four tiles comes from one parent band. We scale the detail tiles separately for visibility, so brightness cannot be used to compare energy.','Level 2 · Sixteen 8 × 8 bands'],
 ['Reconstruct the image','The inverse transform combines the unchanged coefficients and recovers the original pixels. In the network, convolution and attention modify the bands first, so the output is a feature map.','Inverse transform · 32 × 32']];
function split(a){let n=Math.sqrt(a.length/3),h=n/2,out=Array.from({length:4},()=>new Float64Array(h*h*3));for(let i=0;i<h;i++)for(let j=0;j<h;j++)for(let c=0;c<3;c++){let p=3*(2*i*n+2*j)+c,t=3*(i*h+j)+c,A=a[p],B=a[p+3],C=a[p+3*n],D=a[p+3*n+3];out[0][t]=(A+B+C+D)/2;out[1][t]=(A+B-C-D)/2;out[2][t]=(A-B+C-D)/2;out[3][t]=(A-B-C+D)/2}return out}
function join(bands){let h=Math.sqrt(bands[0].length/3),n=h*2,res=new Float64Array(n*n*3);for(let i=0;i<h;i++)for(let j=0;j<h;j++)for(let c=0;c<3;c++){let p=3*(2*i*n+2*j)+c,t=3*(i*h+j)+c,[A,B,C,D]=bands.map(a=>a[t]);res[p]=(A+B+C+D)/2;res[p+3]=(A+B-C-D)/2;res[p+3*n]=(A-B+C-D)/2;res[p+3*n+3]=(A-B-C+D)/2}return res}
let views,step=2;
DB.domains.forEach(d=>$('waveType').add(new Option(d.name)));
$('waveType').selectedIndex=0;
function waveSource(){
 const pixels=DB.domains[$('waveType').selectedIndex].pixels;
 const first=split(pixels),second=first.map(split);
 const grid=Array.from({length:16},(_,i)=>second[2*Math.floor(i/8)+(i%4>=2?1:0)][2*(Math.floor(i/4)%2)+i%2]);
 views=[[pixels],first,grid,[join(second.map(join))]];
 stage(step);
}
$('waveType').onchange=waveSource;
function stage(k){step=k;const [title,text,label]=stages[k];$('stepTitle').textContent=title;$('stepText').textContent=text;$('waveLabel').textContent=label;all('#tabs button').forEach((b,i)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',k===i)});const grid=$('wavegrid');grid.replaceChildren();grid.style.gridTemplateColumns=`repeat(${Math.sqrt(views[k].length)},1fr)`;views[k].forEach((a,i)=>{let c=document.createElement('canvas'),n=Math.sqrt(a.length/3);c.width=c.height=n;let ctx=c.getContext('2d'),image=ctx.createImageData(n,n),max=Math.max(1,...a.map(Math.abs));for(let j=0;j<a.length;j++)image.data[4*Math.floor(j/3)+j%3]=i===0?a[j]/(k===3?1:2**k):128+126*a[j]/max;for(let t=3;t<image.data.length;t+=4)image.data[t]=255;ctx.putImageData(image,0,0);grid.append(c)})}
let timer;function stop(){clearInterval(timer);timer=null;$('animate').textContent='▶ Play steps'}
all('#tabs button').forEach((b,i)=>b.onclick=()=>{stop();stage(i)});$('animate').onclick=()=>{if(timer){stop();return}let k=0;stage(k);$('animate').textContent='Ⅱ Pause';timer=setInterval(()=>{stage(++k);if(k===3)stop()},4400)};waveSource();
function formula(){const mu=+$('mu').value,v=+$('variance').value;$('muV').value=mu.toFixed(2);$('vV').value=v.toFixed(3);$('loss').textContent=(.5*Math.log(2*Math.PI*v)+(1-mu)**2/(2*v)).toFixed(4);for(let r of [$('mu'),$('variance')])r.style.setProperty('--fill',100*(r.value-r.min)/(r.max-r.min)+'%')}
$('mu').oninput=$('variance').oninput=formula;formula();
const ds=DB.domains,domain=$('domain'),mode=$('mode');ds.forEach(d=>domain.add(new Option(d.name)));domain.selectedIndex=13;let current=DB.start,ids=[],ticket=0;
const strip=$('strip');
ds.forEach((d,k)=>{
 const button=document.createElement('button');button.title=d.name;button.setAttribute('aria-label','Compare '+d.name);
 const c=document.createElement('canvas');c.width=c.height=32;button.append(c);button.onclick=()=>explore(k,0,false);strip.append(button);
});
function updateStrip(){
 if(!showStrip||current==null)return;
 const i=current;
 [...strip.children].forEach((b,k)=>{
  b.setAttribute('aria-pressed',k===domain.selectedIndex);
  b.firstChild.classList.add('loading');sprite(k,i).then(img=>{if(i===current)drawCrop(b.firstChild,img,i)}).catch(()=>b.title='Image unavailable');
 });
}
let showStrip=false;
const observer=new IntersectionObserver(changes=>{showStrip=changes[0].isIntersecting;if(showStrip)updateStrip()},{rootMargin:'200px'});observer.observe(strip);
function render(){
 const k=domain.selectedIndex,d=ds[k],id=current,t=++ticket;
 $('counter').textContent=`${ids.indexOf(id)+1} / ${ids.length}`;
 $('prev').disabled=$('next').disabled=ids.length<2;
 $('sample').hidden=strip.hidden=!ids.length;$('imageInfo').textContent='';
 if(!ids.length){$('preds').textContent='No examples match this filter.';return}
 const y=DB.labels[id],p=d.pred.map(a=>a[id]);
 $('imageInfo').textContent=`${d.name} / #${DB.idx[id]}`;
 $('sample').getContext('2d').clearRect(0,0,32,32);
 $('sample').classList.add('loading');sprite(k,id).then(img=>{if(t===ticket)drawCrop($('sample'),img,id)}).catch(()=>{if(t===ticket)$('imageInfo').textContent='Image unavailable'});
 $('preds').innerHTML=`<h3>True class: ${DB.classes[y]}</h3>`+[0,3,1,2].map(i=>{const s=['Before','BN only','L-TTA','Stem only'][i];return `<div class="prediction"><span>${s}</span><b class="${p[i]===y?'':'wrong'}">${DB.classes[p[i]]} ${p[i]===y?'✓':'×'}</b><small>${d.prob[i][id].toFixed(4)}%</small></div>`}).join('');
 updateStrip();
}
function filter(){let k=domain.selectedIndex;if(mode.selectedIndex===3){k=4;domain.selectedIndex=k}domain.disabled=mode.selectedIndex===3;const [u,b,w]=ds[k].pred;ids=DB.labels.flatMap((y,i)=>[true,u[i]!==y&&w[i]===y,u[i]===y&&w[i]!==y,b[i]!==w[i]][mode.selectedIndex]?[i]:[]);if(!ids.includes(current))current=ids[0];render()}
function move(s){if(ids.length){current=ids[(ids.indexOf(current)+ids.length+s)%ids.length];render()}}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);domain.onchange=filter;mode.onchange=filter;filter();
function explore(k,m,scroll=true){domain.selectedIndex=k;mode.selectedIndex=m;filter();if(!scroll)return;location.hash='explore';$('explore').scrollIntoView()}
$('jump').onclick=()=>explore(4,3);
function chart(){
 const sorted=ds.map((d,k)=>({...d,k}));
 const value=d=>$('sort').selectedIndex===1?d.err[0]-d.err[2]:Math.abs(d.err[2]-d.err[3]);
 if($('sort').selectedIndex)sorted.sort((a,b)=>value(b)-value(a));
 $('chart').replaceChildren();
 for(const d of sorted){
  const [a,,b,c]=d.err,btn=document.createElement('button');btn.className='row';
  btn.title=`${d.name}: before ${a.toFixed(2)}%, L-TTA ${b.toFixed(2)}%, paper ${c.toFixed(1)}%`;
  btn.setAttribute('aria-label',btn.title+'. Inspect samples');
  btn.innerHTML=`<span>${d.name}</span><span class="track"><i style="width:${1.25*a}%"></i><i style="width:${1.25*b}%"></i><b style="left:${1.25*c}%"></b></span><span>${a.toFixed(2)}</span><strong>${b.toFixed(2)}</strong><span>${c.toFixed(1)}</span><span>${b>c?'+':''}${(b-c).toFixed(2)}</span><em>↗</em>`;
  btn.onclick=()=>explore(d.k,0);$('chart').append(btn)
 }
}
$('sort').onchange=chart;chart();
