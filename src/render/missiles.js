// What raiders throw at the village, from the hand that holds it to the last smoke:
// a bomb, a torch, a pot of fire or a spell, and the dust a troll's club beats up.
// The arena uses its bursts too, for burning goo.
// A fixed number of quads in one mesh, so one draw however many are in the air.
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3 } from "../vendor/three/three.module.js";
import { seededRandom } from "../rules/grid.js";

export const KINDS = ["bomb", "torch", "pot", "spell", "club", "goo"];
const SLOTS = 10, WIDTH = 12, LASTS = 1.15;

export class Missiles extends Mesh {
  constructor(quality) {
    super(quads(quality === "high" ? { trail: 6, fire: 9, spark: 7, smoke: 5 } : { trail: 4, fire: 6, spark: 4, smoke: 3 }), material());
    this.name = "village-missiles";
    this.renderOrder = 9;
    this.frustumCulled = false;
    this.visible = false;
    this.slots = Array.from({ length: SLOTS }, () => ({ busy: false, kind: 0, age: 0, held: 0, flight: 0, arc: 0, size: 1, from: new Vector3(), to: new Vector3() }));
  }
  // One in the hand. When there are too many, the one that burst longest ago makes room.
  hold(kind, size = 1) {
    const slot = this.slots.find(({ busy }) => !busy) || this.slots.reduce((a, b) => b.age - b.flight > a.age - a.flight ? b : a);
    // Whoever had it before must not move it any more.
    const mine = { ...slot, busy: true, kind: KINDS.indexOf(kind), age: -1, held: 0, flight: 1, arc: 0, size, from: new Vector3(0, -9, 0), to: new Vector3() };
    this.slots[this.slots.indexOf(slot)] = mine;
    return mine;
  }
  throw(slot, to, flight, arc, late = 0) {
    slot.to.copy(to);
    Object.assign(slot, { flight, arc, age: late, held: 1 });
  }
  // The burst alone.
  hit(kind, at, size) {
    this.throw(this.hold(kind, size), at, 0, 0);
  }
  clear() {
    for (const slot of this.slots) slot.busy = false;
    this.visible = false;
  }
  frame(dt) {
    let any = false;
    for (const slot of this.slots) {
      if (!slot.busy) continue;
      if (slot.age >= 0) slot.age += dt;
      if (slot.age > slot.flight + LASTS) slot.busy = false;
      any ||= slot.busy;
    }
    this.visible = any;
    if (any) this.material.uniforms.missiles.value = this.slots.flatMap(({ busy, kind, age, held, flight, arc, size, from, to }) =>
      [from.x, from.y, from.z, busy ? age : 99, to.x, to.y, to.z, flight, kind, busy ? size : 0, arc, held]);
  }
}

// What each quad is: the thing itself, its light, its trail; then flash, fire, sparks, smoke.
function quads(counts) {
  const random = seededRandom(47), roles = [0, 1, ...Array(counts.trail).fill(2), 3, ...Array(counts.fire).fill(4), ...Array(counts.spark).fill(5), ...Array(counts.smoke).fill(6)];
  const position = [], corner = [], part = [], index = [];
  for (let slot = 0; slot < SLOTS; slot++) roles.forEach((role, i) => {
    const nth = (i - roles.indexOf(role)) / Math.max(1, roles.filter(other => other === role).length), round = (nth + random() * .12) * Math.PI * 2, out = .55 + random() * .45, v = position.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(Math.cos(round) * out, .35 + random() * .65, Math.sin(round) * out);
      corner.push(x, y);
      part.push(slot, role, role === 2 ? nth : random());
    }
    // The four corners of one quad go the same way.
    for (let j = 1; j < 4; j++) { position[(v + j) * 3 + 1] = position[v * 3 + 1]; part[(v + j) * 3 + 2] = part[v * 3 + 2]; }
    index.push(v, v + 1, v + 2, v, v + 2, v + 3);
  });
  const geometry = new BufferGeometry();
  for (const [name, list, size] of [["position", position, 3], ["corner", corner, 2], ["part", part, 3]]) geometry.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
  geometry.setIndex(index);
  return geometry;
}

