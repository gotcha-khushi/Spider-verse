const characterFocus = document.querySelector(".character-focus");
let characterData = [];

const characterDataUrl = `${import.meta.env.BASE_URL}data/chardata.json`;

const characterDataPromise = fetch(characterDataUrl)
    .then((response) => {
        if (!response.ok) {
            throw new Error(`Could not load character data (${response.status})`);
        }
        return response.json();
    })
    .then((characters) => {
        characterData = Array.isArray(characters) ? characters : [];
        return characterData;
    })
    .catch((error) => {
        console.error(error);
        return [];
    });

const openCharacterFocus = async (panel) => {
    if (!(characterFocus instanceof HTMLDialogElement)) return;

    const earth = panel.querySelector(".panel-earth");
    const sourceCharacter = panel.querySelector(".panel-char");
    const focusEarth = characterFocus.querySelector(".character-focus-earth");
    const focusCharacter = characterFocus.querySelector(".character-focus-character");
    if (!earth || !sourceCharacter || !focusEarth || !focusCharacter) return;

    focusEarth.src = earth.currentSrc || earth.src;
    focusCharacter.src = sourceCharacter.currentSrc || sourceCharacter.src;
    focusCharacter.alt = sourceCharacter.alt;
    if (sourceCharacter.dataset.focusSize) {
        focusCharacter.dataset.focusSize = sourceCharacter.dataset.focusSize;
    } else {
        delete focusCharacter.dataset.focusSize;
    }
    characterFocus.setAttribute("aria-label", `${sourceCharacter.alt} expanded view`);

    const panelClass = Array.from(panel.classList).find((className) =>
        /^panel-\d+$/.test(className)
    );
    const panelNumber = panelClass ? Number(panelClass.replace("panel-", "")) : null;
    await characterDataPromise;
    const character = characterData.find((entry) => entry.panel === panelNumber);

    if (!character) {
        console.error(`No character dat found for panel ${panelNumber}`);
        return;
    }

    characterFocus.querySelector(".focus-earth-number").textContent = character.earth;
    const isPavitra = sourceCharacter.dataset.focusSize === "pavitra";
    const isNoir = sourceCharacter.dataset.focusSize === "noir";
    characterFocus.querySelector(".focus-character-name").textContent =
        isNoir ? "Peter Parker" : character.name;
    const characterAlias = characterFocus.querySelector(".focus-character-alias");
    characterAlias.textContent = isPavitra ? "[SPIDER-MAN INDIA]" : "[SPIDER-MAN NOIR]";
    characterAlias.hidden = !isPavitra && !isNoir;
    characterFocus.querySelector(".focus-character-about").textContent = character.about;
      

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
