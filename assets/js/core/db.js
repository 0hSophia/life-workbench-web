/* ==========================================================================
   心妍的工作台 · IndexedDB 照片仓库
   照片体积大，单独存 IndexedDB；其它结构化数据在 localStorage
   ========================================================================== */
(function (global) {
  'use strict';
  var ZW = global.ZW = global.ZW || {};
  var DB_NAME = 'xinyan-workbench';
  var DB_VERSION = 1;
  var STORE = 'photos';
  var dbp = null;
  var memoryFallback = null;

  function openDB() {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve, reject) {
      if (!global.indexedDB) { reject(new Error('浏览器不支持 IndexedDB')); return; }
      var req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('IndexedDB 打开失败')); };
      req.onblocked = function () { reject(new Error('IndexedDB 被其它标签页占用，请关闭其它页面后刷新')); };
    });
    return dbp;
  }

  function tx(mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, mode);
        var store = t.objectStore(STORE);
        var result;
        try { result = fn(store); } catch (e) { reject(e); return; }
        t.oncomplete = function () { resolve(result && result.__req ? result.__req.result : result); };
        t.onerror = function () { reject(t.error || new Error('照片存储失败')); };
        t.onabort = function () { reject(t.error || new Error('照片存储被中止')); };
      });
    });
  }

  function reqOf(request) { return { __req: request }; }

  var db = ZW.db = {
    put: function (id, record) {
      return tx('readwrite', function (store) { return reqOf(store.put(record, id)); });
    },
    get: function (id) {
      return tx('readonly', function (store) { return reqOf(store.get(id)); });
    },
    del: function (id) {
      return tx('readwrite', function (store) { return reqOf(store.delete(id)); });
    },
    keys: function () {
      return tx('readonly', function (store) { return reqOf(store.getAllKeys()); });
    },
    clear: function () {
      return tx('readwrite', function (store) { return reqOf(store.clear()); });
    },
    all: function () {
      return openDB().then(function (d) {
        return new Promise(function (resolve, reject) {
          var t = d.transaction(STORE, 'readonly');
          var store = t.objectStore(STORE);
          var keysReq = store.getAllKeys();
          var valsReq = store.getAll();
          t.oncomplete = function () {
            var out = {};
            keysReq.result.forEach(function (k, i) { out[k] = valsReq.result[i]; });
            resolve(out);
          };
          t.onerror = function () { reject(t.error); };
        });
      });
    }
  };

  /* ---------------------------- 图片压缩 ---------------------------- */
  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('图片读取失败，请换一张试试')); };
      img.src = url;
    });
  }

  function drawScaled(img, maxDim, quality) {
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    var scale = Math.min(1, maxDim / Math.max(w, h));
    var cw = Math.max(1, Math.round(w * scale));
    var ch = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    return { data: canvas.toDataURL('image/jpeg', quality), w: cw, h: ch, bytes: Math.round(cw * ch * 0.6) };
  }

  var photos = ZW.photos = {
    /* 从文件对象生成并保存照片，返回元信息（同时写入 state.photos） */
    add: function (file, meta) {
      meta = meta || {};
      if (!file) return Promise.reject(new Error('没有选择图片'));
      if (!/^image\//.test(file.type)) return Promise.reject(new Error('只支持图片文件'));
      return loadImageFromFile(file).then(function (img) {
        var full = drawScaled(img, 1600, 0.82);
        var thumb = drawScaled(img, 420, 0.72);
        var id = ZW.utils.uid('photo');
        var record = {
          data: full.data,
          thumb: thumb.data,
          w: full.w,
          h: full.h,
          bytes: Math.round(file.size || 0),
          createdAt: new Date().toISOString()
        };
        return db.put(id, record).then(function () {
          var info = {
            id: id,
            module: meta.module || 'photos',
            date: meta.date || ZW.utils.todayKey(),
            caption: meta.caption || '',
            tags: meta.tags || [],
            star: !!meta.star,
            mood: meta.mood || '',
            note: meta.note || '',
            linkedId: meta.linkedId || '',
            w: full.w,
            h: full.h,
            bytes: record.bytes,
            createdAt: record.createdAt
          };
          ZW.state.photos.unshift(info);
          ZW.save(true);
          ZW.bus.emit('photo-added', info);
          return info;
        });
      }).catch(function (err) {
        if (memoryFallback) {
          memoryFallback = memoryFallback || {};
          return Promise.reject(err);
        }
        throw err;
      });
    },
    thumbURL: function (id) {
      return db.get(id).then(function (rec) { return rec ? rec.thumb : ''; });
    },
    fullURL: function (id) {
      return db.get(id).then(function (rec) { return rec ? rec.data : ''; });
    },
    remove: function (id) {
      return db.del(id).then(function () {
        ZW.state.photos = ZW.state.photos.filter(function (p) { return p.id !== id; });
        ZW.save(true);
        ZW.bus.emit('photo-removed', id);
      });
    },
    removeMany: function (ids) {
      return Promise.all(ids.map(function (id) { return db.del(id); })).then(function () {
        ZW.state.photos = ZW.state.photos.filter(function (p) { return ids.indexOf(p.id) === -1; });
        ZW.save(true);
        ZW.bus.emit('photo-removed', ids);
      });
    },
    list: function (filter) {
      var arr = ZW.state.photos || [];
      if (!filter) return arr;
      return arr.filter(function (p) {
        if (filter.module && p.module !== filter.module) return false;
        if (filter.month && p.date.slice(0, 7) !== filter.month) return false;
        if (filter.tag && (p.tags || []).indexOf(filter.tag) === -1) return false;
        if (filter.star && !p.star) return false;
        return true;
      });
    },
    byModule: function (mod) {
      return (ZW.state.photos || []).filter(function (p) { return p.module === mod; });
    },
    count: function (mod) {
      return mod ? ZW.photos.byModule(mod).length : (ZW.state.photos || []).length;
    }
  };
  ZW.photo = photos;

  /* 把缩略图异步挂到 <img data-photo="id"> 上 */
  ZW.hydratePhotos = function (root) {
    var scope = root || document;
    var imgs = scope.querySelectorAll('img[data-photo]');
    Array.prototype.forEach.call(imgs, function (img) {
      if (img.dataset.hydrated) return;
      img.dataset.hydrated = '1';
      photos.thumbURL(img.dataset.photo).then(function (url) {
        if (url) img.src = url;
      }).catch(function () {});
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
