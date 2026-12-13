import type { MeshStandardMaterial } from 'three';

// Keep the illustrated stone for the pendant shot. The macro shot lights
// the inclusions through the dome, in the crystal's own planar UVs.
export function illuminateEmerald(material: MeshStandardMaterial, time: { value: number }) {
  material.onBeforeCompile = shader => {
    shader.uniforms.travel = time;
    const light = /* glsl */ `
      uniform float travel;
      vec3 crystalLight(vec2 uv, float t) {
        vec2 p = 2.0*uv-1.0;
        float r = length(p);
        float lens = max(0.,1.-r*r);
        float charge = smoothstep(.415,.58,t);
        float phase = 16.*t;
        // Two depths of drifting inclusions distort the light on its way
        // through the glass. Bend the threads more at the curved edge.
        vec2 a = texture2D(map,p*.36+vec2(.5+.09*sin(phase),.5)).rg;
        vec2 b = texture2D(map,p*vec2(-.24,.42)+vec2(.53,.5+.07*cos(phase))).rg;
        float y = p.y + .085*p.x + .13*p.x*p.x*p.y;
        y += .032*sin(4.*p.x+phase+2.*p.y) + .028*(a.y-b.y);
        float wave = .5+.5*cos(32.*y-1.6*phase+1.2*sin(8.*y+phase));
        float fine = .5+.5*cos(55.*y+phase+2.4*p.x);
        float silk = pow(wave,9.)*(.22+.78*a.y) + .42*pow(fine,15.)*b.y;
        float cloud = .24*a.y+.34*b.y+.42*a.x*b.y;
        float heart = exp(-2.9*p.x*p.x-6.4*y*y);
        float rim = exp(-27.*abs(r-.89));
        vec2 n = p/max(r,.001);
        float glint = pow(abs(dot(n,vec2(cos(phase),sin(phase)))),10.);
        vec3 glow = vec3(.001,.043,.012)+vec3(.002,.56,.094)*(cloud+.52*lens);
        glow += vec3(.016,1.48,.27)*(silk+.33*cloud)*lens;
        glow += vec3(.125,1.95,.41)*heart*charge*(.88+.22*silk);
        glow += vec3(.07,1.56,.39)*rim*(.39+glint*2.1);
        return glow;
      }
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      light + '\nvoid main() {'
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
      float macroLight=smoothstep(.342,.544,travel);
      outgoingLight=mix(outgoingLight,crystalLight(vMapUv,travel),.95*macroLight);
      #include <opaque_fragment>
    `
    );
  };
}
