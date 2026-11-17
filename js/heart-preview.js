import * as THREE from 'three';
import { loadThreeTextFont, createThreeText, createHeartShape } from './meshes.js';

// Corazon 3D de la intro. Vive en su propio modulo (sin la escena ni el postprocesado) para
// que se cargue lo antes posible; mientras tanto el canvas muestra el corazon de CSS
// (.heart-preview), que se apaga con .is-live al dibujarse el primer cuadro 3D.

let stopActive = null;
// La escena lo suspende al taparlo; un start que llegue tarde (import lento) no lo reactiva.
let suspended = false;

export function startHeartPreview(canvas) {
    if (!suspended && !stopActive) {
        stopActive = initIntroHeartPreview(canvas);
    }
}

export function stopHeartPreview() {
    suspended = true;
    if (stopActive) {
        stopActive();
        stopActive = null;
    }
}

export function resumeHeartPreview(canvas) {
    suspended = false;
    startHeartPreview(canvas);
}

function initIntroHeartPreview(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    let disposed = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 30);
    camera.position.set(0, 0.1, 4.1);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.PointLight(0xff6666, 1.7, 16);
    key.position.set(0.6, 0.7, 2.6);
    scene.add(key);
    const rim = new THREE.PointLight(0xffa1a1, 1.2, 14);
    rim.position.set(-0.9, -0.2, -2.0);
    scene.add(rim);

    const heartGeo = new THREE.ExtrudeGeometry(createHeartShape(), {
        depth: 0.32,
        bevelEnabled: true,
        bevelSize: 0.065,
        bevelThickness: 0.08,
        bevelSegments: 4,
        curveSegments: 30
    });
    const heartMat = new THREE.MeshStandardMaterial({
        color: 0xff0000,
        emissive: new THREE.Color(0x650000),
        emissiveIntensity: 0.5,
        roughness: 0.32,
        metalness: 0.1
    });

    const heart = new THREE.Mesh(heartGeo, heartMat);
    heart.scale.set(0.95, 0.95, 0.95);
    heart.rotation.set(0.2, Math.PI, 0.1);
    scene.add(heart);

    let promptText = null;
    let promptTextOutline = null;
    loadThreeTextFont().then((font) => {
        if (disposed) {
            return;
        }

        const textValue = 'Pinchame para acceder a mis proyectos';
        const textMeshData = createThreeText({
            text: textValue,
            font,
            size: 0.13,
            depth: 0.04,
            color: 0x7aff3d,
            align: 'left'
        });
        promptText = textMeshData.mesh;
        scene.add(promptText);

        textMeshData.material.dispose();
        const neonMaterial = new THREE.MeshStandardMaterial({
            color: 0x7aff3d,
            emissive: new THREE.Color(0x2cff00),
            emissiveIntensity: 1.1,
            roughness: 0.3,
            metalness: 0.08
        });
        promptText.material = neonMaterial;

        const outlineData = createThreeText({
            text: textValue,
            font,
            size: 0.136,
            depth: 0.02,
            color: 0x00f0ff,
            transparent: true,
            opacity: 0.86,
            align: 'left'
        });
        promptTextOutline = outlineData.mesh;
        scene.add(promptTextOutline);

        const startX = 1.45;
        const baseY = 0.97;
        const wrapX = -1.55 - textMeshData.width;

        promptText.position.set(startX, baseY, 0.62);
        promptTextOutline.position.set(startX, baseY - 0.01, 0.58);

        promptText.userData.disposeAssets = [textMeshData.geometry, neonMaterial];
        promptTextOutline.userData.disposeAssets = [outlineData.geometry, outlineData.material];

        promptText.userData.ticker = { startX, wrapX, baseY, speed: 0.7 };
        promptTextOutline.userData.ticker = { startX, wrapX, baseY: baseY - 0.01, speed: 0.7 };
    }).catch(() => {});

    let rafId = 0;
    let firstFrameDrawn = false;
    const clock = new THREE.Clock();

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }

    function animate() {
        const t = clock.getElapsedTime();
        heart.rotation.y = Math.PI + (t * 1.35);
        heart.rotation.x = 0.2 + (Math.sin(t * 2.2) * 0.13);
        heart.position.y = Math.sin(t * 2.5) * 0.08;
        key.intensity = 1.55 + (Math.sin((t * 3.1) + 0.4) * 0.25);

        if (promptText && promptText.userData.ticker) {
            const ticker = promptText.userData.ticker;
            const travel = ticker.startX - ticker.wrapX;
            const phase = (t * ticker.speed) % travel;
            promptText.position.x = ticker.startX - phase;
            promptText.position.y = ticker.baseY + (Math.sin(t * 2.4) * 0.018);
            if (promptText.material && promptText.material.emissive) {
                promptText.material.emissiveIntensity = 1.0 + (Math.sin((t * 4.2) + 0.8) * 0.35);
            }
        }
        if (promptTextOutline && promptTextOutline.userData.ticker) {
            const ticker = promptTextOutline.userData.ticker;
            const travel = ticker.startX - ticker.wrapX;
            const phase = (t * ticker.speed) % travel;
            promptTextOutline.position.x = ticker.startX - phase;
            promptTextOutline.position.y = ticker.baseY + (Math.sin((t * 2.4) + 0.4) * 0.018);
            promptTextOutline.material.opacity = 0.62 + (Math.sin((t * 4.2) + 2.1) * 0.2);
        }

        renderer.render(scene, camera);
        if (!firstFrameDrawn) {
            firstFrameDrawn = true;
            canvas.classList.add('is-live');
        }
        rafId = requestAnimationFrame(animate);
    }

    resize();
    rafId = requestAnimationFrame(animate);
    window.addEventListener('resize', resize);

    return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        if (promptText) {
            scene.remove(promptText);
            (promptText.userData.disposeAssets || []).forEach((asset) => asset.dispose());
        }
        if (promptTextOutline) {
            scene.remove(promptTextOutline);
            (promptTextOutline.userData.disposeAssets || []).forEach((asset) => asset.dispose());
        }
        heartGeo.dispose();
        heartMat.dispose();
        renderer.dispose();
    };
}
