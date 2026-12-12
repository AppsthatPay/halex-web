/* Allocated-token live balances: founder/team/basket TRSW via holdings API. NOT READ on failure. */
(function(){
 var TRSW="3xCdFjWhtM7jxGFNTmwir1E9mAiEdbQhxtcwghkmpump";
 var rows=[["allocFounderBal","AvSBJ5Pbf3o1MNBPKbExZknemjTZpsw2qe2oGhVn9itd"],["allocTeamBal","887VPUeU8HdkUSu5vJqbSbKEvPBTADp5eYWpDMUTmGFU"],["allocBasketBal","Cen8Je76UK5722hB2qbizueXTiX7WJykSRXU54s8pwBc"]];
 function fmt(n){return Number(n).toLocaleString("en-US",{maximumFractionDigits:6})+" TRSW";}
 function load(){
  rows.forEach(function(r){
   var el=document.getElementById(r[0]); if(!el) return;
   fetch("https://trench-share.vercel.app/api/holdings?solana="+r[1]).then(function(x){return x.json();}).then(function(d){
     var h=(d&&d.solana&&d.solana.holdings)||[]; var found=null;
     h.forEach(function(x){if(x.mint===TRSW)found=x.amount;});
     el.textContent=(found===null?"0 TRSW":fmt(found));
   }).catch(function(){el.textContent="NOT READ";});
  });
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",load);else load();
 document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest('[data-tab="stake"]'))setTimeout(load,300);});
})();
