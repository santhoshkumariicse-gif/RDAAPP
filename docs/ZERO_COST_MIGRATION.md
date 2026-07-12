# RDA Platform — Zero-Cost Infrastructure Migration Report

This report documents the architectural shift, migration path, code changes, and configuration settings required to transition the **RDA Platform** from an Azure-based architecture to a production-ready, zero-cost cloud infrastructure using free-tier services.

---

## 1. Complete Migration Plan
The migration strategy converts the project from a proprietary cloud architecture into a portable, cloud-agnostic setup.

```mermaid
gantt
    title Zero-Cost Migration Phases
    dateFormat  YYYY-MM-DD
    section Phase 1: Cleanup
    Pruning Azure packages & scripts       :done, 2026-05-19, 1d
    section Phase 2: Core Refactor
    Database schema to Neon PG             :done, 2026-05-19, 1d
    Cloudinary storage implementation      :done, 2026-05-19, 1d
    Standard local JWT auth flow           :done, 2026-05-19, 1d
    section Phase 3: Services & AI
    Winston/Morgan log integrations        :done, 2026-05-19, 1d
    Google Gemini Chatbot implementation   :done, 2026-05-19, 1d
    Firebase Cloud Messaging configuration :done, 2026-05-19, 1d
    section Phase 4: Deploy Configuration
    Railway & Cloudflare Pages setups     :done, 2026-05-19, 1d
```

- **Phase 1: Cleanup**: Delete all Azure-specific code, serverless functions, deployment configurations, and pipelines. Remove `@azure` dependencies from backend and frontend manifests.
- **Phase 2: Core Refactor**: Set up Neon PostgreSQL, refactor Prisma schema, create the Cloudinary upload handler, and implement JWT auth middleware with route protections.
- **Phase 3: Services & AI**: Integrate Winston/Morgan logging, set up Firebase messaging triggers, and deploy Google Gemini customer assistant services.
- **Phase 4: Deployment**: Define Railway Nixpacks and Docker configs, Cloudflare SPA redirects, and build settings.

---

## 2. Files to Modify

The following files have been modified to implement the new architecture:

| File Name | Location | Purpose |
| :--- | :--- | :--- |
| `package.json` | `backend/` | Removed `@azure/functions`, `@azure/storage-blob`, `azure-function-express`, and `jwks-rsa`. Added `cloudinary` and `file-type`. |
| `package.json` | `frontend/` | Removed `@azure/msal-browser` and `@azure/msal-react`. |
| `auth.js` | `backend/src/middleware/` | Switched from Microsoft Entra ID verification to local `jwt.verify` signatures. |
| `authController.js` | `backend/src/controllers/` | Removed `azureLogin` routing logic and mapped file uploads to `uploadService`. |
| `auth.js` | `backend/src/routes/` | Deleted the `/azure/login` post handler mapping. |
| `env.js` | `backend/src/config/` | Deleted Entra ID client and tenant variables. |
| `main.jsx` | `frontend/src/` | Cleaned up MSAL context providers. |
| `AuthContext.jsx` | `frontend/src/context/` | Removed Azure AD login hooks. |
| `Login.jsx` | `frontend/src/pages/` | Stripped out Microsoft SSO button styling and hooks. |
| `NetworkConfig.jsx` | `frontend/src/pages/` | Directed connections to cloud backend. |
| `openapi.yaml` | `openapi/` | Replaced Azure domain template hosts with standard variables. |
| `SECURITY.md` | `docs/` | Updated JWT verification environment instructions. |
| `03-architecture.md` | `docs/` | Switched high-level architectural diagram to container host. |

---

## 3. Files to Delete

All Azure-related files and scripts have been deleted from the repository:

- **Azure Functions Serverless Module**: `backend/azure-functions/` (entire directory)
- **Credential Metadata**:
  - `backend/.azure-secrets.json`
  - `backend/.funcignore`
  - `backend_profile.xml`
  - `storage_conn.txt`
  - `frontend_token.txt`
