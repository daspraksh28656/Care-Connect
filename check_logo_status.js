const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';

fs.readdirSync(dir).filter(f => f.endsWith('.html')).forEach(f => {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  if (content.includes('fill="#1F5C3A"') || content.includes('fill="#D96A2B"')) {
    console.log('OLD LOGO:', f);
  } else {
    console.log('NEW LOGO:', f);
  }
});
