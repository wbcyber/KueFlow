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
    console.log(`KueFlow is now running. Open http://localhost:${PORT}/primary.html`);
});