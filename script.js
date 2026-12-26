
// ========================================
// DIGITAL TULIPS FOR YOU
// ========================================

const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");

const W = 900;
const H = 1000;

const dpr = Math.min(window.devicePixelRatio || 1, 2);

canvas.width = W * dpr;
canvas.height = H * dpr;

ctx.scale(dpr, dpr);

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

// ========================================
// PERSONALIZED MESSAGE
// Change these words to your own message
// ========================================

const message = "For you, always.";
const subtitle = "Flowers that will never wilt.";

// ========================================
// FLOWER CONFIGURATION
// ========================================

const flowers = [
    {
        x: 215,
        y: 360,
        size: 0.95,
        angle: -0.32,
        colors: ["#7748a2", "#c792ff", "#eed8ff"]
    },
    {
        x: 320,
        y: 265,
        size: 1.05,
        angle: -0.18,
        colors: ["#942d62", "#ff80b5", "#ffcae0"]
    },
    {
        x: 450,
        y: 210,
        size: 1.15,
        angle: 0,
        colors: ["#af5261", "#ffa8b2", "#ffe2d9"]
    },
    {
        x: 580,
        y: 265,
        size: 1.04,
        angle: 0.18,
        colors: ["#a97527", "#f8cf79", "#fff0bc"]
    },
    {
        x: 685,
        y: 360,
        size: 0.93,
        angle: 0.34,
        colors: ["#944878", "#ed9ace", "#ffe1f4"]
    },
    {
        x: 345,
        y: 425,
        size: 1.03,
        angle: -0.10,
        colors: ["#b43e72", "#ff89ba", "#ffd5e8"]
    },
    {
        x: 555,
        y: 425,
        size: 1.03,
        angle: 0.10,
        colors: ["#98566c", "#ffb3c7", "#fff0e9"]
    }
];

// ========================================
// TYPOGRAPHIC TEXTURE GENERATOR
// ========================================

function wordFill(c, path, word, colors, bounds, size = 7) {

    const [x, y, w, h] = bounds;

    const gradient = c.createLinearGradient(
        x,
        y + h,
        x + w * 0.6,
        y
    );

    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(0.5, colors[1]);
    gradient.addColorStop(1, colors[2]);

    c.save();

    c.fillStyle = "#17101c";
    c.fill(path);

    c.globalAlpha = 0.18;
    c.fillStyle = gradient;
    c.fill(path);

    c.globalAlpha = 1;

    c.clip(path);

    c.fillStyle = gradient;
    c.font = `${size}px monospace`;
    c.textBaseline = "top";

    const unit = word + " ";
    const spacing = c.measureText(unit).width;

    const line = unit.repeat(
        Math.ceil(w / spacing) + 3
    );

    for (
        let row = 0;
        row < h / (size + 2);
        row++
    ) {

        const offset = (row % 3) * spacing / 3;

        c.fillText(
            line,
            x - spacing + offset,
            y + row * (size + 2)
        );
    }

    c.restore();

    c.save();

    c.strokeStyle = colors[1];
    c.globalAlpha = 0.30;
    c.lineWidth = 0.7;

    c.stroke(path);

    c.restore();
}

// ========================================
// TULIP PETAL SHAPES
// ========================================

const backPetal = new Path2D(`
    M 0 5
    C -45 -10 -80 -70 -68 -135
    Q -35 -175 0 -155
    Q 35 -175 68 -135
    C 80 -70 45 -10 0 5
    Z
`);

const leftPetal = new Path2D(`
    M 0 8
    C -75 -5 -100 -85 -88 -145
    Q -45 -138 -18 -94
    C 4 -55 14 -18 0 8
    Z
`);

const rightPetal = new Path2D(`
    M 0 8
    C 75 -5 100 -85 88 -145
    Q 45 -138 18 -94
    C -4 -55 -14 -18 0 8
    Z
`);

const middlePetal = new Path2D(`
    M 0 10
    C -50 -12 -46 -75 -36 -112
    Q -15 -145 0 -168
    Q 15 -145 36 -112
    C 46 -75 50 -12 0 10
    Z
`);

// ========================================
// GENERATE FLOWER TEXTURES
// ========================================

function createFlowerSprite(flower) {

    const sprite = document.createElement("canvas");

    sprite.width = 480;
    sprite.height = 440;

    const c = sprite.getContext("2d");

    c.scale(2, 2);
    c.translate(120, 195);

    const bounds = [-105, -180, 210, 205];

    wordFill(
        c,
        backPetal,
        "petal",
        flower.colors,
        bounds,
        6
    );

    wordFill(
        c,
        leftPetal,
        "tulip",
        flower.colors,
        bounds,
        7
    );

    wordFill(
        c,
        rightPetal,
        "tulip",
        flower.colors,
        bounds,
        7
    );

    wordFill(
        c,
        middlePetal,
        "bloom",
        flower.colors,
        bounds,
        6.5
    );

    return sprite;
}

