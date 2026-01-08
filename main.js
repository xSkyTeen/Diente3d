// --- IMPORTS DESDE CDN PARA QUE FUNCIONE SIN BUNDLER ---
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
// TWEEN para las animaciones suaves de la cámara
import TWEEN from 'https://cdnjs.cloudflare.com/ajax/libs/tween.js/18.6.4/tween.esm.js';

// --- 1. REFERENCIAS AL DOM ---
const container = document.getElementById('canvasContainer');
const infoTitle = document.getElementById('infoTitle');
const infoContent = document.getElementById('infoContent');
const componentItems = document.querySelectorAll('.component-item');
const viewBadge = document.getElementById('viewBadge');

// Elementos del modal
const hoverModal = document.getElementById('hoverModal');
const hoverIndicator = document.getElementById('hoverIndicator');
const modalTitle = document.getElementById('modalTitle');
const modalSubtitle = document.getElementById('modalSubtitle');
const modalIcon = document.getElementById('modalIcon');
const modalDescription = document.getElementById('modalDescription');
const modalFeatures = document.getElementById('modalFeatures');
const modalStats = document.getElementById('modalStats');

// Botones
const btnReset = document.getElementById('resetView');
const btnRotation = document.getElementById('toggleRotation');
const btnWireframe = document.getElementById('toggleWireframe');
const btnIsolation = document.getElementById('toggleIsolation');
const btnZoomIn = document.getElementById('zoomIn');
const btnZoomOut = document.getElementById('zoomOut');

// Validación básica - Si falla esto, cortamos ejecución para que no reviente
if (!container) {
    console.error("⛔ ¡Alerta Causa! No encuentro el 'canvasContainer' en tu HTML. Revisa los IDs.");
    throw new Error("Canvas container missing");
}

// --- 2. CONFIGURACIÓN DE LA ESCENA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 1000);
camera.position.set(0, 2, 10);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
});
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 2;
controls.maxDistance = 25;
controls.autoRotate = false;

// --- 3. ILUMINACIÓN ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
mainLight.position.set(10, 15, 10);
mainLight.castShadow = true;
scene.add(mainLight);

const fillLight = new THREE.DirectionalLight(0x4466cc, 0.6);
fillLight.position.set(-10, 5, -10);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0x4cc9f0, 0.4);
rimLight.position.set(0, -10, -10);
scene.add(rimLight);

// --- 4. CONFIGURACIÓN DE ARCHIVOS (Tu lista exacta) ---
const archivosPartes = {
    "oclusal": "oclusal.glb",
    "vestibular": "cara_vestibular.glb",
    "palatina": "cara_palatina.glb",
    "mesial": "cara_mesial.glb",
    "distal": "cara_distal.glb",
    "raiz_mesiovestibular": "raiz_mesiovestibular.glb",
    "raiz_distovestibular": "raiz_distovestibular.glb",
    "raiz_palatina": "raiz_palatina.glb"
};

// Colores UI (Mantenemos estos para los badges y textos, pero el 3D será blanco/azul)
const coloresPartes = {
    "oclusal": 0xff6b6b,
    "vestibular": 0x4ecdc4,
    "palatina": 0x45b7d1,
    "mesial": 0x96ceb4,
    "distal": 0xffeaa7,
    "raiz_mesiovestibular": 0xdda0dd,
    "raiz_distovestibular": 0x98d8c8,
    "raiz_palatina": 0xf7dc6f
};

// Colores Visuales 3D
const COLOR_DIENTE = 0xFFFFFF; // Blanco puro
const COLOR_RADIOGRAFIA = 0x00E0FF; // Azul eléctrico tipo rayos X

