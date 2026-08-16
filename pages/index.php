<?php

define('ONEZ_MYPATH',dirname(dirname(__FILE__)));
$mypath=(isset($mypath)&&$mypath)?$mypath:dirname(__FILE__);
$item=(isset($item)&&is_array($item))?$item:[];
$G=(isset($G)&&is_array($G))?$G:[];
$G['title']=(isset($item['title'])&&$item['title'])?$item['title']:'佳蓝 AI 漫剧';
function plugins(){
  $plugins=[];
  foreach(glob(ONEZ_MYPATH.'/plugins/*/plugin.php')?:[] as $v){
    $token=basename(dirname($v));
    $plugin=include($v);
    $plugin['path']=dirname($v);
    $plugin['setting']=json_decode(onez()->read($plugin['path'].'/setting.json'),1)?:[];
    $plugins[$token]=$plugin;
  }
  return $plugins;
}
include(ONEZ_MYPATH.'/init.php');

$DATA=include($mypath.'/data.php')?:[];
$__plugDir = $mypath . '/plugins';
$DATA['plugin_enabled']=true;

!$DATA['tool']['name'] && $DATA['tool']['name']=$item['title'];
!$DATA['tool']['icon'] && $DATA['tool']['icon']=$item['icon']?:'fa-chart-line';
!$DATA['tool']['slogan'] && $DATA['tool']['slogan']=$item['slogan'];
!$DATA['tool']['desc'] && $DATA['tool']['desc']=$item['summary'];
!$DATA['tool']['badge'] && $DATA['tool']['badge']=$item['badge'];
$DATA['nav']=[
  ['key'=>'work',    'label'=>'工作台', 'icon'=>'fa-wand-magic-sparkles'],
  ['key'=>'preview', 'label'=>'效果演示','icon'=>'fa-eye'],
  ['key'=>'history', 'label'=>'历史记录','icon'=>'fa-clock-rotate-left'],
  ['key'=>'settings','label'=>'设置',   'icon'=>'fa-sliders'],
];
if(!empty($DATA['plugin_enabled'])){ $DATA['nav'][] = ['key'=>'plugins','label'=>'插件','icon'=>'fa-puzzle-piece']; }
$DATA['nav'][] = ['key'=>'about','label'=>'关于','icon'=>'fa-circle-info'];

// !$DATA['about']['feats'] && $DATA['about']['feats']=['数据接入：JSON / API / 日志','映射规则可配置（阈值/颜色/事件）','2D/2.5D 轻量跨端渲染','可嵌入网页 / 截图录屏 / 开源部署'];
!$DATA['about']['links'] && $DATA['about']['links']=[
  ['label'=>'在线体验','icon'=>'fa-globe','url'=>'https://factory.onez.cn/page.php?path=%2Fmarket%2Ftool&id='.$item['id']],
  ['label'=>'开源仓库','icon'=>'fa-brands fa-github','url'=>'https://github.com/onezcn/onez-'.$item['token']],
];
$DATA['about']['copyright']='© 2026 沧州佳蓝网络科技有限公司';
$DATA['about']['site']='https://factory.onez.cn';
$DATA['about']['contact']=[
  ['label'=>'官网','icon'=>'fa-globe','value'=>'factory.onez.cn','url'=>'https://factory.onez.cn'],
  ['label'=>'微信公众号','icon'=>'fa-brands fa-weixin','value'=>'佳蓝AI'],
  ['label'=>'邮箱','icon'=>'fa-envelope','value'=>'www@onez.cn','url'=>'mailto:www@onez.cn'],
];

