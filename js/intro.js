import { cursorTrailLayer, lensFlare } from './dom.js';
import { reducedMotion, onReducedMotionChange } from './motion.js';

// Devuelve { stop, pause, resume }: pause/resume congelan el rAF sin borrar el canvas
// (se pausa mientras la escena 3D tapa la intro).
export function initMatrixRain(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        return { stop() {}, pause() {}, resume() {} };
    }

    const chars = '01$#@%&*+<>[]{};:/\\';
    let width = 0;
    let height = 0;
    let cols = 0;
    let drops = [];
    let rafId = 0;
    let running = false;
    let stillDrawn = false;

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cols = Math.floor(width / 14);
        drops = new Array(cols).fill(0).map(() => Math.random() * height);
        stillDrawn = false;
    }

    function step() {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.fillRect(0, 0, width, height);
        ctx.font = 'bold 14px Courier New';

        for (let i = 0; i < cols; i++) {
            const x = i * 14;
            const y = drops[i];
            const char = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillStyle = (Math.random() > 0.9) ? '#c7ff99' : '#00ff55';
            ctx.fillText(char, x, y);
            drops[i] = y + 14;
            if (drops[i] > height && Math.random() > 0.975) {
                drops[i] = -20;
            }
        }
    }

    // Con reduced motion queda un cuadro quieto (varios pasos de una vez, con estela).
    function tick() {
        if (!reducedMotion) {
            step();
            stillDrawn = false;
        } else if (!stillDrawn) {
            for (let i = 0; i < 40; i++) {
                step();
            }
            stillDrawn = true;
        }
        rafId = requestAnimationFrame(tick);
    }

    function pause() {
        running = false;
        cancelAnimationFrame(rafId);
    }

    function resume() {
        if (running) {
            return;
        }
        running = true;
        tick();
    }

    resize();
    resume();
    window.addEventListener('resize', resize);

    return {
        pause,
        resume,
        stop() {
            pause();
            window.removeEventListener('resize', resize);
        }
    };
}

export function initCursorTrails() {
    let trailCooldown = 0;
    function onMove(event) {
        const now = performance.now();
        if (reducedMotion || (now - trailCooldown) < 20) {
            return;
        }
        trailCooldown = now;

        const dot = document.createElement('span');
        dot.className = 'trail-dot';
        dot.style.left = event.clientX + 'px';
        dot.style.top = event.clientY + 'px';
        cursorTrailLayer.appendChild(dot);

        const dx = (Math.random() - 0.5) * 24;
        const dy = (Math.random() - 0.5) * 24;
        dot.animate(
            [
                { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.95 },
                { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(0.2)', opacity: 0 }
            ],
            { duration: 430, easing: 'ease-out', fill: 'forwards' }
        ).onfinish = () => {
            dot.remove();
        };
    }

    window.addEventListener('mousemove', onMove);
    return () => {
        window.removeEventListener('mousemove', onMove);
        cursorTrailLayer.replaceChildren();
    };
}

export function initIntroLensFlare() {
    const introLinks = Array.from(document.querySelectorAll('.links a'));
    let flareVisible = false;

    function showFlare(event) {
        if (reducedMotion) {
            return;
        }
        flareVisible = true;
        lensFlare.style.opacity = '1';
        lensFlare.style.left = event.clientX + 'px';
        lensFlare.style.top = event.clientY + 'px';
        lensFlare.style.transform = 'translate(-50%, -50%) scale(1)';
    }

    function moveFlare(event) {
        if (!flareVisible) {
            return;
        }
        lensFlare.style.left = event.clientX + 'px';
        lensFlare.style.top = event.clientY + 'px';
    }

    function hideFlare() {
        flareVisible = false;
        lensFlare.style.opacity = '0';
        lensFlare.style.transform = 'translate(-50%, -50%) scale(0.2)';
    }

    introLinks.forEach((link) => {
        link.addEventListener('mouseenter', showFlare);
        link.addEventListener('mousemove', moveFlare);
        link.addEventListener('mouseleave', hideFlare);
    });

    return () => {
        introLinks.forEach((link) => {
            link.removeEventListener('mouseenter', showFlare);
            link.removeEventListener('mousemove', moveFlare);
            link.removeEventListener('mouseleave', hideFlare);
        });
    };
}

// Con reduced motion el <marquee> se cambia por el mismo texto quieto.
export function initIntroMarquee() {
    const marquee = document.querySelector('.marquee marquee');
    if (!marquee) {
        return () => {};
    }
    const still = document.createElement('span');
    still.textContent = marquee.textContent;
    marquee.after(still);

    function apply(reduce) {
        marquee.style.display = reduce ? 'none' : '';
        still.hidden = !reduce;
        if (reduce) {
            marquee.stop();
        } else {
            marquee.start();
        }
    }

    apply(reducedMotion);
    return onReducedMotionChange(apply);
}

// Sin WebGL: corazon plano en 2D (misma curva que createHeartShape) para que el disparador se vea.
export function drawFlatHeart(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.max(1, Math.round(rect.width));
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        return;
    }
    const scale = (canvas.width / 2) / 22;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2 - canvas.height * 0.03);
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * Math.PI * 2;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        ctx.lineTo(x * scale, -y * scale);
    }
    ctx.closePath();
    const gradient = ctx.createRadialGradient(-5 * scale, -6 * scale, 0, 0, 0, 20 * scale);
    gradient.addColorStop(0, '#ff7b7b');
    gradient.addColorStop(1, '#d10000');
    ctx.fillStyle = gradient;
    ctx.shadowColor = 'rgba(255, 60, 60, 0.8)';
    ctx.shadowBlur = 12 * dpr;
    ctx.fill();
    ctx.restore();
}
