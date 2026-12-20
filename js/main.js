
const loader = document.getElementById("loader");
const main = document.querySelector("main");
const loadingBar = document.querySelector(".loading-bar");
const loadingProgress = document.querySelector(".loading-progress");

const comicPage = document.querySelector(".comic-page");
const characterImages = Array.from(document.querySelectorAll(".panel-char"));
const characterAlphaMaps = new WeakMap();
let hoveredCharacter = null;

const prepareCharacterAlphaMap = (image) => {
    if (!image.complete || image.naturalWidth === 0) return;

    const maxDimension = 256;
    const imageScale = Math.min(
        1,
        maxDimension / Math.max(image.naturalWidth, image.naturalHeight)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * imageScale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * imageScale));

    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
        console.error("Could not read character image transparency for hover detection.");
        return;
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const alpha = new Uint8Array(canvas.width * canvas.height);

    for (let pixel = 0; pixel < alpha.length; pixel += 1) {
        alpha[pixel] = pixels.data[pixel * 4 + 3];
    }

    characterAlphaMaps.set(image, {
        alpha,
        width: canvas.width,
        height: canvas.height
    });
};

const positionOffset = (position, boxSize, renderedSize) => {
    const remainingSpace = boxSize - renderedSize;
    const keywords = {
        left: 0,
        top: 0,
        center: 0.5,
        right: 1,
        bottom: 1
    };

    if (position in keywords) {
        return keywords[position] * remainingSpace;
    }

    if (position.endsWith("%")) {
        return (parseFloat(position) / 100) * remainingSpace;
    }

    return parseFloat(position);
};

const isOpaqueCharacterPixel = (image, clientX, clientY) => {
    const alphaMap = characterAlphaMaps.get(image);
    const rect = image.getBoundingClientRect();
    if (!alphaMap || rect.width === 0 || rect.height === 0) return false;

    const boxX = ((clientX - rect.left) / rect.width) * image.clientWidth;
    const boxY = ((clientY - rect.top) / rect.height) * image.clientHeight;
    if (boxX < 0 || boxY < 0 || boxX >= image.clientWidth || boxY >= image.clientHeight) {
        return false;
    }

    const fit = getComputedStyle(image).objectFit;
    let renderedWidth = image.naturalWidth;
    let renderedHeight = image.naturalHeight;

    if (fit === "contain" || fit === "cover") {
        const widthScale = image.clientWidth / image.naturalWidth;
        const heightScale = image.clientHeight / image.naturalHeight;
        const fitScale = fit === "contain"
            ? Math.min(widthScale, heightScale)
            : Math.max(widthScale, heightScale);
        renderedWidth *= fitScale;
        renderedHeight *= fitScale;
    }

    const [positionX = "50%", positionY = "50%"] =
        getComputedStyle(image).objectPosition.split(/\s+/);
    const imageX = (boxX - positionOffset(positionX, image.clientWidth, renderedWidth))
        / renderedWidth * image.naturalWidth;
    const imageY = (boxY - positionOffset(positionY, image.clientHeight, renderedHeight))
        / renderedHeight * image.naturalHeight;

    if (
        imageX < 0 ||
        imageY < 0 ||
        imageX >= image.naturalWidth ||
        imageY >= image.naturalHeight
    ) {
        return false;
    }

    const pixelX = Math.floor((imageX / image.naturalWidth) * alphaMap.width);
    const pixelY = Math.floor((imageY / image.naturalHeight) * alphaMap.height);
    return alphaMap.alpha[pixelY * alphaMap.width + pixelX] >= 16;
};

const setHoveredCharacter = (image) => {
    if (hoveredCharacter === image) return;

    hoveredCharacter = image;
    if (!image || image.classList.contains("is-growing")) return;

    image.classList.add("is-growing");
};

characterImages.forEach((image) => {
    image.addEventListener("load", () => prepareCharacterAlphaMap(image), { once: true });
    image.addEventListener("animationend", (event) => {
        if (event.animationName === "character-grow") {
            image.classList.remove("is-growing");
        }
    });
    prepareCharacterAlphaMap(image);
});

comicPage?.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") {
        setHoveredCharacter(null);
        return;
    }

    const character = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((element) =>
            element instanceof HTMLImageElement &&
            element.classList.contains("panel-char") &&
            isOpaqueCharacterPixel(element, event.clientX, event.clientY)
        );

    setHoveredCharacter(character ?? null);
});

comicPage?.addEventListener("pointerleave", () => setHoveredCharacter(null));

const videos = Array.from(document.querySelectorAll("video"));

const loadTasks = [
    document.readyState === "complete"
        ? Promise.resolve()
        : new Promise((resolve) => {
        window.addEventListener("load", resolve, { once: true });
        }),
    document.fonts.ready,
    ...videos.map((video) => {
        if (
            video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA ||
            video.error
        ) {
            return Promise.resolve();
        }

        return new Promise((resolve) => {
            video.addEventListener("loadeddata", resolve, { once: true });
            video.addEventListener("error", resolve, { once: true });
        });
    })
];

const minimumDisplayTime = 6000;
const readinessTimeout = 10000;
const loaderStartedAt = performance.now();
let pageIsReady = false;

Promise.race([
    Promise.all(loadTasks),
    new Promise((resolve) => window.setTimeout(resolve, readinessTimeout))
]).then(() => {
    pageIsReady = true;
});

const updateLoadingProgress = (now) => {
    const elapsed = now - loaderStartedAt;
    const progress = Math.min(elapsed / minimumDisplayTime, 1);
    const percentage = Math.floor(progress * 100);

    loadingProgress?.style.setProperty("width", `${percentage}%`);
    loadingBar?.setAttribute("aria-valuenow", String(percentage));

    if (progress < 1 || !pageIsReady) {
        window.requestAnimationFrame(updateLoadingProgress);
        return;
    }

    if (!loader) return;

    document.body.classList.remove("is-loading");
    document.documentElement.classList.remove("is-loading");

    main?.setAttribute("aria-busy", "false");

    loader.classList.add("is-hidden");

    setTimeout(() => {
        loader.remove();
    }, 1100);
};

window.requestAnimationFrame(updateLoadingProgress);
