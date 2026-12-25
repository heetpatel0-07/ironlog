document.head.insertAdjacentHTML('beforeend',`<style>
/* IronLog anatomical illustration */
.ironlog-anatomy {
  width: 100%;
  background: #fff;
  border-radius: 14px;
  padding: 8px;
  box-sizing: border-box;
}

.ironlog-anatomy-labels {
  display: grid;
  grid-template-columns: 1fr 1fr;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: #73777d;
  letter-spacing: 1px;
  margin-bottom: 4px;
}

.ironlog-body {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.ironlog-body path {
  transition: none !important;
  animation: none !important;
}

.ironlog-muscle-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font-size: 11px;
  color: #777;
  margin: 8px 0 4px;
}

.ironlog-gradient {
  width: 105px;
  height: 9px;
  border-radius: 10px;
  background: linear-gradient(
    to right,
    #D5D7DA,
    #D4E9F8,
    #A9D4F1,
    #73B7E5,
    #348ED0,
    #0870B9
  );
}
.gr text{font-size:9px;fill:var(--m)}
.gr .m{animation:rise .6s ease-out;transform-origin:0 130px}
@keyframes rise{from{transform:scaleY(0)}}
#deck{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px}
#deck canvas{flex:0 0 100%;width:100%;height:auto;scroll-snap-align:center;border-radius:20px;box-shadow:0 0 0 1px var(--l) inset}
#dots{text-align:center;color:var(--g);letter-spacing:4px}
#sheet .ic{width:56px;height:56px;stroke-width:1.6}
</style>`);

/* body map */
/* =========================================
   IRONLOG ANATOMICAL MUSCLE DISTRIBUTION
   Static 2D front/back SVG anatomy
   ========================================= */

const MAP = {
  abdominals: ['abs', 'obliques'],
  abs: ['abs'],
  obliques: ['obliques'],

  abductors: ['gluteal'],
  adductors: ['adductors'],

  biceps: ['biceps'],
  triceps: ['triceps'],
  forearms: ['forearm'],
  forearm: ['forearm'],

  chest: ['chest'],
  shoulders: ['deltoids'],
  deltoids: ['deltoids'],

  glutes: ['gluteal'],
  gluteal: ['gluteal'],

  calves: ['calves'],
  hamstrings: ['hamstring'],
  hamstring: ['hamstring'],

  quadriceps: ['quadriceps'],
  quads: ['quadriceps'],

  lats: ['upper-back'],
  'upper back': ['upper-back'],
  'middle back': ['upper-back'],
  traps: ['trapezius'],
  trapezius: ['trapezius'],
  neck: ['neck'],
  'lower back': ['lower-back']
};

/* Convert exercise muscle scores to anatomical regions. */
function levels(counts) {
  const mapped = {};

  Object.entries(counts || {}).forEach(([muscle, value]) => {
    const names = MAP[String(muscle).toLowerCase()] || [];

    names.forEach(name => {
      mapped[name] = (mapped[name] || 0) + (+value || 0);
    });
  });

  const max = Math.max(1, ...Object.values(mapped));

  Object.keys(mapped).forEach(name => {
    mapped[name] = mapped[name] / max;
  });

  return mapped;
}

/* Blue intensity scale. */
function muscleBlue(value) {
  if (value <= 0) return '#D5D7DA';
  if (value < 0.20) return '#D4E9F8';
  if (value < 0.40) return '#A9D4F1';
  if (value < 0.60) return '#73B7E5';
  if (value < 0.80) return '#348ED0';
  return '#0870B9';
}

