import {
  AmbientLight, BackSide, BufferAttribute, BufferGeometry, Color, CubeCamera, CylinderGeometry,
  DirectionalLight, Fog, Group, HalfFloatType, HemisphereLight, InstancedMesh, Matrix4, Mesh,
  MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial,
  SphereGeometry, Vector2, Vector3, WebGLCubeRenderTarget, WebGLRenderer, WebGLRenderTarget,
} from '../vendor/three.min.js';
import * as shaders from './shaders.js';

const THEMES = {
  light: {
    top: '#7fb4bd', horizon: '#f4dfb8', hills: '#3f7f7c', hillsFar: '#8fb3ad', water: '#0c4450',
    sun: '#fff3cf', column: '#d9e4e0', done: '#f2c230', active: '#ff8f3c', light: 2.6, ambient: 0.9,
  },
  dark: {
    top: '#050f16', horizon: '#1f5560', hills: '#0d2a30', hillsFar: '#1b4650', water: '#04161c',
    sun: '#dff3ff', column: '#6f9aa2', done: '#7fccd6', active: '#f2c230', light: 1.5, ambient: 0.5,
  },
};

const SPACING = 0.37;
const MAX_HEIGHT = 3.3;
const SUN = new Vector3(0.24, 0.16, -1).normalize();
const SPHERES = [
  { radius: 0.6, position: [-0.4, 4.1, -1.5] },
  { radius: 0.32, position: [6.2, 4.3, -2.5] },
  { radius: 0.22, position: [0.9, 0.75, 2.2] },
];
// Without a running sort the water calms down and the loop stops.
const CALM_AFTER = 2500;

