import { defineConfig } from "orval";

const input = "../ReactWeaver.Server/ReactWeaver.Server.json";

export default defineConfig({
  api: {
    input,
    output: {
      mode: "tags-split",
      target: "src/lib/api/endpoints",
      schemas: "src/lib/api/models",
      client: "react-query",
      httpClient: "axios",
      clean: true,
      formatter: "oxfmt",
      override: {
        mutator: {
          path: "./src/lib/api/mutator/custom-instance.ts",
          name: "customInstance",
        },
        query: {
          useSuspenseQuery: true,
        },
      },
    },
  },
  zod: {
    input,
    output: {
      mode: "tags-split",
      target: "src/lib/api/zod",
      client: "zod",
      formatter: "oxfmt",
      indexFiles: false,
      override: {
        zod: {
          version: 4,
        },
      },
    },
  },
});
