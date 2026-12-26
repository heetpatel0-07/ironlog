const anatImg=new Image();anatImg.src=ANAT;
// left side of each muscle, in image pixels; mirrored automatically
const AF={
chest:'247,228 246,250 247,272 244,292 232,299 214,302 196,293 181,278 175,264 183,245 196,231 213,224 232,223',
shoulders:'180,218 197,226 185,240 172,262 160,280 141,295 130,303 120,285 122,262 132,240 147,224 163,218',
biceps:'172,267 173,285 165,305 154,325 141,350 126,366 120,355 125,330 134,307 150,290',
triceps:'119,279 130,303 124,330 122,350 113,335 105,318 105,297',
forearms:'103,320 113,338 123,362 121,395 112,430 108,455 82,456 85,420 87,375 91,340',
neck:'224,180 232,195 246,222 238,222 226,205 222,190',
traps:'222,192 225,212 228,220 192,218 210,207',
abductors:'180,460 195,465 188,485 170,503 175,480',
quadriceps:'195,482 204,507 205,555 200,600 210,625 200,662 183,665 178,632 170,610 155,607 145,580 150,537 167,505',
adductors:'215,465 230,495 242,515 237,555 230,590 220,620 217,600 219,537 214,495',
calves:['200,702 206,737 200,770 185,795 175,810 175,757 180,730','152,707 160,725 159,762 165,812 157,820 145,795 139,762 142,725']};
const ABS='225,298 246,296 253,301 260,296 281,298 291,322 291,390 287,420 275,470 262,505 253,512 244,505 231,470 219,420 215,390 215,322';
const AB={
neck:'687,142 703,140 704,182 692,180 682,165',
traps:'704,165 690,180 672,198 638,208 652,215 662,232 668,262 684,300 697,332 704,348',
shoulders:'631,209 660,228 659,233 628,238 595,255 570,265 582,237 602,217',
triceps:'569,266 600,259 616,265 615,292 595,320 570,345 541,357 540,335 547,302 555,280',
forearms:'541,360 570,351 575,370 572,408 565,455 537,463 535,408 537,370',
'middle back':'618,245 632,238 660,235 665,265 664,293 640,296 618,292',
lats:'615,297 665,299 682,325 696,342 695,362 681,395 661,418 650,390 637,362 620,325',
'lower back':'704,352 695,366 684,392 663,420 690,440 704,468',
abductors:'641,427 655,445 642,470 634,500 630,480 634,450',
glutes:'657,447 690,457 704,482 702,510 690,532 665,537 642,527 634,505 637,475',
hamstrings:'645,539 685,540 691,560 678,605 665,650 652,687 640,670 635,637 627,662 610,682 617,625 620,580',
adductors:'688,545 701,539 697,575 686,603 689,570',
calves:['617,675 631,695 629,725 622,770 605,785 589,770 590,740 602,707','637,680 652,712 656,750 650,785 637,802 625,780 624,750 632,700']};
const ALIAS={abs:'abdominals',quads:'quadriceps',deltoids:'shoulders',lowerback:'lower back','upper back':'middle back',trapezius:'traps'};
// smooth closed curve through the points
function curve(s,m){const p=s.split(' ').map(q=>{const [x,y]=q.split(',').map(Number);return [m?m-x:x,y]}),n=p.length;
return 'M'+p[0]+p.map((b,i)=>{const a=p[(i+n-1)%n],c=p[(i+1)%n],d=p[(i+2)%n];return 'C'+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,...c].map(v=>+v.toFixed(1))}).join('')+'Z'}
function shapes(counts){const m={};for(const [k,v] of Object.entries(counts||{})){const n=ALIAS[k]||k;m[n]=(m[n]||0)+(+v||0)}
const max=Math.max(1,...Object.values(m)),out=[];
for(const [n,v] of Object.entries(m)){if(!v)continue;const hi=v/max>=.75,fill=hi?'#ff2b2b':'#ff9d1e',edge=hi?'#9d0000':'#b35400';
const add=(list,mid)=>[].concat(list||[]).forEach(s=>out.push({d:curve(s),fill,edge},{d:curve(s,mid),fill,edge}));
add(AF[n],506);add(AB[n],1412);if(n=='abdominals')out.push({d:curve(ABS),fill,edge})}
return out}
body=c=>`<svg class="anat" viewBox="65 55 830 875" style="width:100%;display:block;background:#f8f9fb;border-radius:14px;isolation:isolate"><image href="${ANAT}" width="997" height="991"/>${shapes(c).map(s=>`<path d="${s.d}" fill="${s.fill}" fill-opacity=".45" stroke="${s.edge}" stroke-opacity=".8" stroke-width="1.2" style="mix-blend-mode:multiply"/>`).join('')}</svg>`;
function paintBody(g,w){const c={};w.ex.forEach(e=>{const x=info(e.n),n=e.sets.length;x.primaryMuscles.forEach(m=>c[m]=(c[m]||0)+n);(x.secondaryMuscles||[]).forEach(m=>c[m]=(c[m]||0)+n/2)});
g.save();g.fillStyle='#f8f9fb';g.fillRect(70,240,940,950);g.translate(92,270);g.scale(1.08,1.08);g.translate(-65,-55);g.drawImage(anatImg,0,0,997,991);
g.globalCompositeOperation='multiply';g.lineWidth=1.2;
for(const s of shapes(c)){const p=new Path2D(s.d);g.globalAlpha=.45;g.fillStyle=s.fill;g.fill(p);g.globalAlpha=.8;g.strokeStyle=s.edge;g.stroke(p)}g.restore()}
draw();
