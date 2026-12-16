const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';

const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !['donate-food.html', 'login.html'].includes(f));

files.forEach(f => {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = content.match(/<header[\s\S]*?<\/header>/i);
  console.log(`\n=================== ${f} ===================`);
  if (m) {
    // print first 400 chars of header
    console.log(m[0].replace(/\s+/g, ' ').slice(0, 350));
  } else {
    console.log('NO HEADER FOUND');
  }
});
