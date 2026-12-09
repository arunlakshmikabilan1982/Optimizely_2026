const mongoose = require("mongoose");

const packageSnapshotSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },
        name: { type: String, required: true },
        priceMonthly: { type: Number, required: true, min: 0 },
        channelsCount: { type: String, required: true },
        description: { type: String, required: true },
        highlights: { type: [String], default: [] }
    },
    { _id: false }
);

const addOnSnapshotSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },
        name: { type: String, required: true },
        priceMonthly: { type: Number, required: true, min: 0 },
        pricePeriod: { type: String, required: true }
    },
    { _id: false }
);

const paymentMethodSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["card", "paypal", "apple-pay", "google-pay"],
            required: true
        },
        last4: {
            type: String,
            match: /^\d{4}$/
        }
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        transactionId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        account: {
            fullName: { type: String, required: true },
            email: { type: String, required: true, lowercase: true }
        },
        package: { type: packageSnapshotSchema, required: true },
        addOns: { type: [addOnSnapshotSchema], default: [] },
        paymentMethod: { type: paymentMethodSchema, required: true },
        billingZip: { type: String, required: true, match: /^\d{5}$/ },
        amountCharged: { type: Number, required: true, min: 0 }
    },
    { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });

module.exports =
    mongoose.models.Order || mongoose.model("Order", orderSchema);
