/**
 * Clustrix AI - Core Engine JS
 * Vanilla JS, Zero external dependencies.
 * Focuses on high-performance 3D Canvas rendering, Interactive UI, and audio synthesis.
 */

document.addEventListener('DOMContentLoaded', () => {
  
  /* ==========================================================================
     1. GLOBAL CONFIG & STATE
     ========================================================================== */
  const state = {
    audioEnabled: false,
    overclockMode: false,
    activeScenario: 'stable',      // 'stable' | 'warning' | 'critical'
    activeTimeTick: 4,             // 1h = 1, 24h = 2, 7d = 3, 30d = 4
    activeAlgorithm: 'dbscan',     // 'dbscan' | 'kmeans' | 'isolation'
    sensitivity: 65,               // 1 - 100
    activeTestimonial: 0,
    activeTab: 'saas',             // 'saas' | 'fintech' | 'telecom'
    pricingCustomers: 100000,
    activeDrawerCustomer: null,
  };

  // Sound Engine Context
  let audioCtx = null;

  /* ==========================================================================
     2. PERFORMANCE MANAGEMENT (Intersection Observer)
     ========================================================================== */
  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.05
  };

  const canvasStates = {
    hero: { active: true, canvas: null, ctx: null, loopId: null },
    story: { active: false, canvas: null, ctx: null, loopId: null },
    dash: { active: false, canvas: null, ctx: null, loopId: null },
    pricing: { active: false, canvas: null, ctx: null, loopId: null }
  };

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const id = entry.target.id;
      let canvasKey = null;
      if (id === 'hero-section') canvasKey = 'hero';
      else if (id === 'how-it-works') canvasKey = 'story';
      else if (id === 'dashboard') canvasKey = 'dash';
      else if (id === 'pricing') canvasKey = 'pricing';

      if (canvasKey && canvasStates[canvasKey]) {
        canvasStates[canvasKey].active = entry.isIntersecting;
        if (entry.isIntersecting) {
          triggerCanvasLoop(canvasKey);
        } else {
          cancelAnimationFrame(canvasStates[canvasKey].loopId);
        }
      }
    });
  }, observerOptions);

  // Register Sections
  document.querySelectorAll('section').forEach(sec => sectionObserver.observe(sec));

  /* ==========================================================================
     3. CUSTOM CURSOR SYSTEM
     ========================================================================== */
  const cursorCore = document.getElementById('cursor-core');
  const cursorDot = document.getElementById('cursor-dot');
  let mouse = { x: -100, y: -100 };
  let cursor = { x: -100, y: -100 };
  const speed = 0.15; // LERP speed

  // Respect prefers-reduced-motion
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!reducedMotion) {
    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    const updateCursor = () => {
      cursor.x += (mouse.x - cursor.x) * speed;
      cursor.y += (mouse.y - cursor.y) * speed;

      cursorCore.style.left = `${cursor.x}px`;
      cursorCore.style.top = `${cursor.y}px`;
      
      cursorDot.style.left = `${mouse.x}px`;
      cursorDot.style.top = `${mouse.y}px`;

      requestAnimationFrame(updateCursor);
    };
    requestAnimationFrame(updateCursor);

    // Dynamic states
    document.querySelectorAll('a, button, select, input, .glass-card, .cmd-item, .time-tick').forEach(el => {
      el.addEventListener('mouseenter', () => {
        if (el.classList.contains('btn-primary') || el.classList.contains('btn-secondary')) {
          cursorCore.classList.add('cta');
        } else if (el.classList.contains('glass-card') || el.classList.contains('dash-select')) {
          cursorCore.classList.add('hovering');
        } else {
          cursorCore.classList.add('hovering');
        }
      });
      el.addEventListener('mouseleave', () => {
        cursorCore.classList.remove('hovering', 'cta', 'anomaly', 'drag');
      });
    });
  } else {
    cursorCore.style.display = 'none';
    cursorDot.style.display = 'none';
  }

  /* ==========================================================================
     4. WEB AUDIO SYNTHESIZER ENGINE
     ========================================================================== */
  const audioBtn = document.getElementById('btn-audio-toggle');
  
  function initAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  function playSynthSound(type) {
    if (!state.audioEnabled) return;
    initAudio();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'click') {
      // Clean high-frequency short chime click
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(450, now + 0.08);
      
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
      
      osc.start(now);
      osc.stop(now + 0.08);
    } 
    else if (type === 'hover-soft') {
      // Ultra-soft tone when hovering metrics
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(750, now + 0.05);
      
      gain.gain.setValueAtTime(0.015, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.05);
      
      osc.start(now);
      osc.stop(now + 0.05);
    }
    else if (type === 'anomaly') {
      // Eerie low warning hum
      const filter = audioCtx.createBiquadFilter();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(90, now + 0.25);
      
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, now);

      osc.disconnect(gain);
      osc.connect(filter);
      filter.connect(gain);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.start(now);
      osc.stop(now + 0.25);
    }
    else if (type === 'success') {
      // Delightful high synth chime progression (triad)
      const now = audioCtx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C, E, G, C (Arpeggio)
      notes.forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g);
        g.connect(audioCtx.destination);
        
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now + idx * 0.08);
        g.gain.setValueAtTime(0.03, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.3);
        
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.3);
      });
    }
  }

  // Toggle Audio Listener
  audioBtn.addEventListener('click', () => {
    state.audioEnabled = !state.audioEnabled;
    audioBtn.classList.toggle('active', state.audioEnabled);
    if (state.audioEnabled) {
      initAudio();
      playSynthSound('success');
    }
  });

  // Sound triggers
  document.querySelectorAll('a, button, select, input, .time-tick').forEach(el => {
    el.addEventListener('mouseenter', () => playSynthSound('hover-soft'));
    el.addEventListener('click', () => playSynthSound('click'));
  });

  /* ==========================================================================
     5. HERO 3D PROJECTED CANVAS VISUALIZER
     ========================================================================== */
  const heroCanvas = document.getElementById('hero-canvas');
  canvasStates.hero.canvas = heroCanvas;
  const hCtx = heroCanvas.getContext('2d');
  canvasStates.hero.ctx = hCtx;

  // 3D Point class
  class Point3D {
    constructor(x, y, z, color, label = '', size = 2) {
      this.baseX = x;
      this.baseY = y;
      this.baseZ = z;
      
      this.x = x;
      this.y = y;
      this.z = z;
      
      this.color = color;
      this.size = size;
      this.label = label;
      this.pulsePhase = Math.random() * Math.PI * 2;
    }
    
    update(time, scale = 1) {
      // Subtle float oscillation
      this.x = this.baseX * scale + Math.sin(time + this.pulsePhase) * 6;
      this.y = this.baseY * scale + Math.cos(time + this.pulsePhase) * 6;
      this.z = this.baseZ * scale;
      this.pulsePhase += 0.02;
    }
  }

  let heroPoints = [];
  let rotation = { x: 0.15, y: -0.25 };
  let targetRotation = { x: 0.15, y: -0.25 };
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };
  let perspective = 350;
  let heroScale = 1.0;
  let heroScanSweep = -1;

  function resizeCanvas(canvas) {
    const parent = canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio, 2);
    canvas.width = parent.clientWidth * dpr;
    canvas.height = parent.clientHeight * dpr;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
  }

  function initHeroPoints() {
    heroPoints = [];
    // 3 clusters + outliers
    const clusters = [
      { cx: -80, cy: -50, cz: 0, color: 'rgba(59, 130, 246, 0.6)', count: 40 },   // Electric Blue
      { cx: 80, cy: -30, cz: -50, color: 'rgba(139, 92, 246, 0.6)', count: 35 },  // Royal Violet
      { cx: 0, cy: 70, cz: 40, color: 'rgba(6, 182, 212, 0.6)', count: 45 }       // Cyan
    ];

    clusters.forEach(c => {
      for (let i = 0; i < c.count; i++) {
        // Spherical distribution
        const r = Math.random() * 45;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        
        const px = c.cx + r * Math.sin(phi) * Math.cos(theta);
        const py = c.cy + r * Math.sin(phi) * Math.sin(theta);
        const pz = c.cz + r * Math.cos(phi);
        
        heroPoints.push(new Point3D(px, py, pz, c.color));
      }
    });

    // Add outliers
    const outlierColors = ['rgba(244, 63, 94, 0.85)']; // Rose
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const dist = 140 + Math.random() * 30;
      const px = Math.cos(angle) * dist;
      const py = Math.sin(angle) * dist;
      const pz = (Math.random() * 2 - 1) * 60;
      heroPoints.push(new Point3D(px, py, pz, outlierColors[0], `Outlier #${1000 + i}`, 3));
    }
  }

  // Resize listener
  window.addEventListener('resize', () => {
    if (canvasStates.hero.canvas) resizeCanvas(heroCanvas);
    if (canvasStates.story.canvas) resizeCanvas(canvasStates.story.canvas);
    if (canvasStates.dash.canvas) resizeCanvas(canvasStates.dash.canvas);
  });

  // Drag listeners on Hero Canvas to rotate in 3D
  heroCanvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    dragStart.x = e.clientX;
    dragStart.y = e.clientY;
    if (!reducedMotion) cursorCore.classList.add('drag');
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    targetRotation.y += dx * 0.005;
    targetRotation.x += dy * 0.005;
    dragStart.x = e.clientX;
    dragStart.y = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
    cursorCore.classList.remove('drag');
  });

  // Double click triggers sonar pulse
  heroCanvas.addEventListener('dblclick', (e) => {
    heroScanSweep = 0;
    playSynthSound('anomaly');
    // Push some metric panel wiggles
    document.querySelectorAll('.floating-glass-card').forEach(el => {
      el.style.transform = 'translateY(-15px) scale(1.02)';
      setTimeout(() => el.style.transform = '', 400);
    });
  });

  // Scroll alters density
  window.addEventListener('scroll', () => {
    if (!canvasStates.hero.active) return;
    const scrollPercent = window.scrollY / window.innerHeight;
    heroScale = 1.0 + Math.max(0, Math.min(scrollPercent * 0.5, 0.5));
  });

  // Render Loop
  function drawHeroScene() {
    if (!canvasStates.hero.active) return;
    const width = heroCanvas.width / Math.min(window.devicePixelRatio, 2);
    const height = heroCanvas.height / Math.min(window.devicePixelRatio, 2);
    const cx = width / 2;
    const cy = height / 2;

    hCtx.clearRect(0, 0, width, height);

    // Lerp rotation
    rotation.x += (targetRotation.x - rotation.x) * 0.1;
    rotation.y += (targetRotation.y - rotation.y) * 0.1;

    // Orbit Trig Constants
    const cosX = Math.cos(rotation.x);
    const sinX = Math.sin(rotation.x);
    const cosY = Math.cos(rotation.y);
    const sinY = Math.sin(rotation.y);

    const time = Date.now() * 0.001;

    // Draw connection paths between outliers and closest points
    const outliers = heroPoints.filter(p => p.label !== '');
    const normalPoints = heroPoints.filter(p => p.label === '');

    // Project points
    const projected = heroPoints.map(p => {
      p.update(time, heroScale);
      
      // Rotate Y
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      
      // Rotate X
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      // Perspective Projection
      const projScale = perspective / (perspective + z2);
      const projX = cx + x1 * projScale;
      const projY = cy + y2 * projScale;

      return {
        pt: p,
        px: projX,
        py: projY,
        pz: z2,
        scale: projScale
      };
    });

    // Sort projected points by depth Z (Painters algorithm)
    projected.sort((a, b) => b.pz - a.pz);

    // Draw scanner sonar sweep
    if (heroScanSweep >= 0) {
      heroScanSweep += 4;
      if (heroScanSweep > 400) heroScanSweep = -1;
      
      hCtx.beginPath();
      hCtx.arc(cx, cy, heroScanSweep, 0, Math.PI * 2);
      hCtx.strokeStyle = 'rgba(6, 182, 212, 0.15)';
      hCtx.lineWidth = 4;
      hCtx.stroke();
    }

    // Draw connections between outliers & closest cluster nodes
    outliers.forEach(out => {
      const outProj = projected.find(pr => pr.pt === out);
      if (!outProj) return;

      // Find closest projected normal point
      let minDst = 99999;
      let targetProj = null;

      normalPoints.forEach(norm => {
        const normProj = projected.find(pr => pr.pt === norm);
        if (normProj) {
          const dx = outProj.px - normProj.px;
          const dy = outProj.py - normProj.py;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < minDst) {
            minDst = dist;
            targetProj = normProj;
          }
        }
      });

      if (targetProj && minDst < 120) {
        hCtx.beginPath();
        hCtx.moveTo(outProj.px, outProj.py);
        hCtx.lineTo(targetProj.px, targetProj.py);
        hCtx.strokeStyle = `rgba(244, 63, 94, ${0.4 * (1.0 - minDst / 120)})`;
        hCtx.lineWidth = 1;
        hCtx.setLineDash([4, 4]);
        hCtx.stroke();
        hCtx.setLineDash([]);
      }
    });

    // Draw projected points
    projected.forEach(pr => {
      const size = pr.pt.size * pr.scale;
      if (size <= 0) return;

      hCtx.beginPath();
      hCtx.arc(pr.px, pr.py, size, 0, Math.PI * 2);
      
      if (pr.pt.label !== '') {
        // Pulsing Outlier Node
        const glow = Math.sin(time * 6 + pr.pt.pulsePhase) * 0.4 + 0.6;
        hCtx.fillStyle = state.overclockMode ? 'var(--primary)' : 'var(--accent-neon)';
        hCtx.shadowBlur = 10 * glow;
        hCtx.shadowColor = state.overclockMode ? 'var(--primary-glow)' : 'var(--accent-neon-glow)';
        hCtx.fill();
        
        // Draw glow ring
        hCtx.beginPath();
        hCtx.arc(pr.px, pr.py, size * 2.5 * glow, 0, Math.PI * 2);
        hCtx.strokeStyle = state.overclockMode ? 'rgba(0, 255, 102, 0.3)' : 'rgba(244, 63, 94, 0.25)';
        hCtx.stroke();
      } else {
        // Normal Node
        hCtx.fillStyle = pr.pt.color;
        hCtx.shadowBlur = 0;
        hCtx.fill();
      }
    });

    hCtx.shadowBlur = 0; // Reset shadow

    canvasStates.hero.loopId = requestAnimationFrame(drawHeroScene);
  }

  // Initialize Hero
  resizeCanvas(heroCanvas);
  initHeroPoints();
  triggerCanvasLoop('hero');

  /* ==========================================================================
     6. STICKY STORYTELLING SCROLLER & LERP TRANSITIONS
     ========================================================================== */
  const storySection = document.getElementById('how-it-works');
  const storyCanvas = document.getElementById('story-canvas');
  canvasStates.story.canvas = storyCanvas;
  const sCtx = storyCanvas.getContext('2d');
  canvasStates.story.ctx = sCtx;

  const storySteps = [
    { id: 'story-card-1', dotId: 'dot-s1' },
    { id: 'story-card-2', dotId: 'dot-s2' },
    { id: 'story-card-3', dotId: 'dot-s3' },
    { id: 'story-card-4', dotId: 'dot-s4' },
    { id: 'story-card-5', dotId: 'dot-s5' }
  ];

  let storyPoints = [];
  const totalStoryPoints = 120;
  
  // Define coordinate targets for the 5 stages
  const stageTargets = [];

  function initStoryPoints() {
    storyPoints = [];
    const centroids = [
      { x: -50, y: -30, color: 'rgba(59, 130, 246, 0.6)' },
      { x: 50, y: -20, color: 'rgba(139, 92, 246, 0.6)' },
      { x: -10, y: 50, color: 'rgba(6, 182, 212, 0.6)' }
    ];

    // Generate Stage targets
    for (let s = 0; s < 5; s++) {
      stageTargets[s] = [];
    }

    for (let i = 0; i < totalStoryPoints; i++) {
      const cIdx = i % 3;
      const c = centroids[cIdx];
      
      // Stage 1 (Stable Clusters) - Tight packing
      let r1 = Math.random() * 25;
      let a1 = Math.random() * Math.PI * 2;
      let x1 = c.x + r1 * Math.cos(a1);
      let y1 = c.y + r1 * Math.sin(a1);

      // Stage 2 (Drift wiggles) - Points expanding outwards
      let r2 = r1 + (i % 5 === 0 ? 30 : Math.random() * 15);
      let x2 = c.x + r2 * Math.cos(a1);
      let y2 = c.y + r2 * Math.sin(a1);

      // Stage 3 (Outliers emerge) - Some points completely detached
      const isOutlier = (i < 10); // First 10 points become outliers
      let x3 = x2;
      let y3 = y2;
      if (isOutlier) {
        const outAngle = (i / 10) * Math.PI * 2;
        x3 = Math.cos(outAngle) * 120;
        y3 = Math.sin(outAngle) * 120;
      }

      // Stage 4 (Risk score highlighted) - Outliers glow and connections drawn
      let x4 = x3;
      let y4 = y3;

      // Stage 5 (Retention offer / action) - Outliers attract webhooks
      let x5 = x4;
      let y5 = y4;

      stageTargets[0].push({ x: x1, y: y1, color: c.color, isOutlier: false });
      stageTargets[1].push({ x: x2, y: y2, color: c.color, isOutlier: isOutlier });
      stageTargets[2].push({ x: x3, y: y3, color: isOutlier ? 'rgba(244,63,94,0.95)' : c.color, isOutlier: isOutlier });
      stageTargets[3].push({ x: x4, y: y4, color: isOutlier ? 'rgba(244,63,94,0.95)' : c.color, isOutlier: isOutlier });
      stageTargets[4].push({ x: x5, y: y5, color: isOutlier ? 'rgba(6, 182, 212, 0.95)' : c.color, isOutlier: isOutlier }); // Convert outliers to green/cyan saved
    }

    // Set initial particle coords to stage 0
    for (let i = 0; i < totalStoryPoints; i++) {
      storyPoints.push({
        x: stageTargets[0][i].x,
        y: stageTargets[0][i].y,
        color: stageTargets[0][i].color,
        isOutlier: stageTargets[0][i].isOutlier
      });
    }
  }

  // Handle sticky scroll interpolation
  let currentScrollProgress = 0;

  window.addEventListener('scroll', () => {
    const rect = storySection.getBoundingClientRect();
    const sectionHeight = rect.height;
    const windowHeight = window.innerHeight;

    // Check if section is active scroll
    if (rect.top <= 0 && rect.bottom >= windowHeight) {
      const totalScrollable = sectionHeight - windowHeight;
      const scrolled = -rect.top;
      currentScrollProgress = scrolled / totalScrollable; // Float 0.0 to 1.0
      updateStoryCards(currentScrollProgress);
    }
  });

  function updateStoryCards(progress) {
    const numCards = storySteps.length;
    // Map progress (0-1) to card index (0 to 4)
    const activeIndex = Math.min(Math.floor(progress * numCards), numCards - 1);
    
    // Smooth step progress between stages
    const stageProgress = (progress * numCards) - activeIndex; // Float 0.0 to 1.0

    // Update Text UI
    storySteps.forEach((step, idx) => {
      const card = document.getElementById(step.id);
      const dot = document.getElementById(step.dotId);
      
      if (idx === activeIndex) {
        if (!card.classList.contains('active')) {
          card.classList.add('active');
          dot.classList.add('active');
          if (state.audioEnabled) playSynthSound('click');
        }
      } else {
        card.classList.remove('active');
        dot.classList.remove('active');
      }
    });

    // Update active progress indicator line height
    const progressBar = document.getElementById('story-progress-bar');
    progressBar.style.height = `${progress * 100}%`;

    // Interpolate story particle coordinates
    const nextIdx = Math.min(activeIndex + 1, numCards - 1);
    
    for (let i = 0; i < totalStoryPoints; i++) {
      const startNode = stageTargets[activeIndex][i];
      const endNode = stageTargets[nextIdx][i];

      // Lerp positions
      storyPoints[i].x = startNode.x + (endNode.x - startNode.x) * stageProgress;
      storyPoints[i].y = startNode.y + (endNode.y - startNode.y) * stageProgress;
      storyPoints[i].color = endNode.color;
      storyPoints[i].isOutlier = endNode.isOutlier;
    }
  }

  function drawStoryScene() {
    if (!canvasStates.story.active) return;
    const width = storyCanvas.width / Math.min(window.devicePixelRatio, 2);
    const height = storyCanvas.height / Math.min(window.devicePixelRatio, 2);
    const cx = width / 2;
    const cy = height / 2;

    sCtx.clearRect(0, 0, width, height);

    // Dynamic grid lines in background
    sCtx.strokeStyle = 'rgba(255,255,255,0.015)';
    sCtx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x < width; x += gridSize) {
      sCtx.beginPath(); sCtx.moveTo(x, 0); sCtx.lineTo(x, height); sCtx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      sCtx.beginPath(); sCtx.moveTo(0, y); sCtx.lineTo(width, y); sCtx.stroke();
    }

    const time = Date.now() * 0.001;

    // Draw background orbital paths
    sCtx.strokeStyle = 'rgba(255,255,255,0.01)';
    sCtx.beginPath();
    sCtx.arc(cx, cy, 120, 0, Math.PI*2);
    sCtx.stroke();

    // Render Story particles
    storyPoints.forEach((p, idx) => {
      // Convert normalized coords to fits
      const px = cx + p.x;
      const py = cy + p.y;
      
      sCtx.beginPath();
      
      if (p.isOutlier) {
        // Render outliers as triangle alert points
        const size = 5;
        sCtx.moveTo(px, py - size);
        sCtx.lineTo(px + size, py + size);
        sCtx.lineTo(px - size, py + size);
        sCtx.closePath();
        sCtx.fillStyle = p.color;
        sCtx.fill();

        // Warning scan vector line from centroid
        if (currentScrollProgress >= 0.5 && currentScrollProgress < 0.75) {
          sCtx.beginPath();
          sCtx.arc(px, py, size * 2.5 * (Math.sin(time * 8) * 0.3 + 0.7), 0, Math.PI*2);
          sCtx.strokeStyle = 'rgba(244,63,94,0.4)';
          sCtx.stroke();
        }
      } else {
        // Standard points
        sCtx.arc(px, py, 2.5, 0, Math.PI * 2);
        sCtx.fillStyle = p.color;
        sCtx.fill();
      }
    });

    canvasStates.story.loopId = requestAnimationFrame(drawStoryScene);
  }

  // Init Story scroller
  resizeCanvas(storyCanvas);
  initStoryPoints();

  /* ==========================================================================
     7. INTERACTIVE ANALYTICS DASHBOARD SIMULATOR
     ========================================================================== */
  const dashCanvas = document.getElementById('dash-canvas');
  canvasStates.dash.canvas = dashCanvas;
  const dCtx = dashCanvas.getContext('2d');
  canvasStates.dash.ctx = dCtx;

  let dashPoints = [];
  const totalDashPoints = 180;
  let hoveredDashPoint = null;

  // Sensitivity input
  const sensitivitySlider = document.getElementById('input-sensitivity');
  sensitivitySlider.addEventListener('input', (e) => {
    state.sensitivity = parseInt(e.target.value);
    recalculateDashboardAnomalies();
  });

  // Algorithm selector
  const algorithmSelect = document.getElementById('select-algorithm');
  algorithmSelect.addEventListener('change', (e) => {
    state.activeAlgorithm = e.target.value;
    playSynthSound('success');
    recalculateDashboardAnomalies();
  });

  // Scenario Buttons
  const scenStable = document.getElementById('btn-scen-stable');
  const scenWarning = document.getElementById('btn-scen-warning');
  const scenCritical = document.getElementById('btn-scen-critical');

  function setScenario(scen) {
    state.activeScenario = scen;
    
    // Update button active states
    scenStable.classList.toggle('active', scen === 'stable');
    scenWarning.classList.toggle('active', scen === 'warning');
    scenCritical.classList.toggle('active', scen === 'critical');

    // Update Status Badge UI
    const badgeText = document.getElementById('badge-status-text');
    const badgeDot = document.getElementById('badge-status-dot');
    const badge = document.getElementById('graph-status-badge');

    if (scen === 'stable') {
      badgeText.innerText = 'Anomaly Level: Normal';
      badgeDot.style.backgroundColor = 'var(--accent-cyan)';
      badgeDot.style.boxShadow = '0 0 6px var(--accent-cyan)';
      badge.classList.remove('critical');
    } else if (scen === 'warning') {
      badgeText.innerText = 'Anomaly Level: Moderate';
      badgeDot.style.backgroundColor = '#facc15';
      badgeDot.style.boxShadow = '0 0 6px #facc15';
      badge.classList.remove('critical');
    } else if (scen === 'critical') {
      badgeText.innerText = 'Anomaly Level: Critical';
      badgeDot.style.backgroundColor = 'var(--accent-neon)';
      badgeDot.style.boxShadow = '0 0 8px var(--accent-neon-glow)';
      badge.classList.add('critical');
    }

    generateDashboardPoints();
    recalculateDashboardAnomalies();
    populateAlertFeed();
  }

  scenStable.addEventListener('click', () => setScenario('stable'));
  scenWarning.addEventListener('click', () => setScenario('warning'));
  scenCritical.addEventListener('click', () => setScenario('critical'));

  // Time travel slider
  const timeTravelSlider = document.getElementById('input-time-travel');
  timeTravelSlider.addEventListener('input', (e) => {
    state.activeTimeTick = parseInt(e.target.value);
    
    // Update active label ticks
    for (let i = 1; i <= 4; i++) {
      const tick = document.getElementById(`tick-${i}`);
      tick.classList.toggle('active', i === state.activeTimeTick);
    }

    animateDashboardDrift();
  });

  // Generate coordinate array for Dashboard nodes
  function generateDashboardPoints() {
    dashPoints = [];
    const centroids = [
      { x: -90, y: -40, z: -20, color: 'rgba(59, 130, 246, 0.55)', name: 'Power Cluster' },
      { x: 70, y: -60, z: 10, color: 'rgba(139, 92, 246, 0.55)', name: 'Core Tier' },
      { x: -10, y: 70, z: 40, color: 'rgba(6, 182, 212, 0.55)', name: 'Contract Tier' }
    ];

    let outlierCount = 4;
    let baseOffsetScale = 1.0;

    if (state.activeScenario === 'warning') {
      outlierCount = 10;
      baseOffsetScale = 1.4;
    } else if (state.activeScenario === 'critical') {
      outlierCount = 22;
      baseOffsetScale = 2.0;
    }

    // Normal Points
    const normalCount = totalDashPoints - outlierCount;
    for (let i = 0; i < normalCount; i++) {
      const cIdx = i % 3;
      const c = centroids[cIdx];
      
      const r = Math.random() * 50 * baseOffsetScale;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      
      const px = c.x + r * Math.sin(phi) * Math.cos(theta);
      const py = c.y + r * Math.sin(phi) * Math.sin(theta);
      const pz = c.z + r * Math.cos(phi);
      
      dashPoints.push({
        id: `Cust-${2000 + i}`,
        baseX: px, baseY: py, baseZ: pz,
        x: px, y: py, z: pz,
        color: c.color,
        isOutlier: false,
        risk: Math.floor(10 + Math.random() * 25),
        factors: ['Minor usage cycle fluctuation'],
        action: 'None required (Normal)',
        confidence: 0
      });
    }

    // Outlier points
    for (let i = 0; i < outlierCount; i++) {
      const angle = (i / outlierCount) * Math.PI * 2;
      const dist = 120 + Math.random() * 60;
      const px = Math.cos(angle) * dist;
      const py = Math.sin(angle) * dist;
      const pz = (Math.random() * 2 - 1) * 60;

      // Factors triggers
      const factors = [
        ['Billing Page Hesitation', '45% drop in API Queries'],
        ['Account management ticket spike', 'Billing credit search'],
        ['Unusual concurrent login drop', 'Integration webhook failure'],
      ][i % 3];

      const risk = 70 + Math.floor(Math.random() * 26); // 70 - 96%
      const actions = [
        'Alert Account Manager to trigger loyalty renewal proposal.',
        'Deliver automatic 15% service optimization credit via webhook.',
        'Schedule priority retention video review session.'
      ][i % 3];

      dashPoints.push({
        id: `Cust-${8000 + i}`,
        baseX: px, baseY: py, baseZ: pz,
        x: px, y: py, z: pz,
        color: 'rgba(244, 63, 94, 0.9)',
        isOutlier: true,
        risk: risk,
        factors: factors,
        action: actions,
        confidence: 90 + Math.floor(Math.random() * 9)
      });
    }
  }

  // Animate drift coordinates based on the Time Travel state
  function animateDashboardDrift() {
    const scaleFactor = 0.4 + (state.activeTimeTick / 4) * 0.6; // Scale drift coordinates over interval ticks
    
    dashPoints.forEach(p => {
      if (p.isOutlier) {
        // Expand outward as time steps forward
        p.x = p.baseX * scaleFactor;
        p.y = p.baseY * scaleFactor;
        p.z = p.baseZ * scaleFactor;
      } else {
        // Normal nodes wiggle slightly
        p.x = p.baseX + (Math.random() * 2 - 1) * 3;
        p.y = p.baseY + (Math.random() * 2 - 1) * 3;
      }
    });

    recalculateDashboardAnomalies();
    populateAlertFeed();
  }

  // Recalculates outlier states if sensitivity slider or algorithm parameters change
  function recalculateDashboardAnomalies() {
    const threshold = (100 - state.sensitivity) * 1.8; // Map slider value to distance limit
    
    dashPoints.forEach(p => {
      // Distance from centroid origin (0,0,0)
      const dist = Math.sqrt(p.x*p.x + p.y*p.y + p.z*p.z);
      
      if (state.activeAlgorithm === 'dbscan') {
        // Density scan: nodes exceeding threshold count as outliers
        p.markedOutlier = (dist > threshold) || p.isOutlier;
      } else if (state.activeAlgorithm === 'kmeans') {
        // Cluster threshold margins
        p.markedOutlier = (dist > threshold + 10) || p.isOutlier;
      } else {
        // Isolation forest - tighter thresholds
        p.markedOutlier = (dist > threshold - 15) || p.isOutlier;
      }
    });
  }

  // Project and draw dashboard points
  let dashRotation = { x: 0.1, y: 0.2 };
  let dashTargetRotation = { x: 0.1, y: 0.2 };
  let isDashDragging = false;
  let dashDragStart = { x: 0, y: 0 };

  dashCanvas.addEventListener('mousedown', (e) => {
    isDashDragging = true;
    dashDragStart.x = e.clientX;
    dashDragStart.y = e.clientY;
    if (!reducedMotion) cursorCore.classList.add('drag');
  });

  window.addEventListener('mousemove', (e) => {
    // Hover details check
    if (!isDashDragging && canvasStates.dash.active) {
      const rect = dashCanvas.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left) * (dashCanvas.width / rect.width / Math.min(window.devicePixelRatio, 2));
      const mouseY = (e.clientY - rect.top) * (dashCanvas.height / rect.height / Math.min(window.devicePixelRatio, 2));

      checkDashboardHover(mouseX, mouseY);
    }

    if (!isDashDragging) return;
    const dx = e.clientX - dashDragStart.x;
    const dy = e.clientY - dashDragStart.y;
    dashTargetRotation.y += dx * 0.005;
    dashTargetRotation.x += dy * 0.005;
    dashDragStart.x = e.clientX;
    dashDragStart.y = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    isDashDragging = false;
    cursorCore.classList.remove('drag');
  });

  // Open explainability drawer when node clicked
  dashCanvas.addEventListener('click', () => {
    if (hoveredDashPoint && hoveredDashPoint.pt.markedOutlier) {
      openExplainDrawer(hoveredDashPoint.pt);
    }
  });

  // Dynamic double click sweep
  dashCanvas.addEventListener('dblclick', (e) => {
    playSynthSound('anomaly');
    triggerDashboardSweep();
  });

  let dashSweepRadius = -1;
  function triggerDashboardSweep() {
    dashSweepRadius = 0;
  }

  function checkDashboardHover(mx, my) {
    let found = null;
    let minD = 12; // Radius hover match limit

    projectedDashPoints.forEach(p => {
      const dx = p.px - mx;
      const dy = p.py - my;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist < minD) {
        minD = dist;
        found = p;
      }
    });

    const tooltip = document.getElementById('graph-tooltip');

    if (found) {
      hoveredDashPoint = found;
      cursorCore.classList.add('hovering');
      if (found.pt.markedOutlier) {
        cursorCore.classList.add('anomaly');
        if (Math.random() < 0.1) playSynthSound('anomaly');
      }

      // Update Tooltip details
      document.getElementById('tooltip-title').innerText = found.pt.id;
      document.getElementById('tooltip-confidence').innerText = `${found.pt.confidence || 85}%`;
      const riskVal = document.getElementById('tooltip-risk');
      riskVal.innerText = `${found.pt.risk}%`;
      riskVal.className = `risk-val ${found.pt.markedOutlier ? 'danger' : ''}`;
      
      // Calculate tooltip layout placement
      const rect = dashCanvas.getBoundingClientRect();
      const styleScaleX = rect.width / (dashCanvas.width / Math.min(window.devicePixelRatio, 2));
      const styleScaleY = rect.height / (dashCanvas.height / Math.min(window.devicePixelRatio, 2));

      tooltip.style.left = `${found.px * styleScaleX + 15}px`;
      tooltip.style.top = `${found.py * styleScaleY - 25}px`;
      tooltip.style.opacity = 1;
    } else {
      hoveredDashPoint = null;
      cursorCore.classList.remove('hovering', 'anomaly');
      tooltip.style.opacity = 0;
    }
  }

  let projectedDashPoints = [];

  function drawDashboardScene() {
    if (!canvasStates.dash.active) return;
    const width = dashCanvas.width / Math.min(window.devicePixelRatio, 2);
    const height = dashCanvas.height / Math.min(window.devicePixelRatio, 2);
    const cx = width / 2;
    const cy = height / 2;

    dCtx.clearRect(0, 0, width, height);

    // Orbit coordinates rotation parameters
    dashRotation.x += (dashTargetRotation.x - dashRotation.x) * 0.15;
    dashRotation.y += (dashTargetRotation.y - dashRotation.y) * 0.15;

    const cosX = Math.cos(dashRotation.x);
    const sinX = Math.sin(dashRotation.x);
    const cosY = Math.cos(dashRotation.y);
    const sinY = Math.sin(dashRotation.y);

    const time = Date.now() * 0.001;

    // Draw background boundary ring representing outlier limits
    dCtx.strokeStyle = 'rgba(255,255,255,0.01)';
    dCtx.lineWidth = 1;
    dCtx.beginPath();
    dCtx.arc(cx, cy, (100 - state.sensitivity) * 1.8, 0, Math.PI * 2);
    dCtx.stroke();

    // Reset projected array
    projectedDashPoints = [];

    dashPoints.forEach(p => {
      // Orbit Y
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      // Orbit X
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      const scale = perspective / (perspective + z2);
      const px = cx + x1 * scale;
      const py = cy + y2 * scale;

      projectedDashPoints.push({
        pt: p,
        px: px,
        py: py,
        pz: z2,
        scale: scale
      });
    });

    // Sort by depth
    projectedDashPoints.sort((a, b) => b.pz - a.pz);

    // Render active sweep pulses
    if (dashSweepRadius >= 0) {
      dashSweepRadius += 5;
      if (dashSweepRadius > 400) dashSweepRadius = -1;
      
      dCtx.beginPath();
      dCtx.arc(cx, cy, dashSweepRadius, 0, Math.PI * 2);
      dCtx.strokeStyle = 'rgba(244, 63, 94, 0.12)';
      dCtx.lineWidth = 6;
      dCtx.stroke();
    }

    // Render points
    projectedDashPoints.forEach(pr => {
      const size = (pr.pt.markedOutlier ? 4.5 : 2.5) * pr.scale;
      if (size <= 0) return;

      dCtx.beginPath();
      dCtx.arc(pr.px, pr.py, size, 0, Math.PI * 2);
      
      if (pr.pt.markedOutlier) {
        // Red Pulsing Outlier Node
        const pulse = Math.sin(time * 6 + pr.pt.risk) * 0.3 + 0.7;
        dCtx.fillStyle = state.overclockMode ? 'var(--primary)' : 'var(--accent-neon)';
        dCtx.fill();

        dCtx.beginPath();
        dCtx.arc(pr.px, pr.py, size * 2.2 * pulse, 0, Math.PI * 2);
        dCtx.strokeStyle = state.overclockMode ? 'rgba(0, 255, 102, 0.25)' : 'rgba(244, 63, 94, 0.25)';
        dCtx.lineWidth = 1;
        dCtx.stroke();
      } else {
        dCtx.fillStyle = pr.pt.color;
        dCtx.fill();
      }
    });

    canvasStates.dash.loopId = requestAnimationFrame(drawDashboardScene);
  }

  // Populate dynamic alert lists in dashboard side feed
  const alertFeed = document.getElementById('alert-feed');

  function populateAlertFeed() {
    alertFeed.innerHTML = '';
    const outliers = dashPoints.filter(p => p.markedOutlier);

    if (outliers.length === 0) {
      alertFeed.innerHTML = `
        <div style="text-align:center; padding: 2rem; color: var(--text-muted);">
          No active anomalies flagged. System stable.
        </div>
      `;
      return;
    }

    // Sort by risk descending
    outliers.sort((a, b) => b.risk - a.risk);

    outliers.forEach((out, idx) => {
      const card = document.createElement('div');
      card.className = 'alert-card';
      card.innerHTML = `
        <div class="alert-card-header">
          <span class="alert-id">${out.id}</span>
          <span class="alert-score-badge">${out.risk}% Risk</span>
        </div>
        <div class="alert-desc">
          Flagged deviation in: <strong>${out.factors[0]}</strong>.
        </div>
      `;
      
      card.addEventListener('click', () => {
        openExplainDrawer(out);
      });

      alertFeed.appendChild(card);
    });
  }

  // Initialize dashboard preview
  resizeCanvas(dashCanvas);
  setScenario('stable');

  /* ==========================================================================
     8. EXPLAINABILITY DRAWER LOGIC
     ========================================================================== */
  const explainDrawer = document.getElementById('explain-drawer');
  const drawerCloseBtn = document.getElementById('btn-drawer-close');
  const drawerActionBtn = document.getElementById('btn-drawer-action');
  
  function openExplainDrawer(customer) {
    state.activeDrawerCustomer = customer;
    
    // Set text elements
    document.getElementById('drawer-cust-id').innerText = customer.id;
    document.getElementById('drawer-risk-text').innerText = `${customer.risk}%`;

    // SVG path dash offset animation
    const circle = document.getElementById('drawer-risk-circle');
    // Circumference = 2 * PI * r = 2 * 3.14159 * 30 = 188.4
    const offset = 188.4 - (188.4 * customer.risk) / 100;
    circle.style.strokeDashoffset = offset;

    // Reset button morphing state
    drawerActionBtn.className = 'btn-premium btn-primary';
    drawerActionBtn.querySelector('.btn-text').innerText = 'Execute Action Plan';

    // Populate signals lists
    const signalsList = document.getElementById('drawer-signals-list');
    signalsList.innerHTML = '';
    customer.factors.forEach(f => {
      const li = document.createElement('li');
      li.className = 'signal-item';
      li.innerHTML = `
        <span class="signal-label">${f}</span>
        <span class="signal-val">Deviation detected</span>
      `;
      signalsList.appendChild(li);
    });

    // Populate suggested action
    document.getElementById('drawer-action-box').innerHTML = `
      <strong>Auto-webhook target recommendation:</strong><br>
      ${customer.action}
    `;

    explainDrawer.classList.add('open');
    explainDrawer.setAttribute('aria-hidden', 'false');
    playSynthSound('success');
  }

  function closeExplainDrawer() {
    explainDrawer.classList.remove('open');
    explainDrawer.setAttribute('aria-hidden', 'true');
    state.activeDrawerCustomer = null;
  }

  drawerCloseBtn.addEventListener('click', closeExplainDrawer);
  
  // Submit retention action
  drawerActionBtn.addEventListener('click', () => {
    drawerActionBtn.classList.add('loading');
    
    // Simulate API webhook fire
    setTimeout(() => {
      drawerActionBtn.classList.remove('loading');
      drawerActionBtn.classList.add('success-morphed');
      drawerActionBtn.querySelector('.btn-text').innerHTML = '✔ Webhook Delivered';
      playSynthSound('success');
    }, 1200);
  });

  /* ==========================================================================
     9. PRICING ROI CALCULATOR & MINI CANVAS CLUSTER
     ========================================================================== */
  const pricingSlider = document.getElementById('input-calc-slider');
  const calcVolumeText = document.getElementById('calc-volume-text');
  const calcRoiVal = document.getElementById('calc-roi-val');
  const priceCostText = document.getElementById('pricing-cost-text');
  const calcMiniCanvas = document.getElementById('calc-mini-canvas');
  canvasStates.pricing.canvas = calcMiniCanvas;
  const pCtx = calcMiniCanvas.getContext('2d');
  canvasStates.pricing.ctx = pCtx;

  let miniPoints = [];

  function resizePricingCanvas() {
    calcMiniCanvas.width = calcMiniCanvas.parentElement.clientWidth;
    calcMiniCanvas.height = calcMiniCanvas.parentElement.clientHeight;
  }

  function generateMiniPoints(count) {
    miniPoints = [];
    const density = Math.min(50 + count / 5000, 300); // Caps count limit
    const cx = calcMiniCanvas.width / 2;
    const cy = calcMiniCanvas.height / 2;

    for (let i = 0; i < density; i++) {
      // Draw 3 tiny clusters
      const angle = (i % 3) * (Math.PI * 2 / 3);
      const clx = cx + Math.cos(angle) * 35;
      const cly = cy + Math.sin(angle) * 20;

      const r = Math.random() * 20;
      const ptAngle = Math.random() * Math.PI * 2;

      miniPoints.push({
        x: clx + r * Math.cos(ptAngle),
        y: cly + r * Math.sin(ptAngle),
        color: ['rgba(59,130,246,0.5)', 'rgba(139,92,246,0.5)', 'rgba(6,182,212,0.5)'][i % 3]
      });
    }
  }

  function updatePricingCalculator() {
    const vol = parseInt(pricingSlider.value);
    state.pricingCustomers = vol;

    // Scale prices and ROI calculations
    let cost = 99;
    let savings = 1200;

    if (vol < 50000) {
      cost = 99;
      savings = Math.floor(vol * 0.024);
      priceCostText.innerText = `$${cost}`;
      document.querySelector('.price-tier').innerText = 'Start Growth Scale';
    } else if (vol >= 50000 && vol < 250000) {
      cost = 499;
      savings = Math.floor(vol * 0.042);
      priceCostText.innerText = `$${cost}`;
      document.querySelector('.price-tier').innerText = 'Enterprise Scaling Pro';
    } else {
      cost = 1499;
      savings = Math.floor(vol * 0.056);
      priceCostText.innerText = `$${cost}`;
      document.querySelector('.price-tier').innerText = 'Unlimited Infrastructure';
    }

    // Format metrics UI text
    calcVolumeText.innerText = vol.toLocaleString();
    calcRoiVal.innerText = `$${savings.toLocaleString()}/mo`;

    generateMiniPoints(vol);
  }

  pricingSlider.addEventListener('input', updatePricingCalculator);

  function drawPricingScene() {
    if (!canvasStates.pricing.active) return;
    pCtx.clearRect(0, 0, calcMiniCanvas.width, calcMiniCanvas.height);
    
    miniPoints.forEach(p => {
      pCtx.beginPath();
      pCtx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      pCtx.fillStyle = p.color;
      pCtx.fill();
    });

    canvasStates.pricing.loopId = requestAnimationFrame(drawPricingScene);
  }

  resizePricingCanvas();
  updatePricingCalculator();

  /* ==========================================================================
     10. COMMAND PALETTE MODAL (Ctrl+K / ⌘K)
     ========================================================================== */
  const cmdPaletteBackdrop = document.getElementById('cmd-palette-backdrop');
  const btnCmdPalette = document.getElementById('btn-cmd-palette');
  const cmdSearchInput = document.getElementById('cmd-search-input');
  const cmdList = document.getElementById('cmd-list');
  const cmdItems = cmdList.getElementsByTagName('li');
  let selectedCmdIdx = 0;

  function openCommandPalette() {
    cmdPaletteBackdrop.classList.add('open');
    cmdPaletteBackdrop.setAttribute('aria-hidden', 'false');
    cmdSearchInput.focus();
    selectedCmdIdx = 0;
    updateCmdSelection();
  }

  function closeCommandPalette() {
    cmdPaletteBackdrop.classList.remove('open');
    cmdPaletteBackdrop.setAttribute('aria-hidden', 'true');
    cmdSearchInput.value = '';
    filterCommands();
  }

  btnCmdPalette.addEventListener('click', openCommandPalette);
  
  // Shortcut listeners
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    }
    if (e.key === 'Escape') {
      closeCommandPalette();
      closeExplainDrawer();
    }
  });

  cmdPaletteBackdrop.addEventListener('click', (e) => {
    if (e.target === cmdPaletteBackdrop) closeCommandPalette();
  });

  // Filter lists based on input queries
  cmdSearchInput.addEventListener('input', filterCommands);

  function filterCommands() {
    const query = cmdSearchInput.value.toLowerCase();
    let visibleCount = 0;
    
    for (let i = 0; i < cmdItems.length; i++) {
      const label = cmdItems[i].querySelector('.cmd-item-label').innerText.toLowerCase();
      if (label.includes(query)) {
        cmdItems[i].style.display = 'flex';
        visibleCount++;
      } else {
        cmdItems[i].style.display = 'none';
      }
    }
    selectedCmdIdx = 0;
    updateCmdSelection();
  }

  // Keyboard navigation inside list options
  cmdSearchInput.addEventListener('keydown', (e) => {
    const visibleItems = Array.from(cmdItems).filter(item => item.style.display !== 'none');
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedCmdIdx = (selectedCmdIdx + 1) % visibleItems.length;
      updateCmdSelection(visibleItems);
    } 
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedCmdIdx = (selectedCmdIdx - 1 + visibleItems.length) % visibleItems.length;
      updateCmdSelection(visibleItems);
    } 
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (visibleItems[selectedCmdIdx]) {
        executeCommand(visibleItems[selectedCmdIdx].getAttribute('data-command'));
      }
    }
  });

  function updateCmdSelection(visibleItems) {
    const items = visibleItems || Array.from(cmdItems).filter(item => item.style.display !== 'none');
    
    Array.from(cmdItems).forEach(item => item.classList.remove('selected'));
    if (items[selectedCmdIdx]) {
      items[selectedCmdIdx].classList.add('selected');
    }
  }

  // Click selector on item
  Array.from(cmdItems).forEach(item => {
    item.addEventListener('click', () => {
      executeCommand(item.getAttribute('data-command'));
    });
  });

  function executeCommand(command) {
    closeCommandPalette();
    playSynthSound('success');

    if (command === 'goto-dashboard') {
      document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
      setScenario('critical');
    } 
    else if (command === 'goto-pricing') {
      document.getElementById('pricing').scrollIntoView({ behavior: 'smooth' });
    } 
    else if (command === 'toggle-audio') {
      audioBtn.click();
    } 
    else if (command === 'overclock') {
      toggleOverclockMode();
    }
  }

  /* ==========================================================================
     11. KONAMI CODE & AI OVERCLOCK MODE
     ========================================================================== */
  const konamiCode = [
    'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
    'b', 'a'
  ];
  let konamiIdx = 0;

  window.addEventListener('keydown', (e) => {
    const targetKey = konamiCode[konamiIdx];
    if (e.key.toLowerCase() === targetKey.toLowerCase()) {
      konamiIdx++;
      if (konamiIdx === konamiCode.length) {
        toggleOverclockMode();
        konamiIdx = 0;
      }
    } else {
      konamiIdx = 0;
    }
  });

  function toggleOverclockMode() {
    state.overclockMode = !state.overclockMode;
    document.documentElement.classList.toggle('overclock-active', state.overclockMode);
    
    // Status text update
    const statusText = document.querySelector('.live-status-indicator span:nth-child(2)');
    if (state.overclockMode) {
      statusText.innerText = 'System Mode: Overclock Active (Matrix Module)';
      statusText.style.color = 'var(--primary)';
      playSynthSound('success');
      
      // Inject temporary console overlay banner
      const banner = document.createElement('div');
      banner.id = 'overclock-toast';
      banner.style.cssText = `
        position: fixed; top: 80px; left: 50%; transform: translateX(-50%);
        background: rgba(0, 255, 102, 0.9); color: #010402; padding: 0.75rem 2rem;
        border-radius: 100px; font-family: var(--font-heading); font-weight: 700;
        z-index: 9999; box-shadow: 0 0 25px rgba(0, 255, 102, 0.4);
      `;
      banner.innerText = '⚡ AI OVERCLOCK MATRIX OVERLOAD TRIGGERED ⚡';
      document.body.appendChild(banner);
      setTimeout(() => banner.remove(), 2500);

    } else {
      statusText.innerText = 'Clustrix Core Engine: Online';
      statusText.style.color = '';
    }

    // Refresh configurations
    initHeroPoints();
    generateDashboardPoints();
    recalculateDashboardAnomalies();
  }

  /* ==========================================================================
     12. TAB SWITCHING (Case studies)
     ========================================================================== */
  const tabs = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const targetPanelId = tab.getAttribute('aria-controls');
      
      // Reset tabs
      tabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      // Reset panels
      panels.forEach(p => p.classList.remove('active'));
      document.getElementById(targetPanelId).classList.add('active');
    });
  });

  /* ==========================================================================
     13. TESTIMONIALS SLIDER
     ========================================================================== */
  const testiSlider = document.getElementById('testi-slider');
  const testiPrev = document.getElementById('btn-testi-prev');
  const testiNext = document.getElementById('btn-testi-next');
  const numSlides = document.querySelectorAll('.testi-slide').length;

  testiNext.addEventListener('click', () => {
    state.activeTestimonial = (state.activeTestimonial + 1) % numSlides;
    updateTestimonialPosition();
  });

  testiPrev.addEventListener('click', () => {
    state.activeTestimonial = (state.activeTestimonial - 1 + numSlides) % numSlides;
    updateTestimonialPosition();
  });

  function updateTestimonialPosition() {
    testiSlider.style.transform = `translateX(-${state.activeTestimonial * 100}%)`;
  }

  /* ==========================================================================
     14. CONTACT FORM & CTA LOADER INTERACTIVITY
     ========================================================================== */
  const contactForm = document.getElementById('contact-form');
  const submitBtn = document.getElementById('btn-submit');

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    // Custom Validation Check
    const nameInput = document.getElementById('form-name');
    const emailInput = document.getElementById('form-email');
    const volumeSelect = document.getElementById('form-volume');

    if (!nameInput.value || !emailInput.value || !volumeSelect.value) {
      alert('Please fill in all details.');
      return;
    }

    submitBtn.classList.add('loading');

    // Simulate Server Request
    setTimeout(() => {
      submitBtn.classList.remove('loading');
      submitBtn.classList.add('success-morphed');
      submitBtn.querySelector('.btn-text').innerText = '✔ Request Submitted';
      
      playSynthSound('success');
      contactForm.reset();

      // Reset button morphing after a few seconds
      setTimeout(() => {
        submitBtn.classList.remove('success-morphed');
        submitBtn.querySelector('.btn-text').innerText = 'Submit Request';
      }, 4000);

    }, 1500);
  });

  /* ==========================================================================
     15. LOOP TRIGGER HELPERS
     ========================================================================== */
  function triggerCanvasLoop(key) {
    if (key === 'hero') {
      cancelAnimationFrame(canvasStates.hero.loopId);
      drawHeroScene();
    } else if (key === 'story') {
      cancelAnimationFrame(canvasStates.story.loopId);
      drawStoryScene();
    } else if (key === 'dash') {
      cancelAnimationFrame(canvasStates.dash.loopId);
      drawDashboardScene();
    } else if (key === 'pricing') {
      cancelAnimationFrame(canvasStates.pricing.loopId);
      drawPricingScene();
    }
  }

  /* ==========================================================================
     16. MOBILE DRAWER TOGGLE
     ========================================================================== */
  const menuBtn = document.getElementById('btn-menu-toggle');
  const mainNav = document.getElementById('main-nav');

  menuBtn.addEventListener('click', () => {
    const expanded = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-expanded', !expanded);
    menuBtn.classList.toggle('open');
    mainNav.classList.toggle('mobile-open');
  });

  // Close nav on anchor click (Mobile)
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.classList.remove('open');
      mainNav.classList.remove('mobile-open');
    });
  });

});
