/* TrenchSwap EVM trading module (2026-12-10, Jeffrey ruling).
   EVM swaps via OpenOcean keyless, same route Fire Button uses.
   Fee schedule: flat $0.05 own fee + percentage fee (0.02% under $200,
   0.03% at $200 and over), both to the canonical EVM fee wallet.
   Percentage leg rides inside the swap as OpenOcean referrerFee.
   Flat leg is converted to the native coin at the live quote-time price
   and sent as a separate plain transfer after the swap confirms, so it
   is never paid on a swap that did not land. Price No data = refused.
   Keys never leave this browser. Exact-amount approvals only.
   Verify before sign on every quote. Mayhem mode is a Solana Pump.fun
   mode and cannot be traded on this EVM path.
   No remote code: secp256k1, keccak256, BIP32 and RLP below are local. */
(function () {
"use strict";

/* ================= constants ================= */
var FEE_WALLET = "0xE2CF47E4974484A021A72D50e0A2FC7188E2aA38";
var ROUTER = "0x6352a56caadc4f1e25cd6c75970fa768a3304e64";
var NATIVE = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";
var FLAT_USD = 0.05;
var SLIPPAGE_BPS = 50;
var QUOTE_MAX_AGE_MS = 30000;

/* 17 live EVM chains. Quote path verified live 2026-12-10 against
   OpenOcean swap_quote with referrerFee (see build record).
   Ethereum note: ERC-20 routes verified; native-in routes returned
   OpenOcean code 500 that day, so a native Ethereum swap fails closed
   with an honest quote error until the upstream route answers. */
var CHAINS = [
 {id:1,name:"Ethereum",sym:"ETH",slug:"eth",legacy:false,explorer:"https://etherscan.io/tx/",rpcs:["https://ethereum-rpc.publicnode.com","https://cloudflare-eth.com"]},
 {id:8453,name:"Base",sym:"ETH",slug:"base",legacy:false,explorer:"https://basescan.org/tx/",rpcs:["https://base-rpc.publicnode.com","https://mainnet.base.org"]},
 {id:56,name:"BNB Chain",sym:"BNB",slug:"bsc",legacy:true,explorer:"https://bscscan.com/tx/",rpcs:["https://bsc-dataseed.binance.org","https://bsc-rpc.publicnode.com"]},
 {id:42161,name:"Arbitrum",sym:"ETH",slug:"arbitrum",legacy:false,explorer:"https://arbiscan.io/tx/",rpcs:["https://arbitrum-one-rpc.publicnode.com","https://arb1.arbitrum.io/rpc"]},
 {id:137,name:"Polygon",sym:"POL",slug:"polygon",legacy:false,explorer:"https://polygonscan.com/tx/",rpcs:["https://polygon-bor-rpc.publicnode.com","https://polygon-rpc.com"]},
 {id:43114,name:"Avalanche",sym:"AVAX",slug:"avax",legacy:false,explorer:"https://snowtrace.io/tx/",rpcs:["https://avalanche-c-chain-rpc.publicnode.com","https://api.avax.network/ext/bc/C/rpc"]},
 {id:10,name:"Optimism",sym:"ETH",slug:"optimism",legacy:false,explorer:"https://optimistic.etherscan.io/tx/",rpcs:["https://mainnet.optimism.io","https://optimism-rpc.publicnode.com"]},
 {id:99901,name:"Elysium",sym:"HYPE",slug:"elysium",legacy:false,explorer:"https://elysium.kinetiq.xyz/tx/",rpcs:["https://rpc.elysium.kinetiq.xyz"]},
 {id:4663,name:"Robinhood Chain",sym:"ETH",slug:"robinhood",legacy:false,explorer:"https://robinhoodchain.blockscout.com/tx/",rpcs:["https://rpc.mainnet.chain.robinhood.com","https://robinhood-rpc.publicnode.com"]},
 {id:999,name:"HyperEVM",sym:"HYPE",slug:"hyperevm",legacy:false,explorer:"https://hyperevmscan.io/tx/",rpcs:["https://rpc.hyperliquid.xyz/evm","https://hyperliquid.drpc.org"]},
 {id:5042,name:"Arc",sym:"USDC",slug:"arc",legacy:false,explorer:"https://arcscan.app/tx/",rpcs:["https://arc-rpc.publicnode.com","https://arc-mainnet.drpc.org"]},
 {id:143,name:"Monad",sym:"MON",slug:"monad",legacy:false,explorer:"https://monadscan.com/tx/",rpcs:["https://rpc.monad.xyz"]},
 {id:146,name:"Sonic",sym:"S",slug:"sonic",legacy:false,explorer:"https://sonicscan.org/tx/",rpcs:["https://rpc.soniclabs.com","https://sonic.drpc.org"]},
 {id:5000,name:"Mantle",sym:"MNT",slug:"mantle",legacy:false,explorer:"https://mantlescan.xyz/tx/",rpcs:["https://rpc.mantle.xyz","https://mantle.drpc.org"]},
 {id:1329,name:"Sei",sym:"SEI",slug:"sei",legacy:false,explorer:"https://seitrace.com/tx/",rpcs:["https://evm-rpc.sei-apis.com"]},
 {id:9745,name:"Plasma",sym:"XPL",slug:"plasma",legacy:false,explorer:"https://plasmascan.to/tx/",rpcs:["https://rpc.plasma.to"]},
 {id:25,name:"Cronos",sym:"CRO",slug:"cronos",legacy:false,explorer:"https://cronoscan.com/tx/",rpcs:["https://evm.cronos.org","https://cronos.drpc.org"]}
];
var COMING_SOON = ["TON","NEAR","Sui","Starknet"];

/* ================= byte helpers ================= */
function hexToBytes(h){h=h.replace(/^0x/,"");if(h.length%2)h="0"+h;var o=new Uint8Array(h.length/2);for(var i=0;i<o.length;i++)o[i]=parseInt(h.substr(i*2,2),16);return o;}
function bytesToHex(b){var s="";for(var i=0;i<b.length;i++)s+=b[i].toString(16).padStart(2,"0");return s;}
function concatBytes(a,b){var o=new Uint8Array(a.length+b.length);o.set(a);o.set(b,a.length);return o;}
function bigintToBytes32(n){return hexToBytes(n.toString(16).padStart(64,"0"));}
function bytesToBigint(b){var n=0n;for(var i=0;i<b.length;i++)n=(n<<8n)|BigInt(b[i]);return n;}
function isAddr(s){return /^0x[0-9a-fA-F]{40}$/.test(String(s||"").trim());}

/* ================= keccak256 (Keccak-f1600, rate 136) ================= */
var KECCAK_RC=[0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n];
var KECCAK_ROT=[[0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]];
var MASK64=(1n<<64n)-1n;
function rotl64(x,n){if(n===0)return x;var b=BigInt(n);return ((x<<b)|(x>>(64n-b)))&MASK64;}
function keccakF(state){
 for(var round=0;round<24;round++){
  var C=[],D=[],x,y;
  for(x=0;x<5;x++)C[x]=state[x]^state[x+5]^state[x+10]^state[x+15]^state[x+20];
  for(x=0;x<5;x++)D[x]=C[(x+4)%5]^rotl64(C[(x+1)%5],1);
  for(x=0;x<5;x++)for(y=0;y<5;y++)state[x+5*y]^=D[x];
  var B=new Array(25);
  for(x=0;x<5;x++)for(y=0;y<5;y++)B[y+5*((2*x+3*y)%5)]=rotl64(state[x+5*y],KECCAK_ROT[x][y]);
  for(x=0;x<5;x++)for(y=0;y<5;y++)state[x+5*y]=B[x+5*y]^((~B[((x+1)%5)+5*y])&B[((x+2)%5)+5*y]);
  state[0]^=KECCAK_RC[round];
  for(var i=0;i<25;i++)state[i]&=MASK64;
 }
}
function keccak256(data){
 var rate=136,state=new Array(25).fill(0n),offset=0;
 function absorb(block){
  for(var i=0;i<block.length;i++){var lane=(i/8)|0;state[lane]^=BigInt(block[i])<<BigInt(8*(i%8));}
  keccakF(state);
 }
 while(offset+rate<=data.length){absorb(data.slice(offset,offset+rate));offset+=rate;}
 var last=new Uint8Array(rate);last.set(data.slice(offset));last[data.length-offset]^=0x01;last[rate-1]^=0x80;
 absorb(last);
 var out=new Uint8Array(32);
 for(var i=0;i<32;i++)out[i]=Number((state[(i/8)|0]>>BigInt(8*(i%8)))&0xffn);
 return out;
}

/* ================= secp256k1 ================= */
var P_FIELD=0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
var N_ORDER=0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
var G_POINT={x:0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
             y:0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n};
function modP(a){a%=P_FIELD;return a<0n?a+P_FIELD:a;}
function modPow(base,exp,mod){var r=1n;base%=mod;while(exp>0n){if(exp&1n)r=(r*base)%mod;base=(base*base)%mod;exp>>=1n;}return r;}
function pointAdd(p,q){
 if(!p)return q;if(!q)return p;
 if(p.x===q.x&&(p.y+q.y)%P_FIELD===0n)return null;
 var lam;
 if(p.x===q.x&&p.y===q.y)lam=modP(3n*p.x*p.x*modPow(2n*p.y,P_FIELD-2n,P_FIELD));
 else lam=modP((q.y-p.y)*modPow(modP(q.x-p.x),P_FIELD-2n,P_FIELD));
 var x=modP(lam*lam-p.x-q.x);
 return {x:x,y:modP(lam*(p.x-x)-p.y)};
}
function pointMul(k,point){
 var result=null,addend=point||G_POINT;
 while(k>0n){if(k&1n)result=pointAdd(result,addend);addend=pointAdd(addend,addend);k>>=1n;}
 return result;
}
function checksumAddr(addrLowerHex){
 var hash=bytesToHex(keccak256(new TextEncoder().encode(addrLowerHex)));
 var out="0x";
 for(var i=0;i<40;i++)out+=parseInt(hash[i],16)>=8?addrLowerHex[i].toUpperCase():addrLowerHex[i];
 return out;
}
function addressFromPriv(priv){
 var pub=pointMul(priv);
 var raw=concatBytes(bigintToBytes32(pub.x),bigintToBytes32(pub.y));
 return checksumAddr(bytesToHex(keccak256(raw).slice(12)));
}
function compressedPub(priv){
 var pub=pointMul(priv);
 return concatBytes(new Uint8Array([(pub.y&1n)===1n?0x03:0x02]),bigintToBytes32(pub.x));
}

/* ================= HMAC / PBKDF2 via WebCrypto ================= */
function subtle(){return (typeof crypto!=="undefined"&&crypto.subtle)||null;}
function hmac(hash,key,data){
 return subtle().importKey("raw",key,{name:"HMAC",hash:hash},false,["sign"])
  .then(function(k){return subtle().sign("HMAC",k,data);})
  .then(function(s){return new Uint8Array(s);});
}
function sha256(data){return subtle().digest("SHA-256",data).then(function(h){return new Uint8Array(h);});}

/* BIP39 seed + BIP32 m/44'/60'/0'/0/0 (one passphrase, Solana + EVM). */
function mnemonicSeed(mnemonic){
 var words=mnemonic.trim().toLowerCase().split(/\s+/).join(" ");
 var enc=new TextEncoder();
 return subtle().importKey("raw",enc.encode(words),"PBKDF2",false,["deriveBits"])
  .then(function(k){return subtle().deriveBits({name:"PBKDF2",salt:enc.encode("mnemonic"),iterations:2048,hash:"SHA-512"},k,512);})
  .then(function(bits){return new Uint8Array(bits);});
}
function ckdPriv(node,index){
 var data;
 if(index>=0x80000000){
  data=concatBytes(new Uint8Array([0]),concatBytes(bigintToBytes32(node.key),hexToBytes(index.toString(16).padStart(8,"0"))));
 }else{
  data=concatBytes(compressedPub(node.key),hexToBytes(index.toString(16).padStart(8,"0")));
 }
 return hmac("SHA-512",node.chain,data).then(function(I){
  var child=(bytesToBigint(I.slice(0,32))+node.key)%N_ORDER;
  if(child===0n)throw new Error("Invalid derived key");
  return {key:child,chain:I.slice(32)};
 });
}
function deriveEvmFromMnemonic(mnemonic){
 return mnemonicSeed(mnemonic).then(function(seed){
  return hmac("SHA-512",new TextEncoder().encode("Bitcoin seed"),seed);
 }).then(function(I){
  var node={key:bytesToBigint(I.slice(0,32)),chain:I.slice(32)};
  var path=[44+0x80000000,60+0x80000000,0+0x80000000,0,0];
  var chain=Promise.resolve(node);
  path.forEach(function(idx){chain=chain.then(function(n){return ckdPriv(n,idx);});});
  return chain;
 }).then(function(node){return {priv:node.key,address:addressFromPriv(node.key)};});
}

/* ================= RLP + transaction signing ================= */
function rlpEncode(item){
 if(Array.isArray(item)){
  var payload=new Uint8Array(0);
  item.forEach(function(x){payload=concatBytes(payload,rlpEncode(x));});
  return concatBytes(rlpLength(payload.length,0xc0),payload);
 }
 var bytes=item;
 if(bytes.length===1&&bytes[0]<0x80)return bytes;
 return concatBytes(rlpLength(bytes.length,0x80),bytes);
}
function rlpLength(len,offset){
 if(len<56)return new Uint8Array([offset+len]);
 var lenBytes=[];var n=len;
 while(n>0){lenBytes.unshift(n&0xff);n>>=8;}
 return concatBytes(new Uint8Array([offset+55+lenBytes.length]),new Uint8Array(lenBytes));
}
function bigintBytes(n){
 if(n===0n)return new Uint8Array(0);
 var h=n.toString(16);if(h.length%2)h="0"+h;return hexToBytes(h);
}
/* RFC 6979 deterministic k with HMAC-SHA256. */
function deterministicK(priv,hashBytes){
 var bx=concatBytes(bigintToBytes32(priv),bigintToBytes32(bytesToBigint(hashBytes)%N_ORDER));
 var v=new Uint8Array(32).fill(1),k=new Uint8Array(32).fill(0);
 function step(data){return hmac("SHA-256",k,data).then(function(nk){k=nk;return hmac("SHA-256",k,v);}).then(function(nv){v=nv;});}
 return step(concatBytes(v,concatBytes(new Uint8Array([0]),bx)))
  .then(function(){return step(concatBytes(v,concatBytes(new Uint8Array([1]),bx)));})
  .then(function loop(){
   return hmac("SHA-256",k,v).then(function(nv){
    v=nv;var candidate=bytesToBigint(v);
    if(candidate>=1n&&candidate<N_ORDER)return candidate;
    return hmac("SHA-256",k,concatBytes(v,new Uint8Array([0]))).then(function(nk){k=nk;return loop();});
   });
  });
}
function signHash(priv,hashBytes){
 return deterministicK(priv,hashBytes).then(function(k){
  var R=pointMul(k);
  var r=R.x%N_ORDER;
  var z=bytesToBigint(hashBytes);
  var s=(modPow(k,N_ORDER-2n,N_ORDER)*(z+r*priv))%N_ORDER;
  var recid=Number(R.y&1n)|(R.x>=N_ORDER?2:0);
  if(s>N_ORDER/2n){s=N_ORDER-s;recid^=1;}
  return {r:r,s:s,recid:recid};
 });
}
/* tx: {chainId,nonce,to,value,data,gasLimit,maxFee,maxPriority} or legacy {gasPrice} */
function signTx(priv,tx){
 var toBytes=hexToBytes(tx.to);
 if(tx.gasPrice!==undefined&&tx.gasPrice!==null){
  var unsigned=[bigintBytes(BigInt(tx.nonce)),bigintBytes(tx.gasPrice),bigintBytes(tx.gasLimit),
   toBytes,bigintBytes(tx.value),tx.data,bigintBytes(BigInt(tx.chainId)),new Uint8Array(0),new Uint8Array(0)];
  var hash=keccak256(rlpEncode(unsigned));
  return signHash(priv,hash).then(function(sig){
   var v=BigInt(tx.chainId)*2n+35n+BigInt(sig.recid);
   var signed=unsigned.slice(0,6).concat([bigintBytes(v),bigintBytes(sig.r),bigintBytes(sig.s)]);
   return "0x"+bytesToHex(rlpEncode(signed));
  });
 }
 var fields=[bigintBytes(BigInt(tx.chainId)),bigintBytes(BigInt(tx.nonce)),
  bigintBytes(tx.maxPriority),bigintBytes(tx.maxFee),bigintBytes(tx.gasLimit),
  toBytes,bigintBytes(tx.value),tx.data,[]];
 var hash2=keccak256(concatBytes(new Uint8Array([2]),rlpEncode(fields)));
 return signHash(priv,hash2).then(function(sig){
  var signed=fields.concat([bigintBytes(BigInt(sig.recid)),bigintBytes(sig.r),bigintBytes(sig.s)]);
  return "0x02"+bytesToHex(rlpEncode(signed));
 });
}

/* ================= fee math (pure) ================= */
function feeBpsForUsd(usd){
 if(usd===null||usd===undefined||isNaN(usd)||usd<0)return null;
 return usd>=200?3:2;
}
/* $0.05 in wei at nativeUsdPrice, ceiling rounded. Null when No data. */
function flatFeeWei(nativeUsdPrice){
 if(!nativeUsdPrice||isNaN(nativeUsdPrice)||!isFinite(nativeUsdPrice)||nativeUsdPrice<=0)return null;
 /* exact decimal via string price to avoid float drift */
 var priceStr=String(nativeUsdPrice);
 var parts=priceStr.split(".");
 var scaled=BigInt(parts[0]+(parts[1]||""));
 var decimals=(parts[1]||"").length;
 /* wei = ceil(0.05 * 10^18 / price) = ceil(5*10^16 * 10^decimals / scaled) */
 var numerator=50000000000000000n*(10n**BigInt(decimals));
 var wei=(numerator+scaled-1n)/scaled;
 return wei>0n?wei:null;
}
function parseAmount(str,decimals){
 str=String(str).trim();
 if(!/^\d+(\.\d+)?$/.test(str))return null;
 var parts=str.split(".");
 var frac=(parts[1]||"");
 if(frac.length>decimals)return null;
 var raw=BigInt(parts[0])*(10n**BigInt(decimals))+BigInt(frac.padEnd(decimals,"0")||"0");
 return raw>0n?raw:null;
}
function formatAmount(raw,decimals,maxFrac){
 var neg=raw<0n;if(neg)raw=-raw;
 var base=10n**BigInt(decimals);
 var whole=(raw/base).toString();
 var frac=(raw%base).toString().padStart(decimals,"0").slice(0,maxFrac||8).replace(/0+$/,"");
 return (neg?"-":"")+whole+(frac?"."+frac:"");
}
function formatUsd(v){return "$"+Number(v).toFixed(4);}

/* ================= RPC ================= */
function rpcCall(chain,method,params){
 var lastErr=null;
 var attempt=function(i){
  if(i>=chain.rpcs.length)return Promise.reject(lastErr||new Error("No RPC answered"));
  return fetch(chain.rpcs[i],{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({jsonrpc:"2.0",id:1,method:method,params:params||[]})})
   .then(function(r){return r.json();})
   .then(function(j){
    if(j.error)throw new Error(j.error.message||"RPC error");
    return j.result;
   })
   .catch(function(e){lastErr=e;return attempt(i+1);});
 };
 return attempt(0);
}
function verifyChainId(chain){
 return rpcCall(chain,"eth_chainId",[]).then(function(hex){
  if(parseInt(hex,16)!==chain.id)throw new Error("RPC chain ID mismatch on "+chain.name+". Refused.");
 });
}
function ethCall(chain,to,dataHex,from,valueWei){
 var call={to:to,data:dataHex};
 if(from)call.from=from;
 if(valueWei&&valueWei>0n)call.value="0x"+valueWei.toString(16);
 return rpcCall(chain,"eth_call",[call,"latest"]);
}
function erc20Decimals(chain,addr){
 return ethCall(chain,addr,"0x313ce567").then(function(r){return parseInt(r,16);});
}
function erc20Symbol(chain,addr){
 return ethCall(chain,addr,"0x95d89b41").then(function(r){
  try{
   var bytes=hexToBytes(r);
   if(bytes.length>=64){
    var len=Number(bytesToBigint(bytes.slice(32,64)));
    return new TextDecoder().decode(bytes.slice(64,64+len));
   }
   return new TextDecoder().decode(bytes).replace(/\0/g,"");
  }catch(e){return "?";}
 }).catch(function(){return "?";});
}
function erc20Balance(chain,addr,owner){
 return ethCall(chain,addr,"0x70a08231"+owner.replace(/^0x/,"").toLowerCase().padStart(64,"0"))
  .then(function(r){return BigInt(r);});
}
function erc20Allowance(chain,addr,owner,spender){
 return ethCall(chain,addr,"0xdd62ed3e"+owner.replace(/^0x/,"").toLowerCase().padStart(64,"0")+spender.replace(/^0x/,"").toLowerCase().padStart(64,"0"))
  .then(function(r){return BigInt(r);});
}
function approveData(spender,amountRaw){
 return hexToBytes("095ea7b3"+spender.replace(/^0x/,"").toLowerCase().padStart(64,"0")+amountRaw.toString(16).padStart(64,"0"));
}

/* ================= OpenOcean ================= */
function ooQuote(chain,tokenIn,tokenOut,amountUi,feeBps,account){
 var params=new URLSearchParams({
  inTokenAddress:tokenIn,outTokenAddress:tokenOut,amount:amountUi,
  gasPrice:"3",slippage:String(SLIPPAGE_BPS/100),account:account});
 if(feeBps>0){params.set("referrer",FEE_WALLET);params.set("referrerFee",String(feeBps/100));}
 return fetch("https://open-api.openocean.finance/v3/"+chain.slug+"/swap_quote?"+params.toString())
  .then(function(r){return r.json();})
  .then(function(j){
   if(!j||j.code!==200||!j.data)throw new Error("OpenOcean returned no route on "+chain.name+" (code "+(j&&j.code)+"). Nothing was signed or sent.");
   var d=j.data;
   return {inAmount:BigInt(d.inAmount),outAmount:BigInt(d.outAmount),
    minOut:BigInt(d.minOutAmount),to:d.to,value:BigInt(d.value||"0"),
    data:hexToBytes(d.data||"0x"),
    inUsd:d.inToken&&d.inToken.usd?parseFloat(d.inToken.usd):null,
    outUsd:d.outToken&&d.outToken.usd?parseFloat(d.outToken.usd):null,
    estimatedGas:d.estimatedGas?BigInt(d.estimatedGas):null,
    fetchedAt:Date.now()};
  });
}
function ooNativePrice(chain,pricingQuote,inIsNative,outIsNative,tokenIn,tokenOut,account){
 var direct=inIsNative?pricingQuote.inUsd:(outIsNative?pricingQuote.outUsd:null);
 if(direct&&direct>0)return Promise.resolve(direct);
 /* Fallback: OpenOcean token list native price (Arc quotes carry no usd). */
 return fetch("https://open-api.openocean.finance/v3/"+chain.slug+"/tokenList")
  .then(function(r){return r.json();})
  .then(function(j){
   var toks=(j&&j.data)||[];
   for(var i=0;i<toks.length;i++){
    if(toks[i].address&&toks[i].address.toLowerCase()===NATIVE.toLowerCase()&&toks[i].usd){
     var p=parseFloat(toks[i].usd);if(p>0)return p;
    }
   }
   return null;
  }).catch(function(){return null;});
}

/* ================= execution (Fire Button discipline) ================= */
function verifyQuoteShape(chain,quote,tokenInIsNative,amountRaw){
 if(!quote.to||quote.to.toLowerCase()!==ROUTER.toLowerCase())
  throw new Error("Quote points at an unexpected router. Swap refused. Nothing was signed or sent.");
 if(quote.inAmount!==amountRaw)
  throw new Error("Quote input amount does not match your amount exactly. Swap refused. Nothing was signed or sent.");
 var expectedValue=tokenInIsNative?amountRaw:0n;
 if(quote.value!==expectedValue)
  throw new Error("Quote transaction value does not match the swap. Refused. Nothing was signed or sent.");
 if(quote.outAmount<=0n||quote.minOut<=0n)
  throw new Error("Quote returns nothing. Swap refused. Nothing was signed or sent.");
 var floor=quote.outAmount*BigInt(10000-SLIPPAGE_BPS-100)/10000n;
 if(quote.minOut<floor)
  throw new Error("Quote minimum-out breaks your slippage preset. Swap refused. Nothing was signed or sent.");
 if(Date.now()-quote.fetchedAt>QUOTE_MAX_AGE_MS)
  throw new Error("Quote expired before it could be used. Nothing was signed or sent.");
}
function sendAndConfirm(chain,priv,user,to,valueWei,data,gasHint,onStatus){
 return rpcCall(chain,"eth_getTransactionCount",[user,"pending"]).then(function(nonceHex){
  var nonce=parseInt(nonceHex,16);
  var call={from:user,to:to,value:"0x"+valueWei.toString(16),data:"0x"+bytesToHex(data)};
  return rpcCall(chain,"eth_estimateGas",[call]).then(function(gasHex){
   var estimated=BigInt(gasHex);
   var gasLimit=(estimated>(gasHint||0n)?estimated:(gasHint||0n))*120n/100n;
   if(gasLimit<21000n)gasLimit=21000n;
   var feePromise;
   if(chain.legacy){
    feePromise=rpcCall(chain,"eth_gasPrice",[]).then(function(gp){return {gasPrice:BigInt(gp)};});
   }else{
    feePromise=rpcCall(chain,"eth_getBlockByNumber",["latest",false]).then(function(block){
     if(!block||!block.baseFeePerGas)
      return rpcCall(chain,"eth_gasPrice",[]).then(function(gp){return {gasPrice:BigInt(gp)};});
     var baseFee=BigInt(block.baseFeePerGas);
     return rpcCall(chain,"eth_maxPriorityFeePerGas",[]).catch(function(){return "0x3b9aca00";})
      .then(function(prioHex){
       var priority=BigInt(prioHex);
       if(priority>5000000000n)priority=5000000000n;
       return {maxFee:baseFee*2n+priority,maxPriority:priority};
      });
    });
   }
   return feePromise.then(function(fees){
    var perGas=fees.maxFee||fees.gasPrice;
    return rpcCall(chain,"eth_getBalance",[user,"latest"]).then(function(balHex){
     if(BigInt(balHex)<valueWei+gasLimit*perGas)
      throw new Error("Not enough "+chain.sym+" on "+chain.name+" to cover this plus gas. Nothing was signed or sent.");
     var tx={chainId:chain.id,nonce:nonce,to:to,value:valueWei,data:data,gasLimit:gasLimit};
     if(fees.gasPrice!==undefined)tx.gasPrice=fees.gasPrice;
     else{tx.maxFee=fees.maxFee;tx.maxPriority=fees.maxPriority;}
     return signTx(priv,tx);
    });
   });
  }).then(function(raw){
   return rpcCall(chain,"eth_sendRawTransaction",[raw]);
  }).then(function(txHash){
   onStatus("Waiting for confirmation. Tx: "+txHash);
   var tries=0;
   var poll=function(){
    return rpcCall(chain,"eth_getTransactionReceipt",[txHash]).then(function(receipt){
     if(receipt){
      if(receipt.status==="0x0")throw new Error("Transaction reverted on-chain. Tx: "+txHash);
      return txHash;
     }
     if(++tries>60)throw new Error("Transaction broadcast but not confirmed in time. Check the wallet shortly. Tx: "+txHash);
     return new Promise(function(res){setTimeout(res,2000);}).then(poll);
    });
   };
   return poll();
  });
 });
}
/* Full swap. opts: chain, priv, user, tokenIn (null=native), tokenOut,
   amountRaw, amountUi, displayedMinOut (floor from the shown quote). */
function executeSwap(opts,onStatus){
 var chain=opts.chain,user=opts.user;
 var inAddr=opts.tokenIn||NATIVE,outAddr=opts.tokenOut||NATIVE;
 onStatus("Checking "+chain.name+"...");
 return verifyChainId(chain).then(function(){
  return rpcCall(chain,"eth_getBalance",[user,"latest"]);
 }).then(function(balHex){
  var nativeBal=BigInt(balHex);
  var checks=Promise.resolve();
  if(!opts.tokenIn&&nativeBal<=opts.amountRaw)
   throw new Error("Not enough "+chain.sym+" for this buy plus gas. Nothing was signed or sent.");
  if(opts.tokenIn){
   checks=erc20Balance(chain,opts.tokenIn,user).then(function(bal){
    if(bal<opts.amountRaw)throw new Error("You do not hold enough of this token to sell that much. Nothing was signed or sent.");
    if(nativeBal===0n)throw new Error("You need a little "+chain.sym+" on "+chain.name+" for gas before selling. Nothing was signed or sent.");
   });
  }
  return checks.then(function(){return nativeBal;});
 }).then(function(nativeBal){
  onStatus("Getting a fresh quote...");
  return ooQuote(chain,inAddr,outAddr,opts.amountUi,0,user).then(function(pricing){
   verifyQuoteShape(chain,pricing,!opts.tokenIn,opts.amountRaw);
   var usdValue=(pricing.inUsd&&pricing.inUsd>0)?pricing.inUsd*parseFloat(opts.amountUi):null;
   var bps=feeBpsForUsd(usdValue);
   if(bps===null)throw new Error("The TrenchSwap fee could not be priced for this swap (the token price is No data). The swap is refused rather than executed with no fee routed. Nothing was signed or sent.");
   return ooNativePrice(chain,pricing,!opts.tokenIn,!opts.tokenOut,opts.tokenIn,opts.tokenOut,user)
    .then(function(nativeUsd){
     var flatWei=flatFeeWei(nativeUsd);
     if(flatWei===null)throw new Error("The flat $0.05 TrenchSwap fee could not be priced for this swap (the "+chain.sym+" price is No data). The swap is refused rather than executed with the flat fee guessed. Nothing was signed or sent.");
     if(opts.tokenOut){
      var swapValue=opts.tokenIn?0n:opts.amountRaw;
      if(nativeBal<=swapValue+flatWei)
       throw new Error("Not enough "+chain.sym+" on "+chain.name+" for this swap plus the flat $0.05 fee ("+formatAmount(flatWei,18,10)+" "+chain.sym+") and gas. Nothing was signed or sent.");
     }
     return ooQuote(chain,inAddr,outAddr,opts.amountUi,bps,user).then(function(quote){
      verifyQuoteShape(chain,quote,!opts.tokenIn,opts.amountRaw);
      if(opts.displayedMinOut&&quote.minOut<opts.displayedMinOut*995n/1000n)
       throw new Error("The fresh quote is worse than the quote you confirmed. Swap refused. Get a new quote and confirm again. Nothing was signed or sent.");
      if(!opts.tokenOut&&quote.minOut<=flatWei)
       throw new Error("This swap minimum proceeds would not cover the flat $0.05 fee ("+formatAmount(flatWei,18,10)+" "+chain.sym+"). Swap refused. Nothing was signed or sent.");
      var approval=Promise.resolve(null);
      if(opts.tokenIn){
       approval=erc20Allowance(chain,opts.tokenIn,user,ROUTER).then(function(allowance){
        if(allowance>=opts.amountRaw)return null;
        onStatus("Approving the exact sell amount (never unlimited)...");
        return sendAndConfirm(chain,opts.priv,user,opts.tokenIn,0n,
         approveData(ROUTER,opts.amountRaw),null,onStatus)
         .then(function(approvalHash){
          return erc20Allowance(chain,opts.tokenIn,user,ROUTER).then(function(after){
           if(after<opts.amountRaw)
            throw new Error("The approval did not land as expected. Swap refused. Approval tx: "+approvalHash);
           return approvalHash;
          });
         });
       });
      }
      return approval.then(function(approvalHash){
       onStatus("Checking the transaction before signing...");
       return ethCall(chain,quote.to,"0x"+bytesToHex(quote.data),user,quote.value)
        .catch(function(e){throw new Error("The transaction did not pass its pre-flight check ("+(e.message||"revert")+"), so it was not signed or sent.");})
        .then(function(){
         onStatus("Signing and sending the swap...");
         return sendAndConfirm(chain,opts.priv,user,quote.to,quote.value,quote.data,quote.estimatedGas,onStatus);
        }).then(function(txHash){
         onStatus("Swap confirmed. Sending the flat $0.05 fee...");
         return sendAndConfirm(chain,opts.priv,user,FEE_WALLET,flatWei,new Uint8Array(0),null,onStatus)
          .then(function(flatHash){
           return {txHash:txHash,approvalHash:approvalHash,flatHash:flatHash,flatError:null,
            bps:bps,usdValue:usdValue,nativeUsd:nativeUsd,flatWei:flatWei,outAmount:quote.outAmount};
          }).catch(function(e){
           return {txHash:txHash,approvalHash:approvalHash,flatHash:null,
            flatError:e.message||"the flat-fee transfer did not complete",
            bps:bps,usdValue:usdValue,nativeUsd:nativeUsd,flatWei:flatWei,outAmount:quote.outAmount};
          });
        });
      });
     });
    });
  });
 });
}

/* ================= exports for tests ================= */
var api={CHAINS:CHAINS,COMING_SOON:COMING_SOON,FEE_WALLET:FEE_WALLET,ROUTER:ROUTER,
 keccak256:keccak256,addressFromPriv:addressFromPriv,deriveEvmFromMnemonic:deriveEvmFromMnemonic,
 signTx:signTx,feeBpsForUsd:feeBpsForUsd,flatFeeWei:flatFeeWei,parseAmount:parseAmount,
 formatAmount:formatAmount,verifyQuoteShape:verifyQuoteShape,rlpEncode:rlpEncode,
 hexToBytes:hexToBytes,bytesToHex:bytesToHex,executeSwap:executeSwap,ooQuote:ooQuote};
if(typeof module!=="undefined"&&module.exports){module.exports=api;return;}
if(typeof window!=="undefined")window.TrenchSwapEVM=api;
/* Markets hand-off: BUY/SELL from EVM Markets prefill this swap. */
api.openTrade=function(chainId,tokenAddr,side,symbol){
 var chain=CHAINS.filter(function(c){return c.id===Number(chainId);})[0];
 if(!chain||!isAddr(tokenAddr))return false;
 buildUi();
 ui.chain=chain;
 var select=document.getElementById("evmChain");
 if(select)select.value=String(chain.id);
 if(side==="sell"){ui.payNative=false;ui.recvNative=true;}
 else{ui.payNative=true;ui.recvNative=false;}
 var pa=document.getElementById("evmPayAddr"),ra=document.getElementById("evmRecvAddr");
 if(pa)pa.value=side==="sell"?tokenAddr:"";
 if(ra)ra.value=side==="sell"?"":tokenAddr;
 clearQuote();syncTokenButtons();refreshWalletPanel();refreshBalance();
 if(typeof window.goTab==="function")window.goTab("swap");
 else{
  document.querySelectorAll(".tab").forEach(function(t){t.classList.remove("active");});
  var sec=document.getElementById("tab-swap");if(sec)sec.classList.add("active");
  document.querySelectorAll("nav button").forEach(function(b){b.classList.toggle("on",b.dataset.tab==="swap");});
  window.scrollTo(0,0);
 }
 setSwapChain("evm");
 setStatus((side==="sell"?"SELL ":"BUY ")+(symbol||"token")+" on "+chain.name+
  " - pair prefilled. Unlock your EVM wallet, enter an amount, get a live quote.");
 return true;
};

/* ================= UI ================= */
var session={priv:null,address:null,source:null};
var ui={chain:CHAINS[1],payNative:true,recvNative:false,quote:null,quoteCtx:null};

function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}

/* EVM lives inside the Swap tab (Jeffrey, 2026-12-31): Solana/EVM toggle
   at the top of Swap changes which swap panel shows. No EVM bottom tab. */
var swapChainMode="solana";
function setSwapChain(mode){
 swapChainMode=(mode==="evm")?"evm":"solana";
 var swapSection=document.getElementById("tab-swap");
 var panel=document.getElementById("tab-evm");
 var toggle=document.getElementById("swapChainToggle");
 if(toggle)toggle.querySelectorAll("button").forEach(function(b){
  b.classList.toggle("on",b.dataset.chain===swapChainMode);
  b.setAttribute("aria-pressed",b.dataset.chain===swapChainMode?"true":"false");
 });
 if(panel)panel.style.display=(swapChainMode==="evm")?"":"none";
 if(swapSection)Array.prototype.forEach.call(swapSection.children,function(c){
  if(c.id==="swapChainToggle"||c.id==="tab-evm"||c.id==="swapStrip")return;
  if(swapChainMode==="evm"){if(c.dataset.tsDisp===undefined)c.dataset.tsDisp=c.style.display||"";c.style.display="none";}
  else if(c.dataset.tsDisp!==undefined){c.style.display=c.dataset.tsDisp;}
 });
 if(swapChainMode==="evm")refreshWalletPanel();
}
api.setSwapChain=setSwapChain;

function buildUi(){
 if(document.getElementById("tab-evm"))return;
 var swapSection=document.getElementById("tab-swap");
 if(!swapSection)return;
 var toggle=el("div","segtabs");toggle.id="swapChainToggle";
 toggle.setAttribute("role","group");toggle.setAttribute("aria-label","Swap chain");
 toggle.innerHTML='<button type="button" data-chain="solana" class="on" aria-pressed="true">Solana</button>'+
  '<button type="button" data-chain="evm" aria-pressed="false">EVM</button>';
 var strip=document.getElementById("swapStrip");
 if(strip&&strip.nextSibling)swapSection.insertBefore(toggle,strip.nextSibling);
 else swapSection.insertBefore(toggle,swapSection.firstChild);
 toggle.addEventListener("click",function(e){
  var b=e.target.closest?e.target.closest("button[data-chain]"):null;
  if(b)setSwapChain(b.dataset.chain);
 });

 var section=el("div");section.id="tab-evm";section.style.display="none";
 section.innerHTML=
 '<div class="card" style="margin-top:12px">'+
  '<div class="row" style="justify-content:space-between"><b class="head" style="font-size:18px">EVM Swap</b>'+
  '<span class="live">LIVE - EXECUTES ON-CHAIN</span></div>'+
  '<p class="fee" style="margin-top:6px">Trade on 17 EVM chains through OpenOcean. '+
  'TrenchSwap fee: a flat $0.05 plus 0.02% under $200 or 0.03% at $200 and over. '+
  'Every swap is re-quoted when you confirm, checked against the quote you saw, dry-run, '+
  'and only then signed on this device. Anything that does not match is refused. '+
  'Your keys never leave this browser.</p>'+
  '<div class="field"><label class="lbl">CHAIN</label>'+
  '<select id="evmChain" class="grow" style="width:100%"></select></div>'+
  '<div id="evmWalletBox"></div>'+
  '<div class="field"><div class="row" style="justify-content:space-between"><label class="lbl">YOU PAY</label>'+
  '<span class="fee">Balance <span id="evmPayBal">-</span></span></div>'+
  '<div class="row"><input type="number" id="evmPayAmt" class="grow" value="0.01" min="0" step="any">'+
  '<button class="tokbtn" id="evmPayTok" type="button"></button></div>'+
  '<input type="text" id="evmPayAddr" placeholder="Token contract address (0x...)" style="width:100%;margin-top:6px;display:none"></div>'+
  '<div class="divider"><button type="button" id="evmFlip" aria-label="Flip swap direction">&#8646;</button></div>'+
  '<div class="field"><label class="lbl">YOU RECEIVE (QUOTED)</label>'+
  '<div class="row"><input type="text" id="evmRecvAmt" class="grow" readonly placeholder="-">'+
  '<button class="tokbtn" id="evmRecvTok" type="button"></button></div>'+
  '<input type="text" id="evmRecvAddr" placeholder="Token contract address (0x...)" style="width:100%;margin-top:6px"></div>'+
  '<div id="evmQuoteDetails"></div>'+
  '<button class="btn ghost" id="evmQuoteBtn" type="button" style="margin-top:12px">Get live quote</button>'+
  '<button class="btn" id="evmSwapBtn" type="button" style="margin-top:8px" disabled>Swap - LIVE (on-chain)</button>'+
  '<div id="evmConfirm" style="display:none;margin-top:12px"></div>'+
  '<p class="fee" style="margin-top:8px" id="evmStatus">Nothing moves until you confirm.</p>'+
  '<p class="fee" style="margin-top:6px">Coming soon, not tradable yet: '+COMING_SOON.join(", ")+'.</p>'+
 '</div>';
 if(toggle.nextSibling)swapSection.insertBefore(section,toggle.nextSibling);else swapSection.appendChild(section);

 var select=document.getElementById("evmChain");
 CHAINS.forEach(function(c){
  var o=el("option",null,c.name+" ("+c.sym+")");o.value=String(c.id);select.appendChild(o);
 });
 COMING_SOON.forEach(function(name){
  var o=el("option",null,name+" (coming soon)");o.disabled=true;select.appendChild(o);
 });
 select.value=String(ui.chain.id);
 select.addEventListener("change",function(){
  ui.chain=CHAINS.filter(function(c){return c.id===Number(select.value);})[0]||ui.chain;
  clearQuote();syncTokenButtons();refreshBalance();
 });
 document.getElementById("evmPayTok").addEventListener("click",function(){toggleSide("pay");});
 document.getElementById("evmRecvTok").addEventListener("click",function(){toggleSide("recv");});
 document.getElementById("evmFlip").addEventListener("click",function(){
  var p=ui.payNative;ui.payNative=ui.recvNative;ui.recvNative=p;
  var pa=document.getElementById("evmPayAddr"),ra=document.getElementById("evmRecvAddr");
  var t=pa.value;pa.value=ra.value;ra.value=t;
  clearQuote();syncTokenButtons();refreshBalance();
 });
 document.getElementById("evmQuoteBtn").addEventListener("click",getQuote);
 document.getElementById("evmSwapBtn").addEventListener("click",showConfirm);
 ["evmPayAmt","evmPayAddr","evmRecvAddr"].forEach(function(id){
  document.getElementById(id).addEventListener("input",clearQuote);
 });
 syncTokenButtons();
 refreshWalletPanel();
}
function toggleSide(side){
 if(side==="pay")ui.payNative=!ui.payNative;else ui.recvNative=!ui.recvNative;
 if(ui.payNative&&ui.recvNative)ui.recvNative=false;
 clearQuote();syncTokenButtons();refreshBalance();
}
function syncTokenButtons(){
 var payBtn=document.getElementById("evmPayTok"),recvBtn=document.getElementById("evmRecvTok");
 if(!payBtn)return;
 payBtn.textContent=ui.payNative?ui.chain.sym:"Token";
 recvBtn.textContent=ui.recvNative?ui.chain.sym:"Token";
 document.getElementById("evmPayAddr").style.display=ui.payNative?"none":"block";
 document.getElementById("evmRecvAddr").style.display=ui.recvNative?"none":"block";
}
function setStatus(msg){var s=document.getElementById("evmStatus");if(s)s.textContent=msg;}
function clearQuote(){
 ui.quote=null;ui.quoteCtx=null;
 var d=document.getElementById("evmQuoteDetails");if(d)d.innerHTML="";
 var r=document.getElementById("evmRecvAmt");if(r)r.value="";
 var b=document.getElementById("evmSwapBtn");if(b)b.disabled=true;
 var c=document.getElementById("evmConfirm");if(c){c.style.display="none";c.innerHTML="";}
}
function sideToken(side){
 var native=side==="pay"?ui.payNative:ui.recvNative;
 if(native)return {address:null,symbol:ui.chain.sym,decimals:18};
 var addr=document.getElementById(side==="pay"?"evmPayAddr":"evmRecvAddr").value.trim();
 if(!isAddr(addr))throw new Error("Paste a valid token contract address (0x plus 40 hex characters) for the "+(side==="pay"?"pay":"receive")+" side, or tap Token to switch that side to "+ui.chain.sym+".");
 return {address:addr,symbol:null,decimals:null};
}
function resolveToken(chain,token){
 if(!token.address)return Promise.resolve(token);
 return Promise.all([erc20Decimals(chain,token.address),erc20Symbol(chain,token.address)])
  .then(function(r){token.decimals=r[0];token.symbol=r[1]||"Token";return token;})
  .catch(function(){throw new Error("Could not read that token contract on "+chain.name+" (decimals No data). Check the address and chain.");});
}
function refreshBalance(){
 var balEl=document.getElementById("evmPayBal");
 if(!balEl)return;
 if(!session.address){balEl.textContent="-";return;}
 var chain=ui.chain;
 var p;
 try{
  var token=sideToken("pay");
  p=resolveToken(chain,token).then(function(t){
   return t.address?erc20Balance(chain,t.address,session.address)
    :rpcCall(chain,"eth_getBalance",[session.address,"latest"]).then(function(h){return BigInt(h);})
     .then(function(raw){return raw;})
     .then(function(raw){balEl.textContent=formatAmount(raw,18,8)+" "+chain.sym;return null;});
  }).then(function(raw){
   if(raw!==null&&raw!==undefined)balEl.textContent=formatAmount(raw,token.decimals,8)+" "+(token.symbol||"Token");
  });
 }catch(e){balEl.textContent="-";return;}
 p.catch(function(){balEl.textContent="No data";});
}

/* ---------- wallet panel ---------- */
var VAULT_KEY="trenchswap.evm.vault.v1";
function vaultSave(secretText,pin){
 var enc=new TextEncoder();
 var salt=crypto.getRandomValues(new Uint8Array(16));
 var iv=crypto.getRandomValues(new Uint8Array(12));
 return subtle().importKey("raw",enc.encode(String(pin)),"PBKDF2",false,["deriveKey"])
  .then(function(k){return subtle().deriveKey({name:"PBKDF2",salt:salt,iterations:600000,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["encrypt"]);})
  .then(function(key){return subtle().encrypt({name:"AES-GCM",iv:iv},key,enc.encode(secretText));})
  .then(function(ct){
   localStorage.setItem(VAULT_KEY,JSON.stringify({v:1,
    salt:bytesToHex(salt),iv:bytesToHex(iv),ct:bytesToHex(new Uint8Array(ct))}));
  });
}
function vaultLoad(pin){
 var raw=localStorage.getItem(VAULT_KEY);
 if(!raw)return Promise.reject(new Error("No saved EVM wallet on this device."));
 var rec=JSON.parse(raw);var enc=new TextEncoder();
 return subtle().importKey("raw",enc.encode(String(pin)),"PBKDF2",false,["deriveKey"])
  .then(function(k){return subtle().deriveKey({name:"PBKDF2",salt:hexToBytes(rec.salt),iterations:600000,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["decrypt"]);})
  .then(function(key){return subtle().decrypt({name:"AES-GCM",iv:hexToBytes(rec.iv)},key,hexToBytes(rec.ct));})
  .then(function(pt){return new TextDecoder().decode(pt);})
  .catch(function(){throw new Error("Wrong PIN, or the saved EVM wallet could not be checked.");});
}
function setSession(priv,source){
 session.priv=priv;session.address=addressFromPriv(priv);session.source=source;
 refreshWalletPanel();refreshBalance();
}
function activeSolanaMnemonic(){
 try{
  var st=window.state;
  if(st&&st.wallets&&st.wallets[st.activeWallet]&&st.wallets[st.activeWallet].mnemonic)
   return st.wallets[st.activeWallet].mnemonic;
 }catch(e){}
 return null;
}
function refreshWalletPanel(){
 var box=document.getElementById("evmWalletBox");
 if(!box)return;
 if(session.address){
  box.innerHTML='<div class="field"><label class="lbl">EVM WALLET ('+esc(session.source||"unlocked")+')</label>'+
   '<div class="fee" style="word-break:break-all">'+esc(session.address)+'</div>'+
   '<div class="fee">Same address on all 17 EVM chains. Keys stay in this browser session only.</div>'+
   '<button class="btn small ghost" id="evmLock" type="button" style="margin-top:6px">Lock EVM wallet</button></div>';
  document.getElementById("evmLock").addEventListener("click",function(){
   session.priv=null;session.address=null;session.source=null;clearQuote();refreshWalletPanel();refreshBalance();
   setStatus("EVM wallet locked. Nothing was sent.");
  });
  return;
 }
 var hasMnemonic=!!activeSolanaMnemonic();
 var hasVault=false;try{hasVault=!!localStorage.getItem(VAULT_KEY);}catch(e){}
 box.innerHTML='<div class="field"><label class="lbl">EVM WALLET</label>'+
  '<p class="fee">One passphrase can hold both wallets: your TrenchSwap seed phrase derives your Solana wallet and this EVM wallet (path m/44\'/60\'/0\'/0/0). '+
  'Keys are derived and used only in this browser.</p>'+
  (hasMnemonic?'<button class="btn small" id="evmUsePassphrase" type="button">Use my TrenchSwap passphrase wallet</button>':
   '<p class="fee">Unlock or create your TrenchSwap wallet first to reuse its passphrase here, or create or import an EVM wallet below.</p>')+
  (hasVault?'<div class="row" style="margin-top:8px"><input type="password" id="evmPin" class="grow" placeholder="PIN for saved EVM wallet" inputmode="numeric">'+
   '<button class="btn small" id="evmUnlock" type="button">Unlock</button></div>':"")+
  '<button class="btn small ghost" id="evmCreate" type="button" style="margin-top:8px">Create new passphrase wallet</button>'+
  '<details style="margin-top:8px"><summary class="fee" style="cursor:pointer">Advanced: import EVM wallet (seed phrase / private key)</summary>'+
  '<p class="fee" style="color:#fbbf24">Warning: anyone with a seed phrase or private key controls the wallet. Only import on the official TrenchSwap site, never share it. Creating or reusing your passphrase wallet above is safer.</p>'+
  '<input type="password" id="evmImport" autocomplete="off" placeholder="Seed phrase, or EVM private key (0x...)" style="width:100%;margin-top:8px">'+
  '<button class="btn small ghost" id="evmImportBtn" type="button" style="margin-top:6px">Import EVM wallet</button></details>'+
  '<div id="evmWalletMsg" class="fee" style="margin-top:6px"></div></div>';
 var msg=function(t){document.getElementById("evmWalletMsg").textContent=t;};
 if(hasMnemonic)document.getElementById("evmUsePassphrase").addEventListener("click",function(){
  deriveEvmFromMnemonic(activeSolanaMnemonic())
   .then(function(r){setSession(r.priv,"same passphrase as Solana");setStatus("EVM wallet ready: "+r.address);})
   .catch(function(e){msg(e.message);});
 });
 if(hasVault)document.getElementById("evmUnlock").addEventListener("click",function(){
  vaultLoad(document.getElementById("evmPin").value).then(function(secret){
   return unlockFromSecret(secret);
  }).then(function(){setStatus("EVM wallet unlocked.");}).catch(function(e){msg(e.message);});
 });
 document.getElementById("evmCreate").addEventListener("click",function(){
  var words=window.BIP39_WORDS;
  if(!words){msg("Word list No data on this page. Use your TrenchSwap passphrase wallet instead.");return;}
  var list=words.split(" ");
  var entropy=crypto.getRandomValues(new Uint8Array(16));
  subtle().digest("SHA-256",entropy).then(function(h){
   var hash=new Uint8Array(h);
   var bits="";
   entropy.forEach(function(b){bits+=b.toString(2).padStart(8,"0");});
   bits+=hash[0].toString(2).padStart(8,"0").slice(0,4);
   var mnemonic=[];
   for(var i=0;i<12;i++)mnemonic.push(list[parseInt(bits.slice(i*11,i*11+11),2)]);
   var phrase=mnemonic.join(" ");
   deriveEvmFromMnemonic(phrase).then(function(r){
    box.innerHTML='<div class="field"><label class="lbl">WRITE DOWN YOUR SEED PHRASE</label>'+
     '<p class="fee">This one phrase is both your Solana and EVM wallet. Anyone with it owns the funds. '+
     'It is shown once here and never sent anywhere.</p>'+
     '<div class="fee" style="word-break:break-word;font-weight:700">'+esc(phrase)+'</div>'+
     '<div class="fee" style="margin-top:6px">EVM address: '+esc(r.address)+'</div>'+
     '<div class="row" style="margin-top:8px"><input type="password" id="evmNewPin" class="grow" placeholder="PIN to save encrypted on this device (optional)" inputmode="numeric">'+
     '<button class="btn small" id="evmSaveNew" type="button">I wrote it down, continue</button></div></div>';
    document.getElementById("evmSaveNew").addEventListener("click",function(){
     var pin=document.getElementById("evmNewPin").value;
     var done=function(){setSession(r.priv,"created here");setStatus("EVM wallet ready: "+r.address);};
     if(pin)vaultSave(phrase,pin).then(done).catch(function(e){msg(e.message);});
     else done();
    });
   });
  });
 });
 document.getElementById("evmImportBtn").addEventListener("click",function(){
  var secret=document.getElementById("evmImport").value.trim();
  unlockFromSecret(secret).then(function(){
   document.getElementById("evmImport").value="";
   setStatus("EVM wallet imported for this session.");
  }).catch(function(e){msg(e.message);});
 });
}
function unlockFromSecret(secret){
 secret=String(secret||"").trim();
 if(/^0x[0-9a-fA-F]{64}$/.test(secret)){
  var priv=BigInt(secret);
  if(priv<=0n||priv>=N_ORDER)return Promise.reject(new Error("That private key is out of range."));
  setSession(priv,"imported key");
  return Promise.resolve();
 }
 var words=secret.toLowerCase().split(/\s+/);
 if(words.length!==12&&words.length!==24)
  return Promise.reject(new Error("Enter a 12 or 24 word seed phrase, or an EVM private key (0x plus 64 hex characters)."));
 return deriveEvmFromMnemonic(secret).then(function(r){setSession(r.priv,"seed phrase");});
}

/* ---------- quote + confirm ---------- */
function feeBreakdownHtml(ctx){
 var pctUsd=ctx.usdValue*ctx.bps/10000;
 var totalUsd=pctUsd+FLAT_USD;
 return '<div class="kv"><span>You receive (quoted)</span><b>'+esc(formatAmount(ctx.quote.outAmount,ctx.recv.decimals,8))+" "+esc(ctx.recv.symbol)+'</b></div>'+
  '<div class="kv"><span>Minimum received (0.5% slippage)</span><b>'+esc(formatAmount(ctx.quote.minOut,ctx.recv.decimals,8))+" "+esc(ctx.recv.symbol)+'</b></div>'+
  '<div class="kv"><span>TrenchSwap percentage fee ('+(ctx.bps/100).toFixed(2)+'%)</span><b>about '+formatUsd(pctUsd)+'</b></div>'+
  '<div class="kv"><span>TrenchSwap flat fee</span><b>$0.05 = '+esc(formatAmount(ctx.flatWei,18,10))+" "+esc(ctx.chain.sym)+
   ' at the live '+esc(ctx.chain.sym)+' price ('+formatUsd(ctx.nativeUsd)+')</b></div>'+
  '<div class="kv"><span>Total TrenchSwap fee</span><b>about '+formatUsd(totalUsd)+'</b></div>'+
  '<div class="kv"><span>OpenOcean cut</span><b>inside the quoted output, see note</b></div>'+
  '<p class="fee" style="margin-top:6px">Honest fee note: OpenOcean, the aggregator routing this swap, charges its own tiered fee inside the route and keeps 20% of the percentage fee above, so TrenchSwap receives 80% of that percentage leg. '+
  'OpenOcean does not itemize its own cut in the quote, so the exact amount is No data here. It is already reflected in the quoted output above, not added on top. '+
  'The flat $0.05 is sent to the TrenchSwap fee wallet in a separate transfer after the swap confirms, so you never pay it on a swap that did not land. '+
  'Network gas is separate: you pay the swap gas, plus the gas for the flat-fee transfer, which varies by chain. '+
  'ERC-20 sells approve the exact sell amount only, never unlimited.</p>';
}
function getQuote(){
 clearQuote();
 if(!session.address){setStatus("Unlock or create your EVM wallet first. Quotes need your address, and nothing is signed for a quote.");refreshWalletPanel();return;}
 var chain=ui.chain;
 var amountUi=document.getElementById("evmPayAmt").value.trim();
 setStatus("Getting a live quote on "+chain.name+"...");
 var pay,recv;
 try{pay=sideToken("pay");recv=sideToken("recv");}catch(e){setStatus(e.message);return;}
 if(pay.address&&recv.address&&pay.address.toLowerCase()===recv.address.toLowerCase()){
  setStatus("Pay and receive tokens are the same contract. Pick a different pair.");return;
 }
 Promise.all([resolveToken(chain,pay),resolveToken(chain,recv)]).then(function(tokens){
  pay=tokens[0];recv=tokens[1];
  var amountRaw=parseAmount(amountUi,pay.decimals);
  if(amountRaw===null)throw new Error("Enter a valid amount above zero with at most "+pay.decimals+" decimal places.");
  var inAddr=pay.address||NATIVE,outAddr=recv.address||NATIVE;
  return ooQuote(chain,inAddr,outAddr,amountUi,0,session.address).then(function(pricing){
   verifyQuoteShape(chain,pricing,!pay.address,amountRaw);
   var usdValue=(pricing.inUsd&&pricing.inUsd>0)?pricing.inUsd*parseFloat(amountUi):null;
   var bps=feeBpsForUsd(usdValue);
   if(bps===null)throw new Error("The TrenchSwap fee could not be priced (token price No data), so no quote is shown. Nothing was signed or sent.");
   return ooNativePrice(chain,pricing,!pay.address,!recv.address,pay.address,recv.address,session.address)
    .then(function(nativeUsd){
     var flatWei=flatFeeWei(nativeUsd);
     if(flatWei===null)throw new Error("The flat $0.05 fee could not be priced ("+chain.sym+" price No data), so no quote is shown. Nothing was signed or sent.");
     return ooQuote(chain,inAddr,outAddr,amountUi,bps,session.address).then(function(quote){
      verifyQuoteShape(chain,quote,!pay.address,amountRaw);
      ui.quote=quote;
      ui.quoteCtx={chain:chain,pay:pay,recv:recv,amountRaw:amountRaw,amountUi:amountUi,
       bps:bps,usdValue:usdValue,nativeUsd:nativeUsd,flatWei:flatWei,quote:quote};
      document.getElementById("evmRecvAmt").value=formatAmount(quote.outAmount,recv.decimals,8);
      document.getElementById("evmQuoteDetails").innerHTML=feeBreakdownHtml(ui.quoteCtx);
      document.getElementById("evmSwapBtn").disabled=false;
      setStatus("Live quote ready. Review the fees, then tap Swap. The swap re-quotes and re-checks everything before signing.");
     });
    });
  });
 }).catch(function(e){setStatus(e.message||"Quote failed. Nothing was signed or sent.");});
}
function showConfirm(){
 var ctx=ui.quoteCtx;
 if(!ctx||!session.priv){setStatus("Get a live quote and unlock your EVM wallet first.");return;}
 var box=document.getElementById("evmConfirm");
 box.style.display="block";
 box.innerHTML='<b class="head" style="font-size:16px">Confirm EVM swap</b>'+
  '<div class="kv"><span>Chain</span><b>'+esc(ctx.chain.name)+'</b></div>'+
  '<div class="kv"><span>You pay</span><b>'+esc(ctx.amountUi)+" "+esc(ctx.pay.symbol)+'</b></div>'+
  feeBreakdownHtml(ctx)+
  '<p class="fee" style="margin-top:6px">Confirming re-quotes fresh, refuses if the new minimum-out is worse than this quote, '+
  'approves the exact amount if needed, dry-runs the transaction, then signs on this device.</p>'+
  '<button class="btn" id="evmConfirmBtn" type="button" style="margin-top:8px">Confirm and sign</button>'+
  '<button class="btn ghost" id="evmCancelBtn" type="button" style="margin-top:8px">Cancel</button>';
 document.getElementById("evmCancelBtn").addEventListener("click",function(){
  box.style.display="none";box.innerHTML="";setStatus("Cancelled. Nothing was signed or sent.");
 });
 document.getElementById("evmConfirmBtn").addEventListener("click",function(){
  document.getElementById("evmConfirmBtn").disabled=true;
  executeSwap({chain:ctx.chain,priv:session.priv,user:session.address,
   tokenIn:ctx.pay.address,tokenOut:ctx.recv.address,
   amountRaw:ctx.amountRaw,amountUi:ctx.amountUi,displayedMinOut:ctx.quote.minOut},
   setStatus)
  .then(function(out){
   var html='Swap confirmed on '+esc(ctx.chain.name)+'. Tx: <a href="'+ctx.chain.explorer+out.txHash+'" target="_blank" rel="noopener">'+esc(out.txHash)+'</a>. ';
   if(out.flatHash)html+='Flat $0.05 fee sent. Tx: <a href="'+ctx.chain.explorer+out.flatHash+'" target="_blank" rel="noopener">'+esc(out.flatHash)+'</a>.';
   else html+='The flat $0.05 fee transfer did not complete: '+esc(out.flatError||"unknown error")+'. It is not counted as collected.';
   document.getElementById("evmStatus").innerHTML=html;
   box.style.display="none";box.innerHTML="";
   clearQuote();refreshBalance();
  })
  .catch(function(e){
   setStatus(e.message||"Swap refused. Nothing further was signed or sent.");
   var b=document.getElementById("evmConfirmBtn");if(b)b.disabled=false;
  });
 });
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",buildUi);
else buildUi();
})();
