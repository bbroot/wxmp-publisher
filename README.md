# 公众号发布助手（Worker + Relay）

一个面向 Agent 的微信公众号草稿发布平台。Agent 通过 MCP 工具写好文章并直接送入公众号草稿箱，普通用户只需要在网页上配置一次公众号凭证。

## 为什么需要两个服务

微信公众号服务端接口（`api.weixin.qq.com`）要求调用方出口 IP 在白名单里。Cloudflare Workers 的出口 IP 是共享、动态变化的，无法加白名单。因此拆成两层：

```
Agent / 浏览器
   │  MCP 或 HTTPS
   ▼
Cloudflare Worker（免费版）
   账号、OAuth 2.1 + PKCE、MCP 协议、网页控制台
   │  内部 HTTPS + Bearer 令牌
   ▼
Relay（你自己服务器，固定公网 IP）
   │  唯一被加进公众号白名单的出口
   ▼
api.weixin.qq.com
```

- `worker/`：OAuth 授权服务器 + MCP Server + 用户控制台，部署在 Cloudflare 免费 Workers
- `relay/`：极简微信 API 中继，部署在有固定公网 IP 的服务器上（宝塔 / 普通 Linux 均可）
- `shared/`：两端共用的 API 契约

## 一键部署 Worker

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bbroot/wxmp-publisher)

按钮会把代码复制到一个新的 Cloudflare Worker。之后还需要完成下面 4 步配置（D1 和密钥无法由按钮自动创建）。

### 1. 创建 D1 数据库

在仓库根目录执行：

```bash
cd worker
npx wrangler d1 create wxmp-publisher-db
```

把命令返回的 `database_id` 填进 `worker/wrangler.toml` 的 `database_id` 字段，然后建表：

```bash
npx wrangler d1 execute wxmp-publisher-db --file=./schema.sql --remote
```

### 2. 设置三个密钥

```bash
# 生成随机值（每个都生成一次）
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))"

npx wrangler secret put TOKEN_SECRET     # 上一步生成的随机值
npx wrangler secret put ENC_KEY          # 再生成一个随机值，用于加密用户 AppSecret
npx wrangler secret put RELAY_TOKEN      # 与后面 relay/.env 里的值必须完全一致
```

可选：设置 `ADMIN_CODE` 后，注册账户时必须填写该邀请码，避免任何人随意注册。

### 3. 配置 Relay 地址

修改 `worker/wrangler.toml` 中的 `RELAY_URL`，指向你自己的 relay：

```toml
[vars]
RELAY_URL = "https://relay.你的域名.com/relay"
```

用户也可以在网页「设置」里填自己的 Relay 地址（请求头 `X-Relay-URL`），多台 relay 可以共存。

### 4. 部署

```bash
npx wrangler deploy
```

部署完成后访问 `https://<worker名>.<账号>.workers.dev`，能看到网页控制台即成功。

如需绑定自己的域名，取消 `wrangler.toml` 中 `routes` 的注释，改成你的域名后重新部署；该域名需已托管在同一 Cloudflare 账号下。

## 部署 Relay（固定 IP 服务器）

### 1. 准备服务器

- 一台有**固定公网 IP** 的服务器，系统 Ubuntu 22.04/24.04
- 出网能访问 `api.weixin.qq.com`
- 把服务器公网 IP 加入**微信开发者平台**「公众号 → 基础信息 → 开发密钥 → API IP 白名单」
  - 注意：2025-12-01 起开发配置已从 `mp.weixin.qq.com` 迁移到 `developers.weixin.qq.com/platform`，旧后台的「设置与开发 → 开发接口管理」已停用
  - 在服务器上执行 `curl ifconfig.me` 可查看真实出口 IP

### 2. 配置域名

添加一条 DNS 记录指向服务器 IP，例如 `relay.example.com`。建议先用灰云（仅 DNS），申请 SSL 证书后再决定是否开启代理。

### 3. 打包代码

在本地项目根目录执行：

```bash
npm install
npm run build -w @wxmp/relay
```

然后把以下文件上传到服务器的 `/www/wwwroot/wx-relay`：

```
relay/package.json
relay/.env.example  →  复制为 .env 并填写
relay/dist/         →  整个目录
```

`.env` 内容：

```ini
RELAY_HOST=127.0.0.1
RELAY_PORT=3000
RELAY_AUTH_TOKEN=与 Worker 的 RELAY_TOKEN 完全一致
WEIXIN_MOCK=0
WECHAT_BASE=https://api.weixin.qq.com
RELAY_MAX_BODY_BYTES=8388608
```

> `RELAY_TOKEN` 是 Worker 调 relay 的共享密钥，必须两端一致；不要提交到任何公开仓库。

### 4. 宝塔面板部署（推荐）

