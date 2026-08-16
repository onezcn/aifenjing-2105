<?php
// ============================================================
// 文件存储（方案B）：作品 + 设置，不依赖框架数据库
//   作品：data/works/{id}.json   （id 形如 20260816-xxxxxxxx）
//   设置：data/settings.json
//   配音：static/tts/{id}/{n}.mp3
// ============================================================
if(!defined('ONEZ_MYPATH')){
  define('ONEZ_MYPATH',dirname(dirname(__FILE__)));
}

// ---------- 作品 ----------
function onez_work_dir(){
  return ONEZ_MYPATH.'/data/works';
}
function onez_work_path($id){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)$id);
  return onez_work_dir().'/'.$id.'.json';
}
function onez_work_read($id){
  $f=onez_work_path($id);
  if(!is_file($f)){ return null; }
  return json_decode(onez()->read($f),1)?:[];
}
function onez_work_write($id,$rec){
  onez()->write(onez_work_path($id),json_encode($rec,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES),'rb+',0);
}
function onez_work_delete($id){
  $f=onez_work_path($id);
  if(is_file($f)){ @unlink($f); }
  $dir=ONEZ_MYPATH.'/static/tts/'.$id;
  if(is_dir($dir)){
    foreach(glob($dir.'/*.mp3')?:[] as $v){ @unlink($v); }
    @rmdir($dir);
  }
}
function onez_work_newid(){
  return date('Ymd').'-'.substr(md5(uniqid('',true)),0,8);
}
function onez_work_list(){
  $out=[];
  foreach(glob(onez_work_dir().'/*.json')?:[] as $f){
    $rec=json_decode(@file_get_contents($f),1);
    if(!$rec || !isset($rec['id'])){ continue; }
    $out[]=$rec;
  }
  usort($out,function($a,$b){ return strcmp((string)($b['created_at']??''),(string)($a['created_at']??'')); });
  return $out;
}

// ---------- 设置 ----------
function onez_settings_path(){
  return ONEZ_MYPATH.'/data/settings.json';
}
function onez_settings_read(){
  $f=onez_settings_path();
  return is_file($f)?(json_decode(onez()->read($f),1)?:[]):[];
}
function onez_settings_write($s){
  onez()->write(onez_settings_path(),json_encode($s,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT),'rb+',0);
}

// ---------- 角色性别（与 prompt.md 角色清单一一对应）----------
$ONEZ_ROLE_GENDER=[
  'c2013'=>'male',   // 老板
  'c2014'=>'male',   // 张屠夫
  'c1998'=>'male',   // 江湖百晓生
  'c2039'=>'male',   // 扫地僧
  'c1993'=>'female', // 摸鱼小师妹
  'c1999'=>'female', // 算账老板娘
  'c2042'=>'female', // 吃瓜圣女
];

// 依据设置里的男女音色，生成 角色 -> 音色 映射（含 _default 兜底）
function onez_voice_map($settings=null){
  $settings=is_array($settings)?$settings:onez_settings_read();
  $male=trim((string)($settings['tts_voice_male']??''))?:'zh-CN-YunjianNeural';
  $female=trim((string)($settings['tts_voice_female']??''))?:'zh-CN-XiaoxiaoNeural';
  $def=trim((string)($settings['tts_voice']??''))?:'zh-CN-XiaoxiaoNeural';
  $map=['_default'=>$def];
  foreach($GLOBALS['ONEZ_ROLE_GENDER'] as $role=>$gender){
    $map[$role]=$gender==='male'?$male:$female;
  }
  return $map;
}

// ---------- 历史记录行 HTML（页面 + work_list 接口共用） ----------
function onez_history_html($works){
  $stmap=['wait'=>['排队中','bg-gc-yellow/40 text-gc-dark'],'processing'=>['处理中','bg-gc-cyan/10 text-gc-cyan'],'success'=>['已完成','bg-green-100 text-green-600'],'error'=>['失败','bg-gc-pink/10 text-gc-pink']];
  $out='';
  foreach($works as $__w){
    $__st=$__w['status']??'wait'; $__sc=$stmap[$__st]??[$__st,'bg-gc-bg text-gc-dark/40'];
    $__v=$__w['video']??null; $__meta=$__w['meta']??[];
    $__cover=!empty($__v['cover'])?'<img src="'.htmlspecialchars($__v['cover']).'" class="w-full h-full object-cover" alt="" />':'<div class="w-full h-full flex items-center justify-center text-gc-dark/30"><i class="fa-solid fa-film text-2xl"></i></div>';
    $__badge=!empty($__v['url'])?'<span class="absolute bottom-0 right-0 bg-black/70 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-tl-lg"><i class="fa-solid fa-circle-play mr-0.5"></i>视频</span>':'';
    $__lines=!empty($__meta['lines'])?(' · '.(int)$__meta['lines'].'句'):'';
    $__sec=!empty($__meta['duration_sec'])?(' · '.round((float)$__meta['duration_sec']).'秒'):'';
    $__btn=!empty($__v['url'])?'看视频':'查看';
    $out.='<div class="bg-gc-bg border-3 border-gc-dark rounded-2xl p-4 flex items-center gap-3" data-work-id="'.htmlspecialchars((string)$__w['id']).'">'
      .'<div class="w-28 h-16 shrink-0 rounded-xl border-3 border-gc-dark overflow-hidden bg-white relative">'.$__cover.$__badge.'</div>'
      .'<div class="min-w-0 flex-1">'
      .'<div class="font-black text-gc-dark text-sm truncate">'.htmlspecialchars($__w['title']??'').'</div>'
      .'<div class="text-xs font-bold text-gc-dark/50 truncate">'.htmlspecialchars($__w['created_at']??'').$__lines.$__sec.'</div>'
      .'<div class="text-xs font-bold text-gc-dark/40 truncate">'.htmlspecialchars($__w['summary']??'').'</div>'
      .'</div>'
      .'<div class="flex items-center gap-2 shrink-0">'
      .'<span class="text-xs font-black border-2 border-gc-dark rounded-full px-3 py-1 '.$__sc[1].'">'.$__sc[0].'</span>'
      .'<button data-wid="'.htmlspecialchars((string)$__w['id']).'" data-video="'.htmlspecialchars((string)($__v['url']??'')).'" class="bg-white text-gc-dark font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 shadow-gc-btn hover:bg-gc-yellow/40">'.$__btn.'</button>'
      .'<button data-del="'.htmlspecialchars((string)$__w['id']).'" class="bg-white text-gc-pink font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 shadow-gc-btn hover:bg-gc-pink/5"><i class="fa-solid fa-trash-can mr-1"></i>删除</button>'
      .'</div></div>';
  }
  if($out===''){ $out='<p class="text-sm font-bold text-gc-dark/40 py-4 text-center">暂无记录，去工作台提交一个吧。</p>'; }
  return $out;
}
