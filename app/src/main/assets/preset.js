/* Ready-made 5-day home workout + calisthenics plan. Targets are shown as text, so reps stay free to log. */
(()=>{
/* [exercise, sets, target, rest seconds, muscle (only used if it is not in the library)] */
const DAYS=[
['Monday: Handstand + Planche | Chest + Shoulders',[
['Wrist Warm-up',1,'2–3 min',0,'forearms'],['Wall Handstand Hold',3,'20–30 sec',90,'shoulders'],['Wall Handstand Shoulder Shrugs',2,'6–8',90,'shoulders'],['Planche Lean',3,'8–12 sec',90,'shoulders'],
['Dumbbell Floor Press',3,'8–15',120,'chest'],['Push-Ups With Feet Elevated',2,'8–15',120,'chest'],['Dumbbell Squeeze Press',2,'10–15',90,'chest'],['Dumbbell Shoulder Press',2,'8–12',120,'shoulders'],['Side Lateral Raise',3,'12–20',60,'shoulders']]],
['Wednesday: Pull-up Skills | Back + Biceps',[
['Explosive Pull-ups',4,'2',120,'lats'],['Scapular Pull-Up',2,'6–8',90,'lats'],['Straight-Bar Support Hold',2,'10–20 sec',90,'triceps'],
['One-Arm Dumbbell Row',2,'10–15 each side',120,'middle back'],['Bent Over Two-Dumbbell Row',2,'10–15',120,'middle back'],['Bent-Arm Dumbbell Pullover',2,'10–15',90,'chest'],['Dumbbell Bicep Curl',2,'8–15',60,'biceps'],['Hammer Curls',2,'10–15',60,'biceps']]],
['Thursday: Pistol Squat + L-Sit | Legs + Abs',[
['Assisted Pistol Squat',3,'4–5 each leg',120,'quadriceps'],['Tuck L-Sit Hold',3,'10–15 sec',90,'abdominals'],['Seated Leg Lifts',2,'8–10',90,'abdominals'],
['Goblet Squat',3,'12–20',120,'quadriceps'],['Dumbbell Romanian Deadlift',3,'10–15',120,'hamstrings'],['Standing Dumbbell Calf Raise',3,'15–25',60,'calves'],['Reverse Crunch',3,'12–20',60,'abdominals'],['Plank',2,'45–60 sec',60,'abdominals']]],
['Friday: Handstand | Chest + Triceps',[
['Wrist + Shoulder Warm-up',1,'2–3 min',0,'shoulders'],['Wall Handstand Hold',3,'20–30 sec',90,'shoulders'],['Handstand Balance Practice',5,'3–5 controlled attempts',90,'shoulders'],
['Dumbbell Floor Press',3,'8–15',120,'chest'],['Pushups',2,'10–20',120,'chest'],['Dumbbell Overhead Triceps Extension',3,'10–15',90,'triceps'],['Close-Grip Push-ups',2,'8–15',120,'triceps']]],
['Saturday: Pull-ups + L-Sit | Back + Shoulders',[
['Pullups',3,'4–6 strict',120,'lats'],['Tuck L-Sit Hold',3,'10–15 sec',90,'abdominals'],['Side Plank',2,'30–45 sec each side',60,'abdominals'],
['One-Arm Dumbbell Row',2,'10–15 each side',120,'middle back'],['Bent Over Two-Dumbbell Row',2,'10–15',120,'middle back'],['Bent-Arm Dumbbell Pullover',2,'10–15',90,'chest'],['Side Lateral Raise',3,'12–20',60,'shoulders'],['Bent-Over Rear Delt Fly',2,'12–20',60,'shoulders']]]];
const PATHS=[['Handstand','Pike Hold → Wall Handstand → Chest-to-Wall Hold → Wall Balance Practice → Freestanding Handstand'],['L-sit','Seated Leg Lifts → Tuck L-Sit → One-Leg L-Sit → Full L-Sit'],['Pull-ups','Strict Pull-ups → Higher Pull-ups → Explosive Chest-to-Bar Pull-ups'],['Muscle-up','Strict Pull-ups → Explosive Chest-to-Bar Pull-ups → Straight-Bar Dips → Transition Practice → Muscle-up'],['Pistol squat','Assisted Pistol Squat → Box Pistol Squat → Controlled Negative → Full Pistol Squat'],['Human flag','Side Plank → Copenhagen Plank Progression → Pole Grip & Shoulder Preparation → Tuck Flag → Advanced Progressions'],['Planche','Wrist Preparation → Scapular Protraction Push-ups → Planche Lean → Tuck Planche Preparation → Tuck Planche']];
const RULES=['Warm up 5–7 minutes before each workout.','Do calisthenics skill work before dumbbell training.','Rest 2–3 minutes after compound exercises, 60–120 seconds after isolation exercises.','Keep 1–3 reps in reserve on most strength sets.','Use controlled technique and stop if form breaks.','Practise handstands near a clear wall and learn safe exits.','Use only a securely installed pull-up bar.','Practise human flag only on a purpose-built, securely fixed pole.','Stop skill work if you feel wrist, elbow or shoulder pain.'];
const has=n=>D.routines.some(r=>r.name==n);
window.useDay=(i,quiet)=>{const [name,list]=DAYS[i];if(has(name))return;const r={name,folder:'5-Day Plan',ex:[],plan:{},target:{}};
 list.forEach(([n,sets,target,rest,muscle])=>{if(!LIB.some(x=>x.name==n))D.custom[n]=D.custom[n]||muscle;r.ex.push(n);r.plan[n]={rest,sets:Array.from({length:sets},()=>({kg:'',reps:''}))};r.target[n]=`${sets} × ${target}`});
 D.routines.push(r);if(!quiet){save();draw()}};
window.useWeek=()=>{DAYS.forEach((_,i)=>useDay(i,true));save();draw()};
const work=V.work;
V.work=()=>work()+`<h3>5-day home + calisthenics plan</h3><small>Two 10 kg dumbbells and a pull-up bar. Rest on Tuesday and Sunday. For holds, enter seconds in the reps box.</small>${DAYS.every(d=>has(d[0]))?'<p>✓ All 5 days are in your routines</p>':btn('Add all 5 days','useWeek()','w p')}`+
 DAYS.map(([name,list],i)=>`<div class="c"><b>${esc(name)}</b><br><small>${list.map(x=>`${esc(x[0])} ${x[1]} × ${x[2]}`).join('<br>')}</small>${has(name)?'<br><small>✓ Saved</small>':btn('Save this day',`useDay(${i})`,'w')}</div>`).join('')+
 `<details class="c"><summary>Skill progressions</summary>${PATHS.map(([k,v])=>`<p><b>${k}</b><br><small>${v}</small></p>`).join('')}</details><details class="c"><summary>Training rules</summary>${RULES.map(x=>`<p><small>${x}</small></p>`).join('')}</details>`;
/* keep the day's targets on the running workout */
const start=begin;begin=function(i){const fresh=!D.now,r=D.routines[i];start(i);if(fresh&&D.now&&r?.target){D.now.target=r.target;save();draw()}};
const base=draw;draw=function(){base();if(S.at(-1)[0]!='log'||!D.now?.target)return;
 document.querySelectorAll('#v a[data-n]').forEach(a=>{const t=D.now.target[a.dataset.n];if(t)a.parentNode.insertAdjacentHTML('afterend',`<small>Target: ${esc(t)}</small>`)})};
draw();
})();
