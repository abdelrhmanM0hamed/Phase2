// ── Load environment variables ────────────────────────────────────────────
// Reads the .env file and puts PORT, MONGODB_URI and JWT_SECRET on process.env.
// This must run first so everything below can use those values.
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const orderRoutes = require("./routes/orderRoutes");

// ── Create the Express app ────────────────────────────────────────────────
const app = express();

// ── Global middleware ─────────────────────────────────────────────────────
// cors() lets a frontend running on another port/domain call this API.
app.use(cors());
// express.json() parses JSON request bodies into req.body.
app.use(express.json());

// ── Health check ──────────────────────────────────────────────────────────
// A simple public endpoint to check that the service is up.
// Defined before the order routes so it doesn't need a token.
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "order-service" });
});

// ── Routes ────────────────────────────────────────────────────────────────
// All order endpoints live under /api (e.g. /api/orders, /api/orders/my).
app.use("/api", orderRoutes);

// ── Error handler ─────────────────────────────────────────────────────────
// Express sends any unhandled error here. The 4 arguments (err, req, res, next)
// are what tell Express this is an error handler.
app.use((err, req, res, next) => {
  // The request body was not valid JSON
  if (err instanceof SyntaxError && err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON format" });
  }

  // Anything else is an unexpected server problem
  console.error("Server error:", err.message);
  return res.status(500).json({ message: "Internal server error" });
});

// ── Connect to MongoDB, then start the server ─────────────────────────────
// We only start accepting requests once the database is ready.
const PORT = process.env.PORT || 5002;

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB");

    // In Express 5, if the port can't be opened (e.g. it's already in use),
    // the error is passed to this callback instead of being thrown.
    app.listen(PORT, (error) => {
      if (error) {
        console.error(`Could not start on port ${PORT}:`, error.message);
        process.exit(1);
      }
      console.log(`Order Service running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  });
