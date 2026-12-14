import {defineConfig} from "vitest/config";
import path from "node:path";
// Verify the EXACT isolated Idea release, not the pending operations source.
export default defineConfig({test:{environment:"node",include:[
  "tests/radar-producer.test.ts","tests/creative-playbook.test.ts","tests/shoot-worthiness.test.ts",
  "tests/idea-workspace-render.test.ts","tests/idea-shoot-brief-render.test.ts","tests/idea-handoff.test.ts",
  "tests/idea-selection.test.ts","tests/general-radar.test.ts","tests/radar-quality.test.ts",
  "tests/episode-continuity.test.ts","tests/idea-lab-failure.test.ts","tests/radar-domain.test.ts",
  "tests/episode-generation-error.test.ts",
]},resolve:{alias:{"@":path.resolve(import.meta.dirname,"../.release-idea-2026-10-24/src")}}});
