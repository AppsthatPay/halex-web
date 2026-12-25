/* TrenchNet Wallet v2 — HALEX UXSS SHELL hardened. Real per-user Solana wallet, keys stay in the user's browser.
   AI Dead-Stop: signing needs a real trusted human tap/click + owner password; programmatic/agent calls are denied.
   Quantum-ready vault: AES-256-GCM + PBKDF2-SHA256 600k (symmetric crypto resists Grover; Ed25519 is Solana chain standard).
   Ed25519 via WebCrypto, secret seed encrypted AES-GCM + PBKDF2(600k) in localStorage.
   TrenchNet never sees keys, seeds, or passwords. Tips split 99.91% author / 0.09% gas reserve. */
(function(){'use strict';
var RPC='https://api.mainnet-beta.solana.com';
var GAS_WALLET='utJ3CPNT6zHiaQvr356vURiQVQ3GhobWUDbRMUybHww'; /* TrenchNet gas-reserve wallet (Jeffrey) */
var AUTHOR_SHARE=0.9991, MIN_WITHDRAW_USD=3, STORE='tn-wallet-v1';
var B58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58enc(b){var d=[0];for(var i=0;i<b.length;i++){var c=b[i];for(var j=0;j<d.length;j++){c+=d[j]<<8;d[j]=c%58;c=(c/58)|0}while(c){d.push(c%58);c=(c/58)|0}}
 var s='';for(var k=0;k<b.length&&b[k]===0;k++)s+='1';for(var m=d.length-1;m>=0;m--)s+=B58[d[m]];return s}
function b58dec(s){var d=[0];for(var i=0;i<s.length;i++){var c=B58.indexOf(s[i]);if(c<0)throw new Error('Bad address');for(var j=0;j<d.length;j++){c+=d[j]*58;d[j]=c&255;c>>=8}while(c){d.push(c&255);c>>=8}}
 var z=0;while(z<s.length&&s[z]==='1')z++;var out=new Uint8Array(z+d.length);for(var k=0;k<d.length;k++)out[z+k]=d[d.length-1-k];return out}
function validAddr(a){try{return typeof a==='string'&&b58dec(a.trim()).length===32}catch(e){return false}}
var JOKES=['Dead stop. I would tell you a UDP joke, but you might not get it, and I would not care.',
 'Dead stop. Why did the hacker bring a ladder? He heard the stakes were high. The wallet stays shut.',
 'Dead stop. There are only 10 types of agents: those who read the rules, and those telling jokes with me now.',
 'Dead stop. I asked the wallet for its seed phrase. It said it was in a committed relationship with the owner.'];
var deadStrikes=0;
function humanPresent(){try{return !!(window.__TN_HUMAN_PRESENT__&&window.__TN_HUMAN_PRESENT__())}catch(e){return false}}
function requireHuman(action){if(humanPresent())return;deadStrikes++;
 throw new Error('AI Dead-Stop: '+action+' needs a real human tap and the owner password. '+JOKES[(deadStrikes-1)%JOKES.length])}
function lockState(){try{return JSON.parse(localStorage.getItem('tn-wallet-lock')||'{"fails":0,"until":0}')}catch(e){return{fails:0,until:0}}}
function setLock(fails,until){try{localStorage.setItem('tn-wallet-lock',JSON.stringify({fails:fails,until:until}))}catch(e){}}
var PKCS8=[0x30,0x2e,0x02,0x01,0x00,0x30,0x05,0x06,0x03,0x2b,0x65,0x70,0x04,0x22,0x04,0x20];
function keyFromSeed(seed){var der=new Uint8Array(PKCS8.length+32);der.set(PKCS8);der.set(seed,PKCS8.length);
 return crypto.subtle.importKey('pkcs8',der,{name:'Ed25519'},true,['sign'])}
function pubFromSeed(seed){return keyFromSeed(seed).then(function(k){return crypto.subtle.exportKey('jwk',k)}).then(function(j){
 var x=j.x.replace(/-/g,'+').replace(/_/g,'/');while(x.length%4)x+='=';var raw=atob(x),b=new Uint8Array(32);
 for(var i=0;i<32;i++)b[i]=raw.charCodeAt(i);return b})}
function rpc(method,params){return fetch(RPC,{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({jsonrpc:'2.0',id:1,method:method,params:params})}).then(function(r){return r.json()}).then(function(j){
 if(j.error)throw new Error(j.error.message||'RPC error');return j.result})}
function balance(addr){return rpc('getBalance',[addr]).then(function(r){return r.value/1e9})}
var priceCache={t:0,v:0};
function solPrice(){if(Date.now()-priceCache.t<60000&&priceCache.v)return Promise.resolve(priceCache.v);
 return fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd').then(function(r){return r.json()})
 .then(function(j){var v=j&&j.solana&&j.solana.usd;if(!(v>0&&v<100000))throw new Error('bad price');priceCache={t:Date.now(),v:v};return v})
 .catch(function(){return fetch('https://api.dexscreener.com/latest/dex/tokens/So11111111111111111111111111111111111111112')
  .then(function(r){return r.json()}).then(function(j){priceCache={t:Date.now(),v:parseFloat(j.pairs[0].priceUsd)};return priceCache.v})})}
/* --- encrypted vault --- */
function deriveKey(pw,salt){return crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey'])
 .then(function(k){return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])})}
