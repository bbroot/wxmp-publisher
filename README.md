<div align="center">

# 公众号发布助手 · Worker + Relay

**一个面向 Agent 的微信公众号草稿发布平台**

<sub>Agent 通过 MCP 工具写好文章并直接送入公众号草稿箱，用户只需在网页上配置一次公众号凭证</sub>

<br>

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white&style=for-the-badge)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F6821F?logo=cloudflareworkers&logoColor=white&style=for-the-badge)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare-D1-F6821F?logo=cloudflare&logoColor=white&style=for-the-badge)](https://developers.cloudflare.com/d1/)
[![Node.js](https://img.shields.io/badge/Node.js-20.6%2B-339933?logo=node.js&logoColor=white&style=for-the-badge)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-Ready-6554C0?logo=modelcontextprotocol&logoColor=white&style=for-the-badge)](https://modelcontextprotocol.io/)
[![OAuth 2.1](https://img.shields.io/badge/OAuth-2.1%20%2B%20PKCE-4078C0?logo=openid&logoColor=white&style=for-the-badge)](https://oauth.net/2.1/)
[![WeChat](https://img.shields.io/badge/WeChat-Official%20Account-07C160?logo=wechat&logoColor=white&style=for-the-badge)](https://developers.weixin.qq.com/platform/)
[![PM2](https://img.shields.io/badge/PM2-Relay-2B2B2B?logo=pm2&logoColor=white&style=for-the-badge)](https://pm2.keymetrics.io/)

<br>

[一键部署](#一部署-worker三条路径选一条即可) · [架构](#为什么需要两个服务) · [Agent 接入](#五agent-接入) · [本地开发](#六本地开发) · [单机版](https://github.com/bbroot/wxmp-publisher-server)

<br>

| 免费起步 | 全球边缘 | 凭证安全 | 双版本同构 |
|:---:|:---:|:---:|:---:|
| Workers 免费额度 + 自有 Relay | Cloudflare 边缘网络接入 | AppSecret 加密存 D1，不返回前端 | 工具 / 流程 / API 完全一致 |

</div>

---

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

## 另一个版本：单机整合版

如果你**只需要一台固定 IP 服务器**、不想维护 Cloudflare Worker + D1 + 独立 relay，可以用功能等价的单机版：

**https://github.com/bbroot/wxmp-publisher-server**

它把网页控制台、MCP、OAuth、账户管理、管理后台和微信 API 调用全放在一个 Node.js 进程里，数据存 `data/store.json`，用宝塔 Node 项目 + Nginx 反代即可。两个版本的 MCP 工具、OAuth 流程、界面和 API 契约一致，按需选择。

---

## 一、部署 Worker（三条路径，选一条即可）

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bbroot/wxmp-publisher)

> 仓库里的 `wrangler.toml` 已经把 D1 绑定注释掉，所以一键部署按钮可以直接成功。部署后再按下面任一路径补上数据库和密钥。

### 路径 A：纯页面操作，完全不用命令行（最省心）

适合不想碰终端的用户。全程在 Cloudflare 网页里点。

**第 1 步：一键部署**

点上面的 Deploy 按钮 → 登录 Cloudflare → 确认创建 Worker。完成后你会得到一个 `https://xxx.workers.dev` 地址。

**第 2 步：创建 D1 数据库**

Cloudflare Dashboard → **Workers 和 Pages** → **D1 SQL 数据库** → **创建数据库** → 名称填 `wxmp-publisher-db` → 创建。

**第 3 步：建表**

点进刚创建的数据库 → **查询（Query）/ 控制台** → 把下面 SQL 整段粘贴进去 → **执行**：

```sql
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  app_id TEXT NOT NULL,
  app_secret_enc TEXT NOT NULL,
  api_key_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_accounts_api_key ON accounts(api_key_hash);

CREATE TABLE IF NOT EXISTS oauth_clients (
  client_id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  redirect_uris TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_codes (
  code_hash TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  code_challenge TEXT NOT NULL,
  account_id TEXT NOT NULL,
  scope TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  scope TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0
);
```

**第 4 步：把数据库绑定到 Worker**

进入你的 Worker → **设置 → 绑定 → 添加绑定** → 选 **D1 数据库** → 变量名填 `DB` → 选择 `wxmp-publisher-db` → 保存。

**第 5 步：添加变量和密钥**

Worker → **设置 → 变量** → 添加：

| 类型 | 名称 | 值 |
|---|---|---|
| 变量 | `RELAY_URL` | `https://relay.你的域名.com/relay` |
| 密钥 | `TOKEN_SECRET` | 一段随机字符串（32 字节 base64url） |
| 密钥 | `ENC_KEY` | 另一段随机字符串（32 字节 base64url） |
| 密钥 | `RELAY_TOKEN` | 与 relay 服务器 `.env` 里的值**完全一致** |
| 密钥（可选） | `ADMIN_CODE` | 邀请码，设置后注册账户必须填写 |

生成随机字符串可以用这个在线方法：打开任意在线随机字符串生成器，生成 32 字节并选 base64url；或者让 Agent 帮你生成。

**第 6 步：完成**

改完变量后 Cloudflare 会自动创建新版本。打开你的 Worker 地址，能看到网页控制台就成功了。

---

### 路径 B：让 Agent 帮你装（推荐给小白）

你只需要提供一个 Cloudflare API Token，Agent 就能完成建库、建表、生成密钥、部署。

**第 1 步：创建 API Token**

打开 <https://dash.cloudflare.com> → 右上角头像 → **My Profile → API Tokens → Create Token → Create Custom Token**，权限建议：

- Account 权限：`Workers Scripts: Edit`、`D1: Edit`
- 如要绑定自定义域名，再加 `Workers Routes: Edit`、`Zone DNS: Edit`
- Account Resources 选你的账户，TTL 随意

创建后复制 **Token**，并在 Dashboard 首页右下角复制 **Account ID**。

**第 2 步：把下面这段话发给你的 Agent**（把尖括号内容换成你自己的）

```text
我要部署 https://github.com/bbroot/wxmp-publisher 到 Cloudflare。
Account ID：<你的 Account ID>
API Token：<你的 API Token>
Relay 地址：<https://relay.你的域名.com/relay>（如果还没有就写 TODO）

请按下面步骤操作，完成后把结果告诉我：
1. 克隆仓库，进入 worker 目录
2. 用环境变量 CLOUDFLARE_API_TOKEN 和 CLOUDFLARE_ACCOUNT_ID 运行 npx wrangler
3. 执行 npx wrangler d1 create wxmp-publisher-db，把返回的 database_id 填进 worker/wrangler.toml，取消 [[d1_databases]] 的注释
4. 执行 npx wrangler d1 execute wxmp-publisher-db --file=./schema.sql --remote 建表
5. 生成三个独立的随机密钥（node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))"），用 wrangler secret put 分别设置 TOKEN_SECRET、ENC_KEY、RELAY_TOKEN
6. 把 wrangler.toml 里的 RELAY_URL 改成上面给的 Relay 地址
7. 执行 npx wrangler deploy
8. 告诉我部署后的 Worker 地址，以及 RELAY_TOKEN 的明文值（我要填到 relay 服务器的 .env 里）

注意：不要把 API Token 或密钥写进任何文件，不要改动业务逻辑代码。
```

**第 3 步：你拿到的结果**

Agent 会给你 **Worker 地址**和 **RELAY_TOKEN**。把 RELAY_TOKEN 填进 relay 服务器 `.env` 的 `RELAY_AUTH_TOKEN`，两端就通了。

---

### 路径 C：命令行手动部署

```bash
git clone https://github.com/bbroot/wxmp-publisher.git
cd wxmp-publisher/worker
npm install

# 用 wrangler 登录，或设置 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID 环境变量
npx wrangler d1 create wxmp-publisher-db
```

把返回的 `database_id` 填进 `worker/wrangler.toml`，取消 `[[d1_databases]]` 注释，然后：

```bash
npx wrangler d1 execute wxmp-publisher-db --file=./schema.sql --remote

# 生成三个随机值，分别填到下面三条命令里
npx wrangler secret put TOKEN_SECRET
npx wrangler secret put ENC_KEY
npx wrangler secret put RELAY_TOKEN    # 与 relay/.env 中的 RELAY_AUTH_TOKEN 一致

# 修改 wrangler.toml 中的 RELAY_URL 为你的 relay 地址
npx wrangler deploy
```

如需绑定自己的域名，取消 `wrangler.toml` 中 `routes` 的注释，改成你的域名后重新部署；域名需已托管在同一 Cloudflare 账号下。

用户也可以在网页「设置」里填自己的 Relay 地址（请求头 `X-Relay-URL`），多台 relay 可以共存。

---

## 二、部署 Relay（宝塔 Node 项目，最方便）

### 1. 准备服务器

- 一台有**固定公网 IP** 的服务器，系统 Ubuntu 22.04/24.04
- 出网能访问 `api.weixin.qq.com`
- 把服务器公网 IP 加入**微信开发者平台**「公众号 → 基础信息 → 开发密钥 → API IP 白名单」
  - 2025-12-01 起开发配置已从 `mp.weixin.qq.com` 迁移到 `developers.weixin.qq.com/platform`，旧后台的「设置与开发 → 开发接口管理」已停用
  - 在服务器上执行 `curl ifconfig.me` 可查看真实出口 IP

### 2. 配置域名

添加一条 DNS 记录指向服务器 IP，例如 `relay.example.com`。建议先用灰云（仅 DNS），申请 SSL 证书后再决定是否开启代理。

### 3. 准备代码

Relay 只依赖 Node 内置模块，**服务器上不用 `npm install`**。在本地项目根目录：

```bash
npm install
npm run build -w @wxmp/relay
```

把 `relay/dist/` 整个目录，连同 `relay/package.json`、`relay/.env.example` 上传到服务器 `/www/wwwroot/wx-relay`，并把 `.env.example` 复制为 `.env`：

```ini
RELAY_HOST=127.0.0.1
RELAY_PORT=3000
RELAY_AUTH_TOKEN=与 Worker 的 RELAY_TOKEN 完全一致
WEIXIN_MOCK=0
WECHAT_BASE=https://api.weixin.qq.com
RELAY_MAX_BODY_BYTES=8388608
```

> `RELAY_TOKEN` 是 Worker 调 relay 的共享密钥，必须两端一致；不要提交到任何公开仓库。

### 4. 宝塔面板：用「Node 项目」部署（推荐）

1. 软件商店安装 **Node.js 版本管理器**，安装 **Node 22 LTS**（必须 ≥ 20.6，因为用到了 `--env-file`）
2. 网站 → 添加站点，域名填 `relay.example.com`，PHP 选「纯静态」
3. 站点设置 → SSL → Let's Encrypt → 申请证书，开启强制 HTTPS
4. 软件商店安装 **Node.js 项目** 插件（若「网站」菜单没有该入口）
5. 网站 → **Node项目 → 添加 Node 项目**：

| 字段 | 值 |
|---|---|
| 项目名称 | `wx-relay` |
| 项目目录 | `/www/wwwroot/wx-relay` |
| 启动命令 | `npm run start` |
| Node 版本 | 22 LTS |
| 项目端口 | `3000` |
| 启动用户 | root |

6. 点「启动」，日志应出现：

```
[relay] listening on http://127.0.0.1:3000 mock=false
```

7. 站点 → 反向代理 → 添加：目标 URL `http://127.0.0.1:3000`，代理目录 `/`

**验证**

```bash
# 服务器本地
curl http://127.0.0.1:3000/health
# {"ok":true,"data":{"mock":false}}

# 公网
curl https://relay.example.com/health
```

如果启动失败，先看 Node 项目的日志；最常见原因是 Node 版本低于 20.6 或 `.env` 里 `RELAY_AUTH_TOKEN` 为空。

### 5. 不用宝塔时（PM2）

```bash
cd /www/wwwroot/wx-relay
npm install -g pm2
pm2 start dist/relay/src/index.js --node-args="--env-file=.env" --name wx-relay
pm2 save && pm2 startup
# 用 Nginx/Caddy 反代 127.0.0.1:3000 并配置 HTTPS
```

---

## 三、普通用户怎么用

1. 先在**微信开发者平台**获取凭证（旧公众号后台已不再提供）：
   - 打开 `https://developers.weixin.qq.com/platform/`，用公众号**管理员**微信扫码登录（普通运营者看不到业务）
   - 「我的业务与服务」→ 选择公众号 → 「基础信息」里复制 **AppID**
   - 「基础信息 → 开发密钥」→ 点「启用」或「重置」→ 管理员扫码 → 显示一次 32 位 **AppSecret**，立即复制保存
   - 重置 AppSecret 会立即作废旧密钥，其他正在使用它的系统要同步更新
2. 打开 Worker 控制台，点「注册账户」，填写 AppID / AppSecret
   - 凭证用 AES-GCM 加密后存在 D1，不会返回给前端
   - 得到 **账户 ID + API Key**（API Key 只显示一次）
3. 点「设置」填入账户 ID 和 API Key
4. 在**首页**配置「发布默认参数」：默认作者、阅读原文链接、评论开关、原创提醒。这些值保存在服务端，Agent 调用 `publish_draft` 时会自动套用
5. 在同一个「开发密钥」页面把 relay 服务器的公网 IP 加入 **API IP 白名单**
6. 把账户 ID + API Key 交给 Agent，由 Agent 通过 MCP 写文章并推送草稿箱（本项目专注 Agent 场景，不提供手动文章编辑器）

### 微信 draft/add 实际支持的字段

`title`（≤32 字）、`author`（≤16 字）、`digest`（≤120 字）、`content`（HTML，<2 万字符且 <1MB）、`content_source_url`（≤1KB）、`thumb_media_id`（永久素材封面）、`need_open_comment`（0/1）、`only_fans_can_comment`（0/1）、`article_type`（news/newspic）、`image_info`、`cover_info`、`product_info`。

> **注意：官方接口没有「原创声明」字段。** 原创只能在公众号后台手动勾选。首页的「原创声明提醒」只是让 Agent 在发布后提醒你去后台勾选，不会自动设置。

---

## 四、管理员后台

访问 `https://<你的worker域名>/admin`，输入管理员口令（Cloudflare 密钥 `ADMIN_TOKEN`）进入。口令只在浏览器会话中保存，不写入代码或仓库。

功能：

- **注册开关**：一键关闭/开放新用户注册，比单一邀请码更适合管理
- **账户列表**：账户 ID、名称、AppID、注册时间
- **重置 API Key**：旧 Key 立即失效，新 Key 只显示一次，复制后交给用户
- **删除账户**：同时清理该账户的默认参数、授权码和刷新令牌

说明：

- 初始口令通过 `wrangler secret put ADMIN_TOKEN` 设置；登录后可在「系统设置 → 修改管理员口令」改成自定义口令（至少 8 位，哈希存 D1）
- 一旦设置了自定义口令，就以数据库里的为准，内置 `ADMIN_TOKEN` 立即失效；也可执行 `wrangler secret delete ADMIN_TOKEN` 清理
- 原有的 `ADMIN_CODE` 邀请码仍然生效，作为注册时的第二道校验
- 注册开放状态与邀请码是「与」的关系：两者都通过才能注册
- 后台只做账户管理，不展示用户的 AppSecret（凭证加密存储，不可解密查看）

---

## 五、Agent 接入

### MCP 端点

```
https://<你的worker域名>/mcp
```

支持 JSON-RPC 方法：`initialize`、`tools/list`、`tools/call`、`ping`。

可用工具：

### 工具清单

**内容创作**
| 工具 | 说明 |
|---|---|
| `upload_cover` | 上传封面图（永久素材），返回 media_id |
| `publish_draft` | 新建草稿；作者/原文链接/评论开关不传时用首页默认值 |
| `validate_account` | 检查凭证和 IP 白名单 |

**草稿箱管理**
| 工具 | 说明 |
|---|---|
| `list_drafts` | 草稿列表（offset/count） |
| `get_draft` | 按 media_id 获取草稿详情 |
| `update_draft` | 更新草稿中的一篇文章（media_id + index + articles 对象） |
| `delete_draft` | 删除草稿（**不可撤销**） |
| `count_drafts` | 草稿总数 |

**发表管理**
| 工具 | 说明 |
|---|---|
| `submit_publish` | 提交草稿发表，返回 publish_id（异步，需轮询状态） |
| `get_publish_status` | 查询发表状态：0 成功、1 发布中、2 原创失败、3 常规失败、4 审核不通过 |
| `list_published` | 已发表文章列表 |
| `get_published_article` | 按 article_id 获取已发表文章 |
| `delete_published` | 删除已发表文章（**不可撤销**） |

**永久素材**
| 工具 | 说明 |
|---|---|
| `add_news_material` | 新增永久图文素材（老式图文，与草稿箱不互通） |
| `update_news_material` | 修改永久图文素材 |
| `get_material` | 按 media_id 获取素材（图片为二进制，可能无法以 JSON 展示） |
| `list_materials` | 素材列表（type: image/voice/video/news） |
| `delete_material` | 删除永久素材（**不可撤销**） |
| `material_count` | 各类型素材数量 |

**留言管理**（仅企业主体已认证公众号）
| 工具 | 说明 |
|---|---|
| `list_comments` | 查看留言（需 msg_data_id，count < 50） |
| `reply_comment` | 回复留言 |
| `delete_comment_reply` | 删除回复 |
| `delete_comment` | 删除留言（**不可撤销**） |
| `mark_comment_elect` / `unmark_comment_elect` | 标记 / 取消精选 |
| `open_comments` / `close_comments` | 打开 / 关闭评论 |

> 所有字段使用微信官方的蛇形命名（如 `media_id`、`msg_data_id`、`user_comment_id`）。删除类操作不可撤销，Agent 应在确认后再调用。

### 限制说明

1. **发表是异步的**：`submit_publish` 返回成功只代表任务提交成功，必须用 `get_publish_status` 轮询到 `publish_status = 0` 才算真正发出。`2` 原创失败、`3` 常规失败、`4` 平台审核不通过。
2. **部分接口需要企业主体已认证公众号**：发表管理（`submit_publish` 等）和留言管理（`list_comments` 等）仅企业主体已认证公众号可调用，个人主体或未认证账号会报 `48001 api unauthorized` 或 `88000 without comment privilege`。
3. **原创声明不能通过 API 设置**：微信官方 `draft/add` 没有原创字段，原创只能在公众号后台的草稿箱里手动勾选。首页的「原创声明提醒」只是让 Agent 在发布后提示你。
4. **`get_material` 可能返回二进制**：图片类永久素材返回二进制流，MCP 工具无法以 JSON 展示；素材列表和 media_id 可正常使用。
5. **草稿 media_id 与素材 media_id 是两套 ID**：不要混用；草稿被后台打开、编辑或删除后，其 media_id 会立即失效。
6. **封面必须用永久素材**：草稿封面的 `thumb_media_id` 必须来自 `material/add_material`，临时素材会报 `40007 invalid media_id`。
7. **字段长度限制**：标题 ≤32 字、作者 ≤16 字、摘要 ≤120 字、原文链接 ≤1KB、正文 <2 万字符且 <1MB。
8. **留言数量限制**：`list_comments` 的 `count` 必须小于 50。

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

---

## 六、本地开发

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

---

## 七、安全说明

- `RELAY_TOKEN` 只在 Worker 和 relay 之间使用，不要泄露
- Worker 不会把用户 AppSecret 返回给前端；relay 采用凭证透传，不落库
- 用户自带的 Relay 地址只允许公网 HTTPS，内网地址会被拒绝（防 SSRF）
- 生产环境建议给 `/api/account` 设置 `ADMIN_CODE` 邀请码
- 网页控制台是给用户配置用的，不需要探测连接状态；调试信息只放在 Agent / MCP 侧
