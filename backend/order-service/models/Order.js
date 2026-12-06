const mongoose = require("mongoose");

// All the statuses an order can be in, in the order they normally happen.
const ORDER_STATUSES = [
  "PENDING",    // created by the customer, waiting for an admin to assign a courier
  "ASSIGNED",   // admin picked a courier, waiting for the courier to accept or decline
  "ACCEPTED",   // courier agreed to deliver it
  "PICKED_UP",  // courier collected the package from the pickup address
  "IN_TRANSIT", // package is on its way to the dropoff address
  "DELIVERED",  // package handed to the recipient (final state)
  "CANCELLED"   // customer cancelled before it was assigned (final state)
];

// A small schema for the courier info. `_id: false` stops Mongoose from
// adding an extra _id inside this sub-object.
const courierSchema = new mongoose.Schema({
  // The courier's user id from auth-service (the "userId" inside their JWT)
  id: { type: String, required: true },
  // The courier's display name, shown to the customer
  name: { type: String, trim: true },
  // The courier's phone number, so the customer can call them
  phone: { type: String, trim: true }
}, { _id: false });

// One entry in the order's history log. A new entry is pushed every time
// the status changes, so we can see who did what and when.
const statusHistorySchema = new mongoose.Schema({
  // The status the order moved to (e.g. "ASSIGNED")
  status: { type: String, enum: ORDER_STATUSES, required: true },
  // The user id of whoever made the change
  byId: { type: String, required: true },
  // The role of whoever made the change: USER, COURIER or ADMIN
  byRole: { type: String, required: true },
  // Optional free-text comment (e.g. "Left with the doorman")
  note: { type: String, trim: true },
  // When the change happened; filled in automatically
  at: { type: Date, default: Date.now }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  // Public, human-friendly id the customer uses to track the package,
  // e.g. "TRK2026048293". Generated automatically in the pre-save hook below.
  trackingNumber: {
    type: String,
    unique: true
  },

  // Who placed the order. Copied from the logged-in user's JWT when the
  // order is created, so we don't need to call auth-service to look it up.
  customer: {
    // The customer's user id from auth-service
    id: { type: String, required: true },
    // The customer's name at the time of ordering
    name: { type: String, trim: true }
  },

  // Where the courier collects the package from
  pickup: {
    // Street address of the pickup location
    address: { type: String, required: true, trim: true },
    // City of the pickup location
    city: { type: String, required: true, trim: true }
  },

  // Where the package should be delivered to
  dropoff: {
    // Street address of the delivery location
    address: { type: String, required: true, trim: true },
    // City of the delivery location
    city: { type: String, required: true, trim: true },
    // Name of the person receiving the package
    recipientName: { type: String, required: true, trim: true },
    // Phone number of the person receiving the package
    recipientPhone: { type: String, required: true, trim: true }
  },

  // Details about the item being shipped
  package: {
    // What is inside, e.g. "Laptop" or "Documents"
    description: { type: String, required: true, trim: true },
    // Weight in kilograms; must be more than 0
    weightKg: {
      type: Number,
      required: true,
      min: [0.01, "Package weight must be greater than 0"]
    },
    // true if the courier needs to handle it carefully
    fragile: { type: Boolean, default: false }
  },

  // When the customer wants the package delivered by.
  // Must be a date in the future.
  deliveryTime: {
    type: Date,
    required: true,
    validate: {
      validator: function (value) {
        // Only check "is it in the future?" when the order is first created
        // or when deliveryTime itself is changed. Without this, saving a
        // status update on an old order (after its deliveryTime has passed)
        // would fail validation.
        if (!this.isNew && !this.isModified("deliveryTime")) {
          return true;
        }
        return value instanceof Date && value.getTime() > Date.now();
      },
      message: "deliveryTime must be in the future"
    }
  },

  // Where the order currently is in its life cycle (see ORDER_STATUSES above)
  status: {
    type: String,
    enum: ORDER_STATUSES,
    default: "PENDING"
  },

  // The courier delivering this order. Stays null until an admin assigns one,
  // and goes back to null if the courier declines.
  courier: {
    type: courierSchema,
    default: null
  },

  // Full log of every status change, oldest first
  statusHistory: {
    type: [statusHistorySchema],
    default: []
  }
}, {
  // Adds createdAt and updatedAt fields automatically
  timestamps: true
});

// ── Indexes ───────────────────────────────────────────────────────────────
// trackingNumber already gets a unique index from `unique: true` above.
// Speeds up "show me my orders, newest first" for customers
orderSchema.index({ "customer.id": 1, createdAt: -1 });
// Speeds up "show me the orders assigned to me" for couriers
orderSchema.index({ "courier.id": 1, status: 1 });

// ── Tracking number generator ─────────────────────────────────────────────
// Builds something like "TRK2026048293": "TRK" + current year + 6 random digits
function generateTrackingNumber() {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, "0");
  return `TRK${year}${random}`;
}

// Runs automatically before an order is saved. If the order doesn't have a
// tracking number yet (i.e. it is new), generate one that isn't already used.
orderSchema.pre("save", async function () {
  if (this.trackingNumber) {
    return;
  }

  // Try a few times in case we randomly hit a number that already exists
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateTrackingNumber();
    const exists = await this.constructor.exists({ trackingNumber: candidate });
    if (!exists) {
      this.trackingNumber = candidate;
      return;
    }
  }

  throw new Error("Could not generate a unique tracking number");
});

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