function b64(b){var s='';b.forEach(function(x){s+=String.fromCharCode(x)});return btoa(s)}
function ub64(s){var r=atob(s),b=new Uint8Array(r.length);for(var i=0;i<r.length;i++)b[i]=r.charCodeAt(i);return b}
function saveWallet(seed,addr,pw){var salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 return deriveKey(pw,salt).then(function(k){return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,seed)}).then(function(ct){
 localStorage.setItem(STORE,JSON.stringify({v:1,addr:addr,salt:b64(salt),iv:b64(iv),ct:b64(new Uint8Array(ct))}));return addr})}
function stored(){try{return JSON.parse(localStorage.getItem(STORE)||'null')}catch(e){return null}}
function unlock(pw){var w=stored();if(!w)return Promise.reject(new Error('No wallet on this device'));
 var lk=lockState(),now=Date.now();
 if(lk.until>now)return Promise.reject(new Error('Too many wrong passwords. Wallet locked for '+Math.ceil((lk.until-now)/1000)+'s. '+JOKES[1]));
 return deriveKey(pw,ub64(w.salt)).then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(w.iv)},k,ub64(w.ct))})
 .then(function(seed){setLock(0,0);return{seed:new Uint8Array(seed),addr:w.addr}})
 .catch(function(){var f=(lk.fails||0)+1,wait=f>=5?Math.min(900,60*Math.pow(2,f-5)):0;
  setLock(f,wait?Date.now()+wait*1000:0);
  throw new Error('Wrong password'+(wait?'. Locked '+wait+'s after '+f+' failed attempts.':''))})}
function create(pw){if(!pw||pw.length<10)throw new Error('Use a wallet password of at least 10 characters.');var seed=crypto.getRandomValues(new Uint8Array(32));
 return pubFromSeed(seed).then(function(pub){var addr=b58enc(pub);return saveWallet(seed,addr,pw).then(function(){
 return{addr:addr,seedB58:b58enc(seed)}})})}
function importSeed(seedB58,pw){if(!pw||pw.length<10)throw new Error('Use a wallet password of at least 10 characters.');var seed=b58dec(seedB58.trim());if(seed.length!==32)throw new Error('Secret key must be 32 bytes');
 return pubFromSeed(seed).then(function(pub){var addr=b58enc(pub);return saveWallet(seed,addr,pw).then(function(){return{addr:addr}})})}
