const fs = require('fs');
const path = require('path');
const dir = 'C:\\prakash';

const BRAND_HTML = `<a href="index.html" class="brand">
        <span class="brand-mark">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="48" height="48" aria-hidden="true">
            <!-- Green rounded-square background -->
            <rect x="48" y="48" width="400" height="400" rx="92" fill="darkgreen"/>
            <!-- Heart -->
            <path d="M256 266 C245 255 190 211 190 170 C190 145 207 128 230 128 C242 128 253 134 256 146 C263 134 273 128 286 128 C309 128 326 145 326 170 C326 211 270 255 256 266 Z" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- Open hand -->
            <path d="M112 304 L145 291 C161 280 177 270 193 266 C208 262 220 264 232 271 C242 277 252 282 265 282 L301 282 C313 282 322 290 322 301 C322 312 313 321 301 321 L253 321 L296 327 C306 328 316 326 325 321 L386 286 C398 279 410 283 416 293 C422 303 419 315 409 322 L335 374 C321 384 305 390 288 390 L221 382 C208 380 196 375 185 369 L165 357 L112 370 Z" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- Wrist / sleeve -->
            <path d="M112 304 L91 312 C83 315 79 323 81 332 L96 389 C99 400 109 406 119 402 L165 388 C174 385 179 375 176 366 L160 310 C157 300 146 296 137 299 Z" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- Palm/finger detail -->
            <path d="M193 302 C211 298 228 299 246 302 L301 302" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round"/>
          </svg>
        </span>
        <span class="brand-text"><strong>Care Connect</strong><span>Donate. Share. Deliver.</span></span>
      </a>`;

const FOOTER_LOGO_HTML = `<div class="footer-logo">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="60" aria-hidden="true">
                          <rect x="48" y="48" width="400" height="400" rx="92" fill="darkgreen"/>
                          <path d="M256 266 C245 255 190 211 190 170 C190 145 207 128 230 128 C242 128 253 134 256 146 C263 134 273 128 286 128 C309 128 326 145 326 170 C326 211 270 255 256 266 Z" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
                          <path d="M112 304 L145 291 C161 280 177 270 193 266 C208 262 220 264 232 271 C242 277 252 282 265 282 L301 282 C313 282 322 290 322 301 C322 312 313 321 301 321 L253 321 L296 327 C306 328 316 326 325 321 L386 286 C398 279 410 283 416 293 C422 303 419 315 409 322 L335 374 C321 384 305 390 288 390 L221 382 C208 380 196 375 185 369 L165 357 L112 370 Z" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
                          <path d="M112 304 L91 312 C83 315 79 323 81 332 L96 389 C99 400 109 406 119 402 L165 388 C174 385 179 375 176 366 L160 310 C157 300 146 296 137 299 Z" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
                          <path d="M193 302 C211 298 228 299 246 302 L301 302" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round"/>
                        </svg>
                    </div>`;

const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !['donate-food.html', 'login.html'].includes(f));

let updatedCount = 0;
files.forEach(f => {
  const filePath = path.join(dir, f);
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // 1. Replace brand link
  const brandRegex = /<a[^>]*class=["']brand["'][^>]*>[\s\S]*?<\/a>/i;
  if (brandRegex.test(content)) {
    content = content.replace(brandRegex, BRAND_HTML);
    changed = true;
  }

  // 2. Replace footer logo
  const footerLogoRegex = /<div class=["']footer-logo["']>[\s\S]*?<\/div>/i;
  if (footerLogoRegex.test(content)) {
    content = content.replace(footerLogoRegex, FOOTER_LOGO_HTML);
    changed = true;
  }

  // 3. Clean up extra nested </nav> if present (e.g. in user-dashboard or donor-dashboard)
  if (content.includes('</nav>\n      </nav>')) {
    content = content.replace('</nav>\n      </nav>', '</nav>');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('✓ Updated:', f);
    updatedCount++;
  }
});

console.log(`\nSuccessfully updated brand design across ${updatedCount} files!`);
