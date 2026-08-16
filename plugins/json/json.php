<?php

/* ========================================================================
 * $Id: json.php 3218 2024-12-03 04:32:59Z onez $
 * 
 * Email: www@onez.cn
 * QQ: 6200103
 * HomePage: http://www.onez.cn
 * ========================================================================
 * Copyright 2014-2021 佳蓝科技.
 * 
 * ======================================================================== */

!defined('IN_ONEZ') && exit('Access Denied');
#名称：JSON处理
#标识：json

class onezphp_json extends onezphp{
  function __construct(){

  }
  function post($url, $jsonData=[],$option=[]) {
    !$option['headers'] && $option['headers']=[];
    $option['headers'][]='Content-Type: application/json';
    $ch = curl_init($url);
    if($jsonData){
      $jsonDataEncoded = json_encode($jsonData);
      curl_setopt($ch, CURLOPT_POST, 1);
      curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonDataEncoded);
    }else{
      curl_setopt($ch, CURLOPT_POST, 1);
      curl_setopt($ch, CURLOPT_POSTFIELDS, '{}');
    }
    curl_setopt($ch, CURLOPT_HTTPHEADER, $option['headers']);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    if($option['cookie']){
      if(file_exists($option['cookie'])){
        curl_setopt($ch, CURLOPT_COOKIEJAR, $option['cookie']);
        curl_setopt($ch, CURLOPT_COOKIEFILE, $option['cookie']);
      }else{
        curl_setopt($ch, CURLOPT_COOKIE, $option['cookie']);
      }
    }
    $result = curl_exec($ch);
    curl_close($ch);
    return $result;
  }
  function encode($arr,$format=0){
    $json=[];
    if($format===1){
      $json=json_encode($arr,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT);
    }elseif($format===2||$format===true){
      $json=$this->jsonFormat($arr);
    }else{
      $json=json_encode($arr);
    }
    return $json;
  }
  function stringify($arr,$format=0){
    return $this->encode($arr,$format);
  }
  function decode($string){
    return json_decode($string,1);
  }
  function parse($string){
    return $this->decode($string);
  }
  function jsonFormatProtect(&$val){
    if($val!==true && $val!==false && $val!==null){
        $val = urlencode($val);
    }
  }
  /** Json数据格式化
  * @param  Mixed  $data   数据
  * @param  String $indent 缩进字符。默认4个空格
  * @return JSON
  */
  function jsonFormat($data, $indent=null){
      // 对数组中每一个元素递归进行urlencode操作，保护中文字符
      //array_walk_recursive($data, $this->jsonFormatProtect);
      // json encode
      $data = json_encode($data,JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);
      // 将urlencode的内容进行urldecode
      $data = urldecode($data);
      // 缩进处理
      $ret = '';
      $pos = 0;
      $length = strlen($data);
      $indent = isset($indent)? $indent : '    ';
      $newline = "\n";
      $prevchar = '';
      $outofquotes = true;
      for($i=0; $i<=$length; $i++){
          $char = substr($data, $i, 1);
          if($char=='"' && $prevchar!='\\'){
              $outofquotes = !$outofquotes;
          }elseif(($char=='}' || $char==']') && $outofquotes){
              $ret .= $newline;
              $pos --;
              for($j=0; $j<$pos; $j++){
                  $ret .= $indent;
              }
          }
          $ret .= $char;
          if(($char==',' || $char=='{' || $char=='[') && $outofquotes){
              $ret .= $newline;
              if($char=='{' || $char=='['){
                  $pos ++;
              }
              for($j=0; $j<$pos; $j++){
                  $ret .= $indent;
              }
          }
          $prevchar = $char;
      }
      return $ret;
  }
}