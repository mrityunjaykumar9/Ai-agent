# Connect your YouTube channel

You do this once, in a browser. Never paste these keys into a chat or a file.
Google sometimes renames its buttons, so labels may differ slightly.

1. **Create a project.** Open https://console.cloud.google.com, sign in with the Google
   account that owns the channel, and create a project named `reels-agent`.
2. **Turn on the API.** Select `reels-agent` in the top bar, open
   https://console.cloud.google.com/apis/library/youtube.googleapis.com and click **Enable**.
3. **Set up the consent screen.** Open
   https://console.cloud.google.com/auth/overview and click **Get started**. Enter an
   app name and your email, and choose **External**. If Google asks you to
   complete **Branding**, use this repository's address as the home page, the address of
   `docs/PRIVACY.md` as the privacy policy, and `github.com` as the authorised domain.
   Leave the logo empty. Then open **Audience** and click
   **Publish app**, so it says **In production**. If it stays in "Testing", the
   connection stops working after 7 days.
4. **Create the key.** Open **Clients** > **Create client** > **Web application**. Under
   **Authorized redirect URIs** add exactly
   `https://developers.google.com/oauthplayground`
   and click **Create**. Keep the **Client ID** and **Client secret** ready.
5. **Allow access to your channel.** Open https://developers.google.com/oauthplayground
   1. Click the gear icon, tick **Use your own OAuth credentials**, and enter the
      Client ID and Client secret.
   2. In the "Input your own scopes" box, paste this and click **Authorize APIs**:
      `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly`
   3. Choose your account and channel. Google warns that the app isn't verified. It is your
      own app, so click **Advanced** > **Go to reels-agent**, then allow both permissions.
   4. Click **Exchange authorization code for tokens** and copy the **Refresh token**.
6. **Save the keys in GitHub.** In this repository open Settings > Secrets and variables >
   Actions. On the **Secrets** tab add:
   - `YT_CLIENT_ID`
   - `YT_CLIENT_SECRET`
   - `YT_REFRESH_TOKEN`

   On the **Variables** tab add `CHANNEL_TIMEZONE`, for example `Asia/Kolkata`.
7. **Test it.** Open the **Actions** tab > **Check YouTube connection** > **Run workflow**.
   A green run prints your channel name. It does not upload anything.

To disconnect at any time, remove the app at https://myaccount.google.com/connections
