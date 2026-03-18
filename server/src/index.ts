import { env } from "./env.js";
import app from "./app.js";

app.listen(env.port, () => {
  console.log(`Frame server listening on http://localhost:${env.port}`);
});
