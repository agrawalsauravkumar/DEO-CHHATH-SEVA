# DEO CHHATH SEVA — Production Deployment & Operations Guide

> **Organization**: NEXTGEN DEVBHOOMI FOUNDATION  
> **Application**: DEO CHHATH SEVA (देव छठ सेवा)  
> **Tagline**: *"रास्ता भी • सहायता भी • सेवा भी"*  
> **Version**: 1.4.0 (Production Release)

---

## 1. Production Architecture Overview

The DEO CHHATH SEVA platform is architected for zero-downtime high-concurrency public service delivery during the Deo Chhath Mahaparv.

```
                   [ Mobile Browsers / PWA Clients ]
                                  │
                                  ▼ (HTTPS / TLS 1.3)
                  [ Cloudflare / Load Balancer / CDN ]
                                  │
               ┌──────────────────┴──────────────────┐
               ▼                                     ▼
      [ Static PWA Assets ]                 [ Backend API Cluster ]
   Service Worker + Web App                Node.js 20+ / Express
   Offline Tile & Bundle Cache             (Port 3000, Multi-instance)
               │                                     │
               │                                     ├────────────────────────┐
               ▼                                     ▼                        ▼
       [ LocalStorage ]                     [ PostgreSQL 15+ ]        [ External Providers ]
    Offline Sync Storage                      with PostGIS 3+         • SMS Gateway (Fast2SMS)
                                             Spatial GIST Indexes     • OSRM Routing Engine
                                                     │                • OpenStreetMap Tiles
                                                     ▼
                [ Development-only Memory ]
                                         Never used in production
```

### High Availability Principles:
1. **Offline-aware PWA**: Static assets and selected verified data may be cached for limited offline use. Mutations require a live API connection.
2. **Production persistence gate**: The process may start without PostgreSQL/PostGIS, but its health is degraded and database-backed operations are unavailable. In-memory demo data is restricted to non-production development only.
3. **Stateless API layer**: API instances use PostgreSQL for persisted workflows; availability and horizontal scaling still require deployment-level health checks and capacity testing.

---

## 2. Environment Variables Reference

All sensitive credentials must be managed via production secret management (e.g., Google Cloud Secret Manager, AWS Secrets Manager, or Doppler). **Never commit production credentials to source control.**

| Variable | Required | Default | Safe for Browser? | Description |
|---|---|---|---|---|
| `PORT` | Yes | `3000` | No | Internal port for the Express application server. |
| `NODE_ENV` | Yes | `production` | No | Node execution mode (`development` vs `production`). |
| `DATABASE_URL` | Yes in production | `""` | No | Direct PostgreSQL connection URI including user, password, host, port, and database name. Used for schema initialization. When missing or unreachable, database-backed operations fail with HTTP 503; production does not use in-memory data. |
| `DATABASE_URL_POOLED` | No | `DATABASE_URL` | No | Optional Neon pooled connection URI for application queries. It must target the same database as `DATABASE_URL`. |
| `AUTH_SECRET` | Yes | `""` | No | High-entropy cryptographic string (min 32 bytes) for signing and verifying JWT tokens. |
| `VITE_MAP_TILE_URL` | No | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Yes | Public tile URL baked into the client build. Use only a provider whose tile terms permit the app's usage. |
| `VITE_MAP_ATTRIBUTION` | No | `OpenStreetMap contributors` | Yes | Required provider attribution displayed on the map canvas. |
| `VITE_ROUTING_ENGINE_URL` | No | Provider-dependent | Yes | Public routing-engine endpoint baked into the client build; verify provider capacity and terms before use. |
| `SMS_PROVIDER` | Required for production OTP | `fast2sms` | No | SMS gateway identifier recorded by the server; verify the gateway adapter and message format with the selected provider. |
| `SMS_API_KEY` | Required for production OTP | `""` | No | Private credential for the configured SMS endpoint. |
| `SMS_API_URL` | Required for production OTP | `""` | No | Private production SMS gateway endpoint. OTP delivery fails closed when it is not configured. |
| `SMS_SENDER_ID` | Optional | `DEOSEV` | No | DLT-registered 6-character sender header for India SMS delivery. |
| `OTP_DEV_MODE` | No | `false` | No | Enables simulated OTP only outside production; production always requires a configured SMS gateway. |
| `NOTIFICATION_CONFIG`| Optional| `""` | No | Webhook URL for forwarding emergency broadcasts and SOS alerts. |
| `CORS_ORIGIN` | Yes in production | No origins | No | Comma-separated exact browser origins, including `https://localhost` for the Capacitor app and the deployed website origin. |
| `TEAM_IMAGE_DIR` | Recommended | `data/team-images` | No | Persistent server-side directory for validated team profile photos. Mount durable storage here; defaults safely to data/team-images. |
| `DEMO_TEAM_SEED` | No | `false` | No | Set to `true` together with `NODE_ENV=development` only to insert five fictional, clearly marked team examples once. Never enable in production. |

