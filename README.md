# Mommy Bot

A chat page plus a small server. The server keeps your Gemini key hidden and asks Gemini for every reply. Nothing is deployed yet.

## 1. Get a Gemini key

Open https://aistudio.google.com/apikey , sign in with your Google account, click **Create API key**, and copy it. Treat it like a password.

## 2. Put the folder on GitHub

1. Make a free account at https://github.com .
2. Click **New repository**, name it `mommy-bot`, click **Create repository**.
3. On the next page click **uploading an existing file**.
4. Drag in everything **inside** the `mommy-bot` folder (`server.js`, `package.json`, `public`, `README.md`, `.gitignore`). Do not drag the folder itself.
5. Click **Commit changes**.

## 3. Put it on Render

1. Make a free account at https://render.com and let it connect to your GitHub.
2. Click **New**, then **Web Service**, then pick your `mommy-bot` repo.
3. Fill the form:
   - **Language**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
4. Open **Environment Variables** and add one:
   - Key: `GEMINI_API_KEY`
   - Value: your key from step 1
5. Click **Deploy Web Service** and wait until it says **Live**.
6. The link at the top of the page (`something.onrender.com`) is the link you send to your friends.

## 4. Check the key is working

Open `your-link.onrender.com/healthz`. If it says `"keyConfigured":true`, you are done. If it says `false`, the variable name is wrong or the deploy happened before you added it: add it, then click **Manual Deploy**.

## Good to know

- The free server sleeps after 15 minutes with no visitors, so the first open after a quiet spell takes about a minute.
- Never put the key inside a file. It belongs only in Render's Environment Variables.
- To change the look, edit the files in `public/` and upload them again. Render rebuilds on its own.
- If replies stop coming, open the **Logs** tab in Render: a bad key or an exhausted free quota shows up there.
