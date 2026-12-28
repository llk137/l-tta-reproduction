(() => {
  const pick = $('traceDomain'), band = $('netBand'), path = $('netPath');
  const names = ['Input','Wavelet split','Conv + GCAL','Inverse DWT','Backbone'];
  const dims = ['3 × 224 × 224','16 × 3 × 56²','16 × 64 × 28²','64 × 112 × 112','2,048 × 7 × 7'];
  const notes = [
    ['A ship under a distribution shift','Start with a held-out image from CIFAR-10-C. The model receives a resized, center-cropped and normalized version. Its true label is used only for scoring.'],
    ['Split each of the four bands again','The first Haar transform produces one coarse band and three detail bands. The second pass splits every band again. Choose one of the 16 outputs to follow it through the shared convolution.'],
    ['Learn from uncertainty','All 16 bands use the same convolution and GCAL weights. GCAL predicts a mean and variance per channel. The mean gates the features. During adaptation the uncertainty loss updates these shared weights without class labels.'],
    ['Bring the bands back together','The inverse wavelet transform combines the 16 processed bands into one spatial feature map. Each of its 64 channels now carries information from multiple frequency bands.'],
    ['Classify with fixed weights','ResNet-26 pools its final features and predicts one of ten classes. The backbone weights stay fixed during adaptation. BatchNorm running statistics can still change, which is why we also tested a BN-only control.']
  ];
  let active=2, clock=null, paused=false;
  ds.forEach(d=>pick.add(new Option(d.name))); pick.selectedIndex=13;
  const cache=window.traceCache=[],pending=new Map();let loaded=-1;
  const currentTrace=()=>cache[loaded];
  function fetchTrace(k){
    if(cache[k])return Promise.resolve();
    if(!pending.has(k))pending.set(k,new Promise((ok,fail)=>{
      const sc=document.createElement('script');sc.src='assets/bands/'+ds[k].id+'.js';sc.onload=ok;sc.onerror=()=>{pending.delete(k);fail()};document.head.append(sc);
    }));return pending.get(k);
  }
  let visible=false;
  async function load(){
    if(!visible)return;
    const k=pick.selectedIndex;
    if(k===loaded){$('network').removeAttribute('aria-busy');tiles();display(active);return}
    $('netHeading').textContent='Loading recorded features…';$('netVisual').replaceChildren();$('network').setAttribute('aria-busy','true');
    try{await fetchTrace(k);if(k!==pick.selectedIndex)return;loaded=k;tiles();display(active)}catch{if(k===pick.selectedIndex)$('netHeading').textContent='Features unavailable. Choose another corruption.'}
    finally{if(k===pick.selectedIndex)$('network').removeAttribute('aria-busy')}
  }
  const watcher=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){visible=true;watcher.disconnect();load()}},{rootMargin:'180px'});
  watcher.observe($('network'));
  const img=(src,alt='')=>{const el=new Image();el.alt=alt;el.src=src;return el};
  names.forEach((name,i)=>{
    const btn=document.createElement('button');btn.type='button';btn.className='netNode';
    btn.innerHTML=`<span class="netIndex">0${i+1}</span><span class="netTile"></span><b>${name}</b><span class="shortName">${['Input','DWT','GCAL','IDWT','ResNet'][i]}</span><small>${dims[i]}</small>`;
    btn.onclick=()=>{halt();display(i)};btn.setAttribute('aria-label',`${i+1}. ${name}: ${dims[i]}`);
    path.append(btn);
    if(i<4){const arrow=document.createElement('span');arrow.className='netArrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='→';path.append(arrow)}
  });
  function tiles(){
    const t=currentTrace();
    const sets=[[t.crop],t.coeff,t.maps,[t.recon],[t.last]];
    all('.netTile').forEach((node,i)=>{node.classList.toggle('matrix',sets[i].length===16);node.replaceChildren(...sets[i].map(v=>img(v)))})
  }
  function display(i){
    active=i;if(loaded!==pick.selectedIndex){visible=true;load();return}const t=currentTrace(), d=ds[pick.selectedIndex], k=+band.value, y=DB.labels[DB.start];
    const L=['LL','LH','HL','HH'];const bandName=L[Math.floor(k/4)]+' / '+L[k%4];
    const freq=i===1||i===2;
    $('network').dataset.stage=i;
    all('.netNode').forEach((el,j)=>{el.setAttribute('aria-pressed',i===j);el.classList.toggle('passed',j<i);el.querySelectorAll('img').forEach((v,b)=>v.classList.toggle('chosen',freq&&k===b&&j===i))});
    $('netHeading').textContent=notes[i][0];$('netDescription').textContent=notes[i][1];
    $('netTag').textContent=['INPUT  /  SHIP #4599','DEL  /  FIXED TRANSFORM','STEM  /  TRAINABLE WEIGHTS','DEL  /  FIXED TRANSFORM','RESNET-26  /  FROZEN WEIGHTS'][i];
    $('bandLine').hidden=!freq;band.style.setProperty('--fill',`${100*k/15}%`);$('netBandText').textContent=bandName;
    const picture=$('netVisual'); const detail=$('netInfo');
    const source=[t.crop,t.coeff[k],t.maps[k],t.recon,t.last][i];
    const cap=['RGB crop',bandName+' · 56 × 56',bandName+' · 28 × 28','Reconstruction · 112 × 112','Final features · 7 × 7'][i];
    const subtitle=document.createElement('span');subtitle.textContent=cap;
    picture.classList.toggle('paired',i===2);
    if(i===2){picture.replaceChildren();for(const [url,label] of [[t.coeff[k],'DWT · 56²'],[t.maps[k],'GCAL · 28²']]){const el=document.createElement('div');const a=document.createElement('span');a.textContent=label;el.append(img(url,label),a);picture.append(el)}}
    else picture.replaceChildren(img(source,cap),subtitle);
    for(const el of document.querySelectorAll('.flying'))el.remove();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches && i>0 && path.getBoundingClientRect().bottom>0){
      const nodes=all('.netTile'),from=nodes[i-1],to=nodes[i];
      const par=path.getBoundingClientRect(),a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
      const count=[0,16,16,16,1][i];
      const cell=(rect,grid,n)=>[rect.left-par.left+rect.width*(grid?(n%4+.5)/4:.5),rect.top-par.top+rect.height*(grid?(Math.floor(n/4)+.5)/4:.5)];
      for(let n=0;n<count;n++){
        const [x,y]=cell(a,i===2||i===3,n),[u,v]=cell(b,i===1||i===2,n);
        const tile=img((i===1?t.coeff[n]:i===2||i===3?t.maps[n]:t.last));tile.className='flying';tile.setAttribute('aria-hidden','true');path.append(tile);
        const tr=(x,y,z)=>`translate(${x}px,${y}px) translate(-50%,-50%) scale(${z})`;
        const fx=tile.animate([{transform:tr(x,y,.65),opacity:0},{transform:tr(x,y,1),opacity:1,offset:.15},{transform:tr(u,v,1),opacity:1,offset:.85},{transform:tr(u,v,.45),opacity:0}],{duration:900,delay:n*27,easing:'ease-in-out'});fx.onfinish=()=>tile.remove();
      }
    }
    detail.replaceChildren();
    if(i===4){
      ['Before','BN only','L-TTA'].forEach((name,j)=>{const el=document.createElement('span'),v=d.pred[j][DB.start];el.innerHTML=`${name} <b>${DB.classes[v]} ${v===y?'✓':'×'}</b>`;detail.append(el)})
    }else detail.textContent=[`${d.name} · Severity 5`, `Band ${k+1} of 16 · parent / child`, `Mean absolute activation: ${t.strength[k].toFixed(4)}`, '16 bands → 1 feature tensor'][i];
    $('stepCount').textContent=`0${i+1} / 05`;$('backStage').disabled=i===0;$('nextStage').disabled=i===4;
  }
  function halt(){for(const e of path.querySelectorAll(".flying")) e.remove();clearInterval(clock);clock=null;paused=false;$('netPlay').textContent='▶ Play trace'}
  $('netPlay').onclick=()=>{if(clock){halt();paused=true;$('netPlay').textContent='▶ Resume';return}stop();if(!paused)display(0);paused=false;$('netPlay').textContent='Ⅱ Pause';clock=setInterval(()=>{display(active+1);if(active===4)halt()},3900)};
  $('backStage').onclick=()=>{halt();display(Math.max(0,active-1))};$('nextStage').onclick=()=>{halt();display(Math.min(4,active+1))};
  band.oninput=()=>{halt();display(active)};
  pick.onchange=()=>{halt();load();$('waveType').selectedIndex=pick.selectedIndex;waveSource()};
  $('waveType').addEventListener('change',()=>{halt();pick.selectedIndex=$('waveType').selectedIndex;load()});
  $('netInspect').onclick=()=>{halt();current=DB.start;explore(pick.selectedIndex,0)};
  $('animate').addEventListener('click',halt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()});
  $('waveType').selectedIndex=pick.selectedIndex;waveSource();
})();
