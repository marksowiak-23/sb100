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
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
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

// Dynamic robots.txt route
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  if (!isProd) {
    res.send("User-agent: *\nDisallow: /\n");
  } else {
    res.send("User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: https://www.realbackstory.com/sitemap.xml\n");
  }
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
