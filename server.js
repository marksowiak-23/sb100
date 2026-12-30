import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 8080;

const appEnv = process.env.VITE_APP_ENV || process.env.SB_ENV || 'prod';
const isProd = appEnv === 'prod';

// Standard HTTP Security Headers (clickjacking, MIME sniffing, HSTS, referrer & permissions policy)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(self), microphone=(self), payment=(self "https://js.stripe.com")');
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://accounts.google.com https://apis.google.com https://js.stripe.com https://appleid.cdn-apple.com https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://storage.googleapis.com https://*.googleusercontent.com https://images.unsplash.com https://www.google-analytics.com https://www.googletagmanager.com https://*.realbackstory.com https://*.mybackstory.org https://*.run.app",
    "media-src 'self' data: blob: https://storage.googleapis.com https://*.realbackstory.com https://*.mybackstory.org https://*.run.app",
    "connect-src 'self' https://*.realbackstory.com https://*.mybackstory.org https://*.run.app https://storage.googleapis.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://accounts.google.com https://api.stripe.com https://r.stripe.com https://m.stripe.network https://challenges.cloudflare.com",
    "frame-src 'self' https://accounts.google.com https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com https://appleid.apple.com https://challenges.cloudflare.com",
    "form-action 'self' https://appleid.apple.com https://accounts.google.com https://checkout.stripe.com",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  res.setHeader('Content-Security-Policy', cspDirectives);
  if (isProd || req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Search engine index control: Enforce X-Robots-Tag header on non-production environments
if (!isProd) {
  app.use((req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    next();
  });
}

// Dynamic robots.txt route (welcomes search & AI citation crawlers in prod; blocks all in non-prod)
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  if (!isProd) {
    res.send("User-agent: *\nDisallow: /\n");
  } else {
    res.send([
      "User-agent: *",
      "Allow: /",
      "Disallow: /admin",
      "Disallow: /api/",
      "",
      "User-agent: OAI-SearchBot",
      "Allow: /",
      "",
      "User-agent: ChatGPT-User",
      "Allow: /",
      "",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      "User-agent: Claude-SearchBot",
      "Allow: /",
      "",
      "Sitemap: https://www.realbackstory.com/sitemap.xml",
      ""
    ].join('\n'));
  }
});

// Dynamic XML Sitemap route
app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml');
  if (!isProd) {
    res.send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n');
    return;
  }
  const today = new Date().toISOString().split('T')[0];
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://www.realbackstory.com/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://www.realbackstory.com/llms.txt</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>
`);
});

// Serve llms.txt with explicit UTF-8 plain-text header
app.get('/llms.txt', (req, res) => {
  res.type('text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(__dirname, 'dist', 'llms.txt'));
});

// Serve content-hashed Vite bundles with immutable 1-year browser caching
app.use(
  '/assets',
  express.static(path.join(__dirname, 'dist', 'assets'), {
    maxAge: '1y',
    immutable: true,
  })
);

// Serve static files from the 'dist' directory with sensible cache lifetimes
app.use(
  express.static(path.join(__dirname, 'dist'), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (/\.(webp|jpg|jpeg|png|svg|ico|woff2?|ttf)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  })
);

// Fallback all routes to index.html for Single Page Application routing
app.use((req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
