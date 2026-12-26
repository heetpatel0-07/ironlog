/* IronLog Rank System. Data lives in D.rank, so backup and restore include it. */
(()=>{
const XP_WORKOUT=100,XP_BONUS=100,XP_MISSED_DAY=100;
/* name, light, dark, XP where level I starts */
const RANKS=[['Buransh','#ff4d5e','#8a0f22',0],['Silver','#e3e9f2','#5b6475',1500],['Diamond','#4db2ff','#0b3d91',3500],['Gold','#ffd04a','#8a5200',6000],['Platinum','#b07cff','#3b1685',9000],['Master','#38efdf','#06605c',12000],['S Rank','#ffdb5c','#a35a00',15000]];
const LV=[];RANKS.forEach(([name,,,from],r)=>{const span=(RANKS[r+1]?.[3]??from+3000)-from;[0,1,2].forEach(j=>LV.push({r,j,name,full:`${name} ${['I','II','III'][j]}`,xp:from+Math.round(span*j/3)}))});
const levelOf=x=>LV.reduce((a,l,i)=>x>=l.xp?i:a,0),fmt=n=>Math.round(n).toLocaleString('en-US'),sum=(a,f)=>a.reduce((t,x)=>t+(+f(x)||0),0);

/* ---------- weeks (Sunday start, local time) ---------- */
const sunday=t=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-d.getDay());return d};
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const shift=(k,n)=>{const d=date(k);d.setDate(d.getDate()+n);return key(d)};
const thisWeek=()=>key(sunday(Date.now()));
const daysIn=k=>new Set(D.history.filter(w=>key(sunday(w.t))==k).map(w=>new Date(w.t).toDateString())).size;
const targetFor=k=>D.rank.targets.filter(t=>t.from<=k).at(-1)?.n||D.rank.targets[0].n;

/* ---------- XP ledger: one source of truth ---------- */
const balance=()=>D.rank.tx.at(-1)?.bal||0;
function addTx(k,amt,why,t){const prev=balance();D.rank.tx.push({k,t,amt,why,prev,bal:prev+amt})}
function sync(){
 let changed=false;
 if(!D.rank){const n=Math.min(7,Math.max(3,D.set.goal||5));D.rank={tx:[],weeks:{},targets:[{from:thisWeek(),n}],since:thisWeek(),next:shift(thisWeek(),7),level:null,peak:0};changed=true}
 const R=D.rank,have=new Set(R.tx.map(x=>x.k));
 /* close finished weeks first, so a penalty never eats XP earned later */
 while(R.next<thisWeek()){const k=R.next,days=daysIn(k),target=targetFor(k),pen=Math.min(balance(),Math.max(0,target-days)*XP_MISSED_DAY);
  if(pen&&!have.has('p:'+k))addTx('p:'+k,-pen,`Week of ${date(k).toDateString()}: ${days}/${target} days`,date(shift(k,7)).getTime());
  R.weeks[k]={days,target,penalty:pen};R.next=shift(k,7);changed=true}
 D.history.slice().sort((a,b)=>a.t-b.t).forEach(w=>{const k='w:'+w.t;if(!have.has(k)){have.add(k);addTx(k,XP_WORKOUT,'Workout: '+w.name,w.t);changed=true}});
 [...new Set(D.history.map(w=>key(sunday(w.t))))].sort().forEach(k=>{if(k>=R.since&&!have.has('b:'+k)&&daysIn(k)>=targetFor(k)){addTx('b:'+k,XP_BONUS,'Weekly target completed',Date.now());changed=true}});
 const lv=levelOf(balance()),old=R.level;
 if(lv!==old){R.level=lv;R.peak=Math.max(R.peak,lv);changed=true}
 if(changed)save();
 if(old!==null&&lv>old)rankUp(old,lv);
}