/* Render original detailed BODY anatomy paths. */
body = function (counts) {
  const intensity = levels(counts);

  const sides = Object.values(BODY);

  const paths = sides.map(side =>
    Object.entries(side).map(([muscle, d]) => {
      const value = intensity[muscle] || 0;
      const color = muscleBlue(value);

      return `
        <path
          d="${d}"
          fill="${color}"
          fill-opacity="1"
          stroke="#92969A"
          stroke-width="1.1"
          stroke-linejoin="round"
          stroke-linecap="round"
          data-muscle="${muscle}"
        >
          <title>${muscle}: ${Math.round(value * 100)}% relative training volume</title>
        </path>
      `;
    }).join('')
  ).join('');

  return `
    <div class="ironlog-anatomy">
      <div class="ironlog-anatomy-labels">
        <span>FRONT</span>
        <span>BACK</span>
      </div>

      <svg
        class="anat ironlog-body"
        viewBox="0 0 1448 1448"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Front and back human muscle distribution"
      >
        ${paths}
      </svg>

      <div class="ironlog-muscle-legend">
        <span>Low training</span>
        <div class="ironlog-gradient"></div>
        <span>High training</span>
      </div>
    </div>
  `;
};

/* charts */
function graph(v,bars){
 if(!v.length)return'<div class="c"><small>No data yet</small></div>';
 const top=Math.max(...v,1),step=280/v.length,X=i=>36+step*(i+.5),Y=y=>130-y/top*115,f=y=>y>=1000?+(y/1000).toFixed(1)+'k':+y.toFixed(1);
 const grid=[0,.5,1].map(k=>`<line x1="36" x2="316" y1="${Y(top*k)}" y2="${Y(top*k)}" stroke="var(--l)"/><text x="31" y="${Y(top*k)+3}" text-anchor="end">${f(top*k)}</text>`).join('');
 const p=v.map((y,i)=>X(i)+','+Y(y)).join(' '),w=Math.min(step*.65,30);
 const marks=bars?v.map((y,i)=>`<rect x="${X(i)-w/2}" y="${Y(y)}" width="${w}" height="${130-Y(y)}" rx="3" fill="#1f9d55"/>`).join(''):`<polygon points="${X(0)},130 ${p} ${X(v.length-1)},130" fill="#1f9d5533"/><polyline points="${p}" fill="none" stroke="#1f9d55" stroke-width="2.5"/>${v.map((y,i)=>`<circle cx="${X(i)}" cy="${Y(y)}" r="3.5" fill="#1f9d55"/>`).join('')}`;
 return `<div class="c"><small>Latest: <b>${f(v.at(-1))}</b> · Best: <b>${f(Math.max(...v))}</b></small><svg class="gr" viewBox="0 0 320 145">${grid}<g class="m">${marks}</g><text x="36" y="143">Oldest</text><text x="316" y="143" text-anchor="end">Latest</text></svg></div>`}
chart=v=>graph(v,true);line=v=>graph(v,false);

