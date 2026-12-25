/* TrenchNet Wallet v3 — real per-user Solana wallet, keys stay in the user's browser.
   Signing needs a real trusted human tap/click + owner password; programmatic calls are denied.
   Ed25519 via WebCrypto, secret seed encrypted AES-GCM + PBKDF2(600k) in localStorage.
   TrenchNet never sees keys, seeds, or passwords. Tips in SOL, USDC, or any SPL token the
   reader holds (including a project token attached by a project author) split
   99.91% author / 0.09% gas reserve in one transaction. */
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
/* --- legacy transaction builder: system + SPL token instructions + memo --- */
function cu16(n){var o=[];do{var b=n&127;n>>=7;if(n)b|=128;o.push(b)}while(n);return o}
var SYS_PROG=new Uint8Array(32);
var MEMO_PROG=null; /* set lazily, b58dec defined above */
function buildMsg(fromPub,ixs,memo,blockhash){
 if(!MEMO_PROG)MEMO_PROG=b58dec('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
 var map={},order=[];
 function add(key,writable,signer){var k=b58enc(key);
  if(!(k in map)){map[k]={key:key,writable:!!writable,signer:!!signer};order.push(map[k])}
  else{if(writable)map[k].writable=true;if(signer)map[k].signer=true}
  return map[k]}
 add(fromPub,true,true);
 ixs.forEach(function(ix){ix.accts.forEach(function(a){add(a.key,a.writable,a.signer)});add(ix.prog,false,false)});
 if(memo)add(MEMO_PROG,false,false);
 var keys=order.slice().sort(function(a,b){
  if(a.signer!==b.signer)return a.signer?-1:1;
  if(a.writable!==b.writable)return a.writable?-1:1;return 0});
 var idx={};keys.forEach(function(k,i){idx[b58enc(k.key)]=i});
 var nSign=keys.filter(function(k){return k.signer}).length;
 var nRoSign=keys.filter(function(k){return k.signer&&!k.writable}).length;
 var nRo=keys.filter(function(k){return !k.signer&&!k.writable}).length;
 var msg=[nSign,nRoSign,nRo];msg=msg.concat(cu16(keys.length));
 keys.forEach(function(k){k.key.forEach(function(x){msg.push(x)})});
 b58dec(blockhash).forEach(function(x){msg.push(x)});
 var all=ixs.slice();
 if(memo){var md=[];new TextEncoder().encode(memo.slice(0,180)).forEach(function(x){md.push(x)});
  all.push({prog:MEMO_PROG,accts:[],data:md})}
 msg=msg.concat(cu16(all.length));
 all.forEach(function(ix){msg.push(idx[b58enc(ix.prog)]);
  msg=msg.concat(cu16(ix.accts.length));
  ix.accts.forEach(function(a){msg.push(idx[b58enc(a.key)])});
  msg=msg.concat(cu16(ix.data.length));ix.data.forEach(function(x){msg.push(x)})});
 return new Uint8Array(msg)}
function sendIxs(seed,addr,ixs,memo){
 try{requireHuman('signing')}catch(e){if(seed&&seed.fill)seed.fill(0);return Promise.reject(e)}
 return rpc('getLatestBlockhash',[{commitment:'finalized'}]).then(function(r){
  if(!r||!r.value||!validAddr(r.value.blockhash))throw new Error('RPC returned a bad blockhash. Nothing signed.');
  var msg=buildMsg(b58dec(addr),ixs,memo,r.value.blockhash);
  return keyFromSeed(seed).then(function(k){return crypto.subtle.sign({name:'Ed25519'},k,msg)}).then(function(sig){
   var tx=new Uint8Array(1+64+msg.length);tx[0]=1;tx.set(new Uint8Array(sig),1);tx.set(msg,65);
   return rpc('sendTransaction',[b64(tx),{encoding:'base64',preflightCommitment:'confirmed'}])})}).then(function(sig){if(seed&&seed.fill)seed.fill(0);return sig},function(e){if(seed&&seed.fill)seed.fill(0);throw e})}
function send(seed,addr,transfers,memo){
 var ixs=transfers.map(function(t){var data=[2,0,0,0];var lam=BigInt(t.lamports);
  for(var i=0;i<8;i++){data.push(Number(lam&255n));lam>>=8n}
  return{prog:SYS_PROG,accts:[{key:b58dec(addr),writable:true,signer:true},{key:t.to,writable:true}],data:data}});
 return sendIxs(seed,addr,ixs,memo)}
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

/* --- SPL tokens: full token list, USDC + project-token tips, token withdrawals --- */
var USDC_MINT='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
var TOKEN_PROG='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
var TOKEN22_PROG='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
var ATA_PROG='ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
var KNOWN_TOKENS={};
KNOWN_TOKENS[USDC_MINT]={symbol:'USDC',name:'USD Coin',decimals:6};
KNOWN_TOKENS['3xCdFjWhtM7jxGFNTmwir1E9mAiEdbQhxtcwghkmpump']={symbol:'TRSW',name:'TrenchSwap',decimals:6};
KNOWN_TOKENS['344NGXNcQcprPySyWz2LnXpnc3bq8urgUvE3atLBpump']={symbol:'ZINIUM',name:'ZINIUM',decimals:6};
KNOWN_TOKENS['4xy5prE3gJjgLtA6VPMzSpKQND3mk2GtruBxxfrgpump']={symbol:'FIRE',name:'Fire Button',decimals:6};
function parseAmount(str,decimals){
 str=String(str==null?'':str).trim();
 if(!/^\d+(\.\d+)?$/.test(str))throw new Error('Enter a valid amount.');
 var parts=str.split('.'),frac=parts[1]||'';
 if(frac.length>decimals)throw new Error('Too many decimal places for this token (max '+decimals+').');
 while(frac.length<decimals)frac+='0';
 var raw=BigInt(parts[0]+frac);
 if(raw<=0n)throw new Error('Enter an amount over 0.');
 return raw}
function fmtAmount(raw,decimals){
 var s=raw.toString();while(s.length<=decimals)s='0'+s;
 var whole=decimals?s.slice(0,-decimals):s,frac=decimals?s.slice(-decimals).replace(/0+$/,''):'';
 return frac?whole+'.'+frac:whole}
function splitRaw(raw){var author=raw*9991n/10000n;return{total:raw,author:author,gas:raw-author}}
function tokenAccounts(addr){
 if(!validAddr(addr))return Promise.reject(new Error('Wallet address invalid'));
 function one(prog){return rpc('getTokenAccountsByOwner',[addr,{programId:prog},{encoding:'jsonParsed'}])
  .then(function(r){return (r.value||[]).map(function(a){
   var info=a.account.data.parsed.info,ta=info.tokenAmount;
   return{mint:info.mint,account:a.pubkey,program:prog,decimals:ta.decimals,
    raw:ta.amount,ui:ta.uiAmount==null?Number(fmtAmount(BigInt(ta.amount),ta.decimals)):ta.uiAmount}})}).catch(function(){return[]})}
 return Promise.all([one(TOKEN_PROG),one(TOKEN22_PROG)]).then(function(r){
  var all=r[0].concat(r[1]).filter(function(t){return BigInt(t.raw)>0n});
  all.sort(function(a,b){return b.ui-a.ui});return all})}
function tokenPrices(mints){
 var want=mints.filter(function(m){return m!==USDC_MINT}).slice(0,30),out={};
 out[USDC_MINT]={price:1,symbol:'USDC',name:'USD Coin'};
 if(!want.length)return Promise.resolve(out);
 return fetch('https://api.dexscreener.com/latest/dex/tokens/'+want.join(','))
  .then(function(r){return r.json()}).then(function(j){
   (j.pairs||[]).forEach(function(pr){if(!pr.baseToken||!pr.priceUsd)return;
    var m=pr.baseToken.address,liq=(pr.liquidity&&pr.liquidity.usd)||0;
    if(!out[m]||liq>(out[m].liq||0))out[m]={price:parseFloat(pr.priceUsd),
     symbol:pr.baseToken.symbol||'',name:pr.baseToken.name||'',liq:liq}});
   var missing=want.filter(function(m){return !out[m]});
   if(!missing.length)return out;
   return fetch('https://lite-api.jup.ag/price/v3?ids='+missing.join(','))
    .then(function(r){return r.json()}).then(function(j){
     missing.forEach(function(m){if(j[m]&&j[m].usdPrice>0)out[m]={price:j[m].usdPrice,
      symbol:(KNOWN_TOKENS[m]||{}).symbol||'',name:(KNOWN_TOKENS[m]||{}).name||''}});
     return out}).catch(function(){return out})})
  .catch(function(){return out})}
/* Associated token account derivation (PDA): sha256 + ed25519 off-curve check. */
var ED_P=(1n<<255n)-19n;
function modPow(b,e){var r=1n;b%=ED_P;while(e){if(e&1n)r=r*b%ED_P;b=b*b%ED_P;e>>=1n}return r}
function onCurve(bytes){
 var y=0n;for(var i=31;i>=0;i--)y=(y<<8n)|BigInt(bytes[i]);
 var sign=(y>>255n)&1n;y&=(1n<<255n)-1n;
 if(y>=ED_P)return false;
 var d=ED_P-121665n*modPow(121666n,ED_P-2n)%ED_P;
 var y2=y*y%ED_P,u=(y2-1n+ED_P)%ED_P,v=(d*y2+1n)%ED_P;
 var x2=u*modPow(v,ED_P-2n)%ED_P;
 if(x2===0n)return sign===0n;
 return modPow(x2,(ED_P-1n)/2n)===1n}
function ataAddress(owner,mint,program){
 program=program||TOKEN_PROG;
 var seeds=[b58dec(owner),b58dec(program),b58dec(mint)],progId=b58dec(ATA_PROG);
 var tail=new TextEncoder().encode('ProgramDerivedAddress');
 function attempt(bump){
  if(bump<0)return Promise.reject(new Error('Could not derive token account'));
  var buf=new Uint8Array(32*3+1+progId.length+tail.length),o=0;
  seeds.forEach(function(sd){buf.set(sd,o);o+=32});
  buf[o++]=bump;buf.set(progId,o);o+=progId.length;buf.set(tail,o);
  return crypto.subtle.digest('SHA-256',buf).then(function(h){
   var bytes=new Uint8Array(h);
   return onCurve(bytes)?attempt(bump-1):b58enc(bytes)})}
 return attempt(255)}
function ataCreateIx(payer,ata,owner,mint,program){
 return{prog:b58dec(ATA_PROG),data:[1],accts:[
  {key:b58dec(payer),writable:true,signer:true},
  {key:b58dec(ata),writable:true},
  {key:b58dec(owner)},
  {key:b58dec(mint)},
  {key:SYS_PROG},
  {key:b58dec(program)}]}}
function transferCheckedIx(source,mint,dest,owner,raw,decimals,program){
 var data=[12],v=raw;
 for(var i=0;i<8;i++){data.push(Number(v&255n));v>>=8n}
 data.push(decimals);
 return{prog:b58dec(program),data:data,accts:[
  {key:b58dec(source),writable:true},
  {key:b58dec(mint)},
  {key:b58dec(dest),writable:true},
  {key:b58dec(owner),signer:true}]}}
function accountsExist(addrs){
 return rpc('getMultipleAccounts',[addrs,{commitment:'confirmed'}])
  .then(function(r){return (r.value||[]).map(function(a){return !!a})})}
/* Shared SPL send: creates recipient token accounts if needed (rent paid by sender,
   disclosed in UI), then transferChecked legs. legs=[{to,raw}] */
function sendToken(seed,addr,mint,amountRaw,legs,memo){
 return tokenAccounts(addr).then(function(list){
  var mine=list.filter(function(t){return t.mint===mint})
   .sort(function(a,b){return BigInt(b.raw)>BigInt(a.raw)?1:-1})[0];
  if(!mine)throw new Error('You do not hold this token in your TrenchNet Wallet yet. Fund the wallet first.');
  if(BigInt(mine.raw)<amountRaw)throw new Error('Token balance too low: you hold '+
   fmtAmount(BigInt(mine.raw),mine.decimals)+'.');
  var program=mine.program,decimals=mine.decimals;
  return Promise.all(legs.map(function(l){return ataAddress(l.to,mint,program)}))
  .then(function(atas){
   return accountsExist(atas).then(function(exists){
    var missing=exists.filter(function(e){return !e}).length;
    return balance(addr).then(function(solBal){
     var need=0.000005+missing*0.00203928;
     if(solBal<need)throw new Error('You need about '+need.toFixed(6)+
      ' SOL in the wallet for network fee'+(missing?' and token-account rent':'')+
      '. Current SOL: '+solBal.toFixed(6)+'.');
     var ixs=[];
     legs.forEach(function(l,i){if(!exists[i])ixs.push(ataCreateIx(addr,atas[i],l.to,mint,program))});
     legs.forEach(function(l,i){if(l.raw>0n)ixs.push(transferCheckedIx(
      mine.account,mint,atas[i],addr,l.raw,decimals,program))});
     return sendIxs(seed,addr,ixs,memo).then(confirm)})})})})}
function tipToken(seed,addr,authorAddr,mint,amountStr,memo){
 if(!validAddr(authorAddr))return Promise.reject(new Error('Author wallet invalid'));
 if(!validAddr(mint))return Promise.reject(new Error('Token mint invalid'));
 return tokenAccounts(addr).then(function(list){
  var mine=list.filter(function(t){return t.mint===mint})[0];
  if(!mine)throw new Error('You do not hold this token in your TrenchNet Wallet yet. Fund the wallet first.');
  var raw=parseAmount(amountStr,mine.decimals),sp=splitRaw(raw);
  var legs=authorAddr===GAS_WALLET?[{to:authorAddr,raw:sp.total}]
   :[{to:authorAddr,raw:sp.author},{to:GAS_WALLET,raw:sp.gas}];
  return sendToken(seed,addr,mint,raw,legs,memo||'TrenchNet tip')})}
function withdrawToken(seed,addr,toAddr,mint,amountStr){
 if(!validAddr(toAddr))return Promise.reject(new Error('Destination wallet invalid'));
 if(!validAddr(mint))return Promise.reject(new Error('Token mint invalid'));
 if(toAddr===addr)return Promise.reject(new Error('Destination is this same wallet.'));
 return tokenAccounts(addr).then(function(list){
  var mine=list.filter(function(t){return t.mint===mint})[0];
  if(!mine)throw new Error('You do not hold this token.');
  var raw=parseAmount(amountStr,mine.decimals);
  return tokenPrices([mint]).then(function(pr){
   var price=pr[mint]&&pr[mint].price;
   if(price>0){var usd=Number(fmtAmount(raw,mine.decimals))*price;
    if(usd<MIN_WITHDRAW_USD)throw new Error('Withdrawals open at $'+MIN_WITHDRAW_USD+
     '. This is about $'+usd.toFixed(2)+'.')}
   return sendToken(seed,addr,mint,raw,[{to:toAddr,raw:raw}],'TrenchNet withdrawal')})})}
var api=Object.freeze({GAS_WALLET:GAS_WALLET,AUTHOR_SHARE:AUTHOR_SHARE,MIN_WITHDRAW_USD:MIN_WITHDRAW_USD,
 validAddr:validAddr,balance:balance,solPrice:solPrice,stored:stored,
 create:create,importSeed:importSeed,unlock:unlock,tipSplit:tipSplit,tip:tip,withdraw:withdraw,
 USDC_MINT:USDC_MINT,KNOWN_TOKENS:KNOWN_TOKENS,tokenAccounts:tokenAccounts,tokenPrices:tokenPrices,
 tipToken:tipToken,withdrawToken:withdrawToken,splitRaw:splitRaw,parseAmount:parseAmount,
 fmtAmount:fmtAmount,ataAddress:ataAddress,
 security:'Human tap + owner password to sign'});
try{Object.defineProperty(window,'TNetWallet',{value:api,writable:false,configurable:false})}
catch(e){window.TNetWallet=api}
})();
