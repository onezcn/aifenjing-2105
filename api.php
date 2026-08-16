<?php
include(dirname(__FILE__).'/init.php');
$params=json_decode(file_get_contents('php://input'),1);
if(!is_array($params)){ $params=[]; }
$A=['success'=>true];
$action=isset($params['action'])?$params['action']:'';
$A['action']=$action;

// ===== 游戏加载：action=game&id={workId}（多作品模式；无 id 时回退示例）=====
if($action=='game'){
  $A=json_decode(onez()->read(dirname(__FILE__).'/game.json'),1)?:[];
  $A['config']['assets']=json_decode(onez()->read(dirname(__FILE__).'/assets.json'),1)?:[];
  $A['voiceMap']=onez_voice_map(); // 角色 -> 音色（按性别自动匹配）
  $A['streamOutput']=((onez_settings_read()['stream_output']??'开启')==='开启');
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($params['id']??''));
  $rec=$id!==''?onez_work_read($id):null;
  if($rec){
    $A['work']=[
      'id'=>$rec['id'],
      'timelines'=>(isset($rec['timelines'])&&is_array($rec['timelines']))?$rec['timelines']:[],
      'info'=>(isset($rec['info'])&&is_array($rec['info']))?$rec['info']:null,
    ];
    $A['workId']=$rec['id'];
    $A['workStatus']=isset($rec['status'])?$rec['status']:'wait';
    $A['workStep']=isset($rec['step'])?$rec['step']:'';
    $A['workParams']=(isset($rec['params'])&&is_array($rec['params']))?$rec['params']:[];
    $A['ttsConfig']=(isset($rec['tts_config'])&&is_array($rec['tts_config']))?$rec['tts_config']:[];
  }else{
    $A['work']=json_decode(onez()->read(dirname(__FILE__).'/examples/work.json'),1)?:[];
    $A['workId']='';
    $A['workStatus']='success';
    $A['workStep']='';
    $A['workParams']=[];
    $A['ttsConfig']=[];
  }
  $A['no_live']=true;
  $A['code']=onez()->read(dirname(__FILE__).'/js/game.js');
}elseif($action=='asset'){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($params['id']??''));
  if(file_exists(dirname(__FILE__).'/res/character/'.$id.'.bin')){
    $A['asset']['type']='character';
    $A['asset']['payload']=[
      'bin'=>'/res/character/'.$id.'.bin',
    ];
  }
// ===== 作品详情（播放器读取，用于断点续传/缓存判断）=====
}elseif($action=='work_get'){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($params['id']??''));
  $rec=$id!==''?onez_work_read($id):null;
  if(!$rec){ onez()->error('作品不存在'); }
  onez()->output([
    'success'=>true,
    'work'=>[
      'id'=>$rec['id'],
      'title'=>$rec['title']??'',
      'status'=>$rec['status']??'wait',
      'step'=>$rec['step']??'',
      'timelines'=>(isset($rec['timelines'])&&is_array($rec['timelines']))?$rec['timelines']:[],
      'info'=>(isset($rec['info'])&&is_array($rec['info']))?$rec['info']:null,
      'tts_config'=>(isset($rec['tts_config'])&&is_array($rec['tts_config']))?$rec['tts_config']:[],
      'video'=>(isset($rec['video'])&&is_array($rec['video']))?$rec['video']:null,
      'meta'=>(isset($rec['meta'])&&is_array($rec['meta']))?$rec['meta']:[],
    ],
  ]);
// ===== 配音：保存单句 mp3 + 估算时长（48kbps）=====
}elseif($action=='work_tts'){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($params['id']??''));
  $index=(int)($params['index']??0);
  $b64=(string)($params['data']??'');
  if($id===''||$b64===''){ onez()->error('参数不完整'); }
  $bin=base64_decode($b64,true);
  if($bin===false||$bin===''){ onez()->error('音频数据无效'); }
  $dir=dirname(__FILE__).'/static/tts/'.$id;
  onez()->write($dir.'/'.$index.'.mp3',$bin,'rb+',0);
  $duration=round(strlen($bin)*8/48000,3);
  onez()->output(['success'=>true,'index'=>$index,'url'=>'/static/tts/'.$id.'/'.$index.'.mp3','duration_sec'=>$duration]);
