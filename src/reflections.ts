// Intersect the reflected view ray with the two windows and the area lights.
// This adds moving highlights to the static irradiance bake. It is not a
// second geometry pass and doesn't need a full-resolution reflection buffer.
export const finishes: Record<string, number> = {
  computer: 1,
  phoneScreen: 1,
  mug: 0.76,
  label: 0.43,
  solid: 0.28,
  oak: 0.24,
  floor: 0.2,
  leather: 0.14,
  keys: 0.12,
  class: 0.28,
  family: 0.28,
  trip: 0.22,
  peaks: 0.22,
};

export const reflectionShader = /* glsl */ `
  uniform float polish, circuit;
  varying vec3 vRoom;

  float windowHit(vec2 p, vec2 extent, float blur) {
    vec2 d = abs(p) - extent;
    return 1. - smoothstep(-blur,blur,max(d.x,d.y));
  }
  float bulbHit(vec3 origin, vec3 ray, vec3 light, float radius, float blur) {
    vec3 d=light-origin;
    float t=max(0.,dot(ray,d));
    float cone=radius+blur*t;
    vec3 offset=d-ray*t;
    float k=radius/cone;
    return k*k*max(0.,1.-dot(offset,offset)/(cone*cone));
  }
  vec3 glint(vec3 n,float grime) {
    vec3 eye=normalize(cameraPosition-vRoom);
    vec3 ray=reflect(-eye,n);
    float edge=pow(1.-clamp(dot(eye,n),0.,1.),4.);
    float blur=.028+.27*(1.-polish)+.12*grime;
    float daylight=0.;
    if(ray.z<-.01) {
      float t=-vRoom.z/ray.z;
      vec2 hit=vRoom.xy+t*ray.xy;
      daylight+=windowHit(hit-vec2(-1.65,1.6),vec2(.48,.81),blur*t+.001);
    }
    if(ray.x<-.01){
      float t=(-2.18-vRoom.x)/ray.x;
      vec2 hit=vRoom.zy+t*ray.zy;
      daylight+=windowHit(hit-vec2(.98,1.6),vec2(.92,.81),blur*t+.001);
    }
    float warm=bulbHit(vRoom,ray,vec3(-.635,1.245,.42),.118,blur)*step(vRoom.y,1.25)
              +bulbHit(vRoom,ray,vec3(1.217,1.62,4.06),.19,blur)*.8;
    vec3 tint=vec3(.11,.18,.27)*daylight + circuit*vec3(.89,.46,.17)*warm;
    return tint * polish * (.36+edge) * (1.-.7*grime);
  }
`;
