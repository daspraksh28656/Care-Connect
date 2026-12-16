const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';
fs.readdirSync(dir).filter(f => f.endsWith('.html')).forEach(f => {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = content.match(/<a[^>]*class=["'](?:brand|sidebar-logo|logo)[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
  if (m) {
    console.log(`\n=== ${f} ===`);
    console.log(m[0].replace(/\s+/g, ' ').slice(0, 200));
  } else {
    // Check if there is any brand or logo or header
    const m2 = content.match(/<header[\s\S]*?<\/header>/i);
    if (m2) {
      console.log(`\n=== ${f} (HEADER ONLY) ===`);
      console.log(m2[0].replace(/\s+/g, ' ').slice(0, 200));
    } else {
      console.log(`\n=== ${f} (NO LOGO/HEADER MATCH) ===`);
    }
  }
});
