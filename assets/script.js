// Theme toggle and current-year footer.
const root = document.documentElement;
const toggle = document.getElementById('theme-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setTheme(theme) {
    root.dataset.theme = theme;
    toggle.checked = theme === 'light';
    toggle.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
}

try {
    setTheme(localStorage.getItem('atharva-portfolio-theme') === 'dark' ? 'dark' : 'light');
} catch {
    setTheme('light');
}

toggle.addEventListener('change', () => {
    const nextTheme = toggle.checked ? 'light' : 'dark';
    root.classList.add('theme-interactive');
    setTheme(nextTheme);
    try {
        localStorage.setItem('atharva-portfolio-theme', nextTheme);
    } catch {
        // The theme still works when browser storage is unavailable.
    }
});

document.getElementById('year').textContent = new Date().getFullYear();

// Play reveals when elements enter view. Unobserved content stays fully visible.
if ('IntersectionObserver' in window) {
    const revealTargets = document.querySelectorAll('.section-heading, .experience-row, .project');
    const revealObserver = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            revealObserver.unobserve(target);

            // An observer callback can arrive after the element has scrolled past.
            const { top, bottom } = target.getBoundingClientRect();
            if (!reducedMotion.matches && top < window.innerHeight && bottom > 0) {
                target.classList.add('reveal');
            }
        }
    });

    revealTargets.forEach(target => revealObserver.observe(target));
}

// Lightweight seasonal snowfall overlay.
const snowCanvas = document.getElementById('snowfall');
const snowContext = snowCanvas.getContext('2d');
let flakes = [];
let burstFlakes = [];
let frameId;
let canvasWidth = 0;
let canvasHeight = 0;
let lastFrame = 0;

function resizeSnow() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    snowCanvas.width = Math.round(canvasWidth * pixelRatio);
    snowCanvas.height = Math.round(canvasHeight * pixelRatio);
    snowContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const count = Math.min(150, Math.max(35, Math.round((canvasWidth * canvasHeight) / 9000)));
    flakes = Array.from({ length: count }, () => ({
        x: Math.random() * canvasWidth,
        y: Math.random() * canvasHeight,
        radius: Math.random() * 1.8 + .7,
        speed: Math.random() * .8 + .35,
        drift: Math.random() * .45 - .225,
        phase: Math.random() * Math.PI * 2
    }));
}

function drawSnow(time) {
    if (document.hidden || reducedMotion.matches) {
        frameId = undefined;
        return;
    }
    const delta = Math.min((time - (lastFrame || time)) / 16.67, 2);
    lastFrame = time;
    snowContext.clearRect(0, 0, canvasWidth, canvasHeight);
    snowContext.fillStyle = root.dataset.theme === 'dark'
        ? 'rgba(255, 255, 255, .65)'
        : 'rgba(103, 126, 159, .43)';
    for (const flake of flakes) {
        flake.y += flake.speed * delta;
        flake.x += flake.drift * delta + Math.sin(time / 1200 + flake.phase) * .2;
        if (flake.y > canvasHeight + 4) {
            flake.y = -4;
            flake.x = Math.random() * canvasWidth;
        }
        if (flake.x < -4) flake.x = canvasWidth + 4;
        if (flake.x > canvasWidth + 4) flake.x = -4;
        snowContext.beginPath();
        snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        snowContext.fill();
    }
    burstFlakes = burstFlakes.filter(flake => flake.life > 0);
    for (const flake of burstFlakes) {
        snowContext.fillStyle = flake.color;
        flake.x += flake.vx * delta;
        flake.y += flake.vy * delta;
        flake.vy += .025 * delta;
        flake.life -= delta;
        snowContext.globalAlpha = Math.max(0, flake.life / flake.maxLife);
        snowContext.beginPath();
        snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        snowContext.fill();
    }
    snowContext.globalAlpha = 1;
    frameId = requestAnimationFrame(drawSnow);
}

function startSnow() {
    if (!reducedMotion.matches && !document.hidden && frameId === undefined) {
        lastFrame = 0;
        frameId = requestAnimationFrame(drawSnow);
    }
}

function stopSnow() {
    if (frameId !== undefined) cancelAnimationFrame(frameId);
    frameId = undefined;
    snowContext.clearRect(0, 0, canvasWidth, canvasHeight);
}

document.addEventListener('click', event => {
    if (reducedMotion.matches) return;
    const colors = root.dataset.theme === 'dark'
        ? ['rgba(255,255,255,.9)', 'rgba(214,229,255,.9)']
        : ['rgba(103,126,159,.85)', 'rgba(160,180,210,.9)'];
    for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2.4 + .7;
        const life = Math.random() * 24 + 22;
        burstFlakes.push({
            x: event.clientX,
            y: event.clientY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - .5,
            radius: Math.random() * 2.1 + 1,
            life,
            maxLife: life,
            color: colors[Math.floor(Math.random() * colors.length)]
        });
    }
    if (frameId === undefined) startSnow();
}, { passive: true });

resizeSnow();
startSnow();
window.addEventListener('resize', resizeSnow, { passive: true });
document.addEventListener('visibilitychange', () => document.hidden ? stopSnow() : startSnow());
reducedMotion.addEventListener('change', () => reducedMotion.matches ? stopSnow() : startSnow());
