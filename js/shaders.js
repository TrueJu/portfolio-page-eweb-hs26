// GLSL for js/scene.js. Colours are linear until the last two includes convert them for the screen.
const OUTPUT = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

const NOISE = `
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
`;

export const skyVertex = `
  varying vec3 vDirection;

  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const skyFragment = `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSun;
  uniform float uNight;
  varying vec3 vDirection;
  ${NOISE}

  void main() {
    vec3 direction = normalize(vDirection);
    float height = max(direction.y, 0.0);
    vec3 color = mix(uHorizon, uTop, smoothstep(0.0, 0.42, height));

    float towardsSun = max(dot(direction, uSun), 0.0);
    color += uSunColor * pow(towardsSun, 24.0) * mix(0.35, 0.12, uNight);
    color = mix(color, uSunColor * mix(1.5, 1.0, uNight), smoothstep(0.9987, 0.9991, towardsSun));

    vec2 cell = vec2(atan(direction.x, direction.z) * 90.0, height * 130.0);
    float star = step(0.986, hash(floor(cell))) * smoothstep(0.35, 0.0, length(fract(cell) - 0.5));
    color += star * uNight * smoothstep(0.08, 0.3, height) * 0.8;

    gl_FragColor = vec4(color, 1.0);
    ${OUTPUT}
  }
`;

export const waterVertex = `
  varying vec3 vWorld;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const waterFragment = `
  uniform sampler2D uReflection;
  uniform vec2 uResolution;
  uniform vec3 uDeep;
  uniform vec3 uHorizon;
  uniform float uTime;
  varying vec3 vWorld;
  ${NOISE}

  void main() {
    vec3 toCamera = cameraPosition - vWorld;
    float distanceToCamera = length(toCamera);

    vec2 p = vWorld.xz * vec2(0.9, 2.6);
    float waves = noise(p + vec2(uTime * 0.25, uTime * 0.5)) + 0.5 * noise(p * 2.3 - vec2(uTime * 0.4, 0.0)) - 0.75;
    float strength = 0.03 / (1.0 + distanceToCamera * 0.06);

    vec2 uv = gl_FragCoord.xy / uResolution;
    vec3 mirrored = texture2D(uReflection, uv + vec2(waves * 0.5, waves) * strength).rgb;

    float facing = max(normalize(toCamera).y, 0.0);
    float shine = mix(0.28, 0.92, pow(1.0 - facing, 3.0));
    vec3 color = mix(uDeep, mirrored, shine);
    color = mix(color, uHorizon, smoothstep(30.0, 90.0, distanceToCamera) * 0.5);

    gl_FragColor = vec4(color, 1.0);
    ${OUTPUT}
  }
`;

export const glassVertex = `
  varying vec3 vWorld;
  varying vec3 vNormalWorld;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const glassFragment = `
  uniform samplerCube uSurroundings;
  uniform vec3 uSun;
  uniform vec3 uSunColor;
  varying vec3 vWorld;
  varying vec3 vNormalWorld;

  void main() {
    vec3 view = normalize(vWorld - cameraPosition);
    vec3 normal = normalize(vNormalWorld);
    float edge = pow(1.0 - max(dot(-view, normal), 0.0), 3.0);

    // Slightly different refraction per channel gives the coloured rim of real glass.
    vec3 through = vec3(
      textureCube(uSurroundings, refract(view, normal, 0.70)).r,
      textureCube(uSurroundings, refract(view, normal, 0.68)).g,
      textureCube(uSurroundings, refract(view, normal, 0.66)).b
    );
    vec3 bounced = textureCube(uSurroundings, reflect(view, normal)).rgb;
    vec3 highlight = normalize(vec3(-0.5, 0.7, 0.6) - view);
    float glint = pow(max(dot(normal, highlight), 0.0), 220.0);

    vec3 color = mix(through * 0.96, bounced, 0.08 + edge * 0.75) + uSunColor * glint;
    gl_FragColor = vec4(color, 1.0);
    ${OUTPUT}
  }
`;

export const motesVertex = `
  uniform float uTime;
  uniform float uScale;
  varying float vGlow;

  void main() {
    vec3 moved = position;
    moved.x += sin(uTime * 0.3 + position.z * 2.0) * 0.3;
    moved.y += sin(uTime * 0.5 + position.x * 3.0) * 0.2;
    vGlow = 0.45 + 0.4 * sin(uTime + position.x * 5.0);
    vec4 view = modelViewMatrix * vec4(moved, 1.0);
    gl_PointSize = uScale * 0.075 / -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

export const motesFragment = `
  uniform vec3 uColor;
  varying float vGlow;

  void main() {
    float softness = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(uColor, softness * softness * vGlow);
    ${OUTPUT}
  }
`;
