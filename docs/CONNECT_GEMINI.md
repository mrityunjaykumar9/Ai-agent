# Connect the story writer (free)

1. Open https://aistudio.google.com/apikey and sign in.
2. Click **Create API key** and copy it. Do not turn on billing: the free tier is enough.
3. In this repository open Settings > Secrets and variables > Actions > **New repository secret**.
   Name: `GEMINI_API_KEY`. Secret: the key.

On the free tier Google may use what the agent sends (public video titles and our cartoon
stories) to improve its products. Free limits can change; if a run fails with HTTP 429, the
day's free requests are used up.