function material() {
  return new ShaderMaterial({
    uniforms: { missiles: { value: Array(SLOTS * WIDTH).fill(0) } },
    transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: `uniform vec4 missiles[${SLOTS * WIDTH / 4}];
      attribute vec2 corner; attribute vec3 part;
      varying vec2 spot; varying vec3 hue; varying vec4 look;
      void main() {
        int slot=int(part.x+0.5)*3;
        vec4 a=missiles[slot], b=missiles[slot+1], c=missiles[slot+2];
        float role=part.y, seed=part.z, kind=c.x, flying=step(0.0,a.w), gone=max(0.0,a.w-b.w), t=clamp(gone/${LASTS},0.0,1.0);
        float before=1.0-step(b.w,a.w), spell=step(2.5,kind)*step(kind,3.5), club=step(3.5,kind)*step(kind,4.5), goo=step(4.5,kind);
        float path=clamp(a.w/max(b.w,0.001),0.0,1.0);
        if (role>1.5&&role<2.5) path=max(0.0,path-(seed+0.1)*0.5);
        vec3 at=mix(a.xyz,b.xyz,path)+vec3(0.0,c.z*4.0*path*(1.0-path),0.0);
        vec3 hot=mix(vec3(1.0,0.45,0.07),vec3(0.3,1.0,0.5),spell), cool=mix(vec3(0.75,0.05,0.01),vec3(0.01,0.35,0.3),spell);
        // Goo flares up green and burns on orange, wider than the rest.
        hot=mix(hot,vec3(0.75,1.0,0.12),goo); cool=mix(cool,vec3(1.0,0.2,0.01),goo);
        float wide=1.0+goo*0.55;
        float size=0.0, power=0.0, solid=0.0, lean=0.0, near=0.12;
        hue=hot;
        if (role<0.5) {
          size=before*c.w*(kind<0.5?0.17:kind<1.5?0.34:kind<2.5?0.18:0.15); power=1.0; solid=1.0;
          lean=kind<1.5&&kind>0.5?0.5+flying*a.w*17.0:flying*a.w*6.0*(1.0-spell);
        } else if (role<1.5) {
          size=before*c.w*(kind<0.5?0.26:0.5); power=kind<0.5?0.5:0.32;
        } else if (role<2.5) {
          size=before*flying*step(0.02,a.w)*mix(0.13,0.05,seed); power=1.0-seed; hue=mix(hot,cool,seed); solid=0.5*(1.0-spell);
        } else if (gone>0.0||a.w>=b.w) {
          at=b.xyz; near=0.45;
          float open=1.0-pow(1.0-t,3.0);
          if (role<3.5) {
            size=mix(0.7,1.25,open)*(1.0-club*0.45); power=(1.0-smoothstep(0.0,0.3-goo*0.15,t))*(1.0-club*0.6)*(1.0-spell*0.65);
          } else if (role<4.5) {
            at+=position*vec3(0.62,0.35,0.5)*open*wide+vec3(0.0,t*0.7,0.0);
            size=mix(0.3,0.1,t)*wide*(0.7+seed*0.6)*(1.0-club); solid=0.75;
            power=smoothstep(0.0,0.04,t)*(1.0-smoothstep(0.35+seed*0.3,0.62+seed*0.3,t)); hue=mix(hot,cool,smoothstep(0.1-goo*0.1,0.7-goo*0.35,t));
          } else if (role<5.5) {
            float s=min(1.0,t*1.7);
            at+=position*vec3(1.25,1.0,1.05)*wide*(1.0-pow(1.0-s,2.0))+vec3(0.0,0.5*s-1.3*s*s,0.0);
            size=mix(0.055,0.025,s)*wide; power=1.0-smoothstep(0.6,1.0,s); solid=club; hue=mix(mix(vec3(1.0,0.7,0.2),hot,s),vec3(0.62,0.36,0.14),club);
          } else {
            at+=position*vec3(0.62,0.3,0.55)*open*(1.0+club*0.5)+vec3(0.2*t,(1.0-club*0.75)*t,0.1*t);
            size=mix(0.16,0.46,open); solid=1.0;
            power=(1.0-spell*0.5)*(0.55+club*0.2-goo*0.2)*smoothstep(0.12-club*0.12+goo*0.2,0.34-club*0.3+goo*0.25,t)*(1.0-smoothstep(0.4,1.0,t));
            hue=mix(mix(vec3(0.03,0.025,0.03),vec3(0.05,0.2,0.18),spell),vec3(0.42,0.3,0.18),club);
          }
        }
        size*=c.y;
        vec4 eye=modelViewMatrix*vec4(at,1.0);
        eye.z+=near;
        vec2 turned=corner;
        if (role<0.5) turned=vec2(corner.x*cos(lean)-corner.y*sin(lean),corner.x*sin(lean)+corner.y*cos(lean));
        eye.xy+=turned*size;
        gl_Position=projectionMatrix*eye;
        spot=corner;
        look=vec4(power,solid,role,kind);
      }`,
    fragmentShader: `varying vec2 spot; varying vec3 hue; varying vec4 look;
      void main() {
        float a=smoothstep(1.0,0.15,length(spot))*look.x, solid=look.y;
        vec3 color=hue;
        if (look.z<0.5) {
          float r=length(spot);
          if (look.w<0.5) {
            // A round black bomb with a shine on it, and its fuse alight.
            float fuse=smoothstep(0.3,0.1,length(spot-vec2(0.45,0.7)));
            a=max(smoothstep(0.84,0.74,r),fuse);
            color=mix(vec3(0.025,0.027,0.045)+vec3(0.35,0.4,0.55)*smoothstep(0.42,0.0,length(spot-vec2(-0.25,0.28))),vec3(1.0,0.75,0.2),fuse);
          } else if (look.w<1.5) {
            float stick=smoothstep(0.13,0.09,abs(spot.x))*step(-0.95,spot.y)*step(spot.y,0.3);
            vec2 at=vec2(spot.x*(1.0+max(0.0,spot.y-0.3)*1.4),(spot.y-0.42)*0.95);
            float flame=smoothstep(0.52,0.36,length(at));
            a=max(stick,flame);
            color=mix(vec3(0.24,0.1,0.035),mix(vec3(1.0,0.22,0.02),vec3(1.0,0.75,0.2),smoothstep(0.34,0.08,length(at+vec2(0.0,0.08)))),flame);
          } else if (look.w<2.5) {
            // A clay pot, burning at the mouth.
            float mouth=smoothstep(0.5,0.38,length(spot-vec2(0.0,0.2)));
            a=smoothstep(0.95,0.85,r);
            color=mix(vec3(0.42,0.13,0.05)*(1.1-r*0.5),vec3(1.0,0.6,0.1),mouth);
          } else {
            a=smoothstep(1.0,0.55,r);
            color=mix(vec3(0.08,0.85,0.4),vec3(0.85,1.0,0.8),smoothstep(0.6,0.15,r));
            solid=0.7;
          }
        }
        gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a*solid);
      }`
  });
}
