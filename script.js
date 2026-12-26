
const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");

const W = 900;
const H = 1100;
const D = Math.min(devicePixelRatio || 1, 2);

canvas.width = W * D;
canvas.height = H * D;
ctx.scale(D, D);

const reduced = matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

// =======================================
// VECTOR MATHEMATICS
// =======================================

const clamp = (a, l = 0, h = 1) =>
    Math.max(l, Math.min(h, a));

const mix = (a, b, t) => a + (b - a) * t;

const lerp = (a, b, t) =>
    a.map((v, i) => mix(v, b[i], t));

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);

const dot = (a, b) =>
    a.reduce((s, v, i) => s + v * b[i], 0);

const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
];

const norm = a =>
    mul(a, 1 / (Math.hypot(...a) || 1));

const rgb = s =>
    s.match(/\w\w/g).map(v => parseInt(v, 16));

// =======================================
// 3D LIGHTING
// =======================================

const lights = [
    norm([-0.55, -0.8, 1]),
    norm([0.8, -0.2, 0.55])
];

const pix = new Uint8ClampedArray(W * H * 4);

const depth = new Float32Array(W * H)
    .fill(-1e9);

const kind = new Uint8Array(W * H);

// =======================================
// TRIANGLE RENDERER
// =======================================

function triangle(a, b, c, id) {

    const [x0, y0, z0] = a.p;
    const [x1, y1, z1] = b.p;
    const [x2, y2, z2] = c.p;

    const den =
        (y1 - y2) * (x0 - x2) +
        (x2 - x1) * (y0 - y2);

    if (Math.abs(den) < 1e-7) return;

    const xl = Math.max(
        0, Math.floor(Math.min(x0, x1, x2))
    );

    const xr = Math.min(
        W - 1, Math.ceil(Math.max(x0, x1, x2))
    );

    const yl = Math.max(
        0, Math.floor(Math.min(y0, y1, y2))
    );

    const yr = Math.min(
        H - 1, Math.ceil(Math.max(y0, y1, y2))
    );

    for (let y = yl; y <= yr; y++) {

        for (let x = xl; x <= xr; x++) {

            const u = (
                (y1 - y2) * (x + 0.5 - x2) +
                (x2 - x1) * (y + 0.5 - y2)
            ) / den;

            const v = (
                (y2 - y0) * (x + 0.5 - x2) +
                (x0 - x2) * (y + 0.5 - y2)
            ) / den;

            const w = 1 - u - v;

            if (
                u < -0.001 ||
                v < -0.001 ||
                w < -0.001
            ) continue;

            const z = u * z0 + v * z1 + w * z2;
            const i = y * W + x;

            if (z <= depth[i]) continue;

            depth[i] = z;
            kind[i] = id;

            const k = i * 4;

            for (let q = 0; q < 3; q++) {

                pix[k + q] =
                    u * a.c[q] +
                    v * b.c[q] +
                    w * c.c[q];
            }

            pix[k + 3] = 255;
        }
    }
}

// =======================================
// CURVED SURFACES
// =======================================

function surface(fn, color, id, nu = 30, nv = 20) {

    const g = [];

    for (let i = 0; i <= nu; i++) {

        g[i] = [];

        for (let j = 0; j <= nv; j++) {

            const t = i / nu;
            const s = j / nv;

            const p = fn(t, s);

            const p1 = fn(clamp(t + 0.002), s);
            const p0 = fn(clamp(t - 0.002), s);

            const q1 = fn(t, clamp(s + 0.002));
            const q0 = fn(t, clamp(s - 0.002));

            let n = norm(
                cross(sub(p1, p0), sub(q1, q0))
            );

            if (n[2] < 0) n = mul(n, -1);

            const shade =
                0.37 +
                0.66 * Math.max(0, dot(n, lights[0])) +
                0.16 * Math.max(0, dot(n, lights[1]));

            const spec =
                0.11 * Math.pow(
                    Math.max(
                        0,
                        dot(n, norm(add(lights[0], [0, 0, 1])))
                    ),
                    14
                );

            const base = color(t, s);

            g[i][j] = {
                p,
                c: base.map(v =>
                    Math.min(255, v * shade + 255 * spec)
                )
            };
        }
    }

    for (let i = 0; i < nu; i++) {

        for (let j = 0; j < nv; j++) {

            triangle(
                g[i][j],
                g[i + 1][j],
                g[i][j + 1],
                id
            );

            triangle(
                g[i + 1][j],
                g[i + 1][j + 1],
                g[i][j + 1],
                id
            );
        }
    }
}

