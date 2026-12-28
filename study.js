(() => {
 const mean=$('mu'), variance=$('variance'), chart=$('bell'), presets=[[.5,.72],[.23,.028],[.97,.025]];
 let anim=0;
 function paint(){
   const m=+mean.value,v=+variance.value;
   const density=x=>Math.exp(-((x-m)**2)/(2*v))/Math.sqrt(2*Math.PI*v);
   const X=x=>42+(x+1)*156,Y=y=>225-49*y;
   const pts=Array.from({length:361},(_,i)=>`${X(i/120-1).toFixed(2)},${Y(density(i/120-1)).toFixed(2)}`).join(' ');
   const axes=[0,1,2,3,4].map(a=>`<path d="M42 ${Y(a)}H510" stroke="#cbd6d3"/><text x="31" y="${Y(a)+5}" text-anchor="end">${a}</text>`).join('');
   chart.innerHTML=`<title>Gaussian density with mean ${m} and variance ${v}</title><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff8550" stop-opacity=".54"/><stop offset="1" stop-color="#ff8550" stop-opacity=".08"/></linearGradient></defs>${axes}<path d="M42 225 L${pts} L510 225Z" fill="url(#fade)"/><polyline fill="none" stroke="#d8440a" stroke-width="3.5" points="${pts}"/><path d="M${X(m)} 225V${Y(density(m))}" stroke="#1e7273" stroke-width="2"/><path d="M354 24V225" stroke="#142937" stroke-dasharray="5 4" stroke-width="2"/><circle cx="354" cy="${Y(density(1))}" r="5" fill="#142937" stroke="white"/><text x="42" y="18">Density</text><text x="366" y="19">Target = 1</text>${[-1,0,1,2].map(a=>`<text x="${X(a)}" y="250" text-anchor="middle">${a}</text>`).join('')}`;
   $('density').textContent=density(1)<.001?density(1).toExponential(2):density(1).toFixed(4);
   all('[data-p]').forEach((b,i)=>b.setAttribute('aria-pressed',presets[i][0]===m&&presets[i][1]===v));formula();
 }
 function cancel(){cancelAnimationFrame(anim);anim=0;$('fit').textContent='▶ Animate example'}
 function set(m,v){mean.value=m;variance.value=v;paint()}
 variance.step='.001';mean.oninput=variance.oninput=()=>{cancel();paint()};all('[data-p]').forEach((b,i)=>b.onclick=()=>{cancel();set(...presets[i])});
 $('fit').onclick=()=>{if(anim){cancel();return}const start=performance.now();$('fit').textContent='■ Stop';const tick=now=>{const f=Math.min(1,(now-start)/4700);set(.23+.74*Math.min(1,f*1.3),.025+.38*(1-f)**2);if(f<1)anim=requestAnimationFrame(tick);else cancel()};anim=requestAnimationFrame(tick)};paint();
 const names=['Before','Stem only','BN only','L-TTA'],keys=['frozen','stem','bn','ltta'];
 const {stats,mean:errors,total,flips}=STUDY;
 const simple=(heads,rows)=>`<table><thead><tr>${heads.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${r[0]}</th>${r.slice(1).map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 $('ablate').innerHTML=simple(['Condition','Stem update','BN update','Mean error'],names.map((v,i)=>[v,i%2?'Yes':'No',i>=2?'Yes':'No',errors[i].toFixed(3)+'%']))+`<p class="finding">With BN statistics fixed, updating the stem changed ${flips[0].toLocaleString('en-US')} of 15,360 predicted labels. With BN statistics refreshed, it changed ${flips[1]}.</p><p class="note">The stem-only run used the same 20 batches and held-out images as the other conditions. We verified that the stem parameters changed and every other parameter and running statistic stayed fixed. This comparison measures the update, not the benefit of pretraining the wavelet stem.</p>`;
 $('cost').innerHTML=`<div class="scale"><strong>${(100*stats.ltta.params/total).toFixed(3)}%</strong><p>Only <b>${stats.ltta.params.toLocaleString('en-US')}</b> of ${total.toLocaleString('en-US')} parameters received gradients. Forward computation still runs through the backbone.</p></div>`+simple(['Condition','Gradient parameters','Time / batch','Peak memory'],keys.map((key,i)=>[names[i],stats[key].params.toLocaleString('en-US'),stats[key].ms.toFixed(1)+' ms',stats[key].mib.toFixed(1)+' MiB']))+`<p class="note">Median of 10 timed batches of 16 images each. Both BN-updating runs took longer here. A small parameter count alone does not guarantee a faster batch.</p>`;
})();