// --- 5. DATOS DE CONTENIDO ---
const toothData = {
    "oclusal": {
        title: "Cara Oclusal",
        subtitle: "Superficie de Masticación",
        icon: "chart-area",
        color: "#ff6b6b",
        description: "Superficie superior del diente que entra en contacto con los dientes antagonistas. Presenta cúspides, fosas y surcos.",
        features: ["4-5 cúspides principales", "Fosas centrales", "Surcos de desarrollo", "Puntos de contacto"],
        stats: [{ value: "4-5", label: "Cúspides" }, { value: "Alta", label: "Desgaste" }]
    },
    "vestibular": {
        title: "Cara Vestibular",
        subtitle: "Cara Externa",
        icon: "eye",
        color: "#4ecdc4",
        description: "Cara bucal o labial. Mira hacia el vestíbulo. Presenta convexidad y tubérculo de Carabelli en molares superiores.",
        features: ["Convexidad prominente", "Tubérculo de Carabelli", "Surco vestibular", "Línea cervical"],
        stats: [{ value: "Convexa", label: "Forma" }, { value: "Visible", label: "Estética" }]
    },
    "palatina": {
        title: "Cara Palatina",
        subtitle: "Cara Interna",
        icon: "language",
        color: "#45b7d1",
        description: "Mira hacia el paladar. Presenta una concavidad que facilita el deslizamiento de la comida.",
        features: ["Cóncava mesiodistalmente", "Cresta marginal", "Fosa palatina"],
        stats: [{ value: "Cóncava", label: "Forma" }, { value: "Baja", label: "Desgaste" }]
    },
    "mesial": {
        title: "Cara Mesial",
        subtitle: "Cara Anterior",
        icon: "arrow-right",
        color: "#96ceb4",
        description: "Mira hacia la línea media. Superficie de contacto con el diente adyacente anterior.",
        features: ["Contacto proximal", "Ángulo agudo", "Cresta marginal mesial"],
        stats: [{ value: "Agudo", label: "Ángulo" }, { value: "1er", label: "Contacto" }]
    },
    "distal": {
        title: "Cara Distal",
        subtitle: "Cara Posterior",
        icon: "arrow-left",
        color: "#ffeaa7",
        description: "Mira lejos de la línea media. Más convexa que la mesial.",
        features: ["Contacto posterior", "Ángulo obtuso", "Mayor convexidad"],
        stats: [{ value: "Obtuso", label: "Ángulo" }, { value: "2do", label: "Contacto" }]
    },
    "raiz_mesiovestibular": {
        title: "Raíz Mesiovestibular",
        subtitle: "Raíz Anterior",
        icon: "anchor",
        color: "#dda0dd",
        description: "Raíz anterior hacia la mejilla. Generalmente presenta curvatura distal.",
        features: ["Curvatura distal", "Diámetro amplio", "Conducto único"],
        stats: [{ value: "14-16mm", label: "Longitud" }, { value: "Distal", label: "Curvatura" }]
    },
    "raiz_distovestibular": {
        title: "Raíz Distovestibular",
        subtitle: "Raíz Posterior",
        icon: "anchor",
        color: "#98d8c8",
        description: "Raíz posterior hacia la mejilla. Más corta y recta.",
        features: ["Más recta", "Más corta", "Diámetro menor"],
        stats: [{ value: "12-14mm", label: "Longitud" }, { value: "Recta", label: "Morfología" }]
    },
    "raiz_palatina": {
        title: "Raíz Palatina",
        subtitle: "Raíz Principal",
        icon: "anchor",
        color: "#f7dc6f",
        description: "La raíz más larga y robusta, situada hacia el paladar.",
        features: ["La más larga", "Conducto amplio", "Inserción profunda"],
        stats: [{ value: "16-18mm", label: "Longitud" }, { value: "Amplio", label: "Conducto" }]
    }
};

// --- 6. VARIABLES DE ESTADO ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let objetosDiente = [];
let isAutoRotating = false;
let isIsolationMode = false;
let dienteCargado = false;
let hoverTimeout = null;
let currentHoverPart = null;
let selectedPart = null;
const hoverDelay = 200;
let partesCargadas = 0;
const totalPartes = Object.keys(archivosPartes).length;

// --- 7. CARGA DE MODELOS ---
function cargarTodasLasPartes() {
    console.log("Iniciando carga de partes...");
    Object.entries(archivosPartes).forEach(([nombreLogico, archivo]) => {
        const loader = new GLTFLoader();
        const ruta = `./assets/${archivo}`;

        loader.load(ruta, (gltf) => {
            const modelo = gltf.scene;

            procesarModeloCargado(modelo, nombreLogico);
            console.log(`✅ Cargado: ${archivo}`);

        }, undefined, (error) => {
            console.error(`❌ Error cargando ${ruta}:`, error);
            console.warn(`Usando geometría de respaldo para ${nombreLogico}`);
            const meshFallback = crearGeometriaFallback(nombreLogico);
            procesarModeloCargado(meshFallback, nombreLogico);
        });
    });
}

