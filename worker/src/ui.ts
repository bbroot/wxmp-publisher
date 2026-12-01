const STYLE = `
:root {
  --primary: #07c160;
  --primary-dark: #06ad56;
  --bg: #f5f7fa;
  --card: #ffffff;
  --text: #1f2329;
  --muted: #8a9099;
  --line: #e5e8ec;
  --danger: #e54545;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
  color: var(--text);
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); font-size: 14px; line-height: 1.6; }
.topbar {
  height: 68px; background: var(--card); border-bottom: 1px solid var(--line);
  display: flex; align-items: center; justify-content: space-between; padding: 0 28px;
}
.brand { display: flex; align-items: center; gap: 12px; }
.mark {
  width: 36px; height: 36px; border-radius: 9px; background: var(--primary);
  color: #fff; display: grid; place-items: center; font-weight: 600; font-size: 16px;
}
.brand h1 { margin: 0; font-size: 17px; font-weight: 600; }
.brand p { margin: 0; font-size: 12px; color: var(--muted); }
.layout { max-width: 1080px; margin: 28px auto; padding: 0 20px; display: grid; grid-template-columns: 1fr 300px; gap: 20px; align-items: start; }
.card { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 24px; }
.card h2 { margin: 0 0 20px; font-size: 16px; font-weight: 600; }
label { display: block; font-size: 13px; color: #4e535b; margin-bottom: 16px; }
label > input:not([type=checkbox]), label > textarea {
  display: block; width: 100%; margin-top: 7px; padding: 10px 12px;
  border: 1px solid var(--line); border-radius: 8px; background: #fff; color: var(--text);
  font: inherit; font-size: 14px; outline: none; transition: border-color .15s, box-shadow .15s;
}
label > input:focus, label > textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(7,193,96,.12); }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.hint { color: var(--muted); font-size: 12px; margin: -8px 0 18px; }
.notice { color: #8a6100; font-size: 12px; background: #fff8e6; padding: 10px 12px; border-radius: 6px; margin: 0 0 16px; }
.options { display: flex; flex-wrap: wrap; gap: 24px; margin: 4px 0 24px; }
.switch { display: flex; align-items: center; gap: 8px; margin: 0; cursor: pointer; }
.switch input { accent-color: var(--primary); width: 16px; height: 16px; }
button { font: inherit; cursor: pointer; border-radius: 8px; padding: 10px 20px; border: 1px solid transparent; }
.primary { background: var(--primary); color: #fff; font-size: 14px; font-weight: 500; }
.primary:hover { background: var(--primary-dark); }
.primary:disabled { opacity: .5; cursor: default; }
.ghost { background: #fff; border-color: var(--line); color: #4e535b; }
.ghost:hover { border-color: var(--primary); color: var(--primary); }
.back-link { font-size: 12px; font-weight: 400; color: var(--primary); text-decoration: none; margin-left: 10px; }
.agent-input { width: 100%; margin: 7px 0 14px !important; padding: 9px 10px; border: 1px solid var(--line);
  border-radius: 8px; background: #fbfcfd; color: #4e535b;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px; }
.wide { width: 100%; margin-top: 4px; }
.agent-prompt { width: 100%; min-height: 170px; margin: 0; padding: 11px 12px; border: 1px solid var(--line);
  border-radius: 8px; background: #fbfcfd; color: #4e535b; font-size: 12px; line-height: 1.7;
  resize: vertical; font-family: inherit; }
.editor-wrap { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; margin-top: 7px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 8px; background: #fafbfc; border-bottom: 1px solid var(--line); }
.toolbar button, .toolbar select { border: 1px solid var(--line); background: #fff; border-radius: 5px;
  padding: 5px 9px; font-size: 12px; cursor: pointer; color: #4e535b; }
.toolbar button:hover, .toolbar select:hover { border-color: var(--primary); color: var(--primary); }
.toolbar .sep { width: 1px; height: 18px; background: var(--line); margin: 0 4px; }
.tool-color { display: flex; align-items: center; gap: 4px; margin: 0; font-size: 12px; }
.tool-color input { width: 26px; height: 26px; padding: 0; border: 1px solid var(--line); border-radius: 4px; margin: 0; }
.editor { min-height: 280px; padding: 14px 16px; outline: none; line-height: 1.8; font-size: 14px; }
.editor:empty:before { content: attr(data-placeholder); color: #aab0b8; }
.editor img { max-width: 100%; height: auto; }
.editor h1 { font-size: 22px; } .editor h2 { font-size: 19px; } .editor h3 { font-size: 17px; }
.editor blockquote { border-left: 3px solid var(--primary); padding-left: 12px; color: #666; margin-left: 0; }
.toast {
  position: fixed; left: 50%; bottom: 32px; transform: translate(-50%, 20px);
  background: #1f2329; color: #fff; padding: 11px 20px; border-radius: 8px; font-size: 13px;
  opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s; z-index: 20; max-width: 80vw;
}
.toast.show { opacity: 1; transform: translate(-50%, 0); }
.toast.err { background: var(--danger); }
.modal { position: fixed; inset: 0; background: rgba(20,24,30,.45); display: grid; place-items: center; z-index: 10; }
.modal[hidden] { display: none; }
.modal-card { width: 420px; max-width: calc(100vw - 40px); }
.warn { color: #b07d16; font-size: 12px; background: #fff8e6; padding: 10px 12px; border-radius: 6px; }
.endpoint { background: #f5f7fa; border: 1px solid var(--line); border-radius: 6px; padding: 10px;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px;
  white-space: pre-wrap; word-break: break-all; margin: 0; }
.help { max-height: 70vh; overflow-y: auto; padding-right: 6px; }
.help h3 { font-size: 14px; margin: 22px 0 8px; color: var(--text); }
.help h3:first-child { margin-top: 0; }
.help p, .help li { color: #4e535b; font-size: 13px; line-height: 1.8; }
.help ol, .help ul { margin: 6px 0; padding-left: 22px; }
.help code { background: #f5f7fa; border: 1px solid var(--line); border-radius: 4px;
  padding: 1px 6px; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px;
  word-break: break-all; }
.help .note { background: #fff8e6; color: #8a6100; padding: 10px 12px; border-radius: 6px; font-size: 12px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
@media (max-width: 820px) {
  .layout { grid-template-columns: 1fr; margin-top: 16px; }
  .topbar { padding: 0 16px; }
  .grid2 { grid-template-columns: 1fr; gap: 0; }
}
@media (max-width: 600px) {
  .topbar { height: auto; padding: 10px 14px; flex-wrap: wrap; gap: 8px; }
  .brand p { display: none; }
  .brand h1 { font-size: 15px; }
  .mark { width: 32px; height: 32px; font-size: 14px; }
  .top-actions { width: 100%; }
  .top-actions button { flex: 1; padding: 8px 4px; font-size: 12px; }
  .top-actions a { flex: 1; text-align: center; padding: 8px 4px; font-size: 12px; }
  .layout { padding: 0 12px; margin: 12px auto 24px; gap: 14px; }
  .card { padding: 16px; border-radius: 10px; }
  .card h2 { font-size: 15px; margin-bottom: 16px; }
  .options { gap: 12px; }
  input, textarea, select { font-size: 16px !important; }
  .toolbar button, .toolbar select { font-size: 14px; }
  .toast { bottom: 18px; max-width: calc(100vw - 32px); width: max-content; }
  .modal-card { padding: 18px !important; max-width: calc(100vw - 24px) !important; }
  .help { max-height: 76vh; }
  .modal-actions button { flex: 1; }
}
`;