export async function createScene(container, { count, reducedMotion, onLost }) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  container.append(renderer.domElement);

  const scene = new Scene();
  scene.fog = new Fog('#ffffff', 20, 120);
  const camera = new PerspectiveCamera(38, 1, 0.1, 200);

  // Everything above the water sits in this group. Flipped upside down and drawn
  // with the same camera, it gives the picture that the water reflects.
  const world = new Group();
  const sky = createSky();
  const hills = createHills();
  const columns = createColumns(count);
  const spheres = createSpheres();
  const motes = createMotes();
  const sunLight = new DirectionalLight('#ffffff', 1);
  sunLight.position.set(5, 7, 6);
  const skyLight = new HemisphereLight('#ffffff', '#ffffff', 1);
  const ambient = new AmbientLight('#ffffff', 0.3);
  world.add(sky, hills, columns.mesh, spheres.group, motes, sunLight, sunLight.target, skyLight, ambient);

  const reflection = new WebGLRenderTarget(2, 2, { type: HalfFloatType });
  const water = createWater(reflection.texture);
  scene.add(world, water);

  const surroundings = new WebGLCubeRenderTarget(192, { type: HalfFloatType });
  const cubeCamera = new CubeCamera(0.1, 200, surroundings);
  cubeCamera.position.set(0, 1.6, 0);
  spheres.material.uniforms.uSurroundings.value = surroundings.texture;

  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  let ready = false;
  let sorting = false;
  let visible = true;
  let frame = null;
  let last = 0;
  let time = 0;
  let flow = reducedMotion ? 0 : 1;
  let activeUntil = 0;
  let surroundingsAge = Infinity;

  function render(now) {
    frame = null;
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;

    renderer.domElement.classList.add('is-ready');
    const moving = !reducedMotion && (sorting || now < activeUntil);
    flow += ((moving ? 1 : 0) - flow) * Math.min(1, delta * 2);
    time += delta * flow;

    const settled = columns.animate(reducedMotion ? 1 : delta);
    spheres.animate(time);
    motes.material.uniforms.uTime.value = time;
    water.material.uniforms.uTime.value = time;
    placeCamera(delta);
    draw(delta);

    if (moving || !settled || flow > 0.01) schedule();
  }

  function draw(delta) {
    surroundingsAge += delta;
    if (surroundingsAge > 1) {
      spheres.group.visible = water.visible = motes.visible = false;
      cubeCamera.update(renderer, scene);
      spheres.group.visible = water.visible = motes.visible = true;
      surroundingsAge = 0;
    }

    water.visible = false;
    world.scale.y = -1;
    renderer.setRenderTarget(reflection);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    world.scale.y = 1;
    water.visible = true;
    renderer.render(scene, camera);
  }

  function placeCamera(delta) {
    const ease = reducedMotion ? 0 : Math.min(1, delta * 3);
    pointer.smoothX += (pointer.x - pointer.smoothX) * ease;
    pointer.smoothY += (pointer.y - pointer.smoothY) * ease;

    const narrow = camera.aspect < 1.35;
    const width = (count + 1) * SPACING;
    const halfView = Math.tan((camera.fov / 2) * (Math.PI / 180));
    const distance = narrow ? Math.max(11, width / (2 * halfView * camera.aspect)) : 11;
    columns.mesh.position.x = narrow ? 0 : Math.min(2.9, halfView * distance * camera.aspect - width / 2 - 0.5);

    const scrolled = reducedMotion ? 0 : Math.min(1, window.scrollY / (container.clientHeight || 1));
    camera.position.set(pointer.smoothX * 0.9, 2.6 + pointer.smoothY * 0.35 - scrolled * 1.7, distance - scrolled * 2);
    camera.lookAt(pointer.smoothX * 0.2, narrow ? 1.2 : 1.45 - scrolled * 0.5, 0);
  }

  function schedule() {
    if (ready && frame === null && visible && !document.hidden) frame = requestAnimationFrame(render);
  }

  function wake(duration = CALM_AFTER) {
    const now = performance.now();
    activeUntil = Math.max(activeUntil, now + duration);
    if (frame === null) last = now;
    schedule();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio, width < 700 ? 2 : 1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height);
    reflection.setSize(Math.round(width * ratio * 0.5), Math.round(height * ratio * 0.5));
    water.material.uniforms.uResolution.value.set(width * ratio, height * ratio);
    motes.material.uniforms.uScale.value = height * ratio;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    wake(300);
  }

  function applyTheme() {
    const theme = THEMES[document.documentElement.dataset.theme] ?? THEMES.light;
    const night = theme === THEMES.dark ? 1 : 0;
    scene.fog.color.set(theme.horizon);
    sky.material.uniforms.uTop.value.set(theme.top);
    sky.material.uniforms.uHorizon.value.set(theme.horizon);
    sky.material.uniforms.uSunColor.value.set(theme.sun);
    sky.material.uniforms.uNight.value = night;
    hills.material.color.set(theme.hills);
    water.material.uniforms.uDeep.value.set(theme.water);
    water.material.uniforms.uHorizon.value.set(theme.horizon);
    spheres.material.uniforms.uSunColor.value.set(theme.sun);
    motes.material.uniforms.uColor.value.set(theme.sun);
    sunLight.color.set(theme.sun);
    sunLight.intensity = theme.light;
    skyLight.color.set(theme.top);
    skyLight.groundColor.set(theme.water);
    skyLight.intensity = theme.ambient * 2;
    ambient.intensity = theme.ambient * 0.5;
    columns.setColors(theme);
    surroundingsAge = Infinity;
    wake(600);
  }

  new ResizeObserver(resize).observe(container);
  new MutationObserver(applyTheme).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }).observe(container);
  document.addEventListener('visibilitychange', () => wake());

  if (!reducedMotion) {
    window.addEventListener('scroll', () => visible && wake(400), { passive: true });
    window.addEventListener('pointermove', (event) => {
      if (!visible || event.pointerType !== 'mouse') return;
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = 1 - (event.clientY / window.innerHeight) * 2;
      wake(1200);
    }, { passive: true });
  }

  renderer.domElement.addEventListener('webglcontextlost', () => {
    visible = false;
    renderer.domElement.remove();
    onLost();
  });

  // Compiling the shaders in the background keeps the page responsive.
  await renderer.compileAsync(scene, camera);
  ready = true;
  applyTheme();
  resize();

  return {
    show(values, step, done) {
      columns.arrange(values, step, done);
      wake();
    },
    setRunning(running) {
      sorting = running;
      wake();
    },
  };
}