/* ---------- emblems ---------- */
function emblem(r,j,size=96){
 const [,a,b]=RANKS[r],g=`rk${r}`,fill=`fill="url(#${g})" stroke="${a}" stroke-width="3" stroke-linejoin="round"`;
 const wing='M78 152C40 142 12 104 8 48C26 70 42 78 54 80C36 84 30 92 28 102C42 98 52 100 60 103C46 108 44 116 46 124C58 120 68 122 74 128Z';
 const wings=r>=2?`<path d="${wing}" ${fill}/><path d="${wing}" transform="matrix(-1 0 0 1 200 0)" ${fill}/>`:'';
 const shield=`<path d="M100 48L146 66V104C146 136 126 156 100 170C74 156 54 136 54 104V66Z" ${fill}/><path d="M100 62L133 75V104C133 128 119 143 100 154C81 143 67 128 67 104V75Z" fill="#0d0b14" opacity=".55"/>`;
 const crown=(y,s)=>`<path transform="translate(100 ${y}) scale(${s})" d="M-36 20L-44 -20L-20 -4L0 -34L20 -4L44 -20L36 20Z" ${fill}/>`;
 const petals=(n,off,len,w,op)=>Array.from({length:n},(_,i)=>`<path transform="rotate(${off+i*360/n} 100 100)" d="M100 100C${100-w} ${100-len*.4} ${100-w*.6} ${100-len*.8} 100 ${100-len}C${100+w*.6} ${100-len*.8} ${100+w} ${100-len*.4} 100 100Z" ${fill} opacity="${op}"/>`).join('');
 const core=[
  petals(8,0,82,34,1)+petals(8,22.5,58,26,.95)+petals(6,0,34,16,1)+'<circle cx="100" cy="100" r="9" fill="#ffd66b"/>',
  shield+`<path d="M100 76L108 97L131 98L113 112L119 134L100 121L81 134L87 112L69 98L92 97Z" fill="${a}"/>`,
  `<path d="M54 82L76 52H124L146 82L100 164Z" ${fill}/><path d="M54 82H146M76 52L84 82L100 164L116 82L124 52M84 82L100 52L116 82" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.5"/>`,
  shield+crown(46,.9)+`<path d="M100 82L120 108L100 138L80 108Z" fill="${a}"/>`,
  shield+crown(48,1)+`<path d="M100 70L126 106L100 148L74 106Z" ${fill}/><path d="M74 106H126M100 70V148" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/>`,
  shield+crown(50,1.3)+`<path d="M70 92L100 112L130 92L118 126L100 150L82 126Z" ${fill}/><circle cx="100" cy="88" r="9" fill="#fff" opacity=".85"/>`,
  shield+crown(40,1.05)+`<text x="100" y="142" text-anchor="middle" font-family="Georgia,serif" font-size="96" font-weight="900" font-style="italic" fill="${a}" stroke="#fff" stroke-width="2">S</text>`][r];
 const pips=Array.from({length:j+1},(_,i)=>`<path d="M${100-j*11+i*22} 176l8 9-8 9-8-9Z" fill="${a}" stroke="#fff" stroke-width="1"/>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}" style="width:${size}px;height:${size}px;flex:none"><defs><linearGradient id="${g}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${wings}${core}${pips}</svg>`}

/* ---------- statistics ---------- */
function facts(){
 const h=D.history,days=[...new Set(h.map(w=>{const d=new Date(w.t);d.setHours(12,0,0,0);return d.getTime()}))].sort((a,b)=>a-b);
 let run=0,best=0,prev=0;days.forEach(d=>{run=Math.round((d-prev)/864e5)==1?run+1:1;best=Math.max(best,run);prev=d});
 const today=new Date();today.setHours(12,0,0,0);const current=days.length&&Math.round((today-days.at(-1))/864e5)<=1?run:0;
 const bonus=D.rank.tx.filter(x=>x.k.startsWith('b:')).map(x=>x.k.slice(2)).sort();
 let weeks=0,bestWeeks=0,last='';bonus.forEach(k=>{weeks=last&&shift(last,7)==k?weeks+1:1;bestWeeks=Math.max(bestWeeks,weeks);last=k});
 const xp=balance(),lv=levelOf(xp),k=thisWeek();
 return{xp,lv,cur:LV[lv],next:LV[lv+1],earned:sum(D.rank.tx,x=>Math.max(0,x.amt)),week:daysIn(k),target:targetFor(k),
  count:h.length,kcal:sum(h,w=>w.calories),min:sum(h,w=>w.min),days:days.length,streak:current,bestStreak:best,bestWeeks}}
const hm=m=>`${Math.floor(m/60)}h ${m%60}m`;

/* ---------- rank page ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
.rk{--ink:var(--ad);background:var(--bg);color:var(--t);margin:-12px -16px -150px;padding:14px 16px 160px;min-height:100vh}
body.dark .rk{--ink:var(--a)}
.rk h3{color:var(--t);text-transform:none;font-size:16px}
.rk button.on{background:var(--ink);color:var(--bg);font-weight:700}
.rk .box{border:1px solid var(--l);border-radius:14px;background:var(--bg);padding:12px;margin:10px 0}
.rk .hero{text-align:center;border-color:var(--a);box-shadow:0 0 28px -8px var(--a)}.hero h1{margin:4px 0;font-size:32px;font-style:italic;color:var(--ink)}
.rk .nm{color:var(--cd)}body.dark .rk .nm{color:var(--c)}
.bar{height:12px;border-radius:9px;background:var(--s);overflow:hidden;margin:10px 0 6px}.bar i{display:block;height:100%;background:var(--a);animation:fillbar 1s ease-out}
@keyframes fillbar{from{width:0}}
.rk .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.two .box{margin:0}.two b{font-size:19px;display:block}
.rk .li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--l)}.rk .box.li{padding:8px 12px}.li>div{flex:1;min-width:0}
.seven{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.seven button{padding:8px 0;min-width:0}
#rankup{position:fixed;inset:0;z-index:40;background:var(--bg);color:var(--t);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;gap:10px}
#rankup .new{animation:zoom .7s cubic-bezier(.2,1.6,.4,1)}#rankup .bar{width:80%}#rankup button{min-width:220px}
#rankcard{width:100%;border-radius:18px}
</style>`);
let allTx=false;
V.rank=()=>{const f=facts(),[,a,ad]=RANKS[f.cur.r],span=f.next?f.next.xp-f.cur.xp:1,pct=f.next?(f.xp-f.cur.xp)/span*100:100;
 const nextT=D.rank.targets.find(t=>t.from==shift(thisWeek(),7))?.n,left=f.target-f.week;
 const stat=(k,v)=>`<div class="box"><small>${k}</small><b>${v}</b></div>`,dots=[...'SMTWTFS'].map((l,i)=>{const d=date(shift(thisWeek(),i)).toDateString(),on=D.history.some(w=>new Date(w.t).toDateString()==d);return `<button class="${on?'on':''}">${l}</button>`}).join('');
 const tx=D.rank.tx.slice().reverse();
 return `<div class="rk" style="--a:${a};--ad:${ad}">${hdr('Rank')}
 <div class="box hero">${emblem(f.cur.r,f.cur.j,170)}<h1>${f.cur.full}</h1><b>${fmt(f.xp)} XP</b><div class="bar"><i style="width:${pct}%"></i></div>
 <small>${f.next?`${fmt(f.next.xp-f.xp)} XP to ${f.next.full}`:'Ultimate rank reached'}</small><button class="w on" onclick="go('rankcard')">Share my rank</button></div>
 ${f.next?`<div class="box li">${emblem(f.next.r,f.next.j,62)}<div><small>Next</small><br><b>${f.next.full}</b></div><small>${fmt(f.next.xp)} XP</small></div>`:''}
 <div class="box"><b>This week: ${f.week} / ${f.target} days</b><div class="seven" style="margin:10px 0">${dots}</div>
 <small>${left>0?`${left} more day${left>1?'s':''} for +${XP_BONUS} XP. Each missed day costs ${XP_MISSED_DAY} XP after the week ends.`:'Weekly target completed.'}${D.rank.next>thisWeek()?' No penalty for this first week.':''}</small>
 <h3>Weekly target</h3><div class="seven" style="grid-template-columns:repeat(5,1fr)">${[3,4,5,6,7].map(n=>`<button class="${n==(nextT||f.target)?'on':''}" onclick="rankTarget(${n})">${n}</button>`).join('')}</div>
 <small>${nextT&&nextT!=f.target?`${nextT} days starts next week.`:'A change starts next week.'}</small></div>
 <div class="two">${stat('Day streak',f.streak)}${stat('Week streak',streak())}${stat('Workouts',f.count)}${stat('Training days',f.days)}${stat('Calories (estimated)',fmt(f.kcal))}${stat('Workout time',hm(f.min))}${stat('Current XP',fmt(f.xp))}${stat('Lifetime XP earned',fmt(f.earned))}</div>
 <h3>All ranks</h3>${RANKS.map(([name,c,cd],r)=>`<div class="box li" style="${r==f.cur.r?'border-color:'+c:''}">${emblem(r,2,56)}<div><b class="nm" style="--c:${c};--cd:${cd}">${name}</b><br><small>${LV.slice(r*3,r*3+3).map(l=>fmt(l.xp)).join(' / ')} XP</small></div><small>${r<f.cur.r?'Passed':r==f.cur.r?'Current':'Locked'}</small></div>`).join('')}
 <h3>XP history</h3>${(allTx?tx:tx.slice(0,20)).map(x=>`<div class="li"><b style="color:${x.amt>0?'#1f9d55':'#e0384a'}">${x.amt>0?'▲ +':'▼ '}${x.amt}</b><div>${esc(x.why)}<br><small>${new Date(x.t).toDateString()}</small></div><small>${fmt(x.prev)} to ${fmt(x.bal)}</small></div>`).join('')||'<small>Finish a workout to earn your first XP.</small>'}
 ${!allTx&&tx.length>20?'<button class="w" onclick="rankAll()">Show all</button>':''}</div>`};
window.rankTarget=n=>{const from=shift(thisWeek(),7),t=D.rank.targets.filter(x=>x.from!=from);t.push({from,n});D.rank.targets=t;save();draw()};
window.rankAll=()=>{allTx=true;draw()};

/* ---------- share card ---------- */
const picture=svg=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
function athlete(){ /* back view from your anatomy image, white background removed and darkened */
 try{const c=document.createElement('canvas');c.width=997;c.height=991;const g=c.getContext('2d');g.drawImage(anatImg,0,0,997,991);
  const d=g.getImageData(556,130,300,400),p=d.data;/* clear only the white that touches the edges, so highlights inside the body stay solid */
  const seen=new Uint8Array(120000),q=[];for(let x=0;x<300;x++)q.push(x,119700+x);for(let y=0;y<400;y++)q.push(y*300,y*300+299);
  while(q.length){const n=q.pop(),i=n*4;if(seen[n])continue;seen[n]=1;if(Math.min(p[i],p[i+1],p[i+2])<=236)continue;p[i+3]=0;const x=n%300;if(x)q.push(n-1);if(x<299)q.push(n+1);if(n>=300)q.push(n-300);if(n<119700)q.push(n+300)}
  for(let i=0;i<p.length;i+=4){p[i]*=.42;p[i+1]*=.4;p[i+2]*=.55}
  const o=document.createElement('canvas');o.width=300;o.height=400;o.getContext('2d').putImageData(d,0,0);return o}catch(e){return null}}
async function paintRank(){
 const cv=$('rankcard');if(!cv)return;const f=facts(),[name,a,b]=RANKS[f.cur.r],em=await picture(emblem(f.cur.r,f.cur.j,460)),g=cv.getContext('2d');
 const T=(s,x,y,size,col='#fff',al='center',max=940)=>{g.font=`italic 900 ${size}px sans-serif`;g.fillStyle=col;g.textAlign=al;g.fillText(s,x,y,max)};
 const box=(x,y,w,h,fill,line)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,Math.min(26,h/2)):g.rect(x,y,w,h);g.fillStyle=fill;g.fill();if(line){g.strokeStyle=line;g.lineWidth=3;g.stroke()}};
 g.fillStyle='#07060c';g.fillRect(0,0,1080,1350);
 const glow=g.createRadialGradient(320,420,20,320,420,720);glow.addColorStop(0,b+'cc');glow.addColorStop(1,'#07060c00');g.fillStyle=glow;g.fillRect(0,0,1080,1350);
 g.strokeStyle=a+'22';g.lineWidth=18;for(let x=-200;x<1200;x+=170){g.beginPath();g.moveTo(x,700);g.lineTo(x+420,0);g.stroke()}
 const man=athlete();if(man){g.drawImage(man,500,100,540,720);const fade=g.createLinearGradient(0,520,0,820);fade.addColorStop(0,'#07060c00');fade.addColorStop(1,'#07060c');g.fillStyle=fade;g.fillRect(480,520,580,310)}
 g.shadowColor=a;g.shadowBlur=40;box(24,24,1032,1302,'#00000000',a);g.shadowBlur=0;
 T('IRON',70,128,82,'#fff','left');const iw=g.measureText('IRON').width;T('LOG',70+iw,128,82,'#ff3348','left');T('TRAIN · TRACK · PROGRESS',72,175,27,'#c9c6d6','left');
 T('Stronger',1012,118,44,a,'right');T('Everyday 💪',1012,170,44,a,'right');
 g.shadowColor=a;g.shadowBlur=50;g.drawImage(em,55,205,450,450);g.shadowBlur=0;
 T(name,765,470,108,'#fff','center',500);box(655,505,220,66,b,a);T('Level '+(f.cur.j+1),765,550,36);
 T(D.set.name||'Athlete',765,630,42,'#e8e6f0','center',460);
 const pct=f.next?(f.xp-f.cur.xp)/(f.next.xp-f.cur.xp):1;box(70,690,940,64,'#1c1927',a);box(70,690,Math.max(64,940*pct),64,b);T(f.next?`${fmt(f.xp)} / ${fmt(f.next.xp)} XP`:`${fmt(f.xp)} XP · MAX`,540,735,36);
 [['Days this week',`${f.week} / ${f.target}`],['Calories (est.)',fmt(f.kcal)],['Workout time',hm(f.min)],['Workouts',f.count],['Day streak',f.streak],['XP earned',fmt(f.earned)]].forEach(([k,v],i)=>{const x=70+i%3*320,y=785+(i/3|0)*160;box(x,y,300,140,'#12101bee','#2d2940');T(v,x+150,y+70,50,'#fff','center',270);T(k,x+150,y+115,27,'#a39fb3')});
 [['Current rank',f.cur.full],['Next rank',f.next?f.next.full:'Ultimate']].forEach(([k,v],i)=>{const x=70+i*480;box(x,1110,460,110,'#12101bee','#2d2940');T(k,x+230,1150,27,'#a39fb3');T(v,x+230,1198,42,a,'center',430)});
 T(f.cur.r==6?'A true fitness legend! 👑':'Keep going. Reach the S Rank! 👑',540,1270,40);
 T(new Date().toDateString(),70,1310,26,'#a39fb3','left');T('#IronLogRank',1010,1310,26,'#a39fb3','right');
}
V.rankcard=()=>{setTimeout(()=>paintRank().catch(()=>alert('Could not draw the card')));return hdr('Rank card')+`<canvas id="rankcard" width="1080" height="1350"></canvas>${btn('Share',"rankSend('share')",'w p')}${btn('Download',"rankSend('save')",'w')}${window.ClipboardItem&&navigator.clipboard?.write?btn('Copy image',"rankSend('copy')",'w'):''}`};
window.rankSend=mode=>{const cv=$('rankcard');
 if(mode=='copy')return cv.toBlob(x=>navigator.clipboard.write([new ClipboardItem({'image/png':x})]).then(()=>alert('Image copied'),()=>alert('Copying is not supported here. Use Share.')));
 if(window.Android?.saveImage)return Android.saveImage(cv.toDataURL('image/png').split(',')[1],mode=='share');
 cv.toBlob(x=>{const file=new File([x],'ironlog-rank.png',{type:'image/png'});if(mode=='share'&&navigator.canShare?.({files:[file]}))return navigator.share({files:[file]});const l=document.createElement('a');l.href=URL.createObjectURL(x);l.download=file.name;l.click()})};

