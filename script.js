function qs(sel, root = document) {
  return root.querySelector(sel);
}

function qsa(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

function setYear() {
  const el = qs("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
}

function initMobileMenu() {
  const btn = qs("[data-menu-btn]");
  const panel = qs("[data-mobile]");
  const links = qsa("[data-mobile-link]");
  if (!btn || !panel) return;

  function setOpen(next) {
    panel.classList.toggle("is-open", next);
    btn.setAttribute("aria-expanded", next ? "true" : "false");
    btn.setAttribute("aria-label", next ? "메뉴 닫기" : "메뉴 열기");
    if (next) panel.scrollIntoView({ block: "nearest" });
  }

  btn.addEventListener("click", () => {
    const isOpen = panel.classList.contains("is-open");
    setOpen(!isOpen);
  });

  links.forEach((a) => {
    a.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Node)) return;
    if (!panel.classList.contains("is-open")) return;
    if (panel.contains(t) || btn.contains(t)) return;
    setOpen(false);
  });
}

function initTheme() {
  const btn = qs("[data-theme-toggle]");
  if (!btn) return;

  const key = "demo-theme";
  const root = document.documentElement;

  function apply(theme) {
    if (theme === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
  }

  const saved = localStorage.getItem(key);
  if (saved === "dark" || saved === "light") apply(saved);

  btn.addEventListener("click", () => {
    const isDark = root.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    apply(next);
    localStorage.setItem(key, next);
  });
}

function initHeroFx() {
  const center = qs(".hero__center");
  if (!center) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let raf = 0;
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;

  function setVars(nx, ny) {
    center.style.setProperty("--hx", `${nx}px`);
    center.style.setProperty("--hy", `${ny}px`);
  }

  function tick() {
    raf = 0;
    x += (targetX - x) * 0.12;
    y += (targetY - y) * 0.12;
    setVars(x, y);
    raf = requestAnimationFrame(tick);
  }

  function updateFromClient(clientX, clientY) {
    const r = center.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = (clientX - cx) / Math.max(1, r.width);
    const dy = (clientY - cy) / Math.max(1, r.height);
    targetX = dx * 34;
    targetY = dy * 28;

    if (!raf) raf = requestAnimationFrame(tick);
  }

  if (!reduceMotion) {
    center.addEventListener("pointermove", (e) => updateFromClient(e.clientX, e.clientY));
    center.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
    });
  }

  const canvas = qs("[data-spark]", center);
  if (!canvas || reduceMotion) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  function fit() {
    const r = center.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(r.width * dpr);
    canvas.height = Math.floor(r.height * dpr);
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  fit();
  window.addEventListener("resize", fit, { passive: true });

  const particles = Array.from({ length: 42 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 1.6,
    vx: (Math.random() - 0.5) * 0.06,
    vy: (Math.random() - 0.5) * 0.05,
    a: 0.35 + Math.random() * 0.55,
    tw: 0.6 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
  }));

  function getColors() {
    const styles = getComputedStyle(document.documentElement);
    const teal = styles.getPropertyValue("--teal").trim() || "#1e6f6a";
    const amber = styles.getPropertyValue("--amber").trim() || "#f6c552";
    const coral = styles.getPropertyValue("--coral").trim() || "#ff6a5a";
    return { teal, amber, coral };
  }

  let colors = getColors();
  const obs = new MutationObserver(() => {
    colors = getColors();
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  let last = performance.now();

  function draw(now) {
    const dt = Math.min(50, now - last);
    last = now;

    const w = center.clientWidth;
    const h = center.clientHeight;
    ctx.clearRect(0, 0, w, h);

    ctx.globalCompositeOperation = "lighter";
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.55);
    grad.addColorStop(0, `${colors.teal}10`);
    grad.addColorStop(0.5, `${colors.amber}08`);
    grad.addColorStop(1, `${colors.coral}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    particles.forEach((p, i) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -0.1) p.x = 1.1;
      if (p.x > 1.1) p.x = -0.1;
      if (p.y < -0.1) p.y = 1.1;
      if (p.y > 1.1) p.y = -0.1;

      const tw = 0.55 + 0.45 * Math.sin(now * 0.001 * p.tw + p.phase);
      const alpha = p.a * tw;
      const px = p.x * w;
      const py = p.y * h;

      const c = i % 3 === 0 ? colors.teal : i % 3 === 1 ? colors.amber : colors.coral;
      ctx.beginPath();
      ctx.fillStyle = `${c}${Math.floor(alpha * 255).toString(16).padStart(2, "0")}`;
      ctx.arc(px, py, p.r + tw * 1.3, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.globalCompositeOperation = "source-over";
    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}

function initNotesModal() {
  const modal = qs("[data-note-modal]");
  const closeBtn = qs("[data-note-close]");
  const titleEl = qs("[data-note-title]");
  const dateEl = qs("[data-note-date]");
  const tagEl = qs("[data-note-tag]");
  const bodyEl = qs("[data-note-body]");
  const notesRoot = qs("[data-notes]");
  if (!modal || !closeBtn || !titleEl || !dateEl || !tagEl || !bodyEl || !notesRoot) return;

  const posts = {
    "design-system": {
      title: "디자인 시스템을 코드로 유지하는 법",
      date: "2026-03-31",
      tag: "Design System",
      body: `
        <p>“예쁜 UI”보다 중요한 건 <strong>지속 가능한 UI</strong>였습니다. 토큰/컴포넌트/문서가 같이 굴러가야 QA와 유지보수가 줄어요.</p>
        <h3>1) 토큰부터 잡기</h3>
        <p>색/타이포/스페이싱을 토큰으로 통일하면, 디자인 변경이 생겨도 전체가 흔들리지 않습니다.</p>
        <pre><code>:root{
  --space-1: 4px;
  --space-2: 8px;
  --radius: 16px;
}</code></pre>
        <h3>2) 컴포넌트 API는 작게</h3>
        <p>Props는 늘기 시작하면 멈추지 않습니다. “옵션 폭발”을 막으려면 <strong>variant</strong> 중심으로 설계하는 게 좋습니다.</p>
        <h3>3) 문서는 자동으로</h3>
        <p>스토리 기반 문서나 MDX로 “사용 예시”를 고정해두면 팀이 바뀌어도 속도가 유지됩니다.</p>
      `,
    },
    "landing-checklist": {
      title: "랜딩 페이지 체크리스트",
      date: "2026-03-12",
      tag: "Performance",
      body: `
        <p>랜딩은 결국 <strong>첫 화면 체감</strong> 싸움입니다. 아래만 지켜도 성능/전환율이 같이 좋아지는 경우가 많아요.</p>
        <h3>빠르게 체감 좋아지는 5가지</h3>
        <ul>
          <li>Hero 이미지: 크기/포맷(WebP/AVIF) 최적화</li>
          <li>폰트: preload + subset(필요 글자만)</li>
          <li>LCP 요소: 레이아웃 안정화(고정 높이/비율)</li>
          <li>CLS: 이미지/배너 자리 미리 확보</li>
          <li>JS: 꼭 필요한 것만, defer/분리</li>
        </ul>
        <h3>실무 팁</h3>
        <p>일단 Lighthouse 점수보다, <strong>실제 디바이스에서 스크롤/탭 체감</strong>을 먼저 봅니다. “버벅임”이 사라지는 순간이 있어요.</p>
      `,
    },
    "figma-handoff": {
      title: "Figma → HTML 핸드오프",
      date: "2026-02-22",
      tag: "Workflow",
      body: `
        <p>핸드오프는 툴보다 <strong>약속</strong>이 중요합니다. 제약조건과 토큰을 합의하면, QA가 눈에 띄게 줄어요.</p>
        <h3>필수 합의 3가지</h3>
        <ol>
          <li>그리드/브레이크포인트(모바일 기준)</li>
          <li>타이포 스케일(제목/본문/캡션)</li>
          <li>컴포넌트 상태(hover/focus/disabled)</li>
        </ol>
        <h3>추천 습관</h3>
        <p>디자인에 “최소/최대 폭”을 꼭 표시해두면, 개발에서 임의 보정이 줄어듭니다.</p>
        <p>관련: <a href="#services">서비스 섹션</a>에서 작업 범위를 정리해두면 협업이 더 쉬워져요.</p>
      `,
    },
  };

  let lastActive = null;

  function openPost(id, activeEl) {
    const post = posts[id];
    if (!post) return;
    lastActive = activeEl || null;

    titleEl.textContent = post.title;
    dateEl.textContent = post.date;
    tagEl.textContent = post.tag;
    bodyEl.innerHTML = post.body;

    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");

    closeBtn.focus();
  }

  function close() {
    if (typeof modal.close === "function") modal.close();
    else modal.removeAttribute("open");
    if (lastActive && typeof lastActive.focus === "function") lastActive.focus();
  }

  notesRoot.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const btn = t.closest("[data-note-id]");
    if (!btn) return;
    const id = btn.getAttribute("data-note-id");
    if (!id) return;
    openPost(id, btn);
  });

  closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  modal.addEventListener("close", () => {
    if (lastActive && typeof lastActive.focus === "function") lastActive.focus();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.hasAttribute("open")) close();
  });
}

function initBgFx() {
  const el = qs("[data-bgfx]");
  if (!el) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let raf = 0;
  let tx = 0;
  let ty = 0;
  let x = 0;
  let y = 0;

  function tick() {
    raf = 0;
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    el.style.setProperty("--bgx", `${x}px`);
    el.style.setProperty("--bgy", `${y}px`);
    raf = requestAnimationFrame(tick);
  }

  function nudge(clientX, clientY) {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const dx = (clientX - w / 2) / w;
    const dy = (clientY - h / 2) / h;
    const k = reduceMotion ? 22 : 70;
    const ky = reduceMotion ? 16 : 50;
    tx = dx * k;
    ty = dy * ky;
    if (!raf) raf = requestAnimationFrame(tick);
  }

  window.addEventListener("pointermove", (e) => nudge(e.clientX, e.clientY), { passive: true });

  window.addEventListener(
    "scroll",
    () => {
      const s = window.scrollY || 0;
      ty += Math.sin(s * 0.002) * 6;
      if (!raf) raf = requestAnimationFrame(tick);
    },
    { passive: true }
  );
}

function initSakura() {
  const canvas = qs("[data-sakura]");
  const host = qs("[data-bgfx]");
  if (!canvas || !host) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let running = true;

  function fit() {
    const r = host.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.floor(r.width));
    h = Math.max(1, Math.floor(r.height));
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  fit();
  window.addEventListener("resize", fit, { passive: true });

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  let wind = 0.55;
  window.addEventListener(
    "pointermove",
    (e) => {
      const dx = (e.clientX - (window.innerWidth || 1) / 2) / (window.innerWidth || 1);
      wind = 0.55 + dx * 0.6;
    },
    { passive: true }
  );

  const count = 34;
  const petals = Array.from({ length: count }, () => spawn(true));

  function spawn(initial = false) {
    const s = 7 + Math.random() * 14;
    const x = Math.random() * w;
    const y = initial ? Math.random() * h : -30 - Math.random() * 160;
    const vy = 0.45 + Math.random() * 1.15;
    const vx = (Math.random() - 0.5) * 0.25;
    const rot = Math.random() * Math.PI * 2;
    const vr = (Math.random() - 0.5) * 0.02;
    const wob = 0.9 + Math.random() * 1.8;
    const phase = Math.random() * Math.PI * 2;
    const alpha = 0.30 + Math.random() * 0.45;
    return { x, y, s, vx, vy, rot, vr, wob, phase, alpha };
  }

  function drawPetal(px, py, size, rot, a) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);

    const dark = isDark();
    const fill = dark ? `rgba(255, 183, 210, ${a * 0.52})` : `rgba(255, 183, 210, ${a})`;
    const stroke = dark ? `rgba(255, 213, 232, ${a * 0.35})` : `rgba(184, 68, 114, ${a * 0.18})`;

    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;

    // Sakura-ish petal: two bezier lobes + small notch.
    const s = size;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.75);
    ctx.bezierCurveTo(s * 0.55, -s * 0.75, s * 0.92, -s * 0.18, s * 0.35, s * 0.26);
    ctx.bezierCurveTo(s * 0.12, s * 0.55, s * 0.05, s * 0.78, 0, s * 0.92);
    ctx.bezierCurveTo(-s * 0.05, s * 0.78, -s * 0.12, s * 0.55, -s * 0.35, s * 0.26);
    ctx.bezierCurveTo(-s * 0.92, -s * 0.18, -s * 0.55, -s * 0.75, 0, -s * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // tiny center highlight
    ctx.beginPath();
    ctx.fillStyle = dark ? `rgba(255,255,255,${a * 0.06})` : `rgba(255,255,255,${a * 0.12})`;
    ctx.ellipse(0, -s * 0.1, s * 0.22, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  let last = performance.now();

  function frame(now) {
    if (!running) return;

    const dt = Math.min(34, now - last);
    last = now;

    ctx.clearRect(0, 0, w, h);

    // subtle bloom behind petals
    ctx.globalCompositeOperation = "lighter";
    const bloom = ctx.createRadialGradient(w * 0.55, h * 0.3, 10, w * 0.55, h * 0.3, Math.max(w, h) * 0.55);
    bloom.addColorStop(0, isDark() ? "rgba(255,180,220,0.05)" : "rgba(255,180,220,0.08)");
    bloom.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";

    petals.forEach((p, i) => {
      p.y += p.vy * dt * 0.06;
      p.x += (p.vx + wind) * dt * 0.02 + Math.sin(now * 0.0012 * p.wob + p.phase) * 0.18;
      p.rot += p.vr * dt;

      const fade = Math.min(1, Math.max(0, (p.y + 40) / 140));
      const a = p.alpha * fade;
      drawPetal(p.x, p.y, p.s, p.rot, a);

      if (p.y > h + 50 || p.x < -120 || p.x > w + 120) {
        petals[i] = spawn(false);
      }
    });

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  document.addEventListener(
    "visibilitychange",
    () => {
      running = !document.hidden;
      if (running) {
        last = performance.now();
        requestAnimationFrame(frame);
      }
    },
    { passive: true }
  );
}

setYear();
initMobileMenu();
initTheme();
initHeroFx();
initNotesModal();
initBgFx();
initSakura();

