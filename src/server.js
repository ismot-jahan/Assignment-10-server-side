import app from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

// Export the Express app so serverless hosts (e.g. Vercel) can use it as a function.
export default app;

if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(env.port, () => {
        console.log(`KrishiHaat API running on ${env.serverUrl} (${env.nodeEnv})`);
      });
    })
    .catch((err) => {
      console.error("Failed to start server:", err.message);
      process.exit(1);
    });
}