Offline access resumes a previously server-verified standard-user session until its stored 24-hour expiry. The app does not generate a pretend SMS OTP when offline. Local guest access is unverified, device-local, and never grants server/admin access. Server OTP is unavailable in production unless a live SMS provider is configured; `OTP_DEV_MODE` cannot enable a test OTP in production.

Configure both database URLs in the hosting provider's secret manager, not in source control or chat. Apply and verify schema changes against a backup/staging database before production release; the live Neon database and original administrator account cannot be checked from this workspace without authorized access.

Credential-shaped database URLs were found in older tracked source revisions and have been removed from the current files. Treat any real credential ever stored there as compromised: rotate the Neon database password/role secret and update the hosting secret manager. The old Git history has not been rewritten; do not force-push a history rewrite without an approved coordinated incident-response plan.

### Administrator account provisioning

The application does not create administrator accounts or ship default credentials. This workspace has no configured production database access, so it cannot confirm whether an existing administrator is present or restore that account. First connect through the organization's approved Neon console or a trusted `psql` session and inspect identities without selecting password hashes:

```sql
SELECT id, username, email, role, status
FROM users
WHERE lower(username) = lower('<approved-login>')
   OR lower(email) = lower('<approved-login>');
```

If the approved account exists, preserve its ID and role and verify that it is active. Only after an authorized password reset, generate a salted scrypt hash from a hidden terminal prompt:

```bash
npm run admin:password-hash
```

Update that existing account by its verified ID and approved administrator role. Do not copy the password or hash into source control, chat, logs, or a deployment variable. If no approved account is found, check the organization's verified backup and obtain database-owner approval before provisioning a replacement; never create a default or public bootstrap administrator.

The current password verifier accepts `scrypt$<salt-hex>$<key-hex>` hashes. Existing hash compatibility and the original account's status must be checked privately against the configured database before release.

### Release readiness gate

Database models and some PostgreSQL-backed paths exist for facilities, parking, volunteers, help requests, announcements, lost-and-found reports, users, audit logs, and team profiles; they do not represent complete, verified persistence for every user/admin workflow. These paths have **not** been verified against a live database. When PostgreSQL is unavailable, public operational lists do not expose in-memory seed records, and configured mutation routes fail with HTTP 503 instead of claiming a volatile write succeeded. Do not treat development fallback data as operational.

Public announcements require an authorized publisher, a verified source, an explicit timezone-aware expiry later than publication, and an active published status. No expiry is synthesized. Expired, malformed, future-dated, unverified, and demo-source records are filtered out. Family safety is deliberately disabled until a persistent, consent-based backend exists. Lost-and-found API writes now use UUID-backed PostgreSQL rows and public responses omit report descriptions, names, contact data, and coordinates; the complete client moderation/contact workflow still needs end-to-end verification. Notification delivery and Android APK/device tests are also unverified.

