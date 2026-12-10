/*
resources i need to gamedev:
libs/manager objs:
- &audio
- >Scene
*/

import GlyphRenderer from "./examples/GlyphRendering/GlyphRenderer.js";



let prog = new GlyphRenderer();

await prog.load();
await prog.loop();

// Persio Quests:
// - Shader pra recortar um layer da mesh 3d e mostrar o 'interior'
// - Tesselation
// - Shader node editor
// - Peixes movendo distorcendo por Perlin
// - Sombra dinamica com normal map
// - Reflexo dagua