// Portada estilo Geocities (index.html): sin three ni WebGL. La version 3D esta en index3D.html.
import { loadLinksData, groupLinks } from './links.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ===== Proyectos =====

const projectList = document.getElementById('projectList');
const categoryIcons = { 'Juegos': '🕹️', 'Música': '🎵', 'Simulaciones': '🌀' };

function safeHref(link) {
    try {
        const url = new URL(link, window.location.href);
        return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : null;
    } catch {
        return null;
    }
}

// Analitica (Umami): mismo evento "proyecto" que la version 3D, con via 'geocities' o 'webring'.
// Se usa track() en el click (keepalive) y no data-umami-event, que cancela el click y
// navega la pestaña actual.
function trackProject(entry, href, via) {
    window.umami?.track('proyecto', { nombre: entry.text, url: href, via });
}

function renderProject(entry) {
    const href = safeHref(entry.link);
    if (!href) {
        return null;
    }
    const item = document.createElement('li');
    item.className = 'project';

    const bullet = document.createElement('span');
    bullet.className = 'project-bullet';
    bullet.setAttribute('aria-hidden', 'true');
    bullet.textContent = '✶';

    const body = document.createElement('div');
    const anchor = document.createElement('a');
    anchor.className = 'project-link';
    anchor.href = href;
    anchor.textContent = entry.text;
    anchor.addEventListener('click', () => trackProject(entry, href, 'geocities'));
    body.appendChild(anchor);

    if (entry.description) {
        const desc = document.createElement('p');
        desc.className = 'project-desc';
        desc.textContent = entry.description;
        body.appendChild(desc);
    }
    item.append(bullet, body);
    return item;
}

function renderProjects(links) {
    const sections = [];
    const loose = [];
    groupLinks(links).forEach((group) => {
        if (group.type === 'link') {
            loose.push(group.item);
            return;
        }
        sections.push(renderCategory(group.name, group.items));
    });
    if (loose.length) {
        sections.push(renderCategory('Varios', loose));
    }
    projectList.replaceChildren(...sections.filter(Boolean));
}

function renderCategory(name, items) {
    const children = items.map(renderProject).filter(Boolean);
    if (children.length === 0) {
        return null;
    }
    const section = document.createElement('div');
    section.className = 'category';
    const title = document.createElement('h3');
    title.className = 'category-title';
    const icon = document.createElement('span');
    icon.className = 'folder';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = categoryIcons[name] ?? '📁';
    title.append(icon, name);
    const list = document.createElement('ul');
    list.className = 'project-list';
    list.replaceChildren(...children);
    section.append(title, list);
    return section;
}

// ===== WebRing: anterior / siguiente / al azar entre los proyectos =====

function initWebring(links) {
    const valid = links.map((entry) => ({ entry, href: safeHref(entry.link) })).filter((p) => p.href);
    if (valid.length === 0) {
        return;
    }
    const start = Math.floor(Math.random() * valid.length);
    const targets = {
        ringPrev: valid[(start - 1 + valid.length) % valid.length],
        ringNext: valid[(start + 1) % valid.length],
        ringRandom: valid[start]
    };
    Object.entries(targets).forEach(([id, target]) => {
        const anchor = document.getElementById(id);
        anchor.href = target.href;
        anchor.title = target.entry.text;
        anchor.addEventListener('click', () => trackProject(target.entry, target.href, 'webring'));
    });
}

loadLinksData()
    .then((links) => {
        renderProjects(links);
        initWebring(links);
    })
    .catch((error) => {
        console.error('[links.json]', error);
        const p = document.createElement('p');
        p.className = 'load-error';
        p.textContent = 'Error 404: los enlaces se perdieron en el ciberespacio. Probá recargar la página.';
        projectList.replaceChildren(p);
    });

// ===== Contador de visitas (odometro que sube solo, como los de antes) =====

const counterEl = document.getElementById('counter');
let visits = 1000000 + Math.floor(Math.random() * 1000000);

function renderCounter() {
    const digits = String(visits).padStart(7, '0').split('');
    counterEl.replaceChildren(...digits.map((d) => {
        const span = document.createElement('span');
        span.textContent = d;
        return span;
    }));
    counterEl.setAttribute('aria-label', `${visits.toLocaleString('es-AR')} visitantes`);
}
renderCounter();
setInterval(() => {
    if (document.hidden) {
        return;
    }
    visits += 1 + Math.floor(Math.random() * 4);
    renderCounter();
}, 2000);

// ===== Encuesta (solo local) =====

const poll = document.getElementById('poll');
const pollResult = document.getElementById('pollResult');
poll.addEventListener('submit', (event) => {
    event.preventDefault();
    const choice = poll.querySelector('input[name="voto"]:checked');
    pollResult.textContent = choice
        ? '¡Gracias por votar! Su voto fue enviado por fax.'
        : 'Elija una opción primero :-)';
});

// ===== Estela de chispitas del cursor =====

if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    const glyphs = ['✦', '✧', '★', '·', '✶'];
    const colors = ['#ffff00', '#ff00ff', '#00ffff', '#ffffff', '#00ff00'];
    let last = 0;
    window.addEventListener('pointermove', (event) => {
        const now = performance.now();
        if (now - last < 40) {
            return;
        }
        last = now;
        const s = document.createElement('span');
        s.className = 'sparkle';
        s.setAttribute('aria-hidden', 'true');
        s.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
        s.style.color = colors[Math.floor(Math.random() * colors.length)];
        s.style.left = `${event.clientX + (Math.random() * 10 - 5)}px`;
        s.style.top = `${event.clientY + (Math.random() * 10 - 5)}px`;
        s.addEventListener('animationend', () => s.remove());
        document.body.appendChild(s);
    }, { passive: true });
}
