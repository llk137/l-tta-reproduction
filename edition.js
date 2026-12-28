(() => {
 const slider=$('reveal'),frame=$('wipe'), shipID=DB.start;
 const settings={13:['pixel','Pixelated'],0:['noise','Noisy'],5:['motion','Blurred']};
 let selected=13;
 function updateSplit(){
   frame.style.setProperty('--split',slider.value+'%');
   slider.setAttribute('aria-valuetext',`${slider.value}% corrupted illustration visible`);
   frame.classList.toggle('leftEnd',+slider.value<19);frame.classList.toggle('rightEnd',+slider.value>81);
 }
 slider.oninput=updateSplit;updateSplit();
 function renderDemo(k,sync=true){
   selected=k;const [suffix,caption]=settings[k],d=ds[k];
   $('altered').src=`assets/harbor-${suffix}.png`;$('distortion').textContent=caption;
   all('[data-demo]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.demo===k));
   $('portType').textContent='· '+d.name;
   for(const [id,j] of [['portBefore',0],['portAfter',2]]){
     const label=d.pred[j][shipID],correct=label===DB.labels[shipID];
     $(id).textContent=DB.classes[label]+(correct?' ✓':' ×');
     $(id).classList.toggle('correct',correct);
   }
   const cx=$('portSample').getContext('2d'),pixels=cx.createImageData(32,32);
   for(let i=0;i<1024;i++)pixels.data.set([...d.pixels.slice(3*i,3*i+3),255],4*i);
   cx.putImageData(pixels,0,0);
   if(sync){$('traceDomain').selectedIndex=k;$('traceDomain').dispatchEvent(new Event('change'))}
 }
 all('[data-demo]').forEach(btn=>btn.onclick=()=>renderDemo(+btn.dataset.demo));renderDemo(13,false);
 $('portJump').onclick=()=>{current=shipID;explore(selected,0)};
 const carID=DB.idx.indexOf(5243),glass=ds[4];
 sprite(4,carID).then(im=>drawCrop($('car'),im,carID));
 for(const j of [1,2]){
   const row=document.createElement('div');row.innerHTML=`<small>${j===1?'BN only':'L-TTA'}</small><b>${DB.classes[glass.pred[j][carID]]} <em>${glass.prob[j][carID].toFixed(4)}%</em></b>`;$('marginReadout').append(row)
 }
 const progress=document.createElement('div');progress.id='reading';document.querySelector('header').append(progress);
 function scrollProgress(){progress.style.transform=`scaleX(${Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))})`}
 addEventListener('scroll',scrollProgress,{passive:true});addEventListener('resize',scrollProgress);scrollProgress();
})();
