import {
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import {
  cameraPoses,
  cycleMinutes,
  dusk as config,
  duskTime,
  portraitPoseScale,
  type CameraPose,
} from "./config";
import {
  compositeFragment,
  landFragment,
  landVertex,
  skyFragment,
  skyVertex,
} from "./shaders";
import { makeTerrain, sunDirection } from "./terrain";

const blend = (a: number, b: number, amount: number) => a + (b - a) * amount;
function smooth(amount: number) {
  const t = Math.max(0, Math.min(1, amount));
  return t * t * (3 - 2 * t);
}

function poseAt(view: number, portrait: boolean): CameraPose {
  const last = cameraPoses.length - 1;
  const clamped = Math.max(0, Math.min(last, view));
  const index = Math.min(Math.floor(clamped), last - 1);
  const a = cameraPoses[index];
  const b = cameraPoses[index + 1];
  const t = clamped - index;
  const pose = {} as CameraPose;
  for (const key of ["x", "y", "z", "lookX", "lookY"] as const) {
    pose[key] =
      blend(a[key], b[key], t) * (portrait ? portraitPoseScale[key] : 1);
  }
  return pose;
}

// A far point straight ahead of the hero camera. Where it lands on screen
// tells the sky how far the horizon moved, so clouds and the afterglow stay
// registered to the ridges when the camera rises or pans.
const horizonProbe = new Vector3();
const heroPose = cameraPoses[0];

export type ViewerSettings = {
  time: number;
  distance: number;
  // Fractional index into cameraPoses; the renderer glides toward it.
  view?: number;
  // Pause and open atmosphere controls keep the camera where it is.
  holdView?: boolean;
  paused: boolean;
  contours?: boolean;
};

export function mountLandscape(
  canvas: HTMLCanvasElement,
  getSettings: () => ViewerSettings,
  isReading: () => boolean,
  onLoss: () => void,
  onSummit: (x: number, y: number) => void
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });

  // Use linear HalfFloat render targets on WebGL2 when supported to eliminate
  // 8-bit shadow banding and double-gamma artifacts.
  const canHalfFloat =
    renderer.capabilities.isWebGL2 &&
    Boolean(
      renderer.extensions.get("EXT_color_buffer_float") ||
      renderer.extensions.get("EXT_color_buffer_half_float")
    );
  const rtType = canHalfFloat ? HalfFloatType : UnsignedByteType;
  const rtOpts = {
    type: rtType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  };

  const scene = new Scene();
  const terrainScene = new Scene();
  const skyScene = new Scene();
  const target = new WebGLRenderTarget(1, 1, rtOpts);
  const skyTarget = new WebGLRenderTarget(1, 1, {
    ...rtOpts,
    depthBuffer: false,
  });

  const camera = new PerspectiveCamera(config.fov, 1, 0.3, 160);

  const uniforms = {
    ...Object.fromEntries(
      Object.entries(config).map(([name, value]) => [name, { value }])
    ),
    sun: { value: sunDirection(config) },
    aspect: { value: 1 },
    clock: { value: 0 },
    daylight: { value: 0 },
    night: { value: 0 },
    warmth: { value: config.warmth },
    sunlight: { value: config.sunlight },
    ambient: { value: config.ambient },
    shadows: { value: config.shadows },
    contours: { value: config.contours },
    terrainLayer: { value: target.texture },
    skyLayer: { value: skyTarget.texture },
    glowCenter: { value: new Vector2(-0.22, 0.52) },
    pointer: { value: new Vector2(0.2, 0.0) },
    pointerActive: { value: 0 },
    linearFloat: { value: canHalfFloat ? 1 : 0 },
    skyShift: { value: new Vector2(0, 0) },
    seconds: { value: 0 },
    meteors: { value: 0 },
  };

  const material = new ShaderMaterial({
    uniforms,
    vertexShader: landVertex,
    fragmentShader: landFragment,
    side: DoubleSide,
  });
  const skyMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    depthWrite: false,
    depthTest: false,
  });
  const composite = new ShaderMaterial({
    uniforms,
    vertexShader: skyVertex,
    fragmentShader: compositeFragment,
    depthWrite: false,
    depthTest: false,
  });

  const quadGeometry = new PlaneGeometry(2, 2);
  const sky = new Mesh(quadGeometry, skyMaterial);
  const screen = new Mesh(quadGeometry, composite);
  sky.frustumCulled = false;
  screen.frustumCulled = false;
  sky.renderOrder = -1;
  skyScene.add(sky);
  scene.add(screen);

  const compact = canvas.clientWidth < 800;
  const { geometry: landGeometry, summit } = makeTerrain(config, compact);
  const land = new Mesh(landGeometry, material);
  terrainScene.add(land);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  let frame = 0;
  let previous = 0;
  let elapsed = 0;
  let reportAt = 0;
  let mean = 0;
  let samples = 0;
  let scale = config.resolution;
  let dirty = true;
  let terrainDirty = true;
  let skyDirty = true;
  let lost = false;

  let renderedTime = -1;
  let renderedDistance = getSettings().distance;
  let viewCurrent = getSettings().view ?? 0;
  const mountedAt = performance.now();
  let renderedContours = getSettings().contours ?? true;
  let skyRenderedAt = 0;

  // Smooth damped pointer parallax + interactive cartographic contour sheen.
  const pointerTarget = new Vector2(0.2, 0.0);
  const pointerCurrent = new Vector2(0.2, 0.0);
  let pointerEnergyTarget = 0;
  let pointerEnergy = 0;

  function placeCamera(
    aspect: number,
    distance: number,
    pose: CameraPose,
    parallax: boolean
  ) {
    const portrait = aspect < 1.05;
    camera.aspect = aspect;
    camera.fov = portrait ? 41 : config.fov;

    // On desktop, keep the dramatic hero massif right-of-center (~65% X) and
    // dark obsidian foreground slopes sweeping across the lower-left.
    // On portrait/mobile, shift cleanly onto the massif crest so it commands
    // the upper-middle frame above the dark lower text bed.
    const still = portrait || reduced.matches || !parallax;
    const baseX = portrait ? config.summit - 0.2 : 0.0;
    const parallaxX = still ? 0 : pointerCurrent.x * 0.42;
    const parallaxY = still ? 0 : pointerCurrent.y * 0.16;

    const camY = (portrait ? 5.0 : config.cameraHeight) + parallaxY + pose.y;
    const camZ = distance + (portrait ? 3.5 : 0) + pose.z;
    camera.position.set(baseX + parallaxX + pose.x, camY, camZ);

    const lookX = (portrait ? config.summit - 0.15 : 0.4) + pose.lookX;
    const lookY = (portrait ? 4.05 : 5.05) + pose.lookY;
    camera.lookAt(lookX, lookY, -16);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function probeHorizon(target: Vector2) {
    horizonProbe.set(0.4, 5.05, -150).project(camera);
    target.set(horizonProbe.x, horizonProbe.y);
  }

  const peak = new Vector3();
  const probeHero = new Vector2();
  const probeView = new Vector2();

  function positionCamera(aspect: number, distance: number) {
    const portrait = aspect < 1.05;
    const pose = poseAt(viewCurrent, portrait);
    placeCamera(aspect, distance, heroPose, false);
    probeHorizon(probeHero);
    placeCamera(aspect, distance, pose, false);
    probeHorizon(probeView);
    uniforms.skyShift.value.subVectors(probeView, probeHero);
    placeCamera(aspect, distance, pose, true);
    peak.copy(summit).project(camera);
    onSummit((peak.x + 1) / 2, (1 - peak.y) / 2);
  }

  function updateTime(time: number) {
    const afterMidnight = time > cycleMinutes / 2;
    const fromNoon = Math.min(time, cycleMinutes - time);
    const daylight = smooth(1 - fromNoon / (duskTime - 30));
    const night = smooth((fromNoon - duskTime) / 95);

    const elevation = blend(config.elevation, 58, daylight) - 10 * night;
    const azimuth =
      blend(config.azimuth, -18, daylight) * (afterMidnight ? -1 : 1);

    uniforms.sun.value.copy(sunDirection({ ...config, elevation, azimuth }));
    uniforms.daylight.value = daylight;
    uniforms.night.value = night;

    // Position the smoldering horizon glow behind the left-center mountain gap
    // at dusk, rising higher toward noon and dipping softly at blue hour.
    const duskGlowX = camera.aspect < 1.05 ? -0.18 : -0.24;
    uniforms.glowCenter.value.set(
      blend(afterMidnight ? -duskGlowX : duskGlowX, 0.0, daylight),
      blend(0.5, 0.88, daylight) - 0.12 * night
    );

    uniforms.warmth.value = blend(config.warmth, 0.08, daylight);
    uniforms.sunlight.value =
      blend(config.sunlight, 1.85, daylight) * (1 - night * 0.97);
    uniforms.ambient.value = blend(
      blend(config.ambient, 1.32, daylight),
      0.24,
      night
    );

    const sunsetShadow = afterMidnight
      ? 0.35
      : (1 - daylight) * (1 - night * 0.5);
    uniforms.shadows.value = config.shadows * sunsetShadow;
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    positionCamera(aspect, renderedDistance);
    uniforms.aspect.value = aspect;
    if (renderedTime >= 0) updateTime(renderedTime);

    renderer.setPixelRatio(
      Math.min(devicePixelRatio, compact ? 1.25 : 1.5) * scale
    );
    renderer.setSize(width, height, false);
    target.setSize(canvas.width, canvas.height);

    const skyWidth = Math.min(canvas.width, 960);
    skyTarget.setSize(
      skyWidth,
      Math.max(1, Math.min(720, Math.round(skyWidth / aspect)))
    );
    terrainDirty = true;
    skyDirty = true;
    dirty = true;
  }

  function draw() {
    if (terrainDirty) {
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(target);
      renderer.render(terrainScene, camera);
      terrainDirty = false;
    }
    if (skyDirty) {
      renderer.setRenderTarget(skyTarget);
      renderer.render(skyScene, camera);
      skyRenderedAt = elapsed;
      skyDirty = false;
    }
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!finePointer.matches || reduced.matches) return;
    const nx = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = -(event.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    pointerTarget.set(nx, ny);
    pointerEnergyTarget = 1;
  };

  const onPointerLeave = () => {
    pointerEnergyTarget = 0;
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerleave", onPointerLeave, { passive: true });

  function tick(now: number) {
    const initial = previous === 0;
    const delta = now - previous;
    const settings = getSettings();

    if (settings.time !== renderedTime) {
      renderedTime = settings.time;
      updateTime(renderedTime);
      terrainDirty = true;
      skyDirty = true;
      dirty = true;
    }
    if (settings.distance !== renderedDistance) {
      renderedDistance = settings.distance;
      positionCamera(camera.aspect, renderedDistance);
      terrainDirty = true;
      skyDirty = true;
      dirty = true;
    }
    const wantView = settings.holdView ? viewCurrent : (settings.view ?? 0);
    const viewGap = wantView - viewCurrent;
    const moving = Math.abs(viewGap) > 0.0005;
    const motionOff = settings.paused || reduced.matches || document.hidden;
    if (moving && (motionOff || now - mountedAt < 1200)) {
      // Direct entry, reduced motion and held scenes jump to the section view.
      viewCurrent = wantView;
      positionCamera(camera.aspect, renderedDistance);
      terrainDirty = true;
      skyDirty = true;
      dirty = true;
    }

    const wantContours = settings.contours ?? true;
    if (wantContours !== renderedContours) {
      renderedContours = wantContours;
      uniforms.contours.value = wantContours ? config.contours : 0;
      terrainDirty = true;
      dirty = true;
    }

    const reading = isReading();
    const gliding = Math.abs(wantView - viewCurrent) > 0.0005;
    const cadence = gliding ? 16 : reading ? 65 : compact ? 30 : 16;
    const active = !motionOff;
    const meteors = active && !compact ? 1 : 0;
    if (uniforms.meteors.value !== meteors) {
      uniforms.meteors.value = meteors;
      skyDirty = true;
      dirty = true;
    }

    if (active && (initial || delta >= cadence)) {
      previous = now;
      const dt = initial ? 0 : Math.min(delta, reading ? 100 : 55) / 1000;
      elapsed += dt;
      uniforms.clock.value = elapsed * config.cloudSpeed * 0.22;
      uniforms.seconds.value = elapsed;

      // Glide the camera toward the section's pose (about a second to settle).
      if (gliding) {
        const gap = wantView - viewCurrent;
        const step = gap * (1 - Math.exp(-3.4 * dt));
        viewCurrent =
          Math.abs(gap - step) < 0.002 ? wantView : viewCurrent + step;
        positionCamera(camera.aspect, renderedDistance);
        terrainDirty = true;
        skyDirty = true;
        dirty = true;
      }

      // Damped pointer smoothing for subtle parallax & contour sheen.
      if (!reading && finePointer.matches) {
        const lerpRate = 1 - Math.exp(-4.5 * dt);
        const dx = pointerTarget.x - pointerCurrent.x;
        const dy = pointerTarget.y - pointerCurrent.y;
        const de = pointerEnergyTarget - pointerEnergy;
        if (
          Math.abs(dx) > 0.0015 ||
          Math.abs(dy) > 0.0015 ||
          Math.abs(de) > 0.004
        ) {
          pointerCurrent.x += dx * lerpRate;
          pointerCurrent.y += dy * lerpRate;
          pointerEnergy += de * lerpRate;
          uniforms.pointer.value.copy(pointerCurrent);
          uniforms.pointerActive.value = pointerEnergy;
          positionCamera(camera.aspect, renderedDistance);
          terrainDirty = true;
          dirty = true;
        }
      }

      // Keep clouds, stars and ground mist drifting, slower while reading.
      if (elapsed - skyRenderedAt >= (reading ? 1 / 10 : 1 / 24)) {
        skyDirty = true;
        dirty = true;
      }

      if (!reading && !initial && delta < 500) {
        mean += delta;
        samples++;
      }
    } else if (!active) {
      previous = 0;
    }

    if (dirty && !document.hidden) {
      draw();
      dirty = false;
    }

    if (now - reportAt > 1500 && samples > 0) {
      const ms = mean / samples;
      if (
        samples > 5 &&
        ms > (compact ? 42 : 24) &&
        scale > config.resolution * 0.58
      ) {
        scale *= 0.85;
        resize();
      }
      reportAt = now;
      mean = 0;
      samples = 0;
    }

    frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  renderedTime = getSettings().time;
  updateTime(renderedTime);
  draw();

  const onContextLoss = (event: Event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
    onLoss();
  };
  const onContextRestore = () => {
    if (!lost) return;
    lost = false;
    dirty = true;
    terrainDirty = true;
    skyDirty = true;
    frame = requestAnimationFrame(tick);
  };

  canvas.addEventListener("webglcontextlost", onContextLoss);
  canvas.addEventListener("webglcontextrestored", onContextRestore);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("webglcontextlost", onContextLoss);
    canvas.removeEventListener("webglcontextrestored", onContextRestore);
    landGeometry.dispose();
    quadGeometry.dispose();
    material.dispose();
    skyMaterial.dispose();
    composite.dispose();
    skyTarget.dispose();
    target.dispose();
    renderer.dispose();
  };
}
