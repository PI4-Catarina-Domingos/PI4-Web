import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

const vite = await createServer({
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});

try {
  const { default: Preview } = await vite.ssrLoadModule("/src/WorkStagePreview.tsx");
  const stages = [
    { id: "b", position: 2, name: "Revisão" },
    { id: "a", position: 1, name: "Preparação" },
  ];
  const render = items => renderToStaticMarkup(createElement(Preview, { stages: items }));
  const populated = render(stages);
  const empty = render([]);
  assert.deepEqual([...populated.matchAll(/<b>(.*?)<\/b>/g)].map(match => match[1]), ["Preparação", "Revisão"]);
  assert.deepEqual(stages.map(stage => stage.id), ["b", "a"]);
  assert.match(empty, /não tem etapas/i);
  console.log("Pré-visualização das etapas validada.");
} finally {
  await vite.close();
}
