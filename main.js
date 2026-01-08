import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// --- 1. REFERENCIAS AL DOM ---
const container = document.getElementById('canvasContainer');
const infoTitle = document.getElementById('infoTitle');
const infoContent = document.getElementById('infoContent');
const componentItems = document.querySelectorAll('.component-item');

// Elementos del modal (Ahora sí existen en el HTML)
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
const btnZoomIn = document.getElementById('zoomIn');
const btnZoomOut = document.getElementById('zoomOut');

// --- 2. CONFIGURACIÓN DE LA ESCENA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f0c29); // Fondo oscuro pro

const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 1000);
camera.position.set(0, 1, 8); // Vista inicial

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true; // Sombras activadas
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 3;
controls.maxDistance = 15;

// --- 3. LUCES ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 2);
mainLight.position.set(5, 5, 5);
mainLight.castShadow = true;
scene.add(mainLight);

const backLight = new THREE.DirectionalLight(0x4cc9f0, 1.5);
backLight.position.set(-5, 2, -5);
scene.add(backLight);

// --- 4. DATOS DETALLADOS ---
const toothData = {
    "corona": {
        title: "Corona Dental",
        subtitle: "Estructura Externa",
        icon: "crown",
        color: "#ffaa33",
        description: "Parte superior visible, cubierta por esmalte (el tejido más duro del cuerpo). Tritura los alimentos.",
        features: ["Esmalte duro", "Color nacarado", "Función masticatoria"],
        stats: [{ value: "7.0", label: "Dureza Mohs" }, { value: "96%", label: "Mineral" }]
    },
    "cuello": {
        title: "Cuello Dental",
        subtitle: "Zona de Transición",
        icon: "exchange-alt",
        color: "#44cc88",
        description: "Límite entre corona y raíz (Unión Cemento-Esmalte). Zona crítica para la acumulación de placa.",
        features: ["Unión CEJ", "Inserción gingival", "Sensibilidad alta"],
        stats: [{ value: "1-2mm", label: "Ancho" }, { value: "Alta", label: "Sensibilidad" }]
    },
    "raiz": {
        title: "Raíz Dental",
        subtitle: "Anclaje Óseo",
        icon: "anchor",
        color: "#4488ff",
        description: "Parte oculta incrustada en el hueso. Contiene los conductos nerviosos y vasos sanguíneos.",
        features: ["Cemento dental", "Ligamento periodontal", "Conducto radicular"],
        stats: [{ value: "2/3", label: "Del Diente" }, { value: "Vital", label: "Función" }]
    }
};

// --- 5. VARIABLES GLOBALES ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let objetosDiente = [];
let isAutoRotating = false;
let hoverTimeout = null;
let currentHoverPart = null;
let partesCargadas = 0;

// --- 6. FUNCIONES MODAL (UI) ---
function mostrarModalHover(partName, mouseX, mouseY) {
    if (!toothData[partName] || !hoverModal) return;

    const data = toothData[partName];

    // Llenar datos
    modalTitle.textContent = data.title;
    modalSubtitle.textContent = data.subtitle;
    modalIcon.innerHTML = `<i class="fas fa-${data.icon}"></i>`;
    modalIcon.style.backgroundColor = `${data.color}20`; // 20% opacidad
    modalIcon.querySelector('i').style.color = data.color;
    modalDescription.textContent = data.description;

    // Features (Lista)
    modalFeatures.innerHTML = '';
    data.features.forEach(f => {
        const li = document.createElement('li');
        li.innerHTML = `<i class="fas fa-check-circle"></i> <span>${f}</span>`;
        modalFeatures.appendChild(li);
    });

    // Stats (Cajitas)
    modalStats.innerHTML = '';
    data.stats.forEach(s => {
        const div = document.createElement('div');
        div.className = 'stat-item';
        div.innerHTML = `<div class="stat-value">${s.value}</div><div class="stat-label">${s.label}</div>`;
        modalStats.appendChild(div);
    });

    // Posicionamiento inteligente (para que no se salga de pantalla)
    const rect = container.getBoundingClientRect();
    let left = mouseX;
    let top = mouseY;

    // Si se sale por la derecha, muévelo a la izquierda
    if (left + 300 > window.innerWidth) left -= 320;
    else left += 20;

    // Si se sale por abajo, súbelo
    if (top + 300 > window.innerHeight) top -= 200;

    hoverModal.style.left = `${left}px`;
    hoverModal.style.top = `${top}px`;
    hoverModal.classList.add('active');

    // Indicador circular en el mouse
    hoverIndicator.style.left = `${mouseX}px`;
    hoverIndicator.style.top = `${mouseY}px`;
    hoverIndicator.classList.add('active');
}

function ocultarModalHover() {
    if(hoverModal) hoverModal.classList.remove('active');
    if(hoverIndicator) hoverIndicator.classList.remove('active');
    currentHoverPart = null;
}

// --- 7. CARGAR MODELOS (LÓGICA LIMPIA) ---
const loader = new GLTFLoader();