/* ---------- rank-up celebration ---------- */
function rankUp(from,to){
 $('rankup')?.remove();const o=LV[from],n=LV[to],[,a,ad]=RANKS[n.r],big=n.r>o.r&&[2,3,5,6].includes(n.r),el=document.createElement('div');el.id='rankup';el.style.setProperty('--a',a);
 el.innerHTML=`<b style="color:${D.set.dark?a:ad};font-size:22px">${to==20?'THE ULTIMATE RANK':n.r>o.r?'NEW RANK':'LEVEL UP'}</b><div class="new">${emblem(n.r,n.j,big?250:200)}</div><h1>${n.full}</h1><div style="display:flex;gap:8px;align-items:center">${emblem(o.r,o.j,46)}<span>${o.full} → ${n.full}</span></div><div class="bar"><i style="width:100%"></i></div><small>${fmt(balance())} XP</small><button class="p" data-a="share">Share achievement</button><button data-a="close">Continue</button>`;
 el.querySelector('[data-a=share]').onclick=()=>{el.remove();go('rankcard')};el.querySelector('[data-a=close]').onclick=()=>el.remove();document.body.append(el);
 for(let i=0;i<(big?90:35);i++){const p=document.createElement('span');p.className='fall';p.style.cssText=`z-index:41;left:${Math.random()*95}vw;animation-delay:${Math.random()}s;color:${a}`;p.textContent=['✦','◆','★','✨'][i%4];document.body.append(p);setTimeout(()=>p.remove(),3500)}
 navigator.vibrate?.(big?[200,80,300]:150)}