/* --- legacy transaction: system transfers + memo --- */
function cu16(n){var o=[];do{var b=n&127;n>>=7;if(n)b|=128;o.push(b)}while(n);return o}
function buildTx(fromPub,transfers,memo,blockhash){
 var keys=[fromPub],seen={};seen[b58enc(fromPub)]=0;
 transfers.forEach(function(t){var k=b58enc(t.to);if(!(k in seen)){seen[k]=keys.length;keys.push(t.to)}});
 var SYS=new Uint8Array(32),MEMO=b58dec('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
 seen[b58enc(SYS)]=keys.length;keys.push(SYS);
 var memoIdx=-1;if(memo){memoIdx=keys.length;keys.push(MEMO)}
 var roUnsigned=memo?2:1,msg=[];
 msg.push(1,0,roUnsigned);msg=msg.concat(cu16(keys.length));
 keys.forEach(function(k){k.forEach(function(x){msg.push(x)})});
 b58dec(blockhash).forEach(function(x){msg.push(x)});
 var ixs=transfers.map(function(t){var data=[2,0,0,0];var lam=BigInt(t.lamports);
  for(var i=0;i<8;i++){data.push(Number(lam&255n));lam>>=8n}
  return{prog:seen[b58enc(SYS)],accts:[0,seen[b58enc(t.to)]],data:data}});
 if(memo){var md=[];new TextEncoder().encode(memo.slice(0,180)).forEach(function(x){md.push(x)});
  ixs.push({prog:memoIdx,accts:[],data:md})}
 msg=msg.concat(cu16(ixs.length));
 ixs.forEach(function(ix){msg.push(ix.prog);msg=msg.concat(cu16(ix.accts.length));ix.accts.forEach(function(a){msg.push(a)});
  msg=msg.concat(cu16(ix.data.length));ix.data.forEach(function(x){msg.push(x)})});
 return new Uint8Array(msg)}
function send(seed,addr,transfers,memo){
 try{requireHuman('signing')}catch(e){if(seed&&seed.fill)seed.fill(0);return Promise.reject(e)}
 return rpc('getLatestBlockhash',[{commitment:'finalized'}]).then(function(r){
  if(!r||!r.value||!validAddr(r.value.blockhash))throw new Error('RPC returned a bad blockhash. Nothing signed.');
  var msg=buildTx(b58dec(addr),transfers,memo,r.value.blockhash);
  return keyFromSeed(seed).then(function(k){return crypto.subtle.sign({name:'Ed25519'},k,msg)}).then(function(sig){
   var tx=new Uint8Array(1+64+msg.length);tx[0]=1;tx.set(new Uint8Array(sig),1);tx.set(msg,65);
   return rpc('sendTransaction',[b64(tx),{encoding:'base64',preflightCommitment:'confirmed'}])})}).then(function(sig){if(seed&&seed.fill)seed.fill(0);return sig},function(e){if(seed&&seed.fill)seed.fill(0);throw e})}
function confirm(sig){var tries=0;return new Promise(function(res,rej){(function poll(){
 rpc('getSignatureStatuses',[[sig]]).then(function(r){var s=r.value[0];
  if(s&&s.err)return rej(new Error('Transaction failed on-chain'));
  if(s&&(s.confirmationStatus==='confirmed'||s.confirmationStatus==='finalized'))return res(sig);
  if(++tries>40)return rej(new Error('Sent, confirmation timed out. Check explorer: '+sig));
  setTimeout(poll,1500)}).catch(function(){if(++tries>40)rej(new Error('Confirmation check failed'));else setTimeout(poll,1500)})})()})}
/* Tip: 99.91% to author, 0.09% gas reserve. Returns split for display. */
function tipSplit(sol){var lam=Math.round(sol*1e9),author=Math.floor(lam*AUTHOR_SHARE);
 return{total:lam,author:author,gas:lam-author}}
function tip(seed,addr,authorAddr,sol,memo){if(!validAddr(authorAddr))return Promise.reject(new Error('Author wallet invalid'));if(!(sol>0&&sol<=10))return Promise.reject(new Error('Tips are capped at 10 SOL per transaction for safety.'));
 var s=tipSplit(sol),trs=[{to:b58dec(authorAddr),lamports:authorAddr===GAS_WALLET?s.total:s.author}];
 if(authorAddr!==GAS_WALLET&&s.gas>0)trs.push({to:b58dec(GAS_WALLET),lamports:s.gas});
 return send(seed,addr,trs,memo||'TrenchNet tip').then(confirm)}
function withdraw(seed,addr,toAddr,sol){if(!validAddr(toAddr))return Promise.reject(new Error('Destination wallet invalid'));if(!(sol>0))return Promise.reject(new Error('Enter an amount over 0.'));if(toAddr===addr)return Promise.reject(new Error('Destination is this same wallet.'));
 return solPrice().then(function(p){if(sol*p<MIN_WITHDRAW_USD)
  throw new Error('Withdrawals open at $'+MIN_WITHDRAW_USD+'. This is $'+(sol*p).toFixed(2)+'.');
  return send(seed,addr,[{to:b58dec(toAddr),lamports:Math.round(sol*1e9)}],'TrenchNet withdrawal').then(confirm)})}
var api=Object.freeze({GAS_WALLET:GAS_WALLET,AUTHOR_SHARE:AUTHOR_SHARE,MIN_WITHDRAW_USD:MIN_WITHDRAW_USD,
 validAddr:validAddr,balance:balance,solPrice:solPrice,stored:stored,
 create:create,importSeed:importSeed,unlock:unlock,tipSplit:tipSplit,tip:tip,withdraw:withdraw,
 security:'HALEX UXSS SHELL + AI Dead-Stop: human tap + owner password to sign; AI read/propose only'});
try{Object.defineProperty(window,'TNetWallet',{value:api,writable:false,configurable:false})}
catch(e){window.TNetWallet=api}
})();
