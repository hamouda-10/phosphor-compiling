import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MEDIA, USER_PORTRAITS } from '../constants/media';
import { prefersReducedMotion } from '../utils/scramble';

interface ThreePCSceneProps {
  howWrapperRef: React.RefObject<HTMLDivElement | null>;
  activePortraitIndex: number;
  phosphorTint: boolean;
  onCyclePortrait?: () => void;
}

type ScreenMode = 'load' | 'logo' | 'coin' | 'portrait';

const KEYS = [
  { p: 0.0, rotY: -0.78, rotX: 0.16, y: 0.0, scale: 0.94 },
  { p: 1.0, rotY: -0.55, rotX: 0.2, y: 0.0, scale: 1.0 },
  { p: 2.0, rotY: 0.38, rotX: 0.12, y: 0.0, scale: 1.0 },
  { p: 3.0, rotY: -0.22, rotX: 0.42, y: -0.02, scale: 1.0 },
  { p: 4.6, rotY: -1.05, rotX: 0.18, y: 0.2, scale: 0.96 },
];

// 14x13 pixel-art coin with "P" mark
const COIN_GRID = [
  '....RRRRRR....',
  '..RRFFFFFFRR..',
  '.RFFHHHHHHFFR.',
  '.RFHHFFFFHFFR.',
  'RFHFFRRRRFFHFR',
  'RFHFFRFFRFFHFR',
  'RFHFFRRRRFFHFR',
  'RFHFFRFFFFFHFR',
  'RFHFFRFFFFFHFR',
  '.RFHHFFFFHFFR.',
  '.RFFHHHHHHFFR.',
  '..RRFFFFFFRR..',
  '....RRRRRR....',
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep01(v: number): number {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
}

function sampleKeyframes(P: number) {
  if (P <= KEYS[0].p) return KEYS[0];
  const last = KEYS[KEYS.length - 1];
  if (P >= last.p) return last;
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i];
    const b = KEYS[i + 1];
    if (P >= a.p && P <= b.p) {
      const t = smoothstep01((P - a.p) / (b.p - a.p));
      return {
        rotY: a.rotY + (b.rotY - a.rotY) * t,
        rotX: a.rotX + (b.rotX - a.rotX) * t,
        y: a.y + (b.y - a.y) * t,
        scale: a.scale + (b.scale - a.scale) * t,
      };
    }
  }
  return last;
}

function createFloppyLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base charcoal shell
  ctx.fillStyle = '#1c1a19';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plastic ridge lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 492, 492);

  // Grey metal shutter at top (leads into slot after 180deg rotation)
  ctx.fillStyle = '#9b968e';
  ctx.fillRect(148, 0, 216, 158);
  ctx.fillStyle = '#7c7770';
  ctx.fillRect(148, 148, 216, 10);
  // Shutter cutout window
  ctx.fillStyle = '#181615';
  ctx.fillRect(256, 26, 62, 104);

  // Orange label body
  ctx.fillStyle = '#ff8a3d';
  ctx.fillRect(68, 198, 376, 286);

  // Cream header strip
  ctx.fillStyle = '#f2ede6';
  ctx.fillRect(68, 198, 376, 76);

  // Label typography
  ctx.fillStyle = '#101010';
  ctx.font = '700 44px "Sometype Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PHOSPHOR', 92, 238);

  ctx.fillStyle = '#140802';
  ctx.font = '700 40px "Sometype Mono", monospace';
  ctx.fillText('WORLD_01', 92, 336);

  ctx.font = '600 28px "Sometype Mono", monospace';
  ctx.fillStyle = 'rgba(20,8,2,0.82)';
  ctx.fillText('64K  OPEN', 92, 396);

  // Corner registration lines
  ctx.fillStyle = '#140802';
  ctx.fillRect(92, 434, 328, 3);
  ctx.fillRect(92, 448, 190, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focusY = 0.22,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) * 0.5;
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * focusY));
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export const ThreePCScene: React.FC<ThreePCSceneProps> = ({
  howWrapperRef,
  activePortraitIndex,
  phosphorTint,
  onCyclePortrait,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const portraitIndexRef = useRef(activePortraitIndex);
  const phosphorTintRef = useRef(phosphorTint);
  const glitchTriggerRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (portraitIndexRef.current !== activePortraitIndex) {
      portraitIndexRef.current = activePortraitIndex;
      glitchTriggerRef.current();
    }
  }, [activePortraitIndex]);

  useEffect(() => {
    phosphorTintRef.current = phosphorTint;
  }, [phosphorTint]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost / frame pacing
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );

    const scene = new THREE.Scene();

    // Studio environment via RoomEnvironment + PMREM
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Exact Lighting Rig
    const keyLight = new THREE.DirectionalLight(0xffe1c4, 2.4);
    keyLight.position.set(-1.6, 2.4, 2.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff8a3d, 2.2);
    rimLight.position.set(2.2, 1.2, -1.8);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xff9d5c, 0.6);
    fillLight.position.set(1.5, -0.4, 2.0);
    scene.add(fillLight);

    const ambientLight = new THREE.AmbientLight(0x6b3a20, 0.6);
    scene.add(ambientLight);

    // Camera
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);

    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      const isMobile = window.innerWidth < 991;
      const dist = isMobile
        ? aspect >= 1
          ? 2.75
          : 3.0
        : aspect < 0.75
          ? 3.45
          : 3.05;
      camera.position.set(0, 0.34 * dist, dist);
      camera.lookAt(0, isMobile ? -0.02 : -0.03, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    updateSize();

    // Hierarchy: pc (rotation order YXZ) -> raw (offset -(-0.004, 0.2985, 0.045))
    const pc = new THREE.Group();
    pc.rotation.order = 'YXZ';
    scene.add(pc);

    const raw = new THREE.Group();
    raw.position.set(0.004, -0.2985, -0.045);
    pc.add(raw);

    // Preload user portraits for live CRT screen
    const portraitImgs: Array<HTMLImageElement | null> = USER_PORTRAITS.map(
      (p) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = p.src;
        return img;
      },
    );

    // Live 640x400 CRT screen canvas & curved geometry
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 640;
    screenCanvas.height = 400;
    const sctx = screenCanvas.getContext('2d')!;

    const screenTexture = new THREE.CanvasTexture(screenCanvas);
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const screenW = 0.43;
    const screenH = 0.252;
    const screenGeo = new THREE.PlaneGeometry(screenW, screenH, 24, 16);
    const v0 = -0.01;
    const posAttr = screenGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const u = posAttr.getX(i);
      const v = posAttr.getY(i);
      const z =
        0.0958 -
        0.66 * u * u -
        0.87 * Math.pow(v + v0 + 0.028, 2) +
        0.0035;
      posAttr.setXYZ(i, u, v + v0, z);
    }
    posAttr.needsUpdate = true;
    screenGeo.computeVertexNormals();

    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTexture,
      transparent: true,
      toneMapped: false,
    });

    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    // Default screen center in raw GLB space; refined after GLB loads via raycast
    const screenCx = -0.004;
    const screenCy = 0.376;
    screenMesh.position.set(screenCx, screenCy, 0.148);
    screenMesh.rotation.x = -0.199;
    raw.add(screenMesh);

    const screenLight = new THREE.PointLight(0xff6a1a, 0.45, 1.4, 1.6);
    screenLight.position.set(screenCx, screenCy - 0.05, 0.35);
    raw.add(screenLight);

    // Code-built Floppy Disk
    const floppyTex = createFloppyLabelTexture();
    const floppySideMat = new THREE.MeshStandardMaterial({
      color: 0x1c1a19,
      roughness: 0.55,
      metalness: 0.08,
    });
    const floppyTopMat = new THREE.MeshStandardMaterial({
      map: floppyTex,
      roughness: 0.48,
      metalness: 0.12,
    });
    const floppyGeo = new THREE.BoxGeometry(0.112, 0.0045, 0.116);
    const floppyMesh = new THREE.Mesh(floppyGeo, [
      floppySideMat,
      floppySideMat,
      floppyTopMat,
      floppySideMat,
      floppySideMat,
      floppySideMat,
    ]);
    // Rotate 180deg so the metal shutter leads into the slot
    const floppyGroup = new THREE.Group();
    floppyMesh.rotation.y = Math.PI;
    floppyGroup.add(floppyMesh);
    raw.add(floppyGroup);

    // Code-built Coin Slot (placed on top of monitor after GLB raycast)
    const coinSlotGroup = new THREE.Group();
    const bezelGeo = new THREE.BoxGeometry(0.11, 0.004, 0.03);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x8d877f,
      roughness: 0.45,
      metalness: 0.35,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    coinSlotGroup.add(bezelMesh);

    const slotHoleGeo = new THREE.BoxGeometry(0.092, 0.005, 0.011);
    const slotHoleMat = new THREE.MeshStandardMaterial({
      color: 0x090808,
      roughness: 0.9,
      metalness: 0.0,
    });
    const slotHoleMesh = new THREE.Mesh(slotHoleGeo, slotHoleMat);
    slotHoleMesh.position.y = 0.0008;
    coinSlotGroup.add(slotHoleMesh);

    let monitorTopY = 0.597;
    coinSlotGroup.position.set(-0.02, monitorTopY, -0.12);
    raw.add(coinSlotGroup);

    // Code-built Gold Coin
    const coinGroup = new THREE.Group();
    const coinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.008, 36);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffc857,
      metalness: 1.0,
      roughness: 0.28,
      emissive: new THREE.Color(0x3a1200),
      emissiveIntensity: 0.9,
    });
    const coinMesh = new THREE.Mesh(coinGeo, coinMat);
    coinMesh.rotation.x = Math.PI / 2;
    coinGroup.add(coinMesh);
    coinGroup.visible = false;
    raw.add(coinGroup);

    // Load GLB model with MeshoptDecoder
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    let loadedModel: THREE.Object3D | null = null;
    let disposed = false;

    const raycaster = new THREE.Raycaster();
    const _rayOrigin = new THREE.Vector3();
    const _rayDir = new THREE.Vector3();

    loader.load(
      MEDIA.pcGlb,
      (gltf) => {
        if (disposed) return;
        loadedModel = gltf.scene;
        raw.add(loadedModel);
        loadedModel.updateMatrixWorld(true);

        // Downward raycast to place coin slot flush on monitor top
        _rayOrigin.set(-0.02, 1.2, -0.12);
        _rayDir.set(0, -1, 0);
        // Raycast in raw-local space by converting or raycasting directly on loadedModel before raw world offset
        const savedPos = raw.position.clone();
        const savedRot = pc.rotation.clone();
        const savedScale = pc.scale.clone();
        const savedPcY = pc.position.y;

        pc.rotation.set(0, 0, 0);
        pc.scale.set(1, 1, 1);
        pc.position.set(0, 0, 0);
        raw.position.set(0, 0, 0);
        pc.updateMatrixWorld(true);

        raycaster.set(_rayOrigin, _rayDir);
        const topHits = raycaster.intersectObject(loadedModel, true);
        if (topHits.length > 0) {
          monitorTopY = topHits[0].point.y + 0.002;
          coinSlotGroup.position.set(-0.02, monitorTopY, -0.12);
        }

        // Frontward raycast onto CRT screen center to align curved canvas plane cleanly
        _rayOrigin.set(-0.004, 0.376, 0.7);
        _rayDir.set(0, 0, -1);
        raycaster.set(_rayOrigin, _rayDir);
        const frontHits = raycaster.intersectObject(loadedModel, true);
        if (frontHits.length > 0) {
          const hitZ = frontHits[0].point.z;
          // At (u=0, v=0), dome vertex z is 0.0958 - 0.87*(0.018^2) + 0.0035 ≈ 0.099
          screenMesh.position.set(-0.004, 0.376, hitZ - 0.0958);
          screenLight.position.set(-0.004, 0.376 - 0.05, hitZ + 0.12);
        }

        // Restore transforms
        raw.position.copy(savedPos);
        pc.rotation.copy(savedRot);
        pc.scale.copy(savedScale);
        pc.position.y = savedPcY;
        pc.updateMatrixWorld(true);
      },
      undefined,
      () => {
        // Silent fallback if CDN unreachable
      },
    );

    // State for live screen & smooth scroll damping
    let screenMode: ScreenMode = 'load';
    let glitchStrength = 0;
    let lastDrawMs = 0;

    glitchTriggerRef.current = () => {
      glitchStrength = 1;
    };

    const drawScreen = (t: number) => {
      const W = 640;
      const H = 400;

      sctx.save();
      sctx.clearRect(0, 0, W, H);
      drawRoundedRectPath(sctx, 6, 6, W - 12, H - 12, 46);
      sctx.clip();

      // Radial phosphor background #4a1a06 -> #120400
      const bgGrad = sctx.createRadialGradient(
        W * 0.5,
        H * 0.48,
        24,
        W * 0.5,
        H * 0.5,
        W * 0.62,
      );
      bgGrad.addColorStop(0, '#4a1a06');
      bgGrad.addColorStop(1, '#120400');
      sctx.fillStyle = bgGrad;
      sctx.fillRect(0, 0, W, H);

      const activeImg = portraitImgs[portraitIndexRef.current];
      const imgReady =
        activeImg && activeImg.complete && activeImg.naturalWidth > 0;
      const activeMeta = USER_PORTRAITS[portraitIndexRef.current] ?? USER_PORTRAITS[0];

      if (screenMode === 'load') {
        // Left side: exact terminal boot lines; Right side: live phosphor portrait design
        sctx.fillStyle = '#ffb36b';
        sctx.shadowColor = '#ff5a10';
        sctx.shadowBlur = 14;
        sctx.textAlign = 'left';
        sctx.textBaseline = 'alphabetic';

        sctx.font = '700 38px "Sometype Mono", monospace';
        sctx.fillText('> LOAD WORLD', 52, 134);
        sctx.fillText('> READY', 52, 192);

        if (Math.floor(t * 2) % 2 === 0) {
          sctx.fillRect(54, 218, 24, 8);
        }

        sctx.save();
        sctx.globalAlpha = 0.72;
        sctx.font = '500 19px "Sometype Mono", monospace';
        sctx.fillText('DSK WORLD_01  64K OK', 54, 318);
        sctx.fillText(`${activeMeta.channel}  SIGNAL LOCKED`, 54, 348);
        sctx.restore();

        // Embedded CRT Portrait Design on Right Half
        if (imgReady && activeImg) {
          const px = 376;
          const py = 54;
          const pw = 212;
          const ph = 282;
          sctx.save();
          sctx.shadowBlur = 0;
          drawRoundedRectPath(sctx, px, py, pw, ph, 14);
          sctx.clip();
          drawCoverImage(sctx, activeImg, px, py, pw, ph, 0.2);

          if (phosphorTintRef.current) {
            sctx.globalCompositeOperation = 'color';
            sctx.fillStyle = 'rgba(255, 130, 48, 0.62)';
            sctx.fillRect(px, py, pw, ph);
            sctx.globalCompositeOperation = 'source-over';
          }
          // Subtle bottom gradient inside frame
          const capGrad = sctx.createLinearGradient(px, py + ph - 64, px, py + ph);
          capGrad.addColorStop(0, 'rgba(18,4,0,0)');
          capGrad.addColorStop(1, 'rgba(18,4,0,0.88)');
          sctx.fillStyle = capGrad;
          sctx.fillRect(px, py + ph - 64, pw, 64);

          sctx.fillStyle = '#ffe6cf';
          sctx.font = '700 15px "Sometype Mono", monospace';
          sctx.fillText(activeMeta.channel, px + 12, py + ph - 16);
          sctx.restore();

          // Glowing orange frame border + corner ticks
          sctx.save();
          sctx.strokeStyle = 'rgba(255, 165, 95, 0.75)';
          sctx.lineWidth = 2;
          drawRoundedRectPath(sctx, px, py, pw, ph, 14);
          sctx.stroke();
          sctx.restore();
        }
      } else if (screenMode === 'logo') {
        // PHOSPHOR logo + OPEN CREATIVE WEB v1.0 + 4 slanted bars + mini portrait badge
        if (imgReady && activeImg) {
          sctx.save();
          sctx.globalAlpha = 0.24;
          drawCoverImage(sctx, activeImg, 0, 0, W, H, 0.22);
          sctx.globalCompositeOperation = 'multiply';
          sctx.fillStyle = '#5a1e04';
          sctx.fillRect(0, 0, W, H);
          sctx.restore();
        }

        sctx.fillStyle = '#ffb36b';
        sctx.shadowColor = '#ff5a10';
        sctx.shadowBlur = 14;
        sctx.textAlign = 'center';
        sctx.textBaseline = 'alphabetic';

        sctx.font = '700 82px "Sometype Mono", monospace';
        sctx.fillText('PHOSPHOR', W * 0.5, 205);

        sctx.save();
        sctx.globalAlpha = 0.75;
        sctx.font = '500 22px "Sometype Mono", monospace';
        sctx.fillText('OPEN CREATIVE WEB  v1.0', W * 0.5, 252);
        sctx.restore();

        // 4 slanted 22x26 bars (shear -0.5) centered at y 300
        const barW = 22;
        const barH = 26;
        const gap = 14;
        const totalW = 4 * barW + 3 * gap;
        const startX = W * 0.5 - totalW * 0.5;
        for (let i = 0; i < 4; i++) {
          sctx.save();
          sctx.translate(startX + i * (barW + gap) + barW * 0.5, 300);
          sctx.transform(1, 0, -0.5, 1, 0, 0);
          sctx.fillRect(-barW * 0.5, -barH * 0.5, barW, barH);
          sctx.restore();
        }
      } else if (screenMode === 'coin') {
        // Pixel flames (22 columns of 13px cells)
        const cols = 22;
        const cell = 13;
        const startX = (W - cols * cell) * 0.5;
        const baseY = H - 62;
        sctx.shadowBlur = 0;

        for (let i = 0; i < cols; i++) {
          const d = (i - (cols - 1) / 2) / ((cols - 1) / 2);
          const hCells = Math.max(
            0,
            Math.floor(
              (1 - d * d) *
                (9 + 3 * Math.sin(9 * t + 1.7 * i) + 2 * Math.sin(13.3 * t + 0.6 * i)),
            ),
          );
          for (let j = 0; j < hCells; j++) {
            const ratio = j / Math.max(1, hCells);
            sctx.fillStyle =
              ratio < 0.34 ? '#ffd27a' : ratio < 0.68 ? '#ff8a3d' : '#d8380c';
            sctx.fillRect(
              startX + i * cell,
              baseY - (j + 1) * cell,
              cell - 1,
              cell - 1,
            );
          }
        }

        // 14x13 pixel-art coin (12px cells), bobbing +-2px
        const coinCell = 12;
        const coinW = 14 * coinCell;
        const coinH = 13 * coinCell;
        const cx0 = (W - coinW) * 0.5;
        const cy0 = 96 + Math.sin(t * 4.5) * 2;
        for (let r = 0; r < COIN_GRID.length; r++) {
          const row = COIN_GRID[r];
          for (let c = 0; c < row.length; c++) {
            const ch = row[c];
            if (ch === '.') continue;
            sctx.fillStyle =
              ch === 'R' ? '#c2500e' : ch === 'H' ? '#fff0c9' : '#ffb347';
            sctx.fillRect(
              cx0 + c * coinCell,
              cy0 + r * coinCell,
              coinCell,
              coinCell,
            );
          }
        }

        sctx.fillStyle = '#ffb36b';
        sctx.shadowColor = '#ff5a10';
        sctx.shadowBlur = 14;
        sctx.textAlign = 'center';
        sctx.font = '700 26px "Sometype Mono", monospace';
        sctx.fillText('1UP  CREDIT 01', W * 0.5, 352);
      } else {
        // 'portrait' mode on Panel 04: Full CRT Creator Broadcast Design
        if (imgReady && activeImg) {
          sctx.save();
          drawCoverImage(sctx, activeImg, 34, 30, 290, 340, 0.2);
          if (phosphorTintRef.current) {
            sctx.globalCompositeOperation = 'color';
            sctx.fillStyle = 'rgba(255, 130, 48, 0.58)';
            sctx.fillRect(34, 30, 290, 340);
            sctx.globalCompositeOperation = 'source-over';
          }
          sctx.strokeStyle = 'rgba(255, 179, 107, 0.85)';
          sctx.lineWidth = 2;
          sctx.strokeRect(34, 30, 290, 340);
          sctx.restore();
        }

        sctx.fillStyle = '#ffb36b';
        sctx.shadowColor = '#ff5a10';
        sctx.shadowBlur = 14;
        sctx.textAlign = 'left';
        sctx.font = '700 22px "Sometype Mono", monospace';
        sctx.fillText(activeMeta.channel, 354, 96);

        sctx.fillStyle = '#ffe6cf';
        sctx.font = '700 34px "Sometype Mono", monospace';
        sctx.fillText('CREATOR', 354, 152);
        sctx.fillText('EDITION', 354, 192);

        sctx.fillStyle = 'rgba(255, 224, 194, 0.8)';
        sctx.font = '500 18px "Sometype Mono", monospace';
        sctx.fillText('PHOSPHOR CREW', 354, 248);
        sctx.fillText('900+ MAKERS', 354, 276);
        sctx.fillText('CLICK TO SWITCH', 354, 336);
      }

      // 1.6px dark scanlines every 4px scrolling at 30px/s
      sctx.shadowBlur = 0;
      const offset = (t * 30) % 4;
      sctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      for (let y = -4 + offset; y < H; y += 4) {
        sctx.fillRect(0, y, W, 1.6);
      }

      // Radial vignette to 60% black
      const vig = sctx.createRadialGradient(
        W * 0.5,
        H * 0.5,
        W * 0.22,
        W * 0.5,
        H * 0.5,
        W * 0.62,
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.6)');
      sctx.fillStyle = vig;
      sctx.fillRect(0, 0, W, H);

      // Glitch burst: 10 random orange bars decaying x0.9 per frame
      if (glitchStrength > 0.02) {
        for (let g = 0; g < 10; g++) {
          const gy = Math.random() * H;
          const gh = 3 + Math.random() * 14 * glitchStrength;
          sctx.fillStyle = `rgba(255, 138, 61, ${(0.25 + Math.random() * 0.65) * glitchStrength})`;
          sctx.fillRect(0, gy, W, gh);
        }
        glitchStrength *= 0.9;
      } else {
        glitchStrength = 0;
      }

      sctx.restore();
      screenTexture.needsUpdate = true;
    };

    // Damped state
    const cur = {
      rotY: KEYS[0].rotY,
      rotX: KEYS[0].rotX,
      y: KEYS[0].y,
      scale: KEYS[0].scale,
      floppy: 0,
      coin: 0,
    };

    let isVisible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    observer.observe(container);

    const handleResize = () => updateSize();
    window.addEventListener('resize', handleResize);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      updateSize();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    let frameId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(64, Math.max(1, now - lastTime));
      lastTime = now;
      const t = (now - startTime) * 0.001;

      if (isVisible) {
        const howEl = howWrapperRef.current;
        const P = howEl
          ? -howEl.getBoundingClientRect().top / Math.max(1, window.innerHeight)
          : 0;

        // Target screen mode
        const nextMode: ScreenMode =
          P >= 3.55
            ? 'portrait'
            : P >= 2.6
              ? 'coin'
              : P >= 1.55
                ? 'logo'
                : 'load';
        if (nextMode !== screenMode) {
          screenMode = nextMode;
          glitchStrength = 1;
        }

        // Redraw screen canvas at ~24 fps
        if (now - lastDrawMs >= 42 || glitchStrength > 0.02) {
          drawScreen(t);
          lastDrawMs = now;
        }

        // Keyframes & damping
        const target = sampleKeyframes(P);
        const k = 1 - Math.pow(1 - 0.085, dt / 16.7);
        const kFast = clamp01(k * 1.3);

        cur.rotY += (target.rotY - cur.rotY) * k;
        cur.rotX += (target.rotX - cur.rotX) * k;
        cur.y += (target.y - cur.y) * k;
        cur.scale += (target.scale - cur.scale) * k;

        // Floppy progress target: 0 until P 0.55, 0->0.5 by P 1, 0.5->1 by P 1.6
        let fTarget = 0;
        if (P > 0.55) {
          if (P <= 1.0) {
            fTarget = 0.5 * clamp01((P - 0.55) / 0.45);
          } else {
            fTarget = 0.5 + 0.5 * clamp01((P - 1.0) / 0.6);
          }
        }
        cur.floppy += (fTarget - cur.floppy) * kFast;

        // Coin progress target: 0 until P 2.35, 0->1 by P 3.0
        const cTarget = clamp01((P - 2.35) / 0.65);
        cur.coin += (cTarget - cur.coin) * kFast;

        // Apply PC transform + idle float (disabled on reduced motion)
        const reduced = prefersReducedMotion();
        const floatY = reduced ? 0 : 0.012 * Math.sin(1.4 * t);
        const floatZ = reduced ? 0 : 0.012 * Math.sin(0.9 * t);

        pc.rotation.set(cur.rotX, cur.rotY, floatZ);
        pc.position.y = cur.y + floatY;
        pc.scale.setScalar(cur.scale);

        // Apply Floppy transform
        const f = cur.floppy;
        if (f >= 0.992) {
          floppyGroup.visible = false;
        } else {
          floppyGroup.visible = true;
          const h = 1 - clamp01(2 * f);
          const ins = clamp01(2 * (f - 0.5));
          const bob = reduced ? 0 : 0.008 * Math.sin(2 * t) * h;
          floppyGroup.position.set(
            0.205,
            0.054 + 0.13 * h + bob,
            0.43 + 0.058 + 0.16 * h - 0.136 * ins,
          );
          floppyGroup.rotation.set(0.55 * h, -0.35 * h, 0.12 * h);
        }

        // Apply Coin transform
        const c = cur.coin;
        if (c > 0.005 && c < 0.985) {
          coinGroup.visible = true;
          const drop = c * c;
          const coinY = monitorTopY + 0.3 * (1 - drop) - 0.03 * drop;
          coinGroup.position.set(-0.02, coinY, -0.12);
          coinGroup.rotation.set(0, 6 * (1 - c), 0);
        } else {
          coinGroup.visible = false;
        }

        // Screen point light flicker + glitch boost
        screenLight.intensity =
          0.45 + (reduced ? 0 : 0.1 * Math.sin(7 * t)) + glitchStrength * 0.55;

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Initial screen draw before first tick
    drawScreen(0);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      screenGeo.dispose();
      screenMat.dispose();
      screenTexture.dispose();
      floppyGeo.dispose();
      floppySideMat.dispose();
      floppyTopMat.dispose();
      floppyTex.dispose();
      bezelGeo.dispose();
      bezelMat.dispose();
      slotHoleGeo.dispose();
      slotHoleMat.dispose();
      coinGeo.dispose();
      coinMat.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [howWrapperRef]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full cursor-pointer"
      onClick={onCyclePortrait}
      title="Click CRT to switch creator portrait channel"
    />
  );
};
