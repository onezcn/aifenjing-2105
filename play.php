<?php
$workId=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($_GET['id']??''));
$workFile=dirname(__FILE__).'/data/works/'.$workId.'.json';
$work=null;
if($workId!==''&&is_file($workFile)){
  $work=json_decode(@file_get_contents($workFile),1)?:[];
}
if(!$work){
  header('location: /index.php?key=index');
  exit;
}
?>
<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<title><?= htmlspecialchars((string)($work['title']??'佳蓝 AI 漫剧')) ?></title>
</head>
<body style="margin:0;padding:0;overflow:hidden;" class="dark">
<a href="/index.php?key=index&tab=history" id="jlBackBtn" style="position:fixed;top:14px;left:14px;z-index:9998;display:inline-flex;align-items:center;gap:6px;background:rgba(15,23,42,.75);color:#fff;font:600 13px/1 system-ui,-apple-system,sans-serif;border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:9px 15px;text-decoration:none;backdrop-filter:blur(6px);box-shadow:0 2px 8px rgba(0,0,0,.3);">&#8592; 返回列表</a>
<!-- 生成进度浮层（game.js 实时更新：剧本流式 / 配音进度）-->
<div id="jlPlayProgress" style="display:none;position:fixed;left:0;top:0;right:0;bottom:0;z-index:9999;background:rgba(8,12,20,.86);color:#fff;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;align-items:center;justify-content:center;flex-direction:column;gap:14px;padding:24px;text-align:center;">
  <div id="jlPlayProgressTitle" style="font-size:18px;font-weight:700;letter-spacing:.5px;"></div>
  <div id="jlPlayProgressDetail" style="font-size:13px;opacity:.85;max-width:640px;line-height:1.6;min-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
  <div style="width:min(480px,80%);height:8px;background:rgba(255,255,255,.18);border-radius:999px;overflow:hidden;">
    <div id="jlPlayProgressFill" style="height:100%;width:0%;background:linear-gradient(90deg,#7ee7c6,#2F6F66);border-radius:999px;transition:width .25s;"></div>
  </div>
</div>
<link rel="stylesheet" href="/css/onez.anys.css?t=<?=filemtime(dirname(__FILE__).'/css/onez.anys.css')?>">
<script src="/js/onez.engine.min.js?t=<?=filemtime(dirname(__FILE__).'/js/onez.engine.min.js')?>"></script>
<script>
onez.apiurl='/api.php?';
onez.resUrl='';
onez.run(async function(){
  await onez.any('ui');
  const game=await onez.any('game');
  await onez.loadJS('/js/onez.app.js?t=<?=filemtime(dirname(__FILE__).'/js/onez.app.js')?>');
  game.resUrl=onez.resUrl;
  game.getUrl=function(url){
    url=url.replace('http://127.0.0.1/any','');
    return url;
  };
  // 多作品模式：把 work.id 透传给 api.php action=game，game.js 按状态动态加载/生成
  game.play({"mode":"onez","id":"<?= htmlspecialchars($workId) ?>"});
  // game.setDesignMode(true);
});

</script>
</body>
</html>
