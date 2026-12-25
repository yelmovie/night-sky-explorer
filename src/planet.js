import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const RADIUS = 1.15,
  MODEL_RADIUS = 500; // NASA 행성 모형은 모두 적도 반지름이 500이다
// 모형 그림 위의 자리(u, v)와 가장 가까운 꼭짓점을 찾아 행성 표면의 자리로 바꾼다.
function surfacePoint(model, spot) {
  if (spot.at) return new THREE.Vector3(...spot.at).multiplyScalar(MODEL_RADIUS * model.scale.x).applyEuler(model.rotation);
  let best = Infinity;
  const point = new THREE.Vector3();
  model.traverse((mesh) => {
    if (!mesh.isMesh || mesh.material.transparent) return;
    const { uv, position } = mesh.geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      const distance = (uv.getX(i) - spot.u) ** 2 + (uv.getY(i) - spot.v) ** 2;
      if (distance < best) {
        best = distance;
        mesh.localToWorld(point.fromBufferAttribute(position, i));
      }
    }
  });
  return point;
}

export function mountPlanet(host, planet, { spots = [], found = [], onFind, onUnavailable, reveal = true } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
  } catch {
    return { dispose() {}, setView() {}, available: false };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0, 0);
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute(
    "aria-label",
    `${planet.name} 3D 모형. 드래그로 회전하고 두 손가락으로 확대할 수 있어요.`,
  );
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 1, 6);
  const control = new OrbitControls(camera, renderer.domElement);
  control.enablePan = false;
  control.minDistance = 3.4;
  control.maxDistance = 8;
  control.enableDamping = false;
  control.autoRotateSpeed = 1.2;
  // 빛이 카메라를 따라다녀서 어느 쪽으로 돌려도 보는 면이 밝다.
  scene.add(new THREE.AmbientLight("#dceaff", 0.5), camera);
  const key = new THREE.DirectionalLight("#fff6e6", 3);
  key.position.set(-4, 3, 4);
  camera.add(key);

  const layer = document.createElement("div");
  layer.className = "planet-spots";
  const caption = document.createElement("p");
  caption.className = "spot-caption";
  caption.setAttribute("role", "status");
  const hint = document.createElement("span");
  hint.className = "spot-hint";
  hint.textContent = "↔ ↕ 돌려 봐요";
  host.append(layer, caption, hint);
  const seen = new Set(found);
  let current = -1,
    touched = false,
    disposed = false,
    frame = 0;
  function describe(spot) {
    caption.innerHTML = "<strong></strong><span></span>";
    // 2차(12-22): 기록 전에는 지점 이름·설명이 특징 카드의 답을 미리 말하지 않게, 볼 곳만 알려 준다. 기록 뒤에 설명을 다 보여 준다.
    caption.firstChild.textContent = reveal ? spot.title : "여기를 자세히 봐요";
    caption.lastChild.textContent = reveal ? spot.text : "색, 무늬, 모양 가운데 무엇이 눈에 띄나요?";
    caption.classList.remove("is-shown");
    void caption.offsetWidth; // 같은 설명을 다시 띄워도 등장 효과가 처음부터 돈다
    caption.classList.add("is-shown");
  }
  const marks = spots.map((spot, index) => {
    // 표식이 드래그를 가로채지 않게 누를 수 없는 요소로 둔다. 설명은 아래 안내문(role=status)이 읽어 준다.
    const mark = document.createElement("div");
    mark.className = "planet-spot";
    mark.innerHTML = "<i></i><span></span>";
    mark.lastChild.textContent = reveal ? spot.title : `관찰 ${index + 1}`;
    layer.append(mark);
    return { spot, mark, point: null };
  });
  const view = new THREE.Vector3(),
    projected = new THREE.Vector3();
  function render() {
    renderer.render(scene, camera);
    view.copy(camera.position).normalize();
    let front = -1,
      nearest = 0.8;
    marks.forEach(({ mark, point }, index) => {
      if (!point) return;
      const facing = projected.copy(point).normalize().dot(view);
      if (facing > nearest) (nearest = facing), (front = index);
      projected.copy(point).project(camera);
      mark.style.left = `${(projected.x + 1) * 50}%`;
      mark.style.top = `${(1 - projected.y) * 50}%`;
      mark.hidden = facing < 0.2;
      mark.classList.toggle("is-found", seen.has(index));
    });
    // 정면으로 돌려 온 지점을 찾은 것으로 치고, 다시 돌아오면 설명을 다시 보여 준다.
    if (!touched || front < 0 || front === current) return;
    current = front;
    describe(marks[front].spot);
    if (seen.has(front)) return;
    seen.add(front);
    marks[front].mark.classList.add("is-found");
    onFind?.(front);
  }
  function touch() {
    touched = true;
    control.autoRotate = false;
    hint.remove();
  }
  control.addEventListener("start", touch);
  control.addEventListener("change", render);
  new GLTFLoader().load(
    `/assets/generated/planets/${planet.id}.glb`,
    (gltf) => {
      if (disposed) return;
      const model = gltf.scene,
        size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      // 토성은 고리까지 화면에 들어오게 줄이고, 고리가 보이게 기울인다.
      model.scale.setScalar(Math.min(RADIUS / MODEL_RADIUS, 4.2 / Math.max(size.x, size.z)));
      if (planet.id === "saturn") model.rotation.set(0.3, 0, 0.08);
      scene.add(model);
      if (planet.id === "uranus") {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.76, 1.8, 96),
          new THREE.MeshBasicMaterial({ color: "#b9d3d6", side: THREE.DoubleSide, transparent: true, opacity: 0.35 }),
        );
        ring.rotation.x = Math.PI / 2.4;
        scene.add(ring);
      }
      model.updateMatrixWorld(true);
      for (const item of marks) item.point = surfacePoint(model, item.spot);
      host.classList.add("is-ready");
      // 처음 손대기 전까지만 천천히 돌려서 돌려 볼 수 있다는 것을 알린다.
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        control.autoRotate = true;
        (function spin() {
          if (disposed || !control.autoRotate) return;
          control.update();
          frame = requestAnimationFrame(spin);
        })();
      }
      render();
    },
    undefined,
    () => !disposed && onUnavailable?.(),
  );
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (w && h) {
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    }
  });
  resize.observe(host);
  function lost(e) {
    e.preventDefault();
    onUnavailable?.();
  }
  renderer.domElement.addEventListener("webglcontextlost", lost);
  return {
    available: true,
    setView(rotation, zoom, byUser) {
      if (byUser) touch();
      const a = (rotation * Math.PI) / 180,
        r = 7 - zoom;
      camera.position.set(Math.sin(a) * r, 1, Math.cos(a) * r);
      control.update();
      render();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      control.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      layer.remove();
      caption.remove();
      hint.remove();
    },
  };
}
