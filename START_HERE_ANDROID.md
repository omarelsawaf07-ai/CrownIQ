# CrownIQ — Put Your Real Website Live From Your Lenovo Yoga Tab Plus Gen 2 (Android)

You do NOT need a PC or any coding experience. Follow these 4 steps in Chrome on your tablet:

## Step 1: Make sure you have your 2 free API keys saved
1. **Clash Royale API Key** from `https://developer.clashroyale.com`
   - Make sure the Allowed IP on your key is **`45.79.218.79`** (RoyaleAPI's free proxy IP).
2. **Gemini API Key** from `https://aistudio.google.com` -> **Get API key**.

## Step 2: Upload this ZIP to GitHub (from Android Chrome)
1. Create a free account at `https://github.com`.
2. Create a new empty repository named `crowniq` (tap **+** -> **New repository** -> name it `crowniq` -> tap **Create repository**).
3. Open **`https://ziptogit.com`** (or open GitHub Codespaces inside your repo in Chrome Desktop Mode) -> sign in with GitHub -> select your `crowniq` repo -> pick this `crowniq-nextjs.zip` file from your tablet's Downloads folder and upload it.

## Step 3: Deploy for Free on Vercel
1. Go to `https://vercel.com` and sign up using **Continue with GitHub**.
2. Tap **Add New... -> Project** -> tap **Import** next to `crowniq`.
3. Before tapping Deploy, open **Environment Variables** and add these 2 keys:
   - Name: `CLASH_ROYALE_API_KEY`  | Value: *(paste your Clash Royale key)*
   - Name: `GEMINI_API_KEY`        | Value: *(paste your Gemini API key)*
4. Tap **Deploy**. Wait ~60 seconds and Vercel gives you your live website link (`https://crowniq-xxxx.vercel.app`)!