$__initTab = isset($_GET['tab']) ? preg_replace('/[^a-z]/','',$_GET['tab']) : '';
$__plugBody = json_decode(file_get_contents('php://input'), true) ?: [];
$__plugAct = $__plugBody['action'] ?? $_POST['action'] ?? $_GET['action'] ?? '';
function jl_plug_list($dir){
  $out=array();
  foreach(glob($dir.'/*/plugin.json') as $f){
    $d=json_decode(@file_get_contents($f),true);
    if(!$d) continue;
    $d['id']=basename(dirname($f));
    $sf=dirname($f).'/settings.json';
    $settings=is_file($sf)?(json_decode(@file_get_contents($sf),true)?:array()):array();
    $d['enabled']=array_key_exists('enabled',$settings)?!!$settings['enabled']:true;
    $d['settings']=$settings;
    $out[]=$d;
  }
  return $out;
}
function jl_plug_rmdir($dir){
  if(!is_dir($dir)) return;
  foreach(scandir($dir) as $it){
    if($it==='.'||$it==='..') continue;
    $pp=$dir.'/'.$it;
    is_dir($pp)?jl_plug_rmdir($pp):@unlink($pp);
  }
  @rmdir($dir);
}
if($__plugAct==='plugins_list'){ onez()->output(['success'=>true,'list'=>jl_plug_list($__plugDir)]); }
if($__plugAct==='plugins_install'){
  $zip=@file_get_contents($DATA['pluginZip']);
  if($zip===false){ onez()->output(['success'=>false,'error'=>'插件库下载失败，请检查网络']); }
  $tmp=tempnam(sys_get_temp_dir(),'plug').'.zip';
  file_put_contents($tmp,$zip);
  $za=new ZipArchive();
  if($za->open($tmp)!==true){ @unlink($tmp); onez()->output(['success'=>false,'error'=>'插件包无法打开']); }
  $za->extractTo(__DIR__);
  $za->close();
  @unlink($tmp);
  onez()->output(['success'=>true,'list'=>jl_plug_list($__plugDir),'message'=>'插件库已更新']);
}
if($__plugAct==='plugins_uninstall'){
  $id=preg_replace('/[^a-z0-9\-_]/i','',(string)($__plugBody['id']??$_GET['id']??''));
  $dir=$__plugDir.'/'.$id;
  if($id===''||!is_dir($dir)){ onez()->output(['success'=>false,'error'=>'插件不存在']); }
  jl_plug_rmdir($dir);
  onez()->output(['success'=>true,'list'=>jl_plug_list($__plugDir),'message'=>'已卸载']);
}
if($__plugAct==='plugins_settings'){
  $id=preg_replace('/[^a-z0-9\-_]/i','',(string)($__plugBody['id']??$_GET['id']??''));
  $sf=$__plugDir.'/'.$id.'/settings.json';
  $settings=is_file($sf)?(json_decode(@file_get_contents($sf),true)?:array()):array();
  onez()->output(['success'=>true,'settings'=>$settings]);
}
if($__plugAct==='plugins_settings_save'){
  $id=preg_replace('/[^a-z0-9\-_]/i','',(string)($__plugBody['id']??''));
  $dir=$__plugDir.'/'.$id;
  if(!is_dir($dir)){ onez()->output(['success'=>false,'error'=>'插件不存在']); }
  $settings=isset($__plugBody['settings'])&&is_array($__plugBody['settings'])?$__plugBody['settings']:array();
  file_put_contents($dir.'/settings.json', json_encode($settings,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT));
  onez()->output(['success'=>true,'list'=>jl_plug_list($__plugDir),'message'=>'设置已保存']);
}

