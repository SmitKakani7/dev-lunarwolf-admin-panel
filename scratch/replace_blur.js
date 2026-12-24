const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'src');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    const fullPath = path.join(dir, f);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath, callback);
    } else {
      callback(fullPath);
    }
  });
}

walkDir(srcDir, (file) => {
  if (file.endsWith('.scss') || file.endsWith('.css') || file.endsWith('.js') || file.endsWith('.jsx')) {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    content = content.replace(/background:\s*rgba\(0,\s*0,\s*0,\s*0\.88\);/g, 'background: rgba(0, 0, 0, 0.55);');
    content = content.replace(/backdrop-filter:\s*blur\(1[02]px\);/g, 'backdrop-filter: blur(6px);\n    -webkit-backdrop-filter: blur(6px);');

    if (content !== original) {
      fs.writeFileSync(file, content, 'utf8');
      console.log('Updated backdrop in:', file);
    }
  }
});

console.log('Backdrop blur update complete!');