// ===== 合并完整 work.json（timelines + info.tts）=====
}elseif($action=='work_finish'){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($params['id']??''));
  $rec=onez_work_read($id);
  if(!$rec){ onez()->error('作品不存在'); }
  $tts=isset($params['tts'])&&is_array($params['tts'])?$params['tts']:[];
  $ttsOut=[];
  foreach($tts as $it){
    if(!is_array($it)){ continue; }
    $ttsOut[]=[
      'url'=>(string)($it['url']??''),
      'duration_sec'=>(float)($it['duration_sec']??1),
      'mode'=>(string)($it['mode']??'tts'),
    ];
  }
  $rec['info']=['tts'=>$ttsOut];
  $rec['work']=['timelines'=>$rec['timelines'],'info'=>$rec['info']];
  $rec['status']='success';
  $rec['step']='done';
  $__ttsSec=0;
  foreach($ttsOut as $__t){ $__ttsSec+=(float)($__t['duration_sec']??0); }
  $__meta=isset($rec['meta'])&&is_array($rec['meta'])?$rec['meta']:[];
  $rec['meta']=array_merge($__meta,['lines'=>count($rec['timelines']),'duration_sec'=>round($__ttsSec,1)]);
  $rec['updatetime']=date('Y-m-d H:i:s');
  onez_work_write($id,$rec);
  onez()->output(['success'=>true,'id'=>$id,'status'=>'success','work'=>$rec['work']]);
// ===== 录制完成：保存视频 + 截图封面 =====
}elseif($action=='work_video'){
  $id=preg_replace('/[^a-zA-Z0-9\-_]/','',(string)($params['id']??''));
  $rec=onez_work_read($id);
  if(!$rec){ onez()->error('作品不存在'); }
  $videoB64=(string)($params['video_b64']??'');
  $coverB64=(string)($params['cover_b64']??'');
  $mime=(string)($params['mime']??'video/webm');
  $duration=(float)($params['duration_sec']??0);
  $size=(int)($params['size']??0);
  if($videoB64===''){ onez()->error('缺少视频数据'); }
  $videoBin=base64_decode($videoB64,true);
  if($videoBin===false||$videoBin===''){ onez()->error('视频数据无效'); }
  $ext=stripos($mime,'mp4')!==false?'mp4':'webm';
  $dir=dirname(__FILE__).'/static/video/'.$id;
  // 覆盖旧录制文件
  @unlink($dir.'.webm'); @unlink($dir.'.mp4'); @unlink($dir.'.jpg');
  onez()->write($dir.'.'.$ext,$videoBin,'rb+',0);
  $cover='/static/video/'.$id.'.jpg';
  if($coverB64!==''){
    $coverBin=base64_decode($coverB64,true);
    if($coverBin!==false&&$coverBin!==''){ onez()->write($dir.'.jpg',$coverBin,'rb+',0); }
  }
  $rec['video']=[
    'url'=>'/static/video/'.$id.'.'.$ext,
    'cover'=>is_file($dir.'.jpg')?'/static/video/'.$id.'.jpg':null,
    'duration_sec'=>$duration,
    'size'=>$size?$size:strlen($videoBin),
    'mime'=>$mime,
  ];
  $__meta=isset($rec['meta'])&&is_array($rec['meta'])?$rec['meta']:[];
  $rec['meta']=array_merge($__meta,[
    'video'=>$rec['video']['url'],
    'cover'=>$rec['video']['cover'],
    'video_size'=>$rec['video']['size'],
    'duration_sec'=>$duration>0?$duration:($__meta['duration_sec']??0),
  ]);
  $rec['updatetime']=date('Y-m-d H:i:s');
  onez_work_write($id,$rec);
  onez()->output(['success'=>true,'video'=>$rec['video']]);
// ===== 设置 =====
}elseif($action=='settings_get'){
  onez()->output(['success'=>true,'settings'=>onez_settings_read()]);
}
onez()->output($A);