flowers.forEach(flower => {
    flower.sprite = createFlowerSprite(flower);
});

// ========================================
// BEZIER CURVE CALCULATION
// ========================================

function bezier(p0, p1, p2, p3, t) {

    const u = 1 - t;

    return {
        x:
            u * u * u * p0.x +
            3 * u * u * t * p1.x +
            3 * u * t * t * p2.x +
            t * t * t * p3.x,

        y:
            u * u * u * p0.y +
            3 * u * u * t * p1.y +
            3 * u * t * t * p2.y +
            t * t * t * p3.y
    };
}

// ========================================
// TULIP STEMS
// ========================================

function drawStem(x, y, index) {

    const start = { x, y };

    const end = {
        x: 450 + (index - 3) * 8,
        y: 850
    };

    const p1 = {
        x: x - 15,
        y: y + 160
    };

    const p2 = {
        x: end.x,
        y: 650
    };

    ctx.save();

    ctx.beginPath();

    ctx.moveTo(start.x, start.y);

    ctx.bezierCurveTo(
        p1.x,
        p1.y,
        p2.x,
        p2.y,
        end.x,
        end.y
    );

    ctx.strokeStyle = "#355d45";
    ctx.lineWidth = 3;
    ctx.stroke();

    const letters = "growlovegrowhope";

    ctx.font = "8px monospace";
    ctx.fillStyle = "#91cba0";

    for (let t = 0, i = 0; t < 1; t += 0.012, i++) {

        const p = bezier(
            start, p1, p2, end, t
        );

        const q = bezier(
            start,
            p1,
            p2,
            end,
            Math.min(t + 0.01, 1)
        );

        ctx.save();

        ctx.translate(p.x, p.y);

        ctx.rotate(
            Math.atan2(q.y - p.y, q.x - p.x)
        );

        ctx.fillText(
            letters[i % letters.length],
            0,
            0
        );

        ctx.restore();
    }

    ctx.restore();
}

// ========================================
// TYPOGRAPHIC LEAVES
// ========================================

const leafShape = new Path2D(`
    M 0 0
    Q -58 -90 -15 -220
    Q 62 -122 0 0
    Z
`);

const leafSprite = document.createElement("canvas");

leafSprite.width = 300;
leafSprite.height = 520;

const lc = leafSprite.getContext("2d");

lc.scale(2, 2);
lc.translate(75, 240);

wordFill(
    lc,
    leafShape,
    "leaf",
    ["#254e3d", "#65ad78", "#c5e3a0"],
    [-75, -230, 150, 240],
    6.5
);

function drawLeaf(x, y, rotation, size) {

    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(size, size);

    ctx.drawImage(
        leafSprite,
        -75,
        -240,
        150,
        260
    );

    ctx.restore();
}

// ========================================
// BOUQUET WRAPPING PAPER
// ========================================

const wrap = document.createElement("canvas");

wrap.width = W * 2;
wrap.height = H * 2;

const wc = wrap.getContext("2d");

wc.scale(2, 2);

const paperLeft = new Path2D(`
    M 230 615
    Q 330 690 460 745
    L 530 875
    L 380 895
    Z
`);

const paperRight = new Path2D(`
    M 670 615
    Q 560 690 440 745
    L 370 875
    L 520 895
    Z
`);

wordFill(
    wc,
    paperRight,
    "paper",
    ["#75564d", "#b69a87", "#f4dfc9"],
    [225, 600, 455, 310],
    8
);

wordFill(
    wc,
    paperLeft,
    "paper",
    ["#674c4c", "#c0a094", "#ffe4d0"],
    [225, 600, 455, 310],
    8
);

// ========================================
// PINK BOUQUET RIBBON
// ========================================

const ribbon = new Path2D(`
    M 450 790

    C 380 705 320 770 380 805
    Q 415 815 450 790

    C 520 705 580 770 520 805
    Q 485 815 450 790
    Z

    M 445 795
    L 397 880
    L 425 866
    L 455 817
    Z

    M 455 795
    L 505 880
    L 477 866
    L 445 817
    Z
`);

wordFill(
    wc,
    ribbon,
    "love",
    ["#ac436e", "#ff97bc", "#ffe0ec"],
    [315, 700, 270, 190],
    7
);

// ========================================
// FLOATING LIGHT PARTICLES
// ========================================

const particles = Array.from(
    { length: 65 },
    () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        speed: 0.2 + Math.random() * 0.7,
        size: 0.5 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2
    })
);

function drawParticles(time) {

    particles.forEach(p => {

        const y =
            ((p.y - time * p.speed * 0.03) % H + H) % H;

        const x =
            p.x +
            Math.sin(time * 0.0007 + p.phase) * 17;

        ctx.save();

        ctx.globalAlpha =
            0.25 +
            Math.sin(time * 0.001 + p.phase) * 0.2;

        ctx.fillStyle = "#ffd6e6";
        ctx.shadowColor = "#ff9fc7";
        ctx.shadowBlur = 9;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    });
}