function crearGeometriaFallback(nombreLogico) {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: COLOR_DIENTE });
    const mesh = new THREE.Mesh(geometry, material);
    return mesh;
}

function procesarModeloCargado(modelo, nombreLogico) {
    modelo.name = nombreLogico;
    modelo.userData.partName = nombreLogico;

    // Aplicar materiales y sombras
    modelo.traverse((child) => {
        if (child.isMesh) {
            child.material = child.material.clone();

            // MODIFICACIÓN: Todo blanco por defecto
            child.material.color.setHex(COLOR_DIENTE);

            // Guardar color original (Blanco)
            child.userData.originalColor = child.material.color.clone();
            child.userData.originalEmissive = child.material.emissive.clone();

            // Configuración visual
            child.material.metalness = 0.1;
            child.material.roughness = 0.4; // Un poco más brillante para parecer esmalte
            child.castShadow = true;
            child.receiveShadow = true;

            objetosDiente.push(child);
        }
    });

    scene.add(modelo);
    partesCargadas++;

    if (partesCargadas === totalPartes) {
        dienteCargado = true;
        console.log('🎉 ¡Diente completamente ensamblado!');

        // Ajustar cámara para ver todo el diente armado
        setTimeout(() => {
            centrarVistaCompleta();
            const defaultPart = 'oclusal';
            if (toothData[defaultPart]) {
                if(infoTitle) infoTitle.textContent = toothData[defaultPart].title;
                if(infoContent) infoContent.textContent = toothData[defaultPart].description;
            }
        }, 500);
    }
}

function centrarVistaCompleta() {
    if (objetosDiente.length === 0) return;

    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    controls.target.copy(center);

    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = camera.fov * (Math.PI / 180);
    let cameraZ = Math.abs(maxDim / 2 * Math.tan(fov * 2)) * 2.5;

    const newPos = new THREE.Vector3(center.x + 5, center.y + 2, center.z + cameraZ);

    new TWEEN.Tween(camera.position)
        .to({ x: newPos.x, y: newPos.y, z: newPos.z }, 1000)
        .easing(TWEEN.Easing.Cubic.Out)
        .start();

    controls.update();
}

