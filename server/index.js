import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import { UPLOAD_DIR } from "./middleware/upload.js";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import commentRoutes from "./routes/comments.js";
import eventRoutes from "./routes/events.js";
import noticeRoutes from "./routes/notices.js";
import { seedInitialData } from "./seed.js";

dotenv.config();

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: [
        process.env.CLIENT_URL || "http://localhost:5173",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
      ],
      credentials: true,
    })
  );
  app.use(express.json());
  app.use("/uploads", express.static(UPLOAD_DIR));

  app.use("/api/auth", authRoutes);
  app.use("/api/events", eventRoutes);
  app.use("/api", commentRoutes);
  app.use("/api/notices", noticeRoutes);
  app.use("/api/admin", adminRoutes);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "CampusConnect (MERN)" });
  });

  // Error handler for Multer / general errors
  app.use((err, _req, res, _next) => {
    res.status(400).json({ detail: err.message || "Bad Request" });
  });

  return app;
}

const isMain = process.argv[1] && process.argv[1].endsWith("index.js");
if (isMain) {
  const PORT = Number(process.env.PORT || 8000);
  const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/campusconnect";

  mongoose
    .connect(MONGO_URI)
    .then(async () => {
      console.log(`Connected to MongoDB: ${MONGO_URI}`);
      await seedInitialData();
      const app = createApp();
      app.listen(PORT, () => {
        console.log(`CampusConnect MERN server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error("MongoDB connection failed:", err.message);
      process.exit(1);
    });
}
