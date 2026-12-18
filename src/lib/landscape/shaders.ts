// Metre coordinates throughout. X east, Y up (orthometric), Z south.
// All light transport is linear. Only cached radiance and output are encoded.
const light = /* glsl */ `
  uniform vec3 sun;
  uniform vec3 solarColor;
  uniform float solarEnergy;
  uniform float daylight;
  uniform float darkness;
  uniform float dawn;
  uniform float seconds;
  uniform sampler2D weather;

  float saturate1(float x) { return clamp(x, 0., 1.); }
  // Soft shoulder preserves the hue of sunlit snow up to the white point.
  vec3 photograph(vec3 value) {
    value = max(vec3(0.), value - .0014);
    float peak = max(max(value.r, value.g), value.b);
    float surplus = max(0., peak - .63);
    float shoulder = .63 + .37 * surplus / (.37 + surplus);
    value *= min(1., shoulder / max(.0001, peak));
    value = mix(value, vec3(shoulder), .42 * surplus / (surplus + 1.8));
    return pow(value, vec3(.45455));
  }

  float phaseMie(float mu) {
    const float g = .76;
    return (1. - g*g) / pow(max(.02, 1. + g*g - 2.*g*mu), 1.5);
  }
  vec3 haze(float mu) {
    vec3 sky = mix(vec3(.065,.137,.245), vec3(.38,.53,.71), daylight);
    sky = mix(sky, vec3(.018,.032,.059), darkness);
    return sky + (.076 + .052 * phaseMie(mu)) * solarColor * dawn;
  }
`;

