# Google Drive OAuth2 Setup Guide

## Step 1: Get OAuth2 Credentials

1. Go to https://console.cloud.google.com/
2. Select your project (or create new one)
3. APIs & Services → Credentials
4. Click "Create Credentials" → "OAuth client ID"
5. Application type: **Web application**
6. Name: CampusDeskAKTUAKTU Drive
7. Authorized redirect URIs: `https://developers.google.com/oauthplayground`
8. Click "Create"
9. **Save the Client ID and Client Secret**

## Step 2: Get Refresh Token

1. Go to https://developers.google.com/oauthplayground
2. Click the gear icon (⚙️) in top right
3. Check "Use your own OAuth credentials"
4. Enter your Client ID and Client Secret
5. In left panel, find "Google Drive API v3"
6. Expand it and select: `https://www.googleapis.com/auth/drive.file`
7. Click "Authorize APIs"
8. Sign in with your Google account
9. Click "Exchange authorization code for tokens"
10. **Copy the Refresh token** (not Access token)

## Step 3: Update Vercel Environment Variables

Remove these (Service Account):
- ❌ GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL
- ❌ GOOGLE_DRIVE_PRIVATE_KEY

Add these (OAuth2):
```
GOOGLE_DRIVE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_DRIVE_CLIENT_SECRET=your-client-secret
GOOGLE_DRIVE_REFRESH_TOKEN=your-refresh-token
GOOGLE_DRIVE_FOLDER_ID=your-folder-id
```

## Step 4: Redeploy

After updating env vars, redeploy to Vercel.

## Step 5: Test

The connection should work now. OAuth2 refresh tokens last longer than Service Account issues.

---

## Alternative: Fix Service Account

If you want to keep Service Account:

1. Go to Google Cloud Console → IAM & Admin → Service Accounts
2. Find `campusdesk-uploder@steel-lacing-516909-k1.iam.gserviceaccount.com`
3. Click on it → "Keys" tab
4. Delete old keys
5. Create new key → Download JSON
6. Use the `private_key` from JSON (with actual newlines)
7. Make sure Drive API is enabled
8. Share folder with service account email as **Content Manager**
