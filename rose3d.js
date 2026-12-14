import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(() => {
  const canvas = document.getElementById('rose3dCanvas');
  const host = canvas?.parentElement;
  if (!canvas || !host) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.08, 7.7);
  camera.lookAt(0, 0.05, 0);

  scene.add(new THREE.HemisphereLight(0xbda4ff, 0x08030d, 1.55));
  const key = new THREE.DirectionalLight(0xffefff, 3.1); key.position.set(-3.5, 4.5, 5); scene.add(key);
  const rim = new THREE.PointLight(0x9c42ff, 32, 9); rim.position.set(2.6, 1.2, -1.4); scene.add(rim);
  const silver = new THREE.PointLight(0xe6d9ff, 16, 8); silver.position.set(-2, 0.3, 3); scene.add(silver);
  const under = new THREE.PointLight(0x7b20df, 18, 7); under.position.set(0, -2.1, 1.4); scene.add(under);

  const rosePivot = new THREE.Group();
  const rose = new THREE.Group();
  rosePivot.add(rose);
  scene.add(rosePivot);

  const petalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x100e17, metalness: 0.22, roughness: 0.27, clearcoat: 1,
    clearcoatRoughness: 0.18, side: THREE.DoubleSide
  });
  const innerPetalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x211b2a, metalness: 0.28, roughness: 0.24, clearcoat: 1,
    clearcoatRoughness: 0.14, side: THREE.DoubleSide
  });
  const edgeMaterial = new THREE.MeshStandardMaterial({ color: 0x65566f, metalness: 0.58, roughness: 0.34 });

  // A curved, cupped petal surface: every petal is real mesh geometry, not a flat card.
  function makePetal(length, width, curl = 0.22) {
    const rows = 18, cols = 14, positions = [], uvs = [], indices = [];
    for (let iy = 0; iy <= rows; iy++) {
      const u = iy / rows;
      const taper = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.88)), 0.72);
      for (let ix = 0; ix <= cols; ix++) {
        const v = ix / cols * 2 - 1;
        const x = v * width * 0.5 * taper;
        const y = u * length;
        const z = curl * u * u + (1 - v * v) * 0.15 * Math.sin(Math.PI * u) - Math.abs(v) * 0.035;
        positions.push(x, y, z);
        uvs.push(ix / cols, u);
      }
    }
    for (let iy = 0; iy < rows; iy++) for (let ix = 0; ix < cols; ix++) {
      const a = iy * (cols + 1) + ix, b = a + cols + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices); geo.computeVertexNormals();
    return geo;
  }

  function addPetalRing(count, length, width, radius, z, tilt, material, phase = 0, curl = 0.22) {
    const geometry = makePetal(length, width, curl);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + phase;
      const petal = new THREE.Mesh(geometry, material);
      petal.position.set(Math.sin(angle) * radius, 1.12 + Math.cos(angle) * radius, z);
      petal.rotation.z = -angle;
      petal.rotation.x = tilt + Math.sin(i * 2.1) * 0.09;
      petal.rotation.y = Math.cos(i * 1.7) * 0.12;
      petal.castShadow = true; petal.receiveShadow = true;
      rose.add(petal);
    }
  }

  // Outer petals open wide; inner rings fold upward into a deep, dimensional cup.
  addPetalRing(9, 1.12, 0.72, 0.08, -0.08, 0.24, petalMaterial, 0.05, 0.34);
  addPetalRing(8, 0.91, 0.61, 0.045, 0.13, -0.02, innerPetalMaterial, 0.38, 0.28);
  addPetalRing(6, 0.68, 0.48, 0.025, 0.29, -0.20, petalMaterial, 0.12, 0.23);
  addPetalRing(5, 0.48, 0.37, 0.012, 0.43, -0.38, innerPetalMaterial, 0.55, 0.18);

  // Rolled central bud gives the bloom a visible, sculpted center.
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), innerPetalMaterial);
  bud.position.set(0, 1.34, 0.36); bud.scale.set(0.82, 1.12, 0.7); rose.add(bud);
  const spiralPoints = [];
  for (let i = 0; i <= 100; i++) {
    const t = i / 100, a = t * Math.PI * 4.2, r = 0.018 + t * 0.17;
    spiralPoints.push(new THREE.Vector3(Math.cos(a) * r, 1.32 + Math.sin(a) * r, 0.5 + t * 0.025));
  }
  const budSpiral = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPoints), 100, 0.018, 8, false), edgeMaterial);
  rose.add(budSpiral);

  // Organic stem with two sculpted leaves.
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.05, -0.02), new THREE.Vector3(0.02, 0.42, 0),
    new THREE.Vector3(-0.05, -0.38, 0.02), new THREE.Vector3(0.02, -1.45, -0.04)
  ]);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x14251b, roughness: 0.48, metalness: 0.18 });
  rose.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 48, 0.065, 10, false), stemMat));
  function makeLeaf(side, y, angle) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.quadraticCurveTo(side * 0.36, 0.38, side * 0.78, 0.22);
    shape.quadraticCurveTo(side * 0.46, -0.12, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 24);
    const leaf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x203c2b, roughness: 0.5, side: THREE.DoubleSide }));
    leaf.position.set(0, y, 0); leaf.rotation.z = angle; leaf.rotation.x = -0.25; leaf.scale.set(0.95, 0.95, 1);
    rose.add(leaf);
    const veinCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, y, 0.015), new THREE.Vector3(side * 0.32, y + 0.12, 0.025), new THREE.Vector3(side * 0.69, y + 0.19, 0.015));
    rose.add(new THREE.Mesh(new THREE.TubeGeometry(veinCurve, 18, 0.009, 5, false), edgeMaterial));
  }
  makeLeaf(-1, -0.42, -0.34); makeLeaf(1, -0.88, 0.42);

  // A continuous 3D helix of silver wire, with pointed thorns attached along its path.
  const wireGroup = new THREE.Group(); rosePivot.add(wireGroup);
  const helixPoints = [], thornSpecs = [];
  const turns = 4.15, steps = 360;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, angle = t * Math.PI * 2 * turns + 0.35;
    const y = -0.72 + t * 2.62;
    const radius = 0.43 + 0.13 * Math.sin(t * Math.PI);
    helixPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    if (i > 0 && i % 24 === 0 && i < steps - 8) thornSpecs.push({ angle, y, radius });
  }
  const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
  const wireMat = new THREE.MeshPhysicalMaterial({ color: 0xc8c6d3, metalness: 0.94, roughness: 0.2, clearcoat: 1 });
  const wire = new THREE.Mesh(new THREE.TubeGeometry(helixCurve, 520, 0.022, 10, false), wireMat);
  wire.castShadow = true; wireGroup.add(wire);
  const thornMat = new THREE.MeshStandardMaterial({ color: 0xe1dce9, metalness: 0.9, roughness: 0.24 });
  const thornGeo = new THREE.ConeGeometry(0.052, 0.24, 10);
  for (const spec of thornSpecs) {
    const thorn = new THREE.Mesh(thornGeo, thornMat);
    const outward = new THREE.Vector3(Math.cos(spec.angle), 0.28, Math.sin(spec.angle)).normalize();
    thorn.position.set(Math.cos(spec.angle) * spec.radius, spec.y, Math.sin(spec.angle) * spec.radius);
    thorn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), outward);
    thorn.translateY(0.105); thorn.castShadow = true; wireGroup.add(thorn);
  }

  // Floating purple motes add depth without obscuring the flower.
  const moteGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xd8a4ff });
  const motes = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const mote = new THREE.Mesh(moteGeo, moteMat);
    const a = i * 2.399, r = 1.05 + (i % 5) * 0.13;
    mote.position.set(Math.cos(a) * r, -1.45 + (i % 9) * 0.36, Math.sin(a) * r * 0.45);
    motes.add(mote);
  }
  scene.add(motes);

  const clock = new THREE.Clock();
  let width = 1, height = 1;
  function resize() {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 430 ? 8.4 : 7.7;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    if (!reducedMotion) {
      rosePivot.rotation.y = t * 0.42;
      rosePivot.position.y = Math.sin(t * 0.8) * 0.045;
      wireGroup.rotation.y = -t * 0.17;
      motes.rotation.y = t * 0.035;
    }
    renderer.render(scene, camera);
  }
  animate();
})();
