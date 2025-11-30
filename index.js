<<<<<<< HEAD
// server.js
const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3100;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Endpoint to return list of background images as JSON
app.get('/backgrounds', (req, res) => {
    const bgFolder = path.join(__dirname, 'public', 'backgrounds');

    fs.readdir(bgFolder, (err, files) => {
        if (err) return res.status(500).send('Unable to read background folder');

        const images = files.filter(file => /\.(jpg|jpeg|png|gif)$/i.test(file));
        res.json(images);
    });
});

app.listen(PORT, () => {
    console.log(`Deegitals Timer is now running✅ Click here: http://localhost:${PORT}/primary.html`);
=======
// server.js
const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3100;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Endpoint to return list of background images as JSON
app.get('/backgrounds', (req, res) => {
    const bgFolder = path.join(__dirname, 'public', 'backgrounds');

    fs.readdir(bgFolder, (err, files) => {
        if (err) return res.status(500).send('Unable to read background folder');

        const images = files.filter(file => /\.(jpg|jpeg|png|gif)$/i.test(file));
        res.json(images);
    });
});

app.listen(PORT, () => {
    console.log(`✅ Dominion City SAT is running at http://localhost:${PORT}`);
>>>>>>> efe036b (Add new codes plus updates)
});