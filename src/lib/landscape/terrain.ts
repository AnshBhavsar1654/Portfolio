import {
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RedFormat,
  RepeatWrapping,
  Texture,
  Vector3,
} from "three";
import { type Peak, terrainPath } from "./config";

type Patch = {
  x: number;
  z: number;
  size: number;
  cell: number;
};

type Registration = {
  grid: [number, number, number];
  camera: [number, number];
  focus: [number, number, number];
  lake?: Patch & { level: number };
  shore?: Patch;
};

async function request(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  return response;
}

export async function texture(
  path: string,
  signal: AbortSignal,
  { tile = false, rasterize = false } = {}
) {
  const response = await request(path, signal);
  let bitmap = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
  if (signal.aborted) {
    bitmap.close();
    signal.throwIfAborted();
  }
  // Chromium can defer decoding the large WebP until texSubImage2D, blocking
  // the first dusk frame. Stage the opaque sky at native size in CPU memory.
  // Never do this for packed data maps, where premultiplication loses data.
  if (rasterize && typeof OffscreenCanvas !== "undefined") {
    const stage = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = stage.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(bitmap, 0, 0);
      const pixels = stage.transferToImageBitmap();
      bitmap.close();
      bitmap = pixels;
    }
  }
  const map = new Texture(bitmap);
  map.flipY = false;
  map.wrapS = map.wrapT = tile ? RepeatWrapping : ClampToEdgeWrapping;
  map.needsUpdate = true;
  map.addEventListener("dispose", () => bitmap.close());
  return map;
}

function readGrid(
  view: DataView,
  offset: number,
  width: number,
  height: number,
  scale = 0.25,
  base = 0
) {
  const values = new Float32Array(width * height);
  for (let row = 0; row < height; row++) {
    let elevation = 0;
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      elevation = (elevation + view.getUint16(offset + 2 * i, true)) & 65535;
      values[i] = base + elevation * scale;
    }
  }
  return values;
}

// Give native scroll and input a turn while a new survey is being decoded.
// No worker bundle, duplicated GPU attributes, or main-thread decompression.
async function yieldToPage(signal: AbortSignal) {
  const task = (globalThis as { scheduler?: { yield(): Promise<void> } })
    .scheduler;
  if (task) await task.yield();
  else await new Promise<void>((resolve) => setTimeout(resolve, 0));
  signal.throwIfAborted();
}

