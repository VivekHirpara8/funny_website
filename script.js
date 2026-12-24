(() => {
  const giftBtn = document.getElementById('giftBtn');
  const celebrationLayer = document.getElementById('celebrationLayer');
  const lightsBar = document.getElementById('lightsBar');
  const audio = document.getElementById('christmasAudio');
  const toggleAudioBtn = document.getElementById('toggleAudioBtn');
  const audioBtnLabel = document.getElementById('audioBtnLabel');
  const moreConfettiBtn = document.getElementById('moreConfettiBtn');
  const resetGiftBtn = document.getElementById('resetGiftBtn');
  const canvas = document.getElementById('confettiCanvas');
  const ctx = canvas.getContext('2d');

  let isOpened = false;
  let animFrameId = null;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const particles = [];
  const snowflakes = [];

  const CONFETTI_COLORS = [
    '#ffd166',
    '#ef233c',
    '#2ec4b6',
    '#38b000',
    '#ffffff',
    '#4cc9f0',
    '#ff9f1c',
    '#f72585'
  ];

  // Build twinkling light bulbs cleanly across the top
  function buildLights() {
    if (!lightsBar || lightsBar.childElementCount > 0) return;
    const colors = ['red', 'gold', 'green', 'blue'];
    const count = width < 480 ? 11 : width < 900 ? 17 : 25;
    const frag = document.createDocumentFragment();

    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.className = `light-bulb ${colors[i % colors.length]}`;
      frag.appendChild(bulb);
    }
    lightsBar.appendChild(frag);
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (lightsBar) {
      lightsBar.innerHTML = '';
      buildLights();
    }
  }

  // Confetti particle factory
  function spawnBurst(originX, originY, count, power = 1) {
    const isMobile = width < 640;
    const actualCount = isMobile ? Math.round(count * 0.72) : count;

    for (let i = 0; i < actualCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (3.5 + Math.random() * 12) * power;
      const shapeRoll = Math.random();
      const shape = shapeRoll < 0.58 ? 'rect' : shapeRoll < 0.84 ? 'circle' : 'star';

      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (4.2 * power),
        size: 5 + Math.random() * 7.5,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.28,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.06 + Math.random() * 0.08,
        gravity: 0.22 + Math.random() * 0.12,
        drag: 0.985,
        alpha: 1,
        decay: 0.0045 + Math.random() * 0.0045,
        shape
      });
    }
  }

  function spawnSideCannons() {
    const leftX = width * 0.08;
    const rightX = width * 0.92;
    const baseY = height * 0.84;
    const count = width < 640 ? 48 : 75;

    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      const spreadAngle = fromLeft
        ? -Math.PI / 3 + (Math.random() - 0.5) * 0.65
        : -2 * Math.PI / 3 + (Math.random() - 0.5) * 0.65;
      const speed = 9 + Math.random() * 11;

      particles.push({
        x: fromLeft ? leftX : rightX,
        y: baseY,
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed,
        size: 6 + Math.random() * 7,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.25,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.07 + Math.random() * 0.07,
        gravity: 0.24,
        drag: 0.986,
        alpha: 1,
        decay: 0.0048 + Math.random() * 0.0035,
        shape: Math.random() < 0.7 ? 'rect' : 'star'
      });
    }
  }

  function initSnowflakes() {
    snowflakes.length = 0;
    const target = width < 640 ? 42 : 70;
    for (let i = 0; i < target; i++) {
      snowflakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.5 + Math.random() * 3.2,
        vy: 0.7 + Math.random() * 1.4,
        vx: (Math.random() - 0.5) * 0.7,
        swayOffset: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.5
      });
    }
  }

  function drawStar(x, y, radius, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const innerAngle = outerAngle + Math.PI / 5;
      const ox = Math.cos(outerAngle) * radius;
      const oy = Math.sin(outerAngle) * radius;
      const ix = Math.cos(innerAngle) * (radius * 0.45);
      const iy = Math.sin(innerAngle) * (radius * 0.45);
      if (i === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
      ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderFrame(time) {
    if (!isOpened && particles.length === 0) {
      animFrameId = null;
      ctx.clearRect(0, 0, width, height);
      return;
    }

    ctx.clearRect(0, 0, width, height);

    // Snowfall
    if (isOpened) {
      for (let i = 0; i < snowflakes.length; i++) {
        const s = snowflakes[i];
        s.y += s.vy;
        s.x += s.vx + Math.sin(time * 0.0014 + s.swayOffset) * 0.45;

        if (s.y > height + 8) {
          s.y = -8;
          s.x = Math.random() * width;
        }
        if (s.x > width + 8) s.x = -8;
        if (s.x < -8) s.x = width + 8;

        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Gentle continuous trickle confetti while opened
    if (isOpened && Math.random() < (width < 640 ? 0.16 : 0.25) && particles.length < 240) {
      particles.push({
        x: Math.random() * width,
        y: -12,
        vx: (Math.random() - 0.5) * 1.8,
        vy: 1.8 + Math.random() * 2.2,
        size: 5 + Math.random() * 6,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.14,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.05 + Math.random() * 0.06,
        gravity: 0.025,
        drag: 0.996,
        alpha: 0.95,
        decay: 0.0022,
        shape: Math.random() < 0.78 ? 'rect' : 'circle'
      });
    }

    // Confetti physics & drawing
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.tilt += p.tiltSpeed;
      p.alpha -= p.decay;

      if (p.alpha <= 0 || p.y > height + 30) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;

      if (p.shape === 'rect') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const wobbleH = Math.max(2, Math.abs(Math.cos(p.tilt)) * p.size * 0.65);
        ctx.fillRect(-p.size / 2, -wobbleH / 2, p.size, wobbleH);
        ctx.restore();
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawStar(p.x, p.y, p.size * 0.58, p.rotation);
      }
    }

    ctx.globalAlpha = 1;
    animFrameId = requestAnimationFrame(renderFrame);
  }

  function startAnimationLoop() {
    if (!animFrameId) {
      animFrameId = requestAnimationFrame(renderFrame);
    }
  }

  function updateAudioUI(playing) {
    document.body.classList.toggle('is-playing', playing);
    if (audioBtnLabel) {
      audioBtnLabel.textContent = playing ? 'Playing Song' : 'Play Song';
    }
  }

  function playSongFromUserGesture() {
    if (!audio) return;
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          updateAudioUI(true);
        })
        .catch(() => {
          updateAudioUI(false);
          if (audioBtnLabel) {
            audioBtnLabel.textContent = 'Tap to Play 🔊';
          }
        });
    } else {
      updateAudioUI(true);
    }
  }

  function openGift() {
    if (isOpened || document.body.classList.contains('opening')) return;

    // 1. Trigger audio synchronously inside click/tap handler for mobile browsers
    playSongFromUserGesture();

    // 2. Get exact center of the gift box for explosion origin
    const rect = giftBtn.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    // 3. Start box opening animation
    document.body.classList.add('opening');

    // 4. Fire massive confetti burst immediately + secondary cannon waves
    initSnowflakes();
    spawnBurst(originX, originY, 175, 1.15);
    startAnimationLoop();

    setTimeout(() => {
      document.body.classList.remove('opening');
      document.body.classList.add('opened');
      celebrationLayer.setAttribute('aria-hidden', 'false');
      isOpened = true;
      spawnSideCannons();
    }, 340);

    setTimeout(() => {
      if (isOpened) {
        spawnSideCannons();
      }
    }, 850);
  }

  function resetGift() {
    isOpened = false;
    document.body.classList.remove('opened', 'opening', 'is-playing');
    celebrationLayer.setAttribute('aria-hidden', 'true');
    particles.length = 0;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    updateAudioUI(false);
  }

  // Event bindings
  giftBtn.addEventListener('click', openGift);

  toggleAudioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!audio) return;
    if (audio.paused) {
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => updateAudioUI(true)).catch(() => updateAudioUI(false));
      } else {
        updateAudioUI(true);
      }
    } else {
      audio.pause();
      updateAudioUI(false);
    }
  });

  moreConfettiBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    spawnBurst(width * 0.5, height * 0.45, 120, 1.05);
    spawnSideCannons();
    startAnimationLoop();
  });

  resetGiftBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetGift();
  });

  // Tap anywhere on the celebration background for extra confetti fun
  celebrationLayer.addEventListener('click', (e) => {
    if (!isOpened) return;
    if (e.target.closest('button')) return;
    spawnBurst(e.clientX, e.clientY, 55, 0.85);
    startAnimationLoop();
  });

  audio.addEventListener('play', () => updateAudioUI(true));
  audio.addEventListener('pause', () => updateAudioUI(false));

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
})();