/* equipment icons */
Object.assign(EQI,{bands:'M9 6a6 6 0 100 12 6 6 0 000-12M15 6a6 6 0 100 12 6 6 0 000-12',barbell:'M1 12h22M5 5v14M8 8v8M16 8v8M19 5v14',dumbbell:'M8 12h8M5 7h3v10H5zM16 7h3v10h-3zM3 10v4M21 10v4',cable:'M5 22V2h11v4M16 6v9M13 15h6l-1 4h-4zM2 22h8','e-z curl bar':'M1 12h5l2-3 3 6 2-6 3 6 2-3h5M4 7v10M20 7v10','exercise ball':'M12 3a8 8 0 100 16 8 8 0 000-16M7 10q1-3 4-4M5 22h14','foam roll':'M6 7h13c4 0 4 10 0 10H6M6 7c-4 0-4 10 0 10s4-10 0-10M6 11v2',kettlebells:'M8 10C6 1 18 1 16 10M9 9c-6 3-5 10-2 12h10c3-2 4-9-2-12z',machine:'M4 22V2h16v20M9 6h6M9 9h6M9 12h6M12 12v6M8 18h8','medicine ball':'M12 3a9 9 0 100 18 9 9 0 000-18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',other:'M5 12h.01M12 12h.01M19 12h.01'});
new MutationObserver(()=>$('sheet')?.querySelectorAll('button').forEach(b=>{if(b.textContent.startsWith('All ')&&!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',icon('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'))})).observe(document.body,{childList:true});

/* share cards */
const THEMES={Light:['#ffffff','#121416','#6b7280'],Dark:['#111317','#ffffff','#9aa0a6'],Green:['#14532d','#ffffff','#bbf7d0']};
let cardTheme='Light',cardId;
V.card=t=>{cardId=t;setTimeout(paint);return hdr('Share workout')+`<div id="deck">${'<canvas width="1080" height="1350"></canvas>'.repeat(4)}</div><div id="dots"></div><div class="chips">${Object.keys(THEMES).map(k=>btn(k,`cardTheme='${k}';paint()`,'')).join('')}</div>${btn('Share','send(true)','p')}${btn('Download','send(false)','')}`};
function paint(){
 const w=D.history.find(x=>x.t==cardId),deck=$('deck');if(!w||!deck)return;
 const [bg,fg,mut]=THEMES[cardTheme],u=D.set.unit||'kg',v=Math.round(vol(sets(w))),n=sets(w).length,l=levels(w.ex.reduce((c,e)=>{const m=info(e.n).primaryMuscles[0];c[m]=(c[m]||0)+e.sets.length;return c},{}));
 [...deck.children].forEach((cv,i)=>{
  const g=cv.getContext('2d'),T=(s,x,y,size,col=fg,al='left',max=920)=>{g.font=`bold ${size}px sans-serif`;g.fillStyle=col;g.textAlign=al;g.fillText(s,x,y,max)};
  g.fillStyle=bg;g.fillRect(0,0,1080,1350);g.fillStyle='#22c55e';g.fillRect(0,0,1080,18);
  T(w.name,80,140,70);T(`${new Date(w.t).toDateString()} · Workout #${D.history.filter(x=>x.t<=w.t).length}`,80,200,34,mut);
  const stats=[['Duration',w.min+' min'],['Volume',v+' '+u],['Sets',n],['Exercises',w.ex.length]];
  if(i==0){stats.slice(0,3).forEach(([k,s],j)=>{T(k,80+j*320,310,34,mut);T(s,80+j*320,375,54,fg,'left',290)});
   w.ex.slice(0,9).forEach((e,j)=>{T(e.sets.length+'×',80,500+j*75,44,'#22c55e');T(e.n,180,500+j*75,44,fg,'left',820)});
   if(w.ex.length>9)T(`+${w.ex.length-9} more`,180,1175,36,mut)}
  if(i==1){g.save();g.translate(40,290);g.scale(.69,.69);
   for(const side of Object.values(BODY))for(const [s,d] of Object.entries(side)){g.globalAlpha=l[s]?.5+.5*l[s]:.3;g.fillStyle=l[s]?'#22c55e':mut;g.fill(new Path2D(d))}g.restore()}
  if(i==2){const kg=u=='lb'?v*.4536:v,a=[[5000,'🐘','elephant'],[1200,'🚗','small car'],[600,'🐄','cow'],[150,'🏍️','motorbike'],[30,'🐕','dog']].find(a=>kg>=a[0]);
   T('Total lifted',540,420,54,mut,'center');T(v+' '+u,540,580,150,fg,'center');
   if(a){T(a[1],540,850,220,fg,'center');T(`≈ ${(kg/a[0]).toFixed(1)} × ${a[2]}`,540,990,56,fg,'center')}}
  if(i==3)stats.forEach(([k,s],j)=>{const x=80+j%2*500,y=520+(j>>1)*300;T(s,x,y,100,fg,'left',450);T(k,x,y+60,40,mut)});
  T('IRONLOG',80,1280,56,'#22c55e');T('@'+(D.set.name||'athlete'),1000,1280,40,mut,'right',500);
 });
 const dot=()=>{const k=Math.round(deck.scrollLeft/deck.clientWidth);$('dots').textContent=[0,1,2,3].map(j=>j==k?'●':'○').join('')};deck.onscroll=dot;dot()}
function send(share){const d=$('deck'),cv=d.children[Math.round(d.scrollLeft/d.clientWidth)]||d.children[0];
 if(window.Android?.saveImage)Android.saveImage(cv.toDataURL('image/png').split(',')[1],share);else alert('Sharing needs the new app build')}
draw();
