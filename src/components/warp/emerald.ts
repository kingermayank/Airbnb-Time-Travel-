import type { MeshStandardMaterial } from 'three';

// Keep the illustrated inclusions for the pendant shot. At macro distances
// expose another layer of light, refracted inside the actual UV-mapped dome.
export function illuminateEmerald(material: MeshStandardMaterial, time: { value: number }) {
  material.onBeforeCompile = shader => {
    shader.uniforms.travel = time;
    const light = /* glsl */ `
      uniform float travel;
      mat2 spin(float a) {
        return mat2(cos(a), sin(a), -sin(a), cos(a));
      }
      // Curl the two light paths independently. Their intersections are the
      // brightest points, as on a piece of polished glass.
      vec3 crystalLight(vec2 uv, float t) {
        vec2 p = 2.0*uv-1.0;
        float r = length(p);
        vec2 v = spin(1.8*t-r*.63)*p;
        vec2 w = spin(-2.9*t+r*.57)*p;
        vec3 a = texture2D(map,v*.44+.5).rgb;
        vec3 b = texture2D(map,w*.35+.49).rgb;
        vec3 c = texture2D(map,v*.25+vec2(.51,.36)).rgb;
        float lens = max(0.,1.-r*r);
        float filaments = pow(max(0.,a.r*b.g + b.r*c.g*.8),1.65);
        float thread = r + .032*sin(7.*v.y+4.*v.x+9.*t) + .036*(b.g-.6);
        float corona = exp(-54.*abs(thread - .73 + .18*t));
        float ring = exp(-86.*abs(thread - .465 + .12*t));
        float haze = exp(-12.*abs(thread - .65 + .23*t));
        float shine = filaments*.93 + corona*.59 + ring*.49;
        vec3 interior = vec3(.003,.071,.022) + vec3(.019,.79,.18)*(a.g*.31 + b.g*.42 + haze)*lens;
        interior += vec3(.27,1.55,.36) * shine;
        interior += vec3(.43,.97,.49)*exp(-r*r*48.)*smoothstep(.55,.67,t);
        return interior + vec3(.13,1.1,.29)*exp(-64.*abs(r-.886));
      }
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      light + '\nvoid main() {'
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
      float macroLight=smoothstep(.392,.676,travel);
      outgoingLight=mix(outgoingLight,crystalLight(vMapUv,travel),.932*macroLight);
      #include <opaque_fragment>
    `
    );
  };
}
