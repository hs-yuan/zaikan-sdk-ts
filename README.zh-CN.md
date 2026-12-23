# zaikan-sdk-ts

**[再看（zaikan.design）](https://zaikan.design)** 零依赖 TypeScript / ESM 客户端，基于原生 `fetch`，支持 **Node.js 22+、Bun、Deno 与 Cloudflare Workers**。

- **密钥管理**：[zaikan.design/agent](https://zaikan.design/agent)（建议先用免费 `im_test_...` 测试密钥）
- **在线文档**：[api.zaikan.design/mcp/docs](https://api.zaikan.design/mcp/docs)
- **English README**: [README.md](./README.md)

## 使用示例

```ts
import { ZaikanClient } from "./src/index.ts";

const client = new ZaikanClient({
  apiKey: process.env.ZAIKAN_API_KEY,
});

// 1. 先询价（免鉴权、不扣点）
const quote = await client.estimate({
  model_id: "video/v02",
  resolution: "720p",
  duration_sec: 4,
  aspect_ratio: "16:9",
});
console.log("预计消耗点数:", quote.credits);

// 2. 创建生图任务并等待完成
const { task } = await client.createTask({
  modelId: "image/i07",
  params: {
    prompt: "浅橡木桌上的极简陶瓷咖啡杯，柔和窗光",
    aspectRatio: "1:1",
    quality: "2k",
  },
});

const result = await client.waitForTask(task.id);
console.log(result.task.status, result.asset);
```

## 说明

- 按用量付费，无月费订阅，充值点数永久有效，失败自动退点。
- 结果签名下载链接 **5 分钟有效**，请及时保存文件。

## 许可

[MIT License](./LICENSE)
