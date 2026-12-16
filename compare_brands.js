const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';

const files = ['index_careconnect.html', 'about.html', 'food-share.html', 'admin-dashboard.html', 'auth.html', 'donate-food.html'];
files.forEach(f => {
  const p = path.join(dir, f);
  if (!fs.existsSync(p)) return;
  const content = fs.readFileSync(p, 'utf8');
  const m = content.match(/<a[^>]*class=["']brand["'][^>]*>([\s\S]*?)<\/a>/i);
  console.log(`\n=================== ${f} ===================`);
  if (m) {
    console.log(m[0]);
  } else {
    console.log('NO .brand match!');
  }
});
