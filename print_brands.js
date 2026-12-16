const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !['donate-food.html', 'login.html'].includes(f));
files.forEach(f => {
  const c = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = c.match(/<a[^>]*class=["']brand["'][^>]*>[\s\S]*?<\/a>/i);
  if (m) {
    console.log('--- ' + f + ' ---');
    console.log(m[0]);
  }
});
