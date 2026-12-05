import {
  BACK,
  BARS,
  BAR_RADIUS,
  BEAM_TOP_ID,
  FOCUS,
  GOOGLE_HEX,
  PORTAL,
  SLABS,
  VIEWBOX,
  type Point,
} from "./gate-shape";
import {
  type Mat4,
  type Vec3,
  cross,
  dot,
  frustum,
  identity,
  lookAt,
  multiply,
  normalize,
  perspective,
  rotation,
  translation,
} from "./mat4";
import { WALK, approachThenDive, easeOutCubic, phase } from "./walk-phases";

export type Rgb = readonly [number, number, number];

export interface FrameRect {
  left: number;
  top: number;
  width: number;
}

const DISTANCE = 3000;
const THICKNESS = 0.05;
const NEAR = 6;
const FAR = DISTANCE * 8;
const BRACKET_LIFT = 0.002;
const CAMERA_END = 1.22;
const SCATTER_REACH = 0.7;
const SCATTER_TOWARD_CAMERA = 0.2;
const LIGHT: Vec3 = normalize([-0.35, 0.75, 0.55]);
const CAPSULE_SEGMENTS = 14;
const FOOTER_FOV = (42 * Math.PI) / 180;
const FOOTER_TURN = 0.6;

export const hexToRgb = (hex: string): Rgb => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const at = <T>(list: readonly T[], index: number): T => {
  const item = list[index];
  if (item === undefined) throw new Error(`Gate geometry has no item at ${index}`);
  return item;
};

const toWorld = ([x, y]: Point, depth: number): Vec3 => [
  (x - FOCUS[0]) * depth,
  -(y - FOCUS[1]) * depth,
  -DISTANCE * depth,
];

const VERTEX_SHADER = `#version 300 es
in vec3 a_position;
in float a_light;
uniform mat4 u_matrix;
out float v_light;
void main() {
  v_light = a_light;
  gl_Position = u_matrix * vec4(a_position, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;
in float v_light;
uniform vec3 u_color;
out vec4 outColor;
void main() {
  vec3 lit = v_light >= 0.0 ? mix(u_color, vec3(1.0), v_light * 0.32) : mix(u_color, vec3(0.0), -v_light * 0.5);
  outColor = vec4(lit, 1.0);
}`;

interface Mesh {
  first: number;
  count: number;
}

interface SlabMesh extends Mesh {
  id: string;
  center: Vec3;
  scatterColor: Rgb;
  spinAxis: Vec3;
  spinTurns: number;
}

class GeometryBuilder {
  readonly data: number[] = [];
  private vertices = 0;

  triangle(a: Vec3, b: Vec3, c: Vec3, light: number) {
    for (const v of [a, b, c]) this.data.push(v[0], v[1], v[2], light);
    this.vertices += 3;
  }

  mesh(build: () => void): Mesh {
    const first = this.vertices;
    build();
    return { first, count: this.vertices - first };
  }
}

function addPrism(builder: GeometryBuilder, points: readonly Point[], depths: readonly number[]) {
  const front = points.map((p, i) => toWorld(p, depths[i] ?? 1));
  const back = points.map((p, i) => toWorld(p, (depths[i] ?? 1) * (1 + THICKNESS)));
  const center = front.reduce<Vec3>(
    (acc, v) => [
      acc[0] + v[0] / front.length,
      acc[1] + v[1] / front.length,
      acc[2] + v[2] / front.length,
    ],
    [0, 0, 0],
  );

  for (let i = 1; i < front.length - 1; i++) {
    builder.triangle(at(front, 0), at(front, i), at(front, i + 1), 0);
    builder.triangle(at(back, 0), at(back, i + 1), at(back, i), -0.15);
  }
  for (let i = 0; i < front.length; i++) {
    const j = (i + 1) % front.length;
    const [fi, fj, bi, bj] = [at(front, i), at(front, j), at(back, i), at(back, j)];
    let normal = normalize(
      cross(
        [fj[0] - fi[0], fj[1] - fi[1], fj[2] - fi[2]],
        [bi[0] - fi[0], bi[1] - fi[1], bi[2] - fi[2]],
      ),
    );
    const outward: Vec3 = [(fi[0] + fj[0]) / 2 - center[0], (fi[1] + fj[1]) / 2 - center[1], 0];
    if (dot(normal, outward) < 0) normal = [-normal[0], -normal[1], -normal[2]];
    const light = dot(normal, LIGHT);
    builder.triangle(fi, fj, bj, light);
    builder.triangle(fi, bj, bi, light);
  }
  return center;
}

