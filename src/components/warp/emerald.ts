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
        // A softbox rolls around the crown and pulls into the lens.
        // The narrow travelling highlight leaves the inclusions dark enough
        // to read all the way up to the aperture.
        vec2 n = p / max(r,.001);
        float facet = t * 26. - 4.8 * r;
        vec2 source = vec2(cos(facet),sin(facet));
        float glint = pow(max(0.,dot(n,source)), 14.);
        float edge = exp(-27.*abs(r-.82));
        float streak = exp(-31.*abs(thread-.748)) * glint;
        float reflection = pow(max(0.,-dot(n,source)), 7.) * exp(-30.*abs(r-.7));
        float shine = filaments*.55 + corona*.32 + ring*.23;
        vec3 interior = vec3(.004,.043,.026) + vec3(.01,.54,.203)*(a.g*.37 + b.g*.42 + haze)*lens;
        interior += vec3(.27,1.32,.482) * shine + vec3(.62,1.,.73) * (streak + .72 * reflection);
        interior += vec3(.08,.42,.14)*exp(-r*r*23.)*smoothstep(.46,.58,t);
        return interior + edge * (vec3(.063,.51,.26) + glint*vec3(2.57,3.65,2.48));
      }
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      light + '\nvoid main() {'
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
      float macroLight=smoothstep(.342,.577,travel);
      outgoingLight=mix(outgoingLight,crystalLight(vMapUv,travel),.932*macroLight);
      #include <opaque_fragment>
    `
    );
  };
}
