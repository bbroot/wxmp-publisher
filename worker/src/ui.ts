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
label > input:not([type=checkbox]) {
  display: block; width: 100%; margin-top: 7px; padding: 10px 12px;
  border: 1px solid var(--line); border-radius: 8px; background: #fff; color: var(--text);
  font: inherit; font-size: 14px; outline: none; transition: border-color .15s, box-shadow .15s;
}
label > input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(7,193,96,.12); }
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
.agent-input { width: 100%; margin: 7px 0 14px !important; padding: 9px 10px; border: 1px solid var(--line);
  border-radius: 8px; background: #fbfcfd; color: #4e535b;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px; }
.wide { width: 100%; margin-top: 4px; }
.agent-prompt { width: 100%; min-height: 170px; margin: 0; padding: 11px 12px; border: 1px solid var(--line);
  border-radius: 8px; background: #fbfcfd; color: #4e535b; font-size: 12px; line-height: 1.7;
  resize: vertical; font-family: inherit; }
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
}
@media (max-width: 600px) {
  .topbar { height: auto; padding: 10px 14px; flex-wrap: wrap; gap: 8px; }
  .brand p { display: none; }
  .brand h1 { font-size: 15px; }
  .mark { width: 32px; height: 32px; font-size: 14px; }
  .top-actions { width: 100%; }
  .top-actions button { flex: 1; padding: 8px 4px; font-size: 12px; }
  .layout { padding: 0 12px; margin: 12px auto 24px; gap: 14px; }
  .card { padding: 16px; border-radius: 10px; }
  .card h2 { font-size: 15px; margin-bottom: 16px; }
  .options { gap: 12px; }
  input, textarea, select { font-size: 16px !important; }
  .toast { bottom: 18px; max-width: calc(100vw - 32px); width: max-content; }
  .modal-card { padding: 18px !important; max-width: calc(100vw - 24px) !important; }
  .help { max-height: 76vh; }
  .modal-actions button { flex: 1; }
}
`;

const MODALS = `
<div class="toast" id="toast"></div>

<div class="modal" id="scriptModal" hidden>
  <div class="card modal-card" style="width:560px;max-width:calc(100vw - 40px)">
    <h2>给 Agent 的话</h2>
    <p class="hint">复制下面这段发给 Agent，它会自动完成 MCP 连接。</p>
    <textarea id="agentPrompt" class="agent-prompt" readonly></textarea>
    <div class="modal-actions">
      <button id="copyPrompt" class="primary">复制这段话</button>
      <button id="scriptClose" class="ghost">关闭</button>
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

      <h3>三、给 Agent 使用</h3>
      <p>MCP 地址：<code id="helpMcp"></code>；用 API Key 作为 Bearer 令牌连接，或走 OAuth 授权。</p>
      <p>覆盖草稿箱、发表、永久素材、留言管理，例如 <code>delete_draft</code> 删除草稿、<code>submit_publish</code> 提交发表、<code>list_materials</code> 查素材、<code>list_comments</code> 看留言。完整清单见项目 README。</p>

      <h3>四、限制说明</h3>
      <ul>
        <li><b>发表是异步的</b>：<code>submit_publish</code> 成功只是提交任务，需用 <code>get_publish_status</code> 轮询到 0 才是真发出。</li>
        <li><b>接口权限</b>：发表和留言管理仅企业主体已认证公众号可用，个人号会报 48001 / 88000。</li>
        <li><b>原创声明</b>：微信接口不支持自动声明原创，需到公众号草稿箱手动勾选。</li>
        <li><b>素材二进制</b>：<code>get_material</code> 取图片时返回二进制，MCP 可能无法以 JSON 展示。</li>
        <li><b>ID 不要混用</b>：草稿 media_id 与素材 media_id 是两套 ID；草稿被打开或编辑后 media_id 会失效。</li>
        <li><b>封面必须永久素材</b>：临时素材作封面会报 40007。</li>
        <li><b>字段长度</b>：标题 ≤32 字、作者 ≤16 字、摘要 ≤120 字、原文链接 ≤1KB、正文 &lt;2 万字符且 &lt;1MB。</li>
        <li><b>留言数量</b>：<code>list_comments</code> 的 count 必须小于 50。</li>
      </ul>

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

