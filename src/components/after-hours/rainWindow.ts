import * as THREE from "three";

// A single optical surface. Beads bend the view behind the pane and catch light along their rims.
export function wetWindow(skyline: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { skyline: { value: skyline }, seconds: { value: 0 } },
    vertexShader: `
      varying vec2 pane;
      varying vec3 sight;
      void main() {
        pane = uv;
        vec4 world = modelMatrix * vec4(position, 1.);
        sight = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform sampler2D skyline;
      uniform float seconds;
      varying vec2 pane;
      varying vec3 sight;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      vec3 bead(vec2 uv, vec2 grid, float moving) {
        vec2 cell = uv * grid;
        float column = hash(vec2(floor(cell.x), 13.));
        cell.y += column * 9. + moving * (seconds * (.10 + column * .32) + .11 * sin(seconds * .8 + column * 29.));
        vec2 id = floor(cell);
        float seed = hash(id);
        vec2 delta = fract(cell) - (.27 + .46 * vec2(seed, hash(id + 9.)));
        delta.x += moving * .032 * sin(cell.y * 9. + seed * 6.);
        vec2 lens = delta / vec2(.075 + .085 * seed, .09 + moving * .10);
        float edge = dot(lens,lens);
        float mask = (1. - smoothstep(.58, 1., edge)) * step(.34, seed);
        return vec3(lens * mask, mask);
      }
      void main() {
        vec2 uv = pane;
        vec3 still = bead(uv, vec2(65., 29.), 0.);
        vec3 run = bead(uv, vec2(22., 8.), 1.);
        vec2 normal = still.xy + run.xy;
        vec3 direction = normalize(sight);
        vec2 view = uv * vec2(.72,.74) + vec2(.14,.12) - direction.xy * vec2(.10,.06);
        vec3 city = texture2D(skyline, clamp(view + normal * .016, .002, .998)).rgb * vec3(.46,.57,.78);
        float glint = max(0., dot(normal, normalize(vec2(-.4,.9))));
        city += vec3(.30,.39,.52) * glint * .30;
        gl_FragColor = vec4(city, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
