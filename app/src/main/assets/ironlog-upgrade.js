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

    const durationMin = Math.max(
      1,
      +w.min || Math.round((Date.now() - w.t) / 60000)
    );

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

  // Three.js procedural male anatomy.
  function renderAnatomy(host, scores, options = {}) {
    if (!host) return;

    if (!window.THREE) {
      host.innerHTML =
        '<div class="c"><b>3D model unavailable offline.</b>' +
        '<br><small>Connect to the internet to load the 3D renderer.</small></div>' +
        (typeof body === 'function'
          ? body(options.fallback || {})
          : '');

      return;
    }

    const THREE = window.THREE;

    host.innerHTML = `
      <div class="il3d-wrap">
        <div class="il3d-controls">
          <button type="button" data-side="front" class="p">Front</button>
          <button type="button" data-side="back">Back</button>
          <span class="il3d-legend">Low <i></i> High</span>
        </div>
        <div class="il3d-canvas"></div>
      </div>
    `;

    const canvasHost = host.querySelector('.il3d-canvas');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(
      32, 1, 0.1, 100
    );

    camera.position.set(0, 1.5, 8.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(
      canvasHost.clientWidth || 320,
      360
    );

    canvasHost.appendChild(renderer.domElement);

    scene.add(
      new THREE.HemisphereLight(
        0xffffff, 0x667080, 2.0
      )
    );

    const key = new THREE.DirectionalLight(
      0xffffff, 2.2
    );

    key.position.set(-3, 5, 6);
    scene.add(key);

    const fill = new THREE.DirectionalLight(
      0xaacbff, 1.1
    );

    fill.position.set(4, 2, -4);
    scene.add(fill);

    const root = new THREE.Group();
    scene.add(root);

    const material = color =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.58,
        metalness: 0.02
      });

    const muscleMats = {};

    const max = Math.max(
      1,
      ...Object.values(scores)
    );

    const muscleColor = id => {
      const v = (scores[id] || 0) / max;

      if (!scores[id]) return 0xcbd0d6;

      const c = new THREE.Color(0xdceeff);

      c.lerp(
        new THREE.Color(0x0756b5),
        0.18 + 0.82 * v
      );

      return c;
    };

    const sphere = (
      id, x, y, z, sx, sy, sz, rotZ = 0
    ) => {
      const mat = material(muscleColor(id));

      muscleMats[id] = muscleMats[id] || [];
      muscleMats[id].push(mat);

      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 28, 20),
        mat
      );

      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.z = rotZ;

      root.add(mesh);

      return mesh;
    };

    const capsule = (
      id, a, b, radiusX, radiusZ
    ) => {
      const mid = new THREE.Vector3()
        .addVectors(
          new THREE.Vector3(...a),
          new THREE.Vector3(...b)
        )
        .multiplyScalar(0.5);

      const dir = new THREE.Vector3(...b)
        .sub(new THREE.Vector3(...a));

      const mesh = sphere(
        id,
        mid.x,
        mid.y,
        mid.z,
        radiusX,
        dir.length() / 2 + radiusX * 0.45,
        radiusZ
      );

      mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.normalize()
      );

      return mesh;
    };

    // Head, neck, torso and pelvis.
    sphere('skin', 0, 2.42, 0, 0.34, 0.43, 0.29);
    sphere('traps', 0, 1.92, 0, 0.36, 0.22, 0.24);
    sphere('chest', 0, 1.47, 0, 0.68, 0.48, 0.29);
    sphere('abs', 0, 0.83, 0.015, 0.40, 0.55, 0.23);

    sphere(
      'obliques', -0.39, 0.82, 0,
      0.18, 0.48, 0.20
    );

    sphere(
      'obliques', 0.39, 0.82, 0,
      0.18, 0.48, 0.20
    );

    sphere('glutes', 0, 0.13, -0.05, 0.52, 0.35, 0.28);

    // Arms and legs.
    [-1, 1].forEach(side => {
      sphere(
        'deltoids', side * 0.72, 1.72, 0,
        0.25, 0.29, 0.26, -side * 0.25
      );

      capsule(
        'biceps',
        [side * 0.82, 1.57, 0.02],
        [side * 1.00, 0.91, 0.04],
        0.17, 0.17
      );

      capsule(
        'triceps',
        [side * 0.83, 1.57, -0.17],
        [side * 1.01, 0.91, -0.14],
        0.16, 0.15
      );

      capsule(
        'forearms',
        [side * 1.01, 0.88, 0.02],
        [side * 1.10, 0.22, 0.02],
        0.13, 0.13
      );

      capsule(
        'quads',
        [side * 0.27, -0.12, 0.13],
        [side * 0.31, -1.00, 0.13],
        0.23, 0.20
      );

      capsule(
        'hamstrings',
        [side * 0.29, -0.12, -0.15],
        [side * 0.33, -1.00, -0.13],
        0.21, 0.18
      );

      capsule(
        'calves',
        [side * 0.34, -1.02, -0.02],
        [side * 0.36, -1.83, -0.03],
        0.16, 0.16
      );

      sphere(
        'calves', side * 0.36, -1.78, 0.02,
        0.17, 0.22, 0.18
      );

      sphere(
        'quads', side * 0.29, -0.48, 0.27,
        0.17, 0.38, 0.10
      );

      sphere(
        'lats', side * 0.40, 1.15, -0.20,
        0.29, 0.50, 0.13
      );

      sphere(
        'traps', side * 0.22, 1.78, -0.22,
        0.24, 0.30, 0.13
      );

      sphere(
        'glutes', side * 0.27, 0.10, -0.27,
        0.27, 0.27, 0.14
      );
    });

    // Front/back view.
    let dragging = false;
    let prevX = 0;

    const setSide = s => {
      camera.position.set(
        0,
        1.5,
        s === 'front' ? 8.4 : -8.4
      );

      camera.lookAt(0, 0.25, 0);

      host.querySelectorAll('[data-side]')
        .forEach(b =>
          b.classList.toggle(
            'p',
            b.dataset.side === s
          )
        );
    };

    setSide('front');

    const resize = () => {
      const w = canvasHost.clientWidth || 320;

      camera.aspect = w / 360;
      camera.updateProjectionMatrix();

      renderer.setSize(w, 360);
      renderer.render(scene, camera);
    };

    const down = e => {
      dragging = true;
      prevX = e.clientX;
    };

    const move = e => {
      if (!dragging) return;

      root.rotation.y +=
        (e.clientX - prevX) * 0.012;

      prevX = e.clientX;

      renderer.render(scene, camera);
    };

    const up = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener(
      'pointerdown', down
    );

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);

    host.querySelectorAll('[data-side]')
      .forEach(b =>
        b.addEventListener('click', () => {
          root.rotation.y = 0;
          setSide(b.dataset.side);
          renderer.render(scene, camera);
        })
      );

    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(canvasHost);
    }

    resize();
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

  // Exercise details anatomy.
  const oldExercise = V.ex;

  V.ex = (name, tab) => {
    const html = oldExercise(name, tab);

    if (tab && tab !== 'Summary') return html;

    return html +
      `<h3>Muscles used</h3>
       <div id="il-ex-anatomy"></div>
       <small>
         Primary muscles are emphasized; secondary muscles receive a lighter contribution.
       </small>`;
  };

  // Screen rendering.
  const oldDraw = draw;

  draw = function () {
    oldDraw();

    const [screen, arg] = S.at(-1) || [];

    if (screen === 'ex') {
      const scores = scoreMuscles([
        { name: arg, sets: 2 }
      ]);

      renderAnatomy(
        $('il-ex-anatomy'),
        scores
      );
    }

    if (screen === 'stats') {
      const span = 7 * 864e5;
      const now = Date.now();
      const entries = [];

      D.history
        .filter(w => now - w.t < span)
        .forEach(w =>
          w.ex.forEach(e =>
            entries.push({
              name: e.n,
              sets: e.sets.filter(
                s => s.ok !== false
              ).length
            })
          )
        );

      const scores = scoreMuscles(entries);

      const host = document.createElement('section');

      host.innerHTML = `
        <h3>3D MUSCLE DISTRIBUTION · LAST 7 DAYS</h3>
        <div id="il-stats-anatomy"></div>
        <small>
          Blue intensity reflects weighted training sets:
          primary 1.0, secondary 0.5.
        </small>
      `;

      const target = $('v').querySelector('h3');

      if (target) {
        target.after(host);
      } else {
        $('v').append(host);
      }

      renderAnatomy(
        $('il-stats-anatomy'),
        scores
      );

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
        <b>🔥 Estimated calories · 7 days</b>
        <div style="font-size:28px;margin:8px 0">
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

      $('il-stats-anatomy').after(cal);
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
                and ${w.min || 0} min of resistance training.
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
    w.calorieMethod = 'MET estimate';

    w.ex.forEach((e, i) => {
      e.calories = estimate.exercises[i] || 0;
    });

    oldFinish();
  };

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
