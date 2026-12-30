# Boathouse Discount Marine, design preview by RGWebD
The idea: the client's own logo becomes a real place at first light, and the page runs through one day until dark.

- The finished website is at the top level here. `build.mjs` writes into a `site/` folder.
- `src/` holds the styles, page behavior, 3D scene and scene settings (`views.json`). Page text lives in `build.mjs`.
- Rebuild: `npm i esbuild three`, then `node build.mjs`.
- Every page is `noindex` until launch. Remove that tag in `build.mjs` to go live.
- Phones and computers without a graphics chip, and visitors who turn motion off, get a still picture of the scene.
- Fonts: Rakkas and Hanken Grotesk, both SIL Open Font License.