export const landVertex = /* glsl */ `
  attribute float curvature;
  uniform bool reflected;
  uniform vec4 lake;
  varying vec3 point;
  varying vec3 surfaceNormal;
  varying float bend;
  void main() {
    point = position;
    surfaceNormal = normal;
    bend = curvature;
    vec3 p = point;
    if (reflected) p.y = 2. * lake.y - p.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

export const landFragment = /* glsl */ `
  ${light}
  varying vec3 point;
  varying vec3 surfaceNormal;
  varying float bend;

  uniform bool reflected;
  uniform bool mapped;
  uniform bool detailed;
  uniform float contours;
  uniform vec2 span;
  uniform vec4 lake;
  uniform sampler2D mapping;
  uniform sampler2D cliff;
  uniform sampler2D scree;
  uniform sampler2D snow;
  uniform sampler2D drainage;
  uniform mat4 lightMatrix;
  uniform highp sampler2DShadow shadowMap;
  uniform float shadowTexel;

  vec4 triplanar(sampler2D tex, vec3 p, vec3 weights, out vec3 slope) {
    float bias = detailed ? -.68 : -.17;
    vec4 east = texture2D(tex, p.zy, bias);
    vec4 up = texture2D(tex, p.xz, bias);
    vec4 south = texture2D(tex, p.xy, bias);
    slope = vec3(0., east.g - .5, east.r - .5) * weights.x +
            vec3(up.r - .5, 0., up.g - .5) * weights.y +
            vec3(south.r - .5, south.g - .5, 0.) * weights.z;
    return east * weights.x + up * weights.y + south * weights.z;
  }
  float sunVisibility(vec3 n) {
    if (solarEnergy < .001) return 0.;
    // Slope-scaled normal offset is in ground metres.
    vec3 q = (lightMatrix * vec4(point + n * (6. + 10. * (1.-max(0.,dot(sun,n)))),1.)).xyz * .5 + .5;
    if (max(abs(q.x-.5), abs(q.y-.5)) > .498) return 1.;
    q.z -= .00016;
    vec2 o = vec2(shadowTexel * .66, 0.);
    return .25 * (texture(shadowMap, q+o.xyy) + texture(shadowMap, q-o.xyy)
               + texture(shadowMap, q+o.yxy) + texture(shadowMap, q-o.yxy));
  }
  void main() {
    if (lake.w > 0. && point.y < lake.y &&
        max(abs(point.x - lake.x), abs(point.z - lake.z)) < lake.w * .5) {
      if (reflected) discard;
      // A clear, depth-writing sample hides the far bank behind the lake.
      gl_FragColor = vec4(0.);
      return;
    }
    vec3 eye = cameraPosition;
    if (reflected) eye.y = 2. * lake.y - eye.y;
    vec3 v = eye - point;
    float distanceM = length(v);
    v /= distanceM;
    vec3 n = normalize(surfaceNormal);
    vec3 w = pow(abs(n), vec3(4.));
    w /= max(.001, dot(w, vec3(1.)));

    // High-pass Sentinel reflectance preserves individual rock ribs. The
    // lower-frequency illumination comes entirely from the current sun.
    vec3 data = mapped ? texture2D(mapping, point.xz / span + .5, -.48).rgb : vec3(.5,.5,.72);
    float fissures = clamp(data.g - .5,-.4,.4);
    float closeUp = 1. - smoothstep(180., 2260., distanceM);

    // Variation in strike and dip at the scale of adjacent buttresses.
    vec3 fault = texture2D(weather, vec2(point.x*.78 + point.z*.52, point.y*.62) / 3070.).rgb - .5;
    vec3 axis = point + vec3(fault.x * 36., fault.z * 38., fault.y * 26.);
    // Fractured rock cut by dipping beds. Keep the domain warp at much
    // longer wavelengths than the fractures so their mip levels stay sharp.
    vec3 bedNormal, blocks, flutes, ribs, snowBump;
    vec3 dip = axis;
    dip.y += point.x * .38 - point.z * .235 + (fault.x + fault.y) * 17.;
    vec4 strata = triplanar(cliff, dip / vec3(718.,468.,943.), w, bedNormal);
    vec3 warped = axis + vec3(25.,34.,21.) * (strata.b-.5);
    vec4 rock = triplanar(scree, warped / vec3(823.,1100.,864.), w, blocks);
    vec3 chute = axis;
    chute.xz += point.zx * vec2(.48,-.41) + (rock.b-.5)*vec2(39.,29.);
    vec4 channel = triplanar(drainage, chute / vec3(1180.,-1940.,1080.), w, flutes);
    vec4 detail = triplanar(drainage, (warped + 17.*(channel.b-.5)) / vec3(681.,-1120.,580.), w, ribs);
    vec4 frost = triplanar(snow, point / 545., w, snowBump);

    // Near-field scree uses a smaller physical footprint than the cliffs.
    vec3 gravel = vec3(0.);
    float fines = 0.;
    if (closeUp > .0) {
      vec4 grit = triplanar(scree, dip / 106., w, gravel);
      fines = (grit.b - .5) * closeUp;
    }
    float joints = texture2D(cliff, vec2((point.x-point.z*.64) / 371.,
      (dip.y + fissures*12. + (channel.b-.5)*7.) / 124.), -.7).b - .5;
    float relief = channel.b - .5 + (detail.b - .5) * .62;
    float stoneHeight = .58 * (strata.b-.5) + 1.15 * (rock.b-.5) + .36 * joints + .97 * fines;
    vec3 rockBump = bedNormal * vec3(1.4,-1.65,1.4) + blocks*vec3(2.5,-2.3,2.5) + closeUp * gravel * 1.91;
    vec3 seams = (flutes * 1.91 + ribs * 1.18) * vec3(1.,-.64,1.);
    float elevation = smoothstep(5140.,7420.,point.y);
    float collector = .94 * n.y + elevation * .3 - n.z * .073 - bend * .28;
    float trace = clamp(fissures*.78 + .94*stoneHeight + rockBump.y*.61 - .45*relief, -.55,.5);
    float snowLine = collector + (data.r-.5)*.49 + trace;
    float cover = smoothstep(.702,.963,snowLine) * smoothstep(4960.,5590.,point.y + (data.r-.5)*440.);
    float ice = cover * (1. - smoothstep(5650.,7170.,point.y)) * (1.-smoothstep(.37,.91,n.y));
    float mineral = saturate1(.48 + stoneHeight * 1.68 + .32*fissures);
    vec3 stone = mix(vec3(.038,.042,.047),vec3(.234,.20,.164),mineral);
    stone *= clamp(.76 + fissures * 1.41 + stoneHeight * 1.15, .12, 1.6);
    vec3 ivory = mix(vec3(.868,.927,.997),vec3(.34,.59,.81),ice);
    ivory *= clamp(.87 + (frost.b-.5)*.68 + fissures * 1.12 + stoneHeight * .33,.25,1.21);
    if (lake.w > 0. && distanceM < 134.) {
      vec3 fractured;
      vec4 granite = triplanar(scree,point/vec3(3.6,2.7,3.6),w,fractured);
      float wet = 1. - smoothstep(.03,.37,point.y - lake.y);
      float gravelScale = 1. - smoothstep(72.,134.,distanceM);
      vec3 moraine = mix(vec3(.042,.045,.049),vec3(.285,.238,.197),granite.b);
      moraine *= (.57 + (1.-wet)*.68) * clamp(.92 + 1.6*bend, .12,1.48);
      stone = mix(stone,moraine,gravelScale);
      rockBump = mix(rockBump,fractured*1.4,gravelScale);
      seams *= 1. - gravelScale;
      cover *= 1. - gravelScale;
      rock.a = mix(rock.a, granite.a * (1. - wet*.5),gravelScale);
    }
    vec3 base = mix(stone,ivory,cover);
    float roughness = clamp(mix(rock.a,frost.a*.83,cover) - ice*.25,.31,.98);
    vec3 bump = mix(rockBump * 1.21, snowBump * 1.27 + rockBump * .23, cover)
      + seams * (.53 + .56 * (1.-n.y)) + vec3(fissures, .12*fissures,-.56*fissures);
    // Recover short-wavelength relief from registered surface residuals.
    // Use a surface gradient so the detail follows the local tangent plane.
    vec3 dx = dFdx(point);
    vec3 dy = dFdy(point);
    vec3 rx = cross(dy, n);
    vec3 ry = cross(n, dx);
    float det = dot(dx,rx);
    float residual = clamp(fissures,-.21,.24) * 19.;
    vec3 micro = sign(det) * (rx*dFdx(residual) + ry*dFdy(residual)) / max(abs(det), .001);
    bump -= micro * (.85 - .35*cover);
    vec3 normal = normalize(n + bump - n * dot(n,bump));
    float lambert = max(dot(normal,sun),0.);
    float penumbra = sunVisibility(n);
    float skyview = clamp(data.b + bend * .52 + stoneHeight * .74 + relief * .38, .08, 1.);
    float bounce = .34 + .66 * clamp(normal.y,0.,1.);
    // Clear-sky irradiance, diffuse ground bounce and a weak moonlit fill.
    vec3 fill = mix(vec3(.094,.175,.308), vec3(.38,.535,.77), daylight);
    fill = mix(fill, vec3(.031,.049,.088), darkness);
    fill *= bounce * (.075 + 1.06 * skyview);
    fill += solarColor * dawn * cover * .017 * skyview;
    float heightLight = smoothstep(6520., 7590., point.y + 82. * bend + fissures * 80.);
    float valley = mix(heightLight, 1., smoothstep(.044,.31,sun.y));
    vec3 direct = solarColor * solarEnergy * penumbra * valley * clamp(1. + relief * .62 + stoneHeight * .36, .35, 1.17);

    // GGX with Schlick Fresnel and correlated Smith masking.
    vec3 halfVec = normalize(sun + v);
    float nv = max(.025,dot(normal,v));
    float nh = max(.0,dot(normal,halfVec));
    float vh = max(.0,dot(v,halfVec));
    float a2 = pow(roughness,4.);
    float denom = nh*nh*(a2-1.)+1.;
    float distribution = a2 / max(.0001,3.141593*denom*denom);
    float visibility = .5 / max(.03, lambert * sqrt(nv*nv*(1.-a2)+a2) +
                                  nv * sqrt(lambert*lambert*(1.-a2)+a2));
    float f0 = mix(.043,.021,cover);
    float fresnel = f0 + (1. - f0) * pow(1. - vh, 5.);
    vec3 color = base * fill + (base * (1. - f0) + distribution * visibility * fresnel) * direct * lambert;

    float mu = dot(-v,sun);
    float lower = exp(-max(0., point.y - 4950.) * .00095);
    float optical = distanceM * (.00001 + .00014 * lower);
    vec3 transmission = exp(-optical * vec3(.7,1.,1.33));
    color = color * transmission + haze(mu) * (1. - transmission) * .63;
    if (lake.w > 0.) {
      float mist = exp(-abs(point.y - lake.y - 64.) * .0068) * smoothstep(96., 1450., distanceM);
      mist *= .26 + texture2D(weather, point.xz * .00065 + seconds * .00035).r;
      color = mix(color, haze(mu), mist * (.066 + .186 * dawn));
    }
    if (contours > 0.) {
      float section = point.y / 150.;
      float contour = abs(fract(section + .5) - .5);
      color += contours * (1. - smoothstep(.0, max(.001, fwidth(section)), contour)) * vec3(.05,.08,.095);
    }
    // Store HDR for the reflection in an ordinary filterable RGBA8 target.
    vec3 encoded = reflected ? sqrt(color / (1. + color)) : photograph(color);
    gl_FragColor = vec4(encoded, 1.);
  }
