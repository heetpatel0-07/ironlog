/* IronLog plus: muscle picker, exercise records, triceps fix, share card, achievements */
document.head.insertAdjacentHTML('beforeend',`<style>
#msheet{position:fixed;inset:0;background:#0007;z-index:12;display:flex;align-items:flex-end}
#msheet .box{background:var(--bg);width:100%;max-height:82vh;display:flex;flex-direction:column;border-radius:22px 22px 0 0;animation:up .25s ease-out}
#msheet .scroll{overflow:auto;padding:0 14px 12px}#msheet h4{margin:14px 0;text-align:center}
.mg{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mg button{display:flex;align-items:center;gap:10px;text-align:left;text-transform:capitalize;min-height:64px;padding:8px;border:2px solid transparent}
.mg button.on{border-color:var(--g)}
.mg svg{width:48px;height:48px;flex:none;border-radius:50%;background:#f8f9fb}
.foot{display:flex;gap:10px;padding:10px 14px;border-top:1px solid var(--l)}.foot button{flex:1}
.gh{display:flex;justify-content:space-between;align-items:center}.gh b{font-size:18px}.gh button{background:none;color:var(--g)}
.pr{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory}.pr .c{flex:0 0 88%;scroll-snap-align:start;box-sizing:border-box}
.kv{display:flex;justify-content:space-between;padding:10px 0;text-transform:none}.kv b{color:var(--g);font-weight:500}
</style>`);

/* ---------- helpers ---------- */
function sheet(html){$('msheet')?.remove();const h=document.createElement('div');h.id='msheet';h.innerHTML=`<div class="box">${html}</div>`;h.onclick=e=>{if(e.target==h)h.remove()};document.body.append(h);return h}
function muscleCount(list){const c={};list.forEach(e=>{const x=info(e.n),n=e.sets.length;x.primaryMuscles.forEach(m=>c[m]=(c[m]||0)+n);(x.secondaryMuscles||[]).forEach(m=>c[m]=(c[m]||0)+n/2)});return c}

/* ---------- finish screen: same muscles as share card (triceps fix) ---------- */
const sumBase=V.summary;
V.summary=()=>sumBase().replace(/<svg class="anat"[\s\S]*?<\/svg>/,()=>body(muscleCount(D.history[0].ex)));

/* ---------- muscle group picker ---------- */
const CROP={front:'113 140 280 300',arms:'70 190 366 340',back:'566 140 280 300',legF:'133 400 240 320',legB:'586 400 240 320',calf:'586 590 240 290'};
const GROUPS={'Upper Body':{abdominals:'front',biceps:'front',chest:'front',forearms:'arms',lats:'back','lower back':'back',neck:'front',shoulders:'front',traps:'back',triceps:'back','middle back':'back'},
'Lower Body':{abductors:'legF',adductors:'legF',calves:'calf',glutes:'legB',hamstrings:'legB',quadriceps:'legF'}};
const thumb=(m,v)=>body({[m]:1}).replace(/viewBox="[^"]*"/,`viewBox="${CROP[v]}"`).replace(/style="[^"]*"/,'style="isolation:isolate"');
function muscleSheet(label){
 let pick=F.m;
 const known=Object.values(GROUPS).flatMap(Object.keys),other=MUS.filter(m=>!known.includes(m));
 const card=(m,v)=>`<button data-m="${m}">${v?thumb(m,v):''}<span>${m=='middle back'?'upper back':m}</span></button>`;
 const h=sheet(`<h4>Muscle Group</h4><div class="scroll">${Object.entries(GROUPS).map(([t,g])=>`<h3>${t}</h3><div class="mg">${Object.entries(g).filter(([m])=>MUS.includes(m)).map(([m,v])=>card(m,v)).join('')}</div>`).join('')}${other.length?`<h3>Other</h3><div class="mg">${other.map(m=>card(m)).join('')}</div>`:''}</div><div class="foot"><button id="mclear">Clear Filters</button><button class="p" id="mshow"></button></div>`);
 const paintPick=()=>{h.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m==pick));
  const n=all().filter(x=>x.name.toLowerCase().includes(F.q.toLowerCase())&&(!pick||x.primaryMuscles[0]==pick)&&(!F.e||x.equipment==F.e)).length;$('mshow').textContent=`Show ${n} results`};
 h.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{pick=pick==b.dataset.m?'':b.dataset.m;paintPick()});
 $('mclear').onclick=()=>{pick='';paintPick()};
 $('mshow').onclick=()=>{F.m=pick;label.textContent=pick||'All Muscles';$('list').innerHTML=rows(S.at(-1)[1]);h.remove()};
 paintPick()}

