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
    this.records=[]; this.heads=[]; this.clients=[]; this.pairings=[]; this.seq=0; this.queue=[]; this.processors=[]; this.intents=[]; this.procJobs=[];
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
  function headId(name,role){return 'head-'+String(name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+String(role||'worker').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
  function inferRole(h){var s=String((h&&h.name)||'')+' '+String((h&&h.purpose)||'')+' '+String((h&&h.function)||'');
    return /retriev/i.test(s)?'Retriever':/verif/i.test(s)?'Verifier':/memory/i.test(s)?'Memory':/task|worker/i.test(s)?'Worker':'Worker';}
  function validTime(v){return typeof v==='string'&&!isNaN(Date.parse(v))?new Date(v).toISOString():null;}
  /* Legacy snapshots (pre-durable-Heads) restored heads with no role,
     no heartbeatAt and non-canonical ids, so the page showed
     "undefined" and re-registering accumulated duplicates. Normalize
     every head to the canonical stable id head-<name>-<role>, fill
     role/heartbeat/created/executions, merge duplicates (max
     executions, earliest created, latest heartbeat), and remap queue
     headId references from any legacy id to the canonical id. */
  Workstation.prototype.normalizeHeads=function(){
    var now=new Date().toISOString(),byId={},order=[],idMap={};
    (Array.isArray(this.heads)?this.heads:[]).forEach(function(h){
      if(!h||typeof h!=='object')return;
      var name=String(h.name||'Worker Head').trim()||'Worker Head';
      var role=String(h.role||'').trim()||inferRole(h);
      var id=headId(name,role);
      if(h.id)idMap[h.id]=id;
      var heartbeat=validTime(h.heartbeatAt)||validTime(h.heartbeat)||now;
      var created=validTime(h.createdAt)||heartbeat;
      var executions=Number.isFinite(+h.executions)?Math.max(0,+h.executions):0;
      var cur=byId[id];
      if(!cur){
        cur={id:id,name:name,role:role,chain:h.chain||'knowledge',
          purpose:h.purpose||(role+' work'),function:h.function||(role+' execute'),
          holdsFunds:false,holdsKeys:false,
          status:h.status==='working'?'working':'ready',
          createdAt:created,heartbeatAt:heartbeat,executions:executions};
        byId[id]=cur;order.push(cur);
      }else{
        if(created<cur.createdAt)cur.createdAt=created;
        if(heartbeat>cur.heartbeatAt)cur.heartbeatAt=heartbeat;
        cur.executions=Math.max(cur.executions,executions);
        if(!cur.purpose&&h.purpose)cur.purpose=h.purpose;
        if(!cur.function&&h.function)cur.function=h.function;
        if(h.status==='working')cur.status='working';
      }
    });
    this.heads=order;
    if(Array.isArray(this.queue))this.queue.forEach(function(t){
      if(t&&t.headId&&idMap[t.headId])t.headId=idMap[t.headId];
      if(t&&!t.role)t.role=t.type==='verify'?'Verifier':'Retriever';
    });
    return this.heads;
  };
  Workstation.prototype.registerHead=function(req){
    rejectSecrets(req);
    if(!req||!req.name||!req.purpose||!req.function)throw new Error('Processing Head needs name, purpose, function (assignment only).');
    this.normalizeHeads();
    var role=String(req.role||'').trim()||inferRole(req);
    var id=headId(req.name,role); /* canonical stable id; legacy/custom ids never fork a duplicate */
    var existing=this.heads.find(function(h){return h.id===id;});
    if(existing){existing.role=role;existing.chain=existing.chain||req.chain||'knowledge';
      existing.purpose=existing.purpose||req.purpose;existing.function=existing.function||req.function;
      existing.heartbeatAt=new Date().toISOString();existing.status='ready';return existing;}
    if(this.heads.length>=this.tier.maxHeads)throw new Error('Tier capacity: max '+this.tier.maxHeads+' Processing Heads.');
    var now=new Date().toISOString();
    var h={id:id,name:req.name,role:role,chain:req.chain||'knowledge',purpose:req.purpose,function:req.function,
      holdsFunds:false,holdsKeys:false,status:'ready',createdAt:now,heartbeatAt:now,executions:0};
    this.heads.push(h); return h;
  };
  Workstation.prototype.heartbeatHeads=function(){this.normalizeHeads();var now=new Date().toISOString();this.heads.forEach(function(h){h.heartbeatAt=now;if(h.status!=='working')h.status='ready';});return this.heads;};
  Workstation.prototype.enqueueHeadTask=function(req){
    rejectSecrets(req); req=req||{}; this.normalizeHeads();
    var role=req.role||(req.type==='verify'?'Verifier':'Retriever');
    var head=this.heads.find(function(h){return h.role===role;})||this.registerHead({name:role+' Head',role:role,chain:'knowledge',purpose:role==='Verifier'?'check citations and numbers':'rank records for a question',function:role==='Verifier'?'verify citations':'retrieve cited records'});
    var task={id:'job-'+(++this.seq)+'-'+Date.now().toString(36),headId:head.id,role:role,type:req.type||(role==='Verifier'?'verify':'retrieve'),
      payload:{question:String(req.question||''),citations:Array.isArray(req.citations)?req.citations.slice(0,20):[],answer:String(req.answer||'')},
      status:'queued',attempts:0,createdAt:new Date().toISOString(),startedAt:null,finishedAt:null,result:null,error:null};
    this.queue.push(task); if(this.queue.length>200)this.queue=this.queue.slice(-200);
    return task;
  };
  Workstation.prototype.executeHeadTask=async function(task){
    var head=this.heads.find(function(h){return h.id===task.headId;});
    if(!head)throw new Error('Processing Head identity missing: '+task.headId);
    task.status='working';task.attempts++;task.startedAt=new Date().toISOString();head.status='working';head.heartbeatAt=task.startedAt;
    try{
      if(task.role==='Retriever'){
        var hits=this.retrieve(task.payload.question,5);
        task.result={hits:hits.map(function(h){return {recordId:h.record.id,text:h.record.text,source:h.record.source,score:h.score};}),
          citations:hits.map(function(h){return h.record.id;})};
      }else if(task.role==='Verifier'){
        var self=this,citations=task.payload.citations||[];
        var resolve=citations.every(function(id){return self.records.some(function(r){return r.id===id;});});
        var citedText=citations.map(function(id){var r=self.records.find(function(x){return x.id===id;});return r?r.text:'';}).join(' ');
        var numbersOk=((task.payload.answer||'').match(/\d+(\.\d+)?/g)||[]).every(function(n){return citedText.indexOf(n)>=0||citations.join(' ').indexOf(n)>=0;});
        var chain=await this.verifyChain();
        task.result={citationsResolve:resolve,numbersGrounded:numbersOk,chainOk:chain.ok,pass:resolve&&numbersOk&&chain.ok};
      }else throw new Error('Head role has no browser executor: '+task.role);
      task.status='done';task.error=null;
    }catch(e){task.status='failed';task.error=e.message;}
    task.finishedAt=new Date().toISOString();head.status='ready';head.heartbeatAt=task.finishedAt;head.executions=(head.executions||0)+1;
    return task;
  };
  Workstation.prototype.runHeadQueue=async function(limit){
    var done=[],queued=this.queue.filter(function(t){return t.status==='queued'||t.status==='failed';}).slice(0,limit||20);
    for(var i=0;i<queued.length;i++)done.push(await this.executeHeadTask(queued[i]));
    this.heartbeatHeads();return done;
  };

  /* ---- Processor slice (local, offline) ----
     ProcessorRecord: agentified process/token processor. Assignment +
     queue + memory pointer only. holdsFunds/holdsKeys always false.
     IntentRecord: proposed action (e.g. token deployment). Proposed
     only; execution/signing is owner-only outside ZINIUM, never here.
     No network calls anywhere in this core. */
  var PROC_SCOPES=['deposit_knowledge','retrieve','verify_chain','enqueue_job','propose_intent'];
  function deny(code,msg){var e=new Error(msg);e.code=code;e.denyCode=code;return e;}
  Workstation.prototype.maxProcessors=function(){return this.tier.maxHeads;};
  Workstation.prototype.normalizeProcessors=function(){
    var now=new Date().toISOString(),seen={},out=[];
    (Array.isArray(this.processors)?this.processors:[]).forEach(function(x){
      if(!x||typeof x!=='object'||!x.id||seen[x.id])return; seen[x.id]=1;
      x.kind=x.kind==='token'?'token':'process';
      x.status=x.status==='retired'?'retired':'active';
      x.scopes=(Array.isArray(x.scopes)?x.scopes:PROC_SCOPES.slice()).filter(function(v){return PROC_SCOPES.indexOf(v)>=0;});
      x.lineage=Array.isArray(x.lineage)?x.lineage:[];
      x.parentId=x.parentId||null; x.chainId=x.chainId||'knowledge';
      x.memoryPointer=x.memoryPointer||{chainHeight:0,headHash:'GENESIS'};
      x.capacity=x.capacity&&+x.capacity.maxJobs>0?{maxJobs:Math.min(50,+x.capacity.maxJobs)}:{maxJobs:5};
      x.jobsDone=Number.isFinite(+x.jobsDone)?Math.max(0,+x.jobsDone):0;
      x.createdAt=validTime(x.createdAt)||now; x.heartbeatAt=validTime(x.heartbeatAt)||now;
      x.holdsFunds=false; x.holdsKeys=false; out.push(x);
    });
    this.processors=out;
    if(!Array.isArray(this.intents))this.intents=[];
    if(!Array.isArray(this.procJobs))this.procJobs=[];
    return out;
  };
  Workstation.prototype.registerProcessor=function(req){
    rejectSecrets(req); req=req||{}; this.normalizeProcessors();
    if(!req.name)throw deny('INVALID_INPUT','ProcessorRecord needs a name.');
    var kind=req.kind==='token'?'token':'process';
    var existing=this.processors.find(function(x){return x.status==='active'&&x.kind===kind&&x.name===String(req.name);});
    if(existing){existing.heartbeatAt=new Date().toISOString();return existing;}
    var active=this.processors.filter(function(x){return x.status==='active';}).length;
    if(active>=this.maxProcessors())throw deny('DENY_CAPACITY','Capacity deny: max '+this.maxProcessors()+' active processors on '+this.tier.label+'. Retire one first.');
    var now=new Date().toISOString();
    var rec={recordType:'ProcessorRecord',id:'proc-'+(++this.seq)+'-'+Date.now().toString(36),
      name:String(req.name).slice(0,64),kind:kind,role:String(req.role||(kind==='token'?'TokenProcessor':'Worker')).slice(0,32),
      chainId:String(req.chainId||'knowledge').slice(0,32),parentId:req.parentId||null,
      lineage:Array.isArray(req.lineage)?req.lineage.slice(0,20):[],
      scopes:(Array.isArray(req.scopes)?req.scopes:PROC_SCOPES).filter(function(v){return PROC_SCOPES.indexOf(v)>=0;}),
      memoryPointer:{chainHeight:this.records.length,headHash:this.records.length?this.records[this.records.length-1].hash:'GENESIS'},
      capacity:{maxJobs:Math.max(1,Math.min(50,+req.maxJobs||5))},
      status:'active',jobsDone:0,holdsFunds:false,holdsKeys:false,createdAt:now,heartbeatAt:now};
    this.processors.push(rec); return rec;
  };
  Workstation.prototype.getProcessor=function(id){
    this.normalizeProcessors();
    var x=this.processors.find(function(p){return p.id===id;});
    if(!x)throw deny('INVALID_INPUT','Unknown processor: '+id);
    return x;
  };
  Workstation.prototype.enqueueProcessorJob=function(processorId,req){
    rejectSecrets(req); req=req||{};
    var proc=this.getProcessor(processorId);
    if(proc.status!=='active')throw deny('DENY_CAPABILITY','Processor is retired: '+proc.id);
    var queued=this.procJobs.filter(function(j){return j.processorId===proc.id&&j.status==='queued';}).length;
    if(queued>=proc.capacity.maxJobs)throw deny('DENY_CAPACITY','Capacity deny: processor queue full ('+proc.capacity.maxJobs+'). Run or retire jobs first.');
    var job={id:'pjob-'+(++this.seq)+'-'+Date.now().toString(36),processorId:proc.id,
      type:['retrieve','verify','propose_intent'].indexOf(req.type)>=0?req.type:'retrieve',
      question:String(req.question||'').slice(0,500),status:'queued',result:null,error:null,
      createdAt:new Date().toISOString(),finishedAt:null};
    this.procJobs.push(job); if(this.procJobs.length>200)this.procJobs=this.procJobs.slice(-200);
    return job;
  };
  Workstation.prototype.runProcessorJobs=async function(processorId){
    var proc=this.getProcessor(processorId),done=[];
    if(proc.status!=='active')throw deny('DENY_CAPABILITY','Processor is retired: '+proc.id);
    var queued=this.procJobs.filter(function(j){return j.processorId===proc.id&&j.status==='queued';});
    for(var i=0;i<queued.length;i++){var job=queued[i];
      try{
        if(job.type==='verify'){var v=await this.verifyChain();job.result={chainOk:v.ok,height:v.height};}
        else{var hits=this.retrieve(job.question,5);
          job.result={citations:hits.map(function(h){return h.record.id;}),offline:true};}
        job.status='done';
      }catch(e){job.status='failed';job.error=e.message;}
      job.finishedAt=new Date().toISOString();proc.jobsDone++;proc.heartbeatAt=job.finishedAt;
      proc.memoryPointer={chainHeight:this.records.length,headHash:this.records.length?this.records[this.records.length-1].hash:'GENESIS'};
      done.push(job);
    }
    return done;
  };
  Workstation.prototype.verifyProcessor=async function(processorId){
    var proc=this.getProcessor(processorId);
    var chain=await this.verifyChain();
    var checks={holdsNoFunds:proc.holdsFunds===false,holdsNoKeys:proc.holdsKeys===false,
      scopesAllowed:proc.scopes.every(function(v){return PROC_SCOPES.indexOf(v)>=0;}),
      memoryPointerSane:!!proc.memoryPointer&&Number.isFinite(+proc.memoryPointer.chainHeight),
      chainOk:chain.ok,active:proc.status==='active'};
    var pass=Object.keys(checks).every(function(k){return checks[k];});
    return {processorId:proc.id,pass:pass,checks:checks,chainHeight:this.records.length};
  };
  Workstation.prototype.mitosisProcessor=async function(processorId,newName){
    var parent=this.getProcessor(processorId);
    if(parent.status!=='active')throw deny('DENY_CAPABILITY','Cannot clone a retired processor.');
    var child=this.registerProcessor({name:newName||(parent.name+' clone'),kind:parent.kind,role:parent.role,
      chainId:parent.chainId,parentId:parent.id,lineage:parent.lineage.concat([parent.id]),
      scopes:parent.scopes.slice(),maxJobs:parent.capacity.maxJobs});
    if(child.id===parent.id)throw deny('INVALID_INPUT','Mitosis needs a new processor name.');
    var v=await this.verifyProcessor(child.id);
    if(!v.pass){child.status='retired';throw deny('DENY_CAPABILITY','Mitosis self-test failed; clone retired.');}
    return child;
  };
  Workstation.prototype.retireProcessor=function(processorId){
    var proc=this.getProcessor(processorId);
    proc.status='retired';proc.heartbeatAt=new Date().toISOString();
    this.procJobs.forEach(function(j){if(j.processorId===proc.id&&j.status==='queued'){j.status='cancelled';j.finishedAt=proc.heartbeatAt;}});
    return proc;
  };
  Workstation.prototype.proposeTokenIntent=function(processorId,req){
    rejectSecrets(req); req=req||{};
    var proc=this.getProcessor(processorId);
    if(proc.status!=='active')throw deny('DENY_CAPABILITY','Processor is retired: '+proc.id);
    if(proc.scopes.indexOf('propose_intent')<0)throw deny('DENY_CAPABILITY','Processor scope lacks propose_intent.');
    if(!req.name||!req.symbol)throw deny('INVALID_INPUT','Token intent needs name and symbol (proposal only).');
    var intent={recordType:'IntentRecord',id:'intent-'+(++this.seq)+'-'+Date.now().toString(36),
      processorId:proc.id,type:'token_deploy',
      payload:{name:String(req.name).slice(0,64),symbol:String(req.symbol).slice(0,16).toUpperCase(),
        chain:String(req.chain||'solana').slice(0,32)},
      status:'proposed-owner-sign-only',requiresOwnerSign:true,signed:false,executed:false,
      holdsFunds:false,holdsKeys:false,createdAt:new Date().toISOString(),
      note:'Proposal only. Owner signs outside ZINIUM if they choose. ZINIUM never signs, mints, or holds keys/funds.'};
    this.intents.push(intent); return intent;
  };
  Workstation.prototype.executeIntent=function(intentId){
    throw deny('DENY_OWNER_ONLY','Intent execution is owner-only outside ZINIUM. Intent '+(intentId||'')+' stays proposed; no signing, minting, funds, or keys here.');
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
  Workstation.prototype.exportChain=function(extra){
    this.normalizeHeads();
    var snap={app:'zinium-workstation-proof',version:2,tier:this.tier.label,exportedAt:new Date().toISOString(),
      storage:'browser-local IndexedDB snapshot; no backend',records:this.records,heads:this.heads,queue:this.queue,processors:this.normalizeProcessors(),intents:this.intents,procJobs:this.procJobs,seq:this.seq};
    if(extra&&extra.audit)snap.audit=extra.audit;
    return JSON.stringify(snap,null,2);};
  Workstation.prototype.importChain=async function(json){
    var data=JSON.parse(json); rejectSecrets(data);
    var backup=this.records; this.records=data.records||[];
    var v=await this.verifyChain();
    if(!v.ok){this.records=backup;throw new Error('Import refused: chain verification failed at '+v.at+' ('+v.reason+').');}
    this.heads=Array.isArray(data.heads)?data.heads:this.heads; this.queue=data.queue||[]; this.processors=Array.isArray(data.processors)?data.processors:[]; this.intents=Array.isArray(data.intents)?data.intents:[]; this.procJobs=Array.isArray(data.procJobs)?data.procJobs:[]; this.normalizeProcessors(); this.seq=Math.max(this.seq,data.seq||0,this.records.length);
    this.normalizeHeads(); /* fills legacy role/heartbeat, dedupes stable id, remaps queue */
    this.heads.forEach(function(h){if(h.status==='working')h.status='ready';});
    return v;};

  var api={Workstation:Workstation,tokenize:tokenize,sha256:sha256,TIERS:TIERS,PROC_SCOPES:PROC_SCOPES};
  if(typeof module!=='undefined'&&module.exports)module.exports=api; else root.ZiniumCore=api;
})(typeof window!=='undefined'?window:this);