`;

export const screenVertex = /* glsl */ `
  varying vec2 st;
  void main() {
    st = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }
`;
export const compositeFragment = /* glsl */ `
  ${light}
  varying vec2 st;
  uniform mat3 basis;
  uniform vec2 lens;
  uniform vec2 pixel;
  uniform vec4 lake;
  uniform sampler2D land;
  uniform sampler2D outgoing;
  uniform float dissolve;
  uniform sampler2D mirror;
  uniform sampler2D depths;
  uniform bool detailed;
  uniform vec3 eye;

  float field(vec2 uv) {
    return texture2D(weather, uv).r;
  }
  uniform sampler2D galaxy;
  uniform sampler2D stars;
  uniform vec3 sidereal;

  // Rotate the local east/up/south ray through declination and sidereal
  // time, then use the same pole-safe octahedral projection as stars.py.
  vec3 starlight(vec3 ray) {
    vec3 eq = vec3(ray.y * sidereal.y + ray.z * sidereal.x, ray.x, ray.y*sidereal.x - ray.z*sidereal.y);
    float c = cos(sidereal.z), s = sin(sidereal.z);
    eq.xy = mat2(c,s,-s,c) * eq.xy;
    vec3 direction = eq;
    eq /= dot(abs(eq),vec3(1.));
    vec2 uv = eq.z >= 0. ? eq.xy : (1. - abs(eq.yx)) * sign(eq.xy);
    uv = .5 + .5 * uv;
    vec3 background = textureLod(galaxy, uv, .40).rgb;
    vec3 flux = background * background * background;
    vec3 radiance = mix(flux,vec3(dot(flux, vec3(.21,.72,.07))),.36) * vec3(.36,.432,.56);
    vec2 bin = uv * 512.;
    vec3 source = texture2D(stars,(floor(bin)+.5)/512.).rgb;
    // Bin-to-screen conversion keeps stellar diameters sub-pixel to a pixel.
    vec2 xy = (floor(bin)+source.xy)/256. - 1.;
    vec3 star = vec3(xy,1.-abs(xy.x)-abs(xy.y));
    star.xy -= sign(star.xy) * max(0., -star.z);
    vec3 delta = (normalize(star) - direction) / (2. * lens.y * pixel.y);
    float intensity = source.z * source.z;
    float spot = exp(-dot(delta,delta) / (.19 + intensity*.24));
    vec3 starColor = mix(vec3(.76,.87,1.), vec3(1.,.92,.76),source.x);
    radiance += starColor * spot * (.047 * source.z + .4 * intensity);
    return radiance * smoothstep(.02,.175,ray.y);
  }
  vec3 skyRadiance(vec3 ray) {
    float up = max(.0,ray.y);
    float mu = clamp(dot(ray, sun),-1.,1.);
    // Optical path through an exponential atmosphere, retaining the long
    // low-angle path at twilight. Wavelength-dependent extinction and phases.
    float path = 1. / (up + .052);
    vec3 beta = vec3(.035,.099,.187);
    vec3 transmission = exp(-path * beta);
    float rayleigh = .75 * (1. + mu*mu);
    float mie = phaseMie(mu);
    vec3 molecular = (1. - transmission) * rayleigh;
    vec3 radiance = molecular * mix(vec3(.54,.77,.965), vec3(.74,1.,1.15), daylight);
    radiance += (vec3(1.) - transmission) * (.06 + .24 * mie) * solarColor * (.34 + daylight);
    radiance += solarColor * exp(-up * 7.2) * dawn * (.78 + .49 * mie);
    radiance += pow(1. - up, 4.) * dawn * vec3(.178,.146,.088);
    float sunDisc = smoothstep(.999967, .999993, mu);
    radiance += solarEnergy * solarColor * (sunDisc * 8. + .001 / (.003 + 1. - mu));
    vec3 midnight = mix(vec3(.021,.036,.067), vec3(.0024,.0057,.016), smoothstep(.0,.57,up));
    if (darkness > .53) midnight += starlight(ray) * smoothstep(.53,1.,darkness);
    radiance = mix(radiance, midnight, darkness);

    // Two layers of wind-sheared cirrus at different altitudes. Only a
    // smooth, low-frequency field perturbs the wind direction.
    vec2 p = ray.xz / (.075 + up);
    vec2 wind = seconds * vec2(.00043, .00021);
    vec2 q = mat2(.91,.414,-.414,.91)*p;
    vec2 high = q * vec2(.063,.163) + wind;
    float shear = texture2D(weather,high*.67).b - .5;
    float vaporMass = field(high + vec2(.009,.035)*shear);
    vec2 low = q * vec2(.096,.314) + wind * 1.45;
    float wisp = field(low + vec2(.032,.017)*shear);
    float fragments = field(low * vec2(2.61,3.19) + wind);
    float cloud = smoothstep(.432,.875,.57*vaporMass + .31*wisp + .12*fragments);
    cloud *= smoothstep(.025,.225,up);
    vec3 vapor = mix(vec3(.51,.563,.65), vec3(.845,.901,.972), daylight);
    vapor *= .79 + .38 * wisp;
    vapor += dawn * vec3(.255,.118,.058);
    vapor = mix(vapor, vec3(.015,.021,.034), darkness);
    return mix(radiance, vapor, cloud * (.36 - .24 * darkness));
  }

  vec3 water(vec3 ray) {
    vec3 world = eye + ray * ((lake.y - eye.y) / ray.y);
    vec2 uv = (world.xz - lake.xz) / lake.w + .5;
    float bed = texture2D(depths, uv).r;
    float deep = smoothstep(.0,.39,bed);
    // Two travelling wave trains in metres. Attenuate the fine detail
    // towards the far bank, where a pixel covers many capillary waves.
    vec2 p = mat2(.97,-.24,.24,.97) * world.xz;
    vec2 a = p * vec2(.026,.108) + seconds * vec2(.0014,-.012);
    vec2 b = p * vec2(.068,.43) + seconds * vec2(-.002,-.026);
    vec2 ripple = texture2D(weather,a).gr - .5;
    ripple += (texture2D(weather,b).rg - .5) * .63;
    float gain = (.39 + .61 * deep) * smoothstep(.0,.25,-ray.y);
    vec3 wave = normalize(vec3(ripple.x * .003 * gain, 1., ripple.y * .0072 * gain));
    vec3 reflectedRay = reflect(ray,wave);
    vec3 virtualRay = (reflectedRay * vec3(1.,-1.,1.)) * basis;
    vec2 lookup = .5 - .5 * virtualRay.xy / (virtualRay.z * lens);
    lookup = clamp(lookup,pixel,1. - pixel);
    vec4 reflected = texture2D(mirror, lookup);
    float facing = clamp(-dot(wave,ray),.0,1.);
    if (detailed) {
      vec2 blur = vec2(.0,pixel.y * (.63 + facing * 2.2));
      reflected = reflected * .5 + .25 * (texture2D(mirror, lookup + blur) + texture2D(mirror, lookup - blur));
    }
    // Undo the bounded radiance encoding before combining sky, mountain
    // and suspended glacial flour. Apply the camera response only once.
    vec3 encoded = reflected.rgb / max(.001,reflected.a);
    vec3 energy = encoded * encoded;
    vec3 surface = reflected.a * energy / max(vec3(.003), 1. - energy);
    if (reflected.a < .999) surface += (1. - reflected.a) * skyRadiance(reflectedRay);
    float fresnel = .02037 + .97963 * pow(1. - facing, 5.);
    vec3 sediment = mix(vec3(.079,.105,.108), vec3(.006,.045,.069), deep);
    vec3 volume = sediment * (.54 + .91 * daylight) * (1. - .93 * darkness);
    // A graduated exposure lift brings back the sky in the foreground.
    float lift = smoothstep(.035,.45,facing) * (1. - darkness * .65);
    return photograph(mix(volume, surface, fresnel) * (1. + 1.42 * lift));
  }
  void main() {
    vec3 ray = normalize(basis * vec3((st * 2. - 1.) * lens, -1.));
    vec4 sampleColor = texture2D(land,st);
    vec3 color = sampleColor.rgb;
    if (sampleColor.a < .999) {
      bool wet = lake.w > 0. && ray.y < -.0001 && eye.y > lake.y;
      vec3 beyond = wet ? water(ray) : photograph(skyRadiance(ray));
      color += beyond * (1. - sampleColor.a);
    }
    // A thin moving stratum just beyond the water, fading as we climb.
    if (lake.w > 0. && abs(ray.y) < .19 && eye.y < lake.y + 140.) {
      float altitude = ray.y * 470. + eye.y - lake.y;
      vec2 layer = vec2(ray.x * .36, altitude * .006) + seconds * vec2(.0009,.00008);
      float vapor = smoothstep(.25,.75,field(layer));
      float air = exp(-abs(altitude-8.) * .057) * (1. - smoothstep(32.,140., eye.y - lake.y));
      color = mix(color,photograph(haze(dot(ray,sun))), air * (.025 + .117 * vapor) * (.28 + dawn));
    }
    float vig = dot(st-.5,st-.5);
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    color = color * (1. - .27*vig) + (grain-.5) / 255.;
    if (dissolve < 1.) {
      float air = field(st * vec2(.47,.28) + vec2(.04*dissolve,.37));
      float passage = smoothstep(.04, .96, dissolve + (air - .5) * .28);
      float opacity = 4. * passage * (1. - passage);
      color = mix(texture2D(outgoing, st).rgb, color, passage);
      vec3 veil = mix(vec3(.5,.62,.74),vec3(.077,.13,.2),darkness);
      color = mix(color, veil, opacity * (.26 + .43*air));
    }
    gl_FragColor = vec4(color, 1.);
  }
`;
