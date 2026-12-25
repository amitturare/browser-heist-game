// The lie of the coast: where the road runs (cz) and how high it climbs (rise). Everything on the drive is laid out and simulated on a flat map;
// the hills are added once, here, at the last step of every vertex shader and to the camera and the lamps. Heights are zero in both towns, on the ramp and on the bridge.
import * as THREE from 'three';
const { smoothstep: ss } = THREE.MathUtils, { sin } = Math;
const bend = x => 18 * ss(x, 350, 450) * (1 - ss(x, 720, 820)) * sin((x - 306) / 44) + 24 * ss(x, 1010, 1105) * (1 - ss(x, 1225, 1322)) * sin((x - 944) / 44); // tightest: 69 m in the wood, 53 m on the cape
export const cz = x => 34 * sin((x - 60) / 235) + 9 * sin((x - 60) / 97) + bend(x);
// [height, starts climbing, top, starts falling, bottom]
const HILLS = [[8.5, 352, 472, 520, 630], [6.8, 652, 738, 748, 830], [21, 928, 1090, 1146, 1342]];
export const climb = x => { let y = 0; for (const [h, a, b, c, d] of HILLS) y += h * ss(x, a, b) * (1 - ss(x, c, d)); return y; };
export const rise = (x, z) => x < 352 || x > 1342 ? 0 : climb(x) * (1 - ss(z - cz(x), 15.7, 49));
export const slope = x => climb(x + .5) - climb(x - .5);
const f = v => v.toFixed(1);
export const LIE = `
float cRoad(float x){return 34.*sin((x-60.)/235.)+9.*sin((x-60.)/97.)+18.*smoothstep(350.,450.,x)*(1.-smoothstep(720.,820.,x))*sin((x-306.)/44.)+24.*smoothstep(1010.,1105.,x)*(1.-smoothstep(1225.,1322.,x))*sin((x-944.)/44.);}
float hClimb(float x){return ${HILLS.map(([h, a, b, c, d]) => `${f(h)}*smoothstep(${f(a)},${f(b)},x)*(1.-smoothstep(${f(c)},${f(d)},x))`).join('+')};}
float hE(vec2 p){if(p.x<352.||p.x>1342.)return 0.;return hClimb(p.x)*(1.-smoothstep(15.7,49.,p.y-cRoad(p.x)));}
`;
const C = THREE.ShaderChunk; C.common += LIE;
C.project_vertex = C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = modelMatrix * mvPosition; mvPosition.y += hE( mvPosition.xz ); mvPosition = viewMatrix * mvPosition;');
C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition; worldPosition.y += hE( worldPosition.xz );');
if (!C.project_vertex.includes('hE(') || !C.worldpos_vertex.includes('hE(')) throw new Error('the hills could not be added to the shaders');
// what the lens can see is judged where things really stand
const S = new THREE.Sphere(); THREE.Frustum.prototype.intersectsObject = function (o) { const b = o.boundingSphere !== undefined ? (o.boundingSphere === null && o.computeBoundingSphere(), o.boundingSphere) : (o.geometry.boundingSphere === null && o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); S.copy(b).applyMatrix4(o.matrixWorld); const h = rise(S.center.x, S.center.z); if (S.center.x + S.radius > 352 && S.center.x - S.radius < 1342) { S.center.y += h; S.radius += Math.min(16, S.radius * .3); } return this.intersectsSphere(S); };