const AGENT_PANEL = `
    <div class="card">
      <h2>给 Agent 用</h2>
      <p class="hint" style="margin:0 0 14px">这三项是 Agent 接入所需的信息</p>
      <label>MCP 地址</label>
      <input id="agentUrl" class="agent-input" readonly />
      <label>账户 ID</label>
      <input id="agentAccount" class="agent-input" readonly />
      <label>API Key</label>
      <input id="agentKey" class="agent-input" readonly />
      <button id="copyAll" class="primary wide">一键复制三项</button>
      <button id="openScript" class="ghost wide">查看 / 复制接入话术</button>
      <p class="hint" style="margin:14px 0 0">还没有账户？点右上角「注册账户」。</p>
    </div>`;

const MODALS = `
<div class="toast" id="toast"></div>

<div class="modal" id="scriptModal" hidden>
  <div class="card modal-card" style="width:560px;max-width:calc(100vw - 40px)">
    <h2>给 Agent 的话</h2>
    <p class="hint">复制下面这段发给 Agent，它会自动完成 MCP 连接。</p>
    <textarea id="agentPrompt" class="agent-prompt" readonly></textarea>
    <div class="modal-actions">
      <button id="copyPrompt" class="ghost">复制</button>
      <button id="scriptClose" class="primary">关闭</button>
    </div>
  </div>
</div>

<div class="modal" id="modal" hidden>
  <div class="card modal-card">
    <h2>连接设置</h2>
    <label>账户 ID<input id="cfgAccount" placeholder="注册后获得" autocomplete="off" /></label>
    <label>API Key<input id="cfgKey" type="password" placeholder="注册后获得" autocomplete="off" /></label>
    <label>Relay 地址（选填）<input id="cfgRelay" placeholder="https://relay.你的域名.com" autocomplete="off" /></label>
    <p class="warn">只保存在当前浏览器本地，请勿在公用电脑保存。留空则使用服务器默认 Relay。</p>
    <div class="modal-actions">
      <button id="cfgCancel" class="ghost">取消</button>
      <button id="cfgSave" class="primary">保存</button>
    </div>
  </div>
</div>

<div class="modal" id="regModal" hidden>
  <div class="card modal-card">
    <h2>注册公众号</h2>
    <label>账户名称<input id="regName" placeholder="例如：我的公众号" /></label>
    <label>公众号 AppID<input id="regAppid" placeholder="wx..." autocomplete="off" /></label>
    <label>公众号 AppSecret<input id="regSecret" type="password" autocomplete="off" /></label>
    <label>邀请码（如管理员要求）<input id="regCode" placeholder="选填" autocomplete="off" /></label>
    <p class="warn">凭证加密保存在服务器，仅用于代替你调用微信接口。部署后请把服务器 IP 加入公众号白名单。</p>
    <div class="modal-actions">
      <button id="regCancel" class="ghost">取消</button>
      <button id="regSave" class="primary">注册</button>
    </div>
  </div>
</div>

<div class="modal" id="resultModal" hidden>
  <div class="card modal-card">
    <h2>注册成功</h2>
    <p class="warn">API Key 只显示这一次，请立即复制保存。</p>
    <label>账户 ID<input id="resultAccount" readonly /></label>
    <label>API Key<input id="resultKey" readonly /></label>
    <div class="modal-actions">
      <button id="resultCopy" class="ghost">复制</button>
      <button id="resultDone" class="primary">完成</button>
    </div>
  </div>
</div>

<div class="modal" id="helpModal" hidden>
  <div class="card modal-card" style="width:640px;max-width:calc(100vw - 40px)">
    <h2>使用说明</h2>
    <div class="help">
      <h3>零、获取公众号 AppID 和 AppSecret</h3>
      <p class="note">2025 年 12 月起，开发配置已从 mp.weixin.qq.com 迁移到「微信开发者平台」。</p>
      <ol>
        <li>打开 <code>developers.weixin.qq.com/platform</code>，用公众号<b>管理员</b>微信扫码登录。</li>
        <li>「我的业务与服务」→ 选择公众号 →「基础信息」里复制 <b>AppID</b>。</li>
        <li>「基础信息 → 开发密钥」→ 点「启用」或「重置」→ 管理员扫码 → 显示一次 32 位 <b>AppSecret</b>，立即保存。</li>
      </ol>
      <p class="note">重置 AppSecret 会作废旧密钥；草稿箱接口需要公众号完成微信认证。</p>

      <h3>一、第一次使用</h3>
      <ol>
        <li>点右上角「注册账户」，填写 AppID 和 AppSecret。</li>
        <li>注册后获得 <b>账户 ID</b> 和 <b>API Key</b>，API Key 只显示一次。</li>
        <li>点「设置」填入账户 ID 和 API Key。</li>
        <li>在首页配置「发布默认参数」，Agent 写文章时会自动套用。</li>
      </ol>

      <h3>二、公众号白名单</h3>
      <p>微信开发者平台 →「公众号 → 基础信息 → 开发密钥 → API IP 白名单」，填入 Relay 服务器公网 IP。未配置会报 40164。</p>

      <h3>三、两种发布方式</h3>
      <p><b>首页配置</b>：设置默认作者、原文链接、评论开关等，Agent 调用 publish_draft 时自动套用。</p>
      <p><b>写文章</b>：点右上角「写文章」，在所见即所得编辑器里排版，插入的图片会上传到微信服务器后嵌入正文。</p>
      <p class="note">微信官方草稿接口不支持「声明原创」。原创提醒只会在写文章页提示你发布后到公众号后台手动勾选。</p>

      <h3>四、给 Agent 使用</h3>
      <p>MCP 地址：<code id="helpMcp"></code>；用 API Key 作为 Bearer 令牌连接，或走 OAuth 授权。</p>
      <p>工具：<code>upload_cover</code>、<code>publish_draft</code>、<code>validate_account</code>、<code>list_drafts</code>。</p>

      <h3>五、常见问题</h3>
      <ul>
        <li><b>40164</b>：Relay 服务器 IP 没加进公众号白名单。</li>
        <li><b>40113</b>：封面只支持 JPG / PNG。</li>
        <li><b>40007</b>：封面必须用永久素材，重新上传。</li>
        <li><b>API Key 丢失</b>：无法找回，请重新注册。</li>
      </ul>
    </div>
    <div class="modal-actions"><button id="helpClose" class="primary">知道了</button></div>
  </div>
</div>`;

