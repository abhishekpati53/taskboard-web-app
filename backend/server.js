const config = require("./src/config/env");
const { connectDB } = require("./src/config/db");
const app = require("./src/app");

async function startServer() {
  try {
    await connectDB(config.MONGO_URI);
    app.listen(config.PORT, () => {
      console.log(
        `[Taskboard] Server running on http://localhost:${config.PORT} (${config.NODE_ENV})`
      );
    });
  } catch (err) {
    console.error("[Taskboard] Failed to start server:", err.message);
    process.exit(1);
  }
}

startServer();
