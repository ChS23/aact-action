import type { AactConfig } from "aact";

const config: AactConfig = {
  source: { type: "plantuml", path: "./architecture.puml" },
  rules: { crud: true, acyclic: true },
};

export default config;
