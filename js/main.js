const loader = document.getElementById("loader");
const main = document.querySelector("main");
const videos = Array.from(document.querySelectorAll("video"));

const pageLoad = document.readyState === "complete"
    ? Promise.resolve()
    : new Promise((resolve) => {
        window.addEventListener("load", resolve, { once: true });
    });

const videoLoads = videos.map((video) => {
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA || video.error) {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        video.addEventListener("loadeddata", resolve, { once: true });
        video.addEventListener("error", resolve, { once: true });
    });
});

Promise.all([pageLoad, document.fonts.ready, ...videoLoads]).then(() => {
    if (!loader) {
        return;
    }

    document.body.classList.remove("is-loading");
    main?.setAttribute("aria-busy", "false");
    loader.classList.add("is-hidden");
});