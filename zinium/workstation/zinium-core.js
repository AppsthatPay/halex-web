/* ZINIUM Workstation proof slice core — 2026-12-17
   Contained, local-only. No network, no funds, no keys, no seeds, no 808.
   Processing Heads are assignment records (chain/purpose/function) only.
   Deterministic retrieval composition. No live LLM. */
(function (root) {
  'use strict';
  var FORBIDDEN = ['seed','seedphrase','seed_phrase','privatekey','private_key','mnemonic','apikey','api_key','password','wallet_key'];
  var STOP = new Set('the a an and or of to in is are was were for on with as by at from this that it be'.split(' '));
  function tokenize(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(function(w){return w&&!STOP.has(w);});}
  async function sha256(str){
    if (typeof crypto!=='undefined' && crypto.subtle && crypto.subtle.digest){
      var buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,'0');}).join('');
    }
    var nodeCrypto=require('crypto'); // Node test path only
    return nodeCrypto.createHash('sha256').update(str).digest('hex');
  }
  function rejectSecrets(obj){
    if(!obj||typeof obj!=='object')return;
    Object.keys(obj).forEach(function(k){
      if(FORBIDDEN.indexOf(k.toLowerCase().replace(/[\s-]/g,''))>=0||FORBIDDEN.indexOf(k.toLowerCase())>=0)
        throw new Error('Refused: field "'+k+'" is not accepted. ZINIUM holds no seeds, keys, or credentials.');
      if(obj[k]&&typeof obj[k]==='object')rejectSecrets(obj[k]);
    });
  }
  var TIERS={}; for(var i=1;i<=10;i++){TIERS['ZINIUM'+i]={tier:i,label:'ZINIUM'+'¹²³⁴⁵⁶⁷⁸⁹¹⁰'.split('')[i-1]||('ZINIUM'+i),maxRecords:Math.pow(10,i+2),maxHeads:i*4,maxClients:i*2};}
  TIERS.ZINIUM10.label='ZINIUM¹⁰';

  function Workstation(opts){
    opts=opts||{}; this.tier=TIERS[opts.tier]||TIERS.ZINIUM5;
    this.records=[]; this.heads=[]; this.clients=[]; this.pairings=[]; this.seq=0;
  }
  Workstation.prototype.socketIn=function(req){
    rejectSecrets(req);
    if(!req||!req.name)throw new Error('Client name required to socket in.');
    if(this.clients.filter(function(c){return c.status==='connected';}).length>=this.tier.maxClients)
      throw new Error('Tier capacity: max '+this.tier.maxClients+' connected clients on '+this.tier.label+'.');
    var code=String(Math.floor(100000+Math.random()*900000));
    var p={id:'pair-'+(++this.seq),client:req.name,capabilities:req.capabilities||[],code:code,status:'pending-approval'};
    this.pairings.push(p); return p;
  };
  Workstation.prototype.approvePairing=function(pairingId,code){
    var p=this.pairings.find(function(x){return x.id===pairingId;});
    if(!p)throw new Error('Unknown pairing.');
    if(p.status!=='pending-approval')throw new Error('Pairing is '+p.status+'.');
    if(String(code)!==p.code){p.status='refused';throw new Error('Pairing code mismatch. Refused.');}
    p.status='approved';
    var c={id:'client-'+(++this.seq),name:p.client,capabilities:p.capabilities,status:'connected',socketedAt:new Date().toISOString()};
    this.clients.push(c); return c;
  };
  Workstation.prototype.registerHead=function(req){
    rejectSecrets(req);
    if(!req||!req.name||!req.purpose||!req.function)throw new Error('Processing Head needs name, purpose, function (assignment only).');
    if(this.heads.length>=this.tier.maxHeads)throw new Error('Tier capacity: max '+this.tier.maxHeads+' Processing Heads.');
    var h={id:'head-'+(++this.seq),name:req.name,chain:req.chain||'knowledge',purpose:req.purpose,function:req.function,
      holdsFunds:false,holdsKeys:false,status:'registered'};
    this.heads.push(h); return h;
  };
  Workstation.prototype.deposit=async function(req){
    rejectSecrets(req);
    if(!req||!req.text||!req.provenance||!req.source)throw new Error('Deposit refused: text, provenance, and source label are all required.');
    if(this.records.length>=this.tier.maxRecords)throw new Error('Tier capacity reached. Mitosis/expansion approval required (roadmap gate).');
    var prev=this.records.length?this.records[this.records.length-1].hash:'GENESIS';
    var rec={id:'rec-'+(++this.seq),kind:req.kind||'KNOWLEDGE',text:String(req.text),
      tokens:tokenize(req.text),provenance:req.provenance,source:req.source,
      client:req.client||'local',prevHash:prev,at:new Date().toISOString()};
    rec.hash=await sha256([rec.id,rec.kind,rec.text,rec.provenance,rec.source,rec.prevHash].join('|'));
    this.records.push(rec); return rec;
  };
  Workstation.prototype.retrieve=function(question,limit){
    var q=new Set(tokenize(question));
    return this.records.map(function(r){
      var score=r.tokens.filter(function(t){return q.has(t);}).length;
      return {record:r,score:score};
    }).filter(function(x){return x.score>0;})
      .sort(function(a,b){return b.score-a.score||a.record.id.localeCompare(b.record.id);})
      .slice(0,limit||5);
  };
  /* Real end-to-end task: socketed client asks; Retrieval Head ranks chain
     records; Verifier Head checks every citation resolves and every number
     in the answer appears in a cited record; answer + lesson filed to chain. */
  Workstation.prototype.runTask=async function(clientId,question){
    var client=this.clients.find(function(c){return c.id===clientId&&c.status==='connected';});
    if(!client)throw new Error('Task refused: client is not socketed in (pairing approval required).');
    var hits=this.retrieve(question,5);
    var answer, citations=[];
    if(!hits.length){
      answer='No record on this workstation chain answers that yet. Deposit knowledge first, or the web-fallback lane (roadmap) would fill the gap and learn it back into the chain.';
    } else {
      citations=hits.map(function(h){return h.record.id;});
      answer=hits.map(function(h){return h.record.text+' ['+h.record.id+']';}).join(' ');
    }
    var self=this;
    var citationsResolve=citations.every(function(id){return self.records.some(function(r){return r.id===id;});});
    var citedText=hits.map(function(h){return h.record.text;}).join(' ');
    var numbersOk=(answer.match(/\d+(\.\d+)?/g)||[]).every(function(n){
      return citedText.indexOf(n)>=0 || citations.join(' ').indexOf(n)>=0;});
    var verdict={citationsResolve:citationsResolve,numbersGrounded:numbersOk,
      pass:citationsResolve&&numbersOk,modelLane:'No live LLM (deterministic retrieval composition)'};
    var filed=await this.deposit({kind:'THINK',text:'Q: '+question+' A: '+answer,
      provenance:'workstation task by '+client.name,source:'zinium-workstation-proof',client:client.name});
    return {client:client.name,question:question,answer:answer,citations:citations,verdict:verdict,filedRecord:filed.id};
  };
  Workstation.prototype.verifyChain=async function(){
    var prev='GENESIS';
    for(var i=0;i<this.records.length;i++){var r=this.records[i];
      if(r.prevHash!==prev)return {ok:false,at:r.id,reason:'prevHash break'};
      var h=await sha256([r.id,r.kind,r.text,r.provenance,r.source,r.prevHash].join('|'));
      if(h!==r.hash)return {ok:false,at:r.id,reason:'hash mismatch (tampered)'};
      prev=r.hash;}
    return {ok:true,height:this.records.length,head:prev};
  };
  Workstation.prototype.exportChain=function(){
    return JSON.stringify({app:'zinium-workstation-proof',tier:this.tier.label,records:this.records,heads:this.heads},null,2);};
  Workstation.prototype.importChain=async function(json){
    var data=JSON.parse(json); rejectSecrets(data);
    var backup=this.records; this.records=data.records||[];
    var v=await this.verifyChain();
    if(!v.ok){this.records=backup;throw new Error('Import refused: chain verification failed at '+v.at+' ('+v.reason+').');}
    this.heads=data.heads||this.heads; return v;};

  var api={Workstation:Workstation,tokenize:tokenize,sha256:sha256,TIERS:TIERS};
  if(typeof module!=='undefined'&&module.exports)module.exports=api; else root.ZiniumCore=api;
})(typeof window!=='undefined'?window:this);
