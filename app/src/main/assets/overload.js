/* Progressive overload. OFF by default. Only pre-fills new workouts; history is never edited. */
const PO_DAY=864e5,PO_MIN=8,PO_TOP=12,PO_MAXSETS=5;
const po=()=>D.po||(D.po={on:false,ex:{}});
const poPick=(a,f)=>a.filter(f).map(s=>({kg:s.kg||'',reps:+s.reps||0,type:s.type||''}));
function poAnalyze(n){
 if(info(n).category=='cardio')return;
 const h=past(n);if(h.length<3)return;                 // needs 3 sessions
 const done=poPick(h[0].sets,s=>s.type!='W'&&s.type!='D'&&+s.reps>0);if(!done.length)return;
 const old=po().ex[n],now=Date.now();
 const s={t:h[0].t,good:old?.good||0,miss:old?.miss||0,addAt:old?.addAt||now,done,sets:done.map(x=>({...x})),note:'',
  warm:poPick(h[0].sets,x=>x.type=='W'),drop:poPick(h[0].sets,x=>x.type=='D')};
 if(h[0].t-h[1].t>14*PO_DAY){s.good=s.miss=0;s.note='Back after a break: same as last time'}
 else if(old&&done.some((x,k)=>+x.kg>+(old.sets[k]?.kg??x.kg))){s.good=s.miss=0;s.note='New weight: build from here'}
 else if(old&&!old.sets.every((t,k)=>done[k]&&done[k].reps>=t.reps&&+done[k].kg>=+t.kg)){
  s.good=0;s.miss++;s.sets=old.sets;s.note='Same target again';
  if(s.miss>=2){s.miss=0;s.sets=old.sets.map(t=>({...t,reps:Math.max(Math.min(t.reps,PO_MIN),t.reps-1)}));s.note='↓ A little easier today'}}
 else{s.good++;s.miss=0;
  const low=Math.min(...s.sets.map(x=>x.reps));
  if(low<PO_TOP){const i=s.sets.findIndex(x=>x.reps==low);s.sets[i].reps++;s.note=`↑ +1 rep on set ${i+1}`}
  else if(s.sets.length<PO_MAXSETS&&s.good>=6&&now-s.addAt>=21*PO_DAY){
   s.sets.push({...s.sets.at(-1),reps:PO_MIN});s.good=0;s.addAt=now;s.note='↑ +1 set'}
  else s.note='Hold: keep it solid'}
 po().ex[n]=s}
function poApply(e){const s=po().on&&po().ex[e.n];if(!s)return;
 const away=Date.now()-s.t>14*PO_DAY;
 e.sets=[...s.warm,...(away?s.done:s.sets),...s.drop].map(x=>({kg:x.kg,reps:x.reps||'',type:x.type,ok:false}))}
function poToggle(){const p=po();p.on=!p.on;p.ex={};
 if(p.on)new Set(D.history.flatMap(w=>w.ex.map(e=>e.n))).forEach(poAnalyze);   // one-time analysis
 save();draw()}
const poAdd=add;add=function(n){poAdd(n);poApply(D.now.ex.at(-1));save()};
const poBegin=begin;begin=function(i){const fresh=!D.now;poBegin(i);if(fresh&&D.now&&po().on){D.now.ex.forEach(poApply);save();draw()}};
const poFinish=finish;finish=function(){const c=D.history.length;poFinish();
 if(D.history.length>c&&po().on){new Set(D.history[0].ex.map(e=>e.n)).forEach(poAnalyze);save()}};
const poSettings=V.settings;V.settings=()=>poSettings()+'<h3>Progressive overload</h3>'+btn(po().on?'Progressive overload: ON':'Progressive overload: OFF','poToggle()',po().on?'w p':'w')+'<small>Needs 3 sessions per exercise. Adds reps first, then a set.</small>';
const poDraw=draw;draw=function(){poDraw();if(S.at(-1)[0]!='log'||!D.now||!po().on)return;
 document.querySelectorAll('#v a[data-n]').forEach(a=>{const s=po().ex[a.dataset.n];if(!s)return;
  const note=Date.now()-s.t>14*PO_DAY?'Back after a break: same as last time':s.note;
  a.parentNode.insertAdjacentHTML('afterend',`<small style="color:var(--g)">${esc(note)}</small>`)})};
draw();
