import { serve } from "@hono/node-server";
import { loadLocalEnv } from "../infrastructure/env.js";
import { app } from "../app.js";

loadLocalEnv();

const port = Number(process.env.PORT ?? 4000);

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`[@repo/api] Node server listening on http://localhost:${info.port}`);
  }
);
