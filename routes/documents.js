const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Document = require('../models/Document');
const { protect, admin } = require('../middleware/auth');

// Set Storage Engine
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: function (req, file, cb) {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});

// Init Upload
const upload = multer({
    storage: storage,
    limits: { fileSize: 10000000 }, // 10MB Limit
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
}).single('document'); // Field name 'document'

// Check File Type
function checkFileType(file, cb) {
    // Allowed ext
    const filetypes = /pdf|doc|docx/;
    // Check ext
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    // Check mime
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb('Error: PDF/Docs Only!');
    }
}

// @route   POST api/documents
// @desc    Upload a document
// @access  Private/Admin
router.post('/', protect, admin, (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            res.status(400).json({ message: err });
        } else {
            if (req.file == undefined) {
                res.status(400).json({ message: 'No file selected!' });
            } else {
                const { title, description, category } = req.body;
                try {
                    const newDocument = new Document({
                        title,
                        description,
                        category: category || 'other',
                        filePath: `/uploads/${req.file.filename}`,
                        uploadedBy: req.user._id
                    });

                    const doc = await newDocument.save();
                    res.status(201).json(doc);
                } catch (error) {
                    res.status(500).json({ message: 'Server Error' });
                }
            }
        }
    });
});

// @route   GET api/documents
// @desc    Get all documents
// @access  Public
router.get('/', async (req, res) => {
    const category = req.query.category;
    let query = {};
    if (category && category !== 'all') {
        query.category = category;
    }

    try {
        const documents = await Document.find(query).sort({ createdAt: -1 });
        res.json(documents);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
