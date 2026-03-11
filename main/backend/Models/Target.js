const mongoose = require('mongoose');

const targetSchema = new mongoose.Schema({
    domainOrIP: {
        type: String,
        unique: true,
        lowercase: true,
        required: [true, 'Domain or IP must be provided']
    }
}, {
    collection: 'targets'
});

const Target = mongoose.model('Target', targetSchema);
module.exports = Target;
