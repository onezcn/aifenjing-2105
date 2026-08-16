onez.invokes_temp={};
onez.game.ready=async function(){
  return new Promise((resolve)=>{
    function wait(){
      let ready=true;
      for(const asset of onez.game.res?.config?.assets||[]){
        const nodeId=asset.nodeId;
        if(!onez.game.allSprites[nodeId] || onez.game.allSprites[nodeId].destroyed){
          ready=false;
          break;
        }
      }
      if(ready){
        resolve();
      }else{
        setTimeout(wait,200);
      }
    }
    wait();
  });
};
onez.game.sfx=function(name,option){
  const sfxList={
    '攻击':{url:'/static/sfx/attack.mp3'},
    '倒地':{url:'/static/sfx/death.mp3'},
    '巴掌':{url:'/static/sfx/slap.mp3'},
    '键盘':{url:'/static/sfx/keyboard.mp3'},
  }
  const sfx=sfxList[name]?.url||`/static/sfx/${name}.mp3`;
  if(sfx){
    return sfx;
  }
};
onez.game.invoke=async function(name,params){
  if(name.indexOf('/')!==-1){
    const index=name.indexOf('/');
    params.api=name.substr(index+1);
    name=name.substr(0,index);
  }
  const invokes={async asset(){// onez.debug(params);
if(onez.game.cacheAssets?.[params.nodeId]){
    const node=onez.game.cacheAssets[params.nodeId].click;
    return node({
        menuName:params.menuName,
        by:'invoke',
    });
}},async charge(){onez.$emit('event',{token:'page2',key:'user/charge?from=invoke',title:'积分充值'});},async credit(){onez.game.$emit('user.credit',params);},async debug(){const type=params.type;
if(type=='editor'){
  let url='http://127.0.0.1/any/page.php?path=admin%2Feditor&type=io';
  if(params.path){
    url+=`&$path=${encodeURIComponent(params.path)}`;
  }
  if(params.file){
    url+=`&filename=${encodeURIComponent(params.file)}`;
    if(!params.path){
      let o=params.file.replace(/\\/g,'/').split('/').reverse();
      o.shift();
      url+=`&$path=${encodeURIComponent(o.reverse().join('/'))}`;
    }
  }
  window.open(url,'','width=1600,height=900');
}else{
  onez.post({action:'debug',...params});
}},async game(){const type=params.type;
if(type=='reload'){
  onez.game.play({mode:onez.game.gameId});
}else if(type=='emit'){
  onez.game.$emit(params.eventName,params.params);
}},async on_file(){onez.debug('on_file',params);
},async on_message(){onez.debug('on_message',params);
},async page(){onez.debug(params);
onez.ui.page({key:'item_page',params});},async pay(){onez.post({action:'pay',...params}).then((data)=>{
    if(!data?.price){
        return;
    }
    onez.ui.pay({
      async onAction(d) {
        if(d.action==='recharge'){
          onez.$emit('event',{token:'page2',key:'user/charge?from=credit',title:'积分充值'});
          return;
        }
        const r=await onez.post({...params,...d,method:d.action,action:'pay.confirm'});
        if(!r.success && r.message){
          // onez.ui.alert(r.message);
          onez.game.invoke('pay',{id:params.id});
          return;
        }
      },
      balance: data.credit,
      amount: data.price,
    });
  });},async say(){const text=params.text;
if(!text){
    return;
}
if(onez.game.self){
  onez.game.self.say(text);
}

const payload={
  action:'game.chat',
  userid:onez.game.userid||'',
  text,
};
onez.live.emit('sendmsg',payload,onez.game?.gameId);
onez.post({
  action:'say',
  gameId:onez.game.gameId,
  payload,
});},async actions(){const {api}=params;
await onez.any('game/actions');
const actions=onez.game.actions;
if(api=='log'){
  actions.log({...params,user:params.user||'system',show:true});
}},async ani(){const ani = await onez.any("game/ani");

const { node, api } = params;
const sprite = onez.game.getSprite(node);

if (api === "breathe") {
  if(!sprite){
    return;
  }
  ani.breat(sprite, { speed: params.speed ?? 0.02 });
  return { status: "ok", api };
}

if (api === "removeBg") {
  if(!sprite){
    return;
  }
  ani.removeBackground(sprite);
  return { status: "ok", api };
}

const toInput = params.to;
const to = typeof toInput === "string" ? onez.game.getSprite(toInput) : toInput;

const {
  preset,
  trajectory,
  duration,
  ease,
  follow,
  trail,
  particles,
  afterimage,
  height,
  amplitude,
  autoRotate,
} = params;

const cfg = {};
if (preset) cfg.preset = preset;
if (trajectory) cfg._traj = trajectory;
cfg.to = to;

if (duration) cfg.duration = duration;
if (ease) cfg.ease = ease;
if (follow === true) cfg.followTarget = true;
if (autoRotate !== undefined) cfg.autoRotate = autoRotate;
if (height !== undefined) cfg.height = height;
if (amplitude !== undefined) cfg.amplitude = amplitude;

if (trail === true) cfg.trail = {};
else if (trail && typeof trail === "object") cfg.trail = trail;

if (particles) {
  if (particles === true) cfg.particles = {};
  else if (typeof particles === "string") cfg.particles = { type: particles };
  else cfg.particles = particles;
}

if (afterimage === true) cfg.afterimage = {};
else if (afterimage && typeof afterimage === "object") cfg.afterimage = afterimage;

const result = ani.moveto(sprite, cfg);
return { status: "started", api: "move", stop: result.stop };},async asset(){const {api}=params;
if(api=='npc'){
  const node=onez.game.getSprite(params.name,true,true);
  if(onez.game.cacheAssets?.[node]){
    const node=onez.game.cacheAssets[node].click;
    return node({
        menuName:params.menuName,
        by:'invoke',
    });
  }
}},async camera(){const camera = await onez.any("game/camera");
onez.debug(params);

const { api, node } = params;

if (api === "follow") {
  const sprite = onez.game.getSprite(node);
  onez.debug(node,sprite);
  camera.follow(sprite);
  return { status: "ok", api };
}

if (api === "unfollow") {
  camera.unfollow();
  return { status: "ok", api };
}
if (api === "overview") {
  camera.overview();
  return { status: "ok", api };
}

if (api === "focusOn") {
  const sprite = onez.game.getSprite(node);
  let x = params.x || sprite?.x || 0;
  let y = params.y || sprite?.y || 0;
  if(params.node){
    let r=onez.game.point.spriteXY(params.node,params.is_hero??false,false);
    x=r.x;
    y=r.y;
  }
  const zoomLevel = params.zoomLevel || 1;
  const animate = params.animate ?? true;
  camera.focusOn(x, y, zoomLevel, animate);
  return { status: "ok", api };
}

if (api === "shake") {
  const power = params.power || 20;
  camera.shake(power);
  return { status: "ok", api };
}

if (api === "setDarkness") {
  const level = params.level ?? 0;
  const duration = params.duration || 1;
  camera.setDarkness(level, duration);
  return { status: "ok", api };
}

if (api === "setFollowPreset") {
  const name = params.name || "cinematic";
  camera.setFollowPreset(name);
  return { status: "ok", api };
}

if (api === "setInteractive") {
  const enabled = params.enabled ?? true;
  camera.setInteractive(enabled);
  return { status: "ok", api };
}

const parsePoints = raw => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const value = JSON.parse(raw);
      if (Array.isArray(value)) return value;
    } catch (e) {}
  }
  return [];
};