// Six-sided columns like basalt. Every value keeps its own column, only the place changes.
function createColumns(count) {
  const geometry = new CylinderGeometry(0.17, 0.17, 1, 6).translate(0, 0.5, 0);
  const material = new MeshStandardMaterial({ roughness: 0.5, flatShading: true });
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;

  const colors = { column: new Color(), active: new Color(), done: new Color() };
  const placeOf = (index) => (index - (count - 1) / 2) * SPACING;
  const items = Array.from({ length: count }, (_, i) => ({
    height: 0.3 + ((i + 1) / count) * (MAX_HEIGHT - 0.3),
    rise: 0, x: null, target: 0, color: new Color(), goal: colors.column,
  }));
  const matrix = new Matrix4();

  return {
    mesh,
    setColors(theme) {
      for (const name of Object.keys(colors)) colors[name].set(theme[name]);
    },
    arrange(values, step, done) {
      values.forEach((value, index) => {
        const item = items[value - 1];
        item.target = placeOf(index);
        item.x ??= item.target;
        const active = step && (index === step.a || index === step.b);
        item.goal = done ? colors.done : active ? colors.active : colors.column;
      });
    },
    // Returns true once every column has arrived.
    animate(delta) {
      const move = 1 - Math.exp(-delta * 14);
      const tint = 1 - Math.exp(-delta * 9);
      const grow = 1 - Math.exp(-delta * 3.5);
      let settled = true;
      items.forEach((item, i) => {
        const distance = item.target - item.x;
        item.x += distance * move;
        item.rise += (1 - item.rise) * grow;
        item.color.lerp(item.goal, tint);
        if (Math.abs(distance) > 0.002 || item.rise < 0.998) settled = false;

        // Two columns that swap pass in front of and behind each other.
        const z = Math.sign(distance) * Math.min(0.6, Math.abs(distance) * 1.2);
        matrix.makeScale(1, Math.max(0.001, item.height * item.rise), 1).setPosition(item.x, 0, z);
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, item.color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      return settled;
    },
  };
}

function createSky() {
  return new Mesh(new SphereGeometry(120, 32, 24), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new Color() },
      uHorizon: { value: new Color() },
      uSunColor: { value: new Color() },
      uSun: { value: SUN },
      uNight: { value: 0 },
    },
    vertexShader: shaders.skyVertex,
    fragmentShader: shaders.skyFragment,
  }));
}

// A strip of land behind the lake, with long ridges like the Jura.
function createHills() {
  const geometry = new PlaneGeometry(190, 62, 150, 40).rotateX(-Math.PI / 2).translate(0, 0, -50);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const inland = Math.min(1, Math.max(0, (-z - 20) / 45));
    const ridge = Math.sin(x * 0.055 + z * 0.09 + 1.2) * 0.5 + 0.5;
    const detail = Math.sin(x * 0.19 - z * 0.12) * 0.5 + Math.sin(x * 0.43 + z * 0.31) * 0.18;
    const valley = 0.55 + 0.45 * Math.min(1, Math.abs(x + 22) / 26);
    position.setY(i, -0.6 + inland * (3 + ridge * 7 + detail * 1.5) * valley);
  }
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ roughness: 1 }));
}

function createWater(reflection) {
  const geometry = new PlaneGeometry(260, 160).rotateX(-Math.PI / 2).translate(0, 0, -50);
  return new Mesh(geometry, new ShaderMaterial({
    uniforms: {
      uReflection: { value: reflection },
      uResolution: { value: new Vector2(1, 1) },
      uDeep: { value: new Color() },
      uHorizon: { value: new Color() },
      uTime: { value: 0 },
    },
    vertexShader: shaders.waterVertex,
    fragmentShader: shaders.waterFragment,
  }));
}

function createSpheres() {
  const material = new ShaderMaterial({
    uniforms: {
      uSurroundings: { value: null },
      uSun: { value: SUN },
      uSunColor: { value: new Color() },
    },
    vertexShader: shaders.glassVertex,
    fragmentShader: shaders.glassFragment,
  });
  const geometry = new SphereGeometry(1, 48, 32);
  const group = new Group();
  for (const { radius, position } of SPHERES) {
    const sphere = new Mesh(geometry, material);
    sphere.scale.setScalar(radius);
    sphere.position.set(...position);
    group.add(sphere);
  }
  return {
    group,
    material,
    animate(time) {
      group.children.forEach((sphere, i) => {
        sphere.position.y = SPHERES[i].position[1] + Math.sin(time * 0.7 + i * 2.1) * 0.16;
      });
    },
  };
}

function createMotes() {
  const count = 70;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 22;
    positions[i * 3 + 1] = 0.2 + Math.random() * 4.5;
    positions[i * 3 + 2] = 4 - Math.random() * 14;
  }
  const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3));
  const motes = new Points(geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uScale: { value: 800 }, uColor: { value: new Color() } },
    vertexShader: shaders.motesVertex,
    fragmentShader: shaders.motesFragment,
  }));
  motes.frustumCulled = false;
  return motes;
}
