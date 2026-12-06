
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();
const authRoutes = require("./routes/authRoutes");
// Routes for user-related endpoints (e.g. listing couriers)
const userRoutes = require("./routes/userRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
// Every route in userRoutes is prefixed with /api/users
app.use("/api/users", userRoutes);
// Health Check API
app.get("/health", (req, res) => {
  res.status(200).json({
    message: "Auth Service is running successfully"
  });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON format"
    });
  }

  console.error("Server error:", err.message);

  return res.status(500).json({
    message: "Internal server error"
  });
});

const PORT = process.env.PORT || 5001;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");

    // In Express 5, if the port can't be opened (e.g. it's already in use),
    // the error is passed to this callback instead of being thrown.
    app.listen(PORT, (error) => {
      if (error) {
        console.error(`Could not start on port ${PORT}:`, error.message);
        process.exit(1);
      }
      console.log(`Auth Service running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB Connection Failed:", error.message);
    process.exit(1);
  });