function addCapsule(builder: GeometryBuilder, from: Point, to: Point, depth: number) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [(-dy / len) * BAR_RADIUS, (dx / len) * BAR_RADIUS];
  const corner = (x: number, y: number) => toWorld([x, y], depth);
  const a1 = corner(from[0] + nx, from[1] + ny);
  const a2 = corner(from[0] - nx, from[1] - ny);
  const b1 = corner(to[0] + nx, to[1] + ny);
  const b2 = corner(to[0] - nx, to[1] - ny);
  builder.triangle(a1, b1, b2, 0);
  builder.triangle(a1, b2, a2, 0);
  for (const [cx, cy, startAngle] of [
    [from[0], from[1], Math.atan2(ny, nx)],
    [to[0], to[1], Math.atan2(-ny, -nx)],
  ] as const) {
    for (let s = 0; s < CAPSULE_SEGMENTS; s++) {
      const t0 = startAngle + (Math.PI * s) / CAPSULE_SEGMENTS;
      const t1 = startAngle + (Math.PI * (s + 1)) / CAPSULE_SEGMENTS;
      builder.triangle(
        corner(cx, cy),
        corner(cx + Math.cos(t0) * BAR_RADIUS, cy + Math.sin(t0) * BAR_RADIUS),
        corner(cx + Math.cos(t1) * BAR_RADIUS, cy + Math.sin(t1) * BAR_RADIUS),
        0,
      );
    }
  }
}

export interface GateColors {
  background: Rgb;
  slab: Rgb;
  portal: Rgb;
}

