<?php
error_reporting(E_ERROR | E_PARSE);
ob_start();

global $G;

// ===== 接口请求（带 action）：先于 HTML 输出处理，保证返回纯净 JSON =====
$__act_raw=file_get_contents('php://input');
$__act_json=json_decode($__act_raw,1);
$__act=is_array($__act_json)?(string)($__act_json['action']??''):'';
if($__act==='' && isset($_REQUEST['action']) && $_REQUEST['action']!==''){ $__act=(string)$_REQUEST['action']; }
if($__act!==''){
  $__act_key=preg_replace('/[^a-z0-9]/i','',(string)($_REQUEST['key']??'index'));
  $__act_file=dirname(__FILE__).'/pages/'.$__act_key.'.php';
  if(file_exists($__act_file)){ include($__act_file); }
  // 页面未处理的 action：返回空结果
  if(function_exists('onez')){ onez()->output(['success'=>true]); }
  exit;
}
?>
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title></title>
    <?include(dirname(__FILE__).'/_ui.php')?>
    <script src="/js/vue3.js"></script>
</head>
<body>
    <?
  $mykey=preg_replace('/[^a-z0-9]/i','',(string)($_REQUEST['key']?:'index'));
  $file=dirname(__FILE__).'/pages/'.$mykey.'.php';
  if(file_exists($file)){
    include($file);
  }
  if($G['title']){
    $d=ob_get_contents();
    ob_clean();
    $d=str_replace('<title></title>','<title>'.$G['title'].'</title>',$d);
    echo $d;
  }
    ?>
</body>
</html>