// --- 8. FUNCIONES UI & INTERACCIÓN ---
function mostrarModalHover(partName, mouseX, mouseY) {
    if (!toothData[partName] || !hoverModal) return;

    const data = toothData[partName];
    if(modalTitle) modalTitle.textContent = data.title;
    if(modalSubtitle) modalSubtitle.textContent = data.subtitle;
    if(modalIcon) {
        modalIcon.innerHTML = `<i class="fas fa-${data.icon}"></i>`;
        modalIcon.style.backgroundColor = `${data.color}20`;
        const iconI = modalIcon.querySelector('i');
        if(iconI) iconI.style.color = data.color;
    }
    if(modalDescription) modalDescription.textContent = data.description;

    if(modalFeatures) {
        modalFeatures.innerHTML = '';
        data.features.forEach(feature => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="fas fa-check-circle"></i> <span>${feature}</span>`;
            modalFeatures.appendChild(li);
        });
    }

    if(modalStats) {
        modalStats.innerHTML = '';
        data.stats.forEach(stat => {
            const div = document.createElement('div');
            div.className = 'stat-item';
            div.innerHTML = `<div class="stat-value">${stat.value}</div><div class="stat-label">${stat.label}</div>`;
            modalStats.appendChild(div);
        });
    }

    // Posicionamiento
    const modalWidth = hoverModal.offsetWidth || 280;
    const modalHeight = hoverModal.offsetHeight || 300;
    let left = mouseX + 20;
    let top = mouseY + 20;

    if (left + modalWidth > window.innerWidth - 10) left = mouseX - modalWidth - 20;
    if (top + modalHeight > window.innerHeight - 10) top = mouseY - modalHeight - 20;

    hoverModal.style.left = `${Math.max(10, left)}px`;
    hoverModal.style.top = `${Math.max(10, top)}px`;
    hoverModal.classList.add('active');

    if(hoverIndicator) {
        hoverIndicator.style.left = `${mouseX - 20}px`;
        hoverIndicator.style.top = `${mouseY - 20}px`;
        hoverIndicator.classList.add('active');
    }
}

function ocultarModalHover() {
    if(hoverModal) hoverModal.classList.remove('active');
    if(hoverIndicator) hoverIndicator.classList.remove('active');
    currentHoverPart = null;
}

function seleccionarParte(nombreParte) {
    if (!toothData[nombreParte]) return;

    selectedPart = nombreParte;

    // Actualizar colores visuales
    objetosDiente.forEach(obj => {
        const parent = getParentWithData(obj);
        if (parent) {
            // Si es la parte seleccionada: AZUL RADIOGRAFÍA FUERTE
            if (parent.userData.partName === nombreParte) {
                obj.material.color.setHex(COLOR_RADIOGRAFIA);
                obj.material.emissive.setHex(0x112244);
            } else {
                // Si no: BLANCO
                obj.material.color.setHex(COLOR_DIENTE);
                obj.material.emissive.setHex(0x000000);
            }
        }
        obj.visible = true;
    });

    // Actualizar Textos UI
    const data = toothData[nombreParte];
    if(infoTitle) infoTitle.textContent = data.title;
    if(infoContent) infoContent.textContent = data.description;
    if(viewBadge) {
        viewBadge.textContent = `Vista: ${data.title}`;
        viewBadge.style.backgroundColor = `${data.color}30`;
        viewBadge.style.color = data.color;
    }

    // Actualizar Menú
    componentItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.part === nombreParte) item.classList.add('active');
    });

    if (isIsolationMode) aislarParte(nombreParte);
    enfocarParte(nombreParte);
}

function getParentWithData(obj) {
    let current = obj;
    while (current) {
        if (current.userData && current.userData.partName) return current;
        current = current.parent;
    }
    return null;
}

function enfocarParte(nombreParte) {
    const targetObjs = objetosDiente.filter(obj => {
        const p = getParentWithData(obj);
        return p && p.userData.partName === nombreParte;
    });

    if (targetObjs.length === 0) return;

    const box = new THREE.Box3();
    targetObjs.forEach(obj => box.expandByObject(obj));
    const center = box.getCenter(new THREE.Vector3());

    // Acercar cámara
    const offset = new THREE.Vector3(5, 2, 5);
    const newPos = center.clone().add(offset);

    new TWEEN.Tween(camera.position)
        .to({ x: newPos.x, y: newPos.y, z: newPos.z }, 800)
        .easing(TWEEN.Easing.Quadratic.Out)
        .start();

    new TWEEN.Tween(controls.target)
        .to({ x: center.x, y: center.y, z: center.z }, 800)
        .easing(TWEEN.Easing.Quadratic.Out)
        .start();
}

function aislarParte(nombreParte) {
    objetosDiente.forEach(obj => {
        const p = getParentWithData(obj);
        const match = p && p.userData.partName === nombreParte;
        obj.visible = match;
    });
}

function restaurarTodasPartes() {
    objetosDiente.forEach(obj => {
        obj.visible = true;
        // Restaurar a blanco si no hay selección
        if (!selectedPart) {
            obj.material.color.setHex(COLOR_DIENTE);
            obj.material.emissive.setHex(0x000000);
        }
    });
}

// --- 9. EVENTOS MOUSE ---
function onMouseMove(event) {
    if (!dienteCargado) return;

    const rect = container.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(objetosDiente);

    if (intersects.length > 0) {
        const obj = intersects[0].object;
        const parent = getParentWithData(obj);
        const partName = parent ? parent.userData.partName : null;

        if (partName) {
            container.style.cursor = 'pointer';

            // LÓGICA DE HOVER AZUL
            if (currentHoverPart !== partName) {
                // 1. Restaurar el anterior (si no es el seleccionado) a BLANCO
                if (currentHoverPart && currentHoverPart !== selectedPart) {
                    objetosDiente.forEach(o => {
                        const p = getParentWithData(o);
                        if (p && p.userData.partName === currentHoverPart) {
                            o.material.color.setHex(COLOR_DIENTE);
                            o.material.emissive.setHex(0x000000);
                        }
                    });
                }

                currentHoverPart = partName;

                // 2. Pintar el nuevo de AZUL RADIOGRAFÍA
                objetosDiente.forEach(o => {
                    const p = getParentWithData(o);
                    if (p && p.userData.partName === partName) {
                        o.material.color.setHex(COLOR_RADIOGRAFIA);
                        o.material.emissive.setHex(0x112244);
                    }
                });

                clearTimeout(hoverTimeout);
                hoverTimeout = setTimeout(() => {
                    mostrarModalHover(partName, event.clientX, event.clientY);
                }, hoverDelay);
            }
        }
    } else {
        container.style.cursor = 'default';
        // Restaurar color al salir del diente (si no está seleccionado)
        if (currentHoverPart) {
            if (currentHoverPart !== selectedPart) {
                objetosDiente.forEach(o => {
                    const p = getParentWithData(o);
                    if (p && p.userData.partName === currentHoverPart) {
                        o.material.color.setHex(COLOR_DIENTE);
                        o.material.emissive.setHex(0x000000);
                    }
                });
            }
            clearTimeout(hoverTimeout);
            ocultarModalHover();
            currentHoverPart = null;
        }
    }
}

function onMouseClick(event) {
    if (!dienteCargado) return;
    if (currentHoverPart) {
        seleccionarParte(currentHoverPart);
        ocultarModalHover();
    }
}

// --- 10. LISTENERS ---
container.addEventListener('mousemove', onMouseMove);
container.addEventListener('click', onMouseClick);
container.addEventListener('mouseleave', () => {
    // Restaurar visualmente al salir del canvas
    if (currentHoverPart && currentHoverPart !== selectedPart) {
        objetosDiente.forEach(o => {
            const p = getParentWithData(o);
            if (p && p.userData.partName === currentHoverPart) {
                o.material.color.setHex(COLOR_DIENTE);
                o.material.emissive.setHex(0x000000);
            }
        });
    }
    ocultarModalHover();
    container.style.cursor = 'default';
    currentHoverPart = null;
});

// UI Listeners
if(btnReset) btnReset.addEventListener('click', () => {
    centrarVistaCompleta();
    if(viewBadge) viewBadge.textContent = "Vista: Completa";
    selectedPart = null;
    restaurarTodasPartes(); // Esto ahora lo pone todo blanco
    componentItems.forEach(i => i.classList.remove('active'));
    if(infoTitle) infoTitle.textContent = "Anatomía Dental";
    if(infoContent) infoContent.textContent = "Explora las partes del diente seleccionando una sección.";
});

if(btnRotation) btnRotation.addEventListener('click', () => {
    isAutoRotating = !isAutoRotating;
    controls.autoRotate = isAutoRotating;
    btnRotation.classList.toggle('active');
    btnRotation.innerHTML = isAutoRotating ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-sync-alt"></i>';
});

let isWireframe = false;
if(btnWireframe) btnWireframe.addEventListener('click', () => {
    isWireframe = !isWireframe;
    objetosDiente.forEach(obj => {
        if (obj.material) obj.material.wireframe = isWireframe;
    });
    btnWireframe.classList.toggle('active');
});

if(btnIsolation) btnIsolation.addEventListener('click', () => {
    isIsolationMode = !isIsolationMode;
    btnIsolation.classList.toggle('active');
    if (isIsolationMode && selectedPart) aislarParte(selectedPart);
    else restaurarTodasPartes();
});

if(btnZoomIn) btnZoomIn.addEventListener('click', () => {
    // Zoom suave
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    camera.position.add(direction.multiplyScalar(2));
});

if(btnZoomOut) btnZoomOut.addEventListener('click', () => {
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    camera.position.add(direction.multiplyScalar(-2));
});

componentItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.stopPropagation();
        seleccionarParte(item.dataset.part);
    });
});

window.addEventListener('resize', () => {
    if(!container) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
});

// --- 11. LOOP ANIMACIÓN ---
function animate(time) {
    requestAnimationFrame(animate);
    TWEEN.update(time);
    controls.update();
    renderer.render(scene, camera);
}

// ARRANQUE
cargarTodasLasPartes();
animate();