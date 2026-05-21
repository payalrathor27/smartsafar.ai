import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

import authRoutes from "./routes/auth";
import planRoutes from "./routes/plans";
import expenseRoutes from "./routes/expenses";
import paymentRoutes from "./routes/payments";
import settingsRoutes from "./routes/settings";
import feedbackRoutes from "./routes/feedback";
import accessRoutes from "./routes/access";

const app = express();

const PORT = process.env.PORT || 5000;

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI environment variable is missing");
}

// ======================
// Middleware
// ======================

app.use(
  cors({
    origin: process.env.CLIENT_URL || "*",
    credentials: true,
  })
);

// Razorpay webhook raw body
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));

// JSON parser for other routes
app.use((req, res, next) => {
  if (req.path === "/api/payments/webhook") {
    next();
  } else {
    express.json()(req, res, next);
  }
});

// Request logger
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(
    `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`
  );
  next();
});

// ======================
// MongoDB Connection
// ======================

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
  };
}

async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI)
      .then((mongooseInstance) => {
        console.log("MongoDB Connected");
        return mongooseInstance;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

// ======================
// DB Middleware
// ======================

app.use(async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("MongoDB connection error:", err);

    return res.status(503).json({
      success: false,
      message: "Database unavailable",
    });
  }
});

// ======================
// Health Route
// ======================

app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// ======================
// API Routes
// ======================

app.use("/api/auth", authRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/access", accessRoutes);

// ======================
// 404 Handler
// ======================

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ======================
// Local Development Server
// ======================

if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
  connectDB()
    .then(() => {
      const server = app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });

      const shutdown = () => {
        server.close(() => {
          mongoose.connection.close().finally(() => process.exit(0));
        });
      };

      process.on("SIGTERM", shutdown);
      process.on("SIGINT", shutdown);
    })
    .catch((err) => {
      console.error("MongoDB startup connection error:", err);
      process.exit(1);
    });
}

// ======================
// Export for Vercel
// ======================

export default app;