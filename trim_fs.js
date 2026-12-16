const fs = require('fs');
const filePath = 'C:\\prakash\\food-share.html';
let content = fs.readFileSync(filePath, 'utf8');

const startMarker = '// 6. Admin Portal (Metrics, Table, Dispatch)';
const endMarker = '// Helper: Toast message';

const startIndex = content.indexOf(startMarker);
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  content = content.slice(0, startIndex) + content.slice(endIndex);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('✓ Successfully trimmed admin functions from food-share.html!');
} else {
  console.log('Markers not found:', { startIndex, endIndex });
}
