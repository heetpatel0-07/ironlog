/* Hold timer, muscle recovery, sleep log and daily readiness. All data lives in D, so backup includes it. */
(()=>{
const H=36e5,day=t=>new Date(t).toDateString(),avg=a=>a.reduce((x,y)=>x+y,0)/a.length,
box=s=>`<div class="c">${s}</div>`,bar=(p,c)=>`<div style="height:8px;border-radius:8px;background:var(--s)"><div style="width:${p}%;height:8px;border-radius:8px;background:${c}"></div></div>`,
col=p=>p>=90?'#1f9d55':p>=75?'#2f80ed':p>=50?'#d9a400':p>=25?'#f2751a':'#e0384a',
word=p=>p>=90?'Ready':p>=75?'Almost recovered':p>=50?'Recovering':p>=25?'Low recovery':'High fatigue';

/* ---------- muscle recovery ---------- */
const M={Chest:24,'Front delts':20,'Side delts':20,'Rear delts':20,Biceps:20,Triceps:20,Forearms:20,Abs:20,Traps:20,Lats:24,'Middle back':24,'Lower back':24,Glutes:24,Quads:24,Hamstrings:24,Adductors:24,Calves:20};
const NAME={chest:'Chest',biceps:'Biceps',triceps:'Triceps',forearms:'Forearms',abdominals:'Abs',traps:'Traps',lats:'Lats','middle back':'Middle back','lower back':'Lower back',glutes:'Glutes',quadriceps:'Quads',hamstrings:'Hamstrings',adductors:'Adductors',calves:'Calves'};
/* custom plan exercises that have no library entry */
const FIX=[[/handstand|planche/i,['Front delts'],['Triceps','Abs','Forearms']],[/squeeze press/i,['Chest'],['Triceps']],[/pull-?up/i,['Lats'],['Biceps','Middle back']],[/support hold/i,['Triceps'],['Chest','Abs']],[/pistol/i,['Quads'],['Glutes','Hamstrings']],[/l-sit|leg lift|side plank/i,['Abs'],[]],[/romanian/i,['Hamstrings'],['Glutes','Lower back']],[/rear delt/i,['Rear delts'],['Middle back']],[/close-grip push/i,['Triceps'],['Chest','Front delts']],[/overhead triceps/i,['Triceps'],[]]];
function muscles(n){const f=!LIB.some(x=>x.name==n)&&FIX.find(x=>x[0].test(n)),o={};
 const put=(m,w)=>{if(m=='shoulders')m=/rear|reverse/i.test(n)?'Rear delts':/lateral/i.test(n)?'Side delts':'Front delts';else m=NAME[m]||m;if(M[m])o[m]=Math.max(o[m]||0,w)};
 if(/warm-?up/i.test(n))return o;
 if(f){f[1].forEach(m=>put(m,1));f[2].forEach(m=>put(m,.5))}else{const x=info(n);x.primaryMuscles.forEach(m=>put(m,1));x.secondaryMuscles.forEach(m=>put(m,.5))}return o}
/* fatigue in "hard sets": halves every half-life. 12 fresh sets = 0% recovered */
function recovery(at=Date.now()){const r={};Object.keys(M).forEach(m=>r[m]={f:0,last:0,sets:0,ex:[]});
 D.history.filter(w=>w.t<=at).sort((a,b)=>a.t-b.t).forEach(w=>w.ex.forEach(e=>{const sets=e.sets.filter(s=>s.ok!==false&&s.type!='W'),load=sets.reduce((a,s)=>a+(s.type=='F'?1.3:1),0);if(!load)return;
  for(const [m,c] of Object.entries(muscles(e.n))){const x=r[m];if(x.last!=w.t){x.last=w.t;x.sets=0;x.ex=[]}x.sets+=sets.length;x.ex.push(e.n);x.f+=load*c*2**(-(at-w.t)/H/M[m])}}));
 for(const m in r){const x=r[m];x.p=Math.round(100-Math.min(100,x.f/12*100));x.wait=x.p>=90?0:Math.ceil(M[m]*Math.log2(x.f/1.2))}return r}
const PART={Chest:['chest',0],'Front delts':['shoulders',0],Biceps:['biceps',0],Forearms:['forearms',0],Quads:['quadriceps',0],Adductors:['adductors',0],Calves:['calves',0,1],Traps:['traps',1],'Rear delts':['shoulders',1],Lats:['lats',1],'Middle back':['middle back',1],'Lower back':['lower back',1],Triceps:['triceps',1],Glutes:['glutes',1],Hamstrings:['hamstrings',1]};
function map(r){let s='';const add=(list,mid,m)=>[].concat(list||[]).forEach(q=>[curve(q),curve(q,mid)].forEach(d=>s+=`<path d="${d}" fill="${col(r[m].p)}" fill-opacity=".55" onclick="go('muscle','${m}')"/>`));
 for(const [m,[k,back,both]] of Object.entries(PART)){if(!back)add(AF[k],506,m);if(back||both)add(AB[k],1412,m)}
 s+=`<path d="${curve(ABS)}" fill="${col(r.Abs.p)}" fill-opacity=".55" onclick="go('muscle','Abs')"/>`;
 return `<svg viewBox="65 55 830 875" style="width:100%;background:#f8f9fb;border-radius:14px"><image href="${ANAT}" width="997" height="991"/>${s}</svg>`}
V.rec=()=>{const r=recovery();return hdr('Muscle recovery')+'<small>Estimates from your logged sets. Tap a muscle.</small>'+map(r)+Object.entries(r).map(([m,x])=>`<div class="c" onclick="go('muscle','${m}')"><b>${m}</b> · ${x.p}% · ${word(x.p)}${bar(x.p,col(x.p))}</div>`).join('')};
V.muscle=m=>{const x=recovery()[m],s=D.sore?.[m];return hdr(m)+box(`<h2 style="color:${col(x.p)}">${x.p}% · ${word(x.p)}</h2>`+(x.last?`Last trained: ${day(x.last)}<br>${x.sets} sets: ${esc(uniq(x.ex).join(', '))}<br>${x.wait?`About ${x.wait} h to 90%`:'At or above 90%'}`:'No logged sets yet'))+
 '<h3>Past 7 days</h3>'+chart([6,5,4,3,2,1,0].map(d=>recovery(Date.now()-d*24*H)[m].p))+`<h3>Soreness today</h3><div class="r">${['None','Mild','Medium','Severe'].map((l,i)=>btn(l,`setSore('${m}',${i})`,s&&day(s.t)==day(Date.now())&&s.v==i?'p':'')).join('')}</div>`};
window.setSore=(m,v)=>{(D.sore=D.sore||{})[m]={v,t:Date.now()};save();draw()};

/* ---------- sleep (manual log) ---------- */
const goal=()=>D.set.sleepGoal||8,hrs=s=>(s.b-s.a-(s.awake||0))/H,hm=h=>`${Math.floor(h)}h ${Math.round(h%1*60)%60}m`;
const night=d=>(D.sleep||[]).filter(s=>day(s.b)==d);
function sleepScore(t=Date.now()){const n=night(day(t));if(!n.length)return null;const h=n.reduce((a,s)=>a+hrs(s),0),dur=Math.min(1,h/goal())*100;
 /* bedtime spread of the main sleeps in the last 7 days, measured from noon so midnight does not wrap */
 const beds=[0,1,2,3,4,5,6].map(i=>night(day(t-i*24*H)).sort((a,b)=>hrs(b)-hrs(a))[0]).filter(Boolean).map(s=>{const d=new Date(s.a);return((d.getHours()+12)%24)+d.getMinutes()/60});
 const con=beds.length>2?Math.max(0,100-avg(beds.map(b=>Math.abs(b-avg(beds))))*40):null;
 /* continuity and stages count only when the source app recorded stages */
 const st=n.filter(s=>s.stages),total=k=>st.reduce((a,s)=>a+s[k],0),asleep=st.reduce((a,s)=>a+hrs(s)*H,0);
 const cont=st.length?Math.max(0,100-total('awake')/st.reduce((a,s)=>a+s.b-s.a,0)*400):null,
 stage=st.length&&total('deep')+total('rem')?Math.min(100,(total('deep')+total('rem'))/asleep/.4*100):null;
 const parts=[[dur,50],[con,25],[cont,15],[stage,10]].filter(p=>p[0]!=null);
 return{h,con,cont,stage,score:Math.round(parts.reduce((a,p)=>a+p[0]*p[1],0)/parts.reduce((a,p)=>a+p[1],0))}}
const STAGE=[['deep','Deep','#4338ca'],['rem','REM','#a855f7'],['light','Light','#38bdf8'],['other','Asleep','#94a3b8'],['awake','Awake','#f59e0b']];
const stageBar=s=>`<div style="display:flex;height:12px;border-radius:8px;overflow:hidden;margin:8px 0">${STAGE.map(([k,,c])=>`<div style="flex:${s[k]||0};background:${c}"></div>`).join('')}</div><small>${STAGE.filter(([k])=>s[k]).map(([k,n,c])=>`<span style="color:${c}">●</span> ${n} ${hm(s[k]/H)}`).join(' · ')}</small>`;
window.syncSleep=()=>window.Android?.syncSleep?Android.syncSleep():alert('Install the new APK to import sleep.');
/* replace earlier imports in the window, so edits and deletions in Health Connect carry over */
window.onSleep=d=>{if(d.error)return alert(d.error);
 const keep=(D.sleep||[]).filter(x=>!x.src||x.b<d.from);
 d.list.map(r=>{const t={deep:0,rem:0,light:0,other:0,awake:0};r.stages.forEach(([type,ms])=>t[{1:'awake',3:'awake',7:'awake',4:'light',5:'deep',6:'rem'}[type]||'other']+=ms);
  return{a:r.a,b:r.b,src:r.src,note:'',stages:r.stages.length>0,...t}}).sort((a,b)=>b.stages-a.stages||(b.b-b.a)-(a.b-a.a))
 .forEach(x=>{if(!keep.some(k=>x.a<k.b&&x.b>k.a))keep.push(x)});
 const n=keep.filter(x=>x.src).length;D.sleep=keep;save();draw();alert(d.list.length?`${n} imported sleep sessions.`:'No sleep found in Health Connect for the last 30 days.')}
const local=t=>new Date(t-new Date(t).getTimezoneOffset()*6e4).toISOString().slice(0,16);
let edit=0;
V.sleep=()=>{const s=sleepScore(),all=(D.sleep||[]).slice().sort((a,b)=>b.a-a.a),e=all.find(x=>x.a==edit),days=[...Array(30)].map((_,i)=>night(day(Date.now()-(29-i)*24*H)).reduce((a,x)=>a+hrs(x),0)),week=days.slice(-7).filter(Boolean);
 return hdr('Sleep')+btn('⟳ Import from Health Connect','syncSleep()','w p')+box(s?`<h2>${s.score}/100 · ${hm(s.h)}</h2>Goal ${goal()}h (${s.h>=goal()?'+':'−'}${hm(Math.abs(s.h-goal()))})<br><small>Consistency: ${s.con==null?'needs 3 nights':Math.round(s.con)+'/100'}${s.cont==null?'. No stage data.':` · Continuity: ${Math.round(s.cont)}/100`}</small>`:'No sleep logged for today')+
 box(`<b>${e?'Edit':'Log'} sleep or nap</b><small>Bedtime</small><input class="w" type="datetime-local" id="sa" value="${local(e?e.a:Date.now()-8*H)}"><small>Wake-up</small><input class="w" type="datetime-local" id="sb" value="${local(e?e.b:Date.now())}"><input class="w" id="sn" placeholder="Note (optional)" value="${esc(e?.note||'')}">${btn('Save','saveSleep()','w p')}<small>Goal hours</small><input class="w" type="number" value="${goal()}" onchange="D.set.sleepGoal=+this.value||8;save();draw()">`)+
 `<h3>30 days · 7-day average ${week.length?hm(avg(week)):'-'}</h3>`+chart(days)+all.slice(0,30).map(x=>box(`<b>${day(x.b)}</b> · ${hm(hrs(x))}<br><small>${new Date(x.a).toLocaleTimeString([],{timeStyle:'short'})} to ${new Date(x.b).toLocaleTimeString([],{timeStyle:'short'})} ${esc(x.note)}<br>${x.src?'Imported from '+esc(x.src):'Manual'}</small>${x.stages?stageBar(x):''}${x.src?'':`<div class="r">${btn('Edit',`editSleep(${x.a})`)}${btn('Delete',`delSleep(${x.a})`)}</div>`}`)).join('')};
window.saveSleep=()=>{const a=+new Date($('sa').value),b=+new Date($('sb').value),rest=(D.sleep||[]).filter(x=>x.a!=edit);
 if(!(b>a)||b-a>20*H||b>Date.now()+6e4)return alert('Check the bedtime and wake-up time.');if(rest.some(x=>a<x.b&&b>x.a))return alert('This overlaps another sleep entry.');
 D.sleep=[...rest,{a,b,note:$('sn').value}];edit=0;save();draw()};
window.editSleep=a=>{edit=a;draw();scrollTo(0,0)};
window.delSleep=a=>{if(confirm('Delete this entry?')){D.sleep=D.sleep.filter(x=>x.a!=a);save();draw()}};

/* ---------- readiness ---------- */
function readiness(){const r=recovery(),s=sleepScore(),now=Date.now(),parts=[];
 const count=(from,to)=>D.history.filter(w=>w.t>=now-from*24*H&&w.t<now-to*24*H).reduce((a,w)=>a+sets(w).length,0);
 const old=D.history.length?Math.min(3,Math.ceil(((now-Math.min(...D.history.map(w=>w.t)))/H/24-7)/7)):0,base=old>0?count(7+old*7,7)/old:0;
 const c=D.energy&&day(D.energy.t)==day(now)?D.energy.v:null;
 parts.push(['Sleep',40,s&&s.score],['Muscle recovery',35,D.history.length?Math.round(avg(Object.values(r).map(x=>x.p))):null],
  ['Training load',15,base?Math.round(Math.max(0,100-Math.max(0,count(7,0)/base-1)*100)):null],['Energy',10,c&&c*20]);
 const have=parts.filter(p=>p[2]!=null),score=have.length?Math.round(have.reduce((a,p)=>a+p[1]*p[2],0)/have.reduce((a,p)=>a+p[1],0)):null;
 const groups={Chest:['Chest'],Back:['Lats','Middle back'],Shoulders:['Front delts','Side delts','Rear delts'],Legs:['Quads','Hamstrings','Glutes']};
 const best=Object.entries(groups).map(([g,l])=>[g,Math.round(avg(l.map(m=>r[m].p)))]).sort((a,b)=>b[1]-a[1]);
 return{parts,score,best,r}}
const level=n=>n>=90?'Excellent':n>=75?'Good':n>=60?'Moderate':n>=40?'Low':'Very low';
V.ready=()=>{const x=readiness();return hdr('Daily readiness')+box(x.score==null?'Log a workout, sleep or energy to get a score':`<h2>${x.score}/100 · ${level(x.score)}</h2>`+x.parts.map(([n,,v])=>`${n}: ${v==null?'<small>no data yet</small>':v+'/100'+bar(v,col(v))}`).join('<br>'))+
 `<h3>Energy today</h3><div class="r">${[1,2,3,4,5].map(n=>btn(n,`setEnergy(${n})`,D.energy?.v==n&&day(D.energy.t)==day(Date.now())?'p':'')).join('')}</div>`+
 (D.history.length?'<h3>Most recovered</h3>'+box(x.best.map(([g,p])=>`${g}: ${p}%`).join('<br>')):'')+'<small>A wellness estimate, not medical advice. Train what you choose.</small>'};
window.setEnergy=v=>{D.energy={v,t:Date.now()};save();draw()};

/* ---------- hold timer ---------- */
let run;
window.holdStart=(i,j)=>{const e=D.now.ex[i],t=D.now.target?.[e.n]||'',nums=(t.split('×')[1]||'').match(/\d+/g),want=+e.sets[j].reps>1?+e.sets[j].reps:nums?nums.at(-1)*(/min/.test(t)?60:1):30,sides=/each side/.test(t)?2:1;
 let side=1,start=Date.now()+5000;const o=document.createElement('div');o.id='win';
 o.innerHTML=`<h2>${esc(e.n)}</h2><small></small><b style="font-size:72px"></b><button class="p">Stop and save</button><button>Cancel</button>`;document.body.append(o);
 const [label,num]=[o.querySelector('small'),o.querySelector('b')],[stop,cancel]=o.querySelectorAll('button');
 const close=()=>{clearInterval(run);o.remove()};
 const done=sec=>{close();const s=e.sets[j];s.reps=String(sec);s.kg='';if(!s.ok)tick(i,j);else{save();draw()}};
 const step=()=>{const el=(Date.now()-start)/1000;label.textContent=(el<0?'Get ready':'Hold')+(sides>1?` · side ${side} of 2`:'');num.textContent=Math.ceil(el<0?-el:Math.max(0,want-el));
  if(el>=want){navigator.vibrate?.([300,100,300]);if(side<sides){side++;start=Date.now()+5000}else done(want)}};
 stop.onclick=()=>{const el=Math.round((Date.now()-start)/1000);el>0?done(Math.min(el,want)):close()};cancel.onclick=close;run=setInterval(step,200);step()};
const timed=n=>!isCardio(n)&&(/sec|min/.test(D.now.target?.[n]||'')||/hold|plank|l-sit|planche lean|warm-?up/i.test(n));

/* ---------- screen hooks ---------- */
const base=draw;draw=function(){base();const v=S.at(-1)[0],el=$('v');
 if(v=='log'&&D.now){const inputs=[...el.querySelectorAll('input[type=number]')];let k=0;
  D.now.ex.forEach((e,i)=>e.sets.forEach((s,j)=>{const kg=inputs[k++],reps=inputs[k++];if(!reps||!timed(e.n))return;
   const head=!j&&kg.parentNode.previousElementSibling;if(head)[...head.children].forEach(c=>{if(c.textContent=='REPS')c.textContent='SEC';if(/^(KG|LB)$/i.test(c.textContent))c.textContent='TIMER'});
   reps.placeholder='sec';const b=document.createElement('button');b.textContent='▶ Start';b.className=kg.className;b.onclick=()=>holdStart(i,j);kg.replaceWith(b)}))}
 /* the Profile tab is the "prof" view: add the three screens to its Dashboard grid */
 const grid=v=='prof'&&el.querySelector('.tiles');
 if(grid){const x=readiness(),s=sleepScore();
  /* copy an existing tile so size, icon and colours match */
  const add=(label,to,path)=>{const t=grid.firstElementChild.cloneNode(true);t.setAttribute('onclick',`go('${to}')`);t.querySelector('path').setAttribute('d',path);
   [...t.childNodes].filter(c=>c.nodeName.toLowerCase()!='svg').forEach(c=>c.remove());t.append(label);grid.append(t)};
  add('Recovery'+(D.history.length?` ${x.parts[1][2]}%`:''),'rec','M3 12h4l2-6 4 12 2-6h6');
  add('Sleep'+(s?` ${hm(s.h)}`:''),'sleep','M20 14A8 8 0 0110 4a8 8 0 1010 10z');
  add('Readiness'+(x.score==null?'':` ${x.score}`),'ready','M12 3a9 9 0 100 18 9 9 0 000-18M8 12l3 3 5-6')}};
/* ---------- recovery time and time left ---------- */
const span=h=>h>=24?`${h/24|0}d ${h%24}h`:`${h}h`;
const times=(m,x)=>{if(!x.last)return 'Not trained yet';
 const gone=(Date.now()-x.last)/H,total=Math.max(0,Math.round(gone+M[m]*Math.log2(x.f/1.2))),left=Math.max(0,Math.ceil(total-gone));
 return `Recovery time: ${total?span(total):'light session, no wait'}<br>`+(left?`⏳ ${span(left)} left · ready ${new Date(Date.now()+left*H).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'})}`:'✅ Ready now')};
/* summary ring, body map, then only the muscles that still need rest; ready ones become small chips */
const ring=(p,size,c)=>`<div style="flex:none;width:${size}px;height:${size}px;border-radius:50%;background:conic-gradient(${c} ${p*3.6}deg,var(--l) 0);display:grid;place-items:center"><div style="width:${size-12}px;height:${size-12}px;border-radius:50%;background:var(--bg);display:grid;place-items:center;font-weight:800;font-size:${size/4.2}px">${p}%</div></div>`;
V.rec=()=>{const all=Object.entries(recovery()),rest=all.filter(([,x])=>x.p<90).sort((a,b)=>a[1].p-b[1].p),ready=all.filter(([,x])=>x.p>=90),score=Math.round(avg(all.map(([,x])=>x.p)));
 const next=rest.slice().sort((a,b)=>a[1].wait-b[1].wait)[0];
 return hdr('Muscle recovery')+
 `<div class="c" style="display:flex;gap:16px;align-items:center">${ring(score,96,col(score))}<div><b style="font-size:20px">${word(score)}</b><br><small>${ready.length} of ${all.length} muscles ready${next?`<br>Next: ${next[0]} in ${span(next[1].wait)}`:''}</small></div></div>`+
 map(Object.fromEntries(all))+
 `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:8px 0;font-size:12px">${[[95,'Ready'],[80,'Almost'],[60,'Recovering'],[30,'Low'],[10,'Fatigued']].map(([p,n])=>`<span><span style="color:${col(p)}">●</span> ${n}</span>`).join('')}</div>`+
 (rest.length?`<h3>Needs rest · ${rest.length}</h3>`+rest.map(([m,x])=>`<div class="c" onclick="go('muscle','${m}')" style="display:flex;gap:14px;align-items:center;border-left:5px solid ${col(x.p)}">${ring(x.p,62,col(x.p))}<div style="flex:1"><b style="font-size:17px">${m}</b><br><span style="color:${col(x.p)};font-size:13px;font-weight:700">${word(x.p)}</span><br><small>${times(m,x)}</small></div><span style="font-size:22px;color:var(--m)">›</span></div>`).join(''):'')+
 `<h3>Ready to train · ${ready.length}</h3><div style="display:flex;flex-wrap:wrap;gap:8px">${ready.map(([m])=>`<span onclick="go('muscle','${m}')" style="padding:9px 14px;border-radius:20px;border:1px solid #1f9d55;background:#1f9d5518;font-size:14px;font-weight:600">✓ ${m}</span>`).join('')}</div><p><small>Estimates from your logged sets. “Ready” means 90%.</small></p>`};
const detail=V.muscle;
V.muscle=m=>detail(m).replace('<div class="c">',()=>box(times(m,recovery()[m]))+'<div class="c">');

/* ---------- home and lock screen widgets (2×2 pictures) ---------- */
const pic=new Image();pic.src=ANAT;
function widgets(){if(!window.Android?.widget||!pic.complete)return;
 const dark=D.set.dark,fg=dark?'#fff':'#111',dim='#8a8f98',track=dark?'#33363d':'#e8eaed',green='#1f9d55';
 const c=document.createElement('canvas');c.width=c.height=400;const g=c.getContext('2d');
 const text=(t,x,y,s,color=fg,align='left',max=360)=>{g.fillStyle=color;g.font=`bold ${s}px sans-serif`;g.textAlign=align;g.fillText(t,x,y,max)};
 const box=(x,y,w,h,color,r=8)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const make=(name,title,paint)=>{g.clearRect(0,0,400,400);box(0,0,400,400,dark?'#17181c':'#fff',48);text(title,28,48,28,dim);paint();Android.widget(name,c.toDataURL('image/png').split(',')[1])};
 const ring=(p,color,label)=>{g.lineWidth=30;g.lineCap='round';[[1,track],[p/100,color]].forEach(([f,s])=>{g.strokeStyle=s;g.beginPath();g.arc(200,215,125,-Math.PI/2,-Math.PI/2+f*Math.PI*2);g.stroke()});text(label,200,240,72,fg,'center')};
 const body=paint=>{g.save();box(20,62,360,322,'#f8f9fb',24);g.clip();g.translate(48,68);g.scale(.353,.353);g.translate(-65,-55);g.drawImage(pic,0,0,997,991);g.globalAlpha=.6;
  const fill=(d,m)=>{const color=paint(m);if(color){g.fillStyle=color;g.fill(new Path2D(d))}};
  for(const [m,[k,back,both]] of Object.entries(PART)){const add=(list,mid)=>[].concat(list||[]).forEach(q=>{fill(curve(q),m);fill(curve(q,mid),m)});if(!back)add(AF[k],506);if(back||both)add(AB[k],1412)}
  fill(curve(ABS),'Abs');g.restore()};
 const r=recovery(),now=Date.now(),week=D.history.filter(w=>w.t>now-7*24*H),x=readiness(),s=sleepScore();
 make('muscle','Muscle recovery',()=>body(m=>col(r[m].p)));
 const done={};week.forEach(w=>w.ex.forEach(e=>Object.entries(muscles(e.n)).forEach(([m,k])=>done[m]=(done[m]||0)+k*e.sets.filter(v=>v.ok!==false).length)));
 make('week','Trained this week',()=>body(m=>done[m]?(done[m]>=10?'#0b6b34':done[m]>=5?'#1f9d55':'#7ddc9f'):null));
 make('calendar',new Date().toLocaleString([],{month:'long',year:'numeric'}),()=>{const d=new Date(),y=d.getFullYear(),mo=d.getMonth(),first=new Date(y,mo,1).getDay(),trained=new Set(D.history.map(w=>day(w.t)));
  [...'SMTWTFS'].forEach((t,i)=>text(t,46+i*51,90,22,dim,'center'));
  for(let n=1;n<=new Date(y,mo+1,0).getDate();n++){const p=first+n-1,cx=46+p%7*51,cy=128+(p/7|0)*48,hit=trained.has(day(new Date(y,mo,n)));if(hit||n==d.getDate())box(cx-21,cy-27,42,38,hit?green:track,12);text(n,cx,cy,22,hit?'#fff':fg,'center')}});
 make('sleep','Sleep',()=>{text(s?hm(s.h):'No log today',28,120,56);text(s?`Score ${s.score}`:'Tap to add',28,156,26,dim);
  for(let i=0;i<7;i++){const h=night(day(now-(6-i)*24*H)).reduce((a,v)=>a+hrs(v),0),px=Math.min(1,h/10)*180;box(30+i*50,364-Math.max(8,px),38,Math.max(8,px),h>=goal()?green:h?'#4f8cff':track)}});
 make('stats','Last 7 days',()=>{const list=week.flatMap(w=>sets(w));[['Workouts',week.length],['Sets',list.length],['Volume kg',Math.round(list.reduce((a,v)=>a+(+v.kg||0)*(+v.reps||0),0))],['Minutes',week.reduce((a,w)=>a+(w.min||0),0)]].forEach(([n,v],i)=>{const px=28+i%2*180,py=145+(i/2|0)*155;text(v,px,py,64,fg,'left',165);text(n,px,py+36,24,dim)})});
 if(V.rank)make('rank','Rank',()=>{const h=new DOMParser().parseFromString(V.rank(),'text/html'),hero=h.querySelector('.hero'),p=parseFloat(hero?.querySelector('.bar i')?.style.width)||0;
  text(hero?.querySelector('h1')?.textContent||'-',200,180,56,fg,'center');text(hero?.querySelector('b')?.textContent||'',200,235,36,dim,'center');box(40,290,320,26,track,13);box(40,290,Math.max(26,3.2*p),26,'#ff4d5e',13)});
 make('resting','Needs rest',()=>{const list=Object.entries(r).filter(([,v])=>v.p<90).sort((a,b)=>a[1].p-b[1].p).slice(0,4);if(!list.length)return text('All ready ✓',200,220,48,green,'center');
  list.forEach(([m,v],i)=>{const py=105+i*76;text(m,28,py,30,fg,'left',200);text(`${v.p}%`,372,py,30,col(v.p),'right');text('ready '+new Date(now+v.wait*H).toLocaleString([],{weekday:'short',hour:'numeric'}),28,py+28,21,dim)})});
 make('ready','Readiness',()=>{if(x.score==null)return text('No data yet',200,220,40,dim,'center');ring(x.score,col(x.score),x.score);text(level(x.score),200,385,28,dim,'center')})}
let soon;const later=()=>{clearTimeout(soon);soon=setTimeout(widgets,1500)};
const shown=draw;draw=function(){shown();later()};pic.onload=later;document.addEventListener('visibilitychange',later);

draw();
})();
