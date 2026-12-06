// Import Express so we can create a router (a mini-app that groups related routes)
const express = require("express");

// Import the User model - this lets us read users from MongoDB
const User = require("../models/User");

// Import our auth middleware:
//  - verifyToken: checks the JWT sent by the client and sets req.user
//  - requireRole: only lets through users who have one of the given roles
const { verifyToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// GET /api/users/couriers
// Returns a list of all couriers. Only ADMIN users are allowed to call it.
// Middleware runs left to right: first verifyToken, then requireRole, then our handler.
router.get("/couriers", verifyToken, requireRole("ADMIN"), async (req, res) => {
  try {
    // Find every user whose role is COURIER.
    // The second argument is a "projection": it lists which fields to return.
    // _id is included by default; we add name and phone.
    // passwordHash is never listed, so it can't leak.
    const couriers = await User.find({ role: "COURIER" }, "_id name phone")
      .sort({ name: 1 }) // 1 = ascending (A to Z) by name
      .lean();           // return plain JS objects (faster, no Mongoose extras)

    // Send back the array with HTTP status 200 (OK)
    return res.status(200).json(couriers);
  } catch (error) {
    // If something goes wrong (e.g. database error), log it and return a 500
    console.error("Get couriers error:", error.message);
    return res.status(500).json({
      message: "Internal server error"
    });
  }
});

// Export the router so server.js can mount it
module.exports = router;
