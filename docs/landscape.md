# The Eight Thousanders — Between Earth and Sky

The portfolio follows the light from the upper Gokyo basin to Everest, Annapurna and K2, then returns to Gokyo at night. The atlas offers fourteen individual camera compositions. Use the summit indicator, the arrow keys and the time slider to explore. Escape returns to the same point in the portfolio.

## How the scene works

The earlier landscape used a sculpted grid and generic surface noise. Repeated relief, uniform snow, limited terrain occlusion and independent section motion made the scale hard to read. The new renderer uses a separate projected elevation grid for each view. Satellite observations guide snow coverage. The lake and surrounding rock share the same terrain coordinates.

- `src/lib/landscape/config.ts` maps measured section positions to continuous progress with matching tangents. `flight.ts` uses a critically damped spring in elapsed seconds, Catmull–Rom paths and quaternion interpolation. Reversing scroll retains velocity. The site keeps its existing scrolling behavior. Adding a second scrub controller would introduce another source of lag.
- `regions.ts` preloads neighboring terrain, retains the active grid and cancels obsolete requests. A brief atmospheric dissolve separates locations. The renderer never interpolates the geography of unrelated regions.
- `terrain.ts` builds indexed levels of detail and stitches the higher-resolution lake and near-bank grids to the parent mesh. `shaders.ts` combines triplanar rock and snow scans with drainage, slope, curvature, exposure and ambient occlusion. Shadow depth, sky scattering, mist, water and terrain use a shared solar direction. The clock uses local solar minutes and a fixed autumn declination of −12°. It is an artistic sequence, independent of the visitor's timezone.
- `render.ts` caches terrain and planar reflections, varies drawing resolution with frame cost and applies Fresnel reflection, small ripples and depth tint in the composite. Night maps load separately. The fallback uses skyline profiles derived from the same terrain. Reduced motion limits camera movement.
- The [Three.js WebGPU migration guide](https://threejs.org/manual/pages/webgpurenderer) requires rewriting ShaderMaterial passes in TSL. A prototype with node terrain, reflected water and SkyMesh measured median frame intervals around 16.7 ms on both WebGPU and the WebGL backend at the display refresh limit. Testing [pmndrs Sky](https://github.com/pmndrs/sky) 0.6.0 with Three r187 also produced a texture read/write validation error on the test adapter. This build keeps one WebGL2/GLSL renderer. The prototype and its dependencies are outside the app.

## Rebuilding assets

The committed output works without geospatial services. To regenerate it, use Python 3.12 from the repository root. The first run needs internet access and caches source blocks under `~/.cache/eight-thousanders`. Change the cache with `--cache PATH`.

```sh
python -m venv .venv
# PowerShell uses .\.venv\Scripts\Activate.ps1
# POSIX shells use source .venv/bin/activate
python -m pip install -r scripts/landscape/requirements.txt
python scripts/landscape/build.py --materials
```

Use `python scripts/landscape/build.py gokyo` for a single crop. Omit `--materials` to reuse shared scans and astronomical maps. Review the reported summit positions, masks and skyline profiles after changing a crop. Run `npm run ci` after regenerating.

[The registry](../src/content/mountains.json) records coordinates in latitude/longitude order, published heights in metres, the projection center, grid segments and spacing, Sentinel scene, terrain identifier and preferred solar time. Each camera specifies latitude, longitude, altitude in metres, pitch and vertical field of view in degrees.

The bake mosaics one-arcsecond DEM samples before projecting to local azimuthal equidistant grids. It fills small gaps and rejects substantial missing coverage. The gzip-compressed `.dem` consists of `DEM1`, a little-endian 32-bit JSON byte count, UTF-8 metadata and row-differenced unsigned 16-bit heights. Main and lake grids use quarter metres. The shoreline uses 1/512 metre steps relative to lake level minus 64 metres. Serve these files as opaque bytes, without adding a gzip content-encoding header for the inner compression. Per-region WebP masks and shared textures live alongside them in `public/landscape/`.

The Gokyo DEM and mask total about 2.17 MB. Shared surface and weather maps add about 0.98 MB. The deferred sky maps total 1.14 MB. Source photographs used for art direction are not shipped.

## Accuracy and performance

A radar surface model can miss steep summits. For example, Cho Oyu samples at about 8,152 m against a published 8,188 m. The atlas uses published elevations. The mesh preserves these sampling differences. Small-scale channel displacement is bounded, and the satellite-derived shoreline, snow cover, underwater depths and individual stones are approximations. These views are unsuitable for navigation.

The desktop check uses Chromium, Intel Iris Xe through ANGLE/D3D11, a 1440 × 900 viewport at device scale 1 and a local production build. The 8.8-viewport scroll over 80 animation frames took 2.80 seconds in the original atlas build (9277379) and 1.38–1.40 seconds in three subsequent runs. The 95th percentile frame interval fell from 83.3 ms to 16.9–33.1 ms. Median GPU time during the fast scroll fell from 12.94 ms to 6.57–7.34 ms across the three runs. Forward travel over 1.7 viewport heights in 150 frames and reversal in 105 frames both held a 16.7 ms median. The longest single frame in the three final fast passes was 84 ms. These are measurements on one laptop, and network, GPU and cache state can still affect individual frames.

The renderer copies the composited framebuffer for location dissolves, avoiding compilation of another output shader on the first crossing. Fast travel under the reading overlay temporarily uses coarse geometry. A short delay prevents the renderer from loading every region during a fling. The project previews, interest cards, portraits and contribution animations start once their section stays in view long enough to read. Night lighting retains the full-resolution sky and stages it in a desktop offscreen canvas before upload.

To repeat the frame timing and reverse-navigation checks, run `npm run build` and `npm start`. In a second terminal install the optional browser test tools and run the check. GPU times above were measured separately with `EXT_disjoint_timer_query_webgl2`. The script reports browser frame intervals and accepts `--screenshots PATH` for visual checks.

```sh
python -m pip install playwright
python -m playwright install chromium
python scripts/landscape/desktop.py
```

For regression checks, compare dawn and night in portrait and landscape, scroll in both directions, jump through the navigation, visit each atlas view, change its time and close it. Verify the underlying scroll position and keyboard focus. Repeat with reduced motion and with WebGL disabled.

## Sources and credits

- [Copernicus GLO-30](https://registry.opendata.aws/copernicus-dem/) terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/) masks contain modified Copernicus Sentinel data 2024. See [Copernicus terms](https://dataspace.copernicus.eu/terms-and-conditions).
- Poly Haven [Cliff Side](https://polyhaven.com/a/cliff_side), [Aerial Rocks 04](https://polyhaven.com/a/aerial_rocks_04), [Rock Face](https://polyhaven.com/a/rock_face) and [Snow 02](https://polyhaven.com/a/snow_02) scans are [CC0](https://polyhaven.com/license).
- [Deep Star Maps 2020](https://science.nasa.gov/svs/deep-star-maps-2020/) by Ernie Wright, NASA/Goddard Space Flight Center Scientific Visualization Studio. Gaia DR2, ESA/Gaia/DPAC. Adapted for sky radiance and star sampling under [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/).
- The traditional set follows the [UIAA position](https://www.theuiaa.org/uiaa-position-on-8000m-peaks/). [8000ers](https://www.8000ers.com/cms/de/8000ers-mainmenu-205.html) and the [summit list](https://en.wikipedia.org/wiki/List_of_highest_mountains_on_Earth) give geographic references. Published survey values vary by source.
