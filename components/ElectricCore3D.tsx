"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface ElectricCore3DProps {
  className?: string;
}

interface RingEntry {
  group: THREE.Group;
  speedX: number;
  speedY: number;
  speedZ: number;
  beadGroup: THREE.Group;
  beadSpeed: number;
}

interface ParticleOrbit {
  radius: number;
  angle: number;
  speed: number;
  yOffset: number;
  yAmp: number;
  yFreq: number;
  tiltX: number;
  tiltZ: number;
  phase: number;
}

function createParticleTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.28, "rgba(167, 243, 208, 0.9)");
  gradient.addColorStop(0.6, "rgba(34, 211, 238, 0.35)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function ElectricCore3D({ className = "" }: ElectricCore3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialWidth = Math.max(container.clientWidth, 1);
    const initialHeight = Math.max(container.clientHeight, 1);
    const isMobile = window.innerWidth < 768;
    const isTouchDevice =
      window.matchMedia("(hover: none)").matches ||
      window.matchMedia("(pointer: coarse)").matches;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialWidth, initialHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const getCameraZ = (aspect: number) => {
      if (aspect < 0.85) return 7.4;
      if (aspect < 1.1) return 6.6;
      return 5.9;
    };

    const initialAspect = initialWidth / initialHeight;
    const camera = new THREE.PerspectiveCamera(42, initialAspect, 0.1, 100);
    camera.position.set(0, 0, getCameraZ(initialAspect));

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Lighting for metallic core reflections and neon accents
    scene.add(new THREE.AmbientLight(0x0f172a, 1.4));

    const keyLight = new THREE.DirectionalLight(0xe2e8f0, 2.2);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const emeraldLight = new THREE.PointLight(0x10b981, 18, 14, 1.5);
    emeraldLight.position.set(-2.6, 1.8, 3.2);
    scene.add(emeraldLight);

    const cyanLight = new THREE.PointLight(0x22d3ee, 16, 14, 1.5);
    cyanLight.position.set(2.8, -1.6, 2.8);
    scene.add(cyanLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const coreGroup = new THREE.Group();
    rootGroup.add(coreGroup);

    // Dark-metallic faceted icosahedron core
    const coreMesh = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(0.96, 1)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0b1218,
          metalness: 0.88,
          roughness: 0.22,
          emissive: 0x064e3b,
          emissiveIntensity: 0.85,
          flatShading: true,
        })
      )
    );
    coreGroup.add(coreMesh);

    // Glowing emerald wireframe shell
    const shellBaseGeo = trackGeo(new THREE.IcosahedronGeometry(1.12, 1));
    const wireframeShell = new THREE.LineSegments(
      trackGeo(new THREE.WireframeGeometry(shellBaseGeo)),
      trackMat(
        new THREE.LineBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    coreGroup.add(wireframeShell);

    // Outer cyan edge cage
    const outerBaseGeo = trackGeo(new THREE.IcosahedronGeometry(1.28, 0));
    const outerCage = new THREE.LineSegments(
      trackGeo(new THREE.EdgesGeometry(outerBaseGeo)),
      trackMat(
        new THREE.LineBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    coreGroup.add(outerCage);

    // Inner pulsing plasma heart
    const heartMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const heartMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.46, 24, 24)),
      heartMat
    );
    coreGroup.add(heartMesh);

    // Translucent aura halo
    const auraMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.5, 24, 24)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.08,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    rootGroup.add(auraMesh);

    // 3 tilted neon-emerald and cyan rotating orbital current rings
    const ringConfigs = [
      {
        radius: 1.66,
        tube: 0.02,
        haloTube: 0.055,
        color: 0x10b981,
        beadColor: 0xa7f3d0,
        tiltX: Math.PI * 0.36,
        tiltY: 0.22,
        tiltZ: 0.1,
        speedX: 0.08,
        speedY: 0.26,
        speedZ: 0.48,
        beadCount: 2,
        beadSpeed: 1.45,
      },
      {
        radius: 1.98,
        tube: 0.018,
        haloTube: 0.052,
        color: 0x22d3ee,
        beadColor: 0xcffafe,
        tiltX: -Math.PI * 0.27,
        tiltY: 0.56,
        tiltZ: -0.2,
        speedX: -0.1,
        speedY: -0.22,
        speedZ: -0.38,
        beadCount: 2,
        beadSpeed: -1.15,
      },
      {
        radius: 2.3,
        tube: 0.016,
        haloTube: 0.048,
        color: 0x34d399,
        beadColor: 0x67e8f9,
        tiltX: Math.PI * 0.14,
        tiltY: -Math.PI * 0.34,
        tiltZ: 0.42,
        speedX: 0.06,
        speedY: 0.18,
        speedZ: 0.28,
        beadCount: 3,
        beadSpeed: 0.92,
      },
    ];

    const sharedBeadGeo = trackGeo(new THREE.SphereGeometry(0.055, 12, 12));
    const rings: RingEntry[] = ringConfigs.map((cfg) => {
      const group = new THREE.Group();
      group.rotation.set(cfg.tiltX, cfg.tiltY, cfg.tiltZ);

      group.add(
        new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 128)),
          trackMat(
            new THREE.MeshBasicMaterial({
              color: cfg.color,
              transparent: true,
              opacity: 0.92,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        )
      );

      group.add(
        new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(cfg.radius, cfg.haloTube, 10, 96)),
          trackMat(
            new THREE.MeshBasicMaterial({
              color: cfg.color,
              transparent: true,
              opacity: 0.16,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        )
      );

      const beadGroup = new THREE.Group();
      const beadMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: cfg.beadColor,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      for (let i = 0; i < cfg.beadCount; i++) {
        const angle = (i / cfg.beadCount) * Math.PI * 2;
        const bead = new THREE.Mesh(sharedBeadGeo, beadMat);
        bead.position.set(
          Math.cos(angle) * cfg.radius,
          Math.sin(angle) * cfg.radius,
          0
        );
        beadGroup.add(bead);
      }
      group.add(beadGroup);
      rootGroup.add(group);

      return {
        group,
        speedX: cfg.speedX,
        speedY: cfg.speedY,
        speedZ: cfg.speedZ,
        beadGroup,
        beadSpeed: cfg.beadSpeed,
      };
    });

    // Flowing electric charge particles (~180 desktop, ~80 mobile < 768px)
    const particleCount = isMobile ? 80 : 180;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const orbits: ParticleOrbit[] = [];

    const emeraldColor = new THREE.Color(0x34d399);
    const cyanColor = new THREE.Color(0x22d3ee);
    const mintColor = new THREE.Color(0xa7f3d0);

    for (let i = 0; i < particleCount; i++) {
      const radius = 1.45 + Math.random() * 1.45;
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 0.75) * (Math.random() > 0.25 ? 1 : -1);
      const yOffset = (Math.random() - 0.5) * 0.5;
      const yAmp = 0.2 + Math.random() * 0.85;
      const yFreq = 1 + Math.random() * 2;
      const tiltX = (Math.random() - 0.5) * 1.4;
      const tiltZ = (Math.random() - 0.5) * 1.4;
      const phase = Math.random() * Math.PI * 2;

      orbits.push({ radius, angle, speed, yOffset, yAmp, yFreq, tiltX, tiltZ, phase });

      const mixPick = Math.random();
      const c = mixPick < 0.45 ? emeraldColor : mixPick < 0.85 ? cyanColor : mintColor;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = yOffset;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }

    const particlesGeo = trackGeo(new THREE.BufferGeometry());
    const positionAttr = new THREE.BufferAttribute(positions, 3);
    particlesGeo.setAttribute("position", positionAttr);
    particlesGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particleTexture = createParticleTexture();
    if (particleTexture) textures.push(particleTexture);

    const particlesMat = trackMat(
      new THREE.PointsMaterial({
        size: isMobile ? 0.14 : 0.13,
        map: particleTexture ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );

    rootGroup.add(new THREE.Points(particlesGeo, particlesMat));

    // Smooth mouse-tilt parallax (desktop only)
    let targetTiltX = 0;
    let targetTiltY = 0;
    let currentTiltX = 0;
    let currentTiltY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (isTouchDevice || e.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetTiltY = Math.max(-1, Math.min(1, nx)) * 0.42;
      targetTiltX = Math.max(-1, Math.min(1, ny)) * 0.32;
    };

    const handlePointerLeave = () => {
      targetTiltX = 0;
      targetTiltY = 0;
    };

    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = Math.max(Math.floor(entry.contentRect.width), 1);
        const height = Math.max(Math.floor(entry.contentRect.height), 1);
        const aspect = width / height;
        camera.aspect = aspect;
        camera.position.z = getCameraZ(aspect);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    const speedFactor = prefersReducedMotion ? 0.2 : 1;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt * speedFactor;

      coreMesh.rotation.y += dt * 0.38 * speedFactor;
      coreMesh.rotation.x += dt * 0.16 * speedFactor;
      wireframeShell.rotation.y -= dt * 0.28 * speedFactor;
      wireframeShell.rotation.z += dt * 0.14 * speedFactor;
      outerCage.rotation.x -= dt * 0.12 * speedFactor;
      outerCage.rotation.y += dt * 0.22 * speedFactor;

      heartMesh.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.12);
      heartMat.opacity = 0.56 + Math.sin(elapsed * 2.4) * 0.18;
      auraMesh.scale.setScalar(1 + Math.sin(elapsed * 1.6) * 0.06);

      for (const ring of rings) {
        ring.group.rotation.x += dt * ring.speedX * 0.35 * speedFactor;
        ring.group.rotation.y += dt * ring.speedY * 0.5 * speedFactor;
        ring.group.rotation.z += dt * ring.speedZ * 0.4 * speedFactor;
        ring.beadGroup.rotation.z += dt * ring.beadSpeed * speedFactor;
      }

      for (let i = 0; i < particleCount; i++) {
        const p = orbits[i];
        const a = p.angle + elapsed * p.speed;
        const x0 = Math.cos(a) * p.radius;
        const z0 = Math.sin(a) * p.radius;
        const y0 = p.yOffset + Math.sin(a * p.yFreq + p.phase) * p.yAmp;

        const cosX = Math.cos(p.tiltX);
        const sinX = Math.sin(p.tiltX);
        const y1 = y0 * cosX - z0 * sinX;
        const z1 = y0 * sinX + z0 * cosX;

        const cosZ = Math.cos(p.tiltZ);
        const sinZ = Math.sin(p.tiltZ);
        positions[i * 3] = x0 * cosZ - y1 * sinZ;
        positions[i * 3 + 1] = x0 * sinZ + y1 * cosZ;
        positions[i * 3 + 2] = z1;
      }
      positionAttr.needsUpdate = true;

      if (isTouchDevice) {
        rootGroup.rotation.y += dt * 0.28 * speedFactor;
        rootGroup.rotation.x = Math.sin(elapsed * 0.45) * 0.14;
      } else {
        currentTiltX += (targetTiltX - currentTiltX) * 0.06;
        currentTiltY += (targetTiltY - currentTiltY) * 0.06;
        rootGroup.rotation.x = currentTiltX + Math.sin(elapsed * 0.4) * 0.06;
        rootGroup.rotation.y = currentTiltY + elapsed * 0.14;
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);

      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none ${className}`}
      aria-label="Interactive 3D EV Energy Core"
      role="img"
    />
  );
}
