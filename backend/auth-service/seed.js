require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const SEED_PASSWORD = "Password123!";

const seedUsers = [
  { name: "Admin User", email: "admin@tracking.com", phone: "01000000001", role: "ADMIN" },
  { name: "Courier One", email: "courier1@tracking.com", phone: "01000000002", role: "COURIER" },
  { name: "Courier Two", email: "courier2@tracking.com", phone: "01000000003", role: "COURIER" }
];

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB Connected Successfully");

  const emails = seedUsers.map(u => u.email);
  const { deletedCount } = await User.deleteMany({ email: { $in: emails } });
  console.log(`Removed ${deletedCount} existing seed user(s)`);

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);

  const created = await User.create(
    seedUsers.map(u => ({ ...u, passwordHash }))
  );

  created.forEach(u => console.log(`Created ${u.role}: ${u.name} <${u.email}>`));
  console.log(`Seeded ${created.length} users successfully`);
}

seed()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error("Seeding failed:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  });
