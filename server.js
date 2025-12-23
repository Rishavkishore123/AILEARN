
// @ts-nocheck
const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const port = process.env.PORT || 8080;

const staticFilesPath = path.join(__dirname, '');
console.log(`Serving static files from: ${staticFilesPath}`);

// Enable CSP to allow 'unsafe-eval' which is required for in-browser Babel compilation
app.use((req, res, next) => {
  res.setHeader(
    "Content-Security-Policy", 
    "default-src * data: blob: filesystem: about: ws: wss: 'unsafe-inline' 'unsafe-eval'; script-src * data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src * data: blob: 'unsafe-inline'; img-src * data: blob: 'unsafe-inline'; frame-src * data: blob:;"
  );
  next();
});

// Middleware to handle extension resolution for TSX/TS files
app.use((req, res, next) => {
  // If path ends with /, let static middleware handle index.html
  if (req.path.endsWith('/')) {
    return next();
  }

  // Check if the request is for a file that exists directly
  const directPath = path.join(staticFilesPath, req.path);
  if (fs.existsSync(directPath) && fs.statSync(directPath).isFile()) {
     // If it is a .ts or .tsx file, serve as javascript
     if (req.path.endsWith('.ts') || req.path.endsWith('.tsx')) {
       res.set('Content-Type', 'application/javascript');
     }
     return next();
  }

  // Try to resolve extensionless requests
  const possibleExtensions = ['.tsx', '.ts', '.jsx', '.js'];
  for (const ext of possibleExtensions) {
    const fullPath = directPath + ext;
    if (fs.existsSync(fullPath)) {
      if (ext === '.tsx' || ext === '.ts') {
         // Serve TSX/TS as standard JS so Babel/Browser accepts it
         res.set('Content-Type', 'application/javascript'); 
      }
      return res.sendFile(fullPath);
    }
  }
  
  next();
});

app.use(express.static(staticFilesPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(staticFilesPath, 'index.html'));
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
