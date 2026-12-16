const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';
const content = fs.readFileSync(path.join(dir, 'about.html'), 'utf8');
const m = content.match(/<div class="footer-logo">([\s\S]*?)<\/div>/i);
console.log('about.html footer logo:\n', m ? m[1] : 'none');