if (api === "sweepPoints") {
  const points = parsePoints(params.points || params.list);
  if (!points.length) return { status: "error", api, message: "points is required" };
  camera.sweepPoints(points, {
    duration: Number(params.duration) || 4000,
    zoom: params.zoom != null ? Number(params.zoom) : 2,
    loop: params.loop !== false,
    ease: params.ease || undefined,
    alpha: params.alpha != null ? Number(params.alpha) : undefined,
    avoidEdges: params.avoidEdges !== false,
    edgeMargin: params.edgeMargin != null ? Number(params.edgeMargin) : undefined,
  });
  return { status: "ok", api };
}

if (api === "setSpotlight") {
  if(params.node){
    let {x,y}=onez.game.point.spriteXY(params.node,params.is_hero??false,false);
    params.x=x;
    params.y=y;
  }
  camera.setSpotlight(
    Number(params.x) || 0,
    Number(params.y) || 0,
    Number(params.r) || 100,
    params.alpha != null ? Number(params.alpha) : 0.96
  );
  return { status: "ok", api };
}

if (api === "clearSpotlight") {
  camera.clearSpotlight(Number(params.duration) || 0.3);
  return { status: "ok", api };
}

throw new Error(`Unknown API: ${api}`);
},async character(){const { api,node,sec } = params;
const sprite=onez.game.getSprite(node);
if(!sprite){
  if(sec){
    await onez.delay(sec*1000);
  }
  return;
}
let {x,y}=sprite;
if(sprite){
  sprite.setHead||(sprite.setHead=function(){});
  sprite.play||(sprite.play=function(){});
  sprite.setTalk||(sprite.setTalk=function(){});
}

const offsetY=-800*sprite.scale.y;
y+=offsetY;
if(api=='speak'){//讲话
  const text=params.text;
  if(params.emotion && params.emotion!='normal'){
    sprite?.setHead(params.emotion);
    // await onez.delay(500);
  }else{
    sprite?.setHead('default');
  }
  sprite?.play('stand',{talk:true});
  // sprite?.setTalk(true);
  // onez.debug(x,y,sprite);
  const prevFollow = onez.game.camera?._followTarget || onez.game.mainRole || null;
  const targetY = y + (Number(params.offsetY) || 0);
  const screen = onez.game.app.screen;
  const isScreenCenter = Math.abs(x - screen.width / 2) < screen.width * 0.1
    && Math.abs(targetY - screen.height / 2) < screen.height * 0.1;
  if (!isScreenCenter) {
    onez.game.camera.focusOn(x, targetY,2.0,true,100);
  }
  onez.game.camera.unfollow();
  // onez.game.camera.viewport.setZoom(2.0, true);
  // onez.game.camera.viewport.moveCenter(x, y);

  if(params.emotion=='shock'){
    onez.game.camera.shake();
  }
  
  const mysec=sec||2;
  if(text){
    onez.game.invoke('subtitle',{
      api: 'karaoke',
      text,
      position:'bottom',
      duration:mysec
    });
  }

  await onez.delay(mysec*1000-500);
  sprite?.setTalk(false);
  sprite?.setHead('default');
  // onez.game.camera.viewport.setZoom(2.0, true);
  // onez.game.camera.viewport.moveCenter(x, y);
  // await onez.delay(800);
  // if (prevFollow && !prevFollow.destroyed) {
  //   onez.game.camera.follow(prevFollow);
  // }
  onez.game.invoke('subtitle',{api:'hide'});
}else if(api=='attack'){
  onez.game.camera.focusOn(x, y, 1.5, true);
  onez.game.camera.shake();
  sprite?.play('attack',{once:true});
  onez.game.invoke('sound',{api:'playSfx',url:onez.game.sfx('攻击')});
  await onez.delay(800);
  sprite?.play('stand',{});

  //有被攻击对象
  if(params.target){
    await onez.game.invoke('character',{api:'hit',node:params.target});
  }

}else if(api=='hit'){//物理攻击
  onez.game.camera.focusOn(x, y, 1.5, true);
  onez.game.camera.shake();
  // onez.game.invoke('ani',{api:'breathe',node});
  sprite?.showDamage(`${onez.rand(-1000,-100)}`);
}else if(api=='slap'){//打巴掌
  onez.game.camera.focusOn(x, y, 1.5, true);
  onez.game.camera.shake();
  sprite?.play('attack',{once:true,rate:10});
  onez.game.invoke('sound',{api:'playSfx',url:onez.game.sfx('巴掌')});
}else if(api=='death'){
  x+=200;
  onez.game.camera.focusOn(x, y, 1.5, true);
  sprite?.play('death',{once:true,rate:10});
  onez.game.invoke('sound',{api:'playSfx',url:onez.game.sfx('倒地')});
}else if(api=='walkTo'){
  let {x,y}=params;
  let speed=params.speed||800;
  if(params.target){
    const target=onez.game.getSprite(params.target,true);
    if(target){
      x=Math.ceil(target.x)/32;
      y=Math.ceil((target.y-800*target.scale.y)/32);
    }
    // onez.debug(params.target,target,target.x,target.y);
  }
  // onez.debug({api:'moveToCell',target:node,col:x,row:y,speed});
  onez.game.invoke('move',{api:'moveToCell',target:node,col:x,row:y,speed});

}
},async hud(){const { api } = params;

if (api === "show") {
  const result = await onez.any("game/hud",params);
  return { status: "started", api, result };
}

if (api === "grid") {
  params.mode='grid';
  const result = await onez.any("game/hud",params);
  return { status: "started", api, result };
}

if (api === "hide") {
  onez.game?.lastHUD?.hide();
  return { status: "ok", api };
}

},async move(){if(!onez.game.move){
  await onez.any('game/move',{
    game:onez.game,
    runtimeOnly:true,
    __runtimeUsers:true,
  });
}
const move = onez.game.move;

const { api } = params;

// Helper: resolve sprite from target parameter
const getSprite = (t) => {
  if (!t) return onez.game.mainRole;
  if (typeof t === 'string') return onez.game.getSprite(t);
  if (t && typeof t === 'object' && (t.position || t.x !== undefined)) return t;
  return onez.game.mainRole;
};

if (api === 'moveToWorld') {
  const sprite = getSprite(params.target);
  const x = Number(params.x);
  const y = Number(params.y);
  if (!sprite || !Number.isFinite(x) || !Number.isFinite(y)) return;
  move.moveToWorld(sprite, x, y, params);
  return { status: 'ok', api };
}

if (api === 'moveToLocal') {
  const sprite = getSprite(params.target);
  const x = Number(params.x);
  const y = Number(params.y);
  if (!sprite || !Number.isFinite(x) || !Number.isFinite(y)) return;
  move.moveToLocal(sprite, x, y, params);
  return { status: 'ok', api };
}

if (api === 'moveToCell') {
  const sprite = getSprite(params.target);
  const x = Math.floor(Number(params.col) || params.cellX || params.x);
  const y = Math.floor(Number(params.row) || params.cellY || params.y);
  if (!sprite || !Number.isFinite(x) || !Number.isFinite(y)) return;
  
  move.moveToCell(sprite, { x, y }, params);
  return { status: 'ok', api };
}

if (api === 'drive') {
  const sprite = getSprite(params.target);
  const x = Number(params.x);
  const y = Number(params.y);
  if (!sprite || !Number.isFinite(x) || !Number.isFinite(y)) return;
  move.drive(sprite, x, y, params);
  return { status: 'ok', api };
}

if (api === 'driveToWorld') {
  const sprite = getSprite(params.target);
  const x = Number(params.x);
  const y = Number(params.y);
  if (!sprite || !Number.isFinite(x) || !Number.isFinite(y)) return;
  move.driveToWorld(sprite, x, y, params);
  return { status: 'ok', api };
}

if (api === 'driveToLocal') {
  const sprite = getSprite(params.target);
  const x = Number(params.x);
  const y = Number(params.y);
  if (!sprite || !Number.isFinite(x) || !Number.isFinite(y)) return;
  move.driveToLocal(sprite, x, y, params);
  return { status: 'ok', api };
}

if (api === 'driveToCell') {
  const sprite = getSprite(params.target);
  const x = Math.floor(Number(params.col) || params.cellX || params.x);
  const y = Math.floor(Number(params.row) || params.cellY || params.y);
  if (!sprite || !Number.isFinite(x) || !Number.isFinite(y)) return;
  move.driveToCell(sprite,  x, y , params);
  return { status: 'ok', api };
}

if (api === 'stop') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  move.stop(sprite);
  return { status: 'ok', api };
}

