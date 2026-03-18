const mongoose = require("mongoose");

const scanSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: [true, "Please provide who is scanner!"],
        ref: "User",
    },
    scanType: {
        type: String,
        required: [true, "Please provide the scan type!"],
        enum: ["Shallow", "Deep", "Individual"]
    },
    target: {
        type: mongoose.Schema.Types.ObjectId,
        required: [true, "Please provide the target!"],
        ref: "Target"
    },
    results: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Result",
        default: null,
    },
    progress: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    status: {
        type: String,
        enum: ['Running', 'Completed', 'Cancelled'],
        default: 'Running'
    }
}, {
    timestamps: true,
    collection: "scans"
});

const Scan = mongoose.model("Scan", scanSchema);
module.exports = Scan;
