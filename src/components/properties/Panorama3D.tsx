"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Panorama3DProps {
  src: string;
  lon: number;
  lat: number;
  fov: number;
  autoOrbit: boolean;
  isDragging: boolean;
  ariaLabel: string;
  onContextLost: () => void;
}

/**
 * Three.js equirectangular 360° sphere renderer with smooth damped orbit and zoom.
 */
export function Panorama3D({
  src,
  lon,
  lat,
  fov,
  autoOrbit,
  isDragging,
  ariaLabel,
  onContextLost,
}: Panorama3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const lonRef = useRef(lon);
  const latRef = useRef(lat);
  const fovRef = useRef(fov);
  const autoOrbitRef = useRef(autoOrbit);
  const isDraggingRef = useRef(isDragging);
  const onContextLostRef = useRef(onContextLost);
  const orbitOffsetRef = useRef(0);
  const prevLonPropRef = useRef(lon);

  useEffect(() => {
    onContextLostRef.current = onContextLost;
  }, [onContextLost]);

  useEffect(() => {
    if (lon === 0 && prevLonPropRef.current !== 0) {
      orbitOffsetRef.current = 0;
    }
    prevLonPropRef.current = lon;
    lonRef.current = lon;
  }, [lon]);

  useEffect(() => {
    latRef.current = lat;
  }, [lat]);

  useEffect(() => {
    fovRef.current = fov;
  }, [fov]);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    isDraggingRef.current = isDragging;
  }, [isDragging]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0E0D0C");

    const camera = new THREE.PerspectiveCamera(
      fovRef.current,
      width / Math.max(1, height),
      1,
      1100
    );

    const geometry = new THREE.SphereGeometry(500, 64, 40);
    geometry.scale(-1, 1, 1);

    const material = new THREE.MeshBasicMaterial({ color: "#1A1917" });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);

    const textureLoader = new THREE.TextureLoader();
    let loadedTexture: THREE.Texture | null = null;
    let disposed = false;

    textureLoader.load(
      src,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        tex.needsUpdate = true;
        loadedTexture = tex;
        material.color.set("#ffffff");
        material.map = tex;
        material.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep dark background on load failure
      }
    );

    const domElement = renderer.domElement;
    domElement.style.width = "100%";
    domElement.style.height = "100%";
    domElement.style.display = "block";
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onContextLostRef.current();
    };
    domElement.addEventListener("webglcontextlost", handleContextLost, false);

    let currentLon = lonRef.current;
    let currentLat = latRef.current;
    let currentFov = fovRef.current;
    let lastTime = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (autoOrbitRef.current && !isDraggingRef.current) {
        orbitOffsetRef.current += delta * 6;
      }

      const targetLon = lonRef.current + orbitOffsetRef.current;
      const targetLat = Math.max(-85, Math.min(85, latRef.current));
      const damp = 1 - Math.exp(-10 * delta);

      currentLon += (targetLon - currentLon) * damp;
      currentLat += (targetLat - currentLat) * damp;
      currentFov += (fovRef.current - currentFov) * damp;

      if (Math.abs(camera.fov - currentFov) > 0.01) {
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      const phi = THREE.MathUtils.degToRad(90 - currentLat);
      const theta = THREE.MathUtils.degToRad(currentLon);
      const targetX = 500 * Math.sin(phi) * Math.cos(theta);
      const targetY = 500 * Math.cos(phi);
      const targetZ = 500 * Math.sin(phi) * Math.sin(theta);

      camera.lookAt(targetX, targetY, targetZ);
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener("resize", handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      domElement.removeEventListener("webglcontextlost", handleContextLost);
      geometry.dispose();
      material.dispose();
      loadedTexture?.dispose();
      renderer.dispose();
      if (container.contains(domElement)) {
        container.removeChild(domElement);
      }
    };
  }, [src]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className="h-full w-full"
    />
  );
}