// =======================================
// 20 TULIPS
// =======================================

const plants = [

    // Rear crown
    [278, 303, 0, 1.15, -0.22, 0.29, "a13666", "ffc3d9"],
    [404, 268, 0, 1.24, -0.08, 0.34, "ad3765", "ffd3de"],
    [531, 273, 0, 1.24, 0.08, 0.34, "9c2957", "ffc3d7"],
    [647, 315, 0, 1.14, 0.23, 0.33, "9a6b46", "ffe6c4"],

    // Second row
    [178, 412, 30, 1.10, -0.33, 0.32, "79467e", "e5c4f4"],
    [301, 386, 30, 1.20, -0.15, 0.38, "b83a68", "ffc8d9"],
    [435, 376, 35, 1.24, 0.02, 0.37, "ae4169", "ffd0df"],
    [565, 388, 30, 1.21, 0.13, 0.40, "9c4386", "efc9ed"],
    [701, 425, 30, 1.10, 0.31, 0.34, "ad4b70", "ffc8da"],

    // Third row
    [157, 530, 62, 1.09, -0.35, 0.40, "ac5278", "ffccdf"],
    [270, 500, 62, 1.18, -0.22, 0.40, "b6325e", "ffc1da"],
    [389, 496, 65, 1.25, -0.08, 0.42, "ac7554", "ffdfc0"],
    [513, 490, 65, 1.22, 0.07, 0.42, "9e3766", "ffbdd5"],
    [635, 507, 62, 1.18, 0.19, 0.40, "86478f", "e9c3f5"],
    [745, 531, 62, 1.06, 0.33, 0.38, "a64a70", "fdd1df"],

    // Front cluster
    [218, 622, 95, 1.16, -0.25, 0.46, "a92f61", "ffc8dd"],
    [338, 612, 95, 1.22, -0.11, 0.45, "ac3b70", "ffc6da"],
    [453, 594, 100, 1.25, 0.01, 0.46, "82488d", "e9c7fa"],
    [571, 605, 95, 1.23, 0.11, 0.45, "b64a71", "ffd1dc"],
    [685, 619, 95, 1.14, 0.23, 0.46, "bd805e", "ffe6ce"]
];

// =======================================
// TYPOGRAPHIC TEXTURES
// =======================================

function reset() {
    pix.fill(0);
    depth.fill(-1e9);
    kind.fill(0);
}

