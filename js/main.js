
const loader = document.getElementById("loader");
const main = document.querySelector("main");
const loadingBar = document.querySelector(".loading-bar");
const loadingProgress = document.querySelector(".loading-progress");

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