// ===== 工作台：创建作品（文件存储 data/works/{id}.json，方案B）=====
if($__plugAct==='work_create'){
  $data=isset($__plugBody['data'])&&is_array($__plugBody['data'])?$__plugBody['data']:[];
  $__vals=array_values($data);
  $__title=isset($data['title'])&&$data['title']!==''?$data['title']:(isset($data['semantic'])&&$data['semantic']!==''?$data['semantic']:'盲盒漫剧');
  $__summary=isset($data['semantic'])&&$data['semantic']!==''?$data['semantic']:$__title;
  $__settings=onez_settings_read();
  $id=onez_work_newid();
  $rec=[
    'id'=>$id,
    'status'=>'wait',
    'step'=>'',
    'title'=>$__title,
    'summary'=>$__summary,
    'params'=>$data,
    'tts_config'=>[
      'voice'=>trim((string)($__settings['tts_voice']??''))?:'zh-CN-XiaoxiaoNeural',
      'rate'=>trim((string)($__settings['tts_rate']??''))?:'+0%',
      'pitch'=>trim((string)($__settings['tts_pitch']??''))?:'+0Hz',
      'volume'=>trim((string)($__settings['tts_volume']??''))?:'+0%',
    ],
    'timelines'=>null,
    'info'=>null,
    'work'=>null,
    'video'=>null,
    'meta'=>[
      'lines'=>0,
      'duration_sec'=>0,
      'video'=>null,
      'cover'=>null,
      'video_size'=>0,
    ],
    'created_at'=>date('Y-m-d H:i:s'),
    'updatetime'=>date('Y-m-d H:i:s'),
  ];
  onez_work_write($id,$rec);
  onez()->output(['success'=>true,'id'=>$id,'status'=>'wait']);
}
// ===== 作品状态查询（文件存储，返回 JSON；不再模拟状态流转）=====
if($__plugAct==='work_status'){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($__plugBody['work_id']??$_GET['work_id']??''));
  $rec=$id!==''?onez_work_read($id):null;
  if(!$rec){ onez()->output(['success'=>false,'error'=>'作品不存在']); }
  onez()->output(['success'=>true,'id'=>$rec['id'],'status'=>$rec['status']??'wait','step'=>$rec['step']??'','title'=>$rec['title']??'']);
}
// ===== 删除作品（data/works/{id}.json + static/tts/{id}/）=====
if($__plugAct==='work_delete'){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($__plugBody['work_id']??$_POST['work_id']??''));
  if($id===''){ onez()->output(['success'=>false,'error'=>'参数错误']); }
  $rec=onez_work_read($id);
  if(!$rec){ onez()->output(['success'=>false,'error'=>'记录不存在']); }
  onez_work_delete($id);
  onez()->output(['success'=>true]);
}
// ===== 设置：保存到 data/settings.json（openai / tts 等）=====
if($__plugAct==='settings_save'){
  $s=isset($__plugBody['settings'])&&is_array($__plugBody['settings'])?$__plugBody['settings']:[];
  onez_settings_write($s);
  onez()->output(['success'=>true]);
}
if($__plugAct==='settings_get'){
  onez()->output(['success'=>true,'settings'=>onez_settings_read()]);
}
if($__plugAct==='work_list'){
  onez()->output(['success'=>true,'html'=>onez_history_html(onez_work_list())]);
}