- **Deployment Scripts**:
  - `scripts/azure-deploy-all-fixed.ps1`, `azure-deploy-all.ps1`, `azure-deploy.ps1`
  - `scripts/azure-provision-final-v2.ps1`, `azure-provision-final-v3.ps1`, `azure-provision-final.ps1`, `azure-provision-fixed.ps1`, `azure-provision.ps1`, `azure-provision.sh`
  - `scripts/build-function-artifact.ps1`
  - `scripts/configure-live-azure.ps1`
  - `scripts/deploy-api-webapp-linux.ps1`
  - `scripts/deploy-function-app-slim.ps1`, `deploy-function-app.ps1`, `deploy-function-linux.ps1`
  - `scripts/integration-test-azure.ps1`
  - `scripts/prepare-azure-package.ps1`
  - `scripts/validate-azure-deploy.ps1`
- **CI/CD Pipelines**:
  - `.github/workflows/azure-backend.yml`, `azure-frontend.yml`
  - `.github/workflows/backend.yml`, `frontend.yml`, `frontend-ci-cd.yml`
  - `.github/workflows/db-storage-monitor.yml`
- **Frontend MSAL Config**:
  - `frontend/src/authConfig.js`
- **Mobile Provider Skeleton**:
  - `mobile/lib/features/auth/providers/azure_auth_provider.dart`

---

## 4. New Environment Variables

### Backend Configuration Variables (`backend/.env`)
```ini
# PostgreSQL DB Connection URL (Neon pooler URL for production)
DATABASE_URL="postgresql://neondb_owner:password@ep-pooled-endpoint-pooler.neon.tech/neondb?sslmode=require"

# Standard Authentication Settings
JWT_SECRET="generate_at_least_32_characters_random_string"
JWT_EXPIRE="7d"

# Cloudinary CDN Configuration
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"

# Gemini Support Bot Configuration
GEMINI_API_KEY="your_google_ai_studio_api_key"
GEMINI_MODEL="gemini-1.5-flash"

# Mail Configuration
SMTP_HOST="smtp.mailtrap.io"
SMTP_USER="smtp_user"
SMTP_PASS="smtp_pass"
```

### Frontend Configuration Variables (`frontend/.env.production`)
```ini
# Railway API deployment endpoint
VITE_API_URL="https://rda-api.up.railway.app/api"
```

---

## 5. Cloudinary Implementation

File uploads are handled by the Express backend via Multer and a dedicated upload utility. It streams buffers directly to Cloudinary. If credentials are missing, it automatically stores files locally in the public `/uploads` directory.

### uploadService.js (`backend/src/utils/uploadService.js`)
```javascript
const cloudinary = require('cloudinary').v2;
const path = require('path');
const fs = require('fs');

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;

let isCloudinaryConfigured = false;
if (CLOUD_NAME && API_KEY && API_SECRET) {
  cloudinary.config({
    cloud_name: CLOUD_NAME,
    api_key: API_KEY,
    api_secret: API_SECRET
  });
  isCloudinaryConfigured = true;
}

async function uploadFile(buffer, originalName, userId, mimeType) {
  if (isCloudinaryConfigured) {
    try {
      const publicId = `avatar-${userId}-${Date.now()}`;
      const uploadStream = () => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'rda-avatars',
              public_id: publicId,
              resource_type: 'image'
            },
            (error, result) => {
              if (error) return reject(error);
              resolve(result.secure_url);
            }
          );
          stream.end(buffer);
        });
      };
      return await uploadStream();
    } catch (e) {
      console.warn('Cloudinary upload failed. Falling back to local upload:', e.message);
    }
  }

  // Local fallback: Save to public uploads directory
  const ext = path.extname(originalName);
  const fileName = `avatar-${userId}-${Date.now()}${ext}`;
  const uploadDir = path.join(__dirname, '..', '..', 'uploads');
  
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  const filePath = path.join(uploadDir, fileName);
  fs.writeFileSync(filePath, buffer);
  
  const baseUrl = process.env.BACKEND_URL || 'http://localhost:5000';
  return `${baseUrl}/uploads/${fileName}`;
}

module.exports = { uploadFile };
```

