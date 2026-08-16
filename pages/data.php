<?
$DATA=[
  // ===== 品牌（Logo / 头部导航）=====
  'brand' => [
    'name'    => '佳蓝造物',
    'slogan'  => '每天一个原创开源小工具',
    'logo'    => 'JL',
    'logoIcon'=> 'fa-wand-magic-sparkles',
  ],
  // ===== 工具信息 =====
  'tool' => [
    'name'   => '佳蓝 AI 漫剧',
    'icon'   => 'fa-clapperboard',
    'slogan' => '输入主题，一键生成 AI 漫剧短视频',
    'desc'   => '根据你的主题自动生成对话剧本并逐句配音，最终合成一部可播放的漫剧短片。',
    'badge'  => '',
],
  // ===== 头部导航 =====
  'nav' => [
    ['key'=>'work',    'label'=>'工作台', 'icon'=>'fa-wand-magic-sparkles'],
    ['key'=>'preview', 'label'=>'效果演示','icon'=>'fa-eye'],
    ['key'=>'history', 'label'=>'历史记录','icon'=>'fa-clock-rotate-left'],
    ['key'=>'settings','label'=>'设置',   'icon'=>'fa-sliders'],
  ],
  // ===== 工作台表单（json 驱动）=====
  'form' => [
    'title'      => '生成 AI 漫剧',
    'button'     => '立即生成',
    'resultNote' => '提交后自动生成剧本 → 逐句配音 → 合成作品，并跳转到播放器页面进行录制。',
    'fields' => [
      ['name'=>'template','label'=>'模板','type'=>'select','options'=>['系统默认'],'default'=>'系统默认','desc'=>'通过插件可下载更多模板（场景与美术资源）；当前仅系统默认'],
      ['name'=>'semantic','label'=>'剧情描述（可留空）','type'=>'textarea','required'=>false,'placeholder'=>'如：门派推出功德贷，行侠仗义也能分期还；留空则由系统盲盒自动生成'],
    ],
  ],
  // ===== 效果演示（开源版由播放器 play.php 提供，无需内置演示数据）=====
  'demos' => [],
  // ===== 历史记录（初始占位，实际列表由 work_list 实时返回）=====
  'history' => [
    ['time'=>'2026-08-16 11:02','title'=>'门派推出功德贷','status'=>'已完成','meta'=>'漫剧 · 10 句'],
    ['time'=>'2026-08-16 10:30','title'=>'AI 炼丹师下岗危机','status'=>'已完成','meta'=>'漫剧 · 12 句'],
  ],
  // ===== 设置（json 驱动，本机保存）=====
  'settings' => [
    // ===== AI 通道（二选一）=====
    ['key'=>'ai_provider','label'=>'AI 通道','type'=>'select','options'=>['jialan'=>'佳蓝官方','openai'=>'OpenAI'],'default'=>'openai'],
    ['key'=>'jialan_api_key','label'=>'佳蓝官方 API Key','type'=>'password','default'=>'','provider'=>'jialan'],
    ['key'=>'openai_base_url','label'=>'服务地址','type'=>'text','default'=>'https://api.deepseek.com/v1','provider'=>'openai','desc'=>'可填写中转 / 国内服务地址'],
    ['key'=>'openai_api_key','label'=>'API Key','type'=>'password','default'=>'','provider'=>'openai','desc'=>'AI 通道选 OpenAI 时使用；留空则使用内置示例剧本'],
    ['key'=>'openai_model','label'=>'模型','type'=>'text','default'=>'deepseek-v4-flash','provider'=>'openai','desc'=>'AI 通道选 OpenAI 时的模型名称'],
    // ===== 配音 =====
    ['key'=>'tts_voice','label'=>'旁白/默认音色','type'=>'select','options'=>[],'default'=>'zh-CN-XiaoxiaoNeural','voice'=>'all','desc'=>'无角色（旁白）或未匹配角色时使用'],
    ['key'=>'tts_voice_male','label'=>'男角色音色','type'=>'select','options'=>[],'default'=>'zh-CN-YunjianNeural','voice'=>'male','desc'=>'自动匹配男角色（老板/屠夫/百晓生/扫地僧）'],
    ['key'=>'tts_voice_female','label'=>'女角色音色','type'=>'select','options'=>[],'default'=>'zh-CN-XiaoxiaoNeural','voice'=>'female','desc'=>'自动匹配女角色（小师妹/老板娘/吃瓜圣女）'],
    ['key'=>'tts_rate','label'=>'语速','type'=>'text','default'=>'+0%','desc'=>'如 +0% / -10% / +20%'],
    ['key'=>'tts_pitch','label'=>'音调','type'=>'text','default'=>'+0Hz','desc'=>'如 +0Hz / +2Hz / -2Hz'],
    ['key'=>'tts_volume','label'=>'音量','type'=>'text','default'=>'+0%','desc'=>'如 +0% / +10%'],
    // ===== 体验 =====
    ['key'=>'stream_output','label'=>'流式输出','type'=>'select','options'=>['开启','关闭'],'default'=>'开启','desc'=>'开启后剧本逐字实时显示、配音逐句反馈进度，避免长时间无反馈'],
    ['key'=>'autoFill','label'=>'自动填充上次参数','type'=>'select','options'=>['开启','关闭'],'default'=>'开启'],
],
// ===== 关于 =====
  'about' => [
    'feats' => ['输入主题一键生成漫剧剧本','7 大角色 × 情绪枚举驱动动画运镜','自动匹配男女音色 AI 配音','音画卡点成片，可直接发布'],
    'links' => [
      ['label'=>'在线体验','icon'=>'fa-globe','url'=>'https://factory.onez.cn'],
      ['label'=>'开源仓库','icon'=>'fa-brands fa-github','url'=>'https://github.com/onezcn/aifenjing-2105'],
    ],
    'copyright' => '© 2026 沧州佳蓝网络科技有限公司',
    'site' => 'https://factory.onez.cn',
    'contact' => [
      ['label'=>'官网','icon'=>'fa-globe','value'=>'factory.onez.cn','url'=>'https://factory.onez.cn'],
      ['label'=>'微信公众号','icon'=>'fa-brands fa-weixin','value'=>'佳蓝造物'],
      ['label'=>'邮箱','icon'=>'fa-envelope','value'=>'app@onez.cn','url'=>'mailto:app@onez.cn'],
    ],
  ],
  // ===== 插件（部署包内嵌；plugin_enabled 控制「插件」菜单显示，功能始终存在）=====
  'plugin_enabled' => false, // 开源版默认关闭插件菜单（插件机制保留，可在本地自行启用）
  'pluginToolId' => 'aifenjing', // 工具标识：本地插件按此目录隔离
  'pluginApi' => '', // 官方插件市场 API（留空则不连接任何外部服务，仅本地/内置插件）
  'pluginZip' => '', // 官方插件压缩包地址（留空则不下载外部插件）
  'plugins_lib' => [
    ['id'=>'llm-prompt-pack','name'=>'通用生成提示词包','version'=>'1.0.0','type'=>'LLM 技能','icon'=>'fa-wand-magic-sparkles','desc'=>'面向生成器的统一 LLM 系统提示词（结构约束 + 质量红线）。','tags'=>['LLM','提示词']],
  ],
];
return $DATA;
