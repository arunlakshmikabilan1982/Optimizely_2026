const mongoose = require("mongoose");
const Order = require("../models/Order");

const PAYMENT_METHODS = ["card", "paypal", "apple-pay", "google-pay"];

function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value, maxLength) {
    return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

function isBoundedText(value, maxLength) {
    return typeof value === "string" && value.length <= maxLength;
}

function parsePackage(value) {
    if (
        !isRecord(value) ||
        !isText(value.id, 100) ||
        !isText(value.name, 120) ||
        !Number.isFinite(value.priceMonthly) ||
        value.priceMonthly <= 0 ||
        !isBoundedText(value.channelsCount, 100) ||
        !isBoundedText(value.description, 500) ||
        !Array.isArray(value.highlights) ||
        value.highlights.length > 30 ||
        !value.highlights.every((item) => isText(item, 160))
    ) {
        return null;
    }

    return {
        id: value.id.trim(),
        name: value.name.trim(),
        priceMonthly: value.priceMonthly,
        channelsCount: value.channelsCount.trim(),
        description: value.description.trim(),
        highlights: value.highlights.map((item) => item.trim())
    };
}

function parseAddOns(value) {
    if (!Array.isArray(value) || value.length > 30) return null;

    const addOns = [];
    const ids = new Set();
    for (const addOn of value) {
        if (
            !isRecord(addOn) ||
            !isText(addOn.id, 100) ||
            !isText(addOn.name, 120) ||
            !Number.isFinite(addOn.priceMonthly) ||
            addOn.priceMonthly < 0 ||
            !isText(addOn.pricePeriod, 80) ||
            ids.has(addOn.id)
        ) {
            return null;
        }
        ids.add(addOn.id);
        addOns.push({
            id: addOn.id.trim(),
            name: addOn.name.trim(),
            priceMonthly: addOn.priceMonthly,
            pricePeriod: addOn.pricePeriod.trim()
        });
    }
    return addOns;
}

function parsePaymentMethod(value) {
    if (!isRecord(value) || !PAYMENT_METHODS.includes(value.type)) return null;
    if (
        value.type === "card" &&
        (typeof value.last4 !== "string" || !/^\d{4}$/.test(value.last4))
    ) {
        return null;
    }
    return value.type === "card"
        ? { type: value.type, last4: value.last4 }
        : { type: value.type };
}

async function getOrders(req, res) {
    if (!mongoose.isValidObjectId(req.user.userId)) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }

    try {
        const orders = await Order.find({ userId: req.user.userId })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            orders: orders.map((order) => ({
                id: order._id.toString(),
                transactionId: order.transactionId,
                account: order.account,
                package: order.package,
                addOns: order.addOns,
                paymentMethod: order.paymentMethod,
                billingZip: order.billingZip,
                amountCharged: order.amountCharged,
                createdAt: order.createdAt.toISOString()
            }))
        });
    } catch (error) {
        console.error("Unable to retrieve orders:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve orders"
        });
    }
}

async function createOrder(req, res) {
    const body = isRecord(req.body) ? req.body : {};
    const { transactionId, account, package: packageValue, addOns: addOnsValue, paymentMethod: paymentValue, billingZip, amountCharged } = body;
    const packageSnapshot = parsePackage(packageValue);
    const addOns = parseAddOns(addOnsValue);
    const paymentMethod = parsePaymentMethod(paymentValue);
    const expectedAmount =
        (packageSnapshot?.priceMonthly ?? 0) +
        (addOns?.reduce((total, addOn) => total + addOn.priceMonthly, 0) ?? 0);

    if (
        !mongoose.isValidObjectId(req.user.userId) ||
        typeof transactionId !== "string" ||
        !/^DTV-[A-Z0-9]{12}$/.test(transactionId) ||
        !isRecord(account) ||
        !isText(account.fullName, 160) ||
        typeof account.email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email) ||
        !packageSnapshot ||
        !addOns ||
        !paymentMethod ||
        typeof billingZip !== "string" ||
        !/^\d{5}$/.test(billingZip) ||
        !Number.isFinite(amountCharged) ||
        amountCharged <= 0 ||
        amountCharged > 10000 ||
        Math.abs(amountCharged - expectedAmount) > 0.01
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid order details"
        });
    }

    try {
        const order = await Order.create({
            transactionId,
            userId: req.user.userId,
            account: {
                fullName: account.fullName.trim(),
                email: account.email.trim().toLowerCase()
            },
            package: packageSnapshot,
            addOns,
            paymentMethod,
            billingZip,
            amountCharged
        });

        return res.status(201).json({
            success: true,
            orderId: order._id.toString(),
            transactionId: order.transactionId
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This transaction has already been saved"
            });
        }
        console.error("Unable to save order:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to save order"
        });
    }
}

module.exports = { getOrders, createOrder };
