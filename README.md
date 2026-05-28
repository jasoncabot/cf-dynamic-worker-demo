# Cloudflare Dynamic Worker Demo

A quick POC for showing how a parent Cloudflare Worker can host a small set of child apps and keep control of shared platform capabilities.

The demo shows:

- **Child app routing**: child apps are exposed under `/apps/:id/run`.
- **Parent-owned AI access**: child apps call `env.AI.run`, while the parent injects AI Gateway details.
- **Gateway metadata**: each request is tagged with app, team and environment metadata.
- **Simple usage limits**: per-app usage is tracked in memory for demo purposes.

## Run locally

```sh
npm install
npm run dev
```

Then open the local Wrangler URL and try:

- **List apps**: `/apps`
- **Run video app**: `/apps/video-generator-app/run`
- **Run summariser app**: `/apps/research-summarizer-app/run`

Example `curl` commands:

```sh
export HOST=<your deployed URL>

curl $HOST/apps

curl -X POST $HOST/apps/video-generator-app/run \
  -H 'content-type: application/json' \
  -d '{"model":"@cf/meta/llama-3.1-8b-instruct","prompt":"Create a short storyboard for a patient education video."}'

curl -X POST $HOST/apps/research-summarizer-app/run \
  -H 'content-type: application/json' \
  -d '{"prompt":"Summarise this research note: gateway metadata helps teams track usage by app, team and environment."}'
```

## Deploy

```sh
npm run deploy
```

## AI Gateway usage

The AI Gateway logs show the metadata added by the parent Worker, including the app, team and environment.

![AI Gateway usage log showing request metadata](docs/ai-gateway-usage.png)

## Notes

This is intended as a lightweight customer demo, not a production reference architecture.

The usage counter is in-memory. If the Worker is unloaded or restarted, usage will be lost. In production, store usage somewhere permanent, such as Durable Objects, D1 or another suitable data store.