// ========================================
// BUTTERFLY ANIMATION
// ========================================

function butterfly(x, y, time, size) {

    ctx.save();

    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.rotate(-0.25);

    const flap =
        0.25 +
        Math.abs(Math.sin(time * 0.006)) * 0.75;

    ctx.scale(flap, 1);

    ctx.font = "8px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f9a8d4";

    for (let side of [-1, 1]) {

        ctx.save();

        ctx.scale(side, 1);

        const wing = new Path2D(`
            M 0 5
            C 10 -40 60 -40 43 -4
            Q 63 30 0 12
            Z
        `);

        ctx.clip(wing);

        for (let j = -35; j < 35; j += 9) {
            ctx.fillText("fly fly fly", 24, j);
        }

        ctx.restore();
    }

    ctx.restore();
}

// ========================================
// FLOATING PETALS
// ========================================

const floatingPetals = Array.from(
    { length: 12 },
    () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        speed: 0.3 + Math.random() * 0.6,
        rotation: Math.random() * Math.PI * 2,
        size: 3 + Math.random() * 4
    })
);

function drawFloatingPetals(time) {

    floatingPetals.forEach(p => {

        const y =
            (p.y + time * p.speed * 0.025) % H;

        const x =
            p.x + Math.sin(time * 0.001 + p.rotation) * 30;

        ctx.save();

        ctx.translate(x, y);

        ctx.rotate(
            p.rotation + time * 0.0005
        );

        ctx.globalAlpha = 0.18;

        ctx.fillStyle = "#ff9dc7";

        ctx.beginPath();

        ctx.ellipse(
            0, 0,
            p.size,
            p.size * 1.7,
            0,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    });
}

// ========================================
// ROMANTIC GLOW
// ========================================

function drawGlow() {

    const glow = ctx.createRadialGradient(
        450, 350, 25,
        450, 350, 400
    );

    glow.addColorStop(0, "rgba(255, 140, 190, 0.05)");
    glow.addColorStop(0.5, "rgba(190, 100, 220, 0.025)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = glow;

    ctx.fillRect(0, 0, W, H);
}

// ========================================
// MAIN ANIMATION
// ========================================

function animate(time) {

    if (reducedMotion) time = 0;

    ctx.clearRect(0, 0, W, H);

    drawGlow();
    drawParticles(time);
    drawFloatingPetals(time);

    const positions = flowers.map((f, i) => ({
        ...f,

        px:
            f.x +
            Math.sin(time * 0.0012 + i) * 7,

        py:
            f.y +
            Math.sin(time * 0.0009 + i) * 3,

        tilt:
            Math.sin(time * 0.001 + i) * 0.025
    }));

    // Back leaves

    drawLeaf(350, 690, -0.7, 1.45);
    drawLeaf(540, 680, 0.7, 1.4);

    // Tulip stems

    positions.forEach((f, i) => {
        drawStem(f.px, f.py, i);
    });

    // Front leaves

    drawLeaf(355, 760, -0.45, 1.35);
    drawLeaf(535, 750, 0.55, 1.3);
    drawLeaf(450, 715, -0.12, 1);

    // Tulip blossoms

    positions.forEach(f => {

        ctx.save();

        ctx.translate(f.px, f.py);
        ctx.rotate(f.angle + f.tilt);
        ctx.scale(f.size, f.size);

        ctx.shadowColor = f.colors[1];
        ctx.shadowBlur = 7;

        ctx.drawImage(
            f.sprite,
            -120,
            -195,
            240,
            220
        );

        ctx.restore();
    });

    // Wrapping and ribbon

    ctx.drawImage(
        wrap,
        0,
        0,
        W,
        H
    );

    // Butterflies

    butterfly(
        155 + Math.sin(time * 0.001) * 35,
        215 + Math.cos(time * 0.0013) * 25,
        time,
        0.8
    );

    butterfly(
        750 + Math.cos(time * 0.0008) * 25,
        445 + Math.sin(time * 0.001) * 35,
        time + 300,
        0.65
    );

    // Personalized message

    ctx.save();

    ctx.textAlign = "center";

    ctx.shadowColor = "#ff9dc7";
    ctx.shadowBlur = 12;

    ctx.fillStyle = "#ffe1ee";
    ctx.font = "italic 34px Georgia";

    ctx.fillText(
        message,
        450,
        943,
        810
    );

    ctx.shadowBlur = 0;

    ctx.font = "14px Georgia";
    ctx.fillStyle = "#cb9eaf";

    ctx.fillText(
        subtitle,
        450,
        975,
        810
    );

    ctx.restore();

    if (!reducedMotion) {
        requestAnimationFrame(animate);
    }
}

// Start the animation

requestAnimationFrame(animate);
