/* Christmas theme: falling snow, light garland and a snow on/off toggle. */
(function () {
    'use strict';

    const STORAGE_KEY = 'xmas-snow';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let snowOn = localStorage.getItem(STORAGE_KEY) !== 'off' && !reduceMotion;

    // ── Light garland ─────────────────────────────────────
    const lights = document.createElement('ul');
    lights.className = 'xmas-lights';
    document.body.appendChild(lights);

    function buildLights() {
        const count = Math.max(8, Math.floor(window.innerWidth / 38));
        lights.innerHTML = '<li></li>'.repeat(count);
    }

    // ── Snow ──────────────────────────────────────────────
    const canvas = document.createElement('canvas');
    canvas.id = 'snow-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let flakes = [];
    let width = 0;
    let height = 0;
    let rafId = null;

    function makeFlake(randomY) {
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -10,
            r: 1 + Math.random() * 3.2,
            speed: 0.4 + Math.random() * 1.2,
            drift: Math.random() * Math.PI * 2,
            sway: 0.2 + Math.random() * 0.6,
        };
    }

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        const target = Math.min(160, Math.floor(width / 9));
        while (flakes.length < target) flakes.push(makeFlake(true));
        flakes.length = Math.min(flakes.length, target);
        buildLights();
    }

    function frame() {
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        for (const f of flakes) {
            f.drift += 0.012;
            f.y += f.speed * (0.6 + f.r / 4);
            f.x += Math.sin(f.drift) * f.sway;
            if (f.y > height + 10 || f.x < -10 || f.x > width + 10) {
                Object.assign(f, makeFlake(false), { x: Math.random() * width });
            }
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
        }
        rafId = requestAnimationFrame(frame);
    }

    function setSnow(on) {
        snowOn = on;
        localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
        toggle.textContent = on ? '\u2744 Snow: on' : '\u2744 Snow: off';
        if (on && rafId === null) {
            rafId = requestAnimationFrame(frame);
        } else if (!on) {
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = null;
            ctx.clearRect(0, 0, width, height);
        }
    }

    const toggle = document.createElement('button');
    toggle.className = 'xmas-toggle';
    toggle.type = 'button';
    toggle.title = 'Turn the falling snow on or off';
    toggle.addEventListener('click', () => setSnow(!snowOn));
    let controls = document.querySelector('.xmas-controls');
    if (!controls) {
        controls = document.createElement('div');
        controls.className = 'xmas-controls';
        document.body.appendChild(controls);
    }
    controls.appendChild(toggle);

    window.addEventListener('resize', resize);
    resize();
    setSnow(snowOn);
})();
