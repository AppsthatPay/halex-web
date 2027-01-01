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
    this.spus=[]; this.innerChains=[]; this.shareGrants=[]; this.shareProposals=[]; this.imaginationForks=[]; this.spuLedger=[];
    this.abacus=null; this.breathing=null;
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
  /* ---- SPU slice (sparse, local, offline) ----
     SPU = Satoshi-level Processor Unit: the smallest logical agentified
     unit. Address space is declared huge (1000^5 vision) but SPARSE:
     only allocated SPUs materialize as records; billions are never
     created, stored, or claimed running. Storage/processing accounting
     is decimal to 8 places (0.00000001, satoshi-level granularity)
     using integer arithmetic only. Units are accounting credits for
     local capacity planning ONLY: not money, not a token, no funds,
     no keys, no transfer, no cash value.
     Inner chains: each SPU may own an isolated hash chain anchored to
     the outer chain head. Inner records never enter outer retrieval.
     ShareGrant: owner grants read/append/propose on one inner chain to
     one named grantee; revocable; revoked/scope-mismatch fails closed.
     Imagination: labelled speculative fork, excluded from retrieval;
     promotion to the main chain is Verifier-only. */
  var SPU_ADDRESS_SPACE='1000^5 logical (sparse; only allocated SPUs materialize)';
  var SHARE_SCOPES=['read','append','propose'];
  function parseDec(v,field){
    var s=String(v==null?'0':v).trim();
    if(!/^\d+(\.\d{1,8})?$/.test(s))throw deny('INVALID_INPUT',(field||'amount')+' must be a non-negative decimal with at most 8 places: '+s);
    var p=s.split('.');return BigInt(p[0])*100000000n+BigInt(((p[1]||'')+'00000000').slice(0,8));
  }
  function fmtDec(units){
    var neg=units<0n; if(neg)units=-units;
    var whole=units/100000000n, frac=String(units%100000000n).padStart(8,'0');
    return (neg?'-':'')+whole.toString()+'.'+frac;
  }
  Workstation.prototype.normalizeSpus=function(){
    var now=new Date().toISOString(),seen={},out=[];
    (Array.isArray(this.spus)?this.spus:[]).forEach(function(x){
      if(!x||typeof x!=='object'||!x.id||seen[x.id])return; seen[x.id]=1;
      x.recordType='SPURecord'; x.status=x.status==='retired'?'retired':'active';
      x.ability=String(x.ability||'general').slice(0,48);
      x.processorId=x.processorId||null; x.innerChainId=x.innerChainId||null;
      x.allowance=x.allowance||{}; x.spent=x.spent||{};
      ['storage','processing'].forEach(function(k){
        try{x.allowance[k]=fmtDec(parseDec(x.allowance[k]||'1.00000000'));}catch(e){x.allowance[k]='1.00000000';}
        try{x.spent[k]=fmtDec(parseDec(x.spent[k]||'0'));}catch(e){x.spent[k]='0.00000000';}
      });
      x.jobsDone=Number.isFinite(+x.jobsDone)?Math.max(0,+x.jobsDone):0;
      x.createdAt=validTime(x.createdAt)||now; x.heartbeatAt=validTime(x.heartbeatAt)||now;
      x.holdsFunds=false; x.holdsKeys=false; x.unit='accounting-credit (not money/token)';
      out.push(x);
    });
    this.spus=out;
    if(!Array.isArray(this.innerChains))this.innerChains=[];
    if(!Array.isArray(this.shareGrants))this.shareGrants=[];
    if(!Array.isArray(this.shareProposals))this.shareProposals=[];
    if(!Array.isArray(this.imaginationForks))this.imaginationForks=[];
    if(!Array.isArray(this.spuLedger))this.spuLedger=[];
    return out;
  };
  Workstation.prototype.outerAnchor=function(){
    return {outerHeight:this.records.length,outerHead:this.records.length?this.records[this.records.length-1].hash:'GENESIS'};
  };
  Workstation.prototype.allocateSpu=function(req){
    rejectSecrets(req); req=req||{}; this.normalizeSpus(); this.normalizeProcessors();
    var label=String(req.label||req.ability||'spu').slice(0,48);
    var existing=this.spus.find(function(x){return x.status==='active'&&x.label===label&&(x.processorId||null)===(req.processorId||null);});
    if(existing){existing.heartbeatAt=new Date().toISOString();return existing;}
    var active=this.spus.filter(function(x){return x.status==='active';}).length;
    var cap=this.tier.maxHeads*25; /* materialized cap; address space stays sparse/logical */
    if(active>=cap)throw deny('DENY_CAPACITY','Capacity deny: max '+cap+' materialized SPUs on '+this.tier.label+' (address space is sparse/logical, not materialized).');
    if(req.processorId)this.getProcessor(req.processorId);
    var now=new Date().toISOString();
    var idx=String(++this.seq);
    var spu={recordType:'SPURecord',id:'spu-'+idx+'-'+Date.now().toString(36),
      address:'zinium5/spu/'+idx,label:label,ability:String(req.ability||label).slice(0,48),
      processorId:req.processorId||null,innerChainId:null,status:'active',
      addressSpace:SPU_ADDRESS_SPACE,materialized:true,
      allowance:{storage:fmtDec(parseDec(req.storageAllowance==null?'1.00000000':req.storageAllowance,'storageAllowance')),
                 processing:fmtDec(parseDec(req.processingAllowance==null?'1.00000000':req.processingAllowance,'processingAllowance'))},
      spent:{storage:'0.00000000',processing:'0.00000000'},
      unit:'accounting-credit (not money/token)',jobsDone:0,
      holdsFunds:false,holdsKeys:false,createdAt:now,heartbeatAt:now};
    this.spus.push(spu); return spu;
  };
  Workstation.prototype.getSpu=function(id){
    this.normalizeSpus();
    var x=this.spus.find(function(s){return s.id===id||s.address===id;});
    if(!x)throw deny('INVALID_INPUT','Unknown SPU: '+id);
    return x;
  };
  Workstation.prototype.spuBalance=function(spu){
    return {storage:fmtDec(parseDec(spu.allowance.storage)-parseDec(spu.spent.storage)),
            processing:fmtDec(parseDec(spu.allowance.processing)-parseDec(spu.spent.processing)),
            unit:spu.unit};
  };
  Workstation.prototype.chargeSpu=function(spuId,kind,amount,reason){
    var spu=this.getSpu(spuId);
    if(spu.status!=='active')throw deny('DENY_CAPABILITY','SPU is retired: '+spu.id);
    if(kind!=='storage'&&kind!=='processing')throw deny('INVALID_INPUT','Charge kind must be storage or processing.');
    var cost=parseDec(amount,kind+' charge');
    var remaining=parseDec(spu.allowance[kind])-parseDec(spu.spent[kind]);
    if(cost>remaining)throw deny('DENY_CAPACITY','Capacity deny: SPU '+kind+' allowance exhausted (remaining '+fmtDec(remaining)+' accounting credits, need '+fmtDec(cost)+'). No funds involved; owner raises allowance or retires work.');
    spu.spent[kind]=fmtDec(parseDec(spu.spent[kind])+cost);
    spu.heartbeatAt=new Date().toISOString();
    var entry={id:'spu-ledger-'+(++this.seq),spuId:spu.id,kind:kind,amount:fmtDec(cost),
      reason:String(reason||kind).slice(0,80),balanceAfter:this.spuBalance(spu)[kind],
      unit:spu.unit,at:spu.heartbeatAt};
    this.spuLedger.push(entry); if(this.spuLedger.length>500)this.spuLedger=this.spuLedger.slice(-500);
    return entry;
  };
  Workstation.prototype.createInnerChain=async function(spuId,req){
    rejectSecrets(req); req=req||{};
    var spu=this.getSpu(spuId);
    if(spu.status!=='active')throw deny('DENY_CAPABILITY','SPU is retired: '+spu.id);
    var existing=this.innerChains.find(function(c){return c.spuId===spu.id&&c.status==='active';});
    if(existing)return existing;
    this.chargeSpu(spu.id,'storage','0.00010000','inner chain create');
    var anchor=this.outerAnchor(),now=new Date().toISOString();
    var chain={recordType:'InnerChainRecord',id:'inner-'+(++this.seq)+'-'+Date.now().toString(36),
      spuId:spu.id,name:String(req.name||(spu.label+' inner')).slice(0,64),
      isolated:true,status:'active',records:[],proposals:[],
      anchor:{outerHeight:anchor.outerHeight,outerHead:anchor.outerHead,innerHeight:0,innerHead:'GENESIS',anchoredAt:now},
      createdAt:now};
    this.innerChains.push(chain); spu.innerChainId=chain.id;
    return chain;
  };
  Workstation.prototype.getInnerChain=function(id){
    this.normalizeSpus();
    var c=this.innerChains.find(function(x){return x.id===id;});
    if(!c)throw deny('INVALID_INPUT','Unknown inner chain: '+id);
    return c;
  };
  Workstation.prototype.appendInner=async function(innerChainId,req){
    rejectSecrets(req); req=req||{};
    var chain=this.getInnerChain(innerChainId);
    if(chain.status!=='active')throw deny('DENY_CAPABILITY','Inner chain is not active: '+chain.id);
    if(!req.text)throw deny('INVALID_INPUT','Inner append needs text.');
    var text=String(req.text).slice(0,4000);
    /* storage: 0.00000001 per byte (satoshi-level), min 0.00000010 */
    var bytes=new TextEncoder().encode(text).length;
    var cost=BigInt(Math.max(10,bytes));
    this.chargeSpu(chain.spuId,'storage',fmtDec(cost),'inner append '+bytes+'B');
    var prev=chain.records.length?chain.records[chain.records.length-1].hash:'GENESIS';
    var rec={id:'irec-'+(++this.seq),innerChainId:chain.id,kind:req.kind||'INNER',
      text:text,tokens:tokenize(text),source:String(req.source||'inner').slice(0,120),
      author:String(req.author||'owner').slice(0,64),prevHash:prev,at:new Date().toISOString(),isolated:true};
    rec.hash=await sha256([rec.id,chain.id,rec.kind,rec.text,rec.source,rec.author,rec.prevHash].join('|'));
    chain.records.push(rec); return rec;
  };
  Workstation.prototype.retrieveInner=function(innerChainId,question,limit){
    var chain=this.getInnerChain(innerChainId);
    var q=new Set(tokenize(question));
    return chain.records.map(function(r){
      return {record:r,score:r.tokens.filter(function(t){return q.has(t);}).length};
    }).filter(function(x){return x.score>0;})
      .sort(function(a,b){return b.score-a.score||a.record.id.localeCompare(b.record.id);})
      .slice(0,limit||5);
  };
  Workstation.prototype.verifyInnerChain=async function(innerChainId){
    var chain=this.getInnerChain(innerChainId),prev='GENESIS';
    for(var i=0;i<chain.records.length;i++){var r=chain.records[i];
      if(r.prevHash!==prev)return {ok:false,at:r.id,reason:'prevHash break'};
      var h=await sha256([r.id,chain.id,r.kind,r.text,r.source,r.author,r.prevHash].join('|'));
      if(h!==r.hash)return {ok:false,at:r.id,reason:'hash mismatch (tampered)'};
      prev=r.hash;}
    return {ok:true,innerChainId:chain.id,height:chain.records.length,head:prev,anchor:chain.anchor,isolated:true};
  };
  Workstation.prototype.anchorInnerChain=async function(innerChainId){
    var chain=this.getInnerChain(innerChainId);
    var v=await this.verifyInnerChain(innerChainId);
    if(!v.ok)throw deny('DENY_CAPABILITY','Inner chain verification failed at '+v.at+'; anchor refused.');
    this.chargeSpu(chain.spuId,'processing','0.00001000','inner anchor');
    var a=this.outerAnchor();
    chain.anchor={outerHeight:a.outerHeight,outerHead:a.outerHead,innerHeight:v.height,innerHead:v.head,anchoredAt:new Date().toISOString()};
    return chain.anchor;
  };
  Workstation.prototype.runSpuJob=async function(spuId,req){
    rejectSecrets(req); req=req||{};
    var spu=this.getSpu(spuId);
    if(spu.status!=='active')throw deny('DENY_CAPABILITY','SPU is retired: '+spu.id);
    this.chargeSpu(spu.id,'processing','0.00001000','spu job '+(req.type||'retrieve-inner'));
    var result;
    if(req.type==='verify-inner'&&spu.innerChainId)result=await this.verifyInnerChain(spu.innerChainId);
    else if(spu.innerChainId)result={citations:this.retrieveInner(spu.innerChainId,req.question||'',5).map(function(h){return h.record.id;}),isolated:true,offline:true};
    else result={citations:this.retrieve(req.question||'',5).map(function(h){return h.record.id;}),offline:true};
    spu.jobsDone++; spu.heartbeatAt=new Date().toISOString();
    return {spuId:spu.id,result:result,balance:this.spuBalance(spu)};
  };
  Workstation.prototype.retireSpu=function(spuId){
    var spu=this.getSpu(spuId); spu.status='retired'; spu.heartbeatAt=new Date().toISOString();
    return spu;
  };
  /* ShareGrant — owner creates/revokes; grantee uses inside scope only. */
  Workstation.prototype.createShareGrant=function(req){
    rejectSecrets(req); req=req||{}; this.normalizeSpus();
    var chain=this.getInnerChain(req.innerChainId);
    if(!req.grantee)throw deny('INVALID_INPUT','ShareGrant needs a named grantee.');
    var scopes=(Array.isArray(req.scopes)?req.scopes:['read']).filter(function(v){return SHARE_SCOPES.indexOf(v)>=0;});
    if(!scopes.length)throw deny('INVALID_INPUT','ShareGrant scopes must include read, append, and/or propose.');
    var grant={recordType:'ShareGrant',id:'grant-'+(++this.seq)+'-'+Date.now().toString(36),
      innerChainId:chain.id,spuId:chain.spuId,grantee:String(req.grantee).slice(0,64),
      scopes:scopes,status:'active',createdAt:new Date().toISOString(),revokedAt:null,
      note:'Scoped share of one inner chain only. No funds, no keys, no outer-chain access.'};
    this.shareGrants.push(grant); return grant;
  };
  Workstation.prototype.revokeShareGrant=function(grantId){
    this.normalizeSpus();
    var g=this.shareGrants.find(function(x){return x.id===grantId;});
    if(!g)throw deny('INVALID_INPUT','Unknown ShareGrant: '+grantId);
    g.status='revoked'; g.revokedAt=new Date().toISOString(); return g;
  };
  Workstation.prototype.checkShareGrant=function(grantId,grantee,scope){
    this.normalizeSpus();
    var g=this.shareGrants.find(function(x){return x.id===grantId;});
    if(!g)throw deny('INVALID_INPUT','Unknown ShareGrant: '+grantId);
    if(g.status!=='active')throw deny('DENY_REVOKED','ShareGrant revoked: '+g.id+'. Access fails closed.');
    if(g.grantee!==String(grantee||''))throw deny('DENY_CAPABILITY','ShareGrant grantee mismatch.');
    if(g.scopes.indexOf(scope)<0)throw deny('DENY_CAPABILITY','ShareGrant scope lacks '+scope+' (granted: '+g.scopes.join(', ')+').');
    return g;
  };
  Workstation.prototype.useShareGrant=async function(grantId,req){
    rejectSecrets(req); req=req||{};
    var action=['read','append','propose'].indexOf(req.action)>=0?req.action:'read';
    var g=this.checkShareGrant(grantId,req.grantee,action);
    var chain=this.getInnerChain(g.innerChainId);
    if(action==='read'){
      this.chargeSpu(chain.spuId,'processing','0.00000100','shared read');
      return {grantId:g.id,action:action,innerChainId:chain.id,
        hits:this.retrieveInner(chain.id,req.question||'',5).map(function(h){return {recordId:h.record.id,text:h.record.text,source:h.record.source,score:h.score};})};
    }
    if(action==='append'){
      var rec=await this.appendInner(chain.id,{text:req.text,source:req.source||'shared append',author:g.grantee});
      return {grantId:g.id,action:action,record:rec};
    }
    /* propose: lands as a proposal, never as an inner record directly */
    if(!req.text)throw deny('INVALID_INPUT','Shared proposal needs text.');
    this.chargeSpu(chain.spuId,'storage','0.00000100','shared proposal');
    var prop={recordType:'ShareProposal',id:'sprop-'+(++this.seq)+'-'+Date.now().toString(36),
      grantId:g.id,innerChainId:chain.id,grantee:g.grantee,text:String(req.text).slice(0,2000),
      status:'proposed',createdAt:new Date().toISOString()};
    this.shareProposals.push(prop); chain.proposals.push(prop.id);
    return {grantId:g.id,action:action,proposal:prop};
  };
  /* Imagination — labelled speculative fork. Never retrieved as fact.
     Promotion into the main chain is Verifier-only and citation-gated. */
  Workstation.prototype.forkImagination=function(req){
    rejectSecrets(req); req=req||{}; this.normalizeSpus();
    var fork={recordType:'ImaginationFork',id:'imag-'+(++this.seq)+'-'+Date.now().toString(36),
      name:String(req.name||'Imagination').slice(0,64),label:'IMAGINATION — speculative, not fact',
      baseAnchor:this.outerAnchor(),records:[],status:'open',createdAt:new Date().toISOString()};
    this.imaginationForks.push(fork); return fork;
  };
  Workstation.prototype.getImaginationFork=function(id){
    this.normalizeSpus();
    var f=this.imaginationForks.find(function(x){return x.id===id;});
    if(!f)throw deny('INVALID_INPUT','Unknown imagination fork: '+id);
    return f;
  };
  Workstation.prototype.depositImagination=async function(forkId,req){
    rejectSecrets(req); req=req||{};
    var fork=this.getImaginationFork(forkId);
    if(!req.text)throw deny('INVALID_INPUT','Imagination deposit needs text.');
    var prev=fork.records.length?fork.records[fork.records.length-1].hash:'GENESIS';
    var rec={id:'imrec-'+(++this.seq),forkId:fork.id,kind:'IMAGINATION',label:fork.label,
      text:String(req.text).slice(0,4000),citations:Array.isArray(req.citations)?req.citations.slice(0,10):[],
      source:String(req.source||'imagination').slice(0,120),prevHash:prev,
      status:'speculative',promotedRecordId:null,at:new Date().toISOString()};
    rec.hash=await sha256([rec.id,fork.id,rec.text,rec.citations.join(','),rec.prevHash].join('|'));
    fork.records.push(rec); return rec;
  };
  Workstation.prototype.promoteImagination=async function(forkId,recordId,verifierId){
    var fork=this.getImaginationFork(forkId);
    var rec=fork.records.find(function(r){return r.id===recordId;});
    if(!rec)throw deny('INVALID_INPUT','Unknown imagination record: '+recordId);
    if(rec.status==='promoted')throw deny('DENY_CAPABILITY','Imagination record already promoted: '+rec.promotedRecordId);
    this.normalizeHeads(); this.normalizeProcessors();
    var head=this.heads.find(function(h){return h.id===verifierId;});
    var proc=this.processors.find(function(p){return p.id===verifierId;});
    var isVerifier=(head&&head.role==='Verifier')||(proc&&proc.role==='Verifier'&&proc.status==='active');
    if(!isVerifier)throw deny('DENY_CAPABILITY','Imagination promotion is Verifier-only. A Verifier Head/processor must promote; everyone else is denied.');
    var self=this;
    var citationsResolve=rec.citations.length>0&&rec.citations.every(function(id){return self.records.some(function(r){return r.id===id;});});
    if(!citationsResolve)throw deny('DENY_CAPABILITY','Verifier gate: imagination promotion needs at least one citation resolving to a main-chain record.');
    var chain=await this.verifyChain();
    if(!chain.ok)throw deny('DENY_CAPABILITY','Verifier gate: main chain does not verify; promotion refused.');
    var filed=await this.deposit({kind:'KNOWLEDGE',
      text:rec.text+' [promoted from IMAGINATION fork '+fork.id+', citations: '+rec.citations.join(', ')+']',
      provenance:'verifier-promoted imagination by '+verifierId,source:'imagination-promotion',client:'verifier'});
    rec.status='promoted'; rec.promotedRecordId=filed.id; rec.promotedBy=verifierId;
    return {forkId:fork.id,imaginationRecordId:rec.id,promotedRecordId:filed.id,verifierId:verifierId,citations:rec.citations};
  };
  /* ---- Living abacus slice (sparse, local, offline) ----
     A 10x10 bounded lattice standing for the 1000^5 living-chain
     address space, abacus-squared: 100 addressable cells here, only
     deployed cells materialize; the rest stay empty beads. Each cell
     is a small living chain-processor: deploy / sleep / wake /
     retire / revive, heartbeat + metabolism (power units burned per
     tick; sleeping burns a tenth), checkpoint on retire/sleep.
     Owner controls: power dial (0-10, scales the effective cap),
     global cap (total power units), kill switch (halts deploy/wake/
     tick/routing, fail closed). Neighbour routing only between
     adjacent cells under an owner ShareGrant (read/append/propose).
     No funds, no keys; power units are local capacity accounting. */
  Workstation.prototype.normalizeAbacus=function(){
    var a=(this.abacus&&typeof this.abacus==='object')?this.abacus:{};
    a.rows=10; a.cols=10;
    a.powerDial=Number.isFinite(+a.powerDial)?Math.max(0,Math.min(10,Math.round(+a.powerDial))):10;
    a.globalCap=Number.isFinite(+a.globalCap)?Math.max(0,Math.min(1000,Math.round(+a.globalCap))):50;
    a.killSwitch=!!a.killSwitch;
    a.cells=(a.cells&&typeof a.cells==='object'&&!Array.isArray(a.cells))?a.cells:{};
    Object.keys(a.cells).forEach(function(k){
      var c=a.cells[k];
      if(!c||typeof c!=='object'||!Number.isInteger(c.row)||!Number.isInteger(c.col)||
         c.row<0||c.row>9||c.col<0||c.col>9||k!==c.row+','+c.col){delete a.cells[k];return;}
      c.id='cell-'+c.row+'-'+c.col;
      c.label=String(c.label||('Chain '+c.row+','+c.col)).slice(0,48);
      c.ability=String(c.ability||'general').slice(0,48);
      c.power=Number.isFinite(+c.power)?Math.max(1,Math.min(10,Math.round(+c.power))):1;
      c.status=['active','sleeping','retired'].indexOf(c.status)>=0?c.status:'active';
      c.beats=Number.isFinite(+c.beats)?Math.max(0,+c.beats):0;
      c.metabolism=Number.isFinite(+c.metabolism)?Math.max(0,+c.metabolism):0;
      c.inbox=Array.isArray(c.inbox)?c.inbox.slice(-20):[];
      c.checkpoint=(c.checkpoint&&typeof c.checkpoint==='object')?c.checkpoint:null;
      c.heartbeatAt=validTime(c.heartbeatAt)||null;
      c.holdsFunds=false; c.holdsKeys=false;
    });
    a.grants=Array.isArray(a.grants)?a.grants:[];
    a.log=Array.isArray(a.log)?a.log.slice(-100):[];
    a.ticks=Number.isFinite(+a.ticks)?Math.max(0,+a.ticks):0;
    this.abacus=a; return a;
  };
  Workstation.prototype.abacusPowerUsed=function(){
    var a=this.normalizeAbacus(),used=0;
    Object.keys(a.cells).forEach(function(k){var c=a.cells[k];
      if(c.status==='active')used+=c.power;
      else if(c.status==='sleeping')used+=c.power/10;});
    return Math.round(used*10)/10;
  };
  Workstation.prototype.abacusEffectiveCap=function(){
    var a=this.normalizeAbacus();
    return Math.floor(a.globalCap*a.powerDial/10);
  };
  Workstation.prototype.abacusLog=function(event,detail){
    var a=this.normalizeAbacus();
    a.log.push({id:'abacus-log-'+(++this.seq),event:event,detail:String(detail||'').slice(0,160),at:new Date().toISOString()});
    if(a.log.length>100)a.log=a.log.slice(-100);
  };
  Workstation.prototype.getAbacusCell=function(idOrRow,col){
    var a=this.normalizeAbacus(),key;
    if(col!==undefined)key=idOrRow+','+col;
    else{var m=String(idOrRow||'').match(/^(?:cell-)?(\d+)[,-](\d+)$/);
      if(!m)throw deny('INVALID_INPUT','Abacus cell id must look like cell-<row>-<col>: '+idOrRow);
      key=m[1]+','+m[2];}
    var c=a.cells[key];
    if(!c)throw deny('INVALID_INPUT','No deployed abacus cell at '+key+' (sparse: empty bead).');
    return c;
  };
  Workstation.prototype.deployAbacusCell=function(req){
    rejectSecrets(req); req=req||{}; var a=this.normalizeAbacus();
    if(a.killSwitch)throw deny('DENY_KILL_SWITCH','Kill switch is on: abacus deploy halted by owner. Fail closed.');
    var row=req.row,col=req.col;
    if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>9||col<0||col>9)
      throw deny('INVALID_INPUT','Abacus is bounded 10x10: row and col must be integers 0-9.');
    var key=row+','+col,existing=a.cells[key];
    if(existing&&existing.status!=='retired')
      throw deny('DENY_CAPABILITY','Cell '+key+' already deployed ('+existing.status+'). Retire it before redeploying.');
    var power=Number.isFinite(+req.power)?Math.max(1,Math.min(10,Math.round(+req.power))):1;
    var used=this.abacusPowerUsed(),cap=this.abacusEffectiveCap();
    if(used+power>cap)throw deny('DENY_CAPACITY','Capacity deny: power '+used+'+'+power+' exceeds effective cap '+cap+
      ' (global cap '+a.globalCap+' x dial '+a.powerDial+'/10). Owner raises dial/cap or retires/sleeps cells.');
    var now=new Date().toISOString();
    var cell={recordType:'AbacusCell',id:'cell-'+row+'-'+col,row:row,col:col,
      address:'zinium5/abacus/'+row+'/'+col,
      label:String(req.label||('Chain '+row+','+col)).slice(0,48),
      ability:String(req.ability||'general').slice(0,48),
      power:power,status:'active',beats:existing?existing.beats:0,
      metabolism:existing?existing.metabolism:0,inbox:existing?existing.inbox:[],
      checkpoint:existing?existing.checkpoint:null,
      holdsFunds:false,holdsKeys:false,createdAt:existing?existing.createdAt:now,heartbeatAt:now};
    a.cells[key]=cell; this.abacusLog('deploy',cell.id+' power='+power);
    return cell;
  };
  Workstation.prototype.checkpointAbacusCell=function(id){
    var c=this.getAbacusCell(id);
    c.checkpoint={at:new Date().toISOString(),status:c.status,beats:c.beats,
      metabolism:Math.round(c.metabolism*10)/10,inbox:c.inbox.length,
      outerHeight:this.records.length};
    this.abacusLog('checkpoint',c.id+' beats='+c.beats);
    return c.checkpoint;
  };
  Workstation.prototype.sleepAbacusCell=function(id){
    var c=this.getAbacusCell(id);
    if(c.status==='retired')throw deny('DENY_CAPABILITY','Retired cell cannot sleep; revive it first: '+c.id);
    this.checkpointAbacusCell(c.id); c.status='sleeping';
    this.abacusLog('sleep',c.id); return c;
  };
  Workstation.prototype.wakeAbacusCell=function(id){
    var a=this.normalizeAbacus();
    if(a.killSwitch)throw deny('DENY_KILL_SWITCH','Kill switch is on: abacus wake halted by owner. Fail closed.');
    var c=this.getAbacusCell(id);
    if(c.status==='retired')throw deny('DENY_CAPABILITY','Retired cell cannot wake; revive it first: '+c.id);
    if(c.status==='sleeping'){
      var used=this.abacusPowerUsed(),cap=this.abacusEffectiveCap();
      if(used+c.power-c.power/10>cap)throw deny('DENY_CAPACITY','Capacity deny: waking '+c.id+' exceeds effective cap '+cap+'.');
    }
    c.status='active'; c.heartbeatAt=new Date().toISOString();
    this.abacusLog('wake',c.id); return c;
  };
  Workstation.prototype.retireAbacusCell=function(id){
    var c=this.getAbacusCell(id);
    this.checkpointAbacusCell(c.id); c.status='retired';
    this.abacusLog('retire',c.id+' checkpoint kept, power freed'); return c;
  };
  Workstation.prototype.reviveAbacusCell=function(id){
    var a=this.normalizeAbacus();
    if(a.killSwitch)throw deny('DENY_KILL_SWITCH','Kill switch is on: abacus revive halted by owner. Fail closed.');
    var c=this.getAbacusCell(id);
    if(c.status!=='retired')throw deny('DENY_CAPABILITY','Only a retired cell revives: '+c.id+' is '+c.status+'.');
    var used=this.abacusPowerUsed(),cap=this.abacusEffectiveCap();
    if(used+c.power/10>cap)throw deny('DENY_CAPACITY','Capacity deny: reviving '+c.id+' (sleeping draw) exceeds effective cap '+cap+'.');
    c.status='sleeping'; /* revives asleep from checkpoint; wake is separate */
    this.abacusLog('revive',c.id+' from checkpoint beats='+(c.checkpoint?c.checkpoint.beats:0));
    return c;
  };
  Workstation.prototype.tickAbacus=function(){
    var a=this.normalizeAbacus();
    if(a.killSwitch)throw deny('DENY_KILL_SWITCH','Kill switch is on: abacus metabolism halted by owner. Fail closed.');
    var now=new Date().toISOString(),burned=0,beating=0,sleeping=0;
    Object.keys(a.cells).forEach(function(k){var c=a.cells[k];
      if(c.status==='active'){c.beats++;c.metabolism=Math.round((c.metabolism+c.power)*10)/10;
        c.heartbeatAt=now;burned+=c.power;beating++;}
      else if(c.status==='sleeping'){c.metabolism=Math.round((c.metabolism+c.power/10)*10)/10;
        burned+=c.power/10;sleeping++;}});
    a.ticks++;
    this.abacusLog('tick','beating='+beating+' sleeping='+sleeping+' burned='+Math.round(burned*10)/10);
    return {tick:a.ticks,beating:beating,sleeping:sleeping,
      burned:Math.round(burned*10)/10,powerUsed:this.abacusPowerUsed(),
      effectiveCap:this.abacusEffectiveCap(),at:now};
  };
  /* Owner controls (AI denied at the AI layer). */
  Workstation.prototype.setAbacusPowerDial=function(dial){
    var a=this.normalizeAbacus();
    if(!Number.isFinite(+dial))throw deny('INVALID_INPUT','Power dial must be 0-10.');
    a.powerDial=Math.max(0,Math.min(10,Math.round(+dial)));
    this.abacusLog('power-dial',String(a.powerDial));
    return {powerDial:a.powerDial,effectiveCap:this.abacusEffectiveCap(),powerUsed:this.abacusPowerUsed()};
  };
  Workstation.prototype.setAbacusGlobalCap=function(cap){
    var a=this.normalizeAbacus();
    if(!Number.isFinite(+cap))throw deny('INVALID_INPUT','Global cap must be a number of power units.');
    a.globalCap=Math.max(0,Math.min(1000,Math.round(+cap)));
    this.abacusLog('global-cap',String(a.globalCap));
    return {globalCap:a.globalCap,effectiveCap:this.abacusEffectiveCap(),powerUsed:this.abacusPowerUsed()};
  };
  Workstation.prototype.setAbacusKillSwitch=function(on){
    var a=this.normalizeAbacus(); a.killSwitch=!!on;
    this.abacusLog(on?'kill-switch-on':'kill-switch-off','owner');
    return {killSwitch:a.killSwitch};
  };
  /* Neighbour ShareGrant routing: adjacent cells only, owner grants. */
  Workstation.prototype.createNeighbourGrant=function(req){
    rejectSecrets(req); req=req||{}; var a=this.normalizeAbacus();
    var from=this.getAbacusCell(req.fromId),to=this.getAbacusCell(req.toId);
    if(Math.abs(from.row-to.row)+Math.abs(from.col-to.col)!==1)
      throw deny('DENY_CAPABILITY','Neighbour grant refused: '+from.id+' and '+to.id+' are not adjacent on the lattice.');
    var scopes=(Array.isArray(req.scopes)?req.scopes:['append']).filter(function(v){return SHARE_SCOPES.indexOf(v)>=0;});
    if(!scopes.length)throw deny('INVALID_INPUT','Neighbour grant scopes must include read, append, and/or propose.');
    var grant={recordType:'NeighbourShareGrant',id:'ngrant-'+(++this.seq)+'-'+Date.now().toString(36),
      fromId:from.id,toId:to.id,scopes:scopes,status:'active',
      createdAt:new Date().toISOString(),revokedAt:null,
      note:'Adjacent-cell share only. No funds, no keys, no outer-chain access.'};
    a.grants.push(grant); this.abacusLog('neighbour-grant',from.id+'->'+to.id+' ['+scopes.join(',')+']');
    return grant;
  };
  Workstation.prototype.revokeNeighbourGrant=function(grantId){
    var a=this.normalizeAbacus();
    var g=a.grants.find(function(x){return x.id===grantId;});
    if(!g)throw deny('INVALID_INPUT','Unknown neighbour grant: '+grantId);
    g.status='revoked'; g.revokedAt=new Date().toISOString();
    this.abacusLog('neighbour-revoke',g.id); return g;
  };
  Workstation.prototype.routeAbacusMessage=function(grantId,req){
    rejectSecrets(req); req=req||{}; var a=this.normalizeAbacus();
    if(a.killSwitch)throw deny('DENY_KILL_SWITCH','Kill switch is on: abacus routing halted by owner. Fail closed.');
    var g=a.grants.find(function(x){return x.id===grantId;});
    if(!g)throw deny('INVALID_INPUT','Unknown neighbour grant: '+grantId);
    if(g.status!=='active')throw deny('DENY_REVOKED','Neighbour grant revoked: '+g.id+'. Routing fails closed.');
    var action=['read','append','propose'].indexOf(req.action)>=0?req.action:'append';
    if(g.scopes.indexOf(action)<0)throw deny('DENY_CAPABILITY','Neighbour grant scope lacks '+action+' (granted: '+g.scopes.join(', ')+').');
    var from=this.getAbacusCell(g.fromId),to=this.getAbacusCell(g.toId);
    if(from.status==='retired'||to.status==='retired')
      throw deny('DENY_CAPABILITY','Routing refused: retired cell on route '+from.id+'->'+to.id+'.');
    if(action==='read')
      return {grantId:g.id,action:action,fromId:from.id,toId:to.id,inbox:to.inbox.slice(-5)};
    if(!req.text)throw deny('INVALID_INPUT','Routed message needs text.');
    var msg={id:'amsg-'+(++this.seq),fromId:from.id,toId:to.id,action:action,
      text:String(req.text).slice(0,1000),status:action==='propose'?'proposed':'delivered',
      queuedForSleep:to.status==='sleeping',at:new Date().toISOString()};
    to.inbox.push(msg); if(to.inbox.length>20)to.inbox=to.inbox.slice(-20);
    this.abacusLog('route',from.id+'->'+to.id+' '+action+' '+msg.id);
    return {grantId:g.id,action:action,message:msg};
  };
  /* Bound lattice view: 10x10 sparse grid + totals (UI + table fallback). */
  Workstation.prototype.abacusLattice=function(){
    var a=this.normalizeAbacus(),grid=[],deployed=0;
    for(var r=0;r<10;r++){var row=[];
      for(var c=0;c<10;c++){var cell=a.cells[r+','+c]||null;
        if(cell)deployed++;
        row.push(cell?{id:cell.id,row:r,col:c,label:cell.label,ability:cell.ability,
          power:cell.power,status:cell.status,beats:cell.beats,
          metabolism:cell.metabolism,inbox:cell.inbox.length,
          heartbeatAt:cell.heartbeatAt,checkpoint:!!cell.checkpoint}:null);}
      grid.push(row);}
    return {rows:10,cols:10,bound:'10x10 sparse lattice (1000^5 address space, abacus-squared)',
      deployed:deployed,empty:100-deployed,grid:grid,ticks:a.ticks,
      powerDial:a.powerDial,globalCap:a.globalCap,effectiveCap:this.abacusEffectiveCap(),
      powerUsed:this.abacusPowerUsed(),killSwitch:a.killSwitch,
      grants:a.grants.map(function(g){return {id:g.id,fromId:g.fromId,toId:g.toId,scopes:g.scopes,status:g.status};}),
      unit:'power units (local capacity accounting, not money/token)',network:'none — local only'};
  };
  /* ---- Breathing autoscale slice (sparse, local, offline) ----
     Virtual space breathes with demand: inhale (grow) only after demand
     stays at/above the owner high-water mark for the dwell; exhale
     (shrink) only after demand stays at/below the low-water mark for
     the dwell. Between marks is a deadband: hold. Hysteresis + dwell +
     cooldown stop flapping; repeated direction reversals inside the
     oscillation window freeze scaling for owner review. Exhale first
     checkpoints every cell it consolidates to sleep, so shrink never
     loses state; inhale wakes checkpointed cells before deploying new
     sparse cells. Owner caps (maxActive, power dial, global cap, kill
     switch) always win: capped demand records a ScaleEvent and stops,
     never raises a cap. Chain replacement is shadow -> owner cutover
     -> rollback: AI may propose a shadow, never cut over or roll back.
     Logical breath ticks (not wall clock) keep it deterministic and
     offline. Power units are local capacity accounting, not money. */
  Workstation.prototype.normalizeBreathing=function(){
    var b=(this.breathing&&typeof this.breathing==='object')?this.breathing:{};
    var p=(b.policy&&typeof b.policy==='object')?b.policy:{};
    function num(v,d,lo,hi){return Number.isFinite(+v)?Math.max(lo,Math.min(hi,+v)):d;}
    p.recordType='BreathingPolicy';
    p.enabled=p.enabled!==false;
    p.highWater=num(p.highWater,80,1,100); p.lowWater=num(p.lowWater,30,0,99);
    if(p.lowWater>=p.highWater)p.lowWater=Math.max(0,p.highWater-10);
    p.dwellTicks=Math.round(num(p.dwellTicks,3,1,50));
    p.cooldownTicks=Math.round(num(p.cooldownTicks,5,0,100));
    p.oscillationWindow=Math.round(num(p.oscillationWindow,20,2,500));
    p.maxReversals=Math.round(num(p.maxReversals,3,1,20));
    p.freezeTicks=Math.round(num(p.freezeTicks,10,1,500));
    p.minActive=Math.round(num(p.minActive,1,0,100));
    p.maxActive=Math.round(num(p.maxActive,10,1,100));
    if(p.minActive>p.maxActive)p.minActive=p.maxActive;
    p.stepUp=Math.round(num(p.stepUp,1,1,20));
    p.stepDown=Math.round(num(p.stepDown,1,1,20));
    p.cellPower=Math.round(num(p.cellPower,1,1,10));
    b.policy=p;
    b.tick=Math.max(0,Math.round(num(b.tick,0,0,1e9)));
    b.highStreak=Math.max(0,Math.round(num(b.highStreak,0,0,1e6)));
    b.lowStreak=Math.max(0,Math.round(num(b.lowStreak,0,0,1e6)));
    b.cooldownUntil=Math.max(0,Math.round(num(b.cooldownUntil,0,0,1e9)));
    b.freezeUntil=Math.max(0,Math.round(num(b.freezeUntil,0,0,1e9)));
    b.lastDirection=['inhale','exhale'].indexOf(b.lastDirection)>=0?b.lastDirection:null;
    b.reversals=Array.isArray(b.reversals)?b.reversals.filter(function(x){return Number.isFinite(+x);}).slice(-50):[];
    b.events=Array.isArray(b.events)?b.events.slice(-100):[];
    b.shadows=Array.isArray(b.shadows)?b.shadows.slice(-50):[];
    b.cutovers=Array.isArray(b.cutovers)?b.cutovers.slice(-50):[];
    b.demandHistory=Array.isArray(b.demandHistory)?b.demandHistory.slice(-50):[];
    this.breathing=b; return b;
  };
  /* Owner only (AI denied at the AI layer, incl. any cap raise). */
  Workstation.prototype.setBreathingPolicy=function(req){
    rejectSecrets(req); req=req||{}; var b=this.normalizeBreathing();
    var merged={}; Object.keys(b.policy).forEach(function(k){merged[k]=b.policy[k];});
    ['enabled','highWater','lowWater','dwellTicks','cooldownTicks','oscillationWindow',
     'maxReversals','freezeTicks','minActive','maxActive','stepUp','stepDown','cellPower']
     .forEach(function(k){if(req[k]!==undefined)merged[k]=req[k];});
    if(Number.isFinite(+merged.highWater)&&Number.isFinite(+merged.lowWater)&&+merged.lowWater>=+merged.highWater)
      throw deny('INVALID_INPUT','Breathing policy refused: lowWater must stay below highWater (hysteresis deadband).');
    b.policy=merged; this.normalizeBreathing();
    return this.breathingStatus();
  };
  Workstation.prototype.breathingCells=function(){
    var a=this.normalizeAbacus(),active=[],sleeping=[],retired=[];
    Object.keys(a.cells).forEach(function(k){var c=a.cells[k];
      if(c.status==='active')active.push(c);
      else if(c.status==='sleeping')sleeping.push(c);
      else retired.push(c);});
    return {active:active,sleeping:sleeping,retired:retired};
  };
  Workstation.prototype.breathingStatus=function(){
    var b=this.normalizeBreathing(),cells=this.breathingCells(),a=this.normalizeAbacus();
    return {recordType:'BreathingStatus',enabled:b.policy.enabled,policy:b.policy,
      tick:b.tick,highStreak:b.highStreak,lowStreak:b.lowStreak,
      cooldownUntil:b.cooldownUntil,inCooldown:b.tick<b.cooldownUntil,
      freezeUntil:b.freezeUntil,frozen:b.tick<b.freezeUntil,
      lastDirection:b.lastDirection,reversalsInWindow:b.reversals.filter(function(t){return b.tick-t<=b.policy.oscillationWindow;}).length,
      active:cells.active.length,sleeping:cells.sleeping.length,retired:cells.retired.length,
      powerUsed:this.abacusPowerUsed(),effectiveCap:this.abacusEffectiveCap(),
      killSwitch:a.killSwitch,events:b.events.slice(-20),
      shadows:b.shadows.map(function(s){return {id:s.id,cellId:s.cellId,status:s.status,ability:s.ability,power:s.power,selfTest:s.selfTest};}),
      cutovers:b.cutovers.slice(-20),demandHistory:b.demandHistory.slice(-20),
      unit:'demand 0-100 + power units (local capacity accounting, not money/token)',
      network:'none — local only'};
  };
  Workstation.prototype.recordScaleEvent=function(action,demand,detail,extra){
    var b=this.normalizeBreathing();
    var ev={recordType:'ScaleEvent',id:'scale-'+(++this.seq),tick:b.tick,action:action,
      demand:demand,active:this.breathingCells().active.length,
      powerUsed:this.abacusPowerUsed(),effectiveCap:this.abacusEffectiveCap(),
      detail:String(detail||'').slice(0,200),at:new Date().toISOString()};
    if(extra)Object.keys(extra).forEach(function(k){ev[k]=extra[k];});
    b.events.push(ev); if(b.events.length>100)b.events=b.events.slice(-100);
    return ev;
  };
  /* Consolidation exhale: checkpoint first, then sleep the idlest
     active cells (fewest beats, then lowest metabolism). State is
     never dropped; sleeping draw is a tenth of active power. */
  Workstation.prototype.consolidateBreathing=function(count){
    var cells=this.breathingCells().active.slice().sort(function(x,y){
      return (x.beats-y.beats)||(x.metabolism-y.metabolism)||x.id.localeCompare(y.id);});
    var done=[];
    for(var i=0;i<cells.length&&done.length<count;i++){
      this.checkpointAbacusCell(cells[i].id);
      this.sleepAbacusCell(cells[i].id);
      done.push({cellId:cells[i].id,checkpointed:true,checkpointBeats:cells[i].checkpoint.beats});
    }
    return done;
  };
  Workstation.prototype.inhaleBreathing=function(count){
    var b=this.normalizeBreathing(),done=[],self=this;
    var sleeping=this.breathingCells().sleeping.slice().sort(function(x,y){return x.id.localeCompare(y.id);});
    for(var i=0;i<sleeping.length&&done.length<count;i++){
      try{this.wakeAbacusCell(sleeping[i].id);
        done.push({cellId:sleeping[i].id,via:'wake-from-checkpoint'});}
      catch(e){if(e.code==='DENY_CAPACITY')break;throw e;}
    }
    if(done.length<count){
      var a=this.normalizeAbacus();
      outer:
      for(var r=0;r<10;r++)for(var c=0;c<10;c++){
        if(done.length>=count)break outer;
        if(a.cells[r+','+c]&&a.cells[r+','+c].status!=='retired')continue;
        try{var cell=self.deployAbacusCell({row:r,col:c,label:'breath cell '+r+','+c,
            ability:'breathing',power:b.policy.cellPower});
          done.push({cellId:cell.id,via:'deploy-sparse'});}
        catch(e){if(e.code==='DENY_CAPACITY')break outer;throw e;}
      }
    }
    return done;
  };
  /* One demand sample = one logical breath tick. */
  Workstation.prototype.observeDemand=function(demand){
    var b=this.normalizeBreathing(),p=b.policy,a=this.normalizeAbacus();
    if(!Number.isFinite(+demand)||+demand<0||+demand>100)
      throw deny('INVALID_INPUT','Demand must be a number 0-100.');
    demand=+demand; b.tick++;
    b.demandHistory.push({tick:b.tick,demand:demand});
    if(b.demandHistory.length>50)b.demandHistory=b.demandHistory.slice(-50);
    function hold(action,detail,event){
      return {tick:b.tick,demand:demand,action:action,detail:detail,
        active:this.breathingCells().active.length,
        highStreak:b.highStreak,lowStreak:b.lowStreak,
        frozen:b.tick<b.freezeUntil,inCooldown:b.tick<b.cooldownUntil,
        event:event||null,status:this.breathingStatus()};
    }
    if(!p.enabled)return hold.call(this,'hold-disabled','Owner policy disabled: no scaling.');
    if(a.killSwitch)return hold.call(this,'hold-kill-switch','Kill switch on: breathing halted, fail closed.');
    if(demand>=p.highWater){b.highStreak++;b.lowStreak=0;}
    else if(demand<=p.lowWater){b.lowStreak++;b.highStreak=0;}
    else{b.highStreak=0;b.lowStreak=0;
      return hold.call(this,'hold-deadband','Demand inside hysteresis deadband ('+p.lowWater+'<'+demand+'<'+p.highWater+'): hold, no flap.');}
    if(b.tick<b.freezeUntil)
      return hold.call(this,'hold-frozen','Oscillation freeze until tick '+b.freezeUntil+': scaling held for owner review.');
    if(b.tick<b.cooldownUntil)
      return hold.call(this,'hold-cooldown','Cooldown until tick '+b.cooldownUntil+' after last ScaleEvent.');
    var direction=null;
    if(b.highStreak>=p.dwellTicks)direction='inhale';
    else if(b.lowStreak>=p.dwellTicks)direction='exhale';
    else return hold.call(this,'hold-dwell','Demand past water mark; dwell streak '+
      Math.max(b.highStreak,b.lowStreak)+'/'+p.dwellTicks+' before scaling.');
    var active=this.breathingCells().active.length,changed=[],capped=false;
    if(direction==='inhale'){
      if(active>=p.maxActive)capped=true;
      else{changed=this.inhaleBreathing(Math.min(p.stepUp,p.maxActive-active));
        if(!changed.length)capped=true;}
    }else{
      if(active<=p.minActive)capped=true;
      else changed=this.consolidateBreathing(Math.min(p.stepDown,active-p.minActive));
    }
    b.highStreak=0;b.lowStreak=0;
    b.cooldownUntil=b.tick+p.cooldownTicks;
    if(capped){
      var capEv=this.recordScaleEvent('capped',demand,
        direction+' wanted but owner cap holds (active '+active+', min '+p.minActive+', max '+p.maxActive+
        ', power '+this.abacusPowerUsed()+'/'+this.abacusEffectiveCap()+'). Caps are owner-only; nothing raised.',
        {direction:direction,changed:[]});
      return hold.call(this,'capped',capEv.detail,capEv);
    }
    if(b.lastDirection&&b.lastDirection!==direction){
      b.reversals.push(b.tick);
      b.reversals=b.reversals.filter(function(t){return b.tick-t<=p.oscillationWindow;});
    }
    b.lastDirection=direction;
    var ev=this.recordScaleEvent(direction,demand,
      direction==='inhale'?'Inhale: grew by '+changed.length+' cell(s), only what demand needs.'
        :'Exhale: checkpointed + consolidated '+changed.length+' cell(s) to sleep, power freed.',
      {direction:direction,changed:changed});
    if(b.reversals.length>=p.maxReversals){
      b.freezeUntil=b.tick+p.freezeTicks; b.reversals=[];
      var fEv=this.recordScaleEvent('oscillation-freeze',demand,
        'Direction reversed '+p.maxReversals+'x within '+p.oscillationWindow+
        ' ticks: scaling frozen until tick '+b.freezeUntil+' for owner review.',{direction:direction});
      return hold.call(this,direction+'-then-frozen',ev.detail+' '+fEv.detail,fEv);
    }
    return hold.call(this,direction,ev.detail,ev);
  };
  /* Shadow replacement: propose + self-test beside the live cell.
     No live traffic, no cap change. Cutover/rollback are owner-only. */
  Workstation.prototype.createShadowCell=function(cellId,req){
    rejectSecrets(req); req=req||{}; var b=this.normalizeBreathing();
    var live=this.getAbacusCell(cellId);
    var power=Number.isFinite(+req.power)?Math.max(1,Math.min(10,Math.round(+req.power))):live.power;
    var shadow={recordType:'ShadowCell',id:'shadow-'+(++this.seq),cellId:live.id,
      label:String(req.label||(live.label+' (shadow)')).slice(0,48),
      ability:String(req.ability||live.ability).slice(0,48),power:power,
      status:'shadow',createdAt:new Date().toISOString(),
      selfTest:{pass:!!String(req.ability||live.ability).trim()&&power>=1,
        checks:{abilityPresent:!!String(req.ability||live.ability).trim(),
          powerInRange:power>=1&&power<=10,liveUntouched:true}},
      note:'Shadow only: no live traffic until owner cutover. No funds, no keys.'};
    if(!shadow.selfTest.pass)throw deny('DENY_CAPABILITY','Shadow self-test failed; not staged.');
    b.shadows.push(shadow); if(b.shadows.length>50)b.shadows=b.shadows.slice(-50);
    return shadow;
  };
  Workstation.prototype.cutoverShadow=function(shadowId){
    var b=this.normalizeBreathing(),a=this.normalizeAbacus();
    if(a.killSwitch)throw deny('DENY_KILL_SWITCH','Kill switch is on: cutover halted by owner. Fail closed.');
    var s=b.shadows.find(function(x){return x.id===shadowId;});
    if(!s)throw deny('INVALID_INPUT','Unknown shadow: '+shadowId);
    if(s.status!=='shadow')throw deny('DENY_CAPABILITY','Shadow is '+s.status+'; only a staged shadow cuts over.');
    var live=this.getAbacusCell(s.cellId);
    var delta=(live.status==='active'?s.power-live.power:0);
    if(this.abacusPowerUsed()+delta>this.abacusEffectiveCap())
      throw deny('DENY_CAPACITY','Cutover refused: power would exceed effective cap '+this.abacusEffectiveCap()+'. Owner raises cap or shrinks shadow.');
    this.checkpointAbacusCell(live.id);
    var cut={recordType:'CutoverRecord',id:'cutover-'+(++this.seq),shadowId:s.id,cellId:live.id,
      previous:{label:live.label,ability:live.ability,power:live.power,status:live.status},
      applied:{label:s.label,ability:s.ability,power:s.power},
      status:'live',at:new Date().toISOString(),rolledBackAt:null};
    live.label=s.label; live.ability=s.ability; live.power=s.power;
    live.activeVersion=(live.activeVersion||1)+1;
    s.status='cutover'; b.cutovers.push(cut);
    if(b.cutovers.length>50)b.cutovers=b.cutovers.slice(-50);
    this.recordScaleEvent('cutover',null,'Owner cutover '+cut.id+': '+live.id+' now runs shadow '+s.id+' (v'+live.activeVersion+'). Previous kept for rollback.',{cellId:live.id});
    return cut;
  };
  Workstation.prototype.rollbackCutover=function(cutoverId){
    var b=this.normalizeBreathing();
    var cut=b.cutovers.find(function(x){return x.id===cutoverId;});
    if(!cut)throw deny('INVALID_INPUT','Unknown cutover: '+cutoverId);
    if(cut.status!=='live')throw deny('DENY_CAPABILITY','Cutover is '+cut.status+'; nothing to roll back.');
    var live=this.getAbacusCell(cut.cellId);
    this.checkpointAbacusCell(live.id);
    live.label=cut.previous.label; live.ability=cut.previous.ability; live.power=cut.previous.power;
    live.activeVersion=(live.activeVersion||1)+1;
    cut.status='rolled-back'; cut.rolledBackAt=new Date().toISOString();
    var s=b.shadows.find(function(x){return x.id===cut.shadowId;});
    if(s)s.status='rolled-back';
    this.recordScaleEvent('rollback',null,'Owner rollback '+cut.id+': '+live.id+' restored to previous chain config (v'+live.activeVersion+').',{cellId:live.id});
    return cut;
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
      storage:'browser-local IndexedDB snapshot; no backend',records:this.records,heads:this.heads,queue:this.queue,processors:this.normalizeProcessors(),intents:this.intents,procJobs:this.procJobs,spus:this.normalizeSpus(),innerChains:this.innerChains,shareGrants:this.shareGrants,shareProposals:this.shareProposals,imaginationForks:this.imaginationForks,spuLedger:this.spuLedger,abacus:this.normalizeAbacus(),breathing:this.normalizeBreathing(),seq:this.seq};
    if(extra&&extra.audit)snap.audit=extra.audit;
    return JSON.stringify(snap,null,2);};
  Workstation.prototype.importChain=async function(json){
    var data=JSON.parse(json); rejectSecrets(data);
    var backup=this.records; this.records=data.records||[];
    var v=await this.verifyChain();
    if(!v.ok){this.records=backup;throw new Error('Import refused: chain verification failed at '+v.at+' ('+v.reason+').');}
    this.heads=Array.isArray(data.heads)?data.heads:this.heads; this.queue=data.queue||[]; this.processors=Array.isArray(data.processors)?data.processors:[]; this.intents=Array.isArray(data.intents)?data.intents:[]; this.procJobs=Array.isArray(data.procJobs)?data.procJobs:[]; this.normalizeProcessors();
    this.spus=Array.isArray(data.spus)?data.spus:[]; this.innerChains=Array.isArray(data.innerChains)?data.innerChains:[]; this.shareGrants=Array.isArray(data.shareGrants)?data.shareGrants:[]; this.shareProposals=Array.isArray(data.shareProposals)?data.shareProposals:[]; this.imaginationForks=Array.isArray(data.imaginationForks)?data.imaginationForks:[]; this.spuLedger=Array.isArray(data.spuLedger)?data.spuLedger:[]; this.normalizeSpus();
    this.abacus=(data.abacus&&typeof data.abacus==='object')?data.abacus:null; this.normalizeAbacus();
    this.breathing=(data.breathing&&typeof data.breathing==='object')?data.breathing:null; this.normalizeBreathing();
    this.seq=Math.max(this.seq,data.seq||0,this.records.length);
    this.normalizeHeads(); /* fills legacy role/heartbeat, dedupes stable id, remaps queue */
    this.heads.forEach(function(h){if(h.status==='working')h.status='ready';});
    return v;};

  var api={Workstation:Workstation,tokenize:tokenize,sha256:sha256,TIERS:TIERS,PROC_SCOPES:PROC_SCOPES,SHARE_SCOPES:SHARE_SCOPES,parseDec:parseDec,fmtDec:fmtDec};
  if(typeof module!=='undefined'&&module.exports)module.exports=api; else root.ZiniumCore=api;
})(typeof window!=='undefined'?window:this);