if (api === 'stopRoute') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  move.stopRoute(sprite);
  return { status: 'ok', api };
}

if (api === 'moveRoute') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const points = Array.isArray(params.points) ? params.points : [];
  if (!points.length) return;
  const option = {};
  if (params.loop != null) option.loop = !!params.loop;
  if (params.pingPong != null) option.pingPong = !!params.pingPong;
  if (params.delay != null) option.delay = Number(params.delay);
  if (params.speed != null) option.speed = Number(params.speed);
  if (params.autoRotate != null) option.autoRotate = !!params.autoRotate;
  if (params.drawCurve != null) option.drawCurve = !!params.drawCurve;
  move.moveRoute(sprite, points, option);
  return { status: 'ok', api };
}

},async sound(){const { api } = params;

if (api === 'playBgm') {
  params.type='bgm';
  await onez.any('game/sound',params);
  return { status: 'ok', api };
}

if (api === 'stopBgm') {
  params.type='bgm';
  params.url='';
  params.semantic='';
  await onez.any('game/sound',params);
  return { status: 'ok', api };
}

if (api === 'playTTS') {
  params.type='tts';
  await onez.any('game/sound',params);
  return { status: 'ok', api };
}

if (api === 'playSfx') {
  params.type='sfx';
  await onez.any('game/sound',params);
  return { status: 'ok', api };
}

if (api === 'stopSfx') {
  params.type='sfx';
  await onez.any('game/sound',params);
  return { status: 'ok', api };
}

if (api === 'pauseBgm') {
  params.type='bgm.pause';
  await onez.any('game/sound',params);
  return { status: 'ok', api };
}

if (api === 'resumeBgm') {
  params.type='bgm.resume';
  await onez.any('game/sound',params);
  return { status: 'ok', api };
}

},async status(){if(!onez.status){
  await onez.any('game/status');
}
const status = onez.status;
// onez.debug(params);

const { api } = params;

// Helper: resolve sprite from target parameter
const getSprite = (t) => {
  if (!t) return null;
  if (typeof t === 'string') return onez.game.getSprite(t);
  if (t && typeof t === 'object' && (t.position || t.x !== undefined)) return t;
  return null;
};

if (api === 'setEffect') {
  const target = getSprite(params.target);
  if (!target) return;
  const effect = {};
  if (params.effect) effect.effect = String(params.effect);
  if (params.effects) effect.effects = Array.isArray(params.effects) ? params.effects : String(params.effects).split(',').filter(Boolean);
  if (params.type) effect.type = String(params.type);
  if (params.durationMs !== undefined) effect.durationMs = Number(params.durationMs);
  if (params.permanent !== undefined) effect.permanent = !!params.permanent;
  const option = {};
  if (params.key) option.key = String(params.key);
  if (params.name) option.name = String(params.name);
  if (params.layout) option.layout = String(params.layout);
  status.setEffect(target, effect, option);
  return { status: 'ok', api };
}

if (api === 'addExp') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const value = Number(params.value) || 0;
  const option = {};
  if (params.duration) option.duration = Number(params.duration);
  if (params.layout) option.layout = String(params.layout);
  status.addExp(sprite, value, option);
  return { status: 'ok', api };
}