function mosaic() {

    let l = W;
    let r = 0;
    let top = H;
    let bottom = 0;

    for (let y = 0; y < H; y++) {

        for (let x = 0; x < W; x++) {

            if (kind[y * W + x]) {

                l = Math.min(l, x);
                r = Math.max(r, x);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y);
            }
        }
    }

    l = Math.max(0, l - 4);
    top = Math.max(0, top - 4);
    r = Math.min(W - 1, r + 4);
    bottom = Math.min(H - 1, bottom + 4);

    const w = r - l + 1;
    const h = bottom - top + 1;

    const raw = document.createElement("canvas");

    raw.width = w;
    raw.height = h;

    const rc = raw.getContext("2d");
    const im = rc.createImageData(w, h);

    for (let y = 0; y < h; y++) {

        im.data.set(
            pix.subarray(
                ((y + top) * W + l) * 4,
                ((y + top) * W + l + w) * 4
            ),
            y * w * 4
        );
    }

    rc.putImageData(im, 0, 0);

    const art = document.createElement("canvas");

    art.width = w * 2;
    art.height = h * 2;

    const ac = art.getContext("2d");

    ac.scale(2, 2);

    ac.drawImage(raw, 0, 0);

    ac.globalCompositeOperation = "source-in";
    ac.fillStyle = "#100d17";
    ac.fillRect(0, 0, w, h);

    ac.globalCompositeOperation = "source-over";
    ac.globalAlpha = 0.59;
    ac.drawImage(raw, 0, 0);
    ac.globalAlpha = 1;

    ac.font = "bold 5.5px monospace";
    ac.textBaseline = "top";

    const words = [
        "",
        "tulip ",
        "leaf ",
        "paper ",
        "love "
    ];

    for (let y = 0, row = 0; y < h; y += 5.5, row++) {

        for (
            let x = 0, col = 0;
            x < w;
            x += 3.35, col++
        ) {

            const i =
                (top + Math.min(
                    h - 1, Math.round(y + 2.5)
                )) * W +
                l + Math.min(w - 1, Math.round(x + 1.5));

            if (!kind[i]) continue;

            const k = i * 4;
            const word = words[kind[i]];

            const letter =
                word[(col + row * 2) % word.length];

            ac.fillStyle = "rgb(" +
                [0, 1, 2].map(q =>
                    Math.round(
                        Math.min(255, pix[k + q] * 1.16 + 8)
                    )
                ).join(",") + ")";

            ac.fillText(letter, x, y);
        }
    }

    return { art, l, top, w, h };
}

function drawAsset(a) {

    ctx.drawImage(
        a.art, a.l, a.top, a.w, a.h
    );
}

// =======================================
// FLEXIBLE STEMS
// =======================================

function drawStem(x, y, index) {

    const endX =
        450 + (index - (plants.length - 1) / 2) * 2.8;

    const endY = 900;

    const c1x = x + (450 - x) * 0.15;
    const c1y = y + 160;

    const c2x = endX;
    const c2y = 660;

    ctx.save();

    ctx.beginPath();
    ctx.moveTo(x, y);

    ctx.bezierCurveTo(
        c1x, c1y,
        c2x, c2y,
        endX, endY
    );

    const grad = ctx.createLinearGradient(
        x, y, endX, endY
    );

    grad.addColorStop(0, "#8ba671");
    grad.addColorStop(1, "#344a2c");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.font = "6px monospace";
    ctx.fillStyle = "#a8c78a";

    const point = t => {

        const u = 1 - t;

        return [
            u ** 3 * x +
            3 * u * u * t * c1x +
            3 * u * t * t * c2x +
            t ** 3 * endX,

            u ** 3 * y +
            3 * u * u * t * c1y +
            3 * u * t * t * c2y +
            t ** 3 * endY
        ];
    };

    for (let t = 0, i = 0; t < 1; t += 0.012, i++) {

        const a = point(t);
        const b = point(Math.min(t + 0.01, 1));

        ctx.save();
        ctx.translate(...a);

        ctx.rotate(
            Math.atan2(b[1] - a[1], b[0] - a[0])
        );

        ctx.fillText("stem "[i % 5], 0, 1);

        ctx.restore();
    }

    ctx.restore();
}

// =======================================
// NATURAL LEAVES
// =======================================

function leaf(x, y, z, dx, dy, w) {

    const dir = norm([dx, dy, 0]);
    const side = [-dir[1], dir[0], 0];

    surface((t, s) => {

        const u = 2 * s - 1;

        const width =
            w * Math.pow(Math.sin(Math.PI * t), 0.80);

        const mid = [
            x + dx * t + 28 * Math.sin(t * Math.PI),
            y + dy * t,
            z + 23 * Math.sin(t * Math.PI)
        ];

        return add(

            add(mid, mul(side, u * width)),

            [
                0,
                0,
                18 * (1 - u * u) *
                Math.sin(Math.PI * t) + 7 * u * t
            ]
        );

    }, (t, s) => lerp(

        [30, 68, 35],
        [143, 181, 100],

        Math.pow(
            1 - Math.abs(s - 0.47) * 1.65, 2
        ) * 0.7 + 0.15 * Math.sin(Math.PI * t)

    ), 2, 26, 16);
}

