"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const noise = (a: number, b: number) =>
  Math.sin(a * 1.7 + b * 2) * Math.sin(b * 3 - a * 0.9) + 0.5 * Math.sin(a * 3.7 - b);

export default function ForgeScene({
  light = false,
  onError,
}: {
  light?: boolean;
  onError?: () => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const small = window.innerWidth < 1024;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      onError?.();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.6));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(light ? 0xeef0f3 : 0x030202);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);

    // Softboxes around the model give the chrome its long highlights
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(light ? 0x8a9099 : 0x050505);
    const panel = new THREE.PlaneGeometry(1, 1);
    const panelMats: THREE.Material[] = [];
    [
      [0xffffff, 0, 8, 4, 12, 2],
      [0xffffff, -9, 1, -3, 2, 9],
      [0x2f55e0, 8, -3, 2, 7, 3],
      [0x4169e1, -3, -8, 3, 10, 2],
      [0xcfd8e6, 3, 2, -9, 9, 1],
    ].forEach(([colour, x, y, z, w, h]) => {
      const mat = new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide });
      mat.color.multiplyScalar(2.4);
      panelMats.push(mat);
      const box = new THREE.Mesh(panel, mat);
      box.position.set(x, y, z);
      box.scale.set(w, h, 1);
      box.lookAt(0, 0, 0);
      studio.add(box);
    });
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(studio, 0.03);
    scene.environment = env.texture;

    const chrome = new THREE.MeshStandardMaterial({
      color: light ? 0xb9bec6 : 0x8d8a88,
      metalness: 1,
      roughness: 0.09,
      side: THREE.DoubleSide,
    });
    const molten = new THREE.MeshStandardMaterial({
      color: 0x2450ff,
      emissive: 0x2f5cff,
      emissiveIntensity: 1.8,
      side: THREE.DoubleSide,
    });

    const spine = new THREE.CatmullRomCurve3(
      [[-9, -3.6, -1], [-5, -1.6, 0.5], [-1.5, -0.8, 0], [1.5, 0.3, 0.8], [4, 2, 0], [8, 3.6, -1.5]].map(
        ([x, y, z]) => new THREE.Vector3(x, y, z)
      )
    );
    const along = small ? 220 : 380;
    const around = small ? 64 : 100;
    const body = new THREE.TubeGeometry(spine, along, 1, around);
    const pos = body.attributes.position as THREE.BufferAttribute;
    const p = new THREE.Vector3();
    const centre = new THREE.Vector3();
    for (let i = 0; i <= along; i++) {
      const u = i / along;
      spine.getPointAt(u, centre);
      for (let j = 0; j <= around; j++) {
        const k = i * (around + 1) + j;
        const a = (j / around) * Math.PI * 2;
        const swell =
          (0.35 + 1.6 * Math.sin(u * Math.PI)) *
          (1 + 0.28 * noise(u * 14, Math.cos(a) * 2) + 0.14 * noise(Math.sin(a) * 3, u * 26));
        p.fromBufferAttribute(pos, k).sub(centre).multiplyScalar(swell).add(centre);
        pos.setXYZ(k, p.x, p.y, p.z);
      }
    }
    body.computeVertexNormals();

    // Drop triangles to open holes, and hand a few patches to the glowing material
    const index = body.index!.array;
    const metal: number[] = [];
    const glow: number[] = [];
    for (let t = 0; t < index.length; t += 3) {
      const k = index[t];
      const u = Math.floor(k / (around + 1)) / along;
      const a = ((k % (around + 1)) / around) * Math.PI * 2;
      const hole = noise(u * 34 + Math.sin(a), Math.sin(a) * 2.6 + Math.cos(a));
      if (hole > 0.75 && u < 0.62) continue;
      const hot = noise(u * 17 + 2, Math.cos(a) * 2.2 + 1) > 0.95 && u > 0.38;
      (hot ? glow : metal).push(index[t], index[t + 1], index[t + 2]);
    }
    body.setIndex(metal.concat(glow));
    body.addGroup(0, metal.length, 0);
    body.addGroup(metal.length, glow.length, 1);

    const sculpture = new THREE.Group();
    scene.add(sculpture);
    sculpture.add(new THREE.Mesh(body, [chrome, molten]));

    // Thin strands winding around the body
    const strands = [0, 1, 2, 3, 4].map((s) => {
      const points = Array.from({ length: 50 }, (_, i) => {
        const u = i / 49;
        const a = u * 7 + s * 1.26;
        const r = 0.5 + 1.9 * Math.sin(u * Math.PI);
        return spine
          .getPointAt(u)
          .add(new THREE.Vector3(0, Math.cos(a) * r, Math.sin(a) * r));
      });
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 200, 0.07 + (s % 2) * 0.06, 10);
      sculpture.add(new THREE.Mesh(geo, chrome));
      return geo;
    });

    const lamp = new THREE.PointLight(0x2f55e0, 40, 14);
    lamp.position.set(1.5, 0.5, 2.5);
    scene.add(lamp);

    function resize() {
      const { clientWidth: w, clientHeight: h } = host!;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.z = Math.min(20, Math.max(11, 12 / camera.aspect));
      // Stand the sculpture more upright on phones
      sculpture.rotation.z = camera.aspect < 0.8 ? 0.65 : 0;
    }
    resize();
    window.addEventListener("resize", resize);

    const pointer = { x: 0, y: 0 };
    function onPointer(e: PointerEvent) {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    }
    window.addEventListener("pointermove", onPointer, { passive: true });

    renderer.setAnimationLoop((now) => {
      const t = now / 1000;
      const scroll = window.scrollY / window.innerHeight;
      sculpture.rotation.x = Math.sin(t * 0.25) * 0.35 + scroll * 0.6 + pointer.y * 0.4;
      sculpture.rotation.y = Math.sin(t * 0.18) * 0.2 + pointer.x * 0.5;
      molten.emissiveIntensity = 1.6 + Math.sin(t * 2) * 0.35;
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      [body, panel, ...strands].forEach((g) => g.dispose());
      [chrome, molten, ...panelMats].forEach((m) => m.dispose());
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [light, onError]);

  return (
    <div ref={hostRef} className="absolute inset-0">
      <div className={`absolute inset-0 ${light ? "bg-white/55" : "bg-black/35"}`} />
    </div>
  );
}