This is **not yet cleared for live government operations**. No provisioned PostgreSQL/PostGIS database, SMS gateway, approved administrator account, or authoritative live facility/announcement dataset is configured for end-to-end verification. Map tiles/data are not confirmed available offline, and the map, emergency contacts, SMS/OTP delivery, data retention, and backup/restore procedures require operational validation. Android SDK/JDK and device testing were unavailable. Previously verified users may resume a local standard-user session until expiry; new users can choose unverified local guest access. Neither path verifies a phone number or authorizes server/admin access.

### Google Search indexing

The source build includes a canonical homepage, crawlable metadata, structured data for the publisher/application, `robots.txt`, and a sitemap containing only the actual homepage URL. The app's other screens currently share a client-side navigation shell rather than having unique public URLs, so they are not listed as separate sitemap pages. If Cloudflare's managed robots feature is enabled, verify that it does not replace the deployed `robots.txt` without the sitemap directive. After deploying the verified build, the domain owner must verify the property in Google Search Console, submit `/sitemap.xml`, inspect indexing/canonical issues, and ensure the production page is publicly reachable over HTTPS. Search ranking and appearing first are controlled by Google and cannot be guaranteed by code; unique crawlable pages, trusted links/citations, accurate current content, and time are also needed.

Before deployment, provision the production secrets and services, apply/verify the schema migration, verify role-based access with approved accounts, test every mutation across separate clients and a server restart, validate SMS/OTP delivery and incident procedures, and obtain current operational data from the responsible authorities. Do not deploy the development in-memory fallback as a public operations system.

---

## Team profiles and member-photo storage

The existing startup migration idempotently creates `team_members` and `team_demo_seed_state`; it preserves existing rows and never seeds demo profiles in production. Existing PostgreSQL installations apply this additive migration on the next application start. Back up the database before upgrading and verify that the new tables and index exist before using team management.

Admin access to the team API is limited server-side to `SUPER_ADMIN`, `ADMIN`, and `CONTENT_ADMIN`. Public clients can list only published members and retrieve only their published photos. Draft photos are served through an authenticated admin endpoint. Image uploads accept only structurally checked JPEG, PNG, or WebP files up to 5 MB; files get random server-generated names and are not served from a static directory. Admins must explicitly attest that the subject/organization granted permission before each photo upload; publishing a real member also requires this server-recorded confirmation. Demo silhouettes are exempt. Deletion and replacement attempt to remove prior files and return a warning if cleanup fails.

In production, set `TEAM_IMAGE_DIR` to a dedicated persistent volume path writable by the application user, for example `/var/lib/deo-chhath-seva/team-images`. Include this volume in encrypted backup and restore procedures. If storage is not configured in production, photo uploads fail closed. The app does not currently use cloud object storage, so multi-instance deployments must provide shared durable storage before enabling team-photo changes.

Five fictional demo profiles can be inserted once in a development database only:

```powershell
$env:NODE_ENV = 'development'
$env:DEMO_TEAM_SEED = 'true'
npm run dev
```

The seed is idempotent and tracked separately so deleting a sample profile does not cause it to reappear on a later restart. These names and silhouette images are not real Foundation members. Never enable this setting in production. The public team page displays a notice whenever demo records are published.

The migration is additive. To roll back application code while preserving data, deploy the previous application version and leave the new tables in place. To remove the feature data entirely, first export/backup the team rows and photo volume, stop all writers, and obtain database-owner approval before dropping the tables and deleting the photo directory. No rollback or production database operation was performed as part of this change.

---

## 3. PostgreSQL + PostGIS Migration Guide

### 3.1 Server Requirements
- **PostgreSQL**: Version 15 or 16
- **PostGIS**: Version 3.3 or higher
- **RAM**: Minimum 2 GB (4 GB recommended for mela peak)
- **Storage**: SSD with minimum 20 GB allocated

### 3.2 Database Provisioning Steps

1. **Connect to PostgreSQL Instance as Superuser**:
   ```bash
   psql -U postgres -h <db_host>
   ```

