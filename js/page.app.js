(function(){
  var __PAGE__=window.__PAGE__||{};
  var demos=__PAGE__.demos||[];
  var serverSettings=__PAGE__.serverSettings||{};
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  var setKey='jl_demo_settings';

  // ===== 导航切换（提交生成 / 历史查看共用 switchTab）=====
  function switchTab(t){
    document.querySelectorAll('.jl-tab').forEach(function(x){
      x.className='jl-tab font-bold text-sm border-3 border-gc-dark rounded-2xl py-2 px-4 shadow-gc-btn transition-all active:translate-y-1 active:translate-x-1 active:shadow-none bg-white text-gc-dark hover:bg-gc-yellow/40';
      if(x.getAttribute('data-tab')===t){ x.className='jl-tab bg-gc-cyan text-white font-bold text-sm border-3 border-gc-dark rounded-2xl py-2 px-4 shadow-gc-btn transition-all active:translate-y-1 active:translate-x-1 active:shadow-none'; }
    });
    document.querySelectorAll('.jl-pane').forEach(function(x){ x.classList.add('hidden'); });
    document.getElementById('jl-'+t).classList.remove('hidden');
    if(t==='preview'){ playDemoVideo(); } // 效果演示：固定示例视频
    if(t==='work') fillForm();
    if(t==='settings'){ fillSettings(); fillVoiceSelects(); }
    if(t==='history'){ loadHistory(); }
    // URL 同步 tab=*：刷新后停留在当前选项卡
    var url=new URL(location.href);
    if(t==='work'){ url.searchParams.delete('tab'); } else { url.searchParams.set('tab', t); }
    history.replaceState(null,'',url.toString());
  }
  document.getElementById('jlNav').addEventListener('click',function(e){
    var b=e.target.closest('.jl-tab'); if(!b) return;
    switchTab(b.getAttribute('data-tab'));
  });

  // ===== 效果演示：统一渲染（提交生成 与 历史查看 复用）=====
  function renderPreview(p){
    if(!p) return;
    // 场景：按 weather/crowd/event 生成演示可视化（字段缺失自动兜底，通用）
    var ws={storm:['fa-cloud-bolt','雷暴','text-gc-pink'],cloudy:['fa-cloud','阴云','text-gc-dark/60'],clear:['fa-sun','晴朗','text-gc-yellow']};
    var w=ws[p.weather]||ws.clear;
    var ev={thunder:['fa-bolt','天雷'],coin_rain:['fa-coins','钱雨'],alarm:['fa-bell','告警']}[p.event]||['fa-circle-info','正常'];
    var s='<div class="bg-gc-bg border-3 border-gc-dark rounded-2xl p-4 mt-3">'+
      '<div class="flex items-center gap-3 mb-3">'+
        '<i class="fa-solid '+w[0]+' text-3xl '+w[2]+'"></i>'+
        '<div><div class="font-black text-gc-dark">'+w[1]+'</div><div class="text-xs font-bold text-gc-dark/50">人群密度 '+esc(p.crowd||0)+'</div></div>'+
        '<span class="ml-auto bg-white text-gc-dark font-bold text-xs border-2 border-gc-dark rounded-full px-3 py-1"><i class="fa-solid '+ev[0]+' mr-1 text-gc-pink"></i>'+ev[1]+'</span>'+
      '</div>'+
      '<div class="h-24 rounded-2xl bg-white border-2 border-gc-dark/30 flex items-center justify-center text-gc-dark/30 font-bold text-xs">场景渲染占位 · 由引擎渲染</div>'+
    '</div>';
    var hd=p.hud||{};
    var hudHtml='<div class="grid grid-cols-2 md:grid-cols-4 gap-2">'+
      '<div class="bg-white border-3 border-gc-dark rounded-2xl px-3 py-2 text-center"><div class="text-xs font-bold text-gc-dark/50">CPU</div><div class="font-black text-gc-cyan">'+(hd.cpu||0)+'%</div></div>'+
      '<div class="bg-white border-3 border-gc-dark rounded-2xl px-3 py-2 text-center"><div class="text-xs font-bold text-gc-dark/50">在线</div><div class="font-black text-gc-cyan">'+(hd.online||0)+'</div></div>'+
      '<div class="bg-white border-3 border-gc-dark rounded-2xl px-3 py-2 text-center"><div class="text-xs font-bold text-gc-dark/50">订单</div><div class="font-black text-gc-cyan">'+(hd.orders||0)+'</div></div>'+
      '<div class="bg-white border-3 border-gc-dark rounded-2xl px-3 py-2 text-center"><div class="text-xs font-bold text-gc-dark/50">延迟</div><div class="font-black text-gc-cyan">'+(hd.latency||0)+'ms</div></div>'+
    '</div>';
    document.getElementById('jlPreviewBody').innerHTML =
      '<div class="flex items-center justify-between flex-wrap gap-2 mb-3">'+
        '<div class="font-black text-gc-dark">'+esc(p.title||'')+'<span class="ml-2 text-xs font-bold text-gc-cyan">'+esc(p.world||'')+'</span></div>'+
        '<div class="text-xs font-bold text-gc-dark/40">'+esc(p.status||'')+' · '+esc(p.ts||'')+'</div>'+
      '</div>'+
      s+
      hudHtml+
      (p.semantic?'<p class="text-xs font-bold text-gc-dark/50 mt-3"><i class="fa-solid fa-quote-left mr-1 text-gc-cyan"></i>'+esc(p.semantic)+'</p>':'')+
      '<p class="text-xs font-bold text-gc-dark/40 mt-2"><i class="fa-solid fa-flask mr-1"></i>演示效果：由模拟数据驱动，实际产物由引擎渲染。</p>';
  }

  // ===== 工作台：提交生成 → 渲染并跳转效果演示 =====
  function buildResult(d){
    var ws=['storm','cloudy','clear'];
    var w=ws[Math.floor(Math.random()*3)];
    return {
      title:'新生成 · '+(d.theme||'演示世界'),
      status:'演示生成',
      world:d.theme||'古代小镇',
      weather:w,
      crowd:+(0.4+Math.random()*0.5).toFixed(2),
      event:w==='storm'?'thunder':(Math.random()>0.5?'coin_rain':'alarm'),
      hud:{cpu:Math.round(20+Math.random()*70),online:Math.round(300+Math.random()*4000),orders:Math.round(10+Math.random()*150),latency:Math.round(60+Math.random()*800)},
      semantic:d.semantic||'',
      ts:new Date().toLocaleString('zh-CN'),
    };
  }
  function postWork(d){
    var btn=document.querySelector('#jlForm button[type=submit]');
    var txt=btn.innerHTML;
    btn.disabled=true; btn.textContent='提交中…';
    plugCall('work_create',{data:d}).then(function(r){
      btn.disabled=false; btn.innerHTML=txt;
      if(!r||!r.success){ window.showToast && showToast((r&&r.error)||'提交失败','error'); return; }
      window.showToast && showToast('作品已创建，正在进入播放器…');
      location.href='/play.php?id='+encodeURIComponent(r.id);
    });
  }
  document.getElementById('jlForm').addEventListener('submit',function(e){
    e.preventDefault();
    var d={};
    document.querySelectorAll('#jlForm [name]').forEach(function(el){ d[el.name]=el.value; });
    postWork(d);
  });

  // ===== 效果演示：固定播放示例视频 =====
  var DEMO_VIDEO='/static/demo.mp4'; // 固定示例视频：未生成前即可预览漫剧效果
  function playDemoVideo(){
    var v=document.getElementById('jlDemoVideo');
    if(!v) return;
    if(v.src!==DEMO_VIDEO){ v.src=DEMO_VIDEO; }
    var pr=v.play(); if(pr&&pr.catch){ pr.catch(function(){}); }
  }

  // ===== 视频查看弹窗（列表直接看视频）=====
  function openVideoModal(url){
    var m=document.getElementById('jlVideoModal'); if(!m) return;
    var v=document.getElementById('jlVideoModalVideo'); if(v){ v.src=url; }
    var d=document.getElementById('jlVideoModalDl'); if(d){ d.href=url; }
    m.classList.remove('hidden');
  }

  // ===== 历史记录：自动刷新（返回/切换/删除后）=====
  function loadHistory(){
    var box=document.querySelector('#jl-history .space-y-3');
    if(!box) return;
    plugCall('work_list').then(function(r){
      if(r&&r.success){ box.innerHTML=r.html||''; }
    });
  }
  // 浏览器前进/后退（含 bfcache 返回）时刷新历史
  window.addEventListener('pageshow',function(){
    var sec=document.getElementById('jl-history');
    if(sec && !sec.classList.contains('hidden')){ loadHistory(); }
  });

  // ===== 历史记录：点击「查看」→ 渲染对应产物并跳转效果演示 =====
  var delWorkId=0;
  document.getElementById('jl-history').addEventListener('click',function(e){
    var b=e.target.closest('[data-del]');
    if(b){
      delWorkId=parseInt(b.getAttribute('data-del'),10);
      document.getElementById('workDelModal').classList.remove('hidden');
      return;
    }
    var v=e.target.closest('[data-wid]'); if(!v) return;
    var videoUrl=v.getAttribute('data-video')||'';
    if(videoUrl){ openVideoModal(videoUrl); }
    else{ location.href='/play.php?id='+encodeURIComponent(v.getAttribute('data-wid')); }
  });
  document.getElementById('workDelOk').addEventListener('click',function(){
    if(!delWorkId) return;
    var btn=this; btn.disabled=true; btn.textContent='删除中…';
    plugCall('work_delete',{work_id:delWorkId}).then(function(r){
      btn.disabled=false; btn.textContent='确认删除';
      document.getElementById('workDelModal').classList.add('hidden');
      if(r&&r.success){
        window.showToast && showToast('已删除');
        delWorkId=0;
        loadHistory();
      }else{
        window.showToast && showToast((r&&r.error)||'删除失败','error');
        delWorkId=0;
      }
    });
  });

  // ===== 插件管理（文件系统级：plugins/*/ 目录；PHP 接口驱动，非浏览器模拟）=====
  var pluginApi=__PAGE__.pluginApi||'';
  var pluginTool=__PAGE__.pluginTool||'';
  var libDemo=__PAGE__.libDemo||[];
  var localList=[], localIds=[];
  function plugCall(action, params){
    return fetch(location.href,{method:'POST',body:JSON.stringify(Object.assign({action:action},params||{})),headers:{'Content-Type':'application/json'}}).then(function(r){ return r.json(); });
  }
  function loadLocal(){
    return plugCall('plugins_list').then(function(d){
      if(d&&d.success){ localList=d.list||[]; localIds=localList.map(function(p){return p.id;}); renderLocal(); }
    });
  }

  // 已安装列表：遍历 plugins/*/ 目录（含启用/设置状态）
  function renderLocal(){
    var box=document.getElementById('jlPlugLocalList');
    if(!localList.length){ box.innerHTML='<p class="text-sm font-bold text-gc-dark/40 py-4 col-span-2">暂无已安装插件，去「插件库」导入。</p>'; return; }
    box.innerHTML=localList.map(function(p){
      var enabled=p.enabled!==false;
      var cover=(p.cover)?'<img src="'+esc(p.cover)+'" class="w-9 h-9 rounded-xl object-cover border-3 border-gc-dark shrink-0" alt=""/>'
        :'<div class="w-9 h-9 rounded-xl bg-gc-cyan text-white flex items-center justify-center border-3 border-gc-dark shrink-0"><i class="fa-solid '+(p.icon||'fa-puzzle-piece')+'"></i></div>';
      return '<div class="bg-gc-bg border-3 border-gc-dark rounded-2xl p-4">'+
        '<div class="flex items-center gap-3 mb-2">'+cover+
        '<div class="flex-1 min-w-0"><div class="font-black text-gc-dark text-sm">'+esc(p.name||p.title||p.id)+((p.version)?' <span class="text-xs font-bold text-gc-dark/40">v'+esc(p.version)+'</span>':'')+'</div>'+
        '<div class="text-xs font-bold text-gc-cyan">'+esc((p.type||(p.tags&&p.tags[0])||'插件'))+'</div></div>'+
        '<button data-set="'+esc(p.id)+'" title="插件设置" class="w-8 h-8 bg-white text-gc-dark/60 hover:text-gc-cyan font-bold text-sm border-3 border-gc-dark rounded-xl shadow-gc-btn flex items-center justify-center transition-colors shrink-0"><i class="fa-solid fa-gear"></i></button>'+
        '<label class="jl-switch" title="启用 / 停用"><input type="checkbox" class="jl-plug-toggle" data-toggle="'+esc(p.id)+'" '+(enabled?'checked':'')+' /><span class="jl-switch-slider"></span></label>'+
        '</div>'+
        '<p class="text-xs font-medium text-gc-dark/70 mb-2">'+esc(p.desc||p.description||p.summary||'')+'</p>'+
        '<div class="flex items-center justify-between mt-1"><p class="text-xs font-bold '+(enabled?'text-gc-cyan':'text-gc-dark/40')+'" data-status="'+esc(p.id)+'">'+(enabled?'已启用':'已停用')+'</p>'+
        '<button data-rm="'+esc(p.id)+'" class="bg-white text-gc-pink font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 shadow-gc-btn hover:bg-gc-pink/5">卸载</button></div>'+
      '</div>';
    }).join('');
  }
  // 启用开关：写入插件目录 settings.json
  document.getElementById('jlPlugLocal').addEventListener('change',function(e){
    var cb=e.target.closest('.jl-plug-toggle'); if(!cb) return;
    var id=cb.getAttribute('data-toggle');
    var p=null; localList.forEach(function(x){ if(x.id===id) p=x; });
    if(!p) return;
    var settings=Object.assign({},p.settings||{},{enabled:cb.checked});
    plugCall('plugins_settings_save',{id:id,settings:settings}).then(function(d){
      if(d&&d.success){ localList=d.list||[]; renderLocal(); window.showToast && showToast(cb.checked?'已启用':'已停用'); }
      else{ window.showToast && showToast((d&&d.error)||'操作失败','error'); }
    });
  });
  // 插件设置：参数定义在插件 plugin.json（params），值存插件目录 settings.json
  function openPlugSet(id){
    var p=null; localList.forEach(function(x){ if(x.id===id) p=x; });
    if(!p) return;
    var params=p.params||[];
    var cur=(p.settings&&p.settings.params)||{};
    document.getElementById('plugSetTitle').textContent=(p.name||p.title||id)+' · 设置';
    if(!params.length){ document.getElementById('plugSetBody').innerHTML='<p class="text-sm font-bold text-gc-dark/40 py-2">该插件无参数设置。</p>'; }
    else{
      document.getElementById('plugSetBody').innerHTML=params.map(function(pp){
        var v=cur[pp.key]!=null?cur[pp.key]:(pp.default!=null?pp.default:'');
        if(pp.type==='select'){
          return '<div><label class="block text-xs font-bold text-gc-dark/70 mb-1">'+esc(pp.label)+'</label>'+
            '<select data-pkey="'+esc(pp.key)+'" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2.5 px-4 text-sm text-gc-dark font-medium focus:outline-none">'+
            ((pp.options||[]).map(function(o){ return '<option value="'+esc(o)+'" '+(v===o?'selected':'')+'>'+esc(o)+'</option>'; }).join(''))+'</select></div>';
        }
        return '<div><label class="block text-xs font-bold text-gc-dark/70 mb-1">'+esc(pp.label)+'</label>'+
          '<input type="text" data-pkey="'+esc(pp.key)+'" value="'+esc(v)+'" placeholder="'+esc(pp.placeholder||'')+'" class="w-full bg-white border-3 border-gc-dark rounded-2xl py-2.5 px-4 text-sm text-gc-dark font-medium placeholder:text-gc-dark/40 focus:outline-none" /></div>';
      }).join('');
    }
    document.getElementById('plugSetModal').classList.remove('hidden');
    document.getElementById('plugSetSave').onclick=function(){
      var vals={};
      document.querySelectorAll('#plugSetBody [data-pkey]').forEach(function(el){ vals[el.getAttribute('data-pkey')]=el.value; });
      var settings=Object.assign({},p.settings||{},{params:vals});
      plugCall('plugins_settings_save',{id:id,settings:settings}).then(function(d){
        if(d&&d.success){ localList=d.list||[]; document.getElementById('plugSetModal').classList.add('hidden'); renderLocal(); window.showToast && showToast('设置已保存'); }
        else{ window.showToast && showToast((d&&d.error)||'保存失败','error'); }
      });
    };
  }
  document.getElementById('jlPlugLocal').addEventListener('click',function(e){
    var b=e.target.closest('[data-set],[data-rm]'); if(!b) return;
    if(b.hasAttribute('data-set')){ openPlugSet(b.getAttribute('data-set')); return; }
    // 卸载：确认后删除插件目录
    var id=b.getAttribute('data-rm');
    var nm=id; localList.forEach(function(x){ if(x.id===id) nm=x.name||x.title||id; });
    document.getElementById('plugConfirmText').textContent='确定卸载「'+nm+'」吗？卸载将移除该插件目录，可在插件库重新导入。';
    document.getElementById('plugConfirmModal').classList.remove('hidden');
    document.getElementById('plugConfirmOk').onclick=function(){
      document.getElementById('plugConfirmModal').classList.add('hidden');
      plugCall('plugins_uninstall',{id:id}).then(function(d){
        if(d&&d.success){ localList=d.list||[]; localIds=localList.map(function(x){return x.id;}); renderLocal(); window.showToast && showToast('已卸载「'+nm+'」'); }
        else{ window.showToast && showToast((d&&d.error)||'卸载失败','error'); }
      });
    };
  });

  // 插件库渲染（搜索 + 计数 + 已安装标签 + 分页）
  var plugKw='', plugPage=1;
  function renderPager(total,page,pages){
    var box=document.getElementById('jlPlugPager');
    if(!box) return;
    if(pages<=1){ box.innerHTML=''; return; }
    box.innerHTML=
      '<button data-pg="'+(page-1)+'" class="bg-white text-gc-dark font-bold text-sm border-3 border-gc-dark rounded-xl px-4 py-2 shadow-gc-btn '+(page<=1?'opacity-40 pointer-events-none':'hover:bg-gc-yellow/40')+'">上一页</button>'+
      '<span class="text-sm font-bold text-gc-dark/60">'+page+' / '+pages+'（共 '+total+'）</span>'+
      '<button data-pg="'+(page+1)+'" class="bg-white text-gc-dark font-bold text-sm border-3 border-gc-dark rounded-xl px-4 py-2 shadow-gc-btn '+(page>=pages?'opacity-40 pointer-events-none':'hover:bg-gc-yellow/40')+'">下一页</button>';
  }
  document.getElementById('jlPlugPager').addEventListener('click',function(e){
    var b=e.target.closest('[data-pg]'); if(!b) return;
    searchLib(plugKw, parseInt(b.getAttribute('data-pg'),10));
  });
  function renderLib(list,demo,total,pages){
    var box=document.getElementById('jlPlugLibList');
    if(!list.length){ box.innerHTML='<p class="text-sm font-bold text-gc-dark/40 py-4 col-span-2">未找到匹配插件。</p>'; renderPager(0,1,1); return; }
    box.innerHTML='<p class="text-xs font-bold text-gc-dark/40 col-span-2 mb-1">找到 '+(total||list.length)+' 个插件</p>'+list.map(function(m){
      var installed=localIds.indexOf(m.id)>-1;
      var cover=(m.cover)?'<img src="'+esc(m.cover)+'" class="w-9 h-9 rounded-xl object-cover border-3 border-gc-dark shrink-0" alt=""/>'
        :'<div class="w-9 h-9 rounded-xl bg-gc-cyan text-white flex items-center justify-center border-3 border-gc-dark shrink-0"><i class="fa-solid '+(m.icon||'fa-puzzle-piece')+'"></i></div>';
      return '<div class="bg-gc-bg border-3 border-gc-dark rounded-2xl p-4">'+
        '<div class="flex items-center gap-3 mb-2">'+cover+
        '<div><div class="font-black text-gc-dark text-sm">'+esc(m.name)+((m.version)?' <span class="text-xs font-bold text-gc-dark/40">v'+esc(m.version)+'</span>':'')+'</div>'+
        '<div class="text-xs font-bold text-gc-cyan">'+esc((m.type||(m.tags&&m.tags[0])||'插件'))+'</div></div></div>'+
        '<p class="text-xs font-medium text-gc-dark/70 mb-3">'+esc(m.desc||m.summary||'')+'</p>'+
        '<div class="flex flex-wrap gap-1.5 mb-3">'+((m.tags||[]).map(function(t){return '<span class="bg-white text-gc-dark font-bold text-xs border-2 border-gc-dark rounded-full px-2 py-0.5">'+esc(t)+'</span>';}).join(''))+'</div>'+
        '<div class="flex gap-2">'+
        (installed?'<span class="bg-gc-yellow text-gc-dark font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 flex-1 text-center">已安装</span>'
          :'<button data-dl="'+esc(m.id)+'" class="bg-gc-cyan text-white font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 shadow-gc-btn flex-1">导入到工具</button>')+
        '</div>'+
        (demo?'<p class="text-xs font-bold text-gc-dark/40 mt-2"><i class="fa-solid fa-flask mr-1"></i>示例插件</p>':'')+
      '</div>';
    }).join('');
    renderPager(total||list.length, plugPage, pages||1);
  }
  function searchLib(kw,page){
    plugKw=kw; plugPage=page||1;
    fetch(pluginApi+'?action=plugin_search&tool='+encodeURIComponent(pluginTool)+'&kw='+encodeURIComponent(kw)+'&page='+plugPage+'&size=20').then(function(res){ return res.json(); }).then(function(d){
      if(d&&d.success){ renderLib(d.list||[],false,d.total||0,d.pages||1); }
      else{ var q=kw.toLowerCase(); var f=libDemo.filter(function(m){ return !q||(m.name+' '+(m.tags||[]).join(' ')).toLowerCase().indexOf(q)>-1; }); renderLib(f,true,f.length,1); }
    }).catch(function(){
      var q=kw.toLowerCase();
      var f=libDemo.filter(function(m){ return !q||(m.name+' '+(m.tags||[]).join(' ')).toLowerCase().indexOf(q)>-1; });
      renderLib(f,true,f.length,1);
    });
  }
  document.getElementById('jlPlugSearch').addEventListener('keydown',function(e){ if(e.key==='Enter'){ searchLib(this.value.trim(),1); } });
  document.getElementById('jlPlugLibList').addEventListener('click',function(e){
    var b=e.target.closest('[data-dl]'); if(!b) return;
    // 导入 = 下载工具目录 plugin.zip 并解压到 plugins/（安装插件库）
    plugCall('plugins_install',{}).then(function(d){
      if(d&&d.success){
        localList=d.list||[]; localIds=localList.map(function(x){return x.id;});
        renderLocal(); renderLib([],false,0,1);
        window.showToast && showToast(d.message||'插件库已更新');
        searchLib(plugKw,plugPage);
      }else{ window.showToast && showToast((d&&d.error)||'导入失败','error'); }
    });
  });
  document.querySelectorAll('.jl-plugtab').forEach(function(b){
    b.addEventListener('click',function(){
      var t=b.getAttribute('data-plugtab');
      document.querySelectorAll('.jl-plugtab').forEach(function(x){ x.className='jl-plugtab font-bold text-xs border-3 border-gc-dark rounded-xl px-3 py-1.5 shadow-gc-btn '+(x.getAttribute('data-plugtab')===t?'bg-gc-cyan text-white':'bg-white text-gc-dark hover:bg-gc-yellow/40'); });
      document.getElementById('jlPlugLocal').classList.toggle('hidden', t!=='local');
      document.getElementById('jlPlugLib').classList.toggle('hidden', t!=='lib');
    });
  });

  // ===== 设置：本机保存 =====
  function loadSettings(){ try{ return JSON.parse(localStorage.getItem(setKey)||'{}'); }catch(e){ return {}; } }
  function fillSettings(){
    var s=loadSettings();
    document.querySelectorAll('#jlSettings [data-set]').forEach(function(el){
      var k=el.getAttribute('data-set');
      if(serverSettings && serverSettings[k]!==undefined && serverSettings[k]!==''){ el.value=serverSettings[k]; }
      if(s[k]!==undefined){ el.value=s[k]; }
    });
    syncProviderFields();
  }
  // AI 通道联动：佳蓝官方只显示 API Key；OpenAI 才显示 地址/Key/模型
  function syncProviderFields(){
    var sel=document.querySelector('#jlSettings [data-set="ai_provider"]');
    var p=sel?sel.value:'jialan';
    document.querySelectorAll('#jlSettings [data-provider]').forEach(function(el){
      el.style.display=(el.getAttribute('data-provider')===p)?'':'none';
    });
  }
  // ===== 音色下拉：从本地接口 /api/tts/voices 加载 =====
  var voiceListCache=null;
  function loadVoiceOptions(){
    if(voiceListCache) return Promise.resolve(voiceListCache);
    return fetch('/api/tts/voices').then(function(r){ return r.json(); }).then(function(d){
      voiceListCache=(d&&d.data)||[];
      return voiceListCache;
    }).catch(function(){ voiceListCache=[]; return voiceListCache; });
  }
  function fillVoiceSelects(){
    loadVoiceOptions().then(function(list){
      if(!list || !list.length) return;
      document.querySelectorAll('#jlSettings select[data-set][data-voice]').forEach(function(sel){
        var mode=sel.getAttribute('data-voice')||'';
        if(!mode) return; // 非音色下拉（流式输出/自动填充等）不处理
        mode=mode||'all';
        var filter=mode==='male'?'Male':(mode==='female'?'Female':null);
        var items=list.filter(function(v){ return !filter || (v.Gender===filter); });
        // 中文优先，再按名称排序
        items.sort(function(a,b){
          var al=(a.Locale||''), bl=(b.Locale||'');
          var ac=al.indexOf('zh')===0?0:1, bc=bl.indexOf('zh')===0?0:1;
          if(ac!==bc) return ac-bc;
          return String(a.FriendlyName||a.ShortName).localeCompare(String(b.FriendlyName||b.ShortName),'zh');
        });
        var cur=sel.value;
        var html='<option value="">默认</option>';
        items.forEach(function(v){
          html+='<option value="'+esc(v.ShortName)+'">'+esc((v.FriendlyName||v.ShortName))+' ('+esc(v.ShortName)+')</option>';
        });
        sel.innerHTML=html;
        var want=cur || sel.getAttribute('data-default') || '';
        var found=want && items.some(function(v){ return v.ShortName===want; });
        if(found){ sel.value=want; }
        else if(items.length){ sel.value=items[0].ShortName; }
      });
    });
  }
  function fillForm(){
    var s=loadSettings();
    if(s.autoFill==='开启' || s.autoFill===undefined){
      document.querySelectorAll('#jlForm [name]').forEach(function(el){
        var k='f_'+el.name;
        if(s[k]!==undefined) el.value=s[k];
      });
    }
  }
  document.getElementById('jlSaveSet').addEventListener('click',function(){
    var vals={};
    document.querySelectorAll('#jlSettings [data-set]').forEach(function(el){ vals[el.getAttribute('data-set')]=el.value; });
    var s=loadSettings();
    document.querySelectorAll('#jlForm [name]').forEach(function(el){ s['f_'+el.name]=el.value; });
    localStorage.setItem(setKey,JSON.stringify(s));
    var btn=this; var old=btn.innerHTML; btn.disabled=true; btn.textContent='保存中…';
    plugCall('settings_save',{settings:vals}).then(function(r){
      btn.disabled=false; btn.innerHTML=old;
      if(r&&r.success){ window.showToast && showToast('设置已保存'); }
      else{ window.showToast && showToast((r&&r.error)||'保存失败','error'); }
    });
  });

  // AI 通道切换：联动显隐字段
  var jlProviderSel=document.querySelector('#jlSettings [data-set="ai_provider"]');
  if(jlProviderSel){ jlProviderSel.addEventListener('change',syncProviderFields); }

  // 初始化：按 URL tab 停留（刷新保持）
  var initTab=__PAGE__.initTab||'work';
  switchTab(initTab);
  loadLocal();
  fillVoiceSelects();
})();