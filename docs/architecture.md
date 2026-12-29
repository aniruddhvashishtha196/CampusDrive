# CampusDrive architecture

```mermaid
flowchart LR
  U[Students / browser] --> F[React + Vite frontend<br/>Vercel / Netlify]
  F -->|HTTPS REST + JWT| A[Node.js + Express API<br/>Render]
  A -->|Mongoose / TLS| M[(MongoDB Atlas)]
  A -->|authenticated object upload| C[(Cloudinary Storage)]
  A -->|signed short-lived delivery URL| C
  A -->|share token validation| S[Share endpoint]
  S --> C
```

The API is stateless. Tenant membership is checked on every private operation. File bytes live in Cloudinary, while MongoDB stores metadata, version references, share links and activity records.
