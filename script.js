
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const source = document.createElement("canvas");
const sctx = source.getContext("2d", {
    willReadFrequently: true
});

let image = new Image();
let loaded = false;
let pixels = null;
let ripples = [];

let cell = window.innerWidth <= 600 ? 3 : 4;

let width = 0;
let height = 0;
let lastPointer = null;

const chars = " .'`^\",:;Il!i~+_-?][}{1)(|\\/*tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";

function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    source.width = Math.ceil(width);
    source.height = Math.ceil(height);

    if (loaded) {
        drawSource();
    }
}

function drawSource() {
    sctx.fillStyle = "black";
    sctx.fillRect(0, 0, source.width, source.height);

    const scale = Math.min(
        source.width / image.width,
        source.height / image.height
    );

    const w = image.width * scale;
    const h = image.height * scale;

    sctx.filter = "brightness(1.5)";

    sctx.drawImage(
        image,
        (source.width - w) / 2,
        (source.height - h) / 2,
        w,
        h
    );

    sctx.filter = "none";

    pixels = sctx.getImageData(
        0,
        0,
        source.width,
        source.height
    ).data;
}


// IMAGE UPLOAD

document.getElementById("imageUpload")
.addEventListener("change", event => {

    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select a valid image.");
        return;
    }

    const url = URL.createObjectURL(file);

    image.onload = () => {
        loaded = true;

        resize();

        ripples = [];

        URL.revokeObjectURL(url);
    };

    image.onerror = () => {
        loaded = false;

        URL.revokeObjectURL(url);

        alert("Unable to load this image. Please try another photo.");
    };

    image.src = url;
});


// RIPPLE EFFECT

function addRipple(x, y) {

    ripples.push({
        x: x,
        y: y,
        start: performance.now()
    });

    if (ripples.length > 2) {
        ripples.shift();
    }
}


// POINTER POSITION

function pointerPosition(event) {

    const rect = canvas.getBoundingClientRect();

    return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
    };
}


// POINTER EVENTS

canvas.addEventListener("pointerdown", event => {

    const p = pointerPosition(event);

    addRipple(p.x, p.y);

    lastPointer = p;
});


canvas.addEventListener("pointermove", event => {

    if (event.pointerType === "mouse" || event.buttons > 0) {

        const p = pointerPosition(event);

        if (
            !lastPointer ||
            Math.hypot(
                p.x - lastPointer.x,
                p.y - lastPointer.y
            ) > 35
        ) {

            addRipple(p.x, p.y);

            lastPointer = p;
        }
    }
});


canvas.addEventListener("pointerleave", () => {
    lastPointer = null;
});


// DISTORTION EFFECT

function getDistortion(x, y, now) {

    let dx = 0;
    let dy = 0;

    for (const r of ripples) {

        const age = (now - r.start) / 1000;

        if (age > 4.5) continue;

        const ox = x - r.x;
        const oy = y - r.y;

        const distance = Math.hypot(ox, oy);

        const radius = age * 260;

        const difference = distance - radius;

        if (Math.abs(difference) > 65) continue;

        const fade = 1 - age / 4.5;

        const wave = Math.sin(
            difference * 0.105
        );

        const ring = Math.exp(
            -(difference * difference) / 784
        );

        const force = wave * ring * fade * 12;

        if (distance > 0) {

            dx += (ox / distance) * force;
            dy += (oy / distance) * force;
        }
    }

    return {
        dx,
        dy
    };
}


// ASCII RENDERING

function render(now) {

    ctx.fillStyle = "black";

    ctx.fillRect(0, 0, width, height);

    if (loaded && pixels) {

        const cols = Math.ceil(width / cell);

        const rows = Math.ceil(
            height / (cell * 1.45)
        );

        ctx.font = `${cell * 1.35}px monospace`;

        ctx.textBaseline = "top";

        for (let row = 0; row < rows; row++) {

            for (let col = 0; col < cols; col++) {

                const x = col * cell;

                const y = row * cell * 1.45;

                const distortion = getDistortion(x, y, now);

                const sx = Math.max(
                    0,
                    Math.min(
                        source.width - 1,
                        Math.floor(x - distortion.dx)
                    )
                );

                const sy = Math.max(
                    0,
                    Math.min(
                        source.height - 1,
                        Math.floor(y - distortion.dy)
                    )
                );

                const index = (
                    sy * source.width + sx
                ) * 4;

                const r = pixels[index];
                const g = pixels[index + 1];
                const b = pixels[index + 2];

                const brightness = (
                    r * 0.299 +
                    g * 0.587 +
                    b * 0.114
                ) / 255;

                const adjusted = Math.max(
                    0,
                    Math.min(
                        1,
                        (brightness - 0.15) * 1.7
                    )
                );

                const charIndex = Math.floor(
                    adjusted * (chars.length - 1)
                );

                ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;

                ctx.fillText(
                    chars[charIndex],
                    x,
                    y
                );
            }
        }

    } else {

        ctx.fillStyle = "#6d9bab";

        ctx.font = "16px monospace";

        ctx.textAlign = "center";

        ctx.fillText(
            "UPLOAD A PHOTO TO BEGIN",
            width / 2,
            height / 2
        );

        ctx.textAlign = "left";
    }


    // REMOVE OLD RIPPLES

    ripples = ripples.filter(
        r => now - r.start < 4500
    );

    requestAnimationFrame(render);
}


// WINDOW RESIZE

window.addEventListener("resize", () => {

    cell = window.innerWidth <= 600 ? 3 : 4;

    resize();
});


// INITIALIZE

resize();

requestAnimationFrame(render);