2. **Create Database and Dedicated Application User**:
   ```sql
   CREATE DATABASE deo_chhath_db;
   CREATE USER deo_user WITH ENCRYPTED PASSWORD 'replace_with_strong_password_32_chars';
   GRANT ALL PRIVILEGES ON DATABASE deo_chhath_db TO deo_user;
   ALTER DATABASE deo_chhath_db OWNER TO deo_user;
   \c deo_chhath_db
   GRANT ALL ON SCHEMA public TO deo_user;
   ```

3. **Install Required Extensions**:
   ```sql
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
   *Verify installation:*
   ```sql
   SELECT PostGIS_Version();
   ```

4. **Execute Schema Migration (`schema.sql`)**:
   Run the migration script located at `src/server/db/schema.sql`:
   ```bash
   psql -U deo_user -h <db_host> -d deo_chhath_db -f src/server/db/schema.sql
   ```

### 3.3 Schema Verification Checklist
Verify that all core tables and spatial indices have been created:
```sql
\dt
```
Expected Tables:
- `users`
- `volunteers`
- `facilities`
- `parking_locations`
- `shuttle_routes`
- `shuttle_points`
- `help_requests`
- `family_groups`
- `family_members`
- `family_locations`
- `lost_found_reports`
- `announcements`
- `route_alerts`
- `notifications`
- `audit_logs`
- `festival_config`

Verify PostGIS Spatial Index on Facilities:
```sql
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'facilities';
```
*(Confirms `idx_facilities_location` using `GIST (location)` is active for millisecond radius lookups).*

---

## 4. Production Deployment Methods

### Native Android App

The Android project in `android/` wraps the Vite web build with Capacitor. Deploy the API on HTTPS first, then create an untracked local `.env.local` containing `VITE_API_BASE_URL=https://<api-host>` (origin only; do not include `/api`). Set the backend's comma-separated `CORS_ORIGIN` to allow `https://localhost` (the Capacitor WebView origin) and any separately hosted web app origins. No production API hostname is embedded in source.

Install Android Studio and the Android SDK, then run `npm run android:sync` and `npm run android:open`. For a local debug package on Windows, run `.\android\gradlew.bat -p android assembleDebug`; the APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Debug APKs are for testing only. Generate a signed AAB/APK in Android Studio for release and protect the signing key outside source control. Confirm `applicationId` (`org.nextgendevbhoomi.deochhathseva`) before publishing because changing it later creates a different app listing.

### Option A: Containerized Deployment (Docker / Google Cloud Run / AWS ECS)

1. **Build Container Image**:
   Create a standard `Dockerfile`:
   ```dockerfile
   FROM node:22-alpine AS builder
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci
   COPY . .
   RUN npm run build

   FROM node:22-alpine AS runner
   WORKDIR /app
   ENV NODE_ENV=production
   ENV PORT=3000
   COPY package*.json ./
   RUN npm ci --omit=dev
   COPY --from=builder /app/dist ./dist
   COPY --from=builder /app/server.ts ./server.ts
   COPY --from=builder /app/src/server ./src/server
   RUN npm install -g tsx
   EXPOSE 3000
   USER node
   CMD ["tsx", "server.ts"]
   ```

2. **Build and Tag Image**:
   ```bash
   docker build -t gcr.io/nextgen-foundation/deo-chhath-seva:v1.4.0 .
   ```

3. **Deploy to Google Cloud Run**:
   ```bash
   gcloud run deploy deo-chhath-seva \
     --image gcr.io/nextgen-foundation/deo-chhath-seva:v1.4.0 \
     --platform managed \
     --region asia-south1 \
     --allow-unauthenticated \
     --set-env-vars NODE_ENV=production,PORT=3000 \
     --set-secrets DATABASE_URL=DEO_DB_URL:latest,AUTH_SECRET=DEO_AUTH_SECRET:latest \
     --cpu 2 \
     --memory 2Gi \
     --min-instances 2 \
     --max-instances 50
   ```

### Option B: Linux VPS / Ubuntu 22.04 LTS (Systemd + Nginx)

