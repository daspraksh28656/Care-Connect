const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';

const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !['donate-food.html', 'login.html'].includes(f));

files.forEach(f => {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const cssMatches = content.match(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi) || [];
  console.log(`\n=== ${f} ===`);
  cssMatches.forEach(c => console.log('  ', c));
  const hasInlineStyle = content.includes('<style');
  if (hasInlineStyle) {
    // Check if inline style overrides navbar or header or body or brand
    const styleBlock = content.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    if (styleBlock) {
      const s = styleBlock[1];
      const overrides = [];
      if (s.includes('.navbar') || s.includes('header')) overrides.push('navbar/header');
      if (s.includes('.brand')) overrides.push('.brand');
      if (s.includes('body')) overrides.push('body');
      if (overrides.length > 0) {
        console.log('   Inline style overrides:', overrides.join(', '));
      }
    }
  }
});
