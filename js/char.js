const characterFocus = document.querySelector(".character-focus");

const openCharacterFocus = (panel) => {
    if (!(characterFocus instanceof HTMLDialogElement)) return;

    const earth = panel.querySelector(".panel-earth");
    const character = panel.querySelector(".panel-char");
    const focusEarth = characterFocus.querySelector(".character-focus-earth");
    const focusCharacter = characterFocus.querySelector(".character-focus-character");
    if (!earth || !character || !focusEarth || !focusCharacter) return;

    focusEarth.src = earth.currentSrc || earth.src;
    focusCharacter.src = character.currentSrc || character.src;
    focusCharacter.alt = character.alt;
    characterFocus.setAttribute("aria-label", `${character.alt} expanded view`);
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
