const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Document = require('./models/Document');
const User = require('./models/User');

const createPDF = (title, content, filename) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument();
        const stream = fs.createWriteStream(filename);
        doc.pipe(stream);

        doc.fontSize(25).text(title, { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text(content);

        doc.end();
        stream.on('finish', () => resolve());
        stream.on('error', reject);
    });
};

const seedData = async () => {
    // Check if documents exist
    try {
        const count = await Document.countDocuments();
        if (count > 0) return;

        console.log('Seeding initial data...');

        // Create Admin User if not exists (for attribution)
        let admin = await User.findOne({ email: 'admin@devlearn.com' });
        if (!admin) {
            admin = { _id: new mongoose.Types.ObjectId() };
        }

        const resources = [
            {
                title: 'HTML5 Mastery Guide',
                description: 'The complete guide to semantic HTML, forms, and accessibility.',
                category: 'html',
                content: `
# HTML5 Mastery Guide

## Structure
- <!DOCTYPE html>: Defines HTML5.
- <html>: Root element.
- <head>: Meta info, title, links.
- <body>: Visible content.

## Semantic Elements
- <header>, <nav>, <main>, <article>, <section>, <aside>, <footer>
- Use these for better SEO and accessibility.

## Forms
<form>
  <label for="email">Email:</label>
  <input type="email" id="email" required>
  <button type="submit">Send</button>
</form>
                `
            },
            {
                title: 'CSS3 Visual Handbook',
                description: 'Learn Flexbox, Grid, and responsive design principles.',
                category: 'css',
                content: `
# CSS3 Visual Handbook

## Flexbox
.container {
  display: flex;
  justify-content: center; /* space-between, space-around */
  align-items: center;
}

## Grid
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

## Responsive
@media (max-width: 768px) {
  .sidebar { display: none; }
}
                `
            },
            {
                title: 'JavaScript Essentials',
                description: 'Core concepts: DOM manipulation, Fetch API, and ES6+ features.',
                category: 'javascript',
                content: `
# JavaScript Essentials

## Variables
const name = "Dev"; // Constant
let age = 30; // Mutable

## DOM Manipulation
document.getElementById('btn').addEventListener('click', () => {
  alert('Clicked!');
});

## Async/Await
async function getData() {
  const res = await fetch('/api/data');
  const data = await res.json();
  console.log(data);
}
                `
            }
        ];

        // Ensure uploads dir exists in current directory
        const uploadsDir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir);
        }

        for (const res of resources) {
            // Filename relative to public/uploads url structure? 
            // The route serves '/uploads' -> 'd:/.../uploads'
            // DB needs '/uploads/filename.pdf'
            const filenameOnly = `${res.category}_guide_${Date.now()}.pdf`;
            const absolutePath = path.join(uploadsDir, filenameOnly);

            await createPDF(res.title, res.content, absolutePath);

            await Document.create({
                title: res.title,
                description: res.description,
                category: res.category,
                filePath: `/uploads/${filenameOnly}`, // Public URL path
                uploadedBy: admin._id
            });
            console.log(`Included ${res.title}`);
        }
        console.log('Seeding complete!');
    } catch (err) {
        console.error('Seeding failed:', err);
    }
};

module.exports = seedData;
