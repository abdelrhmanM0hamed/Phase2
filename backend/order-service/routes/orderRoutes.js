const express = require("express");
const Order = require("../models/Order");
const { verifyToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// Every route in this file needs a valid JWT. verifyToken checks it and puts
// the decoded payload ({ userId, name, role }) on req.user.
router.use(verifyToken);

// Which status a courier is allowed to move an order to, from its current status
const COURIER_TRANSITIONS = {
  ACCEPTED: "PICKED_UP",
  PICKED_UP: "IN_TRANSIT",
  IN_TRANSIT: "DELIVERED"
};

// Builds one statusHistory entry for the logged-in user
function historyEntry(req, status, note) {
  return {
    status,
    byId: req.user.userId,
    byRole: req.user.role,
    note
  };
}

// Turns common errors into the right HTTP response
function handleError(res, error, label) {
  // Mongoose rejected the data (missing field, wrong type, past deliveryTime...)
  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: Object.values(error.errors).map(e => e.message).join(", ")
    });
  }

  // The :id in the URL isn't a valid MongoDB ObjectId
  if (error.name === "CastError" && error.path === "_id") {
    return res.status(400).json({ message: "Invalid order id" });
  }

  console.error(`${label} error:`, error.message);
  return res.status(500).json({ message: "Internal server error" });
}

// Loads the order from req.params.id, or sends a 404 and returns null
async function findOrderOr404(req, res) {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ message: "Order not found" });
    return null;
  }
  return order;
}

// POST /api/orders
// Who: USER (customers) only.
// Creates a new order. The customer info comes from the JWT, the status
// starts as PENDING and the first history entry is recorded.
router.post("/orders", requireRole("USER"), async (req, res) => {
  try {
    const { pickup, dropoff, package: pkg, deliveryTime } = req.body || {};

    const order = new Order({
      customer: { id: req.user.userId, name: req.user.name },
      pickup,
      dropoff,
      package: pkg,
      deliveryTime,
      status: "PENDING",
      statusHistory: [historyEntry(req, "PENDING", "Order created")]
    });

    await order.save();

    return res.status(201).json(order);
  } catch (error) {
    return handleError(res, error, "Create order");
  }
});

// GET /api/orders/my
// Who: USER (customers) only.
// Lists the logged-in customer's own orders, newest first.
// (Must be defined before /orders/:id, otherwise "my" would be read as an id.)
router.get("/orders/my", requireRole("USER"), async (req, res) => {
  try {
    const orders = await Order.find({ "customer.id": req.user.userId })
      .sort({ createdAt: -1 });
    return res.status(200).json(orders);
  } catch (error) {
    return handleError(res, error, "List my orders");
  }
});

// GET /api/orders/courier
// Who: COURIER only.
// Lists the orders assigned to the logged-in courier, newest first.
// (Must be defined before /orders/:id, otherwise "courier" would be read as an id.)
router.get("/orders/courier", requireRole("COURIER"), async (req, res) => {
  try {
    const orders = await Order.find({ "courier.id": req.user.userId })
      .sort({ createdAt: -1 });
    return res.status(200).json(orders);
  } catch (error) {
    return handleError(res, error, "List courier orders");
  }
});

// GET /api/orders
// Who: ADMIN only.
// Lists every order in the system, newest first.
router.get("/orders", requireRole("ADMIN"), async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.status(200).json(orders);
  } catch (error) {
    return handleError(res, error, "List all orders");
  }
});

// GET /api/orders/:id
// Who: any logged-in user.
// Returns a single order by its MongoDB _id, or 404 if it doesn't exist.
router.get("/orders/:id", async (req, res) => {
  try {
    const order = await findOrderOr404(req, res);
    if (!order) return;
    return res.status(200).json(order);
  } catch (error) {
    return handleError(res, error, "Get order");
  }
});

// PATCH /api/orders/:id/cancel
// Who: USER (customers) only, and only for their own order.
// Cancels the order, but only while it is still PENDING.
router.patch("/orders/:id/cancel", requireRole("USER"), async (req, res) => {
  try {
    const order = await findOrderOr404(req, res);
    if (!order) return;

    if (order.customer.id !== req.user.userId) {
      return res.status(403).json({ message: "You can only cancel your own orders" });
    }

    if (order.status !== "PENDING") {
      return res.status(400).json({
        message: `Only PENDING orders can be cancelled (current status: ${order.status})`
      });
    }

    order.status = "CANCELLED";
    order.statusHistory.push(historyEntry(req, "CANCELLED", "Cancelled by customer"));
    await order.save();

    return res.status(200).json(order);
  } catch (error) {
    return handleError(res, error, "Cancel order");
  }
});