/* ---------- achievements (first, 10 and 50 workouts already exist) ---------- */
sync();
const R=()=>D.rank;
[['Century','100 workouts',()=>D.history.length,100],['7-Day Streak','Train 7 days in a row',()=>facts().bestStreak,7],['30-Day Streak','Train 30 days in a row',()=>facts().bestStreak,30],['First Promotion','Reach level 2',()=>R().peak+1,2],['Diamond Achieved','Reach Diamond I',()=>R().peak+1,7],['Master Achieved','Reach Master I',()=>R().peak+1,16],['S Rank Achieved','Reach S Rank I',()=>R().peak+1,19],['4 Target Weeks','4 weekly targets in a row',()=>facts().bestWeeks,4],['12 Target Weeks','12 weekly targets in a row',()=>facts().bestWeeks,12]].forEach(a=>ACH.push([...a,'Rank']));
if(!D.ach3){D.got=[...new Set([...(D.got||[]),...earned()])];D.ach3=1;save()}

/* ---------- navigation ---------- */
const rankDraw=draw;
draw=function(){if(S.at(-1)[0]!='log')sync();rankDraw();
 const nav=$('nav'),b=document.createElement('button');b.className=S[0][0]=='rank'?'p':'';
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 13l3.5-4 3.5 4"/></svg>Rank';
 b.onclick=()=>{allTx=false;tab('rank')};nav.append(b)};
draw();
})();
