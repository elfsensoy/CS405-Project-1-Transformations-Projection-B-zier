// js/camera.js
// Camera module — 
// have: orbit, view/projection, and UI bindings for Part B & C.

const Camera = {
  eye: [0,0,10],
  target: [0,0,0],
  up: [0,1,0],
  fov: 60,
  aspect: 1,
  near: 0.1,
  far: 100,
  theta: 40,
  phi: 20,
  dist: 10,
  showAxes: true,
  showFrustum: true,
  projMode: "persp",   // "perspective" | "orthogonal" hangisi onu tutuyor.
  spaceMode: 1,        // 0: camera, 1: clip, 2: screen

  initUI() {
    const d = document;

    // This part is camera sliders:
    const dist = d.getElementById("camDist");
    const th = d.getElementById("camTheta");
    const ph = d.getElementById("camPhi");
    const fov = d.getElementById("camFov");

    dist.addEventListener("input", () => {
      Camera.dist = parseFloat(dist.value);
      d.getElementById("camDistVal").textContent = Camera.dist.toFixed(1);
    });
    th.addEventListener("input", () => {
      Camera.theta = parseFloat(th.value);
      d.getElementById("camThetaVal").textContent = Camera.theta.toFixed(0);
    });
    ph.addEventListener("input", () => {
      Camera.phi = parseFloat(ph.value);
      d.getElementById("camPhiVal").textContent = Camera.phi.toFixed(0);
    });
    fov.addEventListener("input", () => {
      Camera.fov = parseFloat(fov.value);
      d.getElementById("camFovVal").textContent = Camera.fov.toFixed(0);
    });

    // Toggles:
    const ax = d.getElementById("showCamAxes");
    const fr = d.getElementById("showFrustum");
    ax.addEventListener("change", () => Camera.showAxes = ax.checked);
    fr.addEventListener("change", () => Camera.showFrustum = fr.checked);

    // Projection:
    const btnPersp = d.getElementById("btnPersp");
    const btnOrtho = d.getElementById("btnOrtho");
    btnPersp.addEventListener("click", () => {
      Camera.projMode = "persp";
      btnPersp.classList.add("active");
      btnOrtho.classList.remove("active");
    });
    btnOrtho.addEventListener("click", () => {
      Camera.projMode = "ortho";
      btnOrtho.classList.add("active");
      btnPersp.classList.remove("active");
    });

    // Space View:
    const space = d.getElementById("spaceMode");
    space.addEventListener("change", () => {
      Camera.spaceMode = parseInt(space.value);
    });
  },

  updateEye() {
    const th = Camera.theta * Math.PI / 180;
    const ph = Camera.phi * Math.PI / 180;
    Camera.eye = [
      Camera.dist * Math.cos(ph) * Math.sin(th),
      Camera.dist * Math.sin(ph),
      Camera.dist * Math.cos(ph) * Math.cos(th)
    ];
  },

  getViewMatrix() {
    Camera.updateEye();
    return Matrix.mat4LookAt(Camera.eye, Camera.target, Camera.up);
  },

  getProjection() {
    const canvas = document.getElementById("glcanvas");
    Camera.aspect = canvas.width / canvas.height;
    if (Camera.projMode === "persp") {
      return Matrix.mat4Perspective(Camera.fov, Camera.aspect, Camera.near, Camera.far);
    } else {
      const h = 5, w = h * Camera.aspect;
      const m = Matrix.mat4Identity();
      m[0] = 1/w; m[5] = 1/h;
      m[10] = -2/(Camera.far - Camera.near);
      m[14] = -(Camera.far + Camera.near)/(Camera.far - Camera.near);
      return m;
    }
  },

  drawAxes(gl, program, uModelLoc, uViewLoc, uProjLoc, viewMatrix, projMatrix) {
    if (!Camera.showAxes) return;
    const pos = [0,0,0, 3,0,0, 0,0,0, 0,3,0, 0,0,0, 0,0,3];
    const col = [1,0,0, 1,0,0, 0,1,0, 0,1,0, 0,0,1, 0,0,1];
    const pb = gl.createBuffer(), cb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, cb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);

    gl.uniformMatrix4fv(uModelLoc, false, Matrix.mat4Identity());
    gl.uniformMatrix4fv(uViewLoc, false, viewMatrix);
    gl.uniformMatrix4fv(uProjLoc, false, projMatrix);

    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.vertexAttribPointer(program.aPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(program.aPosition);

    gl.bindBuffer(gl.ARRAY_BUFFER, cb);
    gl.vertexAttribPointer(program.aColor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(program.aColor);

    gl.drawArrays(gl.LINES, 0, pos.length/3);
  },

   drawFrustum(gl, program, uModelLoc, uViewLoc, uProjLoc, uSpaceModeLoc, viewMatrix, projMatrix) {
    if (!Camera.showFrustum) return;

    const near = 1.0;
    const fovRad = Camera.fov * Math.PI / 180;
    const h = Math.tan(fovRad / 2) * near;
    const w = h * Camera.aspect;

    const eye = Camera.eye;
    const forward = normalize(sub(Camera.target, Camera.eye));
    const right = normalize(cross(forward, Camera.up));
    const upv = normalize(cross(right, forward));

    const nearCenter = [
        eye[0] + forward[0]*near,
        eye[1] + forward[1]*near,
        eye[2] + forward[2]*near
    ];

    const pts = [
        // part for eye 
        eye[0], eye[1], eye[2],
        // near plane corners
        nearCenter[0] - w*right[0] + h*upv[0],
        nearCenter[1] - w*right[1] + h*upv[1],
        nearCenter[2] - w*right[2] + h*upv[2],

        nearCenter[0] + w*right[0] + h*upv[0],
        nearCenter[1] + w*right[1] + h*upv[1],
        nearCenter[2] + w*right[2] + h*upv[2],

        nearCenter[0] + w*right[0] - h*upv[0],
        nearCenter[1] + w*right[1] - h*upv[1],
        nearCenter[2] + w*right[2] - h*upv[2],

        nearCenter[0] - w*right[0] - h*upv[0],
        nearCenter[1] - w*right[1] - h*upv[1],
        nearCenter[2] - w*right[2] - h*upv[2]
    ];

    const lines = [0,1,0,2,0,3,0,4,1,2,2,3,3,4,4,1];
    const pos = [], col = [];
    for (let i = 0; i < lines.length; i++) {
        const idx = lines[i];
        pos.push(pts[3*idx], pts[3*idx+1], pts[3*idx+2]);
        col.push(0.8, 0.8, 0.8);
    }

    const pb = gl.createBuffer(), cb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, cb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);

    gl.uniformMatrix4fv(uModelLoc, false, Matrix.mat4Identity());
    gl.uniformMatrix4fv(uViewLoc, false, viewMatrix);
    gl.uniformMatrix4fv(uProjLoc, false, projMatrix);
    gl.uniform1i(uSpaceModeLoc, Camera.spaceMode);

    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.vertexAttribPointer(program.aPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(program.aPosition);

    gl.bindBuffer(gl.ARRAY_BUFFER, cb);
    gl.vertexAttribPointer(program.aColor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(program.aColor);

    gl.drawArrays(gl.LINES, 0, pos.length / 3);

    function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
    function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
    function normalize(v){const l=Math.hypot(v[0],v[1],v[2]);return [v[0]/l,v[1]/l,v[2]/l];}
    }

}
