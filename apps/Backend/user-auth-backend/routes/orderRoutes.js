const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { createOrder, getOrders } = require("../controllers/OrderController");

const router = express.Router();

router.get("/", authMiddleware, getOrders);
router.post("/", authMiddleware, createOrder);

module.exports = router;