export class GateRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private readonly vao: WebGLVertexArrayObject;
  private readonly uMatrix: WebGLUniformLocation | null;
  private readonly uColor: WebGLUniformLocation | null;
  private readonly slabs: SlabMesh[] = [];
  private readonly bars: (Mesh & { color: Rgb })[] = [];
  private readonly portal: Mesh;
  private projection: Mat4 = identity();
  private cssWidth = 1;
  private cssHeight = 1;

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.program = createProgram(gl);
    this.uMatrix = gl.getUniformLocation(this.program, "u_matrix");
    this.uColor = gl.getUniformLocation(this.program, "u_color");

    const builder = new GeometryBuilder();
    this.portal = builder.mesh(() => {
      const ring = PORTAL.map((p) => toWorld(p, BACK));
      for (let i = 1; i < ring.length - 1; i++)
        builder.triangle(at(ring, 0), at(ring, i), at(ring, i + 1), 0);
    });
    SLABS.forEach((slab, index) => {
      let center: Vec3 = [0, 0, 0];
      const mesh = builder.mesh(() => {
        center = addPrism(builder, slab.points, slab.depths);
      });
      this.slabs.push({
        ...mesh,
        id: slab.id,
        center,
        scatterColor: hexToRgb(GOOGLE_HEX[slab.scatterColor]),
        spinAxis: normalize([
          Math.sin(index * 2.1),
          Math.cos(index * 1.3),
          Math.sin(index * 0.7) * 0.5,
        ]),
        spinTurns: 0.25 + (index % 3) * 0.12,
      });
    });
    for (const bar of BARS) {
      const color = hexToRgb(GOOGLE_HEX[bar.color]);
      this.bars.push({
        ...builder.mesh(() => addCapsule(builder, bar.from, bar.to, 1 - BRACKET_LIFT)),
        color,
      });
    }

    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    if (!vao || !buffer) throw new Error("WebGL could not allocate buffers");
    this.vao = vao;
    this.buffer = buffer;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(builder.data), gl.STATIC_DRAW);
    const stride = 4 * Float32Array.BYTES_PER_ELEMENT;
    const position = gl.getAttribLocation(this.program, "a_position");
    const light = gl.getAttribLocation(this.program, "a_light");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(light);
    gl.vertexAttribPointer(light, 1, gl.FLOAT, false, stride, 3 * Float32Array.BYTES_PER_ELEMENT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }

  static create(canvas: HTMLCanvasElement): GateRenderer | null {
    const gl = canvas.getContext("webgl2", {
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) return null;
    return new GateRenderer(gl);
  }

  resize(cssWidth: number, cssHeight: number, pixelRatio: number) {
    const canvas = this.gl.canvas as HTMLCanvasElement;
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
    canvas.width = Math.round(this.cssWidth * pixelRatio);
    canvas.height = Math.round(this.cssHeight * pixelRatio);
    this.gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // Lines the 3D view up with the SVG gate drawn inside `frame` (CSS pixels, relative to the canvas).
  frameTo(frame: FrameRect) {
    const scale = frame.width / VIEWBOX.width;
    const focusX = frame.left + (FOCUS[0] - VIEWBOX.x) * scale;
    const focusY = frame.top + (FOCUS[1] - VIEWBOX.y) * scale;
    const atNear = NEAR / DISTANCE / scale;
    this.projection = frustum(
      -focusX * atNear,
      (this.cssWidth - focusX) * atNear,
      (focusY - this.cssHeight) * atNear,
      focusY * atNear,
      NEAR,
      FAR,
    );
  }

  // Hero: walk from the logo view, through the gate, into the blue.
  renderWalk(progress: number, colors: GateColors) {
    const camera = approachThenDive(phase(progress, WALK.camera)) * CAMERA_END;
    const scatterStep = phase(progress, WALK.scatter);
    const scatter = easeOutCubic(scatterStep);
    const tintAmount = easeOutCubic(Math.min(1, scatterStep * 4));
    const portal = mixRgb(
      colors.background,
      colors.portal,
      easeOutCubic(phase(progress, WALK.portalTint)),
    );
    const background = mixRgb(colors.background, colors.portal, phase(progress, WALK.flood));
    const viewProjection = multiply(this.projection, translation([0, 0, camera * DISTANCE]));

    this.begin(background);
    this.draw(this.portal, viewProjection, portal);
    for (const slab of this.slabs) {
      const model = this.scatterMatrix(slab, scatter);
      const matrix = multiply(viewProjection, model);
      const tint =
        slab.id === BEAM_TOP_ID ? colors.slab : mixRgb(colors.slab, slab.scatterColor, tintAmount);
      this.draw(slab, matrix, tint);
      if (slab.id === BEAM_TOP_ID) for (const bar of this.bars) this.draw(bar, matrix, bar.color);
    }
  }

  // Footer: the gate turns to face you as you reach the bottom of the page.
  renderFacing(progress: number, yawRadians: number, colors: GateColors) {
    const settle = easeOutCubic(progress);
    const turn = (1 - settle) * -FOOTER_TURN + yawRadians;
    const target: Vec3 = [0, 60, -DISTANCE * 1.16];
    const radius = DISTANCE * (1.2 + (1 - settle) * 0.35);
    const eye: Vec3 = [
      target[0] + Math.sin(turn) * radius,
      target[1] - 420 * (1 - settle),
      target[2] + Math.cos(turn) * radius,
    ];
    const aspect = this.cssWidth / this.cssHeight;
    const viewProjection = multiply(
      perspective(FOOTER_FOV, aspect, NEAR * 20, FAR),
      lookAt(eye, target, [0, 1, 0]),
    );

    this.begin(colors.background);
    for (const slab of this.slabs) {
      this.draw(slab, viewProjection, colors.slab);
      if (slab.id === BEAM_TOP_ID)
        for (const bar of this.bars) this.draw(bar, viewProjection, bar.color);
    }
  }

  dispose() {
    const { gl } = this;
    gl.deleteBuffer(this.buffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }

  private scatterMatrix(slab: SlabMesh, amount: number): Mat4 {
    if (amount <= 0) return identity();
    const [cx, cy, cz] = slab.center;
    const isBeam = slab.id === BEAM_TOP_ID;
    const radial = normalize(isBeam ? [0, 1, 0.2] : [cx, cy * 0.8, 0]);
    const reach = amount * DISTANCE * SCATTER_REACH;
    const offset: Vec3 = [
      radial[0] * reach,
      radial[1] * reach,
      amount * DISTANCE * SCATTER_TOWARD_CAMERA,
    ];
    const spin = rotation(slab.spinAxis, amount * slab.spinTurns * Math.PI * 2);
    return multiply(
      translation([cx + offset[0], cy + offset[1], cz + offset[2]]),
      multiply(spin, translation([-cx, -cy, -cz])),
    );
  }

  private begin(background: Rgb) {
    const { gl } = this;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.clearColor(background[0], background[1], background[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  private draw(mesh: Mesh, matrix: Mat4, color: Rgb) {
    this.gl.uniformMatrix4fv(this.uMatrix, false, matrix);
    this.gl.uniform3f(this.uColor, color[0], color[1], color[2]);
    this.gl.drawArrays(this.gl.TRIANGLES, mesh.first, mesh.count);
  }
}

function compile(gl: WebGL2RenderingContext, type: GLenum, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("WebGL could not create a shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw new Error(`Gate shader failed: ${gl.getShaderInfoLog(shader) ?? "unknown"}`);
  return shader;
}

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) throw new Error("WebGL could not create a program");
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(`Gate program failed: ${gl.getProgramInfoLog(program) ?? "unknown"}`);
  return program;
}