/* ---------- exercise summary: graph + records ---------- */
let exName='',exM=0,exR='3m',exP=null,exOpen=false;
const RANGE={'3m':'Last 3 months',year:'This year',all:'All time'};
const num=v=>+v||0,r2=v=>Math.round(v*100)/100,orm=s=>num(s.kg)*(1+num(s.reps)/30);
const work=e=>e.sets.filter(s=>s.type!='W');
const day=t=>new Date(t).toLocaleDateString('en',{month:'short',day:'numeric'});
const metrics=weighted=>weighted?[['Heaviest Weight',D.set.unit,s=>Math.max(0,...s.map(x=>num(x.kg)))],['One Rep Max',D.set.unit,s=>r2(Math.max(0,...s.map(orm)))],['Best Set Volume',D.set.unit,s=>Math.max(0,...s.map(x=>vol([x])))],['Session Volume',D.set.unit,s=>vol(s)],['Total Reps','reps',s=>s.reduce((t,x)=>t+num(x.reps),0)]]
 :[['Most Reps (Set)','reps',s=>Math.max(0,...s.map(x=>num(x.reps)))],['Session Reps','reps',s=>s.reduce((t,x)=>t+num(x.reps),0)]];
function graphEx(pts,unit){
 if(!pts.length)return'<div class="c"><small>No data in this period</small></div>';
 const vs=pts.map(p=>p.v),lo=Math.max(0,Math.min(...vs)-1),hi=Math.max(...vs)+1,i=Math.min(exP??pts.length-1,pts.length-1);
 const X=k=>pts.length<2?195:62+k*265/(pts.length-1),Y=v=>115-(v-lo)/(hi-lo||1)*100;
 return `<div class="gh"><span><b>${pts[i].v} ${unit}</b> <span style="color:var(--g)">${day(pts[i].t)}</span></span><button id="exrange">${RANGE[exR]} ⌄</button></div>
 <svg viewBox="0 0 340 138">${[hi,(hi+lo)/2,lo].map(v=>`<line x1="55" x2="335" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--l)"/><text x="50" y="${Y(v)+3}" text-anchor="end" font-size="9" fill="var(--m)">${r2(v)} ${unit}</text>`).join('')}
 <line x1="${X(i)}" x2="${X(i)}" y1="8" y2="118" stroke="var(--g)" opacity=".35"/><polyline fill="none" stroke="#1f9d55" stroke-width="2" points="${pts.map((p,k)=>X(k)+','+Y(p.v)).join(' ')}"/>
 ${pts.map((p,k)=>`<circle cx="${X(k)}" cy="${Y(p.v)}" r="${k==i?5:3}" fill="#1f9d55"/><circle data-p="${k}" cx="${X(k)}" cy="${Y(p.v)}" r="14" fill="transparent"/>`).join('')}
 <text x="62" y="133" font-size="9" fill="var(--m)">${day(pts[0].t)}</text><text x="335" y="133" text-anchor="end" font-size="9" fill="var(--m)">${day(pts.at(-1).t)}</text></svg>`}
function recordCard(title,h,weighted){
 const s=h.flatMap(work),u=D.set.unit,kv=(k,v)=>`<div class="kv"><span>${k}</span><b>${v}</b></div>`;
 const top=s.reduce((a,x)=>vol([x])>vol([a])?x:a,{});
 return `<div class="c"><small>${title}</small>`+(weighted
  ?kv('Heaviest Weight',Math.max(0,...s.map(x=>num(x.kg)))+u)+kv('Best 1RM',r2(Math.max(0,...s.map(orm)))+u)+kv('Best Set Volume',`${num(top.kg)}${u} × ${num(top.reps)}`)+kv('Best Session Volume',Math.max(0,...h.map(e=>vol(work(e))))+u)
  :kv('Best Set',Math.max(0,...s.map(x=>num(x.reps)))+' reps')+kv('Most Session Reps',Math.max(0,...h.map(e=>work(e).reduce((t,x)=>t+num(x.reps),0)))+' reps'))+'</div>'}
const exBase=V.ex;
V.ex=(n,t='Summary')=>{
 if(t!='Summary')return exBase(n,t);
 if(n!=exName){exName=n;exM=0;exR='3m';exP=null;exOpen=false}
 const x=info(n),h=past(n),sets0=h.flatMap(work),weighted=sets0.some(s=>num(s.kg)>0),M=metrics(weighted),m=M[exM]||M[0];
 const from=exR=='3m'?Date.now()-92*864e5:exR=='year'?new Date(new Date().getFullYear(),0,1).getTime():0;
 const pts=h.filter(e=>e.t>=from&&work(e).length).map(e=>({t:e.t,v:m[2](work(e))})).reverse();
 const year=new Date().getFullYear(),reps={};sets0.forEach(s=>{const r=num(s.reps);if(r)reps[r]=Math.max(reps[r]||0,num(s.kg))});
 const mc={};x.secondaryMuscles.forEach(k=>mc[k]=1);x.primaryMuscles.forEach(k=>mc[k]=3);
 return hdr(n)+'<div class="r">'+['Summary','History','How to'].map(k=>btn(k,`S.at(-1)[2]='${k}';draw()`,k==t?'p':'')).join('')+'</div>'
 +x.images.map(i=>`<img class="big" src="ex/${i}">`).join('')+`<h2>${esc(n)}</h2><small>Primary: ${x.primaryMuscles.join(', ')}<br>Secondary: ${x.secondaryMuscles.join(', ')||'-'}</small>`
 +graphEx(pts,m[1])+`<div class="chips">${M.map((k,i)=>btn(k[0],`exM=${i};exP=null;draw()`,k==m?'p':'')).join('')}</div>`
 +`<div class="gh"><h3>Personal Records</h3><button id="exhelp">?</button></div>`
 +(sets0.length?`<div class="pr">${recordCard('🏆 All time',h,weighted)}${h.some(e=>new Date(e.t).getFullYear()==year)?recordCard('🏅 '+year,h.filter(e=>new Date(e.t).getFullYear()==year),weighted):''}</div>`:'<div class="c"><small>No records yet</small></div>')
 +`<div class="gh"><h3>Set Records</h3><button onclick="exOpen=!exOpen;draw()">${exOpen?'⌃':'⌄'}</button></div>`
 +(exOpen?`<div class="kv"><span>Reps</span><span>Personal Best</span></div>`+(Object.entries(reps).map(([r,k])=>`<div class="kv"><span>${r}</span><span>${k?k+' '+D.set.unit:'Bodyweight'}</span></div>`).join('')||'<small>No sets yet</small>'):'')
 +`<h3>Muscles worked</h3>${body(mc)}`};

/* ---------- richer "Total lifted" share card ---------- */
const paintBase=paint;
paint=function(){
 paintBase();
 const w=D.history.find(x=>x.t==cardId),cv=$('deck')?.children[2];if(!w||!cv)return;
 const [bg,fg,mut]=THEMES[cardTheme],u=D.set.unit||'kg',s=sets(w),v=Math.round(vol(s)),reps=s.reduce((t,x)=>t+num(x.reps),0),g=cv.getContext('2d');
 const T=(t,x,y,size,col=fg,al='left',max=920)=>{g.font=`bold ${size}px sans-serif`;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y,max)};
 const box=(x,y,a,b,col)=>{g.fillStyle=col;g.beginPath();g.roundRect?g.roundRect(x,y,a,b,Math.min(24,b/2)):g.rect(x,y,a,b);g.fill()};
 const soft=cardTheme=='Light'?'#f1f3f5':'#ffffff1a';
 g.fillStyle=bg;g.fillRect(0,230,1080,990);
 T(v?'Total lifted':'Total reps',540,300,46,mut,'center');T(v?v+' '+u:reps,540,430,140,'#22c55e','center');
 const kg=u=='lb'?v*.4536:v,OBJ=[[100000,'🐋','blue whale'],[20000,'🚌','bus'],[5000,'🐘','elephant'],[2000,'🦏','rhino'],[1000,'🚗','small car'],[500,'🐄','cow'],[200,'🦁','lion'],[150,'🏍️','motorbike'],[70,'🐼','panda'],[30,'🐕','dog'],[4,'🐈','cat']];
 const o=v&&OBJ.find(a=>kg>=a[0]);
 if(o){const c=kg/o[0];T(o[1].repeat(Math.min(5,Math.max(1,Math.floor(c)))),540,585,120,fg,'center');T(`≈ ${c.toFixed(1)} × ${o[2]}`,540,665,48,fg,'center')}
 else T('💪🔥',540,600,130,fg,'center');
 [['⏱',w.min+' min','Time'],['🔁',reps,'Reps'],['📋',s.length,'Sets'],['🔥',w.calories||0,'kcal']].forEach(([i,val,k],j)=>{const x=80+j*234;box(x,710,218,190,soft);T(i,x+109,768,44,fg,'center');T(val,x+109,835,46,fg,'center',200);T(k,x+109,880,30,mut,'center')});
 const mc=Object.entries(muscleCount(w.ex)).sort((a,b)=>b[1]-a[1]),total=mc.reduce((t,a)=>t+a[1],0)||1;
 T('MUSCLES WORKED',80,965,32,mut);
 mc.slice(0,4).forEach(([name,val],j)=>{const y=1010+j*52,p=val/total;T(name.toUpperCase(),80,y+12,28,fg,'left',270);box(370,y-10,560,26,soft);box(370,y-10,Math.max(26,560*val/mc[0][1]),26,'#22c55e');T(Math.round(p*100)+'%',1000,y+12,28,mut,'right')});
};

/* ---------- home workout achievements ---------- */
let tally=null;
const home=n=>['body only','other',null,undefined].includes(info(n).equipment);
function stats(){if(tally)return tally;
 const t={workouts:D.history.length,homeW:0,reps:0,sets:0,min:0,kcal:0,streak:streak(),early:0,night:0},seen=new Set();
 const KIND={push:/push.?up/i,squat:/squat/i,lunge:/lunge/i,pull:/pull.?up|chin.?up/i,dip:/\bdips?\b/i,sit:/sit.?up|crunch/i,leg:/leg raise/i,bridge:/bridge|hip raise/i,climb:/mountain climber/i,burpee:/burpee/i,calf:/calf raise/i,plank:/plank/i};
 Object.keys(KIND).forEach(k=>t[k]=0);
 D.history.forEach(w=>{const h=new Date(w.t).getHours();t.min+=num(w.min);t.kcal+=num(w.calories);if(h<8)t.early++;if(h>=20)t.night++;
  let allHome=w.ex.length>0;
  w.ex.forEach(e=>{seen.add(e.n);const r=e.sets.reduce((a,s)=>a+num(s.reps),0),isHome=home(e.n);t.reps+=r;t.sets+=e.sets.length;if(!isHome){allHome=false;return}
   Object.entries(KIND).forEach(([k,re])=>{if(re.test(e.n))t[k]+=k=='plank'?e.sets.length:r})});
  if(allHome)t.homeW++});
 t.uniq=seen.size;return tally=t}
ACH.forEach(a=>a[4]='Starter');
[['push','Push-up','push-ups',[10,50,250,500,2500,5000,7500,10000,15000,25000]],['squat','Squat','home squats',[25,100,500,1000,2500,5000,10000]],['lunge','Lunge','lunges',[25,100,300,1000,2500]],['pull','Pull-up','pull-ups',[5,25,50,100,250,500,1000]],['dip','Dip','dips',[10,50,100,250,500,1000]],['sit','Core','sit-ups or crunches',[25,100,1000,2500,5000]],['leg','Leg Raise','leg raises',[25,100,250,500,1000]],['bridge','Bridge','glute bridges',[25,100,250,500,1000]],['climb','Climber','mountain climbers',[50,100,500,1000]],['burpee','Burpee','burpees',[10,50,100,500,1000]],['calf','Calf','calf raises',[50,200,500,1000,2500]],['plank','Plank','plank sets',[5,25,50,100,250]],
['homeW','Home Hero','home-only workouts',[1,5,10,25,50,100,200,365]],['workouts','Dedication','workouts',[5,25,75,150,250,365]],['reps','Rep Count','total reps',[100,500,1000,2500,10000,25000,50000,100000]],['sets','Set Builder','sets',[50,100,250,500,1000,2500,5000]],['min','Time Under Work','training minutes',[60,300,1000,3000,6000]],['kcal','Burner','estimated kcal',[500,1000,5000,10000,25000]],['streak','Consistency','week streak',[2,8,12,26,52]],['uniq','Explorer','different exercises',[5,10,25,50,100]],['early','Early Bird','workouts before 8 AM',[1,5,25,50]],['night','Night Owl','workouts after 8 PM',[1,5,25,50]]]
.forEach(([k,name,unit,tiers])=>tiers.forEach((n,i)=>ACH.push([`${name} ${['I','II','III','IV','V','VI','VII','VIII','IX','X'][i]}`,`${n.toLocaleString('en')} ${unit}`,()=>stats()[k],n,name])));
V.badges=()=>{const g={};ACH.forEach((a,i)=>(g[a[4]]=g[a[4]]||[]).push([a,i,Math.min(a[2](),a[3])]));
 return hdr('Achievements')+`<div class="c"><b>${earned().length} / ${ACH.length}</b> unlocked<div class="goal" style="width:${earned().length/ACH.length*100}%"></div></div>`
 +Object.entries(g).map(([name,l])=>`<h3>${name} · ${l.filter(([a,,v])=>v>=a[3]).length}/${l.length}</h3><div class="badges">${l.map(([a,i,v])=>`<div><div class="${v<a[3]?'lock':''}">${badge(i)}</div><b>${a[0]}</b><br><small>${a[1]}<br>${Math.round(v)}/${a[3]}</small></div>`).join('')}</div>`).join('')};
/* one popup that shows every achievement unlocked in the batch */
celebrate=function(){if($('win'))return;const fresh=earned().filter(x=>!D.got.includes(x));if(!fresh.length)return;D.got.push(...fresh);save();
 const o=document.createElement('div');o.id='win';
 o.innerHTML=`<small style="color:#fbbf24">${fresh.length>1?fresh.length+' ACHIEVEMENTS':'ACHIEVEMENT'} UNLOCKED</small><div style="overflow-y:auto;max-height:65vh;min-height:0">${fresh.map(n=>{const i=ACH.findIndex(a=>a[0]==n);return `<div style="margin:12px 0">${badge(i)}<h2>${n}</h2><div>${ACH[i][1]}</div></div>`}).join('')}</div><button class="p">Awesome!</button>`;
 o.querySelector('button').onclick=()=>o.remove();document.body.append(o)};
if(!D.ach2){D.got=[...new Set([...(D.got||[]),...earned()])];D.ach2=1;save()}

/* ---------- screen hooks ---------- */
const plusDraw=draw;
draw=function(){tally=null;$('msheet')?.remove();plusDraw();const v=S.at(-1)[0],el=$('v');
 if(v=='lib'){const s=[...el.querySelectorAll('select')].find(s=>s.options[0].text=='All Muscles'),b=s?.nextElementSibling;if(b)b.onclick=()=>muscleSheet(b)}
 /* workout screen: remove live calories + muscle map */
 const map=$('il-live-anatomy');if(map){const h=map.previousElementSibling;h.previousElementSibling.remove();h.remove();map.remove()}
 if(v=='ex'){el.querySelectorAll('[data-p]').forEach(c=>c.onclick=()=>{exP=+c.dataset.p;draw()});
  const r=$('exrange');if(r)r.onclick=()=>{const h=sheet(`<div class="scroll" style="padding-top:12px">${Object.entries(RANGE).map(([k,l])=>`<button class="w ${k==exR?'p':''}" data-r="${k}">${l}</button>`).join('')}</div>`);h.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{exR=b.dataset.r;exP=null;draw()})};
  const q=$('exhelp');if(q)q.onclick=()=>{const h=sheet(`<div class="scroll" style="padding-top:14px;text-align:center">${[['Heaviest Weight','The most weight you have lifted in one set.'],['Best 1RM','Estimated one-rep max, worked out from weight and reps.'],['Best Set Volume','Your biggest single set: weight × reps.'],['Best Session Volume','The most total weight in one workout for this exercise.']].map(([a,b])=>`<p><b>${a}</b><br><small>${b}</small></p>`).join('')}<button class="w p">OK</button></div>`);h.querySelector('button').onclick=()=>h.remove()}}};
draw();
