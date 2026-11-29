const mongoose = require('mongoose');

const tagSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        tier: { type: String, enum: ['Primary', 'Long-Tail'], required: true },
        relevanceScore: { type: Number, min: 1, max: 100, required: true }
    },
    { _id: false }
);

const videoSchema = new mongoose.Schema({
    originalName: { type: String, required: true },
    storedFilename: { type: String, required: true },
    fileSize: { type: Number, required: true },
    seoData: {
        title: { type: String },
        description: { type: String },
        tags: [tagSchema]
    },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Video', videoSchema);