if (api === 'playSequence') {
  const target = getSprite(params.target);
  if (!target) return;
  const stepsRaw = params.steps;
  const steps = Array.isArray(stepsRaw) ? stepsRaw : (typeof stepsRaw === 'string' ? JSON.parse(stepsRaw) : []);
  if (!steps.length) return;
  const option = {};
  if (params.key) option.key = String(params.key);
  if (params.loop) option.loop = !!params.loop;
  if (params.defaultWaitMs) option.defaultWaitMs = Number(params.defaultWaitMs);
  if (params.layout) option.layout = String(params.layout);
  if (params.persist) option.persist = !!params.persist;
  if (params.sync) option.sync = !!params.sync;
  if (params.offsetX) option.offsetX = Number(params.offsetX);
  if (params.offsetY) option.offsetY = Number(params.offsetY);
  if (params.followRotation) option.followRotation = !!params.followRotation;
  if (params.slot) option.slot = String(params.slot);
  status.playSequence(target, steps, option);
  return { status: 'ok', api };
}

if (api === 'showDamage') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const damage = Number(params.damage) || 0;
  const option = {};
  if (params.layout) option.layout = String(params.layout);
  status.showCombatText(sprite, -damage, option);
  return { status: 'ok', api };
}

if (api === 'showHeal') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const heal = Number(params.heal) || 0;
  const option = {};
  if (params.layout) option.layout = String(params.layout);
  status.showCombatText(sprite, heal, option);
  return { status: 'ok', api };
}