// =======================================
// 3D TULIP PETALS
// =======================================

function flower(f, i) {

    const [
        x, y, z, size,
        angle, tilt, dark, light
    ] = f;

    const origin = [x, y, z];

    const R = [
        Math.cos(angle),
        Math.sin(angle),
        0
    ];

    const A = norm([
        Math.sin(angle) * Math.sqrt(1 - tilt * tilt),
        -Math.cos(angle) * Math.sqrt(1 - tilt * tilt),
        tilt
    ]);

    const B = cross(A, R);

    const col0 = rgb(dark);
    const col1 = rgb(light);

    for (let layer = 0; layer < 2; layer++) {

        for (let k = 0; k < 3; k++) {

            const th =
                k * 2 * Math.PI / 3 +
                layer * Math.PI / 3 +
                i * 0.53;

            const fn = (t, v) => {

                const s = v * 2 - 1;

                const arc = (
                    0.16 +
                    1.12 * Math.pow(
                        Math.sin(Math.PI * t), 0.42
                    )
                ) * (layer ? 0.94 : 1);

                const phi = th + arc * s;

                const r = size * (

                    6 +

                    (layer ? 43 : 57) *
                    Math.pow(
                        Math.sin(t * Math.PI * 0.65),
                        0.93
                    ) -

                    12 * t ** 6 +

                    (5 + 3 * Math.sin(th)) *
                    s * s * Math.sin(Math.PI * t)
                );

                const height = size * (

                    t * (layer ? 145 : 132) -
                    24 * s * s * t ** 2 +
                    2 * Math.sin(phi * 5 + i) * t ** 5
                );

                return add(

                    origin,

                    add(
                        mul(A, height),

                        add(
                            mul(R, r * Math.cos(phi)),
                            mul(B, r * Math.sin(phi))
                        )
                    )
                );
            };

            surface(fn, (t, s) => {

                const edge =
                    Math.pow(Math.abs(s * 2 - 1), 5);

                const rib =
                    0.055 * Math.sin(
                        s * 76 + Math.sin(t * 7)
                    );

                return lerp(
                    col0,
                    col1,
                    clamp(
                        0.13 +
                        0.72 * t +
                        0.16 * edge +
                        rib -
                        (layer ? 0.08 : 0)
                    )
                );

            }, 1, 32, 22);
        }
    }

    // Tulip stamens

    for (let k = 0; k < 5; k++) {

        const angle = k * Math.PI * 2 / 5;

        const at = add(
            origin,

            add(
                mul(A, size * 96),

                add(
                    mul(R, 7 * Math.cos(angle)),
                    mul(B, 7 * Math.sin(angle))
                )
            )
        );

        surface((t, s) => {

            const phi = s * Math.PI * 2;

            return add(
                at,

                add(
                    mul(A, 9 * Math.cos(t * Math.PI)),

                    add(
                        mul(
                            R,
                            3.5 * Math.sin(t * Math.PI)
                            * Math.cos(phi)
                        ),

                        mul(
                            B,
                            3.5 * Math.sin(t * Math.PI)
                            * Math.sin(phi)
                        )
                    )
                )
            );

        }, () => [232, 184, 79], 1, 7, 10);
    }
}

// =======================================
// GENERATE FLOWERS AND FOLIAGE
// =======================================

const sprites = plants.map((f, i) => {

    reset();

    flower(f, i);

    return mosaic();
});

reset();

leaf(395, 787, -5, -190, -400, 34);
leaf(510, 784, 3, 215, -395, 35);
leaf(430, 787, 15, -285, -245, 28);
leaf(478, 811, 22, 286, -260, 29);
leaf(434, 818, 50, -73, -330, 31);
leaf(465, 820, 55, 140, -330, 34);

