import {
  CatmullRomCurve3,
  Euler,
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Vector2,
  Vector3,
} from "three";
import { chapters, route } from "./config";
import type { Terrain } from "./terrain";

const radians = Math.PI / 180;

// Exact solution of a critically damped spring for a piecewise constant goal.
// Keep velocity on a reversal. Limit catch-up after a tab or system suspension.
export class Glide {
  speed = 0;
  value: number;

  constructor(value: number) {
    this.value = value;
  }

  set(goal: number) {
    this.value = goal;
    this.speed = 0;
  }

  advance(goal: number, seconds: number, rate = 10) {
    const offset = this.value - goal;
    const factor = Math.exp(-rate * seconds);
    const integral = (this.speed + rate * offset) * seconds;
    this.value = goal + (offset + integral) * factor;
    this.speed = (this.speed - rate * integral) * factor;
    if (Math.abs(this.value - goal) < 0.000035 && Math.abs(this.speed) < 0.0002)
      this.set(goal);
  }
}

export function storyTime(progress: number) {
  const i = Math.max(0, Math.min(chapters.length - 2, Math.floor(progress)));
  const a = chapters[i].time;
  const b = chapters[i + 1].time;
  const t = MathUtils.clamp(progress - i, 0, 1);
  const dt = b - a;
  const left = a - (chapters[i - 1]?.time ?? 2 * a - b);
  const right = (chapters[i + 2]?.time ?? 2 * b - a) - b;
  // Harmonic tangents keep the solar clock monotonic through short chapters.
  const m = (2 * left * dt) / (left + dt);
  const n = (2 * dt * right) / (dt + right);
  return (
    a + t * (m + t * (3 * (b - a) - 2 * m - n + t * (2 * (a - b) + m + n)))
  );
}

export function solarDirection(out: Vector3, time: number, latitude: number) {
  // Fixed autumn declination. The clock is local apparent solar time.
  const dec = -12 * radians;
  const hour = (time / 4 - 180) * radians;
  const lat = latitude * radians;
  const transit = Math.cos(hour) * Math.cos(dec);
  return out.set(
    -Math.sin(hour) * Math.cos(dec),
    Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * transit,
    Math.sin(lat) * transit - Math.cos(lat) * Math.sin(dec)
  );
}

function path(points: number[][]) {
  return new CatmullRomCurve3(
    points.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    "catmullrom",
    0.5
  );
}

export function flight(terrain: Terrain) {
  const { origin, focus, peak } = terrain;
  // Offsets in local metres. Unrelated terrain never shares a spline.
  const [, , , pitch, fov] = peak.camera;
  const lake = Boolean(terrain.info.lake);
  const leg = route.findIndex((stop) => stop.peak === peak);
  const startAt = route[leg]?.start ?? 0;
  const span = (route[leg + 1]?.start ?? 1) - startAt;
  const forward = focus.clone().sub(origin);
  forward.y = 0;
  forward.normalize();
  const across = new Vector3(-forward.z, 0, forward.x);
  const dolly = (east: number, up: number, ahead: number) => [
    across.x * east + forward.x * ahead,
    up,
    across.z * east + forward.z * ahead,
  ];

  const positions = lake
    ? path([
        [0, 0, 0],
        [12, 43, -75],
        [-35, 340, -405],
        [-480, 930, -1340],
        [-820, 1210, -1900],
        [-460, 750, -1420],
        [0, 0, 0],
      ])
    : path([
        dolly(0, 0, 0),
        dolly(96, 56, 87),
        dolly(207, 182, 330),
        dolly(257, 339, 590),
        dolly(230, 414, 704),
      ]);
  // Pitch, vertical field of view, desired summit offset from centre.
  const offset = peak.id === "everest" ? 0.4 : 0.18;
  const optics = lake
    ? path([
        [pitch, fov, 0.32],
        [4.3, 44, 0.38],
        [5, 42, 0.41],
        [3, 45, 0.23],
        [2, 49, 0.06],
        [10, 53, 0.09],
        [18, 62, 0.34],
      ])
    : path([
        [pitch, fov, offset],
        [pitch - 0.4, fov - 0.9, offset + 0.032],
        [pitch - 1.5, fov - 2.4, offset + 0.072],
        [pitch - 1.8, fov - 3.6, offset + 0.06],
        [pitch + 0.65, fov - 3.8, offset + 0.026],
      ]);
  const p = new Vector3(),
    lens = new Vector3();
  const rotation = new Euler(0, 0, 0, "YXZ");
  const start = new Quaternion(),
    end = new Quaternion();

  function orientation(
    t: number,
    aspect: number,
    target: Quaternion,
    atlas: boolean
  ) {
    positions.getPoint(t, p).add(origin);
    optics.getPoint(t, lens);
    const bearing = Math.atan2(p.x - focus.x, p.z - focus.z);
    const offset = Math.atan(
      Math.tan(lens.y * radians * 0.5) *
        Math.min(aspect, 2) *
        (atlas ? 0 : lens.z)
    );
    rotation.set(lens.x * radians, bearing + offset, 0);
    target.setFromEuler(rotation);
  }

  return (
    camera: PerspectiveCamera,
    progress: number,
    zoom: number,
    pointer: Vector2,
    atlas: boolean
  ) => {
    const position = lake
      ? progress / (chapters.length - 1)
      : (progress - startAt) / span;
    const t = atlas ? 0 : MathUtils.clamp(position, 0, 1);
    const segment = Math.min(95, Math.floor(t * 96));
    const aspect = camera.aspect;
    orientation(segment / 96, aspect, start, atlas);
    orientation((segment + 1) / 96, aspect, end, atlas);
    camera.quaternion.slerpQuaternions(start, end, t * 96 - segment);
    positions.getPoint(t, camera.position).add(origin);
    camera.position.addScaledVector(across, pointer.x * (lake ? 0.85 : 10));
    if (lake) camera.position.y = Math.max(origin.y, camera.position.y);
    camera.position.y += pointer.y * 0.22;
    optics.getPoint(t, lens);
    camera.fov = lens.y * zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
}