1. 软件商店安装 **Node.js 版本管理器**，安装 **Node 22 LTS**（必须 ≥ 20.6，因为用到了 `--env-file`）
2. 网站 → 添加站点，域名填 `relay.example.com`，PHP 选「纯静态」
3. 站点设置 → SSL → Let's Encrypt → 申请证书，开启强制 HTTPS
4. 软件商店安装 **Node.js 项目** 插件（若「网站」菜单没有该入口）
5. 网站 → Node项目 → 添加 Node 项目：

| 字段 | 值 |
|---|---|
| 项目名称 | `wx-relay` |
| 项目目录 | `/www/wwwroot/wx-relay` |
| 启动命令 | `npm run start` |
| Node 版本 | 22 LTS |
| 项目端口 | `3000` |
| 启动用户 | root |

6. 点「启动」，查看日志应出现：

```
[relay] listening on http://127.0.0.1:3000 mock=false
```

7. 站点 → 反向代理 → 添加：目标 URL `http://127.0.0.1:3000`，代理目录 `/`

服务器本地验证：

```bash
curl http://127.0.0.1:3000/health
# {"ok":true,"data":{"mock":false}}
```

公网验证：

```bash
curl https://relay.example.com/health
```

### 5. 非宝塔部署

```bash
cd /www/wwwroot/wx-relay
npm install -g pm2
pm2 start dist/relay/src/index.js --node-args="--env-file=.env" --name wx-relay
pm2 save && pm2 startup
# 用 Nginx/Caddy 反代 127.0.0.1:3000 并配置 HTTPS
```

## 普通用户怎么用

1. 先在**微信开发者平台**获取凭证（旧公众号后台已不再提供）：
   - 打开 `https://developers.weixin.qq.com/platform/`，用公众号**管理员**微信扫码登录（普通运营者看不到业务）
   - 「我的业务与服务」→ 选择公众号 → 「基础信息」里复制 **AppID**
   - 「基础信息 → 开发密钥」→ 点「启用」或「重置」→ 管理员扫码 → 显示一次 32 位 **AppSecret**，立即复制保存
   - 重置 AppSecret 会立即作废旧密钥，其他正在使用它的系统要同步更新
2. 打开 Worker 控制台，点「注册账户」，填写 AppID / AppSecret
   - 凭证用 AES-GCM 加密后存在 D1，不会返回给前端
   - 得到 **账户 ID + API Key**（API Key 只显示一次）
3. 点「设置」填入账户 ID 和 API Key
4. 在同一个「开发密钥」页面把 relay 服务器的公网 IP 加入 **API IP 白名单**
5. 之后可以在网页上写文章发布，也可以把账户 ID + API Key 给 Agent 使用

## Agent 接入

### MCP 端点

```
https://<你的worker域名>/mcp
```

支持 JSON-RPC 方法：`initialize`、`tools/list`、`tools/call`、`ping`。

可用工具：

| 工具 | 说明 |
|---|---|
| `upload_cover` | 传 base64 图片，返回 media_id |
| `publish_draft` | 传入标题、正文、封面 media_id，写入草稿箱 |
| `validate_account` | 检查凭证和 IP 白名单 |
| `list_drafts` | 查询草稿列表 |

### 鉴权方式

- **方式一：API Key**（简单）
  ```
  Authorization: Bearer <你的 API Key>
  ```
- **方式二：OAuth 2.1 + PKCE**（推荐，多用户场景）

  涉及端点：

  ```
  /.well-known/oauth-authorization-server
  /oauth/register
  /oauth/authorize
  /oauth/token
  /oauth/revoke
  ```

  仅支持 `response_type=code`、`code_challenge_method=S256`、public client（`token_endpoint_auth_method=none`）。

### Claude Desktop / 支持 MCP 的客户端配置示例

```json
{
  "mcpServers": {
    "wxmp": {
      "url": "https://<你的worker域名>/mcp",
      "headers": {
        "Authorization": "Bearer <你的 API Key>"
      }
    }
  }
}
```

支持 OAuth 的客户端会自动跳转到 `/oauth/authorize`，在页面上输入账户 ID 和 API Key 完成授权。

## 本地开发

```bash
npm install
cp worker/.dev.vars.example worker/.dev.vars   # 填入本地密钥
cd worker
npx wrangler d1 execute wxmp-publisher-db --file=./schema.sql --local
npx wrangler dev --port 8787
```

relay 本地调试（无需白名单，mock 模式）：

```bash
npm run dev:relay
```

类型检查：

```bash
npm run typecheck
```

## 安全说明

- `RELAY_TOKEN` 只在 Worker 和 relay 之间使用，不要泄露
- Worker 不会把用户 AppSecret 返回给前端；relay 采用凭证透传，不落库
- 用户自带的 Relay 地址只允许公网 HTTPS，内网地址会被拒绝（防 SSRF）
- 生产环境建议给 `/api/account` 设置 `ADMIN_CODE` 邀请码
- 网页控制台是给用户配置用的，不需要探测连接状态；调试信息只放在 Agent / MCP 侧