const foliage = mosaic();

reset();

// =======================================
// IVORY FLORIST WRAPPING
// =======================================

function paperPanel(
    tl, tr, bl, br,
    shade, crease = 24
) {

    const light = [250, 242, 228];
    const shadow = [160, 135, 115];

    surface((t, s) => {

        const p = lerp(
            lerp(tl, tr, s),
            lerp(bl, br, s),
            t
        );

        p[2] +=
            crease *
            (1 - Math.abs(2 * s - 1)) *
            (0.4 + 0.6 * (1 - t));

        return p;

    }, (t, s) => {

        const fold = Math.abs(s - 0.47);

        const value = clamp(
            shade +
            0.18 * Math.sin(s * Math.PI) +
            0.14 * t -
            0.17 * Math.exp(-fold * fold * 180)
        );

        return lerp(shadow, light, value);

    }, 3, 32, 24);
}

// =======================================
// TALL BACK WRAPPING
// =======================================

paperPanel(
    [60, 280, -115],
    [230, 125, -110],
    [390, 785, -100],
    [460, 790, -100],
    0.70, 35
);

paperPanel(
    [145, 145, -85],
    [350, 44, -85],
    [400, 785, -85],
    [465, 795, -85],
    0.78, 32
);

paperPanel(
    [320, 57, -72],
    [574, 38, -72],
    [420, 785, -72],
    [482, 790, -72],
    0.87, 27
);

paperPanel(
    [555, 53, -60],
    [748, 149, -60],
    [435, 790, -60],
    [510, 785, -60],
    0.79, 31
);

paperPanel(
    [680, 125, -45],
    [845, 279, -45],
    [445, 795, -45],
    [515, 785, -45],
    0.74, 36
);

const backWrap = mosaic();

reset();

// =======================================
// GATHERED IVORY BASE
// =======================================

paperPanel(
    [409, 786, 115],
    [491, 789, 115],
    [334, 948, 120],
    [566, 948, 120],
    0.83, 22
);

paperPanel(
    [410, 790, 130],
    [451, 792, 130],
    [346, 949, 135],
    [449, 949, 135],
    0.67, 30
);

paperPanel(
    [449, 792, 131],
    [491, 790, 130],
    [449, 949, 135],
    [555, 949, 135],
    0.86, 32
);

// =======================================
// LAYERED FRONT WRAPPING
// =======================================

paperPanel(
    [65, 493, 130],
    [266, 574, 129],
    [414, 789, 130],
    [470, 791, 130],
    0.92, 40
);

paperPanel(
    [634, 574, 133],
    [835, 493, 136],
    [435, 791, 132],
    [490, 789, 133],
    0.86, 40
);

paperPanel(
    [113, 587, 143],
    [340, 654, 146],
    [415, 791, 143],
    [468, 795, 143],
    0.79, 32
);

paperPanel(
    [560, 655, 150],
    [788, 587, 147],
    [433, 795, 150],
    [487, 791, 150],
    0.91, 33
);

paperPanel(
    [230, 623, 163],
    [421, 689, 163],
    [423, 793, 163],
    [466, 797, 163],
    0.86, 30
);

paperPanel(
    [476, 689, 168],
    [669, 625, 165],
    [438, 797, 168],
    [477, 793, 168],
    0.75, 29
);

// Center folds

paperPanel(
    [350, 667, 177],
    [460, 740, 177],
    [435, 798, 177],
    [467, 799, 177],
    0.90, 20
);

paperPanel(
    [447, 730, 179],
    [551, 661, 178],
    [438, 799, 179],
    [476, 797, 179],
    0.83, 23
);

// =======================================
// RED SATIN RIBBON
// =======================================

const redShadow = [79, 4, 17];
const redLight = [255, 47, 59];

