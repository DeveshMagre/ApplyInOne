const express = require("express");

const {
  createProxyMiddleware
} = require("http-proxy-middleware");

const app = express();

// Remove untrusted forwarding headers
app.use((req, res, next) => {
  delete req.headers["x-forwarded-for"];
  delete req.headers["x-forwarded-host"];
  delete req.headers["x-forwarded-proto"];
  delete req.headers["x-forwarded-port"];

  next();
});

// Route requests through Nginx
app.use(
  createProxyMiddleware({
    pathFilter: (path) => {
      const routes = [
        "/api/auth",
        "/api/jobs"
      ];

      return routes.some(route =>
        path === route ||
        path.startsWith(`${route}/`)
      );
    },

    target: "http://auth-load-balancer:80",
    changeOrigin: true,
    xfwd: true,
    proxyTimeout: 10000
  })
);

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "API Gateway running"
  });
});

app.listen(4000, () => {
  console.log("API Gateway running on port 4000");
});