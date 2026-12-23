# zaikan-sdk-ts

Zero-dependency TypeScript client for the **[zaikan.design](https://zaikan.design)** AI image & video REST API (`https://api.zaikan.design/v1`).

Works out of the box on **Node.js 22+**, **Bun**, **Deno**, and **Cloudflare Workers** using native `fetch`.

- **API Keys**: [zaikan.design/agent](https://zaikan.design/agent) (start with a free `im_test_...` key)
- **Live Docs**: [api.zaikan.design/mcp/docs](https://api.zaikan.design/mcp/docs)
- **Chinese README**: [README.zh-CN.md](./README.zh-CN.md)

## Quick usage

```ts
import { ZaikanClient } from "./src/index.ts";

const client = new ZaikanClient({
  apiKey: process.env.ZAIKAN_API_KEY, // start with im_test_...
});

// 1. Check price before running (public & free)
const quote = await client.estimate({
  model_id: "video/v02",
  resolution: "720p",
  duration_sec: 4,
  aspect_ratio: "16:9",
});
console.log("Estimated credits:", quote.credits);

// 2. Compare multiple video models at once
const batch = await client.estimateBatch([
  { model_id: "video/v02", resolution: "720p", duration_sec: 15 },
  { model_id: "video/v01", resolution: "720p", duration_sec: 15 },
]);
console.log(batch.prices);

// 3. Create an image task and poll until finished
const { task } = await client.createTask({
  modelId: "image/i07",
  params: {
    prompt: "Minimalist ceramic coffee mug on a pale oak table, soft window light",
    aspectRatio: "1:1",
    quality: "2k",
  },
});

const result = await client.waitForTask(task.id);
console.log(result.task.status, result.asset);
```

## Notes

- Pay as you go, no monthly subscription. Purchased credits never expire.
- USD: `$1 = 400 credits` (from `$5` one-time via Creem) · CNY: `¥1 = 100 credits`.
- Failed or timed-out tasks refund credits automatically.
- Signed result download links expire after **5 minutes** — download outputs right away.
- Never hardcode or commit real API keys.

## License

[MIT License](./LICENSE)