for (const side of [-1, 1]) {

    // Long ribbon tails

    surface((t, s) => {

        const u = s - 0.5;

        return [

            450 +
            side * (12 + 61 * t) +
            u * (41 - 7 * t),

            798 +
            t * 139 +
            u * 16 * t,

            200 +
            10 * Math.sin(t * Math.PI) +
            7 * Math.cos(s * Math.PI)
        ];

    }, (t, s) => lerp(

        redShadow,
        redLight,

        0.38 +
        0.56 * Math.sin(s * Math.PI)

    ), 4, 28, 16);

    // Ribbon loops

    surface((t, s) => {

        const a = t * 2 * Math.PI;
        const bulge = Math.sin(t * Math.PI);

        const w =
            (s - 0.5) * (16 + 37 * bulge);

        return [

            450 + side * 108 * bulge,

            792 -
            45 * bulge +
            19 * Math.sin(a) + w,

            218 +
            27 * Math.sin(a) +
            10 * Math.sin(s * Math.PI)
        ];

    }, (t, s) => lerp(

        redShadow,
        redLight,

        0.29 +
        0.55 * Math.sin(s * Math.PI) +
        0.12 * Math.sin(t * Math.PI)

    ), 4, 42, 18);
}

// Ribbon knot

surface((t, s) => [

    434 + 32 * s,

    774 + 35 * t,

    247 +
    10 * Math.sin(s * Math.PI) *
    Math.sin(t * Math.PI)

], (t, s) => lerp(

    [108, 5, 16],
    [246, 35, 46],

    0.36 + 0.55 * Math.sin(s * Math.PI)

), 4, 16, 16);

const wrap = mosaic();

// =======================================
// PERSONAL DEDICATION
// =======================================

function dedication() {

    ctx.save();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const g = ctx.createLinearGradient(
        220, 965, 680, 1005
    );

    g.addColorStop(0, "#da8db0");
    g.addColorStop(0.5, "#fff0f6");
    g.addColorStop(1, "#da8db0");

    ctx.fillStyle = g;
    ctx.font = "bold italic 43px Georgia";

    ctx.shadowColor = "#ee92b8";
    ctx.shadowBlur = 10;

    ctx.fillText(
        "For you, Mimi.",
        450, 989, 810
    );

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#f5dce9";
    ctx.font = "italic 23px Georgia";

    ctx.fillText(
        "I know how much you love tulips.",
        450, 1034, 810
    );

    ctx.fillStyle = "#bda4ae";
    ctx.font = "16px Georgia";

    ctx.fillText(
        "Flowers that will never wilt.",
        450, 1070, 810
    );

    ctx.restore();
}

// =======================================
// GENTLE SWAY ANIMATION
// =======================================

let start = null;

function animate(now) {

    if (start === null) start = now;

    const t = reduced
        ? 0
        : (now - start) / 1000;

    ctx.clearRect(0, 0, W, H);

    const bg = ctx.createRadialGradient(
        450, 380, 0,
        450, 500, 690
    );

    bg.addColorStop(0, "#20131f");
    bg.addColorStop(1, "#09080e");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const poses = plants.map((f, i) => ({

        x:
            f[0] +
            Math.sin(t * 0.9 + i * 0.75) * 9,

        y:
            f[1] +
            Math.sin(t * 0.9 + i) * 2.5,

        rotation:
            Math.sin(t * 0.9 + i * 0.75) * 0.052

    }));

    // Back wrapping

    drawAsset(backWrap);

    // Flexible stems

    poses.forEach((p, i) => {
        drawStem(p.x, p.y, i);
    });

    // Leaves

    drawAsset(foliage);

    // Each tulip sways independently

    plants.forEach((f, i) => {

        const p = poses[i];
        const a = sprites[i];

        ctx.save();

        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.translate(-f[0], -f[1]);

        drawAsset(a);

        ctx.restore();
    });

    // Ivory front wrapping and red ribbon

    drawAsset(wrap);

    // Dedication

    dedication();

    if (!reduced) {
        requestAnimationFrame(animate);
    }
}

requestAnimationFrame(animate);
