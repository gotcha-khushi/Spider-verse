import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
    // GitHub Pages serves this project from a repository subpath, while the
    // local Vite dev server serves from the domain root.
    base: command === "serve" ? "/" : "/Spider-verse/",
}));
