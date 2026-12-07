(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const TAU = Math.PI * 2;

  /* ---------------- 寄语库 ---------------- */
  const BLESSINGS = [
    '今年没来得及说的话，都挂在树上了。',
    '雪落下来的时候，记得抬头。',
    '愿你今年的愿望，都赶在雪化之前实现。',
    '圣诞夜不用许愿了，你已经够好。',
    '把这一年没舍得花的运气，今天都给你。',
    '树是我搭的，灯是我点的，剩下的话你自己听。',
    '想见你，所以做了一棵树。',
    '你在的地方，不用下雪也是圣诞。',
    '愿你身边有热汤，有暖气，有说不完的话。',
    '这一棵树只挂了一件事：你平安。',
    '冬天会很长，记得把自己裹好。',
    '如果有人问你冷不冷，我希望是我先问。',
    '灯亮着，就当我在。',
    '今年的雪来得晚，但我等你的心没晚。',
    '祝你今晚梦到的事，明年都会发生。',
    '我不擅长说好听的话，所以做了这个。',
    '圣诞快乐，我的偏心只给你。',
    '这棵树上的每一颗灯，都是想你的次数。',
    '愿你被世界温柔以待，也别忘温柔待人。',
    '你笑起来的时候，比这棵树亮。',
    '别急着长大，先把今年的雪看完。',
    '愿你的日子像这棵树，越往上越亮。',
    '想送你一整个冬天，但只能先送一棵树。',
    '光会灭，话会旧，我还在。',
    '如果今年很难，那就把今晚当作奖励。',
    '愿你明年说起今年，还能笑出来。',
    '这棵树有点笨，但它替我说了。',
    '圣诞这天，允许你什么都不做。',
    '祝你吃到热的，睡到自然醒。',
    '雪是冷的，句子是热的，拿去吧。',
    '你不需要完美，你只需要在场。',
    '愿有人陪你走夜路，也有人陪你看雪。',
    '我数了数，想你比下雪还密。',
    '今年没送你礼物，送你一棵会亮的树。',
    '无论你在哪，今晚有人想着你。',
    '祝你有一个可以随时回去的家。',
    '冬天很长，愿你的耐心比冬天长。',
    '圣诞快乐，不用回我，看到就好。',
    '愿你的烦恼像雪，落了就化。',
    '这棵树会一直在，我说话算话。',
    '祝你被爱，被记得，被好好对待。',
    '今年学会的事：把喜欢说出口。所以我说了。',
    '愿你有个不用解释的拥抱。',
    '灯光落在你身上的时候，别躲。',
    '祝你今年的遗憾，明年有人补上。',
    '一想到今晚有人在看同一片雪，就不冷了。',
    '圣诞快乐，愿你被这世界对的次数多一点。',
    '你值得一个不像客套的祝福，所以这棵是手做的。',
    '愿你在冬天里也有春天的心情。',
    '雪人站一夜就化了，我留下的这棵树会久一点。',
    '祝你身边的人都健康，这是最难的一件事。',
    '想说的太多，世界太吵，树替我说。',
    '祝你以后遇到的事，都比想象的好一点。',
    '灯串我绕了十一圈，每一圈都在想你。',
    '这个页面不会过期，你想我的时候可以打开。',
    '圣诞快乐，我把一年的好运都押在今晚了。',
    '愿你今天可以名正言顺地只属于自己。',
    '雪落在肩上别拍掉，那是我在叫你。',
    '祝你今年剩下的日子，比前面都顺。',
    '我准备了很多话，最后只说了圣诞快乐。',
    '愿你不必讨好谁，也被人偏爱。',
    '冬天的晚上早点回家，我等你。',
    '祝你拥有一个不赶时间的冬天。',
    '愿你想去的地方都有人同行。',
    '这棵树不会说话，但它今晚替你许了一个愿。',
    '祝你明年不必再熬夜。',
    '愿你收到这条的时候，正好有空停下来。'
  ];

  const THEME_ORDER = ['pine', 'ice', 'gold'];
  const LS_KEY = 'xmas-tree-v1';
  const DEFAULT_PHOTOS = [
    { src: 'gallery/1.jpg', cap: '2026 · 冬' },
    { src: 'gallery/2.jpg', cap: '那天下午' },
    { src: 'gallery/3.jpg', cap: '还欠你一张' },
    { src: 'gallery/4.jpg', cap: '明年补上' }
  ];

  /* ---------------- 状态 ---------------- */
  const state = {
    theme: 'pine',
    name: '',
    msg: '',
    custom: false,
    reveal: false,
    revealAt: 0,
    photos: [],
    disperse: 0
  };
  const cards = [];
  const tree = new XmasTree($('#tree'));

  /* ---------------- 工具 ---------------- */
  let toastTimer = 0;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function openViewer(src, cap) {
    $('#viewerImg').src = src;
    $('#viewerCap').textContent = cap || '';
    $('#viewer').hidden = false;
  }
  $('#viewer').addEventListener('click', () => { $('#viewer').hidden = true; });

  function pickRandom(except) {
    let s = BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)];
    if (except && BLESSINGS.length > 1) {
      let guard = 0;
      while (s === except && guard++ < 8) s = BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)];
    }
    return s;
  }

  function renderCopy() {
    $('#toName').textContent = state.name || '看到这棵树的你';
    $('#msgText').textContent = state.msg;
  }

  function saveDraft() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        theme: state.theme, name: state.name, msg: state.msg, custom: state.custom
      }));
    } catch (e) { /* 隐私模式下忽略 */ }
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  /* ---------------- 照片 ---------------- */
  const P = () => (window.innerWidth < 760 ? 96 : 150);

  function slots() {
    const w = window.innerWidth, h = window.innerHeight;
    if (w < 760) {
      return [
        { x: w * 0.16, y: h * 0.42, r: -8 },
        { x: w * 0.84, y: h * 0.40, r: 7 },
        { x: w * 0.80, y: h * 0.63, r: -5 },
        { x: w * 0.18, y: h * 0.64, r: 6 },
        { x: w * 0.50, y: h * 0.365, r: 0 }
      ];
    }
    return [
      { x: w * 0.775, y: h * 0.215, r: -7 },
      { x: w * 0.872, y: h * 0.395, r: 6 },
      { x: w * 0.888, y: h * 0.625, r: -5 },
      { x: w * 0.760, y: h * 0.760, r: 8 },
      { x: w * 0.598, y: h * 0.560, r: -6 },
      { x: w * 0.545, y: h * 0.855, r: 4 }
    ];
  }

  function makeCard(photo, i) {
    const el = document.createElement('figure');
    el.className = 'polaroid';
    el.style.setProperty('--i', i);
    const ph = document.createElement('div');
    ph.className = 'ph';
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.onerror = () => {
      el.dataset.broken = '1';
      img.style.display = 'none';
      ph.style.background = 'linear-gradient(150deg,#3d4a44,#71805f 55%,#c7b48d)';
    };
    img.src = photo.src;
    const cap = document.createElement('figcaption');
    cap.textContent = photo.cap || '';
    ph.appendChild(img);
    el.appendChild(ph);
    el.appendChild(cap);
    $('#photos').appendChild(el);
    const card = {
      el, img, ph, i,
      t: 0, delay: i * 110,
      rot: (Math.random() * 40 - 20),
      seed: Math.random()
    };
    el.addEventListener('click', () => {
      if (card.t < 0.75) return;
      openViewer(photo.src, photo.cap);
    });
    cards.push(card);
    return card;
  }

  function rebuildCards() {
    $('#photos').innerHTML = '';
    cards.length = 0;
    state.photos.forEach((p, i) => makeCard(p, i));
  }

  function addPhoto(src, cap) {
    if (state.photos.length >= 10) {
      toast('最多挂 10 张，已经够了');
      return;
    }
    state.photos.push({ src, cap: cap || '今晚' });
    makeCard(state.photos[state.photos.length - 1], state.photos.length - 1);
    persistPhotos();
    reveal(true);
  }

  /* IndexedDB 存用户上传的照片 */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const req = indexedDB.open('xmas-tree', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
    return dbp;
  }
  async function persistPhotos() {
    try {
      const d = await db();
      const tx = d.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(state.photos.filter(p => p.src.startsWith('data:')), 'photos');
    } catch (e) { /* 忽略 */ }
  }
  async function restorePhotos() {
    try {
      const d = await db();
      const tx = d.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').get('photos');
      const saved = await new Promise((res, rej) => {
        req.onsuccess = () => res(req.result || []);
        req.onerror = () => rej(req.error);
      });
      if (saved && saved.length) {
        saved.forEach(p => {
          state.photos.push(p);
          makeCard(p, state.photos.length - 1);
        });
      }
    } catch (e) { /* 忽略 */ }
  }

  /* ---------------- 交互：露出 / 收回 ---------------- */
  let idleTimer = 0;
  function reveal(on) {
    if (on === state.reveal) { bumpIdle(); return; }
    state.reveal = on;
    state.revealAt = performance.now();
    bumpIdle();
  }
  function bumpIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      state.reveal = false;
      tree.setDisperseTarget(0);
    }, 9000);
  }

  window.addEventListener('pointermove', (e) => {
    tree.setPointer(e.clientX, e.clientY, 1);
    if (!state.reveal) reveal(true);
    bumpIdle();
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, textarea, .card')) return;
    tree.setPointer(e.clientX, e.clientY, 1.4);
    tree.setDisperseTarget(0.95);
    setTimeout(() => { if (!gesture.open) tree.setDisperseTarget(0); }, 700);
    reveal(true);
  }, { passive: true });

  /* ---------------- 照片动画 ---------------- */
  let lastTick = performance.now();
  function photoTick(now) {
    const dt = Math.min(0.05, (now - lastTick) / 1000) || 0.016;
    lastTick = now;
    const S = slots();
    const svg = $('#strings');
    let paths = '';
    const W = window.innerWidth, H = window.innerHeight;
    const pw = P();

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const want = (state.reveal && (now - state.revealAt) > c.delay) ? 1 : 0;
      c.t += (want - c.t) * (1 - Math.exp(-dt * (want > c.t ? 4.4 : 6.5)));
      if (c.t < 0.006 && want === 0) { c.el.style.opacity = '0'; continue; }
      const e = 1 - Math.pow(1 - c.t, 3);
      const a = tree.getAnchor(i);
      const s = S[i % S.length];
      const x = a.x + (s.x - a.x) * e;
      const y = a.y + (s.y - a.y) * e;
      const hs = Math.max(0.05, 9 / pw);
      const k = hs + (1 - hs) * e;
      const rot = c.rot * (1 - e) + s.r * e;
      c.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) ' +
        'translate(-50%,-50%) rotate(' + rot.toFixed(2) + 'deg) scale(' + k.toFixed(3) + ')';
      c.el.style.opacity = (0.5 + 0.5 * e).toFixed(3);
      c.el.style.filter = e < 0.35 ? 'blur(0.6px)' : 'none';
      c.el.classList.toggle('live', e > 0.8);
      c.el.style.zIndex = String(10 + Math.round(c.t * 10));

      if (e > 0.12) {
        const topX = x, topY = y - pw * 0.62 * e;
        const mx = (a.x + topX) / 2, my = (a.y + topY) / 2 + 10;
        paths += '<path d="M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' +
          my.toFixed(1) + ' ' + topX.toFixed(1) + ' ' + topY.toFixed(1) + '" opacity="' +
          (0.55 * e).toFixed(2) + '"/>';
      }
    }
    svg.innerHTML = paths;
    requestAnimationFrame(photoTick);
  }

  /* ---------------- 主题 ---------------- */
  function setTheme(name, silent) {
    if (THEME_ORDER.indexOf(name) < 0) name = 'pine';
    state.theme = name;
    tree.setTheme(name);
    document.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b.dataset.theme === name));
    document.documentElement.style.setProperty('--accent', name === 'ice' ? '#9fdcff' : '#e7bd85');
    if (!silent) { saveDraft(); }
  }
  document.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.dataset.theme));
  });

  /* ---------------- 寄语编辑 ---------------- */
  const modal = $('#modal');
  const inName = $('#inName'), inMsg = $('#inMsg'), count = $('#count');

  function openEditor() {
    inName.value = state.name;
    inMsg.value = state.msg;
    count.textContent = inMsg.value.length + '/90';
    modal.hidden = false;
    setTimeout(() => inMsg.focus(), 60);
  }
  function closeEditor() { modal.hidden = true; }

  $('#btnEdit').addEventListener('click', openEditor);
  $('#btnCancel').addEventListener('click', closeEditor);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeEditor(); });
  inMsg.addEventListener('input', () => { count.textContent = inMsg.value.length + '/90'; });
  $('#btnRand').addEventListener('click', () => {
    inMsg.value = pickRandom(inMsg.value);
    count.textContent = inMsg.value.length + '/90';
  });
  $('#msgForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.name = inName.value.trim();
    state.msg = inMsg.value.trim() || state.msg;
    state.custom = true;
    renderCopy();
    saveDraft();
    closeEditor();
    reveal(true);
  });
  $('#btnReroll').addEventListener('click', () => {
    state.msg = pickRandom(state.msg);
    state.custom = false;
    renderCopy();
    saveDraft();
    reveal(true);
  });

  /* ---------------- 上传照片 ---------------- */
  $('#btnPhoto').addEventListener('click', () => $('#fileInput').click());
  $('#fileInput').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    for (const f of files) {
      if (!/^image\//.test(f.type)) continue;
      try {
        const src = await shrink(f, 880);
        addPhoto(src, captionFor(f.name));
      } catch (err) { toast('这张图读不出来，换一张试试'); }
    }
  });

  function captionFor(name) {
    const d = new Date();
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function shrink(file, max) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }

  /* ---------------- 摄像头 / 手势 ---------------- */
  const camPanel = $('#camPanel'), camVideo = $('#camVideo'), camStatus = $('#camStatus');
  let stream = null, handLandmarker = null, camLoop = 0;
  const gesture = { open: false, openness: 0, running: false };
  let lastVideoTime = -1;

  $('#btnCam').addEventListener('click', () => { gesture.running ? stopCam() : startCam(); });
  camPanel.addEventListener('click', () => { if (gesture.running) stopCam(); });

  async function startCam() {
    camPanel.hidden = false;
    camStatus.textContent = '正在打开摄像头…';
    camStatus.classList.remove('ok');
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false
      });
      camVideo.srcObject = stream;
      await camVideo.play();
      gesture.running = true;
      $('#btnCam').textContent = '关掉摄像头';
    } catch (err) {
      camStatus.textContent = '摄像头没打开：' + (err && err.name === 'NotAllowedError' ? '你拒绝了权限' : '这台机器可能没有可用摄像头');
      return;
    }
    camStatus.textContent = '正在加载手势模型…';
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const fileset = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 1
      });
      camStatus.textContent = '张开手掌散开，握拳收回来';
      camStatus.classList.add('ok');
      detectLoop();
    } catch (err) {
      camStatus.textContent = '手势模型没加载上（网络限制），可以用鼠标划过树来互动';
      camStatus.classList.remove('ok');
    }
  }

  function stopCam() {
    cancelAnimationFrame(camLoop);
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    camVideo.srcObject = null;
    if (handLandmarker) { try { handLandmarker.close(); } catch (e) {} handLandmarker = null; }
    gesture.running = false;
    gesture.open = false;
    camPanel.hidden = true;
    $('#btnCam').textContent = '打开摄像头';
    tree.setDisperseTarget(0);
  }

  function detectLoop() {
    if (!gesture.running || !handLandmarker) return;
    const v = camVideo;
    if (v.readyState >= 2 && v.currentTime !== lastVideoTime) {
      lastVideoTime = v.currentTime;
      try {
        const res = handLandmarker.detectForVideo(v, performance.now());
        if (res && res.landmarks && res.landmarks.length) {
          applyHand(res.landmarks[0]);
        } else {
          gesture.openness *= 0.9;
          if (gesture.openness < 0.5) { gesture.open = false; }
        }
      } catch (e) { /* 单帧失败忽略 */ }
    }
    camLoop = requestAnimationFrame(detectLoop);
  }

  function dist(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = (a.z || 0) - (b.z || 0);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  function applyHand(lm) {
    const palm = dist(lm[0], lm[9]) || 0.001;
    const tips = [8, 12, 16, 20];
    let sum = 0;
    for (const i of tips) sum += dist(lm[i], lm[0]) / palm;
    const raw = sum / tips.length;               // 张开约 1.9-2.6，握拳约 1.1-1.4
    gesture.openness = gesture.openness * 0.72 + raw * 0.28;

    const isOpen = gesture.openness > 1.78;
    const isFist = gesture.openness < 1.42;
    if (isOpen !== gesture.open) {
      gesture.open = isOpen;
      if (isOpen) { reveal(true); tree.setDisperseTarget(0.9); }
    }
    if (isFist) { reveal(false); tree.setDisperseTarget(0); }

    // 手掌位置驱动光点
    const nx = 1 - lm[9].x, ny = lm[9].y;
    tree.setPointer(nx * window.innerWidth, ny * window.innerHeight, 1.3);
    bumpIdle();
  }

  /* ---------------- 分享 ---------------- */
  function payload() {
    return new URLSearchParams({ n: state.name || '', m: state.msg, t: state.theme }).toString();
  }
  function link() {
    return location.href.split('#')[0] + '#' + payload();
  }
  $('#btnShare').addEventListener('click', async () => {
    const url = link();
    try {
      await navigator.clipboard.writeText(url);
      toast(location.protocol === 'file:' ? '复制好了，但本地文件的链接只能在这台电脑打开' : '链接复制好了，发给 TA 吧');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('链接复制好了'); }
      catch (e2) { toast('复制不了，手动复制地址栏吧'); }
      ta.remove();
    }
  });

  function readHash() {
    const h = location.hash.slice(1);
    if (!h) return;
    const q = new URLSearchParams(h);
    if (!q.has('m')) return;
    state.msg = q.get('m') || '';
    state.name = q.get('n') || '';
    state.theme = THEME_ORDER.indexOf(q.get('t')) >= 0 ? q.get('t') : 'pine';
    state.custom = true;
  }

  /* ---------------- 存成卡片 ---------------- */
  $('#btnPoster').addEventListener('click', () => makePoster().catch(() => toast('卡片生成失败')));

  function wrapText(ctx, text, maxWidth) {
    const lines = [];
    let line = '';
    for (const ch of text) {
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = ch; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  async function makePoster() {
    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const pal = window.XMAS_PALETTES[state.theme];

    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, pal.bgTop); grad.addColorStop(1, pal.bgBottom);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);

    // 光斑
    for (let i = 0; i < 18; i++) {
      const x = Math.random() * W, y = Math.random() * H * 0.85, r = 40 + Math.random() * 160;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, pal.bokeh); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.05 + Math.random() * 0.07;
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;

    // 粒子树（右半，静态）
    const cx = W * 0.74, baseY = 1210, baseR = 190, treeH = 560;
    const sprites = pal.dots.map(window.XMAS_SPRITE);
    const lightS = window.XMAS_SPRITE(pal.light);
    g.globalCompositeOperation = 'lighter';
    const rnd = (function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })(9);
    for (let i = 0; i < 2600; i++) {
      const t = 1 - Math.sqrt(1 - rnd());
      const a = rnd() * TAU;
      const r = baseR * (1 - t) * (0.92 + rnd() * 0.16);
      const x = cx + r * Math.cos(a);
      const y = baseY - t * treeH + (rnd() - 0.5) * 8;
      const ci = rnd() < 0.55 ? 1 : (rnd() < 0.7 ? 2 : 3);
      const s = (4 + rnd() * 5) * (1 + (r * Math.sin(a) / baseR) * 0.2);
      g.globalAlpha = 0.25 + rnd() * 0.55;
      g.drawImage(sprites[ci], x - s, y - s, s * 2, s * 2);
    }
    for (let i = 0; i < 420; i++) {
      const t = i / 419, a = t * TAU * 10.5 + 0.7;
      const r = baseR * (1 - t) * 1.05;
      const x = cx + r * Math.cos(a), y = baseY - t * treeH;
      const s = 3 + (i % 3);
      g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(i * 0.8));
      g.drawImage(lightS, x - s * 2, y - s * 2, s * 4, s * 4);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;

    // 文案
    const serif = '"Songti SC","STSong","Source Han Serif SC","Noto Serif SC",SimSun,serif';
    const script = '"Palace Script","Edwardian Script ITC",cursive';
    const left = 96;
    g.fillStyle = '#b18f61';
    g.font = '22px Georgia, serif';
    g.fillText('C H R I S T M A S   2 0 2 6', left, 170);

    try { await document.fonts.load('104px "Palace Script"'); } catch (e) { /* 退回衬线 */ }
    g.fillStyle = '#fff7e8';
    g.font = '104px ' + script;
    g.fillText('Merry', left, 268);
    g.fillText('Christmas', left, 372);

    g.fillStyle = '#e7bd85';
    g.font = '26px ' + serif;
    g.fillText('写给 ' + (state.name || '看到这棵树的你'), left, 432);

    g.fillStyle = '#d2d7e3';
    g.font = '34px ' + serif;
    const lines = wrapText(g, state.msg, 560);
    lines.slice(0, 7).forEach((ln, i) => g.fillText(ln, left, 512 + i * 60));

    // 照片
    const imgs = await Promise.all(state.photos.slice(0, 3).map(p => loadImg(p.src)));
    imgs.forEach((img, i) => {
      if (!img) return;
      const pw = 210, ph = 210 * 1.04, px = left + i * 232, py = 900;
      const rot = (i % 2 ? 1 : -1) * (2 + i * 1.5);
      g.save();
      g.translate(px + pw / 2, py + ph / 2);
      g.rotate(rot * Math.PI / 180);
      g.fillStyle = '#fbf6ea';
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 10;
      g.fillRect(-pw / 2 - 9, -ph / 2 - 9, pw + 18, ph + 34);
      g.shadowColor = 'transparent';
      g.drawImage(img, -pw / 2, -ph / 2, pw, ph);
      g.restore();
    });

    g.fillStyle = '#6f7789';
    g.font = '20px ' + serif;
    g.fillText('2026 · 圣诞快乐', left, 1278);

    const url = c.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = '圣诞快乐-' + ((state.name || '树') + '') + '.png';
    a.click();
    toast('卡片存到相册了');
  }

  function loadImg(src) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }

  /* ---------------- 尺寸变化 ---------------- */
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { /* slots 每帧读窗口尺寸，无需重建 */ }, 120);
  });

  /* ---------------- 启动 ---------------- */
  (function boot() {
    const draft = loadDraft();
    readHash();
    if (!state.msg) {
      state.msg = draft && draft.msg ? draft.msg : pickRandom();
      if (draft && draft.name) state.name = draft.name;
    }
    if (!state.msg) state.msg = pickRandom();
    if (draft && draft.theme) state.theme = draft.theme;

    setTheme(state.theme, true);
    renderCopy();

    if (!state.photos.length) {
      DEFAULT_PHOTOS.forEach(p => state.photos.push(p));
      rebuildCards();
    }
    restorePhotos();

    requestAnimationFrame(photoTick);
    setTimeout(() => { if (!state.reveal) { /* 首屏不逼迫互动，就给一点提示 */ } }, 1200);
  })();

  /* 调试/截图钩子：不参与界面 */
  window.__xmas = { tree, state, photoTick, renderCopy, cards, slots };

  window.addEventListener('error', (e) => {
    const p = document.createElement('pre');
    p.id = 'boot-error';
    p.textContent = String(e.message) + '\n' + (e.filename || '') + ':' + (e.lineno || '');
    p.style.cssText = 'position:fixed;left:8px;top:8px;z-index:999;color:#ff8080;font-size:11px;max-width:60vw;white-space:pre-wrap';
    document.body.appendChild(p);
  });
})();