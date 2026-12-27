
import express from "express";
import cors from "cors";

export const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.set("trust proxy", 1);

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "release-checklist-api",
      timestamp: new Date().toISOString(),
    });
  });

  return app;
};
