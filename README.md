# CampusDrive — Multi-tenant SaaS File Vault

A full-stack implementation of Cloud Hackathon 2026 Problem 3.

## Project overview
CampusDrive is a multi-tenant file vault for ABES clubs and departments. Each tenant has private files, members, quota, version history and expiring share links.

## System parameters
Configured in `backend/src/config.js`:
- Tenant quota: 15 MB
- Share-link expiry: 10 minutes
- Versions retained: 3
- Allowed types: PDF, PNG, JPG/JPEG, DOCX

## Technical architecture
- **Frontend:** React + Vite, deployed as a static web app on Vercel/Netlify (PaaS).
- **Backend:** Node.js + Express REST API, deploy on Render (PaaS).
- **Database:** MongoDB Atlas M0 stores users, tenants, file metadata, version metadata, share links and activity logs (DBaaS).
- **Object storage:** Cloudinary stores file bytes; files are never stored on the API server's disk.
- **Service model:** CampusDrive is the SaaS application delivered to multiple tenants on shared infrastructure, with tenant-scoped authorization.

`docs/architecture.md` contains the architecture diagram source.

## Proof of zero cost
Use only the free tiers of MongoDB Atlas, Cloudinary, and the selected frontend/backend hosts. No card is required by this project and no paid plan is started. Confirm each provider's current signup terms before creating accounts.

## Scaling to 800 users
The API is stateless: JWTs carry identity, and durable data lives in MongoDB/Cloudinary. With 800 concurrent users, the first limits are likely free-tier API concurrency/CPU, database connection capacity, and storage bandwidth. Use connection pooling, indexes, pagination, upload size limits, and rate limiting. Horizontal API instances or serverless functions provide elasticity; a managed database and object store scale independently. Free tiers may throttle or pause, so load testing must be performed within provider limits.

## Setup and API

### Requirements
- Node.js 20+
- MongoDB Atlas connection string
- Cloudinary account (cloud name, API key and API secret)

### 1. Configure backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Set `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `.env`.

### 2. Configure frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Set `VITE_API_URL` to the backend URL (local default is `http://localhost:5000`).

### API endpoints
| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Deployment health check |
| POST | `/api/auth/register` | Create tenant owner and tenant |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/tenants/join` | Join with invite code |
| GET | `/api/tenants` | My tenants |
| GET | `/api/tenants/:id/usage` | Used and remaining quota |
| GET | `/api/tenants/:id/activity` | Tenant activity log |
| POST | `/api/files` | Upload file / create new version |
| GET | `/api/files?tenantId=...` | List tenant files |
| GET | `/api/files/:id` | File metadata and versions |
| GET | `/api/files/:id/download` | Download latest version |
| POST | `/api/files/:id/share` | Create 10-minute share link |
| POST | `/api/files/:id/restore/:versionId` | Restore a previous version |
| DELETE | `/api/files/:id` | Delete file and all versions |
| GET | `/s/:token` | Public expiring share download |

All protected routes require `Authorization: Bearer <JWT>`. Tenant membership and file ownership are checked server-side; never trust tenant IDs supplied by the browser alone.

## Important links
- Live demo: add after deployment
- Backend health: add after deployment (`/health`)
- GitHub repository: add your public repository URL
- Demo video: add your unlisted 2–3 minute video

## Declaration
This project was generated with AI assistance. Review, understand, test and customize every part before submitting. Add your own name, roll number, commits, deployment links and an accurate declaration. Do not claim work or testing you have not personally completed.
