const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';

const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !['donate-food.html', 'login.html'].includes(f));

files.forEach(f => {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = content.match(/<nav class="nav-links">([\s\S]*?)<\/nav>/i);
  if (m) {
    console.log(`\n=== ${f} ===`);
    console.log(m[1].replace(/\s+/g, ' ').trim());
  }
});
