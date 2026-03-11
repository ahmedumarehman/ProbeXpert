const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
    eventType: {
        type: String,
        enum: ['INFO', 'WARNING', 'ERROR', 'CRITICAL'],
        required: [true, 'Event type must be provided'],
    },
    eventName: {
        type: String,
        required: [true, 'Event name is required'],
    },
    source: {
        type: String,
        required: [true, 'Source is required'],
    },
    message: {
        type: String,
        default: '',
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
}, {
    collection: 'logs',
});

const Log = mongoose.model('Log', logSchema);

module.exports = Log;
