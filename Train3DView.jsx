import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, Moon, Sun, Gauge, MapPin, Navigation, Radio, Clock, Satellite } from 'lucide-react';

function latLngToTile(lat, lng, zoom = 15) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y, zoom };
}

function getLiveryColors(train) {
  const rake = (train?.rakeType || '').toLowerCase();
  if (train?.type === 'International' || rake.includes('lhb')) {
    return { body: 0x1d4ed8, stripe: 0xe2e8f0, nose: 0x1e3a8a, label: 'International LHB Blue' };
  }
  if (rake.includes('korean') || rake.includes('hyundai')) {
    return { body: 0x0f4c81, stripe: 0xef4444, nose: 0xdc2626, label: 'Hyundai Rotem Blue-Red' };
  }
  if (rake.includes('chinese') || rake.includes('crrc')) {
    return { body: 0x065f46, stripe: 0xfbbf24, nose: 0xb45309, label: 'CRRC Emerald-Gold' };
  }
  return { body: 0x046a38, stripe: 0xdc2626, nose: 0xdc2626, label: 'PT Inka Red-Green' };
}

function makeStationSignTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#046a38';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 26), 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function makeCrossingBadgeTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 140);

  // Rounded pill background
  ctx.fillStyle = 'rgba(8, 15, 26, 0.88)';
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 120, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 52);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText(subtitle.slice(0, 26), 256, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function Train3DView({ train, lang }) {
  const mountRef = useRef(null);
  const [cameraPreset, setCameraPreset] = useState('aerial');
  const [useSatellite, setUseSatellite] = useState(true);
  const [nightMode, setNightMode] = useState(false);

  const cameraPresetRef = useRef(cameraPreset);
  const useSatelliteRef = useRef(useSatellite);
  const nightModeRef = useRef(nightMode);
  const liveStateRef = useRef({
    speedKmh: 0,
    status: 'RUNNING',
    stationName: 'Dhaka',
    livery: getLiveryColors(train),
    coachCount: 4,
    lat: train?.live?.lat || 23.7322,
    lng: train?.live?.lng || 90.4256,
  });

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
  }, [cameraPreset]);

  useEffect(() => {
    useSatelliteRef.current = useSatellite;
  }, [useSatellite]);

  useEffect(() => {
    nightModeRef.current = nightMode;
  }, [nightMode]);

  useEffect(() => {
    const live = train?.live;
    const isMoving = live?.status === 'RUNNING';
    const stationName =
      live?.status === 'AT_STATION'
        ? live?.currentLocationText?.replace('At ', '').replace(' Platform', '')
        : live?.crossingPoint?.name || live?.nextStation?.name || 'Bangladesh Railway';

    liveStateRef.current = {
      speedKmh: isMoving ? live?.speedKmh || 72 : 0,
      status: live?.status || 'SCHEDULED',
      stationName: stationName || 'Station',
      crossingLabel: live?.crossingPoint
        ? `${live.crossingPoint.name} (${live.crossingPoint.distKm} km)`
        : live?.currentLocationText || 'Bangladesh',
      livery: getLiveryColors(train),
      coachCount: train?.type === 'Non-Stop Intercity' ? 5 : 4,
      lat: live?.lat || 23.7322,
      lng: live?.lng || 90.4256,
    };
  }, [train]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(nightModeRef.current ? 0x07111e : 0x87ceeb);
    scene.fog = new THREE.FogExp2(nightModeRef.current ? 0x07111e : 0xaad8e6, 0.011);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 320);
    camera.position.set(22, 18, 12);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 6;
    controls.maxDistance = 58;
    controls.target.set(0, 1.8, 0);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, nightModeRef.current ? 0.5 : 0.9);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, nightModeRef.current ? 0.9 : 1.6);
    dirLight.position.set(22, 32, 16);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // Ground (Solid Terrain + Google Satellite 3x3 Tile Grid)
    const groundMat = new THREE.MeshStandardMaterial({
      color: nightModeRef.current ? 0x0c1f17 : 0x2d5a27,
      roughness: 0.95,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    scene.add(ground);

    const satGroundGroup = new THREE.Group();
    scene.add(satGroundGroup);
    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin('anonymous');
    const satRows = [];
    const tileSize = 56;
    for (let dy = -2; dy <= 2; dy++) {
      const rowGroup = new THREE.Group();
      rowGroup.position.set(0, 0.01, dy * tileSize);
      const mats = [];
      for (let dx = -2; dx <= 2; dx++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.95,
          metalness: 0.05,
        });
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(tileSize, tileSize), mat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.set(dx * tileSize, 0, 0);
        plane.receiveShadow = true;
        rowGroup.add(plane);
        mats.push({ dx, mat });
      }
      satGroundGroup.add(rowGroup);
      satRows.push({ dy, rowGroup, mats, tileOffset: -dy });
    }

    let baseTile = latLngToTile(liveStateRef.current.lat, liveStateRef.current.lng, 17);
    let loadedTileKey = '';
    const loadRowTextures = (rowObj, centerX, centerY, zoom) => {
      rowObj.mats.forEach(({ dx, mat }) => {
        const url = `https://mt1.google.com/vt/lyrs=y&x=${centerX + dx}&y=${centerY + rowObj.tileOffset}&z=${zoom}`;
        texLoader.load(url, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          if (mat.map) mat.map.dispose();
          mat.map = tex;
          mat.needsUpdate = true;
        });
      });
    };

    const updateSatelliteTiles = (lat, lng) => {
      const nextTile = latLngToTile(lat, lng, 17);
      const key = `${nextTile.x}_${nextTile.y}_${nextTile.zoom}`;
      if (key === loadedTileKey) return;
      loadedTileKey = key;
      baseTile = nextTile;
      satRows.forEach((rowObj, idx) => {
        rowObj.rowGroup.position.z = (idx - 2) * tileSize;
        rowObj.tileOffset = -(idx - 2);
        loadRowTextures(rowObj, baseTile.x, baseTile.y, baseTile.zoom);
      });
    };
    updateSatelliteTiles(liveStateRef.current.lat, liveStateRef.current.lng);

    // Ballast + Rails
    const ballast = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.25, 240),
      new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.95 })
    );
    ballast.position.y = 0.12;
    scene.add(ballast);

    const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    [-0.78, 0.78].forEach((xOffset) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 240), railMat);
      rail.position.set(xOffset, 0.34, 0);
      scene.add(rail);
    });

    const trackDetailsGroup = new THREE.Group();
    scene.add(trackDetailsGroup);

    const sleeperGeo = new THREE.BoxGeometry(2.3, 0.1, 0.24);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const sleepers = [];
    for (let z = -100; z <= 100; z += 1.2) {
      const sleeper = new THREE.Mesh(sleeperGeo, sleeperMat);
      sleeper.position.set(0, 0.26, z);
      trackDetailsGroup.add(sleeper);
      sleepers.push(sleeper);
    }

    // 3D Station Platform (visible when train is halted/scheduled/off-day)
    const stationGroup = new THREE.Group();
    const platformDeck = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.75, 48),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
    );
    platformDeck.position.set(-3.9, 0.37, 0);
    const yellowEdge = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.04, 48),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    yellowEdge.position.set(-1.75, 0.76, 0);

    const canopyRoof = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.15, 36),
      new THREE.MeshStandardMaterial({ color: 0x046a38, metalness: 0.3, roughness: 0.6 })
    );
    canopyRoof.position.set(-4.2, 4.1, 0);

    [-12, 0, 12].forEach((pz) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 3.4, 8),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6 })
      );
      pillar.position.set(-4.2, 2.4, pz);
      stationGroup.add(pillar);
    });

    const signMat = new THREE.MeshBasicMaterial({
      map: makeStationSignTexture(liveStateRef.current.stationName),
    });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 4.6), signMat);
    signBoard.position.set(-2.2, 3.4, 4);
    stationGroup.add(platformDeck, yellowEdge, canopyRoof, signBoard);
    scene.add(stationGroup);

    // Floating 3D Location Nameplate above the train
    const floatingPinMat = new THREE.SpriteMaterial({
      map: makeCrossingBadgeTexture('NOW CROSSING', liveStateRef.current.crossingLabel || 'Bangladesh'),
      transparent: true,
    });
    const floatingPin = new THREE.Sprite(floatingPinMat);
    floatingPin.position.set(0, 6.2, 6);
    floatingPin.scale.set(9.5, 2.6, 1);
    scene.add(floatingPin);

    // ================= REALISTIC TRAIN ASSEMBLY =================
    const bodyMat = new THREE.MeshStandardMaterial({ color: liveStateRef.current.livery.body, metalness: 0.35, roughness: 0.38 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: liveStateRef.current.livery.stripe, metalness: 0.3, roughness: 0.4 });
    const noseMat = new THREE.MeshStandardMaterial({ color: liveStateRef.current.livery.nose, metalness: 0.32, roughness: 0.38 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.55, roughness: 0.38 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.65, roughness: 0.45 });
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.25 });

    const trainGroup = new THREE.Group();
    scene.add(trainGroup);
    const wheels = [];
    const windowMaterials = [];

    function addBogie(parent, zPos) {
      const bogie = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 2.4), darkMetalMat);
      frame.position.y = 0.56;
      bogie.add(frame);
      // Coil springs
      [-0.88, 0.88].forEach((sx) => {
        const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8), grilleMat);
        spring.position.set(sx, 0.66, 0);
        bogie.add(spring);
      });
      [-0.82, 0.82].forEach((wz) => {
        [-0.78, 0.78].forEach((wx) => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.13, 18), wheelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.52, wz);
          bogie.add(wheel);
          wheels.push(wheel);
        });
      });
      bogie.position.z = zPos;
      parent.add(bogie);
    }

    // 1. Realistic Diesel-Electric Locomotive (EMD / Hyundai Rotem style)
    const loco = new THREE.Group();
    const locoChassis = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.32, 10.6), darkMetalMat);
    locoChassis.position.y = 0.85;

    // Underbody fuel tank
    const fuelTank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 3.6), darkMetalMat);
    fuelTank.position.set(0, 0.58, 0);

    // Main engine hood
    const locoBody = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.9, 8.2), bodyMat);
    locoBody.position.set(0, 1.92, -0.8);

    const locoStripe = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.32, 8.25), stripeMat);
    locoStripe.position.set(0, 1.52, -0.8);

    // Side radiator grilles
    [-1.13, 1.13].forEach((gx) => {
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, 3.2), grilleMat);
      grille.position.set(gx, 2.2, -2.0);
      loco.add(grille);
    });

    // Cab & Sloped Nose
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.32, 2.02, 2.1), noseMat);
    cabBody.position.set(0, 1.98, 3.65);

    const lowerNose = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.18, 1.0), noseMat);
    lowerNose.position.set(0, 1.55, 4.95);

    // Sloped windshield visor
    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 0.58, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.08, metalness: 0.9 })
    );
    windshield.position.set(0, 2.48, 4.71);
    windshield.rotation.x = -0.18;

    // Front Cowcatcher / Pilot
    const pilot = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.45), darkMetalMat);
    pilot.position.set(0, 0.62, 5.45);
    pilot.rotation.x = 0.25;

    // Roof & Cooling Fans + Exhaust
    const locoRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 10.2, 14, 1, false, -Math.PI / 2, Math.PI), roofMat);
    locoRoof.rotation.x = Math.PI / 2;
    locoRoof.scale.set(1, 1, 0.26);
    locoRoof.position.set(0, 2.88, -0.35);

    [-1.2, -2.8].forEach((fz) => {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.14, 14), grilleMat);
      fan.position.set(0, 3.16, fz);
      loco.add(fan);
    });
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.35, 12), darkMetalMat);
    exhaust.position.set(0, 3.22, 0.4);

    // Main Headlight + Twin Ditch Lights
    const headlightBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    headlightBulb.position.set(0, 2.86, 4.72);

    [-0.65, 0.65].forEach((lx) => {
      const ditch = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      ditch.position.set(lx, 1.25, 5.46);
      loco.add(ditch);
    });

    const headSpot = new THREE.SpotLight(0xfef9c3, 45, 50, Math.PI / 5, 0.5, 1);
    headSpot.position.set(0, 2.8, 5.0);
    headSpot.target.position.set(0, 0.5, 24);
    loco.add(headSpot, headSpot.target);

    loco.add(
      locoChassis,
      fuelTank,
      locoBody,
      locoStripe,
      cabBody,
      lowerNose,
      windshield,
      pilot,
      locoRoof,
      exhaust,
      headlightBulb
    );
    addBogie(loco, 3.1);
    addBogie(loco, -3.1);
    loco.position.z = 11.2;
    trainGroup.add(loco);

    // 2. Realistic Passenger Coaches with Vestibules, Underbody Equipment & Framed Windows
    for (let c = 0; c < 4; c++) {
      const coach = new THREE.Group();
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 10.2), darkMetalMat);
      chassis.position.y = 0.82;

      // Underbody battery & air brake boxes
      const underBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.36, 2.8), grilleMat);
      underBox.position.set(0, 0.58, 0);

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.88, 10.0), bodyMat);
      body.position.y = 1.86;
      const redBand = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.28, 10.02), stripeMat);
      redBand.position.y = 1.44;
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.11, 1.11, 10.0, 14, 1, false, -Math.PI / 2, Math.PI), roofMat);
      roof.rotation.x = Math.PI / 2;
      roof.scale.set(1, 1, 0.28);
      roof.position.y = 2.8;

      // AC Roof Pods
      if (c < 2) {
        [-2.5, 2.5].forEach((az) => {
          const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 1.5), roofMat);
          acPod.position.set(0, 3.12, az);
          coach.add(acPod);
        });
      }

      // Rubber Gangway Vestibule connecting coaches
      const vestibule = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.65, 0.8), darkMetalMat);
      vestibule.position.set(0, 1.85, 5.35);
      coach.add(vestibule);

      const winMat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: nightModeRef.current ? 0.85 : 0.12,
        roughness: 0.15,
        metalness: 0.4,
      });
      windowMaterials.push(winMat);

      for (let wz = -3.75; wz <= 3.75; wz += 1.25) {
        [-1.11, 1.11].forEach((wx) => {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.64, 0.94), darkMetalMat);
          frame.position.set(wx, 2.06, wz);
          const glass = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.52, 0.82), winMat);
          glass.position.set(wx, 2.06, wz);
          coach.add(frame, glass);
        });
      }

      coach.add(chassis, underBox, body, redBand, roof);
      addBogie(coach, 3.3);
      addBogie(coach, -3.3);
      coach.position.z = 0 - c * 10.7;
      trainGroup.add(coach);
    }

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    let animId;
    const clock = new THREE.Clock();
    let lastPreset = cameraPresetRef.current;
    let lastStationText = liveStateRef.current.stationName;
    let lastCrossingLabel = liveStateRef.current.crossingLabel;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const { speedKmh, status, stationName, crossingLabel, livery, lat, lng } = liveStateRef.current;

      if (lastCrossingLabel !== crossingLabel) {
        lastCrossingLabel = crossingLabel;
        floatingPinMat.map.dispose();
        floatingPinMat.map = makeCrossingBadgeTexture(
          status === 'RUNNING' ? 'NOW CROSSING' : 'STATION',
          crossingLabel || 'Bangladesh'
        );
        floatingPinMat.needsUpdate = true;
      }

      // Update Google Satellite 3D Ground
      satGroundGroup.visible = useSatelliteRef.current;
      if (useSatelliteRef.current) {
        updateSatelliteTiles(lat, lng);
      }

      // Dynamically update train livery colors when user switches trains!
      bodyMat.color.setHex(livery.body);
      stripeMat.color.setHex(livery.stripe);
      noseMat.color.setHex(livery.nose);

      // Update station platform visibility & signboard
      const atStation = status !== 'RUNNING';
      stationGroup.visible = atStation;
      if (lastStationText !== stationName) {
        lastStationText = stationName;
        signMat.map.dispose();
        signMat.map = makeStationSignTexture(stationName);
        signMat.needsUpdate = true;
      }

      // Day/Night lighting
      const isNight = nightModeRef.current;
      scene.background.setHex(isNight ? 0x07111e : 0x87ceeb);
      scene.fog.color.setHex(isNight ? 0x07111e : 0xaad8e6);
      ambientLight.intensity = isNight ? 0.48 : 0.9;
      dirLight.intensity = isNight ? 0.85 : 1.5;
      groundMat.color.setHex(isNight ? 0x0c1f17 : 0x2d5a27);
      headSpot.intensity = isNight ? 55 : 5;
      windowMaterials.forEach((m) => {
        m.emissiveIntensity = isNight ? 0.85 : 0.1;
      });

      const worldSpeed = speedKmh > 0 ? (speedKmh / 3.6) * 0.45 : 0;
      if (worldSpeed > 0) {
        sleepers.forEach((s) => {
          s.position.z -= worldSpeed * dt;
          if (s.position.z < -100) s.position.z += 200;
        });
        // Scroll Google Satellite ground tiles smoothly underneath the moving train
        if (useSatelliteRef.current) {
          let maxZ = -Infinity;
          let minTileOffset = Infinity;
          satRows.forEach((r) => {
            r.rowGroup.position.z -= worldSpeed * dt;
            if (r.rowGroup.position.z > maxZ) maxZ = r.rowGroup.position.z;
            if (r.tileOffset < minTileOffset) minTileOffset = r.tileOffset;
          });
          satRows.forEach((r) => {
            if (r.rowGroup.position.z < -2.5 * tileSize) {
              r.rowGroup.position.z = maxZ + tileSize;
              maxZ = r.rowGroup.position.z;
              r.tileOffset = minTileOffset - 1;
              minTileOffset = r.tileOffset;
              loadRowTextures(r, baseTile.x, baseTile.y, baseTile.zoom);
            }
          });
        }
        wheels.forEach((w) => {
          w.rotation.x += worldSpeed * dt * 2.4;
        });
        trainGroup.position.y = Math.sin(clock.elapsedTime * 18) * 0.018;
      } else {
        trainGroup.position.y = 0;
      }

      if (lastPreset !== cameraPresetRef.current) {
        lastPreset = cameraPresetRef.current;
        if (lastPreset === 'chase') {
          camera.position.set(16, 7, 18);
          controls.target.set(0, 1.8, 0);
        } else if (lastPreset === 'aerial') {
          camera.position.set(24, 22, -4);
          controls.target.set(0, 1.5, -5);
        } else if (lastPreset === 'front') {
          camera.position.set(5.5, 4.2, 23);
          controls.target.set(0, 2.0, 10);
        } else if (lastPreset === 'coach') {
          camera.position.set(-7.5, 3.2, -4);
          controls.target.set(0, 1.9, -6);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const live = train?.live;
  const livery = getLiveryColors(train);

  return (
    <div className="train-3d-wrapper">
      <div className="train-3d-hud-top">
        <div className="hud-train-badge">
          <span className="hud-num">#{train?.number || '702'}</span>
          <div>
            <div className="hud-name">
              {lang === 'bn' ? train?.nameBn : train?.name} •{' '}
              <span className={`hud-live-tag ${live?.status === 'RUNNING' ? 'moving' : 'parked'}`}>
                <Radio size={11} />{' '}
                {live?.status === 'RUNNING'
                  ? lang === 'bn' ? 'লাইভ চলমান' : 'LIVE MOVING'
                  : lang === 'bn' ? 'স্টেশনে অবস্থানরত' : 'AT STATION / PARKED'}
              </span>
            </div>
            <div className="hud-sub">
              {livery.label} • {train?.locomotive}
            </div>
          </div>
        </div>

        <div className="hud-controls">
          <div className="preset-group">
            <Camera size={14} />
            {[
              { id: 'chase', label: lang === 'bn' ? 'চেজ' : 'Chase' },
              { id: 'front', label: lang === 'bn' ? 'ইঞ্জিন' : 'Loco' },
              { id: 'coach', label: lang === 'bn' ? 'বগি' : 'Coaches' },
              { id: 'aerial', label: lang === 'bn' ? 'গুগল আর্থ' : 'Earth 3D' },
            ].map((p) => (
              <button
                key={p.id}
                className={`hud-btn ${cameraPreset === p.id ? 'active' : ''}`}
                onClick={() => setCameraPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            className={`hud-btn icon-only ${useSatellite ? 'active' : ''}`}
            onClick={() => setUseSatellite((s) => !s)}
            title="Toggle Google Satellite Ground"
          >
            <Satellite size={15} />
            <span>{lang === 'bn' ? 'স‍্যাটেলাইট' : 'Satellite'}</span>
          </button>

          <button
            className="hud-btn icon-only"
            onClick={() => setNightMode((n) => !n)}
            title="Toggle Day/Night"
          >
            {nightMode ? <Sun size={15} /> : <Moon size={15} />}
            <span>{nightMode ? (lang === 'bn' ? 'দিন' : 'Day') : (lang === 'bn' ? 'রাত' : 'Night')}</span>
          </button>
        </div>
      </div>

      <div ref={mountRef} className="train-3d-canvas" />

      <div className="train-3d-hud-bottom">
        <div className="hud-stat">
          <Gauge size={16} className="text-emerald" />
          <span>
            {lang === 'bn' ? 'গতি' : 'Speed'}:{' '}
            <strong>{live?.status === 'RUNNING' ? live?.speedKmh || 72 : 0} km/h</strong>
          </span>
        </div>
        <div className="hud-stat">
          <MapPin size={16} className="text-sky" />
          <span>
            {lang === 'bn' ? 'অতিক্রম:' : 'Crossing:'}{' '}
            <strong>
              {live?.crossingPoint
                ? `${lang === 'bn' ? live.crossingPoint.nameBn : live.crossingPoint.name} (${live.crossingPoint.distKm} km)`
                : lang === 'bn' ? live?.currentLocationTextBn : live?.currentLocationText}
            </strong>
          </span>
        </div>
        <div className="hud-stat">
          <Clock size={16} className="text-amber" />
          <span>
            {lang === 'bn' ? 'পরবর্তী স্টেশন' : 'Next'}:{' '}
            <strong>
              {lang === 'bn' ? live?.nextStation?.nameBn : live?.nextStation?.name}
              {live?.etaMinutes > 0 ? ` (${live.etaMinutes}m)` : ''}
            </strong>
          </span>
        </div>
        <div className="hud-stat">
          <Navigation size={16} className="text-emerald" />
          <strong>{live?.progressPct ?? 0}%</strong>
        </div>
      </div>
    </div>
  );
}
