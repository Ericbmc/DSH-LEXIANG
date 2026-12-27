window.__ModuleLoader__.load({
  id: 'dsh-lexiang-mcp',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const PLUGIN_ID = 'dsh-lexiang-mcp'
    const NS = PLUGIN_ID
    const API = '/plugins/' + PLUGIN_ID + '/api'
    const DEFAULT_ENDPOINT = 'https://mcp.lexiang-app.com/mcp'
    const COMPANY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/

    const PRESET_META = [
      { id: 'knowledge', label: 'preset_knowledge', desc: 'presetDesc_knowledge' },
      { id: 'knowledge.entry', label: 'preset_knowledgeEntry', desc: 'presetDesc_knowledgeEntry' },
      { id: 'knowledge.space', label: 'preset_knowledgeSpace', desc: 'presetDesc_knowledgeSpace' },
      { id: 'knowledge.file', label: 'preset_knowledgeFile', desc: 'presetDesc_knowledgeFile' },
      { id: 'knowledge.block', label: 'preset_knowledgeBlock', desc: 'presetDesc_knowledgeBlock' },
      { id: 'teamspace.team', label: 'preset_teamspaceTeam', desc: 'presetDesc_teamspaceTeam' },
      { id: 'auto', label: 'preset_auto', desc: 'presetDesc_auto' },
    ]

    const zh = {
      title: '腾讯乐享知识库',
      subtitle: '通过官方 MCP 服务，把企业知识带进对话',
      status_connected: '已连接',
      status_connecting: '连接中',
      status_waitingCredentials: '等待令牌',
      status_waitingAuthorization: '等待授权',
      status_reconnecting: '重新连接中',
      status_failed: '连接失败',
      status_closed: '已关闭',
      status_disabled: '已停用',
      status_nameConflict: '服务器名称冲突',
      status_unconfigured: '未配置',
      status_noToken: '缺少令牌',
      status_notStarted: '未启动',
      status_starting: '启动中',
      status_unknown: '未知状态',
      hint_connected: '乐享 MCP 服务已连接，Agent 现在可以调用知识库工具。',
      hint_connecting: '正在连接乐享 MCP 服务…',
      hint_waitingCredentials: '已登记服务器，正在等待有效的访问令牌。保存令牌后会自动连接。',
      hint_waitingAuthorization: '乐享服务要求完成授权，请按连接器页面的提示操作，或改用访问令牌。',
      hint_reconnecting: '连接中断，正在自动重试。',
      hint_failed: '连接失败，请检查公司标识、访问令牌与网络后重试。',
      hint_closed: '连接已关闭。',
      hint_disabled: '连接已停用。打开下方开关并保存后即可启用。',
      hint_nameConflict: '已有名为 lexiang 的 MCP 服务器。请先在连接器设置中停用或移除同名项，再重新保存。',
      hint_unconfigured: '还没有填写企业标识（company_from）。填写并保存后开始连接。',
      hint_noToken: '还没有配置访问令牌。请在乐享 MCP 页面获取令牌并填写到下方。',
      hint_notStarted: '服务器尚未登记。保存配置后会自动启动；如仍失败请查看错误信息。',
      hint_starting: '服务器已登记，正在等待首次连接结果…',
      hint_unknown: '连接状态暂不可识别。',
      toolsAvailable: '可用工具',
      configTitle: '连接设置',
      configSubtitle: '填写乐享提供的企业标识与工具范围。',
      companyLabel: '企业标识（company_from）',
      companyPlaceholder: '例如：your-company',
      companyHelp: '在乐享 MCP 服务页面获取，对应 MCP 地址中的 company_from 参数。',
      presetLabel: '工具范围（preset）',
      presetHelp: '按需要选择工具集。选择“自动”时不传 preset，由乐享返回元工具。',
      preset_knowledge: '完整知识库',
      preset_knowledgeEntry: '知识条目',
      preset_knowledgeSpace: '知识库',
      preset_knowledgeFile: '文件',
      preset_knowledgeBlock: '在线文档块',
      preset_teamspaceTeam: '团队',
      preset_auto: '自动（元工具）',
      presetDesc_knowledge: '条目、知识库、文件、文档编辑、搜索、团队与连接器，一次启用全部知识工具。',
      presetDesc_knowledgeEntry: '创建、编辑、删除和搜索知识条目。',
      presetDesc_knowledgeSpace: '创建与列出知识库。',
      presetDesc_knowledgeFile: '上传、下载文件并读取文件信息。',
      presetDesc_knowledgeBlock: '创建、更新、删除与移动在线文档块。',
      presetDesc_teamspaceTeam: '查看当前账号可访问的团队。',
      presetDesc_auto: '不指定 preset，由乐享默认返回 4 个元工具，再按需发现和调用其他工具。',
      enabledLabel: '启用乐享连接',
      enabledHelp: '关闭后保留配置与令牌，但不再向 DSH 注册 MCP 服务器。',
      advancedLabel: '高级选项',
      endpointLabel: 'MCP 服务地址',
      endpointPlaceholder: DEFAULT_ENDPOINT,
      endpointHelp: '留空使用乐享官方地址。仅支持 HTTPS；本地调试可使用回环地址的 HTTP。',
      tokenTitle: '访问令牌',
      tokenSubtitle: '令牌保存在 DSH 凭据服务，以 LEXIANG_TOKEN 引用；不会写入配置文件。',
      tokenLabel: '乐享 MCP 访问令牌',
      tokenPlaceholder: '粘贴以 lxmcp_ 开头的令牌',
      tokenPlaceholderConfigured: '已保存（留空表示不修改）',
      tokenConfigured: '已配置',
      tokenNotConfigured: '未配置',
      tokenShow: '显示',
      tokenHide: '隐藏',
      tokenRemove: '移除令牌',
      tokenConfirmRemove: '确认移除？',
      tokenNote: '令牌只会在本机用于向乐享 MCP 服务发起请求。保存后可在下方测试连接。',
      tokenKeepHint: '留空会保留已保存的令牌；只有输入新令牌时才会更新。',
      tokenCleared: '已移除保存的访问令牌。',
      tokenClearedStill: '已清除本机保存的令牌，但仍有其他来源提供令牌，连接保持可用。',
      saveBtn: '保存并连接',
      savingBtn: '正在保存…',
      testBtn: '测试连接',
      testingBtn: '正在测试…',
      restartBtn: '重新连接',
      restartingBtn: '正在重连…',
      retryBtn: '重试',
      noticeSaved: '配置已保存并生效。',
      noticeRestarted: '已请求重新连接乐享 MCP 服务。',
      noticeConnectionLost: '与插件服务的连接暂时中断，正在重试…',
      dirtyHint: '有未保存的修改，请先保存后再测试连接。',
      saveFirstForTest: '保存配置后即可测试连接。',
      testSuccessTitle: '连接测试成功',
      testSuccessNoTools: '连接成功，但服务没有返回工具名称。',
      testTruncated: '工具列表已截断',
      testFailedTitle: '连接测试失败',
      testStageConnect: '连接阶段',
      testStageList: '获取工具列表阶段',
      testFailedGeneric: '未能连接到乐享 MCP 服务。',
      stepTitle: '三步开始使用',
      step1Title: '获取令牌',
      step1Desc: '登录腾讯乐享，在 MCP 服务页面获取企业标识 company_from 与访问令牌。',
      step1Link: '打开乐享 MCP 令牌页面',
      step2Title: '填写并保存',
      step2Desc: '填写 company_from 和令牌，选择工具范围，然后点击“保存并连接”。',
      step3Title: '在对话中使用',
      step3Desc: '连接成功后，直接在对话中让 Agent 搜索、读取或创建乐享知识。',
      footerNote: '由腾讯乐享官方 MCP 服务提供知识工具。',
      footerServer: 'MCP 服务器',
      loading: '正在读取连接状态…',
      loadFailed: '无法读取连接状态。请确认插件已启用后重试。',
      err_invalidCompany: '企业标识格式不正确：需以字母或数字开头，只能包含字母、数字、点、下划线或连字符，最多 128 个字符。',
      err_companyRequired: '启用连接时必须填写企业标识（company_from）。',
      err_tokenRequired: '启用连接时必须提供访问令牌。',
      err_invalidToken: '访问令牌格式不正确：不能包含空白字符或控制字符，长度不能超过 8192。',
      err_invalidPreset: '不支持的预设类型。',
      err_invalidEndpoint: 'MCP 服务地址格式不正确：必须使用 HTTPS（本地回环地址可用 HTTP），且不能包含账号信息或片段。',
      err_invalidPayload: '请求内容不完整或格式不正确。',
      err_saveFailed: '保存配置失败，请稍后重试。',
      err_clearFailed: '移除令牌失败，请稍后重试。',
      err_probeFailed: '连接测试未能完成。',
      err_restartFailed: '重新连接失败。',
      err_nameConflict: '已有名为 lexiang 的 MCP 服务器，请先停用或移除同名项。',
      err_disabled: '乐享连接当前已停用。',
      err_notConfigured: '尚未填写企业标识（company_from）。',
      err_notRegistered: '服务器尚未登记，请先保存配置。',
      err_notFound: '找不到插件接口，请确认插件已安装并启用。',
      err_methodNotAllowed: '请求方法不被允许。',
      err_unsupportedMediaType: '请求格式不被支持。',
      err_internalError: '插件内部出现错误，请查看 DSH 日志。',
      err_generic: '操作失败，请稍后重试。',
      err_loadState: '无法读取连接状态，正在重试…',
      err_http: '请求失败，请确认 DSH 仍在运行。',
    }

    const en = {
      title: 'Tencent Lexiang Knowledge Base',
      subtitle: 'Bring enterprise knowledge into conversations through the official MCP service',
      status_connected: 'Connected',
      status_connecting: 'Connecting',
      status_waitingCredentials: 'Waiting for token',
      status_waitingAuthorization: 'Waiting for authorization',
      status_reconnecting: 'Reconnecting',
      status_failed: 'Connection failed',
      status_closed: 'Closed',
      status_disabled: 'Disabled',
      status_nameConflict: 'Server name conflict',
      status_unconfigured: 'Not configured',
      status_noToken: 'Token missing',
      status_notStarted: 'Not started',
      status_starting: 'Starting',
      status_unknown: 'Unknown state',
      hint_connected: 'The Lexiang MCP service is connected. The Agent can now call knowledge-base tools.',
      hint_connecting: 'Connecting to the Lexiang MCP service…',
      hint_waitingCredentials: 'The server is registered and is waiting for a valid access token. Save a token to connect automatically.',
      hint_waitingAuthorization: 'The Lexiang service requires authorization. Follow the connector page prompt or switch to an access token.',
      hint_reconnecting: 'The connection was interrupted and is retrying automatically.',
      hint_failed: 'Connection failed. Check the company ID, access token, and network, then retry.',
      hint_closed: 'The connection is closed.',
      hint_disabled: 'The connection is disabled. Turn it on below and save to enable it.',
      hint_nameConflict: 'An MCP server named lexiang already exists. Disable or remove the same-named item in Connectors, then save again.',
      hint_unconfigured: 'The company identifier (company_from) has not been entered. Fill it in and save to start connecting.',
      hint_noToken: 'No access token is configured. Get a token on the Lexiang MCP page and enter it below.',
      hint_notStarted: 'The server is not registered yet. Save the configuration to start it automatically; if it still fails, check the error message.',
      hint_starting: 'The server is registered and waiting for the first connection result…',
      hint_unknown: 'The connection state is not recognized.',
      toolsAvailable: 'Tools available',
      configTitle: 'Connection settings',
      configSubtitle: 'Enter the company identifier and choose the tool scope provided by Lexiang.',
      companyLabel: 'Company identifier (company_from)',
      companyPlaceholder: 'For example: your-company',
      companyHelp: 'Get this in Lexiang MCP service page. It corresponds to the company_from parameter in the MCP URL.',
      presetLabel: 'Tool scope (preset)',
      presetHelp: 'Choose the tool set you need. "Auto" omits preset and lets Lexiang return meta tools.',
      preset_knowledge: 'Complete knowledge base',
      preset_knowledgeEntry: 'Knowledge entries',
      preset_knowledgeSpace: 'Knowledge spaces',
      preset_knowledgeFile: 'Files',
      preset_knowledgeBlock: 'Online document blocks',
      preset_teamspaceTeam: 'Teams',
      preset_auto: 'Auto (meta tools)',
      presetDesc_knowledge: 'Entries, spaces, files, document editing, search, teams, and connectors — all knowledge tools at once.',
      presetDesc_knowledgeEntry: 'Create, edit, delete, and search knowledge entries.',
      presetDesc_knowledgeSpace: 'Create and list knowledge spaces.',
      presetDesc_knowledgeFile: 'Upload and download files, and read file information.',
      presetDesc_knowledgeBlock: 'Create, update, delete, and move online document blocks.',
      presetDesc_teamspaceTeam: 'View teams accessible to the current account.',
      presetDesc_auto: 'Omit preset so Lexiang returns four meta tools by default, which can discover and call other tools on demand.',
      enabledLabel: 'Enable Lexiang connection',
      enabledHelp: 'Disabling keeps the configuration and token, but no longer registers the MCP server with DSH.',
      advancedLabel: 'Advanced options',
      endpointLabel: 'MCP service endpoint',
      endpointPlaceholder: DEFAULT_ENDPOINT,
      endpointHelp: 'Leave blank to use the official Lexiang endpoint. HTTPS is required; loopback HTTP is allowed for local debugging.',
      tokenTitle: 'Access token',
      tokenSubtitle: 'The token is stored in the DSH credentials service as LEXIANG_TOKEN and is never written to configuration files.',
      tokenLabel: 'Lexiang MCP access token',
      tokenPlaceholder: 'Paste the token starting with lxmcp_',
      tokenPlaceholderConfigured: 'Saved (leave blank to keep it unchanged)',
      tokenConfigured: 'Configured',
      tokenNotConfigured: 'Not configured',
      tokenShow: 'Show',
      tokenHide: 'Hide',
      tokenRemove: 'Remove token',
      tokenConfirmRemove: 'Confirm removal?',
      tokenNote: 'The token is only used on this machine to call the Lexiang MCP service. Save it, then test the connection below.',
      tokenKeepHint: 'Leaving this blank keeps the saved token. It is only updated when a new token is entered.',
      tokenCleared: 'The saved access token was removed.',
      tokenClearedStill: 'The locally saved token was cleared, but a token from another source is still available, so the connection remains usable.',
      saveBtn: 'Save and connect',
      savingBtn: 'Saving…',
      testBtn: 'Test connection',
      testingBtn: 'Testing…',
      restartBtn: 'Reconnect',
      restartingBtn: 'Reconnecting…',
      retryBtn: 'Retry',
      noticeSaved: 'The configuration was saved and applied.',
      noticeRestarted: 'Reconnecting the Lexiang MCP service was requested.',
      noticeConnectionLost: 'The plugin service is temporarily unreachable. Retrying…',
      dirtyHint: 'There are unsaved changes. Save them before testing the connection.',
      saveFirstForTest: 'Save the configuration before testing the connection.',
      testSuccessTitle: 'Connection test succeeded',
      testSuccessNoTools: 'Connected successfully, but the service returned no tool names.',
      testTruncated: 'the tool list was truncated',
      testFailedTitle: 'Connection test failed',
      testStageConnect: 'Connection stage',
      testStageList: 'Tool listing stage',
      testFailedGeneric: 'Could not connect to the Lexiang MCP service.',
      stepTitle: 'Get started in three steps',
      step1Title: 'Get a token',
      step1Desc: 'Sign in to Tencent Lexiang and get the company_from identifier and access token on the MCP service page.',
      step1Link: 'Open the Lexiang MCP token page',
      step2Title: 'Fill in and save',
      step2Desc: 'Enter company_from and the token, choose a tool scope, and click "Save and connect".',
      step3Title: 'Use it in chat',
      step3Desc: 'Once connected, ask the Agent to search, read, or create Lexiang knowledge directly in the conversation.',
      footerNote: 'Knowledge tools are provided by the official Tencent Lexiang MCP service.',
      footerServer: 'MCP server',
      loading: 'Reading connection status…',
      loadFailed: 'Could not read the connection status. Make sure the plugin is enabled, then retry.',
      err_invalidCompany: 'The company identifier is invalid: it must start with a letter or digit and contain only letters, digits, dots, underscores, or hyphens (maximum 128 characters).',
      err_companyRequired: 'The company identifier (company_from) is required when the connection is enabled.',
      err_tokenRequired: 'An access token is required when the connection is enabled.',
      err_invalidToken: 'The access token is invalid: it must not contain whitespace or control characters and must be at most 8192 characters.',
      err_invalidPreset: 'The selected preset is not supported.',
      err_invalidEndpoint: 'The MCP endpoint is invalid: use HTTPS (HTTP is allowed for loopback only) and do not include credentials or a fragment.',
      err_invalidPayload: 'The request is incomplete or malformed.',
      err_saveFailed: 'The configuration could not be saved. Try again later.',
      err_clearFailed: 'The token could not be removed. Try again later.',
      err_probeFailed: 'The connection test could not be completed.',
      err_restartFailed: 'Reconnecting failed.',
      err_nameConflict: 'An MCP server named lexiang already exists. Disable or remove it first.',
      err_disabled: 'The Lexiang connection is disabled.',
      err_notConfigured: 'The company identifier (company_from) has not been entered.',
      err_notRegistered: 'The server is not registered. Save the configuration first.',
      err_notFound: 'The plugin endpoint was not found. Make sure the plugin is installed and enabled.',
      err_methodNotAllowed: 'The request method is not allowed.',
      err_unsupportedMediaType: 'The request format is not supported.',
      err_internalError: 'An internal plugin error occurred. Check the DSH logs.',
      err_generic: 'The operation failed. Try again later.',
      err_loadState: 'Could not read the connection status. Retrying…',
      err_http: 'The request failed. Make sure DSH is still running.',
    }

    const CSS = `
.lxm-root{--lxm-bg:var(--dsw-alias-bg-base,#fff);--lxm-surface:var(--dsw-alias-bg-layer-1,#fff);--lxm-surface-2:var(--dsw-alias-bg-layer-2,#f5f7fa);--lxm-border:var(--dsw-alias-border-l1,rgba(15,23,42,.1));--lxm-border-2:var(--dsw-alias-border-l2,rgba(15,23,42,.16));--lxm-text:var(--dsw-alias-label-primary,#1f2937);--lxm-muted:var(--dsw-alias-label-secondary,#6b7280);--lxm-brand:var(--dsw-alias-brand-primary,#2f6bff);display:flex;flex-direction:column;gap:14px;color:var(--lxm-text);font-size:13.5px;line-height:1.55;margin:0 0 6px}
.lxm-root *{box-sizing:border-box}
.lxm-tone-success{--lxm-tone:var(--dsw-alias-state-success-primary,#16a34a);--lxm-tone-soft:color-mix(in srgb,var(--lxm-tone) 13%,transparent)}
.lxm-tone-warn{--lxm-tone:var(--dsw-alias-state-warn-primary,#d97706);--lxm-tone-soft:color-mix(in srgb,var(--lxm-tone) 13%,transparent)}
.lxm-tone-error{--lxm-tone:var(--dsw-alias-state-error-primary,#dc2626);--lxm-tone-soft:color-mix(in srgb,var(--lxm-tone) 12%,transparent)}
.lxm-tone-neutral{--lxm-tone:var(--lxm-muted);--lxm-tone-soft:color-mix(in srgb,var(--lxm-tone) 11%,transparent)}
.lxm-hero{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:22px 24px;border:1px solid var(--lxm-border);border-radius:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--lxm-brand) 10%,var(--lxm-surface)),var(--lxm-surface) 55%,color-mix(in srgb,#12b5a5 7%,var(--lxm-surface)))}
.lxm-hero::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(420px 180px at 88% -20%,rgba(47,107,255,.18),transparent 70%),radial-gradient(320px 160px at 8% 120%,rgba(18,181,165,.12),transparent 70%)}
.lxm-hero-main{position:relative;z-index:1;display:flex;align-items:center;gap:14px;min-width:0}
.lxm-logo{flex:none;display:block;border-radius:14px;filter:drop-shadow(0 6px 14px rgba(47,107,255,.24))}
.lxm-hero-text{min-width:0}
.lxm-title{font-size:20px;font-weight:700;letter-spacing:-.015em;line-height:1.3}
.lxm-subtitle{margin-top:3px;font-size:13px;color:var(--lxm-muted)}
.lxm-pill{position:relative;z-index:1;display:inline-flex;align-items:center;gap:7px;height:29px;padding:0 12px;border-radius:999px;background:var(--lxm-tone-soft);color:var(--lxm-tone);font-size:12px;font-weight:650;white-space:nowrap;border:1px solid color-mix(in srgb,var(--lxm-tone) 22%,transparent)}
.lxm-dot{width:7px;height:7px;border-radius:50%;background:var(--lxm-tone);box-shadow:0 0 0 3px color-mix(in srgb,var(--lxm-tone) 18%,transparent)}
.lxm-pill.lxm-tone-warn .lxm-dot{animation:lxm-pulse 1.6s ease-in-out infinite}
.lxm-statusbar{display:flex;align-items:flex-start;gap:10px;padding:11px 14px;border-radius:12px;border:1px solid color-mix(in srgb,var(--lxm-tone) 20%,var(--lxm-border));background:var(--lxm-tone-soft)}
.lxm-statusbar-dot{flex:none;width:8px;height:8px;margin-top:6px;border-radius:50%;background:var(--lxm-tone)}
.lxm-statusbar-title{font-size:13px;font-weight:650;color:var(--lxm-tone)}
.lxm-statusbar-desc{font-size:12.5px;color:var(--lxm-muted);margin-top:1px;overflow-wrap:anywhere}
.lxm-card{background:var(--lxm-surface);border:1px solid var(--lxm-border);border-radius:16px;padding:20px 22px;box-shadow:0 1px 2px rgba(15,23,42,.03)}
.lxm-section-head{display:flex;flex-direction:column;gap:3px;margin-bottom:16px}
.lxm-section-head-row{flex-direction:row;align-items:flex-start;justify-content:space-between;gap:12px}
.lxm-section-title{font-size:14.5px;font-weight:650;letter-spacing:-.005em}
.lxm-section-desc{font-size:12.5px;color:var(--lxm-muted)}
.lxm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px}
@media (max-width:620px){.lxm-grid{grid-template-columns:1fr}}
.lxm-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.lxm-field-label{font-size:12.5px;font-weight:600;color:var(--lxm-text)}
.lxm-help{font-size:12px;color:var(--lxm-muted);line-height:1.5;overflow-wrap:anywhere}
.lxm-input{width:100%;height:38px;padding:0 12px;border:1px solid var(--lxm-border-2);border-radius:10px;background:var(--lxm-bg);color:var(--lxm-text);font:inherit;font-size:13.5px;outline:none;transition:border-color .15s,box-shadow .15s}
.lxm-input::placeholder{color:var(--lxm-muted);opacity:.72}
.lxm-input:hover{border-color:color-mix(in srgb,var(--lxm-brand) 35%,var(--lxm-border-2))}
.lxm-input:focus{border-color:var(--lxm-brand);box-shadow:0 0 0 3px color-mix(in srgb,var(--lxm-brand) 16%,transparent)}
.lxm-input:disabled{opacity:.6;cursor:not-allowed}
.lxm-select-wrap{position:relative}
.lxm-select{appearance:none;-webkit-appearance:none;padding-right:34px;cursor:pointer}
.lxm-select-wrap::after{content:"";position:absolute;right:13px;top:50%;width:7px;height:7px;border-right:1.8px solid var(--lxm-muted);border-bottom:1.8px solid var(--lxm-muted);transform:translateY(-70%) rotate(45deg);pointer-events:none}
.lxm-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:16px;padding-top:15px;border-top:1px solid var(--lxm-border)}
.lxm-switch{position:relative;flex:none;width:40px;height:23px;display:inline-block}
.lxm-switch input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer;z-index:1}
.lxm-switch-track{position:absolute;inset:0;border-radius:999px;background:var(--lxm-border-2);transition:background .18s}
.lxm-switch-track::after{content:"";position:absolute;top:2.5px;left:2.5px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.25);transition:transform .18s}
.lxm-switch input:checked + .lxm-switch-track{background:var(--lxm-brand)}
.lxm-switch input:checked + .lxm-switch-track::after{transform:translateX(17px)}
.lxm-switch input:focus-visible + .lxm-switch-track{box-shadow:0 0 0 3px color-mix(in srgb,var(--lxm-brand) 20%,transparent)}
.lxm-details{margin-top:14px;padding-top:12px;border-top:1px solid var(--lxm-border)}
.lxm-details summary{cursor:pointer;font-size:12.5px;font-weight:600;color:var(--lxm-muted);list-style:none;display:inline-flex;align-items:center;gap:6px;user-select:none}
.lxm-details summary::-webkit-details-marker{display:none}
.lxm-details summary::before{content:"";width:6px;height:6px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(-45deg);transition:transform .15s}
.lxm-details[open] summary::before{transform:rotate(45deg) translateY(-1px)}
.lxm-details-body{margin-top:12px}
.lxm-badge{flex:none;display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;background:var(--lxm-tone-soft);color:var(--lxm-tone);font-size:11.5px;font-weight:650;border:1px solid color-mix(in srgb,var(--lxm-tone) 20%,transparent);white-space:nowrap}
.lxm-token-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.lxm-token-input-wrap{position:relative;flex:1 1 260px;min-width:0}
.lxm-token-input{padding-right:64px}
.lxm-token-toggle{position:absolute;right:4px;top:4px;height:30px;padding:0 10px;border:0;border-radius:7px;background:transparent;color:var(--lxm-muted);font:inherit;font-size:12px;font-weight:600;cursor:pointer}
.lxm-token-toggle:hover{color:var(--lxm-text);background:var(--lxm-surface-2)}
.lxm-keep{margin-top:-1px}
.lxm-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;padding:0 16px;border-radius:10px;border:1px solid var(--lxm-border-2);background:var(--lxm-surface-2);color:var(--lxm-text);font:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:transform .12s,background .15s,border-color .15s,box-shadow .15s,opacity .15s;white-space:nowrap}
.lxm-btn:hover:not(:disabled){border-color:color-mix(in srgb,var(--lxm-brand) 35%,var(--lxm-border-2));background:color-mix(in srgb,var(--lxm-brand) 6%,var(--lxm-surface-2))}
.lxm-btn:active:not(:disabled){transform:translateY(1px)}
.lxm-btn:focus-visible{outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--lxm-brand) 22%,transparent)}
.lxm-btn:disabled{opacity:.52;cursor:not-allowed}
.lxm-btn-primary{border-color:transparent;background:linear-gradient(135deg,#2f6bff,#1d9bf0);color:#fff;box-shadow:0 4px 12px rgba(47,107,255,.24)}
.lxm-btn-primary:hover:not(:disabled){background:linear-gradient(135deg,#245ee8,#178de0);border-color:transparent}
.lxm-btn-ghost{border-color:transparent;background:transparent;color:var(--lxm-muted)}
.lxm-btn-ghost:hover:not(:disabled){color:var(--lxm-text);background:var(--lxm-surface-2);border-color:transparent}
.lxm-btn-danger-ghost{border-color:transparent;background:transparent;color:var(--lxm-muted);height:36px;padding:0 12px}
.lxm-btn-danger-ghost:hover:not(:disabled){color:#dc2626;border-color:rgba(220,38,38,.3);background:rgba(220,38,38,.08)}
.lxm-btn-danger-ghost.lxm-btn-confirming{color:#dc2626;border-color:rgba(220,38,38,.4);background:rgba(220,38,38,.1)}
.lxm-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.lxm-inline-hint{font-size:12px;color:var(--lxm-muted);margin-top:-4px}
.lxm-notice{display:flex;align-items:flex-start;gap:10px;padding:11px 14px;border-radius:12px;border:1px solid color-mix(in srgb,var(--lxm-tone) 22%,var(--lxm-border));background:var(--lxm-tone-soft);color:var(--lxm-text);font-size:12.5px;animation:lxm-fade .22s ease}
.lxm-notice-icon{flex:none;display:inline-flex;color:var(--lxm-tone);margin-top:1px}
.lxm-notice-body{min-width:0;flex:1}
.lxm-notice-title{font-weight:650;color:var(--lxm-tone);font-size:13px}
.lxm-notice-text{overflow-wrap:anywhere}
.lxm-notice-sub{margin-top:2px;color:var(--lxm-muted);font-size:12px;overflow-wrap:anywhere}
.lxm-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.lxm-chip{display:inline-flex;align-items:center;height:23px;padding:0 8px;border-radius:6px;background:color-mix(in srgb,var(--lxm-text) 6%,transparent);border:1px solid var(--lxm-border);color:var(--lxm-muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lxm-chip-more{font-family:inherit}
.lxm-steps-head{font-size:13px;font-weight:650;margin-bottom:12px}
.lxm-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
@media (max-width:720px){.lxm-steps{grid-template-columns:1fr}}
.lxm-step{padding:13px 14px;border-radius:12px;background:color-mix(in srgb,var(--lxm-brand) 4%,var(--lxm-surface-2));border:1px solid var(--lxm-border)}
.lxm-step-num{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:7px;background:linear-gradient(135deg,#2f6bff,#1d9bf0);color:#fff;font-size:11.5px;font-weight:700;margin-bottom:8px}
.lxm-step-title{font-size:13px;font-weight:650;margin-bottom:3px}
.lxm-step-desc{font-size:12px;color:var(--lxm-muted);line-height:1.55}
.lxm-step-link{display:inline-block;margin-top:7px;font-size:12px;font-weight:600;color:var(--lxm-brand);text-decoration:none}
.lxm-step-link:hover{text-decoration:underline}
.lxm-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:0 3px;font-size:11.5px;color:var(--lxm-muted)}
.lxm-footer-meta{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.lxm-footer-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;padding:1px 6px;border-radius:5px;background:color-mix(in srgb,var(--lxm-text) 6%,transparent);border:1px solid var(--lxm-border)}
.lxm-center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:34px 22px;text-align:center}
.lxm-loading-text{font-size:13px;color:var(--lxm-muted)}
.lxm-empty-title{font-size:14px;font-weight:650}
.lxm-empty-desc{font-size:12.5px;color:var(--lxm-muted);max-width:520px;overflow-wrap:anywhere}
.lxm-spinner{width:14px;height:14px;border-radius:50%;border:2px solid currentColor;border-top-color:transparent;display:inline-block;animation:lxm-spin .75s linear infinite;opacity:.9}
.lxm-btn-primary .lxm-spinner{border-color:rgba(255,255,255,.45);border-top-color:#fff}
.lxm-spinner-lg{width:22px;height:22px;border-width:2.5px;color:var(--lxm-brand)}
@keyframes lxm-spin{to{transform:rotate(360deg)}}
@keyframes lxm-pulse{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes lxm-fade{from{opacity:0;transform:translateY(-2px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.lxm-root *{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important}}
`

    function Logo({ size }) {
      return h('svg', {
        className: 'lxm-logo', width: size || 46, height: size || 46, viewBox: '0 0 64 64',
        'aria-hidden': true,
      },
      h('defs', null,
        h('linearGradient', { id: 'lxm-book-gradient', x1: '0', y1: '0', x2: '1', y2: '1' },
          h('stop', { offset: '0', stopColor: '#2f6bff' }),
          h('stop', { offset: '1', stopColor: '#16b5a5' })
        )
      ),
      h('rect', { x: 0, y: 0, width: 64, height: 64, rx: 17, fill: 'url(#lxm-book-gradient)' }),
      h('path', { d: 'M32 21c-5-4-11-5.5-17-5.5v27c6 0 12 1.5 17 5.5 5-4 11-5.5 17-5.5v-27c-6 0-12 1.5-17 5.5Z', fill: '#fff', fillOpacity: 0.96 }),
      h('path', { d: 'M32 21v27', stroke: '#2f6bff', strokeWidth: 2.4, strokeLinecap: 'round', opacity: 0.55 }),
      h('path', { d: 'M22 27.5c2.4.2 4.6 1 6.5 2.4M22 33.5c2.4.2 4.6 1 6.5 2.4M35.5 29.9c1.9-1.4 4.1-2.2 6.5-2.4M35.5 35.9c1.9-1.4 4.1-2.2 6.5-2.4', stroke: '#2f6bff', strokeWidth: 1.8, strokeLinecap: 'round', fill: 'none', opacity: 0.55 }),
      h('circle', { cx: 50, cy: 14, r: 4.2, fill: '#ffd166' }))
    }

    function CheckIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M20 6 9 17l-5-5' }))
    }

    function AlertIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M12 9v4' }),
        h('path', { d: 'M12 17h.01' }),
        h('path', { d: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' }))
    }

    function InfoIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 12, cy: 12, r: 9.2 }),
        h('path', { d: 'M12 11v5' }),
        h('path', { d: 'M12 7.5h.01' }))
    }

    function NoticeIcon({ tone }) {
      if (tone === 'success') return h(CheckIcon)
      if (tone === 'warn' || tone === 'error') return h(AlertIcon)
      return h(InfoIcon)
    }

    function toForm(config) {
      return {
        companyFrom: config && typeof config.companyFrom === 'string' ? config.companyFrom : '',
        preset: config && typeof config.preset === 'string' ? config.preset : 'knowledge',
        enabled: config ? config.enabled !== false : true,
        endpoint: config && typeof config.endpoint === 'string' ? config.endpoint : '',
      }
    }

    function sameForm(left, right) {
      return left.companyFrom.trim() === right.companyFrom.trim()
        && left.preset === right.preset
        && left.enabled === right.enabled
        && left.endpoint.trim() === right.endpoint.trim()
    }

    function validateForm(form, hasToken, tokenInput, t) {
      const companyFrom = form.companyFrom.trim()
      if (form.enabled && !companyFrom) return t('err_companyRequired')
      if (companyFrom && !COMPANY_RE.test(companyFrom)) return t('err_invalidCompany')
      if (!PRESET_META.some((item) => item.id === form.preset)) return t('err_invalidPreset')
      const endpoint = form.endpoint.trim()
      if (endpoint) {
        let parsed
        try {
          parsed = new URL(endpoint)
        } catch {
          return t('err_invalidEndpoint')
        }
        const loopback = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname === '[::1]'
        if (parsed.username || parsed.password || parsed.hash) return t('err_invalidEndpoint')
        if (parsed.protocol !== 'https:' && !(loopback && parsed.protocol === 'http:')) return t('err_invalidEndpoint')
      }
      const token = tokenInput.trim()
      if (token) {
        if (token.length > 8192 || /[\s\u0000-\u001f\u007f]/.test(token)) return t('err_invalidToken')
      } else if (form.enabled && !hasToken) {
        return t('err_tokenRequired')
      }
      return null
    }

    function deriveStatus(data) {
      if (!data) return null
      if (data.nameConflict) return { code: 'nameConflict', tone: 'error', detail: '' }
      if (!data.config || !data.config.enabled) return { code: 'disabled', tone: 'neutral', detail: '' }
      if (!data.config.companyFrom) return { code: 'unconfigured', tone: 'neutral', detail: '' }
      if (!data.token || !data.token.configured) return { code: 'noToken', tone: 'warn', detail: '' }
      if (!data.registered) return { code: 'notStarted', tone: 'error', detail: data.registrationError || '' }
      if (!data.status) return { code: 'starting', tone: 'warn', detail: '' }
      const status = data.status
      const state = typeof status === 'string' ? status : status.state
      const info = status && typeof status === 'object' ? status : {}
      if (state === 'connected') {
        return { code: 'connected', tone: 'success', tools: typeof info.toolCount === 'number' ? info.toolCount : null, detail: '' }
      }
      if (state === 'connecting') return { code: 'connecting', tone: 'warn', detail: '' }
      if (state === 'waiting-credentials') return { code: 'waitingCredentials', tone: 'warn', detail: '' }
      if (state === 'waiting-authorization') return { code: 'waitingAuthorization', tone: 'warn', detail: '' }
      if (state === 'reconnecting') return { code: 'reconnecting', tone: 'warn', detail: info.lastError || '' }
      if (state === 'failed') return { code: 'failed', tone: 'error', detail: info.message || info.lastError || '' }
      if (state === 'closed') return { code: 'closed', tone: 'neutral', detail: '' }
      if (state === 'disabled') return { code: 'disabled', tone: 'neutral', detail: '' }
      return { code: 'unknown', tone: 'neutral', detail: state ? String(state) : '' }
    }

    function formatDuration(value) {
      return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) + ' ms' : null
    }

    async function api(path, options) {
      const settings = options || {}
      const init = { method: settings.method || 'GET', credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
      if (settings.body !== undefined) {
        init.headers['content-type'] = 'application/json'
        init.body = JSON.stringify(settings.body)
      }
      let response
      try {
        response = await fetch(API + path, init)
      } catch (cause) {
        const error = new Error(cause && cause.message ? cause.message : 'Network error')
        error.network = true
        throw error
      }
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (!response.ok) {
        const error = new Error(payload && payload.message ? payload.message : 'HTTP ' + response.status)
        error.status = response.status
        error.payload = payload
        throw error
      }
      if (payload === null) {
        const error = new Error('Empty response')
        error.status = response.status
        throw error
      }
      return payload
    }

    function Panel(props) {
      const t = props.t
      const locale = props.locale
      const active = React.useSyncExternalStore(props.subscribe, props.getActive, props.getActive)
      const [state, setState] = React.useState({ loading: true, data: null, error: null })
      const [form, setForm] = React.useState(() => toForm(null))
      const [savedConfig, setSavedConfig] = React.useState(() => toForm(null))
      const [tokenInput, setTokenInput] = React.useState('')
      const [showToken, setShowToken] = React.useState(false)
      const [busy, setBusy] = React.useState(null)
      const [notice, setNotice] = React.useState(null)
      const [testResult, setTestResult] = React.useState(null)
      const [confirmRemove, setConfirmRemove] = React.useState(false)
      const initializedRef = React.useRef(false)
      const mountedRef = React.useRef(true)
      const stateRef = React.useRef(state)
      stateRef.current = state

      React.useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
        }
      }, [])

      const loadState = React.useCallback(async () => {
        try {
          const payload = await api('/state')
          if (!payload || payload.ok !== true || !payload.state) {
            throw new Error(payload && payload.message ? payload.message : 'Invalid state response')
          }
          if (!mountedRef.current) return null
          const loaded = payload.state
          setState((previous) => ({ ...previous, loading: false, data: loaded, error: null }))
          if (!initializedRef.current) {
            initializedRef.current = true
            const initial = toForm(loaded.config)
            setForm(initial)
            setSavedConfig({ ...initial })
          }
          return loaded
        } catch (error) {
          if (!mountedRef.current) return null
          const message = error && error.message ? error.message : String(error)
          setState((previous) => ({ ...previous, loading: false, error: message }))
          return null
        }
      }, [])

      React.useEffect(() => {
        let stopped = false
        const tick = async () => {
          if (stopped || document.hidden) return
          await loadState()
        }
        tick()
        const timer = setInterval(tick, 3000)
        const onVisibility = () => {
          if (!document.hidden) tick()
        }
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          stopped = true
          clearInterval(timer)
          document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [loadState])

      React.useEffect(() => {
        if (!confirmRemove) return undefined
        const timer = setTimeout(() => setConfirmRemove(false), 4000)
        return () => clearTimeout(timer)
      }, [confirmRemove])

      const data = state.data
      const tokenConfigured = Boolean(data && data.token && data.token.configured)
      const dirty = !sameForm(form, savedConfig)
      const statusInfo = deriveStatus(data)

      const errorText = (code, fallback) => {
        if (code) {
          const key = 'err_' + code
          const text = t(key)
          if (text && text !== key) return text
        }
        return fallback || t('err_generic')
      }

      const exceptionText = (error) => {
        if (error && error.payload && error.payload.errorCode) return errorText(error.payload.errorCode, error.payload.message)
        if (error && error.payload && error.payload.message) return error.payload.message
        if (error && error.status) return errorText('http', error.message)
        return t('err_generic')
      }

      const updateForm = (patch) => {
        setForm((previous) => ({ ...previous, ...patch }))
        setNotice(null)
      }

      const retryLoad = () => {
        setState((previous) => ({ ...previous, loading: true, error: null }))
        loadState()
      }

      const persistNotice = (tone, text) => {
        setNotice({ tone, text })
      }

      const handleSave = async () => {
        if (busy) return
        setTestResult(null)
        setNotice(null)
        const validation = validateForm(form, tokenConfigured, tokenInput, t)
        if (validation) {
          persistNotice('error', validation)
          return
        }
        const normalized = {
          companyFrom: form.companyFrom.trim(),
          preset: form.preset,
          enabled: form.enabled,
          endpoint: form.endpoint.trim(),
        }
        const token = tokenInput.trim()
        setBusy('save')
        try {
          const response = await api('/save', {
            method: 'POST',
            body: { ...normalized, token: token || undefined },
          })
          if (!response || response.ok !== true) {
            persistNotice('error', errorText(response && response.errorCode, response && response.message))
            return
          }
          setTokenInput('')
          setShowToken(false)
          setConfirmRemove(false)
          setForm(normalized)
          setSavedConfig({ ...normalized })
          persistNotice(response.warning ? 'warn' : 'success', response.warning ? t('noticeSaved') + ' ' + response.warning : t('noticeSaved'))
          await new Promise((resolve) => setTimeout(resolve, 800))
          await loadState()
        } catch (error) {
          persistNotice('error', exceptionText(error))
        } finally {
          if (mountedRef.current) setBusy(null)
        }
      }

      const handleTest = async () => {
        if (busy) return
        setNotice(null)
        setTestResult(null)
        setBusy('test')
        try {
          const response = await api('/test', { method: 'POST', body: {} })
          if (!response || response.ok !== true) {
            setTestResult({ tone: 'error', title: t('testFailedTitle'), text: errorText(response && response.errorCode, response && response.message) })
            return
          }
          const result = response.result || {}
          if (result.ok === false) {
            const stage = result.stage === 'connect' ? t('testStageConnect') : result.stage === 'list' ? t('testStageList') : ''
            const text = stage && result.message ? stage + ' · ' + result.message : result.message || t('testFailedGeneric')
            setTestResult({ tone: 'error', title: t('testFailedTitle'), text, durationMs: result.durationMs })
            return
          }
          setTestResult({
            tone: 'success',
            title: t('testSuccessTitle'),
            toolNames: Array.isArray(result.toolNames) ? result.toolNames : [],
            truncated: Boolean(result.truncated),
            durationMs: result.durationMs,
            serverInfo: result.serverInfo,
          })
        } catch (error) {
          setTestResult({ tone: 'error', title: t('testFailedTitle'), text: exceptionText(error) })
        } finally {
          if (mountedRef.current) setBusy(null)
        }
      }

      const handleRestart = async () => {
        if (busy) return
        setNotice(null)
        setTestResult(null)
        setBusy('restart')
        try {
          const response = await api('/restart', { method: 'POST', body: {} })
          if (!response || response.ok !== true) {
            persistNotice('error', errorText(response && response.errorCode, response && response.message))
            return
          }
          persistNotice('success', t('noticeRestarted'))
          await loadState()
        } catch (error) {
          persistNotice('error', exceptionText(error))
        } finally {
          if (mountedRef.current) setBusy(null)
        }
      }

      const handleRemoveToken = async () => {
        if (busy) return
        if (!confirmRemove) {
          setConfirmRemove(true)
          return
        }
        setConfirmRemove(false)
        setNotice(null)
        setTestResult(null)
        setBusy('remove')
        try {
          const response = await api('/token/clear', { method: 'POST', body: {} })
          if (!response || response.ok !== true) {
            persistNotice('error', errorText(response && response.errorCode, response && response.message))
            return
          }
          setTokenInput('')
          persistNotice(response.tokenConfigured ? 'warn' : 'success', response.tokenConfigured ? t('tokenClearedStill') : t('tokenCleared'))
          await loadState()
        } catch (error) {
          persistNotice('error', exceptionText(error))
        } finally {
          if (mountedRef.current) setBusy(null)
        }
      }

      const renderNotice = (tone, title, text, durationMs, extra) => {
        const duration = formatDuration(durationMs)
        return h('div', { className: 'lxm-notice lxm-tone-' + tone, role: tone === 'error' ? 'alert' : 'status' },
          h('span', { className: 'lxm-notice-icon' }, h(NoticeIcon, { tone })),
          h('div', { className: 'lxm-notice-body' },
            title ? h('div', { className: 'lxm-notice-title' }, title) : null,
            text ? h('div', { className: 'lxm-notice-text' }, text) : null,
            duration && tone === 'error' ? h('div', { className: 'lxm-notice-sub' }, duration) : null,
            extra || null
          )
        )
      }

      const renderTestResult = () => {
        if (!testResult) return null
        if (testResult.tone === 'error') return renderNotice('error', testResult.title, testResult.text, testResult.durationMs)
        const names = testResult.toolNames
        const parts = []
        if (names.length > 0) {
          parts.push(t('toolsAvailable') + ' ' + names.length)
          if (testResult.truncated) parts.push(t('testTruncated'))
        } else {
          parts.push(t('testSuccessNoTools'))
        }
        const duration = formatDuration(testResult.durationMs)
        if (duration) parts.push(duration)
        if (testResult.serverInfo && testResult.serverInfo.name) {
          parts.push(testResult.serverInfo.name + (testResult.serverInfo.version ? ' ' + testResult.serverInfo.version : ''))
        }
        const preview = names.slice(0, 12)
        const extra = preview.length > 0
          ? h('div', { className: 'lxm-chips' },
            preview.map((name, index) => h('span', { className: 'lxm-chip', key: name + '-' + index }, String(name))),
            names.length > preview.length ? h('span', { className: 'lxm-chip lxm-chip-more' }, '+' + (names.length - preview.length)) : null
          )
          : null
        return renderNotice('success', testResult.title, parts.join(' · '), null, extra)
      }

      const renderStatusDetail = () => {
        if (!statusInfo) return ''
        const hint = t('hint_' + statusInfo.code)
        if (statusInfo.code === 'connected') {
          return hint + (statusInfo.tools !== null ? ' · ' + t('toolsAvailable') + ' ' + statusInfo.tools : '')
        }
        if (statusInfo.detail) return hint + ' — ' + statusInfo.detail
        return hint
      }

      const renderHero = () => h('div', { className: 'lxm-hero' },
        h('div', { className: 'lxm-hero-main' },
          h(Logo, { size: 46 }),
          h('div', { className: 'lxm-hero-text' },
            h('div', { className: 'lxm-title' }, t('title')),
            h('div', { className: 'lxm-subtitle' }, t('subtitle'))
          )
        ),
        statusInfo ? h('span', { className: 'lxm-pill lxm-tone-' + statusInfo.tone, role: 'status' },
          h('span', { className: 'lxm-dot' }),
          t('status_' + statusInfo.code)
        ) : null
      )

      const rootProps = { className: 'lxm-root', lang: active }

      if (state.loading && !data) {
        return h('div', rootProps,
          h('style', null, CSS),
          renderHero(),
          h('div', { className: 'lxm-card lxm-center', role: 'status' },
            h('span', { className: 'lxm-spinner lxm-spinner-lg' }),
            h('div', { className: 'lxm-loading-text' }, t('loading'))
          )
        )
      }

      if (!data) {
        return h('div', rootProps,
          h('style', null, CSS),
          renderHero(),
          h('div', { className: 'lxm-card lxm-center', role: 'alert' },
            h('div', { className: 'lxm-empty-title' }, t('loadFailed')),
            state.error ? h('div', { className: 'lxm-empty-desc' }, state.error) : null,
            h('button', { type: 'button', className: 'lxm-btn lxm-btn-primary', onClick: retryLoad }, t('retryBtn'))
          )
        )
      }

      const selectedPreset = PRESET_META.find((item) => item.id === form.preset) || PRESET_META[0]
      const testDisabled = Boolean(busy) || dirty || !data.registered || !form.enabled
      const canSave = !busy && (dirty || tokenInput.trim().length > 0)
      let testHint = null
      if (dirty) testHint = t('dirtyHint')
      else if (!data.registered && form.enabled && form.companyFrom.trim() && !data.nameConflict) testHint = t('saveFirstForTest')

      return h('div', rootProps,
        h('style', null, CSS),
        renderHero(),
        state.error ? renderNotice('warn', null, t('noticeConnectionLost')) : null,
        statusInfo ? h('div', { className: 'lxm-statusbar lxm-tone-' + statusInfo.tone, role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'lxm-statusbar-dot' }),
          h('div', null,
            h('div', { className: 'lxm-statusbar-title' }, t('status_' + statusInfo.code)),
            h('div', { className: 'lxm-statusbar-desc' }, renderStatusDetail())
          )
        ) : null,
        notice ? renderNotice(notice.tone, null, notice.text) : null,
        renderTestResult(),
        h('section', { className: 'lxm-card' },
          h('div', { className: 'lxm-section-head' },
            h('div', { className: 'lxm-section-title' }, t('configTitle')),
            h('div', { className: 'lxm-section-desc' }, t('configSubtitle'))
          ),
          h('div', { className: 'lxm-grid' },
            h('div', { className: 'lxm-field' },
              h('label', { className: 'lxm-field-label', htmlFor: 'lxm-company' }, t('companyLabel')),
              h('input', {
                id: 'lxm-company', className: 'lxm-input', type: 'text', value: form.companyFrom,
                placeholder: t('companyPlaceholder'), autoComplete: 'off', spellCheck: false,
                onChange: (event) => updateForm({ companyFrom: event.target.value }),
              }),
              h('div', { className: 'lxm-help' }, t('companyHelp'))
            ),
            h('div', { className: 'lxm-field' },
              h('label', { className: 'lxm-field-label', htmlFor: 'lxm-preset' }, t('presetLabel')),
              h('div', { className: 'lxm-select-wrap' },
                h('select', {
                  id: 'lxm-preset', className: 'lxm-input lxm-select', value: form.preset,
                  onChange: (event) => updateForm({ preset: event.target.value }),
                }, PRESET_META.map((item) => h('option', { value: item.id, key: item.id }, t(item.label))))
              ),
              h('div', { className: 'lxm-help' }, t(selectedPreset.desc))
            )
          ),
          h('div', { className: 'lxm-toggle-row' },
            h('div', null,
              h('div', { className: 'lxm-field-label' }, t('enabledLabel')),
              h('div', { className: 'lxm-help' }, t('enabledHelp'))
            ),
            h('label', { className: 'lxm-switch' },
              h('input', {
                type: 'checkbox', role: 'switch', checked: form.enabled, 'aria-label': t('enabledLabel'),
                onChange: (event) => updateForm({ enabled: event.target.checked }),
              }),
              h('span', { className: 'lxm-switch-track' })
            )
          ),
          h('details', { className: 'lxm-details' },
            h('summary', null, t('advancedLabel')),
            h('div', { className: 'lxm-details-body' },
              h('div', { className: 'lxm-field' },
                h('label', { className: 'lxm-field-label', htmlFor: 'lxm-endpoint' }, t('endpointLabel')),
                h('input', {
                  id: 'lxm-endpoint', className: 'lxm-input', type: 'url', value: form.endpoint,
                  placeholder: t('endpointPlaceholder'), autoComplete: 'off', spellCheck: false,
                  onChange: (event) => updateForm({ endpoint: event.target.value }),
                }),
                h('div', { className: 'lxm-help' }, t('endpointHelp'))
              )
            )
          )
        ),
        h('section', { className: 'lxm-card' },
          h('div', { className: 'lxm-section-head lxm-section-head-row' },
            h('div', null,
              h('div', { className: 'lxm-section-title' }, t('tokenTitle')),
              h('div', { className: 'lxm-section-desc' }, t('tokenSubtitle'))
            ),
            h('span', { className: 'lxm-badge lxm-tone-' + (tokenConfigured ? 'success' : 'neutral') }, t(tokenConfigured ? 'tokenConfigured' : 'tokenNotConfigured'))
          ),
          h('div', { className: 'lxm-field' },
            h('label', { className: 'lxm-field-label', htmlFor: 'lxm-token' }, t('tokenLabel')),
            h('div', { className: 'lxm-token-row' },
              h('div', { className: 'lxm-token-input-wrap' },
                h('input', {
                  id: 'lxm-token', className: 'lxm-input lxm-token-input', type: showToken ? 'text' : 'password',
                  value: tokenInput, placeholder: t(tokenConfigured ? 'tokenPlaceholderConfigured' : 'tokenPlaceholder'),
                  autoComplete: 'off', spellCheck: false,
                  onChange: (event) => {
                    setTokenInput(event.target.value)
                    setNotice(null)
                  },
                }),
                h('button', {
                  type: 'button', className: 'lxm-token-toggle',
                  'aria-label': t(showToken ? 'tokenHide' : 'tokenShow'),
                  onClick: () => setShowToken((value) => !value),
                }, t(showToken ? 'tokenHide' : 'tokenShow'))
              ),
              tokenConfigured ? h('button', {
                type: 'button',
                className: 'lxm-btn lxm-btn-danger-ghost' + (confirmRemove ? ' lxm-btn-confirming' : ''),
                disabled: Boolean(busy),
                onClick: handleRemoveToken,
              }, t(confirmRemove ? 'tokenConfirmRemove' : 'tokenRemove')) : null
            ),
            h('div', { className: 'lxm-help' }, t('tokenNote')),
            tokenConfigured ? h('div', { className: 'lxm-help lxm-keep' }, t('tokenKeepHint')) : null
          )
        ),
        h('div', { className: 'lxm-actions' },
          h('button', {
            type: 'button', className: 'lxm-btn lxm-btn-primary', disabled: !canSave, onClick: handleSave,
          }, busy === 'save' ? h('span', { className: 'lxm-spinner' }) : null, t(busy === 'save' ? 'savingBtn' : 'saveBtn')),
          h('button', {
            type: 'button', className: 'lxm-btn', disabled: testDisabled, onClick: handleTest,
            title: testDisabled ? testHint || undefined : undefined,
          }, busy === 'test' ? h('span', { className: 'lxm-spinner' }) : null, t(busy === 'test' ? 'testingBtn' : 'testBtn')),
          data.registered ? h('button', {
            type: 'button', className: 'lxm-btn lxm-btn-ghost', disabled: Boolean(busy), onClick: handleRestart,
          }, busy === 'restart' ? h('span', { className: 'lxm-spinner' }) : null, t(busy === 'restart' ? 'restartingBtn' : 'restartBtn')) : null
        ),
        testHint ? h('div', { className: 'lxm-inline-hint' }, testHint) : null,
        h('section', { className: 'lxm-card' },
          h('div', { className: 'lxm-steps-head' }, t('stepTitle')),
          h('div', { className: 'lxm-steps' },
            h('div', { className: 'lxm-step' },
              h('div', { className: 'lxm-step-num' }, '1'),
              h('div', { className: 'lxm-step-title' }, t('step1Title')),
              h('div', { className: 'lxm-step-desc' }, t('step1Desc')),
              h('a', { className: 'lxm-step-link', href: 'https://lexiangla.com/mcp', target: '_blank', rel: 'noreferrer noopener' }, t('step1Link') + ' ↗')
            ),
            h('div', { className: 'lxm-step' },
              h('div', { className: 'lxm-step-num' }, '2'),
              h('div', { className: 'lxm-step-title' }, t('step2Title')),
              h('div', { className: 'lxm-step-desc' }, t('step2Desc'))
            ),
            h('div', { className: 'lxm-step' },
              h('div', { className: 'lxm-step-num' }, '3'),
              h('div', { className: 'lxm-step-title' }, t('step3Title')),
              h('div', { className: 'lxm-step-desc' }, t('step3Desc'))
            )
          )
        ),
        h('div', { className: 'lxm-footer' },
          h('span', null, t('footerNote')),
          h('span', { className: 'lxm-footer-meta' },
            h('span', null, t('footerServer')),
            h('code', { className: 'lxm-footer-code' }, 'lexiang'),
            h('span', { className: 'lxm-footer-code' }, 'v' + (data.version || '0.1.0'))
          )
        )
      )
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-lexiang-mcp: locale')
      const t = ctx.locale.bind(NS)
      const subscribe = (listener) => ctx.locale.subscribe(listener)
      const getActive = () => ctx.locale.getSnapshot().active
      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: PLUGIN_ID,
        locale: NS,
      }, (ownerProps = {}) => (ownerProps.view === 'summary' ? null : h(Panel, { t, locale: ctx.locale, subscribe, getActive }))))
    }

    return { inject: ['slots', 'locale'], apply }
  },
})
