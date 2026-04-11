const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 8080;

// Serve static files from the current directory
app.use(express.static(path.join(__dirname)));

// Handle Single Page Application routing (fallback to index.html)
app.get('*', (req, res) => {
    // Check if the request is for a specific HTML file, else serve index.html
    const requestedPath = path.join(__dirname, req.path);
    if (req.path.endsWith('.html')) {
        res.sendFile(requestedPath);
    } else {
        res.sendFile(path.join(__dirname, 'index.html'));
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`ImgNodus Nodal Server running on http://0.0.0.0:${PORT}`);
});