---

## 6. Neon Implementation

The datastore layer utilizes **Neon serverless PostgreSQL**.

### Prisma Configuration (`backend/prisma/schema.prisma`)
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}
```

### Connection Pooling Strategy
- **Production**: Configure the `DATABASE_URL` environment variable using Neon’s pooled connection string (e.g. `postgresql://user:pass@ep-endpoint-pooler.neon.tech/db`). This handles connection scaling and reduces resource exhaustion on free tier limits.
- **Local Dev**: Use Neon's direct connection string (unpooled) or configure local SQLite mapping for dev tasks.

---

## 7. Railway Deployment Setup

Prepare backend for Railway deployment.

### build config (`backend/railway.json`)
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "DOCKER"
  },
  "deploy": {
    "numReplicas": 1,
    "restartPolicyMaxRetries": 10,
    "healthcheckPath": "/api/health",
    "healthcheckTimeout": 30
  }
}
```

### run task (`backend/Procfile`)
```text
web: npm run db:deploy && node src/server.js
```

---

## 8. Cloudflare Deployment Setup

React dynamic history routes must be correctly intercepted. A redirects configuration file prevents Cloudflare from throwing 404 errors during client page reloads.

### Redirects file (`frontend/public/_redirects`)
```text
/*    /index.html   200
```

### Build & Deploy Instructions:
1. Connect your Github repository in Cloudflare Pages console.
2. Select **Vite** as the framework preset.
3. Configure the build parameters:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Set the environment variable `VITE_API_URL` to point to the Railway API endpoint.

---

## 9. Firebase Integration Setup

Push alerts use standard **Firebase Cloud Messaging**.

### Notification Helper (`backend/src/services/notificationService.js`)
```javascript
const admin = require('firebase-admin');

let fcmInitialized = false;
if (process.env.FCM_SERVICE_ACCOUNT_KEY) {
  try {
    const serviceAccount = JSON.parse(process.env.FCM_SERVICE_ACCOUNT_KEY);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    fcmInitialized = true;
  } catch (error) {
    console.error('Failed to initialize Firebase Admin SDK:', error);
  }
}

async function sendPushNotification(token, title, body, data = {}) {
  if (!fcmInitialized) {
    console.log(`[FCM Mock] Push alert to token ${token}: ${title} - ${body}`);
    return;
  }
  
  const message = {
    notification: { title, body },
    data,
    token
  };
  
  try {
    const response = await admin.messaging().send(message);
    console.log('Successfully sent FCM message:', response);
    return response;
  } catch (error) {
    console.error('Error sending FCM message:', error);
  }
}

module.exports = { sendPushNotification };
```

### Flutter FCM Integration Setup:
1. Place the generated `google-services.json` file inside `mobile/android/app/`.
2. Configure the Firebase messaging package inside Flutter:
```dart
FirebaseMessaging.onMessage.listen((RemoteMessage message) {
  // Handle foreground messages
  print("Push notification received: ${message.notification?.title}");
});
```

---

## 10. Gemini AI Integration Setup

The chatbot assistant uses the official `@google/genai` library and the lightweight `gemini-1.5-flash` model.

### Chat Controller (`backend/src/services/geminiService.js`)
```javascript
const { GoogleGenAI } = require('@google/genai');

const apiKey = process.env.GEMINI_API_KEY;
let aiClient = null;

if (apiKey) {
  aiClient = new GoogleGenAI({ apiKey });
}

async function generateChatResponse(messageHistory, userMessage) {
  if (!aiClient) {
    return "Gemini AI is not configured. Please contact support at support@rda.com.";
  }
  
  try {
    const formattedContents = messageHistory.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    }));
    
    formattedContents.push({
      role: 'user',
      parts: [{ text: userMessage }]
    });

    const response = await aiClient.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
      contents: formattedContents,
      systemInstruction: "You are the RDA Acting Driver Platform Assistant. Help users with booking lorries and managing driver schedules. Be concise and friendly."
    });
    
    return response.text;
  } catch (error) {
    console.error('Gemini API Error:', error);
    return "Sorry, I am having trouble responding right now. Please try again later.";
  }
}

module.exports = { generateChatResponse };
```

---

## 11. Final Architecture Diagram

The target architecture is fully cloud-agnostic and relies on zero-cost tiers:

```mermaid
flowchart TB
  subgraph clients [Client Tier]
    React[React Web Dashboard\nCloudflare Pages - Free]
    Flutter[Flutter Mobile Client\nAPK Release distribution]
  end

  subgraph backend [API Tier]
    Railway[Node.js Express Monolith\nRailway Free Container]
  end

  subgraph db [Data Tier]
    Neon[(Neon serverless PostgreSQL\nFree pooled instance)]
  end

  subgraph external [Services Tier]
    Cloudinary[Cloudinary Free\nAvatar/File Storage]
    Gemini[Google Gemini AI\nFree tier support chatbot]
    FCM[Firebase FCM\nFree device push alerts]
  end

  React -->|HTTPS REST| Railway
  Flutter -->|HTTPS REST| Railway
  
  Railway -->|Prisma connection pool| Neon
  Railway -->|Stream uploads| Cloudinary
  Railway -->|Generate prompts| Gemini
  Railway -->|Deliver push| FCM
```

---

## 12. Deployment Checklist

- `[ ]` **Neon Setup**: Provision a database cluster on Neon. Execute database seed script `npx prisma db push`.
- `[ ]` **Cloudinary Configuration**: Set up Cloudinary credentials.
- `[ ]` **Google AI Studio**: Create a free API key for Gemini.
- `[ ]` **Railway Deployment**: Create a new service on Railway, copy environment variables, and deploy backend directory.
- `[ ]` **Cloudflare Pages**: Connect GitHub repo, set environment endpoint variables, and deploy client build (`npm run build`).
- `[ ]` **Mobile Releases**: Configure backend host endpoint inside `mobile/lib/core/config/app_config.dart` and compile build (`flutter build apk --release`).

---

## 13. Cost Analysis

The platform is designed to operate on free tiers:

| Component | Service Provider | Free Tier Limits | Monthly Cost |
| :--- | :--- | :--- | :---: |
| **Frontend Web** | Cloudflare Pages | Unlimited bandwidth, 100 builds/month | **₹0/mo** |
| **Backend API** | Railway Free Tier | $5/month usage credit (500 execution hours) | **₹0/mo** |
| **Database** | Neon PostgreSQL | 0.5 GiB storage, auto-suspend idle pools | **₹0/mo** |
| **File Storage** | Cloudinary | 25 Credits (25 GB storage / monthly bandwidth) | **₹0/mo** |
| **Notifications** | Firebase FCM | Unlimited push notification messages | **₹0/mo** |
| **Chatbot AI** | Google Gemini | 15 RPM, 1 million TPM, 1,500 RPD (Free API) | **₹0/mo** |
| **Authentication** | Standard Custom JWT | Self-signed signatures on CPU logic | **₹0/mo** |
| **Logging** | Winston & Morgan | Logs printed to stdout (captured by Railway) | **₹0/mo** |
| **Total** | | | **₹0/mo** |

---

## 14. Production Readiness Report

The architecture has been hardened to ensure security and scalability on free tiers:

1. **Security Policy**: Helmet headers, custom CORS locks, JWT expire configurations, and input sanitization to block script injection.
2. **File Safety**: Custom upload filters enforce a strict 1MB size limit and perform magic byte verification (`file-type` checks) to block malicious files masquerading as images.
3. **Database Performance**: Pervasive geo Radius search indexes map active lorry and driver coordinate structures efficiently.
4. **Offline Resilience**: Cloudinary uploads automatically fallback to local folder streams if connections are interrupted.