1. **System Preparation**:
   ```bash
   sudo apt update && sudo apt install -y nodejs npm nginx ufw
   sudo npm install -g tsx
   ```

2. **Application Directory Setup**:
   ```bash
   sudo mkdir -p /var/www/deo-chhath-seva
   sudo chown -R $USER:$USER /var/www/deo-chhath-seva
   git clone <repository-url> /var/www/deo-chhath-seva
   cd /var/www/deo-chhath-seva
   npm ci
   npm run build
   ```

3. **Configure Systemd Service (`/etc/systemd/system/deo-chhath.service`)**:
   ```ini
   [Unit]
   Description=DEO CHHATH SEVA Production Service
   After=network.target postgresql.service

   [Service]
   Type=simple
   User=www-data
   WorkingDirectory=/var/www/deo-chhath-seva
   ExecStart=/usr/local/bin/tsx /var/www/deo-chhath-seva/server.ts
   Restart=always
   RestartSec=5
   Environment=NODE_ENV=production
   Environment=PORT=3000
   EnvironmentFile=/var/www/deo-chhath-seva/.env

   [Install]
   WantedBy=multi-user.target
   ```

4. **Start & Enable Service**:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable deo-chhath
   sudo systemctl start deo-chhath
   sudo systemctl status deo-chhath
   ```

5. **Nginx Reverse Proxy Configuration (`/etc/nginx/sites-available/deo-chhath-seva`)**:
   ```nginx
   server {
       listen 80;
       server_name seva.nextgendevbhoomi.org;
       return 301 https://$host$request_uri;
   }

   server {
       listen 443 ssl http2;
       server_name seva.nextgendevbhoomi.org;

       ssl_certificate /etc/letsencrypt/live/seva.nextgendevbhoomi.org/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/seva.nextgendevbhoomi.org/privkey.pem;

       # Gzip compression for fast mobile loading
       gzip on;
       gzip_types text/plain text/css application/json application/javascript text/xml application/xml+rss text/javascript image/svg+xml;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
           proxy_read_timeout 60s;
       }
   }
   ```

---

## 5. Health Check & Monitoring

### Automated Health Verification
Verify deployment integrity using built-in health endpoints:

1. **System Health Endpoint**:
   ```bash
   curl -s -f https://seva.nextgendevbhoomi.org/api/health | jq .
   ```
   Expected response:
   ```json
   {
     "status": "HEALTHY",
     "service": "DEO CHHATH SEVA Backend",
     "organization": "NEXTGEN DEVBHOOMI FOUNDATION",
     "tagline": "रास्ता भी • सहायता भी • सेवा भी",
     "version": "1.4.0",
     "database": {
       "engine": "PostgreSQL + PostGIS",
       "isConfigured": true,
       "connectionState": "CONNECTED",
       "hasPostGIS": true,
       "activePoolSize": 5
     }
   }
   ```

2. **Database Engine Inspection**:
   ```bash
   curl -s https://seva.nextgendevbhoomi.org/api/database/status | jq .
   ```

3. **Offline Sync Package Validation**:
   ```bash
   curl -s -I https://seva.nextgendevbhoomi.org/api/sync/bundle
   ```
   Must return `HTTP/1.1 200 OK` with `Content-Type: application/json`.

---

## 6. Rollback & Disaster Recovery Procedures

### 6.1 Scenario A: Application Failure (Faulty Release Deployment)

If a newly deployed version produces unexpected errors:

1. **Cloud Run / Container Reversion**:
   Instantly shift 100% of user traffic back to the prior stable revision:
   ```bash
   # List revisions
   gcloud run revisions list --service deo-chhath-seva --region asia-south1

   # Re-route traffic instantly (0 downtime)
   gcloud run services update-traffic deo-chhath-seva \
     --region asia-south1 \
     --to-revisions=deo-chhath-seva-00014-abc=100
   ```

2. **Systemd / VPS Reversion**:
   ```bash
   cd /var/www/deo-chhath-seva
   git checkout tags/v1.3.9
   npm ci
   npm run build
   sudo systemctl restart deo-chhath
   ```

---

### 6.2 Scenario B: Database Schema Rollback

If a migration requires reversal:

1. **Prepare Rollback Script (`src/server/db/rollback_v1.4.0.sql`)**:
   ```sql
   BEGIN;
   -- Revert in reverse order of foreign keys
   DROP TABLE IF EXISTS audit_logs CASCADE;
   DROP TABLE IF EXISTS notifications CASCADE;
   DROP TABLE IF EXISTS route_alerts CASCADE;
   DROP TABLE IF EXISTS announcements CASCADE;
   DROP TABLE IF EXISTS lost_found_reports CASCADE;
   DROP TABLE IF EXISTS family_locations CASCADE;
   DROP TABLE IF EXISTS family_members CASCADE;
   DROP TABLE IF EXISTS family_groups CASCADE;
   DROP TABLE IF EXISTS help_requests CASCADE;
   DROP TABLE IF EXISTS shuttle_points CASCADE;
   DROP TABLE IF EXISTS shuttle_routes CASCADE;
   DROP TABLE IF EXISTS parking_locations CASCADE;
   DROP TABLE IF EXISTS facilities CASCADE;
   DROP TABLE IF EXISTS volunteers CASCADE;
   DROP TABLE IF EXISTS users CASCADE;
   DROP TABLE IF EXISTS festival_config CASCADE;

   -- Drop custom types
   DROP TYPE IF EXISTS route_alert_type CASCADE;
   DROP TYPE IF EXISTS announcement_status CASCADE;
   DROP TYPE IF EXISTS announcement_priority CASCADE;
   DROP TYPE IF EXISTS announcement_category CASCADE;
   DROP TYPE IF EXISTS parking_status CASCADE;
   DROP TYPE IF EXISTS facility_category CASCADE;
   DROP TYPE IF EXISTS lost_found_status CASCADE;
   DROP TYPE IF EXISTS lost_found_type CASCADE;
   DROP TYPE IF EXISTS help_request_status CASCADE;
   DROP TYPE IF EXISTS volunteer_status CASCADE;
   DROP TYPE IF EXISTS user_status CASCADE;
   DROP TYPE IF EXISTS user_role CASCADE;
   COMMIT;
   ```

2. **Execute Rollback**:
   ```bash
   psql -U deo_user -h <db_host> -d deo_chhath_db -f src/server/db/rollback_v1.4.0.sql
   ```

3. **Re-apply Previous Schema / Backup**:
   ```bash
   psql -U deo_user -h <db_host> -d deo_chhath_db -f backup_pre_release.sql
   ```

---

### 6.3 Scenario C: Complete Disaster Recovery from Backup

1. **Nightly Automated Backup Command**:
   Configure a cronjob executing every 6 hours during festival dates:
   ```bash
   pg_dump -U deo_user -h <db_host> -Fc deo_chhath_db > /backups/deo_backup_$(date +%Y%m%d_%H%M%S).dump
   ```

2. **Restoring to New Server or Replica**:
   ```bash
   # Create clean database
   dropdb -U postgres -h <db_host> deo_chhath_db
   createdb -U postgres -h <db_host> -O deo_user deo_chhath_db

   # Enable PostGIS
   psql -U postgres -h <db_host> -d deo_chhath_db -c 'CREATE EXTENSION IF NOT EXISTS postgis; CREATE EXTENSION IF NOT EXISTS "uuid-ossp";'

   # Restore custom format dump
   pg_restore -U deo_user -h <db_host> -d deo_chhath_db -v /backups/deo_backup_latest.dump
   ```

---

## 7. Emergency Contact Protocol During Chhath Mahaparv

In the event of critical infrastructure alerts during festival operational hours:
- **DevOps Incident Lead**: `tech-oncall@nextgendevbhoomi.org`
- **Mela IT Coordinator**: Available 24x7 at Central Control Room, Deo
- **District Administration Liaison**: Office of District Magistrate, Aurangabad