// Both index buffers share a single set of attributes. Keep even the coarse
// grid's normals at the native DEM spacing so the geological lighting persists.
async function mesh(
  signal: AbortSignal,
  values: Float32Array,
  cols: number,
  rows: number,
  cell: number,
  originX: number,
  originZ: number,
  inset?: Patch
) {
  const stride = cols + 1;
  const positions = new Float32Array(values.length * 3);
  const normals = new Int8Array(values.length * 3);
  const curvature = new Int8Array(values.length);
  for (let row = 0; row <= rows; row++) {
    if (row && row % 128 === 0) await yieldToPage(signal);
    for (let col = 0; col <= cols; col++) {
      const i = row * stride + col;
      const j = i * 3;
      positions[j] = originX + (col - cols / 2) * cell;
      positions[j + 1] = values[i];
      positions[j + 2] = originZ + (row - rows / 2) * cell;
      const left = values[i - Number(col > 0)];
      const right = values[i + Number(col < cols)];
      const back = values[i - (row > 0 ? stride : 0)];
      const front = values[i + (row < rows ? stride : 0)];
      const scale =
        127 /
        Math.sqrt((left - right) ** 2 + (back - front) ** 2 + (2 * cell) ** 2);
      normals[j] = (left - right) * scale;
      normals[j + 1] = 2 * cell * scale;
      normals[j + 2] = (back - front) * scale;
      const ridge = (4 * values[i] - left - right - back - front) / cell;
      curvature[i] = 127 * Math.max(-1, Math.min(1, ridge));
    }
  }

  const position = new BufferAttribute(positions, 3);
  const normal = new BufferAttribute(normals, 3, true);
  const bend = new BufferAttribute(curvature, 1, true);

  async function lod(step: number) {
    const indices = new Uint32Array((cols * rows * 6) / (step * step));
    let count = 0;
    const half = inset ? ((inset.size - 1) * inset.cell) / 2 : 0;
    for (let row = 0; row < rows; row += step) {
      if (row % (step * 192) === 0) await yieldToPage(signal);
      for (let col = 0; col < cols; col += step) {
        const a = row * stride + col;
        const b = a + step * stride;
        if (
          inset &&
          Math.abs(positions[a * 3] + (cell * step) / 2 - inset.x) < half &&
          Math.abs(positions[a * 3 + 2] + (cell * step) / 2 - inset.z) < half
        )
          continue;
        indices[count++] = a;
        indices[count++] = b;
        indices[count++] = a + step;
        indices[count++] = b;
        indices[count++] = b + step;
        indices[count++] = a + step;
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("curvature", bend);
    geometry.setIndex(new BufferAttribute(indices.subarray(0, count), 1));
    return geometry;
  }
  return { fine: await lod(1), coarse: await lod(2) };
}

// Inset boundaries lie on even-numbered rows of the parent. Match both
// grids to the same linear segments, including the parent's odd fine vertices.
function stitch(
  child: Float32Array,
  patch: Patch,
  parent: Float32Array,
  cols: number,
  rows: number,
  cell: number,
  originX = 0,
  originZ = 0
) {
  const end = patch.size - 1;
  const x0 = (patch.x - originX - (end * patch.cell) / 2) / cell + cols / 2;
  const z0 = (patch.z - originZ - (end * patch.cell) / 2) / cell + rows / 2;
  const ratio = cell / patch.cell;
  const stride = cols + 1;
  function edge(i: number, j: number, along: number) {
    const x = x0 + i / ratio;
    const z = z0 + j / ratio;
    const a = 2 * (Math.floor(z / 2) * stride + Math.floor(x / 2));
    const blend = ((along === 1 ? x : z) % 2) * 0.5;
    const y = parent[a] + blend * (parent[a + along * 2] - parent[a]);
    child[j * patch.size + i] = y;
    if (blend === 0.5) parent[a + along] = y;
  }
  for (let i = 0; i <= end; i++) {
    edge(i, 0, 1);
    edge(i, end, 1);
    edge(0, i, stride);
    edge(end, i, stride);
  }
}

export async function loadTerrain(peak: Peak, signal: AbortSignal) {
  const response = await request(terrainPath(peak, "dem"), signal);
  if (!response.body) throw new Error("Missing terrain body");
  const unpacked = response.body.pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(unpacked).arrayBuffer();
  signal.throwIfAborted();
  const view = new DataView(buffer);
  const size = view.getUint32(4, true);
  if (view.getUint32(0) !== 0x44454d31 || size > 4096)
    throw new Error("Invalid terrain header");
  const info: Registration = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 8, size))
  );
  const [cols, rows, cell] = info.grid;
  const { lake, shore } = info;
  const offset = size + 8 + (cols + 1) * (rows + 1) * 2;
  const shoreOffset = offset + (lake?.size ?? 0) ** 2 * 2;
  if (
    peak.grid.some((value, i) => value !== info.grid[i]) ||
    shoreOffset + (shore?.size ?? 0) ** 2 * 2 !== buffer.byteLength
  )
    throw new Error("Incomplete terrain data");

  const heights = readGrid(view, size + 8, cols + 1, rows + 1);
  const parts: Awaited<ReturnType<typeof mesh>>[] = [];
  let depth: DataTexture | undefined;
  if (lake) {
    const n = lake.size;
    const inset = readGrid(view, offset, n, n);
    stitch(inset, lake, heights, cols, rows, cell);
    if (shore) {
      const bank = readGrid(
        view,
        shoreOffset,
        shore.size,
        shore.size,
        1 / 512,
        lake.level - 64
      );
      stitch(bank, shore, inset, n - 1, n - 1, lake.cell, lake.x, lake.z);
      parts.push(
        await mesh(
          signal,
          bank,
          shore.size - 1,
          shore.size - 1,
          shore.cell,
          shore.x,
          shore.z
        )
      );
    }
    parts.unshift(
      await mesh(signal, inset, n - 1, n - 1, lake.cell, lake.x, lake.z, shore)
    );
    const bathymetry = Uint8Array.from(inset, (y) =>
      Math.min(255, 10 * Math.max(0, lake.level - y))
    );
    depth = new DataTexture(bathymetry, n, n, RedFormat);
    depth.minFilter = depth.magFilter = LinearFilter;
    depth.needsUpdate = true;
  }
  parts.unshift(await mesh(signal, heights, cols, rows, cell, 0, 0, lake));
  return {
    peak,
    info,
    parts,
    depth,
    focus: new Vector3(...info.focus),
    origin: new Vector3(info.camera[0], peak.camera[2], info.camera[1]),
    dispose() {
      for (const part of parts) {
        part.fine.dispose();
        part.coarse.dispose();
      }
      depth?.dispose();
    },
  };
}

export type Terrain = Awaited<ReturnType<typeof loadTerrain>>;