// PATCH /api/orders/:id/assign
// Who: ADMIN only.
// Assigns a courier to a PENDING order, or reassigns an ASSIGNED order. Body: { courierId, courierName, courierPhone }
router.patch("/orders/:id/assign", requireRole("ADMIN"), async (req, res) => {
  try {
    const { courierId, courierName, courierPhone } = req.body || {};

    if (typeof courierId !== "string" || !courierId.trim()) {
      return res.status(400).json({ message: "courierId is required" });
    }

    const order = await findOrderOr404(req, res);
    if (!order) return;

    // PENDING = first assignment, ASSIGNED = reassignment to a different courier
    if (order.status !== "PENDING" && order.status !== "ASSIGNED") {
      return res.status(400).json({
        message: `Only PENDING or ASSIGNED orders can be assigned (current status: ${order.status})`
      });
    }

    const isReassign = order.status === "ASSIGNED";

    // Status is ASSIGNED either way; the courier field is replaced with the new one
    order.status = "ASSIGNED";
    order.courier = {
      id: courierId.trim(),
      name: courierName,
      phone: courierPhone
    };
    order.statusHistory.push(
      historyEntry(
        req,
        "ASSIGNED",
        isReassign
          ? `Reassigned to courier ${courierName || courierId}`
          : `Assigned to courier ${courierName || courierId}`
      )
    );
    await order.save();

    return res.status(200).json(order);
  } catch (error) {
    return handleError(res, error, "Assign order");
  }
});

// PATCH /api/orders/:id/accept
// Who: COURIER only, and only the courier the order is assigned to.
// The courier agrees to deliver an ASSIGNED order.
router.patch("/orders/:id/accept", requireRole("COURIER"), async (req, res) => {
  try {
    const order = await findOrderOr404(req, res);
    if (!order) return;

    if (!order.courier || order.courier.id !== req.user.userId) {
      return res.status(403).json({ message: "This order is not assigned to you" });
    }

    if (order.status !== "ASSIGNED") {
      return res.status(400).json({
        message: `Only ASSIGNED orders can be accepted (current status: ${order.status})`
      });
    }

    order.status = "ACCEPTED";
    order.statusHistory.push(historyEntry(req, "ACCEPTED", "Accepted by courier"));
    await order.save();

    return res.status(200).json(order);
  } catch (error) {
    return handleError(res, error, "Accept order");
  }
});

// PATCH /api/orders/:id/decline
// Who: COURIER only, and only the courier the order is assigned to.
// The courier refuses an ASSIGNED order; it goes back to PENDING with no courier
// so the admin can assign someone else.
router.patch("/orders/:id/decline", requireRole("COURIER"), async (req, res) => {
  try {
    const order = await findOrderOr404(req, res);
    if (!order) return;

    if (!order.courier || order.courier.id !== req.user.userId) {
      return res.status(403).json({ message: "This order is not assigned to you" });
    }

    if (order.status !== "ASSIGNED") {
      return res.status(400).json({
        message: `Only ASSIGNED orders can be declined (current status: ${order.status})`
      });
    }

    order.status = "PENDING";
    order.courier = null;
    order.statusHistory.push(historyEntry(req, "PENDING", "Declined by courier"));
    await order.save();

    return res.status(200).json(order);
  } catch (error) {
    return handleError(res, error, "Decline order");
  }
});

// PATCH /api/orders/:id/status
// Who: COURIER only, and only the courier the order is assigned to.
// Moves the order one step forward. Body: { status, note (optional) }
// Allowed: ACCEPTED -> PICKED_UP -> IN_TRANSIT -> DELIVERED
router.patch("/orders/:id/status", requireRole("COURIER"), async (req, res) => {
  try {
    const { status, note } = req.body || {};

    if (typeof status !== "string" || !status) {
      return res.status(400).json({ message: "status is required" });
    }

    const order = await findOrderOr404(req, res);
    if (!order) return;

    if (!order.courier || order.courier.id !== req.user.userId) {
      return res.status(403).json({ message: "This order is not assigned to you" });
    }

    if (COURIER_TRANSITIONS[order.status] !== status) {
      return res.status(400).json({
        message: `Cannot change status from ${order.status} to ${status}`
      });
    }

    order.status = status;
    order.statusHistory.push(
      historyEntry(req, status, typeof note === "string" ? note : undefined)
    );
    await order.save();

    return res.status(200).json(order);
  } catch (error) {
    return handleError(res, error, "Update order status");
  }
});

// DELETE /api/orders/:id
// Who: ADMIN only.
// Permanently removes an order from the database, or 404 if it doesn't exist.
router.delete("/orders/:id", requireRole("ADMIN"), async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    return res.status(200).json({ message: "Order deleted successfully" });
  } catch (error) {
    return handleError(res, error, "Delete order");
  }
});

module.exports = router;
