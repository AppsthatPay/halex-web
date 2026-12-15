// TrenchNet live chart + stats. Real data only; honest NOT READ on failure.
(function(){
function fmt(n){if(n==null||isNaN(n))return 'NOT READ';if(Math.abs(n)<0.01)return '$'+Number(n).toFixed(8);return '$'+Number(n).toLocaleString(undefined,{maximumFractionDigits:2});}
document.querySelectorAll('[data-tn-pool]').forEach(function(el){
 var pool=el.getAttribute('data-tn-pool'),sym=el.getAttribute('data-tn-sym');
 var url='https://api.geckoterminal.com/api/v2/networks/solana/pools/'+pool+'/ohlcv/hour?aggregate=1&limit=72&currency=usd';
 fetch(url,{headers:{'Accept':'application/json'}}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
  var rows=(j.data.attributes.ohlcv_list||[]).slice().sort(function(a,b){return a[0]-b[0]});
  if(rows.length<2)throw 0;
  var closes=rows.map(function(r){return r[4]}),vols=rows.map(function(r){return r[5]});
  var lo=Math.min.apply(null,closes),hi=Math.max.apply(null,closes),pad=(hi-lo)*0.12||hi*0.05;lo-=pad;hi+=pad;
  var vmax=Math.max.apply(null,vols)||1,W=820,H=260,n=rows.length;
  var pts=closes.map(function(c,i){return (i/(n-1)*W).toFixed(1)+','+(H-40-(c-lo)/(hi-lo)*(H-70)).toFixed(1)}).join(' ');
  var bars=vols.map(function(v,i){return '<rect x="'+(i/(n-1)*W-3).toFixed(1)+'" y="'+(H-8-v/vmax*34).toFixed(1)+'" width="6" height="'+(v/vmax*34).toFixed(1)+'" fill="#7c3aed" opacity="0.55"/>'}).join('');
  el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+sym+' live price chart" style="width:100%;height:auto;display:block"><polyline points="'+pts+'" fill="none" stroke="#a78bfa" stroke-width="3" stroke-linejoin="round"/>'+bars+'<text x="4" y="18" fill="#b7a8d9" font-size="15">High '+fmt(Math.max.apply(null,closes))+'</text><text x="4" y="'+(H-46)+'" fill="#b7a8d9" font-size="15">Low '+fmt(Math.min.apply(null,closes))+'</text><text x="4" y="'+(H-12)+'" fill="#8f7fc0" font-size="13">Live hourly closes, last '+n+' points, volume bars below. Source: GeckoTerminal, loaded '+new Date().toLocaleString()+'.</text></svg>';
 }).catch(function(){var note=document.createElement('p');note.className='meta';note.textContent='Live chart refresh: NOT READ right now. The dated snapshot chart above is the last data read.';el.appendChild(note);});
});
document.querySelectorAll('[data-tn-ca]').forEach(function(el){
 var ca=el.getAttribute('data-tn-ca');
 fetch('https://lite-api.jup.ag/price/v3?ids='+ca).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
  var d=j[ca];if(!d||!d.usdPrice)throw 0;
  var p=el.querySelector('[data-live-price]');if(p)p.textContent=fmt(d.usdPrice);
  var l=el.querySelector('[data-live-liq]');if(l&&d.liquidity)l.textContent=fmt(d.liquidity);
  var t=el.querySelector('[data-live-time]');if(t)t.textContent='Live price and liquidity refreshed from Jupiter at '+new Date().toLocaleString()+'.';
 }).catch(function(){var t=el.querySelector('[data-live-time]');if(t)t.textContent='Live refresh: NOT READ right now. Dated snapshot values are shown.';});
});
})();
