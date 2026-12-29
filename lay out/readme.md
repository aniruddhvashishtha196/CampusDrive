## ☁️ Cloud Architecture

CampusDrive follows a cloud-based, multi-layer architecture. It separates the frontend, backend, database and file storage to provide better maintainability, scalability and data management.

### Architecture Diagram

```text
                    CAMPUSDRIVE
                 CLOUD ARCHITECTURE

                         |
                         v
                   USER / BROWSER
               (Students, Teams, Clubs)
                         |
                    HTTPS Requests
                         |
                         v
             +------------------------+
             |     FRONTEND LAYER     |
             |                        |
             |       React + Vite     |
             |                        |
             |    Render Static Site  |
             +------------------------+
                         |
                     API Requests
                         |
                         v
             +------------------------+
             |      BACKEND LAYER     |
             |                        |
             |    Node.js + Express   |
             |                        |
             |   Authentication       |
             |   Business Logic       |
             |   File Operations      |
             |                        |
             |    Render Web Service  |
             +------------------------+
                         |
                  +------+------+
                  |             |
                  v             v
          +---------------+  +---------------+
          |   DATABASE    |  |  FILE STORAGE |
          |               |  |               |
          | MongoDB Atlas |  |  Cloudinary   |
          |               |  |               |
          | Users         |  | Uploaded Files|
          | Workspaces    |  | File Objects  |
          | File Metadata |  | Shared Files  |
          | Activities    |  |               |
          +---------------+  +---------------+
```

### Cloud Services Used

| Application Layer | Technology / Service | Hosting Platform |
|---|---|---|
| Frontend | React.js + Vite | Render Static Site |
| Backend | Node.js + Express.js | Render Web Service |
| Database | MongoDB Atlas | MongoDB Cloud |
| File Storage | Cloudinary | Cloudinary Cloud |

### Working of the Architecture

1. **User Layer:** Users access CampusDrive through a web browser.
2. **Frontend Layer:** React provides the user interface and sends API requests to the backend.
3. **Backend Layer:** Node.js and Express process requests, handle authentication and execute application logic.
4. **Database Layer:** MongoDB Atlas stores user information, workspace details, file metadata and activity records.
5. **Storage Layer:** Cloudinary stores uploaded files and provides cloud-based file access.

### Deployment URLs

- **Frontend:** https://campusdrive-frontend-2yor.onrender.com
- **Backend:** https://campusdrive-api-4kyk.onrender.com
- **Backend Health Check:** https://campusdrive-api-4kyk.onrender.com/health

### Architecture Benefits

- Separation of frontend and backend responsibilities.
- Cloud-based database and file storage.
- Centralized file management.
- Logical isolation between tenant workspaces.
- Easier maintenance and potential horizontal scaling.
- Application data remains independent of the backend server's local filesystem.

### Conclusion

CampusDrive uses a combination of modern web technologies and cloud services to deliver a centralized file management and collaboration platform. Its layered architecture separates application logic, database management and file storage, providing a foundation for future scalability and improvements.
