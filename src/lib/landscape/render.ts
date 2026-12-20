import {
  BackSide,
  DepthTexture,
  DoubleSide,
  FramebufferTexture,
  FrontSide,
  LessEqualCompare,
  LinearFilter,
  MathUtils,
  Matrix3,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  NearestFilter,
  DataTexture,
  RepeatWrapping,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { type LandscapeState, type Peak, legIndex, route } from "./config";
import { surveys } from "./regions";
import { flight, Glide, solarDirection, storyTime } from "./flight";
import {
  compositeFragment,
  landFragment,
  landVertex,
  screenVertex,
} from "./shaders";
import { type Terrain, texture } from "./terrain";

const smooth = MathUtils.smoothstep;

export function mountLandscape(
  canvas: HTMLCanvasElement,
  terrain: Terrain,
  state: LandscapeState,
  onTime: (time: number) => void,
  onRegion: (peak: Peak | null, failed?: Peak) => void,
  onSummit: (x: number, y: number) => void
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0, 0);
  // Opaque, depth-tested patches and a single composite quad. Three would
  // otherwise scan every new DEM for a sorting sphere on the first draw.
  renderer.sortObjects = false;
  const resources = new AbortController();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia("(hover: hover) and (pointer: fine)");
  const compact = () => canvas.clientWidth < 760 || !desktop.matches;
  const scene = new Scene();
  const screen = new Scene();
  const camera = new PerspectiveCamera(46, 1, 0.8, 60000);
  let animate = flight(terrain);
  const progress = new Glide(state.progress);
  const zoom = new Glide(state.distance);
  const pointer = new Vector2();
  const goal = new Vector2();
  const probe = new Vector3();
  const light = new OrthographicCamera(-14800, 14800, 6900, -6900, 1, 52000);
  const shadowSize = compact() ? 1024 : 2048;
  const shadowDepth = new DepthTexture(shadowSize, shadowSize);
  shadowDepth.compareFunction = LessEqualCompare;
  shadowDepth.minFilter = shadowDepth.magFilter = LinearFilter;
  const shadow = new WebGLRenderTarget(shadowSize, shadowSize, {
    depthTexture: shadowDepth,
  });
  const depthMat = new MeshDepthMaterial({
    side: DoubleSide,
    colorWrite: false,
  });
  const main = new WebGLRenderTarget(1, 1, { samples: compact() ? 0 : 2 });
  const reflection = new WebGLRenderTarget(1, 1);
  const [cols, rows, cell] = terrain.info.grid;
  let lake = terrain.info.lake;
  const neutral = new DataTexture(new Uint8Array([128, 128, 128, 212]), 1, 1);
  neutral.needsUpdate = true;
  const uniforms = {
    land: { value: main.texture },
    outgoing: { value: null as Texture | null },
    dissolve: { value: 1 },
    mirror: { value: reflection.texture },
    depths: { value: terrain.depth ?? null },
    shadowMap: { value: shadowDepth },
    shadowTexel: { value: 1 / shadowSize },
    lightMatrix: { value: new Matrix4() },
    span: { value: new Vector2(cols * cell, rows * cell) },
    lake: {
      value: lake
        ? new Vector4(lake.x, lake.level, lake.z, lake.size * lake.cell)
        : new Vector4(0, 0, 0, 0),
    },
    weather: { value: neutral as Texture },
    mapping: { value: neutral as Texture },
    drainage: { value: neutral as Texture },
    cliff: { value: neutral as Texture },
    scree: { value: neutral as Texture },
    snow: { value: neutral as Texture },
    galaxy: { value: null as Texture | null },
    stars: { value: null as Texture | null },
    sidereal: { value: new Vector3() },
    sun: { value: new Vector3() },
    solarColor: { value: new Vector3() },
    solarEnergy: { value: 0 },
    daylight: { value: 0 },
    darkness: { value: 0 },
    dawn: { value: 0 },
    seconds: { value: 0 },
    contours: { value: 0 },
    mapped: { value: false },
    detailed: { value: true },
    reflected: { value: false },
    basis: { value: new Matrix3() },
    eye: { value: camera.position },
    lens: { value: new Vector2() },
    pixel: { value: new Vector2() },
  };
  const landMat = new ShaderMaterial({
    uniforms,
    vertexShader: landVertex,
    fragmentShader: landFragment,
    side: FrontSide,
  });
  const mirrorMat = new ShaderMaterial({
    uniforms,
    vertexShader: landVertex,
    fragmentShader: landFragment,
    side: BackSide,
  });
  function createMeshes() {
    return terrain.parts.map((part) => {
      const mesh = new Mesh(part.fine, landMat);
      // These are whole landscapes. Computing per-vertex bounding spheres
      // just for culling on first draw stalls the page without saving work.
      mesh.frustumCulled = false;
      return mesh;
    });
  }
  let meshes = createMeshes();
  scene.add(...meshes);
  const output = new ShaderMaterial({
    uniforms,
    vertexShader: screenVertex,
    fragmentShader: compositeFragment,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), output);
  quad.frustumCulled = false;
  screen.add(quad);

  let dirty = true;
  let lost = false;
  let frame = 0,
    previous = 0,
    lastDraw = 0,
    lastReport = 0;
  let scale = 1;
  const solarOffset = new Glide(0);
  let reported = -1;
  let currentTime = -1,
    currentContours = false;
  let sampledTime = 0,
    samples = 0,
    fast = 0;
  const sunTarget = new Vector3(0, 6400, 0);

  // A cut crosses a veil of moving high cloud. Capture only the outgoing
  // frame. If the user reverses mid-dissolve it becomes the next source.
  let atlas = false;
  let cut: FramebufferTexture | undefined;
  let requested = terrain.peak;
  let failure: Peak | undefined;
  const cache = surveys(terrain, compact() ? 2 : 3, (map) =>
    renderer.initTexture(map)
  );
  function changeLocation(next: Terrain, inAtlas: boolean, still: boolean) {
    if (!still && lastDraw) {
      // Recompose before copying because the drawing buffer is transient.
      // Rendering this quad into a second target compiles a different output
      // color-space program synchronously on the first region change.
      const snapshot = new FramebufferTexture(main.width, main.height);
      snapshot.minFilter = snapshot.magFilter = LinearFilter;
      renderer.setRenderTarget(null);
      renderer.render(screen, camera);
      renderer.copyFramebufferToTexture(snapshot);
      cut?.dispose();
      cut = snapshot;
      uniforms.outgoing.value = cut;
      uniforms.dissolve.value = 0;
    }
    if (terrain !== next) {
      cache.activate(next.peak);
      scene.remove(...meshes);
      terrain = next;
      meshes = createMeshes();
      scene.add(...meshes);
      animate = flight(terrain);
      const [width, height, spacing] = terrain.info.grid;
      lake = terrain.info.lake;
      uniforms.span.value.set(width * spacing, height * spacing);
      uniforms.depths.value = terrain.depth ?? null;
      if (lake)
        uniforms.lake.value.set(
          lake.x,
          lake.level,
          lake.z,
          lake.size * lake.cell
        );
      else uniforms.lake.value.set(0, 0, 0, 0);
    }
    atlas = inAtlas;
    currentTime = -1;
    dirty = true;
    report();
  }

  function report() {
    canvas.dataset.region = terrain.peak.id;
    canvas.toggleAttribute("data-atlas", atlas);
    onRegion(terrain.peak, failure);
  }

  function travel(still: boolean) {
    const goal = state.atlas;
    const leg = legIndex(progress.value);
    const destination = legIndex(state.progress);
    const jumping =
      !still && !goal && Math.abs(state.progress - progress.value) > 0.87;
    const peak = goal?.peak ?? route[jumping ? destination : leg].peak;
    if (requested !== peak) {
      cache.retry(peak);
      requested = peak;
      if (failure) {
        failure = undefined;
        report();
      }
    }
    const entry = cache.prepare(peak);
    if (entry.failed && failure !== peak) {
      failure = peak;
      report();
    }
    // During long jumps, request the final stop early and let the clock
    // catch up before changing the camera. Skip any intervening locations.
    if (
      entry.terrain &&
      (!jumping || destination === leg) &&
      (entry.terrain !== terrain || Boolean(goal) !== atlas)
    ) {
      changeLocation(entry.terrain, Boolean(goal), still);
    }
    const map = cache.prepare(terrain.peak).mapping ?? neutral;
    if (uniforms.mapping.value !== map) {
      uniforms.mapping.value = map;
      uniforms.mapped.value = map !== neutral;
      dirty = true;
    }
    if (
      !goal &&
      !state.paused &&
      !entry.failed &&
      terrain.peak === peak &&
      !jumping &&
      state.manualTime === null
    ) {
      const next = route[leg + 1];
      if (destination !== leg) cache.prepare(route[destination].peak);
      else if (next && state.progress > next.start - 0.57)
        cache.prepare(next.peak);
      else if (leg > 0 && state.progress < route[leg].start + 0.31)
        cache.prepare(route[leg - 1].peak);
    }
  }

  let nightRequested = false;
  function loadMap(
    key:
      "galaxy" | "stars" | "drainage" | "cliff" | "scree" | "snow" | "weather",
    path: string
  ) {
    texture(path, resources.signal, {
      tile: key !== "galaxy" && key !== "stars",
      rasterize: key === "galaxy" && !compact(),
    })
      .then((map) => {
        if (resources.signal.aborted) return map.dispose();
        if (key === "galaxy" || key === "stars") map.wrapS = RepeatWrapping;
        if (key === "stars") {
          map.minFilter = map.magFilter = NearestFilter;
          map.generateMipmaps = false;
        }
        renderer.initTexture(map);
        uniforms[key].value = map;
        dirty = true;
      })
      .catch((error: unknown) => {
        if (!resources.signal.aborted)
          console.warn("Landscape map unavailable", path, error);
      });
  }
  loadMap("cliff", "/landscape/cliff_side.webp");
  loadMap("scree", "/landscape/aerial_rocks_04.webp");
  loadMap("drainage", "/landscape/drainage.webp");
  loadMap("snow", "/landscape/snow_02.webp");
  loadMap("weather", "/landscape/weather.webp");

  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const budget = compact() ? 800000 : 2600000;
    const density =
      Math.min(
        devicePixelRatio,
        compact() ? 1.45 : 1.5,
        Math.sqrt(budget / (w * h))
      ) * scale;
    const width = Math.round(w * density),
      height = Math.round(h * density);
    camera.aspect = w / h;
    renderer.setSize(width, height, false);
    uniforms.pixel.value.set(1 / width, 1 / height);
    main.setSize(width, height);
    const fraction = compact() ? 0.5 : 0.67;
    reflection.setSize(
      Math.max(1, Math.round(width * fraction)),
      Math.max(1, Math.round(height * fraction))
    );
    dirty = true;
  }

  function illuminate(time: number) {
    if (!nightRequested && (time > 970 || time < 383)) {
      loadMap("galaxy", "/landscape/galaxy.webp");
      loadMap("stars", "/landscape/stars.png");
      nightRequested = true;
    }
    const lat = MathUtils.degToRad(terrain.peak.latitude);
    uniforms.sidereal.value.set(
      Math.sin(lat),
      Math.cos(lat),
      (time / 720 + 0.17) * Math.PI
    );
    const sun = solarDirection(uniforms.sun.value, time, terrain.peak.latitude);
    const day = smooth(sun.y, 0.016, 0.4);
    const night = 1 - smooth(sun.y, -0.225, -0.004);
    const warm =
      smooth(sun.y, -0.103, 0.025) * (1 - smooth(sun.y, 0.055, 0.38));
    uniforms.daylight.value = day;
    uniforms.darkness.value = night;
    uniforms.dawn.value = warm;
    uniforms.solarEnergy.value =
      smooth(sun.y, -0.029, 0.043) * (3.18 - day * 2.05);
    uniforms.solarColor.value.set(1, 0.586 + 0.365 * day, 0.238 + 0.63 * day);
    light.top = Math.max(6600, Math.abs(sun.y) * 13300 + 2400);
    light.bottom = -light.top;
    light.updateProjectionMatrix();
    light.position.copy(sunTarget).addScaledVector(sun, 26000);
    light.lookAt(sunTarget);
    light.updateMatrixWorld();
    uniforms.lightMatrix.value.multiplyMatrices(
      light.projectionMatrix,
      light.matrixWorldInverse
    );
    scene.overrideMaterial = depthMat;
    meshes.forEach((mesh, i) => {
      mesh.geometry = terrain.parts[i].coarse;
    });
    renderer.setRenderTarget(shadow);
    renderer.render(scene, light);
    scene.overrideMaterial = null;
    currentTime = time;
    state.displayedTime = time;
  }

  function renderLand(fastFlight: boolean) {
    animate(camera, progress.value, atlas ? 1 : zoom.value, pointer, atlas);
    const half = Math.tan(MathUtils.degToRad(camera.fov * 0.5));
    uniforms.basis.value.setFromMatrix4(camera.matrixWorld);
    uniforms.lens.value.set(half * camera.aspect, half);
    probe.copy(terrain.focus).project(camera);
    onSummit(0.5 + probe.x * 0.5, 0.5 - probe.y * 0.5);
    currentContours = state.contours;
    uniforms.contours.value = currentContours ? 0.27 : 0;
    const detailed = !fastFlight && scale > 0.73 && !compact();
    uniforms.reflected.value = false;
    uniforms.detailed.value = detailed;
    meshes.forEach((mesh, i) => {
      mesh.material = landMat;
      mesh.geometry =
        detailed || (i > 0 && !fastFlight)
          ? terrain.parts[i].fine
          : terrain.parts[i].coarse;
    });
    renderer.setRenderTarget(main);
    renderer.render(scene, camera);
    if (lake) {
      uniforms.reflected.value = true;
      uniforms.detailed.value = false;
      meshes.forEach((mesh, i) => {
        mesh.material = mirrorMat;
        mesh.geometry = terrain.parts[i].coarse;
      });
      renderer.setRenderTarget(reflection);
      renderer.render(scene, camera);
      uniforms.reflected.value = false;
      uniforms.detailed.value = detailed;
    }
    dirty = false;
  }

  function quality(delta: number) {
    if (!delta || delta > 0.15) return;
    sampledTime += delta;
    samples++;
    if (sampledTime < 1.25) return;
    const mean = sampledTime / samples;
    if (samples > 6 && mean > (compact() ? 0.042 : 0.024) && scale > 0.6) {
      fast = 0;
      scale = Math.max(0.6, scale * 0.84);
      resize();
    } else if (mean < 0.018 && scale < 1) {
      if (++fast >= 4) {
        fast = 0;
        scale = Math.min(1, scale + 0.1);
        resize();
      }
    } else fast = 0;
    sampledTime = samples = 0;
  }

  let fastFlight = false;
  let lastTarget = state.progress;
  let passingUntil = 0;
  function tick(now: number) {
    const delta = previous ? (now - previous) / 1000 : 0;
    const dt = Math.min(0.065, delta);
    previous = now;
    const still = reduced.matches || state.paused;
    const held =
      Boolean(state.atlas) || state.manualTime !== null || state.paused;
    const before = progress.value;
    const beforeZoom = zoom.value;
    if (!held) {
      if (reduced.matches) progress.set(state.progress);
      else {
        const distance = Math.abs(state.progress - progress.value);
        progress.advance(
          state.progress,
          dt,
          11.5 / Math.max(1, Math.sqrt(distance * 1.55))
        );
      }
    }
    if (still) zoom.set(state.distance);
    else zoom.advance(state.distance, dt, 14);
    if (
      !still &&
      desktop.matches &&
      pointer.distanceToSquared(goal) > 0.00001
    ) {
      pointer.lerp(goal, 1 - Math.exp(-4 * dt));
      dirty = true;
    }
    // A wheel fling can cross several valleys before the damped camera
    // arrives. Let the camera and sun advance, but avoid decoding and
    // uploading a survey for every fleeting scroll target.
    if (
      !held &&
      !still &&
      dt &&
      Math.abs(state.progress - lastTarget) > 2.5 * dt
    )
      passingUntil = now + 90;
    lastTarget = state.progress;
    if (held || still || atlas || now >= passingUntil) travel(still);
    const baseTime = storyTime(progress.value);
    if (state.manualTime !== null) solarOffset.set(state.manualTime - baseTime);
    else if (still) solarOffset.set(0);
    else solarOffset.advance(0, dt, 9);
    const time = atlas
      ? state.atlas?.peak === terrain.peak
        ? state.atlas.time
        : currentTime
      : baseTime + solarOffset.value;
    const blending = Boolean(cut);
    if (cut) {
      uniforms.dissolve.value = still
        ? 1
        : Math.min(1, uniforms.dissolve.value + dt / (atlas ? 0.68 : 1.16));
      if (uniforms.dissolve.value === 1) {
        cut.dispose();
        cut = undefined;
        uniforms.outgoing.value = null;
      }
    }
    const moving = before !== progress.value || zoom.value !== beforeZoom;
    const needsLight = Math.abs(time - currentTime) > 0.005;
    // Only simplify geometry during quick travel behind the reading scrim.
    // Hysteresis avoids switching detail repeatedly as scrolling eases out.
    const rapid =
      !held &&
      !still &&
      state.reading &&
      Math.abs(progress.speed) > (fastFlight ? 0.65 : 1.6);
    dirty ||=
      moving ||
      needsLight ||
      currentContours !== state.contours ||
      rapid !== fastFlight;
    fastFlight = rapid;
    if (
      dirty ||
      blending ||
      (!still &&
        now - lastDraw >= (state.reading && !atlas ? 60 : compact() ? 30 : 0))
    ) {
      if (!still)
        uniforms.seconds.value += Math.min(0.1, (now - lastDraw) / 1000);
      if (needsLight || lastDraw === 0) illuminate(time);
      if (dirty) renderLand(fastFlight);
      renderer.setRenderTarget(null);
      renderer.render(screen, camera);
      lastDraw = now;
      if (
        reported !== Math.round(time) &&
        (still || !moving || now - lastReport >= 80)
      ) {
        reported = Math.round(time);
        lastReport = now;
        onTime(reported);
      }
      if (!canvas.hasAttribute("data-ready")) {
        report();
        delete canvas.dataset.fallback;
        canvas.dataset.ready = "";
      }
    }
    if (moving && !still) quality(delta);
    frame = requestAnimationFrame(tick);
  }
  const pointerMove = (event: PointerEvent) => {
    if (desktop.matches && !reduced.matches && (!state.reading || state.atlas))
      goal.set(
        (event.clientX / innerWidth) * 2 - 1,
        1 - (event.clientY / innerHeight) * 2
      );
  };
  const pointerLeave = () => goal.set(0, 0);
  function schedule() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (!document.hidden && !lost) frame = requestAnimationFrame(tick);
  }
  function lose(event: Event) {
    event.preventDefault();
    lost = true;
    onRegion(null);
    schedule();
    delete canvas.dataset.ready;
    canvas.dataset.fallback = "";
  }
  function restore() {
    lost = false;
    uniforms.dissolve.value = 1;
    dirty = true;
    currentTime = -1;
    schedule();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  window.addEventListener("pointermove", pointerMove, { passive: true });
  document.addEventListener("pointerleave", pointerLeave);
  document.addEventListener("visibilitychange", schedule);
  canvas.addEventListener("webglcontextlost", lose);
  canvas.addEventListener("webglcontextrestored", restore);
  schedule();

  return () => {
    resources.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("pointermove", pointerMove);
    document.removeEventListener("pointerleave", pointerLeave);
    document.removeEventListener("visibilitychange", schedule);
    canvas.removeEventListener("webglcontextlost", lose);
    canvas.removeEventListener("webglcontextrestored", restore);
    for (const map of [
      uniforms.cliff,
      uniforms.scree,
      uniforms.snow,
      uniforms.weather,
      uniforms.drainage,
      uniforms.galaxy,
      uniforms.stars,
    ])
      if (map.value !== neutral) map.value?.dispose();
    neutral.dispose();
    cache.dispose();
    cut?.dispose();
    main.dispose();
    reflection.dispose();
    shadow.dispose();
    quad.geometry.dispose();
    landMat.dispose();
    mirrorMat.dispose();
    output.dispose();
    depthMat.dispose();
    renderer.dispose();
  };
}