function cargarPieza(archivo, nombreLogico) {
    loader.load(`./assets/${archivo}`, (gltf) => {
        const modelo = gltf.scene;

        // IMPORTANTE: Respetamos el origen de Blender (0,0,0).
        // Si usamos offsets manuales aquí, el diente se desarma.
        modelo.position.set(0, 0, 0);

        // Procesar mallas
        modelo.traverse((child) => {
            if (child.isMesh) {
                child.name = nombreLogico;
                child.castShadow = true;
                child.receiveShadow = true;

                // Guardamos el color original del material
                child.userData.originalColor = child.material.color.clone();
                objetosDiente.push(child);
            }
        });

        scene.add(modelo);
        partesCargadas++;

        // Cuando cargan las 3, centramos la cámara
        if (partesCargadas === 3) {
            centrarCamara();
        }

    }, undefined, (err) => console.error(err));
}

function centrarCamara() {
    // Calcular el centro geométrico de todas las partes
    const box = new THREE.Box3();
    objetosDiente.forEach(obj => box.expandByObject(obj));
    const center = box.getCenter(new THREE.Vector3());

    // Mover controles al centro del diente
    controls.target.copy(center);
    controls.update();
}

cargarPieza('corona.glb', 'corona');
cargarPieza('cuello.glb', 'cuello');
cargarPieza('raiz.glb', 'raiz');


// --- 8. LÓGICA DE SELECCIÓN Y HOVER ---
function seleccionarParte(nombreParte) {
    // 1. Resetear colores
    objetosDiente.forEach(obj => {
        if (obj.userData.originalColor) {
            obj.material.color.copy(obj.userData.originalColor);
            obj.material.emissive.setHex(0x000000);
        }
    });

    // 2. Resaltar selección
    const partes = objetosDiente.filter(obj => obj.name === nombreParte);
    partes.forEach(obj => {
        obj.material.emissive.setHex(0x223344); // Brillo azulado
        obj.material.color.setHex(0x4cc9f0); // Color cyan
    });

    // 3. UI Panel Izquierdo
    if (toothData[nombreParte]) {
        infoTitle.textContent = toothData[nombreParte].title;
        infoContent.textContent = toothData[nombreParte].description;
    }

    // 4. UI Botones
    componentItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.part === nombreParte) item.classList.add('active');
    });
}

// --- 9. EVENTOS DEL MOUSE ---
function onMouseMove(event) {
    // Coordenadas normalizadas para Raycaster (-1 a +1)
    const rect = container.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / container.clientWidth) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / container.clientHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(objetosDiente);

    if (intersects.length > 0) {
        container.style.cursor = 'pointer';
        const objeto = intersects[0].object;
        const nombre = objeto.name;

        // Efecto visual "Hover" (Brillo sutil)
        objetosDiente.forEach(obj => {
            if(obj === objeto) {
                // Brillar un poco más del color original
                obj.material.emissive.setHex(0x111111);
            } else if (obj.material.emissive.getHex() === 0x111111) {
                // Apagar brillo si no es el seleccionado
                obj.material.emissive.setHex(0x000000);
            }
        });

        // Lógica del Modal (con delay para que no parpadee)
        if (currentHoverPart !== nombre) {
            clearTimeout(hoverTimeout);
            hoverTimeout = setTimeout(() => {
                currentHoverPart = nombre;
                // Pasamos las coordenadas de la ventana para el div flotante
                mostrarModalHover(nombre, event.clientX, event.clientY);
            }, 100); // 100ms de delay
        } else {
            // Si ya estamos sobre la misma parte, actualizamos posición del modal
            const modal = document.getElementById('hoverModal');
            if(modal.classList.contains('active')){
                // Solo movemos el indicador, el modal mejor dejarlo quieto o se vuelve loco
                const indicador = document.getElementById('hoverIndicator');
                indicador.style.left = `${event.clientX}px`;
                indicador.style.top = `${event.clientY}px`;
            }
        }

    } else {
        container.style.cursor = 'default';
        ocultarModalHover();

        // Limpiar brillos de hover
        objetosDiente.forEach(obj => {
            // Solo limpiar si no está seleccionado fijamente (puedes agregar lógica extra aquí)
            if(obj.material.emissive.getHex() === 0x111111) obj.material.emissive.setHex(0x000000);
        });
    }
}

function onMouseClick(event) {
    const rect = container.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / container.clientWidth) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / container.clientHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(objetosDiente);

    if (intersects.length > 0) {
        seleccionarParte(intersects[0].object.name);
    }
}

// Listeners
container.addEventListener('mousemove', onMouseMove);
container.addEventListener('click', onMouseClick);
container.addEventListener('mouseleave', ocultarModalHover);

// Botones HTML
componentItems.forEach(item => {
    item.addEventListener('click', () => seleccionarParte(item.dataset.part));
});

// --- 10. CONTROLES BARRA INFERIOR ---
btnReset.addEventListener('click', () => {
    controls.reset();
    camera.position.set(0, 1, 8);
    centrarCamara();
});

btnRotation.addEventListener('click', () => {
    isAutoRotating = !isAutoRotating;
    controls.autoRotate = isAutoRotating;
    btnRotation.classList.toggle('active');
});

let isWireframe = false;
btnWireframe.addEventListener('click', () => {
    isWireframe = !isWireframe;
    objetosDiente.forEach(obj => { if (obj.material) obj.material.wireframe = isWireframe; });
    btnWireframe.classList.toggle('active');
});

btnZoomIn.addEventListener('click', () => { camera.position.multiplyScalar(0.9); });
btnZoomOut.addEventListener('click', () => { camera.position.multiplyScalar(1.1); });

// --- 11. ANIMACIÓN ---
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
// Resize
window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
});

animate();