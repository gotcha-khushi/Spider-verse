
const loader = document.getElementById("loader");
const main = document.querySelector("main");
const loadingBar = document.querySelector(".loading-bar");
const loadingProgress = document.querySelector(".loading-progress");

const comicPage = document.querySelector(".comic-page");
const characterImages = Array.from(document.querySelectorAll(".panel-char"));
const characterFocus = document.querySelector(".character-focus");
const characterAlphaMaps = new WeakMap();
const characterStates = new WeakMap();
let hoveredCharacter = null;

const openCharacterFocus = (panel) => {
    if (!(characterFocus instanceof HTMLDialogElement)) return;

    const earth = panel.querySelector(".panel-earth");
    const character = panel.querySelector(".panel-char");
    const focusEarth = characterFocus.querySelector(".character-focus-earth");
    const focusCharacter = characterFocus.querySelector(".character-focus-character");
    const focusTitle = characterFocus.querySelector(".character-focus-title");
    if (!earth || !character || !focusEarth || !focusCharacter || !focusTitle) return;

    focusEarth.src = earth.currentSrc || earth.src;
    focusCharacter.src = character.currentSrc || character.src;
    focusCharacter.alt = character.alt;
    focusTitle.textContent = character.alt;
    characterFocus.showModal();
    document.documentElement.classList.add("is-character-focused");
    document.body.classList.add("is-character-focused");
};

document.querySelectorAll("[data-focus-character]").forEach((panel) => {
    panel.addEventListener("click", () => openCharacterFocus(panel));
    panel.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        openCharacterFocus(panel);
    });
});

characterFocus?.querySelector(".character-focus-close")?.addEventListener("click", () => {
    if (characterFocus instanceof HTMLDialogElement) characterFocus.close();
});

characterFocus?.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !(characterFocus instanceof HTMLDialogElement)) return;
    event.preventDefault();
    characterFocus.close();
});

characterFocus?.addEventListener("click", (event) => {
    if (event.target === characterFocus && characterFocus instanceof HTMLDialogElement) {
        characterFocus.close();
    }
});

characterFocus?.addEventListener("close", () => {
    document.documentElement.classList.remove("is-character-focused");
    document.body.classList.remove("is-character-focused");
});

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

const animateCharacterScale = (image, targetScale) => {
    const state = characterStates.get(image);
    const currentScale = parseFloat(getComputedStyle(image).scale) || 1;
    state.animation?.cancel();
    state.animation = null;

    if (Math.abs(currentScale - targetScale) < 0.001) {
        state.phase = targetScale > 1 ? "enlarged" : "idle";
        return;
    }

    state.phase = targetScale > currentScale ? "growing" : "shrinking";
    const animation = image.animate(
        [{ scale: String(currentScale) }, { scale: String(targetScale) }],
        {
            duration: 350,
            easing: targetScale > currentScale ? "ease-out" : "ease-in",
            fill: "forwards"
        }
    );
    state.animation = animation;

    animation.addEventListener("finish", () => {
        if (state.animation !== animation) return;

        state.phase = targetScale > 1 ? "enlarged" : "idle";
        if (targetScale > 1 && !state.hovered) {
            animateCharacterScale(image, 1);
        }
    }, { once: true });
};

const setHoveredCharacter = (image) => {
    if (hoveredCharacter === image) return;

    if (hoveredCharacter) {
        const previousState = characterStates.get(hoveredCharacter);
        previousState.hovered = false;
        if (previousState.phase === "enlarged") {
            animateCharacterScale(hoveredCharacter, 1);
        }
    }

    hoveredCharacter = image;
    if (!image) return;

    const state = characterStates.get(image);
    state.hovered = true;
    if (state.phase === "idle" || state.phase === "shrinking") {
        animateCharacterScale(image, 1.04);
    }
};

characterImages.forEach((image) => {
    characterStates.set(image, {
        hovered: false,
        phase: "idle",
        animation: null
    });
    image.addEventListener("load", () => prepareCharacterAlphaMap(image), { once: true });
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
