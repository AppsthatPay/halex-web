/* ZINIUM browser persistence: IndexedDB only, this device/browser.
   No backend, no network, no keys/funds. Export/import is owner JSON. */
(function(root){'use strict';
var DB='zinium5-workstation',VER=1,STORE='kv';
function open(){return new Promise(function(res,rej){
 if(!root.indexedDB)return rej(new Error('IndexedDB unavailable in this browser'));
 var r=root.indexedDB.open(DB,VER);
 r.onupgradeneeded=function(){if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};
 r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)};});}
async function tx(mode,fn){var db=await open();return new Promise(function(res,rej){
 var t=db.transaction(STORE,mode),s=t.objectStore(STORE),req=fn(s);
 req.onsuccess=function(){res(req.result)};req.onerror=function(){rej(req.error)};
 t.oncomplete=function(){db.close()};t.onerror=function(){rej(t.error)};});}
var api={
 available:function(){return !!root.indexedDB},
 saveSnapshot:function(snap){return tx('readwrite',function(s){return s.put(snap,'snapshot')})},
 loadSnapshot:function(){return tx('readonly',function(s){return s.get('snapshot')})},
 saveAudit:function(audit){return tx('readwrite',function(s){return s.put(audit,'audit')})},
 loadAudit:function(){return tx('readonly',function(s){return s.get('audit')})},
 clear:function(){return tx('readwrite',function(s){return s.clear()})}
};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ZiniumPersist=api;
})(typeof window!=='undefined'?window:this);
