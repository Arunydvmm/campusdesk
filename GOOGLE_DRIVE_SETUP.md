# Google Drive OAuth2 Setup Guide

> ⚠️ **CRITICAL:** If your OAuth consent screen is in "Testing" mode, refresh tokens
> expire every 7 days → `invalid_grant` errors. You MUST publish the app (Step 0)
> for permanent tokens. This is what caused the previous failures.

## Step 0: Publish the OAuth consent screen (REQUIRED)

1. Go to https://console.cloud.google.com/ → select your project
2. **APIs & Services → OAuth consent screen**
3. Click **"Publish app"** / set **Publishing status → In production**
4. During sign-in, Google may show "Google hasn't verified this app" —
   click **Advanced → Go to CampusDeskAKTU Drive (unsafe)** — this is normal
   for personal/unverified apps and does NOT affect functionality.

## Step 1: Get OAuth2 Credentials

1. Go to https://console.cloud.google.com/
2. Select your project (`steel-lacing-516909-k1`)
3. APIs & Services → Credentials
4. Click "Create Credentials" → "OAuth client ID"
5. Application type: **Web application**
6. Name: CampusDeskAKTU Drive
7. Authorized redirect URIs: `https://developers.google.com/oauthplayground`
8. Click "Create"
9. **Save the Client ID and Client Secret**

## Step 2: Enable Drive API

1. APIs & Services → **Library**
2. Search "Google Drive API" → **Enable**

## Step 3: Get Refresh Token

1. Go to https://developers.google.com/oauthplayground
2. Click the gear icon (⚙️) in top right
3. Check "Use your own OAuth credentials"
4. Enter your Client ID and Client Secret
5. In left panel, find "Google Drive API v3"
6. Expand it and select: `https://www.googleapis.com/auth/drive`
   (full `drive` scope — required to access folders NOT created by the app;
   `drive.file` only sees app-created files)
7. Click "Authorize APIs"
8. Sign in with your Google account → approve
9. Click "Exchange authorization code for tokens"
10. **Copy the Refresh token** (NOT the Access token)

## Step 4: Update Vercel Environment Variables

**DELETE these (Service Account — they take priority and have no storage quota):**
- ❌ GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL
- ❌ GOOGLE_DRIVE_PRIVATE_KEY

**SET these (OAuth2):**
```
GOOGLE_DRIVE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_DRIVE_CLIENT_SECRET=your-client-secret
GOOGLE_DRIVE_REFRESH_TOKEN=your-refresh-token
GOOGLE_DRIVE_FOLDER_ID=your-folder-id
```

Folder ID = the `XXXX` part of `https://drive.google.com/drive/folders/XXXX`

## Step 5: Redeploy & Test

Redeploy to Vercel, then test from **Super Admin → Storage** or upload a resource.
OAuth2 refresh tokens with a published consent screen **never expire**.

---

## If you ever want Service Account back instead

Service accounts CANNOT upload to personal "My Drive" folders (no storage quota —
Google error: "Service Accounts do not have storage quota"). They only work with
**Shared Drives**, which require a Google Workspace/business account.
On a personal Gmail, OAuth2 (this guide) is the only Drive option.
