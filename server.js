const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect to MongoDB
const connectDB = async () => {
    let mongoUri = process.env.MONGO_URI;

    // Use memory server if no URI provided or if default local fails
    if (!mongoUri || mongoUri === 'mongodb://localhost:27017/learning_platform') {
        try {
            const mongod = await MongoMemoryServer.create();
            mongoUri = mongod.getUri();
            console.log('Using In-Memory MongoDB:', mongoUri);
        } catch (err) {
            console.log('In-memory DB failed to start, falling back to local');
            mongoUri = 'mongodb://localhost:27017/learning_platform';
        }
    }

    try {
        await mongoose.connect(mongoUri);
        console.log('MongoDB Connected');

        // Run seed data
        const seedData = require('./seed');
        await seedData();
    } catch (err) {
        console.error('MongoDB Connection Error:', err);
    }
};

connectDB();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/documents', require('./routes/documents'));

// Fallback for SPA or simple serving
app.get(/(.*)/, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
