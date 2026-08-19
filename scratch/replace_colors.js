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

const replacements = [
  // Gradients
  {
    from: /linear-gradient\(135deg,\s*#FFF6C2\s*0%,\s*#FFD700\s*28%,\s*#F5B800\s*60%,\s*#C87A00\s*100%\)/gi,
    to: 'linear-gradient(135deg, #F3C74D 0%, #E5B80B 50%, #C8960C 100%)'
  },
  {
    from: /linear-gradient\(90deg,\s*#FFF6C2,\s*#FFD700,\s*#F5B800,\s*#C87A00\)/gi,
    to: 'linear-gradient(90deg, #F3C74D, #E5B80B, #C8960C)'
  },
  // Hex colors
  { from: /#FFD700/gi, to: '#E5B80B' },
  { from: /#FFE24A/gi, to: '#F3C74D' },
  { from: /#FFF6C2/gi, to: '#F3C74D' },
  { from: /#F5B800/gi, to: '#E5B80B' },
  { from: /#C87A00/gi, to: '#C8960C' },
  { from: /#D48800/gi, to: '#C8960C' },
  { from: /#D4AF37/gi, to: '#E5B80B' },
  { from: /#E5C07B/gi, to: '#E5B80B' },
  { from: /#FFE57F/gi, to: '#F3C74D' },
  // RGBA values
  { from: /rgba\(255,\s*215,\s*0,/gi, to: 'rgba(229, 184, 11,' },
  { from: /rgba\(212,\s*175,\s*55,/gi, to: 'rgba(229, 184, 11,' },
];

let changedCount = 0;

walkDir(srcDir, (file) => {
  if (file.endsWith('.scss') || file.endsWith('.css') || file.endsWith('.js') || file.endsWith('.jsx')) {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    for (const r of replacements) {
      content = content.replace(r.from, r.to);
    }

    if (content !== original) {
      fs.writeFileSync(file, content, 'utf8');
      console.log('Updated:', file);
      changedCount++;
    }
  }
});

console.log(`Total files updated: ${changedCount}`);
