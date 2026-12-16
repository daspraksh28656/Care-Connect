const fs = require('fs');
const path = require('path');

const dir = 'C:/prakash';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

files.forEach(file => {
  const fullPath = path.join(dir, file);
  const content = fs.readFileSync(fullPath, 'utf8');
  const navMatch = content.match(/<nav[^>]*class=["']nav-links["'][^>]*>([\s\S]*?)<\/nav>/i);
  if (navMatch && /track/i.test(navMatch[1])) {
    console.log(file);
    // Find the exact line
    const lines = content.split('\n');
    let inNav = false;
    lines.forEach((line, idx) => {
      if (/<nav[^>]*class=["']nav-links/i.test(line)) inNav = true;
      if (inNav && /track/i.test(line)) {
        console.log(`  Line ${idx + 1}: ${line.trim()}`);
      }
      if (inNav && /<\/nav>/i.test(line)) inNav = false;
    });
  }
});