export function renderConsole(): string {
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
    <div><h1>公众号发布助手</h1><p>为 Agent 提供公众号草稿发布能力</p></div>
  </div>
  <div class="top-actions" style="display:flex;gap:8px">
    <button id="helpBtn" class="ghost">使用说明</button>
    <button id="accountBtn" class="ghost">注册账户</button>
    <button id="settingsBtn" class="ghost">设置</button>
  </div>
</header>

<main class="layout">
  <section class="card">
    <h2>发布默认参数</h2>
    <p class="hint">这些值会覆盖 Agent 调用 publish_draft 时的对应参数，保存后立即生效。注意：参数按账户保存，必须与 Agent 使用的 API Key 属于同一个账户。</p>
    <label>默认作者<input id="prefAuthor" maxlength="16" placeholder="例如：编辑部（最多 16 字）" /></label>
    <label>阅读原文链接<input id="prefSource" placeholder="https://...（选填，最多 1KB）" /></label>
    <div class="options">
      <label class="switch"><input type="checkbox" id="prefComment" /><span>默认开启评论</span></label>
      <label class="switch"><input type="checkbox" id="prefFans" /><span>默认仅粉丝可评论</span></label>
    </div>
    <div class="options">
      <label class="switch"><input type="checkbox" id="prefOriginal" /><span>原创声明提醒</span></label>
    </div>
    <p class="notice">微信官方草稿接口不支持「声明原创」。此项只是让 Agent 在发布后提醒你到公众号后台手动勾选。</p>
    <button id="savePrefs" class="primary">保存参数</button>
  </section>

  <aside>
    <div class="card">
      <h2>给 Agent 用</h2>
      <p class="hint" style="margin:0 0 14px">这三项是 Agent 接入所需的信息</p>
      <label>MCP 地址</label>
      <input id="agentUrl" class="agent-input" readonly />
      <label>账户 ID</label>
      <input id="agentAccount" class="agent-input" readonly />
      <label>API Key</label>
      <input id="agentKey" class="agent-input" readonly />
      <button id="openScript" class="primary wide">查看 / 复制接入话术</button>
      <p class="hint" style="margin:14px 0 0">还没有账户？点右上角「注册账户」。</p>
    </div>
  </aside>
</main>

${MODALS}

<script>
(function () {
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
  $('openScript').onclick = function () { $('scriptModal').hidden = false; };
  $('scriptClose').onclick = function () { $('scriptModal').hidden = true; };
  $('copyPrompt').onclick = function () { copyText($('agentPrompt').value); };

  function loadPrefs() {
    if (!cfg.key) return Promise.resolve({});
    return fetch('/api/prefs', { headers: authHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (res) { return res.ok && res.data ? res.data : {}; })
      .catch(function () { return {}; });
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
  };

  $('accountBtn').onclick = function () { $('regModal').hidden = false; };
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

  syncAgentPanel();
  if (!cfg.key) openModal();
})();
</script>
</body>
</html>`;
}

const ADMIN_STYLE = `
.admin-top { position: sticky; top: 0; z-index: 5; }
.badge { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; padding: 5px 10px;
  border-radius: 20px; background: rgba(7,193,96,.1); color: var(--primary-dark); }
.badge i { width: 6px; height: 6px; border-radius: 50%; background: var(--primary); }
.badge.off { background: #f2f3f5; color: var(--muted); }
.badge.off i { background: var(--muted); }
.admin-shell { max-width: 1240px; margin: 24px auto; padding: 0 20px; display: grid;
  grid-template-columns: 200px 1fr; gap: 20px; align-items: start; }
.side-nav { background: #1f2329; border-radius: 12px; padding: 12px; color: #fff; position: sticky; top: 92px; }
.nav-item { display: flex; align-items: center; gap: 10px; width: 100%; background: transparent;
  border: 0; color: #aab0b8; text-align: left; padding: 11px 12px; border-radius: 8px; font-size: 13px; }
.nav-item:hover { background: rgba(255,255,255,.06); color: #fff; }
.nav-item.active { background: var(--primary); color: #fff; }
.nav-item svg { width: 16px; height: 16px; flex: none; }
.side-foot { margin-top: 18px; padding: 12px; border-top: 1px solid rgba(255,255,255,.1);
  font-size: 11px; color: #6f7783; }
.admin-content { min-width: 0; }
.page-head { margin-bottom: 18px; }
.page-head h2 { margin: 0; font-size: 20px; font-weight: 600; }
.page-head p { margin: 4px 0 0; color: var(--muted); font-size: 13px; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px; }
.stat { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 18px; }
.stat-label { font-size: 12px; color: var(--muted); }
.stat-value { font-size: 28px; font-weight: 600; margin: 6px 0 2px; }
.stat-note { font-size: 11px; color: var(--muted); }
.stat.accent .stat-value { color: var(--primary); }
.card h3 { margin: 0 0 16px; font-size: 15px; font-weight: 600; }
.toolbar-row { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.toolbar-row input { max-width: 300px; margin: 0; padding: 9px 12px; border: 1px solid var(--line);
  border-radius: 8px; font: inherit; font-size: 13px; outline: none; }
.toolbar-row input:focus { border-color: var(--primary); }
.toolbar-row .count { margin-left: auto; font-size: 12px; color: var(--muted); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th { text-align: left; color: var(--muted); font-weight: 500; font-size: 12px;
  padding: 10px 12px; border-bottom: 1px solid var(--line); }
td { padding: 13px 12px; border-bottom: 1px solid var(--line); vertical-align: middle; }
tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: #fafbfc; }
.who { display: flex; align-items: center; gap: 10px; }
.avatar { width: 32px; height: 32px; border-radius: 8px; background: rgba(7,193,96,.12);
  color: var(--primary-dark); display: grid; place-items: center; font-weight: 600; font-size: 13px; flex: none; }
.who .n { font-weight: 500; }
.who .id { font-size: 11px; color: var(--muted); font-family: ui-monospace, monospace; }
.mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px; color: #4e535b; }
.actions { display: flex; gap: 8px; justify-content: flex-end; }
.actions button { padding: 6px 11px; font-size: 12px; white-space: nowrap; }
.danger-btn { background: #fff; border-color: #f3c2c2; color: var(--danger); }
.danger-btn:hover { border-color: var(--danger); }
.empty { padding: 40px 12px; text-align: center; color: var(--muted); font-size: 13px; }
.recent-item { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.recent-item:last-child { border-bottom: 0; }
.recent-item .name { font-size: 13px; font-weight: 500; }
.recent-item .time { margin-left: auto; font-size: 12px; color: var(--muted); }
.setting-row { display: flex; align-items: center; justify-content: space-between; gap: 20px;
  padding: 16px; border: 1px solid var(--line); border-radius: 8px; margin-bottom: 16px; }
.setting-row b { font-size: 14px; font-weight: 500; }
.setting-row p { margin: 4px 0 0; font-size: 12px; color: var(--muted); }
.toggle { position: relative; width: 44px; height: 24px; flex: none; margin: 0; }
.toggle input { opacity: 0; width: 0; height: 0; }
.slider { position: absolute; inset: 0; background: #c9ced6; border-radius: 24px; transition: .2s; cursor: pointer; }
.slider:before { content: ''; position: absolute; width: 18px; height: 18px; left: 3px; top: 3px;
  background: #fff; border-radius: 50%; transition: .2s; }
.toggle input:checked + .slider { background: var(--primary); }
.toggle input:checked + .slider:before { transform: translateX(20px); }
.form-grid { max-width: 360px; }
.info-card { background: #f7f9fb; border: 1px solid var(--line); border-radius: 8px; padding: 14px;
  font-size: 12px; color: #4e535b; }
.login-card { max-width: 420px; margin: 60px auto; }
@media (max-width: 900px) {
  .admin-shell { grid-template-columns: 1fr; }
  .side-nav { position: static; display: flex; gap: 6px; overflow-x: auto; }
  .nav-item { width: auto; white-space: nowrap; }
  .side-foot { display: none; }
  .stats { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 600px) {
  .admin-shell { padding: 0 12px; margin: 12px auto; }
  .stats { grid-template-columns: 1fr; gap: 10px; }
  .stat { padding: 14px; }
  .stat-value { font-size: 24px; }
  .toolbar-row input { max-width: none; flex: 1; }
  .actions { flex-direction: column; }
  .badge { display: none; }
}
`;

export function renderAdmin(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>管理后台 · 公众号发布助手</title>
<style>${STYLE}${ADMIN_STYLE}</style>
</head>
<body>
<header class="topbar admin-top">
  <div class="brand">
    <span class="mark">管</span>
    <div><h1>管理后台</h1><p>公众号发布助手 · 控制台</p></div>
  </div>
  <div class="top-actions">
    <span class="badge" id="sysBadge"><i></i><span>系统正常</span></span>
    <a href="/" class="ghost" style="text-decoration:none;display:inline-block;line-height:38px;padding:8px 20px">返回前台</a>
    <button id="logout" class="ghost" hidden>退出登录</button>
  </div>
</header>

<main class="admin-shell">
  <aside class="side-nav" id="sideNav" hidden>
    <button class="nav-item active" data-view="overview">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
      概览
    </button>
    <button class="nav-item" data-view="accounts">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>
      账户管理
    </button>
    <button class="nav-item" data-view="settings">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
      系统设置
    </button>
    <div class="side-foot">公众号发布助手 · v1.0.0</div>
  </aside>

  <div class="admin-content">
    <div class="card login-card" id="loginCard">
      <h2>管理员登录</h2>
      <p class="hint">输入管理员口令（Cloudflare 密钥 ADMIN_TOKEN）进入控制台。</p>
      <label>管理员口令<input id="adminToken" type="password" placeholder="ADMIN_TOKEN" autocomplete="off" /></label>
      <button id="login" class="primary wide">进入后台</button>
      <p class="hint" style="margin:16px 0 0">口令只保存在当前浏览器会话中，不会写入服务器日志。</p>
    </div>

    <div id="mainPanel" hidden>
      <section class="view" id="view-overview">
        <div class="page-head"><h2>概览</h2><p>平台运行概况与最近注册的用户</p></div>
        <div class="stats">
          <div class="stat accent">
            <div class="stat-label">账户总数</div>
            <div class="stat-value" id="statAccounts">0</div>
            <div class="stat-note">已注册的公众号数量</div>
          </div>
          <div class="stat">
            <div class="stat-label">注册状态</div>
            <div class="stat-value" id="statReg" style="font-size:20px;padding-top:8px">—</div>
            <div class="stat-note" id="statRegNote">由后台开关控制</div>
          </div>
          <div class="stat">
            <div class="stat-label">最近注册</div>
            <div class="stat-value" id="statRecent" style="font-size:18px;padding-top:10px">—</div>
            <div class="stat-note" id="statRecentNote">暂无账户</div>
          </div>
        </div>
        <div class="card">
          <h3>最近注册的账户</h3>
          <div id="recentList"><p class="empty">暂无数据</p></div>
        </div>
      </section>

      <section class="view" id="view-accounts" hidden>
        <div class="page-head"><h2>账户管理</h2><p>查看账户、重置 API Key 或删除账户</p></div>
        <div class="card">
          <div class="toolbar-row">
            <input id="search" placeholder="搜索名称 / AppID / 账户 ID" />
            <span class="count" id="accountCount"></span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>账户</th><th>AppID</th><th>注册时间</th><th style="text-align:right">操作</th></tr></thead>
              <tbody id="accountRows"></tbody>
            </table>
          </div>
          <div class="empty" id="emptyState" hidden>没有匹配的账户</div>
        </div>
      </section>

      <section class="view" id="view-settings" hidden>
        <div class="page-head"><h2>系统设置</h2><p>控制注册权限与管理员口令</p></div>
        <div class="card" style="margin-bottom:16px">
          <h3>注册管理</h3>
          <div class="setting-row">
            <div>
              <b>允许新用户注册</b>
              <p>关闭后新用户无法注册，已有账户不受影响。与邀请码同时生效。</p>
            </div>
            <label class="toggle"><input type="checkbox" id="allowReg" /><span class="slider"></span></label>
          </div>
          <button id="saveSetting" class="primary">保存设置</button>
        </div>
        <div class="card">
          <h3>修改管理员口令</h3>
          <p class="hint">新口令至少 8 位，会以哈希形式保存在数据库中。</p>
          <div class="form-grid">
            <label>当前口令<input id="curPwd" type="password" placeholder="当前正在使用的口令" autocomplete="off" /></label>
            <label>新口令<input id="newPwd" type="password" placeholder="至少 8 位" autocomplete="off" /></label>
            <label>确认新口令<input id="newPwd2" type="password" placeholder="再输入一次" autocomplete="off" /></label>
          </div>
          <button id="changePwd" class="primary">修改口令</button>
          <p class="hint" style="margin:14px 0 0">设置成功后会自动以自定义口令为准，内置的 ADMIN_TOKEN 密钥立即失效。后续也可用 <code>wrangler secret delete ADMIN_TOKEN</code> 清理掉它。</p>
        </div>
      </section>
    </div>
  </div>
</main>

<div class="toast" id="toast"></div>

<div class="modal" id="keyModal" hidden>
  <div class="card modal-card" style="width:520px;max-width:calc(100vw - 40px)">
    <h2>新的 API Key</h2>
    <p class="warn">旧 Key 已立即失效。这个 Key 只显示一次，请立刻复制并交给用户。</p>
    <textarea id="newKey" class="agent-prompt" readonly></textarea>
    <div class="modal-actions">
      <button id="copyKey" class="primary">复制</button>
      <button id="closeKey" class="ghost">关闭</button>
    </div>
  </div>
</div>

<div class="modal" id="confirmModal" hidden>
  <div class="card modal-card">
    <h2>确认删除</h2>
    <p class="hint" id="confirmText"></p>
    <p class="warn">此操作不可恢复，账户的默认参数、授权码和刷新令牌会一并删除。</p>
    <div class="modal-actions">
      <button id="confirmCancel" class="ghost">取消</button>
      <button id="confirmOk" class="danger-btn">确认删除</button>
    </div>
  </div>
</div>

<script>
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var TOKEN_KEY = 'wxmp_admin_token';
  var token = sessionStorage.getItem(TOKEN_KEY) || '';
  var accounts = [];
  var pendingDelete = '';

  var toastTimer = null;
  function toast(msg, isErr) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3200);
  }

  function api(path, method, body) {
    var opts = {
      method: method || 'GET',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }
    };
    if (body !== undefined) opts.body = JSON.stringify(body);
    return fetch(path, opts).then(function (r) { return r.json(); });
  }

  function switchView(name) {
    var items = document.querySelectorAll('.nav-item');
    for (var i = 0; i < items.length; i++) items[i].classList.toggle('active', items[i].getAttribute('data-view') === name);
    var views = document.querySelectorAll('.view');
    for (var j = 0; j < views.length; j++) views[j].hidden = views[j].id !== 'view-' + name;
  }
  var navItems = document.querySelectorAll('.nav-item');
  for (var n = 0; n < navItems.length; n++) {
    navItems[n].onclick = function () { switchView(this.getAttribute('data-view')); };
  }

  function showLogin() {
    $('loginCard').hidden = false;
    $('mainPanel').hidden = true;
    $('sideNav').hidden = true;
    $('logout').hidden = true;
  }
  function showMain() {
    $('loginCard').hidden = true;
    $('mainPanel').hidden = false;
    $('sideNav').hidden = false;
    $('logout').hidden = false;
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') +
      ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function renderStats(settings) {
    $('statAccounts').textContent = accounts.length;
    $('statReg').textContent = settings.allowRegistration ? '开放中' : '已关闭';
    $('statRegNote').textContent = settings.allowRegistration ? '新用户可以注册' : '仅已有账户可调用';
    if (accounts.length) {
      $('statRecent').textContent = accounts[0].name;
      $('statRecentNote').textContent = fmtDate(accounts[0].createdAt);
    } else {
      $('statRecent').textContent = '—';
      $('statRecentNote').textContent = '暂无账户';
    }
    var badge = $('sysBadge');
    badge.className = 'badge' + (settings.allowRegistration ? '' : ' off');
    badge.querySelector('span').textContent = settings.allowRegistration ? '注册开放' : '注册关闭';

    var box = $('recentList');
    box.innerHTML = '';
    if (!accounts.length) { box.innerHTML = '<p class="empty">暂无账户</p>'; return; }
    accounts.slice(0, 5).forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'recent-item';
      var av = document.createElement('span');
      av.className = 'avatar'; av.textContent = item.name.charAt(0) || '?';
      var name = document.createElement('span');
      name.className = 'name'; name.textContent = item.name + '  ·  ' + item.appId;
      var time = document.createElement('span');
      time.className = 'time'; time.textContent = fmtDate(item.createdAt);
      row.appendChild(av); row.appendChild(name); row.appendChild(time);
      box.appendChild(row);
    });
  }

  function renderTable() {
    var keyword = ($('search').value || '').trim().toLowerCase();
    var rows = accounts.filter(function (item) {
      return !keyword || (item.name + ' ' + item.appId + ' ' + item.id).toLowerCase().indexOf(keyword) >= 0;
    });
    $('accountCount').textContent = '共 ' + rows.length + ' 个账户';
    $('emptyState').hidden = rows.length > 0;
    var tbody = $('accountRows');
    tbody.innerHTML = '';
    rows.forEach(function (item) {
      var tr = document.createElement('tr');

      var tdWho = document.createElement('td');
      var who = document.createElement('div'); who.className = 'who';
      var av = document.createElement('span'); av.className = 'avatar'; av.textContent = item.name.charAt(0) || '?';
      var info = document.createElement('div');
      var nm = document.createElement('div'); nm.className = 'n'; nm.textContent = item.name;
      var id = document.createElement('div'); id.className = 'id'; id.textContent = item.id;
      info.appendChild(nm); info.appendChild(id);
      who.appendChild(av); who.appendChild(info); tdWho.appendChild(who);

      var tdApp = document.createElement('td');
      tdApp.className = 'mono'; tdApp.textContent = item.appId;

      var tdTime = document.createElement('td');
      tdTime.textContent = fmtDate(item.createdAt);

      var tdAct = document.createElement('td');
      var acts = document.createElement('div'); acts.className = 'actions';
      var rotate = document.createElement('button'); rotate.className = 'ghost'; rotate.textContent = '重置 Key';
      rotate.onclick = function () { rotateKey(item.id); };
      var del = document.createElement('button'); del.className = 'danger-btn'; del.textContent = '删除';
      del.onclick = function () { askDelete(item); };
      acts.appendChild(rotate); acts.appendChild(del); tdAct.appendChild(acts);

      tr.appendChild(tdWho); tr.appendChild(tdApp); tr.appendChild(tdTime); tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  function renderAll() {
    return Promise.all([api('/api/admin/settings'), api('/api/admin/accounts')]).then(function (res) {
      if (!res[0].ok || !res[1].ok) throw new Error(res[0].error ? res[0].error.message : '加载失败');
      accounts = res[1].data || [];
      $('allowReg').checked = !!res[0].data.allowRegistration;
      renderStats(res[0].data);
      renderTable();
      showMain();
    });
  }

  function refresh() {
    renderAll().catch(function (e) {
      if (e && e.message && e.message.indexOf('token') >= 0) sessionStorage.removeItem(TOKEN_KEY);
      showLogin();
      toast(e && e.message ? e.message : '加载失败', true);
    });
  }

  function rotateKey(id) {
    if (!confirm('确定重置这个账户的 API Key？旧 Key 会立即失效。')) return;
    api('/api/admin/accounts/rotate', 'POST', { accountId: id }).then(function (res) {
      if (!res.ok) { toast(res.error ? res.error.message : '重置失败', true); return; }
      $('newKey').value = res.data.apiKey;
      $('keyModal').hidden = false;
    }).catch(function () { toast('网络异常', true); });
  }

  function askDelete(item) {
    pendingDelete = item.id;
    $('confirmText').textContent = '确定删除账户「' + item.name + '」（' + item.appId + '）？';
    $('confirmModal').hidden = false;
  }

  $('login').onclick = function () {
    token = $('adminToken').value.trim();
    if (!token) { toast('请输入管理员口令', true); return; }
    sessionStorage.setItem(TOKEN_KEY, token);
    refresh();
  };
  $('logout').onclick = function () {
    sessionStorage.removeItem(TOKEN_KEY);
    token = ''; $('adminToken').value = '';
    showLogin();
  };
  $('search').oninput = renderTable;
  $('saveSetting').onclick = function () {
    api('/api/admin/settings', 'POST', { allowRegistration: $('allowReg').checked }).then(function (res) {
      if (!res.ok) { toast(res.error ? res.error.message : '保存失败', true); return; }
      toast('设置已保存');
      refresh();
    }).catch(function () { toast('网络异常', true); });
  };
  $('changePwd').onclick = function () {
    var current = $('curPwd').value.trim();
    var next = $('newPwd').value.trim();
    var again = $('newPwd2').value.trim();
    if (!current || !next) { toast('请填写当前口令和新口令', true); return; }
    if (next.length < 8) { toast('新口令至少 8 位', true); return; }
    if (next !== again) { toast('两次输入的新口令不一致', true); return; }
    api('/api/admin/password', 'POST', { currentPassword: current, newPassword: next }).then(function (res) {
      if (!res.ok) { toast(res.error ? res.error.message : '修改失败', true); return; }
      token = next;
      sessionStorage.setItem(TOKEN_KEY, token);
      $('curPwd').value = ''; $('newPwd').value = ''; $('newPwd2').value = '';
      toast('管理员口令已修改');
    }).catch(function () { toast('网络异常', true); });
  };
  $('copyKey').onclick = function () {
    var text = $('newKey').value;
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('已复制'); });
    else toast('请手动复制', true);
  };
  $('closeKey').onclick = function () { $('keyModal').hidden = true; };
  $('confirmCancel').onclick = function () { $('confirmModal').hidden = true; pendingDelete = ''; };
  $('confirmOk').onclick = function () {
    if (!pendingDelete) return;
    var id = pendingDelete;
    api('/api/admin/accounts/delete', 'POST', { accountId: id }).then(function (res) {
      if (!res.ok) { toast(res.error ? res.error.message : '删除失败', true); return; }
      $('confirmModal').hidden = true; pendingDelete = '';
      toast('账户已删除');
      renderAll();
    }).catch(function () { toast('网络异常', true); });
  };

  if (token) refresh(); else showLogin();
})();
</script>
</body>
</html>`;
}