export function renderConsole(page: 'home' | 'write' = 'home'): string {
  const main =
    page === 'home'
      ? `<section class="card">
    <h2>发布默认参数</h2>
    <p class="hint">这些值会作为 Agent 调用 publish_draft 时的默认值，手动写文章时也会预填。</p>
    <label>默认作者<input id="prefAuthor" maxlength="16" placeholder="例如：编辑部（最多 16 字）" /></label>
    <label>阅读原文链接<input id="prefSource" placeholder="https://...（选填，最多 1KB）" /></label>
    <div class="options">
      <label class="switch"><input type="checkbox" id="prefComment" /><span>默认开启评论</span></label>
      <label class="switch"><input type="checkbox" id="prefFans" /><span>默认仅粉丝可评论</span></label>
    </div>
    <div class="options">
      <label class="switch"><input type="checkbox" id="prefOriginal" /><span>原创声明提醒</span></label>
    </div>
    <p class="notice">微信官方草稿接口不支持「声明原创」。此项只会在写文章页提示你发布后到公众号后台手动勾选。</p>
    <button id="savePrefs" class="primary">保存参数</button>
  </section>`
      : `<section class="card">
    <h2>新建文章 <a href="/" class="back-link">返回首页</a></h2>
    <label>标题<input id="title" maxlength="32" placeholder="请输入文章标题（最多 32 字）" /></label>
    <div class="grid2">
      <label>作者<input id="author" maxlength="16" placeholder="留空使用默认作者" /></label>
      <label>摘要<input id="digest" placeholder="选填，留空则由正文生成" /></label>
    </div>
    <label>正文</label>
    <div class="editor-wrap">
      <div class="toolbar" id="toolbar">
        <button type="button" data-cmd="undo" title="撤销">撤销</button>
        <button type="button" data-cmd="redo" title="重做">重做</button>
        <span class="sep"></span>
        <button type="button" data-cmd="bold" title="加粗"><b>B</b></button>
        <button type="button" data-cmd="italic" title="斜体"><i>I</i></button>
        <button type="button" data-cmd="underline" title="下划线"><u>U</u></button>
        <span class="sep"></span>
        <select id="blockFormat" title="段落格式">
          <option value="p">正文</option>
          <option value="h1">标题 1</option>
          <option value="h2">标题 2</option>
          <option value="h3">标题 3</option>
          <option value="blockquote">引用</option>
        </select>
        <button type="button" data-cmd="insertUnorderedList">无序列表</button>
        <button type="button" data-cmd="insertOrderedList">有序列表</button>
        <span class="sep"></span>
        <button type="button" data-cmd="justifyLeft">左对齐</button>
        <button type="button" data-cmd="justifyCenter">居中</button>
        <button type="button" data-cmd="justifyRight">右对齐</button>
        <span class="sep"></span>
        <label class="tool-color">颜色 <input type="color" id="foreColor" value="#1f2329" /></label>
        <button type="button" id="insertLink">链接</button>
        <button type="button" id="insertImage">图片</button>
        <input type="file" id="inlineImage" accept="image/png,image/jpeg" hidden />
        <button type="button" data-cmd="removeFormat">清除格式</button>
      </div>
      <div id="editor" class="editor" contenteditable="true" data-placeholder="在这里写正文，像在公众号后台一样排版…"></div>
    </div>
    <p class="hint">正文图片会上传到微信服务器后插入，不要直接粘贴外部图片链接。</p>
    <p class="notice" id="originalNotice" hidden>发布后请到公众号草稿箱里勾选「声明原创」。</p>
    <button id="publish" class="primary">发布到草稿箱</button>
  </section>`;

  const actions =
    page === 'home'
      ? `<button id="helpBtn" class="ghost">使用说明</button>
    <a href="/write" class="ghost" style="text-decoration:none;display:inline-block;line-height:38px;padding:8px 20px">写文章</a>
    <button id="accountBtn" class="ghost">注册账户</button>
    <button id="settingsBtn" class="ghost">设置</button>`
      : `<a href="/" class="ghost" style="text-decoration:none;display:inline-block;line-height:38px;padding:8px 20px">返回首页</a>
    <button id="helpBtn" class="ghost">使用说明</button>
    <button id="settingsBtn" class="ghost">设置</button>`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>公众号发布助手</title>
<style>${STYLE}</style>
</head>
<body>
<header class="topbar">
  <div class="brand">
    <span class="mark">发</span>
    <div><h1>公众号发布助手</h1><p>写好文章，一键送入草稿箱</p></div>
  </div>
  <div class="top-actions" style="display:flex;gap:8px">${actions}</div>
</header>

<main class="layout">
  ${main}
  <aside>${AGENT_PANEL}</aside>
</main>

${MODALS}

<script>
(function () {
  var PAGE = '${page}';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'wxmp_publisher_cfg';
  var cfg = loadCfg();
  var prefs = {};

  function loadCfg() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; }
    catch (e) { return {}; }
  }
  function saveCfg() {
    localStorage.setItem(KEY, JSON.stringify(cfg));
  }

  var toastTimer = null;
  function toast(msg, isErr) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3200);
  }

  function authHeaders() {
    return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (cfg.key || '') };
  }

  function syncAgentPanel() {
    var url = location.origin + '/mcp';
    var account = cfg.account || '';
    var key = cfg.key || '';
    $('agentUrl').value = url;
    $('agentAccount').value = account;
    $('agentKey').value = key;
    $('agentPrompt').value =
      '请帮我连接微信公众号草稿发布服务。\\n\\n' +
      'MCP 服务地址：' + url + '\\n' +
      '账户 ID：' + account + '\\n' +
      'API Key：' + key + '\\n\\n' +
      '请先用以上信息连接 MCP 服务并验证是否可用。' +
      '之后我让你写文章时，直接调用 publish_draft 把文章推送到公众号草稿箱；' +
      '如果需要封面，先调用 upload_cover 上传。';
  }

  function copyText(text) {
    if (!text) { toast('请先注册账户并填写设置', true); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('已复制');
    }
  }
  $('copyAll').onclick = function () {
    copyText('MCP 地址：' + $('agentUrl').value + '\\n账户 ID：' + $('agentAccount').value + '\\nAPI Key：' + $('agentKey').value);
  };
  $('openScript').onclick = function () { $('scriptModal').hidden = false; };
  $('scriptClose').onclick = function () { $('scriptModal').hidden = true; };
  $('copyPrompt').onclick = function () { copyText($('agentPrompt').value); };

  function relay(action, payload) {
    var headers = authHeaders();
    if (cfg.relay) headers['X-Relay-URL'] = cfg.relay;
    return fetch('/api/call', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ action: action, payload: payload || {} })
    }).then(function (r) { return r.json(); });
  }

  function loadPrefs() {
    if (!cfg.key) return Promise.resolve({});
    return fetch('/api/prefs', { headers: authHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (res) { return res.ok && res.data ? res.data : {}; })
      .catch(function () { return {}; });
  }

  function applyPrefsToForm() {
    if (PAGE !== 'write') return;
    $('openComment').checked = !!prefs.needOpenComment;
    $('onlyFans').checked = !!prefs.onlyFansCanComment;
    $('author').placeholder = prefs.author ? '默认：' + prefs.author : '选填';
    $('originalNotice').hidden = !prefs.originalReminder;
  }

  function explainError(res) {
    var code = res && res.error && res.error.wechatErrcode;
    if (code === 40164) return '发布失败：服务器 IP 不在公众号白名单里。';
    if (code === 40001) return '发布失败：微信凭证无效或已过期。';
    if (code === 40113) return '发布失败：图片格式不支持，请换成 JPG 或 PNG。';
    if (code === 40007) return '发布失败：封面 media_id 无效，请重新上传封面。';
    if (res && res.error && res.error.message) return '发布失败：' + res.error.message;
    return '发布失败，请稍后重试。';
  }

  function cleanHtml(html) {
    var box = document.createElement('div');
    box.innerHTML = html;
    var bad = box.querySelectorAll('script,style,iframe,object,embed,form');
    for (var i = 0; i < bad.length; i++) bad[i].parentNode.removeChild(bad[i]);
    var all = box.querySelectorAll('*');
    for (var j = 0; j < all.length; j++) {
      var attrs = all[j].attributes;
      for (var k = attrs.length - 1; k >= 0; k--) {
        var name = attrs[k].name.toLowerCase();
        var value = attrs[k].value.toLowerCase();
        if (name.indexOf('on') === 0 || ((name === 'href' || name === 'src') && value.indexOf('javascript:') === 0)) {
          all[j].removeAttribute(attrs[k].name);
        }
      }
    }
    return box.innerHTML;
  }

  function openModal() {
    $('cfgAccount').value = cfg.account || '';
    $('cfgKey').value = cfg.key || '';
    $('cfgRelay').value = cfg.relay || '';
    $('modal').hidden = false;
  }
  $('settingsBtn').onclick = openModal;
  $('helpBtn').onclick = function () {
    $('helpMcp').textContent = location.origin + '/mcp';
    $('helpModal').hidden = false;
  };
  $('helpClose').onclick = function () { $('helpModal').hidden = true; };
  $('cfgCancel').onclick = function () { $('modal').hidden = true; };
  $('cfgSave').onclick = function () {
    cfg = {
      account: $('cfgAccount').value.trim(),
      key: $('cfgKey').value.trim(),
      relay: $('cfgRelay').value.trim()
    };
    saveCfg();
    syncAgentPanel();
    $('modal').hidden = true;
    toast('设置已保存');
    loadPrefs().then(function (data) { prefs = data; applyPrefsToForm(); });
  };

  $('accountBtn') && ($('accountBtn').onclick = function () { $('regModal').hidden = false; });
  $('regCancel').onclick = function () { $('regModal').hidden = true; };
  $('regSave').onclick = function () {
    var btn = $('regSave');
    btn.disabled = true; btn.textContent = '注册中…';
    fetch('/api/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: $('regName').value.trim(),
        appId: $('regAppid').value.trim(),
        appSecret: $('regSecret').value.trim(),
        adminCode: $('regCode').value.trim()
      })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res.ok) { toast(res.error && res.error.message ? res.error.message : '注册失败', true); return; }
      var data = res.data;
      cfg = { account: data.accountId, key: data.apiKey, relay: '' };
      saveCfg();
      syncAgentPanel();
      $('resultAccount').value = data.accountId;
      $('resultKey').value = data.apiKey;
      $('regModal').hidden = true;
      $('resultModal').hidden = false;
      toast('注册成功');
    }).catch(function () {
      toast('网络异常，请重试', true);
    }).then(function () {
      btn.disabled = false; btn.textContent = '注册';
    });
  };
  $('resultCopy').onclick = function () {
    var text = '账户 ID: ' + $('resultAccount').value + '\\nAPI Key: ' + $('resultKey').value;
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('已复制'); });
    else toast('请手动复制', true);
  };
  $('resultDone').onclick = function () { $('resultModal').hidden = true; };

  if (PAGE === 'home') {
    $('savePrefs').onclick = function () {
      var data = {
        author: $('prefAuthor').value.trim(),
        contentSourceUrl: $('prefSource').value.trim(),
        needOpenComment: $('prefComment').checked,
        onlyFansCanComment: $('prefFans').checked,
        originalReminder: $('prefOriginal').checked
      };
      var btn = $('savePrefs');
      btn.disabled = true; btn.textContent = '保存中…';
      fetch('/api/prefs', { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok) { toast('保存失败：' + (res.error ? res.error.message : '未知错误'), true); return; }
          prefs = res.data || data;
          toast('参数已保存，Agent 发布时会自动套用');
        })
        .catch(function () { toast('网络异常，请检查设置', true); })
        .then(function () { btn.disabled = false; btn.textContent = '保存参数'; });
    };
    loadPrefs().then(function (data) {
      prefs = data;
      $('prefAuthor').value = prefs.author || '';
      $('prefSource').value = prefs.contentSourceUrl || '';
      $('prefComment').checked = !!prefs.needOpenComment;
      $('prefFans').checked = !!prefs.onlyFansCanComment;
      $('prefOriginal').checked = !!prefs.originalReminder;
    });
  }

  if (PAGE === 'write') {
    var editor = $('editor');
    function exec(cmd, value) {
      editor.focus();
      document.execCommand(cmd, false, value || null);
    }
    $('toolbar').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-cmd]');
      if (!btn) return;
      var cmd = btn.getAttribute('data-cmd');
      if (cmd === 'removeFormat') exec('removeFormat');
      else exec(cmd);
    });
    $('blockFormat').onchange = function () {
      exec('formatBlock', this.value);
      this.value = 'p';
    };
    $('foreColor').onchange = function () { exec('foreColor', this.value); };
    $('insertLink').onclick = function () {
      var url = prompt('请输入链接地址（https://...）');
      if (url) exec('createLink', url);
    };
    $('insertImage').onclick = function () { $('inlineImage').click(); };
    $('inlineImage').onchange = function () {
      var file = this.files && this.files[0];
      if (!file) return;
      if (file.type !== 'image/png' && file.type !== 'image/jpeg') { toast('请选择 JPG 或 PNG 图片', true); return; }
      toast('正在上传正文图片…');
      var reader = new FileReader();
      reader.onload = function () {
        relay('weixin.uploadContentImage', {
          filename: file.name,
          contentType: file.type,
          dataBase64: String(reader.result).split(',')[1]
        }).then(function (res) {
          if (!res.ok || !res.data || !res.data.url) { toast('图片上传失败：' + (res.error ? res.error.message : '微信未返回图片地址'), true); return; }
          exec('insertHTML', '<p><img src="' + res.data.url + '" /></p><p><br/></p>');
          toast('图片已插入正文');
        }).catch(function () { toast('网络异常，请检查连接设置', true); });
      };
      reader.readAsDataURL(file);
      this.value = '';
    };

    $('cover').onchange = function () {
      var file = this.files && this.files[0];
      if (!file) return;
      if (file.type !== 'image/png' && file.type !== 'image/jpeg') { toast('请选择 JPG 或 PNG 图片', true); return; }
      $('coverName').textContent = '正在上传封面…';
      var reader = new FileReader();
      reader.onload = function () {
        relay('weixin.uploadCover', {
          filename: file.name,
          contentType: file.type,
          dataBase64: String(reader.result).split(',')[1]
        }).then(function (res) {
          if (!res.ok) { $('coverName').textContent = '封面上传失败'; toast(explainError(res), true); return; }
          coverMediaId = res.data.mediaId;
          $('coverPreview').src = URL.createObjectURL(file);
          $('coverPreview').hidden = false;
          $('coverName').textContent = file.name + '  ·  已就绪';
          toast('封面上传成功');
        }).catch(function () {
          $('coverName').textContent = '封面上传失败';
          toast('网络异常，请检查连接设置', true);
        });
      };
      reader.readAsDataURL(file);
    };

    $('publish').onclick = function () {
      var title = $('title').value.trim();
      var content = cleanHtml(editor.innerHTML);
      if (!title) { toast('请填写标题', true); return; }
      if (!content.replace(/<[^>]*>/g, '').trim()) { toast('请填写正文', true); return; }

      var btn = $('publish');
      btn.disabled = true; btn.textContent = '发布中…';
      relay('weixin.draftAdd', {
        articles: [{
          title: title,
          author: $('author').value.trim() || prefs.author || undefined,
          digest: $('digest').value.trim() || undefined,
          content: content,
          contentSourceUrl: prefs.contentSourceUrl || undefined,
          needOpenComment: $('openComment').checked ? 1 : 0,
          onlyFansCanComment: $('onlyFans').checked ? 1 : 0,
          coverMediaId: coverMediaId
        }]
      }).then(function (res) {
        if (!res.ok) { toast(explainError(res), true); return; }
        toast(prefs.originalReminder ? '已送入草稿箱，请到公众号后台勾选原创' : '已送入草稿箱，请到公众号后台查看');
        $('title').value = '';
        $('author').value = '';
        $('digest').value = '';
        editor.innerHTML = '';
        $('coverName').textContent = '支持 JPG / PNG，建议比例 2.35:1';
        $('coverPreview').hidden = true;
        coverMediaId = '';
      }).catch(function () {
        toast('网络异常，请检查连接设置', true);
      }).then(function () {
        btn.disabled = false; btn.textContent = '发布到草稿箱';
      });
    };

    loadPrefs().then(function (data) { prefs = data; applyPrefsToForm(); });
  }

  syncAgentPanel();
  if (!cfg.key) openModal();
})();
</script>
</body>
</html>`;
}
