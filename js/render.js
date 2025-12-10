// js/render.js
// Main WebGL application — 
// integrates Transformations (A), Camera (B), 
// Projection/Spaces (C), and Bézier (D). 
// This is basically Part E.

let gl, program;
let uModelLoc, uViewLoc, uProjLoc, uSpaceModeLoc;
let cubeVBO, cubeIBO;
let lastTime = 0;

// Part A UI state:
let currentOrder = "TRS";
const T = { x:0, y:0, z:0 };
const R = { x:0, y:0, z:0 }; 
const S = { x:1, y:1, z:1 };

window.addEventListener("load", init);

function init() {
  const canvas = document.getElementById("glcanvas");
  gl = canvas.getContext("webgl");
  if (!gl) { alert("WebGL not supported"); return; }

  bindPartAUI();
  Camera.initUI();
  Bezier.initUI();

  initShaders();
  initCube();

  gl.enable(gl.DEPTH_TEST);
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // Export JSON button
  const exportBtn = document.getElementById("exportMatrixBtn");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const M = buildModelMatrix();
      console.log("Model matrix (column-major):", JSON.stringify(M));
      alert("Model matrix exported to console (F12).");
    });
  }

  requestAnimationFrame(render);
}

// PART A: Lets Bind the UIs:
function bindPartAUI() {
  const d = document;

  // TRS-RTS buttons
  const btnTRS = d.getElementById("btnTRS");
  const btnRTS = d.getElementById("btnRTS");
  const orderLabel = d.getElementById("orderLabel");

  function setOrder(ord) {
    currentOrder = ord;
    orderLabel.textContent = ord;
    btnTRS.classList.toggle("active", ord === "TRS");
    btnRTS.classList.toggle("active", ord === "RTS");
  }
  btnTRS.addEventListener("click", () => setOrder("TRS"));
  btnRTS.addEventListener("click", () => setOrder("RTS"));
  setOrder("TRS");

  // X,Z,Y sliders
  const sliders = [
    ["tx","x","txVal",T], ["ty","y","tyVal",T], ["tz","z","tzVal",T],
    ["rx","x","rxVal",R], ["ry","y","ryVal",R], ["rz","z","rzVal",R],
    ["sx","x","sxVal",S], ["sy","y","syVal",S], ["sz","z","szVal",S]
  ];
  sliders.forEach(([id,axis,label,obj]) => {
    const el = d.getElementById(id), lab = d.getElementById(label);
    lab.textContent = el.value;
    el.addEventListener("input", () => { obj[axis] = parseFloat(el.value); lab.textContent = el.value; });
    obj[axis] = parseFloat(el.value);
  });
}

// PART A: Matrix Display: 
function updateMatrixDisplay(M) {
  const display = document.getElementById("matrixDisplay");
  if (!display) return;
  let s = "";
  for (let i = 0; i < 4; i++) {
    s += `${M[i].toFixed(2)}\t${M[i+4].toFixed(2)}\t${M[i+8].toFixed(2)}\t${M[i+12].toFixed(2)}\n`;
  }
  display.textContent = s;
}

// Shaders kısmı: 
const VS_SOURCE = `
attribute vec3 aPosition;
attribute vec3 aColor;
uniform mat4 uModel, uView, uProj;
uniform int uSpaceMode; // 0: camera, 1: clip/ndc, 2: screen
varying vec3 vColor;

void main(void) {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vec4 cam   = uView * world;
  vec4 clip  = uProj * cam;
  vec3 ndc   = clip.xyz / clip.w;

  if (uSpaceMode == 0) {
      gl_Position = vec4(cam.xyz / 10.0, 1.0); // camera space
  }
  else if (uSpaceMode == 1) {
      gl_Position = clip / clip.w; // clip/ndc space
  }
  else {
      vec4 ndc = clip / clip.w; // screen space
      gl_Position = vec4(ndc.xy * 0.5 + 0.5, 0.0, 1.0);
  }
  vColor = aColor;
}`;
const FS_SOURCE = `
precision mediump float;
varying vec3 vColor;
void main(void){ gl_FragColor = vec4(vColor, 1.0); }`;

