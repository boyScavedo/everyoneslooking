/*
 * The same wear for everyone: he, the strangers and the people of the street are smooth plastic models, so the shader adds
 * cloth noise, shade from the ground and under the chin, and small bumps. Needs vBind and vBn (rest pose) and uNoise.
 */
export const BODY_VERTEX_PARS = 'varying vec3 vBind, vBn;';
export const BODY_VERTEX = 'vBind = position; vBn = normal;';
export const BODY_PARS = 'varying vec3 vBind, vBn; uniform sampler2D uNoise;';
export const BODY_COLOUR = /* glsl */ `
float sH = 0.0;
vec3 bodySide = abs(vBn);
vec2 bodyUv = bodySide.y > max(bodySide.x, bodySide.z) ? vBind.xz : bodySide.x > bodySide.z ? vBind.zy : vBind.xy;
vec4 bodyWide = texture2D(uNoise, bodyUv * 1.9), bodyFine = texture2D(uNoise, bodyUv * 8.0);
diffuseColor.rgb *= (0.76 + 0.44 * bodyWide.r) * (0.86 + 0.28 * bodyFine.g);
diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.0, 0.13, vBind.y)) * mix(0.68, 1.0, smoothstep(-0.9, 0.1, vBn.y));
if (vBind.y < 0.344 && abs(vBind.x) < 0.13) diffuseColor.rgb *= mix(1.0, 0.66, smoothstep(0.27, 0.34, vBind.y));
sH = bodyWide.r * 0.012 + bodyFine.g * 0.003;
`;
