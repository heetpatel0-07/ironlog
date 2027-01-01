/* IronLog: 3D muscle anatomy + estimated workout calories.
   Loaded after body.js and features.js. Does not touch the share-card code. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);

  const kgValue = n =>
    D.set.unit === 'lb' ? (+n || 0) * 0.45359237 : (+n || 0);

  const latestWeightKg = () => {
    const measured = D.body && D.body.length
      ? +(D.body[D.body.length - 1].v[0] || 0)
      : 0;

    return measured > 0
      ? kgValue(measured)
      : +(D.set.bodyWeightKg || 0);
  };

  const weightPrompt = () => {
    const old = latestWeightKg();

    const entered = prompt(
      'Enter your current body weight in kg for calorie estimates',
      old ? String(Math.round(old * 10) / 10) : ''
    );

    if (entered === null) return 0;

    const n = +entered;

    if (!(n > 0 && n < 400)) {
      alert('Please enter a valid body weight in kg.');
      return 0;
    }

    D.set.bodyWeightKg = n;
    save();

    return n;
  };

  // Estimated workout energy using MET, body mass and duration.
  function estimateWorkout(w, weightKg) {
    const valid = (w.ex || []).flatMap(e =>
      (e.sets || [])
        .filter(s => s.ok !== false)
        .map(s => ({ e, s }))
    );

    if (!valid.length || !(weightKg > 0)) {
      return { total: 0, exercises: [] };
    }

    // Clock time is limited by the work actually logged, so a timer
    // left running can't add calories.
    const cardio = valid.reduce((n, x) => n + Math.max(0, +x.s.min || 0), 0);
    const strength = valid.filter(x => !(+x.s.min > 0)).length;
    const elapsed = +w.min || (Date.now() - w.t) / 60000;
    const durationMin = Math.max(1, Math.round(cardio +
      Math.min(strength * 3.5, Math.max(strength * 1.5, elapsed - cardio))));

    const totalReps = valid.reduce(
      (n, x) => n + Math.max(0, +x.s.reps || 0),
      0
    );

    const totalSets = valid.length;

    const totalLoad = valid.reduce(
      (n, x) =>
        n + kgValue(x.s.kg) * Math.max(0, +x.s.reps || 0),
      0
    );

    const averageLoad = totalReps ? totalLoad / totalReps : 0;

    const met =
      (averageLoad >= weightKg * 0.65 || totalSets >= 20)
        ? 6
        : 3.5;

    const kcal =
      met * 3.5 * weightKg * durationMin / 200;

    const weights = (w.ex || []).map(e => {
      const reps = (e.sets || [])
        .filter(s => s.ok !== false)
        .reduce(
          (n, s) => n + Math.max(0, +s.reps || 0),
          0
        );

      const setsCount = (e.sets || [])
        .filter(s => s.ok !== false).length;

      return Math.max(1, reps + setsCount * 5);
    });

    const denom =
      weights.reduce((a, b) => a + b, 0) || 1;

    const exercises = weights.map(
      x => kcal * x / denom
    );

    return {
      total: Math.round(kcal),
      exercises: exercises.map(x => Math.round(x * 10) / 10),
      met,
      weightKg,
      durationMin
    };
  }

  // Exercise muscle name mapping.
  const MUSCLE_IDS = {
    chest: 'chest',
    biceps: 'biceps',
    triceps: 'triceps',
    shoulders: 'deltoids',
    deltoids: 'deltoids',
    forearms: 'forearms',
    forearm: 'forearms',
    abdominals: 'abs',
    abs: 'abs',
    obliques: 'obliques',
    quadriceps: 'quads',
    quads: 'quads',
    hamstrings: 'hamstrings',
    calves: 'calves',
    glutes: 'glutes',
    gluteal: 'glutes',
    lats: 'lats',
    'upper back': 'lats',
    'middle back': 'traps',
    traps: 'traps',
    trapezius: 'traps',
    'lower back': 'lowerback',
    neck: 'traps',
    abductors: 'glutes',
    adductors: 'quads'
  };

  const muscleId = m =>
    MUSCLE_IDS[String(m || '').toLowerCase()] || null;

  const scoreMuscles = entries => {
    const scores = {};

    (entries || []).forEach(({ name, sets }) => {
      const x = info(name);

      const primary = x.primaryMuscles || [];
      const secondary = x.secondaryMuscles || [];

      primary.forEach(m => {
        const id = muscleId(m);

        if (id) {
          scores[id] = (scores[id] || 0) + sets * 1;
        }
      });

      secondary.forEach(m => {
        const id = muscleId(m);

        if (id) {
          scores[id] = (scores[id] || 0) + sets * 0.5;
        }
      });
    });

    return scores;
  };

  function renderAnatomy(host, scores) {
    if (host) host.innerHTML = body(scores);
  }

  // Styling.
  const css = document.createElement('style');

  css.textContent = `
    .il3d-wrap {
      border: 1px solid #e5e7eb;
      border-radius: 16px;
      padding: 10px;
      background: #fff;
      margin: 10px 0;
    }

    .il3d-controls {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .il3d-controls button {
      padding: 8px 14px;
    }

    .il3d-legend {
      margin-left: auto;
      font-size: 11px;
      color: #778;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .il3d-legend i {
      display: inline-block;
      width: 55px;
      height: 8px;
      border-radius: 8px;
      background: linear-gradient(
        90deg, #dceeff, #0756b5
      );
    }

    .il3d-canvas {
      width: 100%;
      height: 360px;
      touch-action: pan-y;
    }

    .il3d-canvas canvas {
      display: block;
      width: 100%;
      height: 360px;
      border-radius: 10px;
    }

    .il-calories {
      font-weight: 700;
      color: #087443;
    }
  `;

  document.head.appendChild(css);

  // Body weight setting.
  const oldSettings = V.settings;

  V.settings = () =>
    oldSettings() +
    `<h3>Body weight for calorie estimates</h3>
    <div class="r">
      <input
        id="il-weight"
        type="number"
        min="1"
        max="400"
        step="0.1"
        placeholder="Weight in kg"
        value="${latestWeightKg() || ''}"
      >

      <button class="p" onclick="
        (function(){
          const n = +document.getElementById('il-weight').value;

          if(n > 0 && n < 400){
            D.set.bodyWeightKg = n;
            save();
            alert('Body weight saved');
          } else {
            alert('Enter a valid weight in kg');
          }
        })()
      ">
        Save weight
      </button>
    </div>

    <small>
      Latest Body Measurements weight is used automatically when available.
    </small>`;

  // Screen rendering.
  const oldDraw = draw;

  draw = function () {
    oldDraw();

    const [screen, arg] = S.at(-1) || [];

    if (screen === 'stats') {
      const span = 7 * 864e5;
      const now = Date.now();
      const w = latestWeightKg();

      const recent = D.history.filter(
        x => now - x.t < span
      );

      const kcal = recent.reduce(
        (n, x) => n + (+x.calories || 0),
        0
      );

      const cal = document.createElement('div');

      cal.className = 'c';

      cal.innerHTML = `
        <b>Estimated calories, last 7 days</b>
        <div class="kcal" data-n="${Math.round(kcal)}">
          ${Math.round(kcal)} kcal
        </div>
        <small>
          ${
            w
              ? `Using body weight ${w.toFixed(1)} kg`
              : 'Add body weight in Settings to calculate calories.'
          }
        </small>
      `;

      ($('v').querySelector('svg.anat') || $('v').lastElementChild).after(cal);
    }
  };

  // Completion summary.
  const baseSummary = V.summary;

  V.summary = () => {
    const w = D.history && D.history[0];

    return baseSummary() +
      (
        w && w.calories
          ? `
            <div class="c">
              <b>🔥 Estimated calories burned</b>

              <div
                class="il-calories"
                style="font-size:28px"
              >
                ${w.calories} kcal
              </div>

              <small>
                Estimated using ${w.weightKg || 0} kg body weight
                and ${w.activeMin || w.min || 0} active minutes.
                Not a measured value.
              </small>
            </div>
          `
          : ''
      );
  };

  // Save estimated calories when finishing a workout.
  const oldFinish = finish;

  finish = function () {
    if (!D.now) return oldFinish();

    let weight = latestWeightKg();

    if (!weight) {
      weight = weightPrompt();
    }

    if (!weight) return;

    const w = D.now;

    w.min = Math.max(
      1,
      Math.round((Date.now() - w.t) / 60000)
    );

    const estimate = estimateWorkout(w, weight);

    w.weightKg = weight;
    w.calories = estimate.total;
    w.calorieMethod = 'MET v2';
    w.activeMin = estimate.durationMin;

    w.ex.forEach((e, i) => {
      e.calories = estimate.exercises[i] || 0;
    });

    oldFinish();

    // A duration over 4 hours means the workout was left open.
    if (D.now !== w && w.min > 240) {
      w.min = w.activeMin;
      save();
    }
  };

  // Repair workouts saved with the old clock-time formula (old values kept).
  let fixed = false;
  D.history.forEach(w => {
    if (w.calorieMethod !== 'MET estimate' || !w.weightKg) return;
    const est = estimateWorkout(w, w.weightKg);
    w.oldCalories = w.calories;
    w.oldMin = w.min;
    w.calories = est.total;
    w.activeMin = est.durationMin;
    w.calorieMethod = 'MET v2';
    if (w.min > 240) w.min = est.durationMin;
    w.ex.forEach((e, i) => { e.calories = est.exercises[i] || 0; });
    fixed = true;
  });
  if (fixed) save();

  // Live workout screen.
  const originalLog = V.log;

  V.log = () => {
    const html = originalLog();

    if (!D.now) return html;

    const weight = latestWeightKg();

    const min = Math.max(
      1,
      (Date.now() - D.now.t) / 60000
    );

    const active = D.now.ex
      .map(e => ({
        name: e.n,
        sets: e.sets.filter(
          s => s.ok !== false
        ).length
      }))
      .filter(x => x.sets);

    const estimate = weight
      ? estimateWorkout(
          { ...D.now, min: Math.round(min) },
          weight
        ).total
      : 0;

    return html +
      `
        <div class="c">
          <b>🔥 Estimated calories so far</b>

          <div
            class="il-calories"
            style="font-size:24px"
          >
            ${
              weight
                ? estimate + ' kcal'
                : 'Add body weight in Settings'
            }
          </div>

          <small>
            Estimate updates with workout duration,
            completed sets and reps.
          </small>
        </div>

        <h3>Muscles trained in this workout</h3>
        <div id="il-live-anatomy"></div>
      `;
  };

  const draw2 = draw;

  draw = function () {
    draw2();

    if ((S.at(-1) || [])[0] === 'log') {
      const entries = D.now
        ? D.now.ex
            .map(e => ({
              name: e.n,
              sets: e.sets.filter(
                s => s.ok !== false
              ).length
            }))
            .filter(x => x.sets > 0)
        : [];

      renderAnatomy(
        $('il-live-anatomy'),
        scoreMuscles(entries)
      );
    }
  };

})();
