// js/bezier.js
// Bézier curve module — 
// Handles control points, drawing, and animation.
// Logic of Part D. 

const Bezier = {
    controlPoints: [
        [-4, 0, 0],
        [-2, 2, 0],
        [2, -2, 0],
        [4, 0, 0]
    ],
    show: true,
    animate: false,
    t: 0.0,
    speed: 0.5,

    initUI: function() {
        const d = document;
        const showBox = d.getElementById("showBezier");
        const animBox = d.getElementById("animBezier");
        const tSlider = d.getElementById("bezierT");
        const speedSlider = d.getElementById("bezierSpeed");

        showBox.addEventListener("change", () => Bezier.show = showBox.checked);
        animBox.addEventListener("change", () => Bezier.animate = animBox.checked);

        tSlider.addEventListener("input", () => {
            Bezier.t = parseFloat(tSlider.value);
            d.getElementById("bezierTVal").textContent = Bezier.t.toFixed(2);
        });

        speedSlider.addEventListener("input", () => {
            Bezier.speed = parseFloat(speedSlider.value);
            d.getElementById("bezierSpeedVal").textContent = Bezier.speed.toFixed(1);
        });
    },

    update: function(dt) {
        if (Bezier.animate) {
            Bezier.t += dt * Bezier.speed * 0.2;
            if (Bezier.t > 1) Bezier.t = 0;
            document.getElementById("bezierT").value = Bezier.t;
            document.getElementById("bezierTVal").textContent = Bezier.t.toFixed(2);
        }
    },

    getCurrentPoint: function() {
        const t = Bezier.t;
        const p = Bezier.controlPoints;
        const u = 1 - t;
        const b0 = u*u*u;
        const b1 = 3*u*u*t;
        const b2 = 3*u*t*t;
        const b3 = t*t*t;
        return [
            b0*p[0][0] + b1*p[1][0] + b2*p[2][0] + b3*p[3][0],
            b0*p[0][1] + b1*p[1][1] + b2*p[2][1] + b3*p[3][1],
            b0*p[0][2] + b1*p[1][2] + b2*p[2][2] + b3*p[3][2]
        ];
    },

    draw: function(gl, program, uModelLoc, uViewLoc, uProjLoc, viewMatrix, projMatrix) {
        if (!Bezier.show) return;

        // To computes curve samples
        const samples = 50;
        const positions = [];
        const colors = [];

        for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            const pt = Bezier.getPointAt(t);
            positions.push(pt[0], pt[1], pt[2]);
            colors.push(1, 1, 0); // yellow curve 
        }

        // To control polygon
        for (let i = 0; i < Bezier.controlPoints.length - 1; i++) {
            const a = Bezier.controlPoints[i];
            const b = Bezier.controlPoints[i + 1];
            positions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
            colors.push(0.6, 0.6, 0.6, 0.6, 0.6, 0.6);
        }

        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

        const colBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);

        gl.uniformMatrix4fv(uModelLoc, false, Matrix.mat4Identity());
        gl.uniformMatrix4fv(uViewLoc, false, viewMatrix);
        gl.uniformMatrix4fv(uProjLoc, false, projMatrix);

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.vertexAttribPointer(program.aPosition, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(program.aPosition);

        gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
        gl.vertexAttribPointer(program.aColor, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(program.aColor);

        gl.drawArrays(gl.LINE_STRIP, 0, samples + 1); // curve
        gl.drawArrays(gl.LINES, samples + 1, (Bezier.controlPoints.length - 1) * 2); // polygon
    },

    getPointAt: function(t) {
        const p = Bezier.controlPoints;
        const u = 1 - t;
        const b0 = u*u*u;
        const b1 = 3*u*u*t;
        const b2 = 3*u*t*t;
        const b3 = t*t*t;
        return [
            b0*p[0][0] + b1*p[1][0] + b2*p[2][0] + b3*p[3][0],
            b0*p[0][1] + b1*p[1][1] + b2*p[2][1] + b3*p[3][1],
            b0*p[0][2] + b1*p[1][2] + b2*p[2][2] + b3*p[3][2]
        ];
    }
};