function initShaders() {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, VS_SOURCE);
  gl.compileShader(vs);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, FS_SOURCE);
  gl.compileShader(fs);
  program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.useProgram(program);

  program.aPosition = gl.getAttribLocation(program, "aPosition");
  program.aColor    = gl.getAttribLocation(program, "aColor");
  uModelLoc = gl.getUniformLocation(program, "uModel");
  uViewLoc  = gl.getUniformLocation(program, "uView");
  uProjLoc  = gl.getUniformLocation(program, "uProj");
  uSpaceModeLoc = gl.getUniformLocation(program, "uSpaceMode");
}

// Cubeeee: 
function initCube() {
  const data = [
    -1,-1, 1, 1,0,0,  1,-1, 1, 1,0,0,  1, 1, 1, 1,0,0,  -1, 1, 1, 1,0,0,
    -1,-1,-1, 0,1,0,  1,-1,-1, 0,1,0,  1, 1,-1, 0,1,0,  -1, 1,-1, 0,1,0
  ];
  const indices = [0,1,2,0,2,3,4,5,6,4,6,7,0,3,7,0,7,4,1,2,6,1,6,5,3,2,6,3,6,7,0,1,5,0,5,4];
  cubeVBO = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeVBO);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  cubeIBO = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cubeIBO);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
}

// Canvas part: Burda gözüküyor küp!
function resizeCanvas() {
  const c = gl.canvas;
  c.width  = window.innerWidth - 300;
  c.height = window.innerHeight;
  gl.viewport(0,0,c.width,c.height);
}

// Part A build model: 
function buildModelMatrix() {
  function applyScale(m){ return Matrix.mat4Scale(m, S.x, S.y, S.z); }
  function applyRotate(m){
    m = Matrix.mat4RotateX(m, R.x);
    m = Matrix.mat4RotateY(m, R.y);
    m = Matrix.mat4RotateZ(m, R.z);
    return m;
  }
  function applyTranslate(m){ return Matrix.mat4Translate(m, T.x, T.y, T.z); }

  let M = Matrix.mat4Identity();
  if (currentOrder === "TRS") {
    M = applyTranslate(M);
    M = applyRotate(M);
    M = applyScale(M);
  } else {
    M = applyRotate(M);
    M = applyTranslate(M);
    M = applyScale(M);
  }

  // To update the matrix display each time it changesss. 
  updateMatrixDisplay(M);
  return M;
}

// Rendering all: 
function render(time) {
  const dt = (time - lastTime) / 1000; lastTime = time;
  Bezier.update(dt);

  gl.clearColor(0.05,0.05,0.05,1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  const viewMatrix = Camera.getViewMatrix();
  const projMatrix = Camera.getProjection();
  const baseModel  = buildModelMatrix();

  const p = Bezier.getCurrentPoint();
  let modelMatrix = Matrix.mat4Translate(baseModel, p[0], p[1], p[2]);

  gl.bindBuffer(gl.ARRAY_BUFFER, cubeVBO);
  gl.vertexAttribPointer(program.aPosition, 3, gl.FLOAT, false, 6*4, 0);
  gl.enableVertexAttribArray(program.aPosition);
  gl.vertexAttribPointer(program.aColor, 3, gl.FLOAT, false, 6*4, 3*4);
  gl.enableVertexAttribArray(program.aColor);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cubeIBO);

  gl.uniformMatrix4fv(uModelLoc, false, modelMatrix);
  gl.uniformMatrix4fv(uViewLoc,  false, viewMatrix);
  gl.uniformMatrix4fv(uProjLoc,  false, projMatrix);
  gl.uniform1i(uSpaceModeLoc, Camera.spaceMode);

  gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);

  // Drawing the Bezier curve. 
  Bezier.draw(gl, program, uModelLoc, uViewLoc, uProjLoc, viewMatrix, projMatrix);

  // For drawing the frustum and camera axes. 
  gl.disable(gl.DEPTH_TEST);
  Camera.drawAxes(gl, program, uModelLoc, uViewLoc, uProjLoc, viewMatrix, projMatrix);
  gl.enable(gl.DEPTH_TEST);
  if (Camera.showFrustum)
    Camera.drawFrustum(gl, program, uModelLoc, uViewLoc, uProjLoc, uSpaceModeLoc, viewMatrix, projMatrix);

  requestAnimationFrame(render);
}
