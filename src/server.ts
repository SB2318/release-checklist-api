import { createApp } from "./app";
import { env } from "./config/env";
import { checkDatabaseConnection, closeDatabaseConnection } from "./db/pool";

const app = createApp();

const startServer = async () => {
  await checkDatabaseConnection();

  console.log("PostgreSQL connected successfully.");

  const server = app.listen(env.PORT, () => {
    console.log(
      `Release Checklist API running on http://localhost:${env.PORT}`,
    );
  });

  server.once("error", async (error) => {
    console.error("HTTP server error:", error);
    await closeDatabaseConnection().catch(() => {});
    process.exit(1);
  });

  let isShuttingDown = false;

  const shutdown = (signal: string) => {
    if (isShuttingDown) {
      console.log(`${signal} received. Server is already shutting down.`);
      return;
    }

    isShuttingDown = true;

    console.log(`${signal} received. Shutting down server...`);

    const forceExitTimer = setTimeout(() => {
      console.error("Forced shutdown after timeout.");
      process.exit(1);
    }, 10_000);
    forceExitTimer.unref();

    server.close(async (error) => {
      if (error) {
        console.error("Error during shutdown:", error);
        process.exit(1);
      }

      let exitCode = 0;

      try {
        await closeDatabaseConnection();
        console.log("PostgreSQL pool closed.");
      } catch (dbError) {
        console.error("Database shutdown error:", dbError);
        exitCode = 1;
      }

      clearTimeout(forceExitTimer);
      console.log("HTTP server closed.");
      process.exit(exitCode);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

startServer().catch(async (error) => {
  console.error("Failed to start application:", error);
  await closeDatabaseConnection().catch(() => {});
  process.exitCode = 1;
});
