# CampusDrive ☁️

### Your Digital Campus Vault

CampusDrive is a full-stack cloud-based file management and collaboration platform designed for campus teams. It provides a secure workspace where users can upload, manage, organize, share, and access their files.

## 🚀 Live Deployment

| Component | URL |
|---|---|
| **Frontend** | https://campusdrive-frontend-2yor.onrender.com |
| **Backend API** | https://campusdrive-api-4kyk.onrender.com |
| **Health Check** | https://campusdrive-api-4kyk.onrender.com/health |

## ✨ Features

- **User Authentication:** User registration and login.
- **Team Workspaces:** Create and access collaborative workspaces.
- **File Management:** Upload, access, and manage files.
- **Cloud Storage:** Store files using Cloudinary.
- **File Sharing:** Share files using shareable links.
- **Version History:** Maintain previous versions of files.
- **Activity Tracking:** Track workspace activities.
- **Storage Quota:** 15 MB storage limit per workspace.
- **Responsive Interface:** Clean and user-friendly design.

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Cloudinary

### Deployment & Tools
- GitHub – Source Code Management
- Render – Frontend and Backend Hosting
- MongoDB Atlas – Cloud Database
- Cloudinary – File Storage

## 📁 Project Structure

```text
CampusDrive/
│
├── backend/
│   ├── src/
│   │   ├── config.js
│   │   ├── middleware.js
│   │   ├── models.js
│   │   ├── server.js
│   │   └── storage.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .env.example
│
├── docs/
├── .gitignore
└── README.md
```

## ⚙️ Local Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/aniruddhvashishtha196/CampusDrive.git
cd CampusDrive
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Configure your backend environment variables in a `.env` file using `.env.example` as a reference.

Start the backend:

```bash
npm start
```

### 3. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file and configure:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## 🌐 API Health Check

The deployed backend provides a health-check endpoint:

```http
GET /health
```

It returns the API status, registered roll number, problem number, and commit information.

## ☁️ Deployment

CampusDrive is deployed using Render.

- Frontend: Render Static Site
- Backend: Render Web Service
- Database: MongoDB Atlas
- File Storage: Cloudinary

Both frontend and backend are connected to the GitHub repository for deployment.

## 🔐 Security

- Sensitive environment variables are not stored in the public repository.
- JWT-based authentication is used.
- Database credentials and API secrets must be configured through environment variables.

## 👨‍💻 Developer

**Aniruddh Vashishtha**

Roll Number: `2500320100196`

**Project:** CampusDrive

**Problem Statement:** Problem 3 – Cloud Hackathon 2026

---

⭐ *CampusDrive – A smarter way to store, manage, and share campus files.*