if (api === 'addScore') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const score = Number(params.score) || 0;
  const option = {};
  if (params.layout) option.layout = String(params.layout);
  status.addScore(sprite, score, option);
  return { status: 'ok', api };
}

if (api === 'setHealthBar') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const value = Number(params.value) || 0;
  const max = Number(params.max) || 100;
  const option = { value, max };
  if (params.layout) option.layout = String(params.layout);
  status.setHealthBar(sprite, option);
  return { status: 'ok', api };
}

if (api === 'setNickname') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const name = String(params.name) || '';
  const option = {};
  if (params.layout) option.layout = String(params.layout);
  status.setNickname(sprite, name, option);
  return { status: 'ok', api };
}

if (api === 'showSpeech') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const text = String(params.text) || '';
  const option = {};
  if (params.layout) option.layout = String(params.layout);
  status.showSpeech(sprite, text, option);
  return { status: 'ok', api };
}

if (api === 'attack') {
  const sprite = getSprite(params.target);
  if (!sprite) return;
  const to = params.to ? (typeof params.to === 'string' ? onez.game.getSprite(params.to) : params.to) : null;
  const option = {};
  if (params.duration) option.duration = Number(params.duration);
  if (params.followTarget) option.followTarget = !!params.followTarget;
  status.attack(sprite, to, option);
  return { status: 'ok', api };
}

