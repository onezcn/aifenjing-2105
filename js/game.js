(async function () {
  onez.game.invoke('camera', { api: 'overview' });
  onez.game.invokeAdd('builder', async function (params) {
    if (params.api !== 'start') return;

    // ===== 多作品模式：api.php action=game 返回当前作品（workId/workStatus/voiceMap/ttsConfig/work）=====
    const res = params || {};
    const workId = res.workId || (onez.game.res && onez.game.res.workId) || '';
    const voiceMap = res.voiceMap || (onez.game.res && onez.game.res.voiceMap) || {};
    const log = function (t) { onez.game.$emit('log', { content: t }); };

    // ===== 进度浮层（play.php 提供 #jlPlayProgress）=====
    function progress(title, detail, pct) {
      const el = document.getElementById('jlPlayProgress');
      if (!el) return;
      el.style.display = 'flex';
      const t = document.getElementById('jlPlayProgressTitle');
      const d = document.getElementById('jlPlayProgressDetail');
      const f = document.getElementById('jlPlayProgressFill');
      if (t) t.textContent = title || '';
      if (d) {
        // 实时刷新：只显示最新一条，折叠换行/空白为单行，超长省略
        let txt = String(detail || '').replace(/\s+/g, ' ').trim();
        if (txt.length > 220) { txt = txt.slice(0, 219) + '…'; }
        d.textContent = txt;
      }
      if (f) f.style.width = Math.max(0, Math.min(100, Number(pct) || 0)) + '%';
    }
    function progressHide() {
      const el = document.getElementById('jlPlayProgress');
      if (el) el.style.display = 'none';
    }

    // ===== 调用 api.php 动作（onez.post 出错会自己弹窗并返回 undefined）=====
    async function api(action, payload) {
      const r = await onez.post(Object.assign({ action: action, id: workId }, payload || {}));
      if (!r || !r.success) {
        const e = new Error((r && r.error) || action + ' 失败');
        if (!r) { e.silent = true; }
        throw e;
      }
      return r;
    }

    // ===== 1. 剧本：/api/ai/script（Node 流式/一次性，服务端保证只生成一次）=====
    async function loadScript() {
      const streamOn = res.streamOutput !== undefined ? !!res.streamOutput
        : (onez.game.res && onez.game.res.streamOutput !== undefined ? !!onez.game.res.streamOutput : true);
      progress('正在生成剧本...', streamOn ? '正在连接…' : '正在生成，可能需要一两分钟，请稍候…', 5);
      const ctrl = new AbortController();
      const timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 300000);
      let timelines = null;
      let waiting = false;
      try {
        const resp = await fetch('/api/ai/script', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: workId, stream: streamOn ? 1 : 0 }),
          signal: ctrl.signal
        });
        if (!resp.ok) {
          const e = new Error('剧本接口异常：HTTP ' + resp.status);
          throw e;
        }
        const ct = resp.headers.get('content-type') || '';
        if (ct.indexOf('application/json') !== -1) {
          // 一次性（流式关闭）
          const j = await resp.json();
          if (!j.ok) { throw new Error(j.error || '剧本生成失败'); }
          timelines = j.timelines || [];
        } else {
          // 流式 SSE
          const reader = resp.body.getReader();
          const decoder = new TextDecoder();
          let buf = '';
          let full = '';
          while (true) {
            const step = await reader.read();
            if (step.done) break;
            buf += decoder.decode(step.value, { stream: true });
            let idx;
            while ((idx = buf.indexOf('\n\n')) >= 0) {
              const raw = buf.slice(0, idx);
              buf = buf.slice(idx + 2);
              const line = raw.split('\n').filter(function (l) { return l.indexOf('data:') === 0; }).join('').replace(/^data:\s*/, '').trim();
              if (!line) continue;
              let evt;
              try { evt = JSON.parse(line); } catch (e) { continue; }
              if (evt.start) { progress('正在生成剧本...', '已连接，正在构思…', 8); }
              if (evt.delta) {
                full += evt.delta;
                progress('剧本生成中...', full.slice(-120), 20);
              }
              if (evt.done) { timelines = evt.timelines || []; }
              if (evt.error) { throw new Error(evt.error); }
              if (evt.wait) { waiting = true; progress('正在生成剧本...', evt.message || '其他页面正在生成中', 10); }
            }
          }
        }
      } finally {
        clearTimeout(timer);
      }
      // 流式未直接返回 done（例如其他页面正在生成）：轮询作品直到剧本就绪
      if (!timelines && waiting) {
        progress('正在等待剧本生成...', '', 10);
        const deadline = Date.now() + 180000;
        while (Date.now() < deadline) {
          await onez.delay(1500);
          try {
            const g = await api('work_get', {});
            if (g.work && g.work.timelines && g.work.timelines.length) { timelines = g.work.timelines; break; }
          } catch (e) { /* 继续轮询 */ }
        }
      }
      if (!timelines) {
        try {
          const g = await api('work_get', {});
          if (g.work && g.work.timelines && g.work.timelines.length) { timelines = g.work.timelines; }
        } catch (e) { /* ignore */ }
      }
      if (!timelines || !timelines.length) { throw new Error('剧本为空'); }
      return timelines;
    }

    // ===== 2. 配音：断点续传（已有 tts 直接复用），按角色性别自动匹配音色 =====
    async function loadTTS(timelines) {
      let g = null;
      try { g = await api('work_get', {}); } catch (e) { /* ignore */ }
      const existing = (g && g.work && g.work.info && g.work.info.tts) || [];
      const ttsConfig = res.ttsConfig || (g && g.work && g.work.tts_config) || {};
      const rate = ttsConfig.rate || '+0%';
      const pitch = ttsConfig.pitch || '+0Hz';
      const volume = ttsConfig.volume || '+0%';
      const tts = [];
      for (let i = 0; i < timelines.length; i++) {
        const line = timelines[i] || {};
        const text = String(line.text || '').trim();
        const cached = existing[i];
        if (cached && cached.url) { tts.push(cached); continue; } // 已生成过，不重复
        if (!text) { tts.push({ url: '', duration_sec: 1, mode: 'tts' }); continue; }
        const voice = voiceMap[line.role] || voiceMap._default || 'zh-CN-XiaoxiaoNeural';
        progress('配音 ' + (i + 1) + '/' + timelines.length, line.text || '', Math.round((i / timelines.length) * 100));
        const url = '/api/tts?text=' + encodeURIComponent(text) +
          '&voice=' + encodeURIComponent(voice) +
          '&rate=' + encodeURIComponent(rate) +
          '&pitch=' + encodeURIComponent(pitch) +
          '&volume=' + encodeURIComponent(volume);
        const mp3 = await fetch(url);
        if (!mp3.ok) { throw new Error('配音请求失败：HTTP ' + mp3.status); }
        const buf = await mp3.arrayBuffer();
        const r2 = await api('work_tts', { index: i, data: toBase64(buf) });
        tts.push({ url: r2.url, duration_sec: r2.duration_sec, mode: 'tts' });
      }
      return tts;
    }

    function toBase64(buf) {
      let bin = '';
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i++) { bin += String.fromCharCode(bytes[i]); }
      return btoa(bin);
    }

    // ===== 2.5 录制完成：自动保存视频 + 截图封面（供列表展示 / 直接观看）=====
    function blobToBase64(blob) {
      return new Promise(function (resolve, reject) {
        const fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result).split(',')[1] || ''); };
        fr.onerror = function () { reject(fr.error); };
        fr.readAsDataURL(blob);
      });
    }
    function videoDuration(url) {
      return new Promise(function (resolve) {
        const v = document.createElement('video');
        v.muted = true;
        v.preload = 'metadata';
        const done = function (d) { try { v.src = ''; } catch (e) {} resolve(d || 0); };
        v.onloadedmetadata = function () { done(v.duration); };
        v.onerror = function () { done(0); };
        v.src = url;
      });
    }
    // 用引擎 PIXI v6.5 渲染器截取当前画面作为封面（比截视频帧更清晰/可靠）
    function capturePixiCover() {
      try {
        const app = onez.game && onez.game.app;
        const renderer = app && app.renderer;
        const stage = app && app.stage;
        if (!renderer || !renderer.extract || !stage) return '';
        const canvas = renderer.extract.canvas(stage);
        if (!canvas) return '';
        return canvas.toDataURL('image/jpeg', 0.85).split(',')[1] || '';
      } catch (e) { return ''; }
    }
    function captureCover(url) {
      return new Promise(function (resolve) {
        const v = document.createElement('video');
        v.muted = true;
        v.crossOrigin = 'anonymous';
        let settled = false;
        const fin = function (b64) {
          if (settled) return;
          settled = true;
          try { v.src = ''; } catch (e) {}
          resolve(b64 || '');
        };
        const draw = function () {
          try {
            const w = v.videoWidth || 640;
            const h = v.videoHeight || 360;
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(v, 0, 0, w, h);
            fin(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
          } catch (e) { fin(''); }
        };
        v.onloadedmetadata = function () {
          try { v.currentTime = Math.min(0.5, (v.duration || 1) * 0.3); } catch (e) { draw(); }
        };
        v.onseeked = draw;
        v.onerror = function () { fin(''); };
        setTimeout(function () { if (!settled) { try { draw(); } catch (e) { fin(''); } } }, 4000);
        v.src = url;
      });
    }
    async function saveRecording(workId, blob) {
      if (!blob || !blob.size) return;
      progress('正在保存视频...', '处理录制结果', 55);
      const url = URL.createObjectURL(blob);
      try {
        const duration = await videoDuration(url);
        const cover = capturePixiCover() || (await captureCover(url));
        const b64 = await blobToBase64(blob);
        progress('正在保存视频...', '上传中，请稍候…', 80);
        const r = await onez.post({
          action: 'work_video',
          id: workId,
          video_b64: b64,
          cover_b64: cover,
          duration_sec: duration,
          size: blob.size,
          mime: blob.type || 'video/webm',
        });
        if (r && r.success) {
          onez.game.$emit('log', { content: '视频已自动保存，可在历史记录查看' });
        }
      } finally {
        try { URL.revokeObjectURL(url); } catch (e) {}
        progressHide();
      }
    }

    // ===== 3. 按作品状态依次：剧本 → 配音 → 合并完整 work.json =====
    async function ensureWork() {
      const status = res.workStatus || (onez.game.res && onez.game.res.workStatus) || 'success';
      let timelines = (res.work && res.work.timelines) || (onez.game.res && onez.game.res.work && onez.game.res.work.timelines) || [];
      let info = (res.work && res.work.info) || (onez.game.res && onez.game.res.work && onez.game.res.work.info) || null;
      if (status === 'success' && timelines && timelines.length) {
        return { timelines, info }; // 已缓存：只录制/播放，不再生成
      }
      if (!workId) { throw new Error('缺少作品 ID'); }
      if (!timelines || !timelines.length) {
        timelines = await loadScript();
      }
      const tts = await loadTTS(timelines);
      progress('正在合成完整作品...', '', 95);
      const r3 = await api('work_finish', { tts: tts });
      info = (r3.work && r3.work.info) || { tts: tts };
      progressHide();
      return { timelines, info };
    }

    // ===== 4. 场景/资源/素材准备就绪以后开始执行 =====
    try {
      const { timelines, info } = await ensureWork();
      const result = {
        begin: Date.now(),
        sounds: [],
      };

      function wait() {
        return new Promise(function (resolve) {
          function check() {
            if (window.startRecord && window.stopRecord) {
              resolve();
            } else {
              setTimeout(check, 200);
            }
          }
          check();
        });
      }

      if (!onez.recorder) {
        await onez.any('game/recorder');
        if (onez.recorder && onez.recorder.hideUI) { onez.recorder.hideUI(); }
      }
      onez.game.$emit('log', { content: '正在加载资源...' });
      const assets = [];
      for (let index = 0; index < timelines.length; index++) {
        const tts = info && info.tts && info.tts[index];
        if (tts && tts.url) {
          assets.push({ type: 'sfx', url: tts.url });
        }
      }
      await onez.loadAssets({ assets });
      onez.game.$emit('log', { content: '资源加载完成' });
      onez.game.$emit('log', { content: '开始录制...' });
      onez.game.ui.hide();
      const recordMode = onez.game.res && onez.game.res.recordMode;
      if (onez.recorder && onez.recorder.start) { onez.recorder.start(); }
      await onez.delay(800);
      for (let index = 0; index < timelines.length; index++) {
        onez.game.ui.hide();
        const line = timelines[index];
        const tts = info && info.tts && info.tts[index];
        if (tts && tts.url) {
          onez.game.invoke('sound', { api: 'playSfx', url: tts.url });
        }
        const r = {
          begin: Date.now(),
          start: Date.now() - result.begin,
          text: line.text,
          sec: (tts && tts.duration_sec) || 2,
        };
        if (line.role == 'c2039') {//扫地僧
          onez.game.invoke('sound', { api: 'playSfx', url: onez.game.sfx('键盘'), times: 3 });
          onez.game.invoke('subtitle', { api: '黑屏', text: line.text, typewriter: true });
          await onez.delay(3000);
        } else {
          await onez.game.invoke('character', {
            api: 'speak',
            node: line.role,
            text: line.text,
            sec: r.sec,
            emotion: line.emotion,
          });
        }
        r.end = Date.now();
        r.t = r.end - r.begin;
        result.sounds.push(r);
      }
      await onez.delay(1000);
      onez.game.ui.show();
      if (onez.recorder && onez.recorder.stop) {
        try {
          const blob = await onez.recorder.stop();
          await saveRecording(workId, blob);
        } catch (e) {
          console.error(e);
          onez.game.$emit('log', { content: '视频自动保存失败：' + (e && e.message) });
        }
      }
      onez.game.$emit('log', { content: '录制完成' });
    } catch (e) {
      console.error(e);
      progressHide();
      onez.game.$emit('log', { content: '生成失败：' + (e && e.message) });
      if (e && !e.silent && onez.game.alert) { onez.game.alert('生成失败：' + e.message); }
    }
  });
})();
