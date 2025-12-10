// js/matrix.js
// Basic 4x4 Matrix

const Matrix = {
    mat4Identity: function() {
        return new Float32Array([
            1,0,0,0,
            0,1,0,0,
            0,0,1,0,
            0,0,0,1
        ]);
    },

    mat4Translate: function(m, tx, ty, tz) {
        const t = Matrix.mat4Identity();
        t[12] = tx; t[13] = ty; t[14] = tz;
        return Matrix.mat4Multiply(m, t);
    },

    mat4Scale: function(m, sx, sy, sz) {
        const s = Matrix.mat4Identity();
        s[0] = sx; s[5] = sy; s[10] = sz;
        return Matrix.mat4Multiply(m, s);
    },

    mat4RotateX: function(m, deg) {
        const r = Matrix.mat4Identity();
        const c = Math.cos(deg * Math.PI / 180);
        const s = Math.sin(deg * Math.PI / 180);
        r[5] = c; r[6] = s;
        r[9] = -s; r[10] = c;
        return Matrix.mat4Multiply(m, r);
    },

    mat4RotateY: function(m, deg) {
        const r = Matrix.mat4Identity();
        const c = Math.cos(deg * Math.PI / 180);
        const s = Math.sin(deg * Math.PI / 180);
        r[0] = c; r[2] = -s;
        r[8] = s; r[10] = c;
        return Matrix.mat4Multiply(m, r);
    },

    mat4RotateZ: function(m, deg) {
        const r = Matrix.mat4Identity();
        const c = Math.cos(deg * Math.PI / 180);
        const s = Math.sin(deg * Math.PI / 180);
        r[0] = c; r[1] = s;
        r[4] = -s; r[5] = c;
        return Matrix.mat4Multiply(m, r);
    },

    mat4Multiply: function(a, b) {
        const r = new Float32Array(16);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                r[i*4+j] =
                    a[i*4+0]*b[0*4+j] +
                    a[i*4+1]*b[1*4+j] +
                    a[i*4+2]*b[2*4+j] +
                    a[i*4+3]*b[3*4+j];
            }
        }
        return r;
    },

    mat4Perspective: function(fov, aspect, near, far) {
        const f = 1.0 / Math.tan((fov * Math.PI / 180) / 2);
        const nf = 1 / (near - far);
        const m = Matrix.mat4Identity();
        m[0] = f / aspect;
        m[5] = f;
        m[10] = (far + near) * nf;
        m[11] = -1;
        m[14] = (2 * far * near) * nf;
        m[15] = 0;
        return m;
    },

    mat4LookAt: function(eye, target, up) {
        const z = normalize(subtract(eye, target));
        const x = normalize(cross(up, z));
        const y = cross(z, x);
        const m = Matrix.mat4Identity();
        m[0]=x[0]; m[4]=x[1]; m[8]=x[2];
        m[1]=y[0]; m[5]=y[1]; m[9]=y[2];
        m[2]=z[0]; m[6]=z[1]; m[10]=z[2];
        m[12]=-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]);
        m[13]=-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]);
        m[14]=-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]);
        return m;

        function subtract(a, b){ return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
        function cross(a, b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
        function normalize(v){ const l=Math.hypot(v[0],v[1],v[2]); return [v[0]/l,v[1]/l,v[2]/l]; }
    }
};