// ===== 效果演示：独立 HTML 直接加载（iframe 方式）；data.php 配置 demoHtml 则用之，否则内置可视化演示页 =====
if(isset($_GET['view']) && $_GET['view']==='demo'){
  $__demoHtml=(isset($DATA['demoHtml'])&&is_string($DATA['demoHtml']))?$DATA['demoHtml']:'';
  if($__demoHtml!==''){ echo $__demoHtml; exit; }
  header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>效果演示 · 数据可视化</title>
<style>
  body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:linear-gradient(160deg,#0b1220,#10233b);color:#e6edf3;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;}
  .board{width:100%;max-width:760px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:24px;box-sizing:border-box;}
  .head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;flex-wrap:wrap;}
  .head h1{font-size:17px;margin:0;font-weight:700;}
  .head .tag{font-size:12px;color:#9db4d0;border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:3px 10px;}
  .scene{height:180px;border-radius:14px;background:radial-gradient(circle at 50% 120%,#2f6f66,#122a3a);position:relative;overflow:hidden;margin-bottom:16px;}
  .sun{position:absolute;top:22px;left:38px;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle,#ffe08a,#f5a623);box-shadow:0 0 30px rgba(255,200,80,.7);}
  .cloud{position:absolute;top:42px;left:55%;width:130px;height:34px;background:rgba(255,255,255,.28);border-radius:999px;animation:drift 16s linear infinite;}
  .crowd{position:absolute;bottom:14px;left:0;width:100%;height:36px;}
  .crowd i{position:absolute;bottom:0;width:8px;height:22px;border-radius:6px;background:rgba(255,255,255,.5);animation:up 3.2s ease-in-out infinite;}
  .hud{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
  .hud div{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;text-align:center;}
  .hud b{display:block;font-size:20px;margin-top:4px;color:#7ee7c6;}
  .hud span{font-size:11px;color:#9db4d0;}
  @keyframes drift{from{transform:translateX(-20px);}to{transform:translateX(90px);}}
  @keyframes up{0%,100%{transform:translateY(0);opacity:.4;}50%{transform:translateY(-6px);opacity:.9;}}
</style>
</head>
<body>
  <div class="board">
    <div class="head">
      <h1>高负载 = 雷暴 · 用户激增 = 人流涌现</h1>
      <span class="tag">演示效果 · 模拟数据驱动</span>
    </div>
    <div class="scene">
      <div class="sun"></div>
      <div class="cloud"></div>
      <div class="crowd"></div>
    </div>
    <div class="hud">
      <div><span>CPU</span><b id="hCpu">--</b></div>
      <div><span>在线</span><b id="hOn">--</b></div>
      <div><span>订单</span><b id="hOd">--</b></div>
      <div><span>延迟</span><b id="hLa">--</b></div>
    </div>
  </div>
<script>
(function(){
  function rnd(a,b){return Math.round(a+Math.random()*(b-a));}
  function tick(){
    document.getElementById('hCpu').textContent=rnd(20,95)+'%';
    document.getElementById('hOn').textContent=rnd(300,4000);
    document.getElementById('hOd').textContent=rnd(10,160);
    document.getElementById('hLa').textContent=rnd(60,800)+'ms';
  }
  tick(); setInterval(tick,2200);
})();
</script>
</body>
</html>
<?php
  exit;
}

// 历史记录：文件存储（data/works/*.json，按创建时间倒序）
$__works=onez_work_list();
$__header=dirname(__FILE__).'/_header.php';
if(file_exists($__header)){ include($__header); }
?>
<!-- <div class="w-full max-w-6xl mx-auto px-6 py-6"> -->
<div>
  <!-- ===== 头部：Logo + 品牌 + 导航 ===== -->
  <header class="flex items-center justify-between flex-wrap gap-4 pb-5 border-gc-dark">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-2xl bg-gc-cyan text-white flex items-center justify-center text-base font-black tracking-wide border-3 border-gc-dark shadow-gc-btn shrink-0"><i class="fa-solid <?= htmlspecialchars($DATA['tool']['icon']) ?>"></i></div>
      <div class="leading-tight">
        <div class="flex items-center gap-2">
          <span class="font-black text-gc-dark text-lg"><?= htmlspecialchars($DATA['tool']['name']) ?></span>
          <?if($DATA['tool']['badge']){?>
          <span class="bg-gc-yellow text-gc-dark font-bold text-xs border-2 border-gc-dark rounded-full px-2.5 py-0.5 leading-none"><?= htmlspecialchars($DATA['tool']['badge']) ?></span>
          <?}?>
        </div>
        <div class="text-xs font-bold text-gc-dark/50 mt-1"><?= htmlspecialchars($DATA['tool']['slogan']) ?></div>
      </div>
    </div>
    <nav class="flex flex-wrap gap-2" id="jlNav">
      <?php foreach($DATA['nav'] as $i=>$nv){ $on=$i===0?'bg-gc-cyan text-white':'bg-white text-gc-dark hover:bg-gc-yellow/40'; ?>
      <button data-tab="<?= htmlspecialchars($nv['key']) ?>" class="jl-tab font-bold text-sm border-3 border-gc-dark rounded-2xl py-2 px-4 shadow-gc-btn transition-all active:translate-y-1 active:translate-x-1 active:shadow-none <?= $on ?>"><i class="fa-solid <?= htmlspecialchars($nv['icon']) ?> mr-1"></i><?= htmlspecialchars($nv['label']) ?></button>
      <?php } ?>
    </nav>
  </header>

  <!-- ===== 工作台（默认）===== -->
  <section id="jl-work" class="jl-pane">
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6 mb-6">
      <h3 class="text-xl font-black text-gc-dark mb-1"><i class="fa-solid fa-wand-magic-sparkles mr-2 text-gc-cyan"></i><?= htmlspecialchars($DATA['form']['title']) ?></h3>
      <p class="text-xs font-bold text-gc-dark/50 mb-4"><?=$DATA['form']['resultNote']?></p>
      <form id="jlForm" class="space-y-3">
        <?php foreach($DATA['form']['fields']?:[] as $fd){ ?>
        <div>
          <label class="block text-xs font-bold text-gc-dark/70 mb-1"><?= htmlspecialchars($fd['label']) ?><?= !empty($fd['required'])?'<span class="text-gc-hot">*</span>':'' ?></label>
          <?php if(($fd['type']??'')==='textarea'){ ?>
          <textarea name="<?= htmlspecialchars($fd['name']) ?>" placeholder="<?= htmlspecialchars($fd['placeholder']??'') ?>" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2.5 px-4 text-sm text-gc-dark font-medium placeholder:text-gc-dark/40 focus:outline-none" rows="3"></textarea>
          <?php }elseif(($fd['type']??'')==='select'){ ?>
          <select name="<?= htmlspecialchars($fd['name']) ?>" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2.5 px-4 text-sm text-gc-dark font-medium focus:outline-none">
            <?php foreach($fd['options'] as $k=>$v){ ?><option value="<?= htmlspecialchars($k) ?>" <?= (($fd['default']??'')===$k)?'selected':'' ?>><?= htmlspecialchars($v) ?></option><?php } ?>
          </select>
          <?php }else{ ?>
          <input type="text" name="<?= htmlspecialchars($fd['name']) ?>" placeholder="<?= htmlspecialchars($fd['placeholder']??'') ?>" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2.5 px-4 text-sm text-gc-dark font-medium placeholder:text-gc-dark/40 focus:outline-none" />
          <?php } ?>
          <?php if(!empty($fd['desc'])){ ?><p class="text-xs font-bold text-gc-dark/40 mt-1"><?= htmlspecialchars($fd['desc']) ?></p><?php } ?>
        </div>
        <?php } ?>
        <button type="submit" class="w-full !text-sm !py-2.5"><?= htmlspecialchars($DATA['form']['button']) ?></button>
      </form>
    </div>
  </section>

  <!-- ===== 效果演示（查看页面：工作台提交生成 与 历史记录点击共用）===== -->
  <section id="jl-preview" class="jl-pane hidden">
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6">
      <h3 class="text-xl font-black text-gc-dark mb-4"><i class="fa-solid fa-eye mr-2 text-gc-cyan"></i>效果演示</h3>
      <div id="jlWorkStatus" class="hidden flex items-center gap-3 border-3 border-gc-dark rounded-2xl px-4 py-3 mb-4"></div>
      <video id="jlDemoVideo" src="/static/demo.mp4" controls playsinline autoplay muted loop class="w-full rounded-2xl bg-black" style="max-height:520px"></video>
      <p class="text-xs font-bold text-gc-dark/40 mt-3"><i class="fa-solid fa-circle-info mr-1 text-gc-cyan"></i>效果演示：固定示例视频，未生成前即可预览漫剧效果</p>
    </div>
  </section>

  <!-- ===== 历史记录（item 表 work 记录，按状态展示）===== -->
  <section id="jl-history" class="jl-pane hidden">
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6">
      <h3 class="text-xl font-black text-gc-dark mb-4"><i class="fa-solid fa-clock-rotate-left mr-2 text-gc-cyan"></i>历史记录</h3>
      <div class="space-y-3">
        <?= onez_history_html($__works) ?>
      </div>
    </div>
  </section>

  <!-- ===== 设置 ===== -->
  <section id="jl-settings" class="jl-pane hidden">
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6">
      <h3 class="text-xl font-black text-gc-dark mb-1"><i class="fa-solid fa-sliders mr-2 text-gc-yellow"></i>设置</h3>
      <p class="text-xs font-bold text-gc-dark/50 mb-4">你的设置会自动保存，生成作品时自动生效。</p>
      <div id="jlSettings" class="space-y-3 mb-4">
        <?php foreach($DATA['settings']?:[] as $s){ ?>
        <div<?= !empty($s['provider'])?(' data-provider="'.htmlspecialchars($s['provider']).'"'):'' ?>>
          <label class="block text-xs font-bold text-gc-dark/70 mb-1"><?= htmlspecialchars($s['label']) ?></label>
          <?php if(($s['type']??'')==='select'){ ?>
          <select data-set="<?= htmlspecialchars($s['key']) ?>"<?= !empty($s['voice'])?(' data-voice="'.htmlspecialchars($s['voice']).'"'):'' ?> data-default="<?= htmlspecialchars($s['default']??'') ?>" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2.5 px-4 text-sm text-gc-dark font-medium focus:outline-none">
            <?php foreach($s['options'] as $opk=>$opv){ $__val=is_numeric($opk)?$opv:$opk; ?><option value="<?= htmlspecialchars($__val) ?>" <?= (($s['default']??'')===$__val)?'selected':'' ?>><?= htmlspecialchars($opv) ?></option><?php } ?>
          </select>
          <?php }else{ $__itype=($s['type']??'')==='password'?'password':'text'; ?>
          <input type="<?= $__itype ?>" data-set="<?= htmlspecialchars($s['key']) ?>" value="<?= htmlspecialchars($s['default']??'') ?>" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2.5 px-4 text-sm text-gc-dark font-medium focus:outline-none" />
          <?php } ?>
          <?php if(!empty($s['desc'])){ ?><p class="text-xs font-bold text-gc-dark/40 mt-1"><?= htmlspecialchars($s['desc']) ?></p><?php } ?>
        </div>
        <?php } ?>
      </div>
      <button id="jlSaveSet" class="bg-white text-gc-dark font-bold text-sm border-3 border-gc-dark rounded-2xl py-2 px-4 shadow-gc-btn transition-all active:translate-y-1 active:translate-x-1 active:shadow-none hover:bg-gc-yellow/40">保存设置</button>
    </div>
  </section>

  <!-- ===== 关于 ===== -->
  <section id="jl-about" class="jl-pane hidden">
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6 mb-6">
      <h3 class="text-xl font-black text-gc-dark mb-3"><i class="fa-solid fa-circle-info mr-2 text-gc-cyan"></i>关于本工具</h3>
      <p class="text-sm font-medium text-gc-dark/70 leading-relaxed mb-4"><?= htmlspecialchars($DATA['tool']['desc']) ?></p>
      <div class="flex flex-wrap gap-2 mb-4">
        <?php foreach($DATA['about']['feats']?:[] as $ft){ ?><span class="bg-gc-yellow text-gc-dark font-bold text-xs border-2 border-gc-dark rounded-full px-3 py-1"><?= htmlspecialchars($ft) ?></span><?php } ?>
      </div>
      <div class="flex flex-wrap gap-2">
        <?php foreach($DATA['about']['links']?:[] as $lk){ ?>
        <a href="<?= htmlspecialchars($lk['url']) ?>" target="_blank" class="bg-white text-gc-dark font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 px-4 shadow-gc-btn transition-all active:translate-y-1 active:translate-x-1 active:shadow-none hover:bg-gc-yellow/40"><i class="fa-solid <?= htmlspecialchars($lk['icon']) ?> mr-2 text-gc-cyan"></i><?= htmlspecialchars($lk['label']) ?></a>
        <?php } ?>
      </div>
    </div>
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6 mb-6">
      <h3 class="text-xl font-black text-gc-dark mb-3"><i class="fa-solid fa-address-book mr-2 text-gc-yellow"></i>官网与联系方式</h3>
      <div class="space-y-2">
        <?php foreach($DATA['about']['contact']?:[] as $ct){ ?>
        <div class="flex items-center gap-3 bg-gc-bg border-3 border-gc-dark rounded-2xl px-4 py-2.5">
          <i class="fa-solid <?= htmlspecialchars($ct['icon']) ?> text-gc-cyan w-5 text-center"></i>
          <span class="text-sm font-bold text-gc-dark/60 w-24 shrink-0"><?= htmlspecialchars($ct['label']) ?></span>
          <?php if(!empty($ct['url'])){ ?><a href="<?= htmlspecialchars($ct['url']) ?>" target="_blank" class="text-sm font-bold text-gc-cyan hover:underline"><?= htmlspecialchars($ct['value']) ?></a>
          <?php }else{ ?><span class="text-sm font-bold text-gc-dark"><?= htmlspecialchars($ct['value']) ?></span><?php } ?>
        </div>
        <?php } ?>
      </div>
    </div>
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6">
      <h3 class="text-xl font-black text-gc-dark mb-3"><i class="fa-solid fa-shield-cat mr-2 text-gc-pink"></i>版权与许可</h3>
      <p class="text-xs font-medium text-gc-dark/60 leading-relaxed"><?= htmlspecialchars($DATA['about']['copyright']) ?></p>
    </div>
  </section>

  <!-- ===== 插件管理（工具内嵌，plugin_enabled 控制菜单，功能始终存在）===== -->
  <section id="jl-plugins" class="jl-pane hidden">
    <div class="bg-white border-3 border-gc-dark rounded-3xl shadow-gc-card p-6">
      <h3 class="text-xl font-black text-gc-dark mb-4"><i class="fa-solid fa-puzzle-piece mr-2 text-gc-cyan"></i>插件管理</h3>
      <div class="flex gap-2 mb-4">
        <button data-plugtab="local" class="jl-plugtab bg-gc-cyan text-white font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 shadow-gc-btn">已安装插件</button>
        <button data-plugtab="lib" class="jl-plugtab bg-white text-gc-dark font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 shadow-gc-btn hover:bg-gc-yellow/40">插件库</button>
      </div>

      <!-- 已安装插件：启用开关 + 设置（含本地自带与从插件库导入的） -->
      <div id="jlPlugLocal" class="plug-sub">
        <div id="jlPlugLocalList" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
      </div>

      <!-- 插件库：搜索框在本区内，结果即时可见 -->
      <div id="jlPlugLib" class="plug-sub hidden">
        <div class="relative mb-3">
          <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gc-dark/40 text-xs"></i>
          <input id="jlPlugSearch" type="text" placeholder="搜索插件库…" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2 pl-8 pr-3 text-sm text-gc-dark font-medium placeholder:text-gc-dark/40 focus:outline-none" />
        </div>
        <div id="jlPlugLibList" class="grid grid-cols-1 md:grid-cols-2 gap-3"><p class="text-sm font-bold text-gc-dark/40 py-4 col-span-2">输入关键词搜索插件库，或直接回车查看全部。</p></div>
        <div id="jlPlugPager" class="flex items-center justify-center gap-3 mt-4"></div>
      </div>
      <p class="text-xs font-bold text-gc-dark/40 mt-3"><i class="fa-solid fa-circle-info mr-1"></i>插件库持续上新：联网搜索即可获取更多插件；需要专属插件可联系定制。</p>
    </div>
  </section>

  <!-- 卸载确认弹窗 -->
  <div id="plugConfirmModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6">
    <div class="bg-gc-bg border-3 border-gc-dark rounded-3xl shadow-gc-card p-8 max-w-sm w-full text-center relative">
      <h3 class="text-xl font-black text-gc-dark mb-2"><i class="fa-solid fa-triangle-exclamation mr-2 text-gc-pink"></i>确认卸载</h3>
      <p class="text-sm font-medium text-gc-dark/70 mb-6" id="plugConfirmText">确定卸载该插件吗？</p>
      <div class="flex gap-3">
        <button onclick="document.getElementById('plugConfirmModal').classList.add('hidden')" class="flex-1 bg-white text-gc-dark font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 shadow-gc-btn">取消</button>
        <button id="plugConfirmOk" class="flex-1 bg-gc-pink text-white font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 shadow-gc-btn">确认卸载</button>
      </div>
    </div>
  </div>

  <!-- 插件设置弹窗 -->
  <div id="plugSetModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6">
    <div class="bg-gc-bg border-3 border-gc-dark rounded-3xl shadow-gc-card p-8 max-w-md w-full relative">
      <button onclick="document.getElementById('plugSetModal').classList.add('hidden')" class="absolute -top-3 -right-3 w-9 h-9 bg-gc-pink text-white font-black border-3 border-gc-dark rounded-full flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
      <h3 class="text-xl font-black text-gc-dark mb-4" id="plugSetTitle">插件设置</h3>
      <div id="plugSetBody" class="space-y-3"></div>
      <button id="plugSetSave" class="block text-center w-full bg-gc-cyan text-white font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 shadow-gc-btn mt-4">保存设置</button>
    </div>
  </div>

</div>
<style>
.jl-switch{ position:relative; display:inline-block; width:38px; height:22px; flex-shrink:0; }
.jl-switch input{ opacity:0; width:0; height:0; }
.jl-switch-slider{ position:absolute; cursor:pointer; top:0; left:0; right:0; bottom:0; background:#D1D5DB; border:1px solid #111827; border-radius:999px; transition:.2s; }
.jl-switch-slider:before{ content:""; position:absolute; height:14px; width:14px; left:3px; top:3px; background:#fff; border:1px solid #111827; border-radius:50%; transition:.2s; }
.jl-switch input:checked + .jl-switch-slider{ background:#2F6F66; }
.jl-switch input:checked + .jl-switch-slider:before{ transform:translateX(16px); }
</style>
<div id="jlVideoModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6">
  <div class="bg-gc-bg border-3 border-gc-dark rounded-3xl shadow-gc-card p-5 max-w-3xl w-full relative">
    <button onclick="document.getElementById('jlVideoModal').classList.add('hidden');var v=document.getElementById('jlVideoModalVideo');if(v){v.pause();}" class="absolute -top-3 -right-3 w-9 h-9 bg-gc-pink text-white font-black border-3 border-gc-dark rounded-full flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
    <h3 class="text-lg font-black text-gc-dark mb-3"><i class="fa-solid fa-circle-play mr-2 text-gc-cyan"></i>查看视频</h3>
    <video id="jlVideoModalVideo" controls class="w-full rounded-2xl bg-black" style="max-height:70vh"></video>
    <div class="flex gap-3 mt-4">
      <a id="jlVideoModalDl" href="#" download class="flex-1 text-center bg-gc-cyan text-white font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 shadow-gc-btn">下载视频</a>
      <button onclick="document.getElementById('jlVideoModal').classList.add('hidden');var v=document.getElementById('jlVideoModalVideo');if(v){v.pause();}" class="flex-1 bg-white text-gc-dark font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 shadow-gc-btn">关闭</button>
    </div>
  </div>
</div>
<div id="workDelModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6">
  <div class="bg-gc-bg border-3 border-gc-dark rounded-3xl shadow-gc-card p-8 max-w-sm w-full text-center relative">
    <button onclick="document.getElementById('workDelModal').classList.add('hidden')" class="absolute -top-3 -right-3 w-9 h-9 bg-gc-pink text-white font-black border-3 border-gc-dark rounded-full flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
    <h3 class="text-xl font-black text-gc-dark mb-2"><i class="fa-solid fa-trash-can mr-2 text-gc-pink"></i>删除记录</h3>
    <p class="text-xs font-bold text-gc-dark/60 mb-5">删除后不可恢复，确定删除这条记录吗？</p>
    <div class="flex gap-3">
      <button onclick="document.getElementById('workDelModal').classList.add('hidden')" class="flex-1 bg-white text-gc-dark font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 shadow-gc-btn">取消</button>
      <button id="workDelOk" class="flex-1 bg-gc-pink text-white font-bold text-sm border-3 border-gc-dark rounded-2xl py-2.5 shadow-gc-btn">确认删除</button>
    </div>
  </div>
</div>
<script>
window.__PAGE__ = {
  demos: <?= json_encode($DATA['demos']??[],JSON_UNESCAPED_UNICODE) ?>,
  serverSettings: <?= json_encode(onez_settings_read(),JSON_UNESCAPED_UNICODE) ?>,
  pluginApi: '<?= htmlspecialchars($DATA['pluginApi']) ?>',
  pluginTool: '<?= htmlspecialchars($DATA['pluginToolId']??'') ?>',
  libDemo: <?= json_encode($DATA['plugins_lib'],JSON_UNESCAPED_UNICODE) ?>,
  initTab: '<?= $__initTab ?: 'work' ?>'
};
</script>
<script src="/js/page.app.js?t=<?= filemtime(dirname(dirname(__FILE__)).'/js/page.app.js') ?>"></script>