throw new Error('Unknown API: ' + api);
},async subtitle(){
const { api, text } = params;
if (api === 'titleCard') {
  let texts = params.texts;
  if (typeof texts === 'string') {
    try {
      const parsed = JSON.parse(texts);
      texts = Array.isArray(parsed) ? parsed : [parsed];
    } catch (e) {
      texts = [{ text: texts }];
    }
  }
  if (!Array.isArray(texts)) {
    texts = [texts];
  }
  if (!texts.length && text != null) {
    texts = [{ text }];
  }
  const option = { ...params,type: 'titleCard', texts };
  if (params.spacing !== undefined) option.spacing = Number(params.spacing);
  if (params.backgroundAlpha !== undefined) option.backgroundAlpha = Number(params.backgroundAlpha);
  onez.any('game/subtitle', option);
  return { status: 'ok', api };
}

if (api === 'hide') {
  onez.any('game/subtitle',{});
  return { status: 'ok', api };
}
const option = {
  type:api,
  text
};
if (params.type) option.type = String(params.type);
if (params.effect) option.effect = String(params.effect);
if (params.position) option.position = String(params.position);
if (params.duration !== undefined) option.duration = Number(params.duration);
if (params.fontSize) option.fontSize = Number(params.fontSize);
if (params.color) option.color = String(params.color);
if (params.stroke) option.stroke = String(params.stroke);
if (params.typewriter !== undefined) option.typewriter = params.typewriter === true || params.typewriter === 'true' || params.typewriter === 1;
if (params.background !== undefined) option.background = params.background === true || params.background === 'true' || params.background === 1;
onez.any('game/subtitle',option);
return { status: 'ok', api };
}};
  let result;
  if(invokes[name]){
    result=await invokes[name](params);
  }else if(onez.invokes_temp[name]){
    result=await onez.invokes_temp[name](params);
  }else{
    if(['log','hud','task'].includes(name)){
      return;
    }
    result=await onez.post({action:'invoke.call',name,params});
    if(result.code){
      onez.invokes_temp[name]=new Function(`return (async()=>{const params=arguments[0];${result.code}})()`);
      result=await onez.invokes_temp[name](params);
    }else if(result.invoke){
      result=await onez.game.invoke(result.invoke.name,result.invoke.params);
    }
  }
  return result;
};
onez.game.invokeAdd=function(name,func){
  onez.invokes_temp[name]=func;
};

if(!window.is_on_message){
  window.is_on_message=true;
  window.addEventListener('message', (e) => {
    let msg = e.data;
    if(typeof msg=='string'){
      msg=JSON.parse(msg);
    }
    onez.game.invoke('on_message',msg||{});
  });
}

onez.game.invokeAdd('jump',async function(params){
  onez.game.play({
    gameId:params.gameId||onez.game.gameId,
    mapId:params.mapId||params.map,
  });
});
onez.game.invokeAdd('goto',async function(params){
  onez.game.play({
    gameId:params.gameId||onez.game.gameId,
    mapId:params.mapId||params.map,
  });
});