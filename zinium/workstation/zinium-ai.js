/* ZINIUM AI connectivity — secure invisible socket layer (2026-12-24)
   An AI in the browser sockets into the workstation, owner approves pairing
   in the visible UI, then the AI works inside capability scopes:
   think (ask/retrieve), remember (deposit), work (heads/export).
   Owner-only, always denied to AI: approve_pairing, import_chain, sign,
   transfer, execute_code, network reach. No keys, no seeds, no funds.
   Same-origin postMessage bridge + WebMCP when supported. Audit every call. */
(function (root) {
  'use strict';
  var CAPS = ['think', 'remember', 'work'];
  var DENIED = ['approve_pairing', 'import_chain', 'sign', 'transfer', 'execute_code', 'reach', 'mint', 'delete_chain', 'execute_intent', 'create_share_grant', 'revoke_share_grant', 'set_power_dial', 'set_global_cap', 'abacus_kill_switch', 'create_neighbour_grant', 'revoke_neighbour_grant', 'set_breathing_policy', 'raise_breathing_cap', 'cutover_shadow', 'rollback_cutover'];
  var TOOLS = ['status', 'request_socket', 'deposit_knowledge', 'ask', 'retrieve', 'verify_chain', 'export_chain', 'register_head', 'head_status', 'enqueue_head_task', 'run_heads', 'disconnect', 'audit_log', 'register_processor', 'processor_status', 'enqueue_processor_job', 'run_processor_jobs', 'verify_processor', 'mitosis_processor', 'retire_processor', 'propose_token_intent', 'allocate_spu', 'spu_status', 'create_inner_chain', 'append_inner', 'retrieve_inner', 'anchor_inner_chain', 'run_spu_job', 'use_share_grant', 'fork_imagination', 'deposit_imagination', 'promote_imagination', 'abacus_status', 'deploy_abacus_cell', 'tick_abacus', 'sleep_abacus_cell', 'wake_abacus_cell', 'retire_abacus_cell', 'revive_abacus_cell', 'route_abacus_message', 'breathing_status', 'observe_demand', 'create_shadow_cell'];
  var DENY_CODES={approve_pairing:'DENY_OWNER_ONLY',import_chain:'DENY_OWNER_ONLY',sign:'DENY_OWNER_ONLY',transfer:'DENY_OWNER_ONLY',execute_code:'DENY_OWNER_ONLY',reach:'DENY_OWNER_ONLY',mint:'DENY_OWNER_ONLY',delete_chain:'DENY_OWNER_ONLY',execute_intent:'DENY_OWNER_ONLY',create_share_grant:'DENY_OWNER_ONLY',revoke_share_grant:'DENY_OWNER_ONLY',set_power_dial:'DENY_OWNER_ONLY',set_global_cap:'DENY_OWNER_ONLY',abacus_kill_switch:'DENY_OWNER_ONLY',create_neighbour_grant:'DENY_OWNER_ONLY',revoke_neighbour_grant:'DENY_OWNER_ONLY',set_breathing_policy:'DENY_OWNER_ONLY',raise_breathing_cap:'DENY_OWNER_ONLY',cutover_shadow:'DENY_OWNER_ONLY',rollback_cutover:'DENY_OWNER_ONLY'};
  var SECRET_RE = /seed|mnemonic|private.?key|api.?key|password|wallet.?key/i;

  function capStr(v, max, field) {
    if (typeof v !== 'string' || !v.trim()) throw err('INVALID_INPUT', field + ' required (string).');
    if (v.length > max) throw err('INVALID_INPUT', field + ' too long (max ' + max + ').');
    return v;
  }
  function err(code, msg) { var e = new Error(msg); e.code = code; return e; }
  function scanSecrets(obj, depth) {
    if (!obj || typeof obj !== 'object' || depth > 4) return;
    Object.keys(obj).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw err('INVALID_INPUT', 'Refused key: ' + k);
      if (SECRET_RE.test(k)) throw err('PERMISSION_DENIED', 'Refused field "' + k + '". ZINIUM holds no seeds, keys, or credentials.');
      scanSecrets(obj[k], depth + 1);
    });
  }
  function sanitize(args) {
    if (args == null) return {};
    if (typeof args !== 'object' || Array.isArray(args)) throw err('INVALID_INPUT', 'Arguments must be an object.');
    scanSecrets(args, 0);
    var out = {};
    Object.keys(args).slice(0, 12).forEach(function (k) {
      var v = args[k];
      if (typeof v === 'string') { if (v.length > 4000) throw err('INVALID_INPUT', k + ' too long (max 4000).'); out[k] = v; }
      else if (typeof v === 'number' && isFinite(v)) out[k] = v;
      else if (typeof v === 'boolean') out[k] = v;
      else if (Array.isArray(v)) out[k] = v.slice(0, 8).map(function (x) { return typeof x === 'string' ? x.slice(0, 64) : null; }).filter(Boolean);
      else throw err('INVALID_INPUT', 'Unsupported argument type for ' + k);
    });
    return out;
  }

  function attach(ws, opts) {
    opts = opts || {};
    var audit = [];
    try { audit = JSON.parse(localStorage.getItem('zinium-ai-audit') || '[]'); } catch (e) { audit = []; }
    if (Array.isArray(opts.audit)) audit = opts.audit.slice(-500);
    var calls = [], bridgeCalls = [];
    function log(tool, ok, detail, code) {
      var entry={ seq:(audit.length?audit[audit.length-1].seq||audit.length:0)+1, at: new Date().toISOString(), tool: tool, ok: !!ok,
        code: code || (ok?'OK':'ERROR'), detail: String(detail || '').slice(0, 160) };
      audit.push(entry);
      if (audit.length > 500) audit = audit.slice(-500);
      try { localStorage.setItem('zinium-ai-audit', JSON.stringify(audit)); } catch (e) {}
      if (opts.onAudit) try { opts.onAudit(audit.slice(), entry); } catch (e) {}
      return entry;
    }
    function denyCode(e, tool) {
      if (DENY_CODES[tool]) return DENY_CODES[tool];
      if (!e) return 'ERROR';
      if (e.code==='PERMISSION_DENIED') return /Capability/.test(e.message)?'DENY_CAPABILITY':'DENY_SECRET_FIELD';
      if (e.code==='NOT_SOCKETED') return 'DENY_NOT_SOCKETED';
      return e.code || 'ERROR'; // DENY_CAPACITY etc pass through
    }
    function rate(list, max) {
      var now = Date.now();
      while (list.length && now - list[0] > 60000) list.shift();
      if (list.length >= max) throw err('RATE_LIMITED', 'Rate limit: ' + max + ' calls/min.');
      list.push(now);
    }
    function client(clientId, cap) {
      var c = ws.clients.find(function (x) { return x.id === clientId && x.status === 'connected'; });
      if (!c) throw err('NOT_SOCKETED', 'Client is not socketed in. request_socket first; owner approves pairing in the workstation UI.');
      if (cap && c.capabilities.indexOf(cap) < 0) throw err('PERMISSION_DENIED', 'Capability "' + cap + '" was not granted to this client. Granted: ' + (c.capabilities.join(', ') || 'none'));
      return c;
    }

    var api = {
      version: 'zinium.ai/1',
      tools: TOOLS.slice(),
      permissions: { allowed: TOOLS.slice(), ownerOnly: DENIED.slice(), capabilities: CAPS.slice(), signing: 'owner-only', keys: 'never held, never requested' },

      status: function (args) { sanitize(args);
        return { app: 'ZINIUM Workstation', tier: ws.tier.label, chainHeight: ws.records.length,
          heads: ws.heads.map(function (h) { return {id:h.id,name:h.name,role:h.role,status:h.status,heartbeatAt:h.heartbeatAt,executions:h.executions||0}; }),
          headQueue: ws.queue.map(function(t){return {id:t.id,headId:t.headId,role:t.role,type:t.type,status:t.status};}),
          connectedClients: ws.clients.filter(function (c) { return c.status === 'connected'; }).map(function (c) { return { id: c.id, name: c.name, capabilities: c.capabilities }; }),
          pendingPairings: ws.pairings.filter(function (p) { return p.status === 'pending-approval'; }).length,
          modelLane: 'No live LLM (deterministic retrieval composition)', network: 'none — local only' };
      },
      request_socket: function (args) {
        args = sanitize(args);
        var name = capStr(args.name, 64, 'name');
        var caps = (args.capabilities || ['think']).filter(function (c) { return CAPS.indexOf(c) >= 0; });
        if (!caps.length) throw err('INVALID_INPUT', 'Request at least one capability: ' + CAPS.join(', '));
        var p = ws.socketIn({ name: name, capabilities: caps });
        if (opts.onPairing) opts.onPairing(p); // owner UI shows code; AI never receives it
        return { pairingId: p.id, client: p.client, capabilities: caps, status: p.status,
          next: 'Owner approves the pairing code shown in the workstation UI. Then call status to get your clientId.' };
      },
      deposit_knowledge: async function (args) {
        args = sanitize(args);
        var c = client(args.clientId, 'remember');
        var r = await ws.deposit({ text: capStr(args.text, 4000, 'text'),
          provenance: capStr(args.provenance, 200, 'provenance'), source: capStr(args.source, 200, 'source'),
          kind: 'KNOWLEDGE', client: c.name });
        if (opts.onChange) opts.onChange();
        return { recordId: r.id, hash: r.hash, chainHeight: ws.records.length };
      },
      ask: async function (args) {
        args = sanitize(args);
        var c = client(args.clientId, 'think');
        var t = await ws.runTask(c.id, capStr(args.question, 500, 'question'));
        if (opts.onChange) opts.onChange();
        return t;
      },
      retrieve: function (args) {
        args = sanitize(args);
        client(args.clientId, 'think');
        return ws.retrieve(capStr(args.question, 500, 'question'), 5).map(function (h) {
          return { recordId: h.record.id, kind: h.record.kind, text: h.record.text, source: h.record.source, score: h.score };
        });
      },
      verify_chain: function (args) { sanitize(args); return ws.verifyChain(); },
      export_chain: function (args) {
        args = sanitize(args);
        client(args.clientId, 'work');
        return { chain: JSON.parse(ws.exportChain({audit:audit})) };
      },
      register_head: function (args) {
        args = sanitize(args);
        client(args.clientId, 'work');
        var h = ws.registerHead({ name: capStr(args.name, 64, 'name'), chain: capStr(args.chain || 'knowledge', 32, 'chain'),
          purpose: capStr(args.purpose, 200, 'purpose'), function: capStr(args.function, 200, 'function') });
        if (opts.onChange) opts.onChange();
        return h;
      },
      head_status: function (args) { sanitize(args);
        return { heads: ws.heartbeatHeads().map(function(h){return {id:h.id,name:h.name,role:h.role,status:h.status,heartbeatAt:h.heartbeatAt,executions:h.executions||0,holdsFunds:false,holdsKeys:false};}),
          queue: ws.queue.slice(-50) }; },
      enqueue_head_task: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var t = ws.enqueueHeadTask({ role: args.role, type: args.type, question: args.question, answer: args.answer,
          citations: args.citations });
        if (opts.onChange) opts.onChange();
        return t; },
      run_heads: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var done = await ws.runHeadQueue(20);
        if (opts.onChange) opts.onChange();
        return { executed: done.length, tasks: done }; },

      register_processor: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.registerProcessor({ name: capStr(args.name, 64, 'name'), kind: args.kind, role: args.role, chainId: args.chainId, maxJobs: args.maxJobs });
        if (opts.onChange) opts.onChange(); return r; },
      processor_status: function (args) { sanitize(args);
        ws.normalizeProcessors();
        return { processors: ws.processors, intents: ws.intents, procJobs: ws.procJobs.slice(-50),
          capacity: { active: ws.processors.filter(function(x){return x.status==='active';}).length, max: ws.maxProcessors() },
          network: 'none — local only', signing: 'owner-only outside ZINIUM' }; },
      enqueue_processor_job: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var j = ws.enqueueProcessorJob(capStr(args.processorId, 80, 'processorId'), { type: args.type, question: args.question });
        if (opts.onChange) opts.onChange(); return j; },
      run_processor_jobs: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var done = await ws.runProcessorJobs(capStr(args.processorId, 80, 'processorId'));
        if (opts.onChange) opts.onChange(); return { executed: done.length, jobs: done }; },
      verify_processor: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        return ws.verifyProcessor(capStr(args.processorId, 80, 'processorId')); },
      mitosis_processor: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var c = await ws.mitosisProcessor(capStr(args.processorId, 80, 'processorId'), capStr(args.name, 64, 'name'));
        if (opts.onChange) opts.onChange(); return c; },
      retire_processor: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.retireProcessor(capStr(args.processorId, 80, 'processorId'));
        if (opts.onChange) opts.onChange(); return r; },
      propose_token_intent: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var it = ws.proposeTokenIntent(capStr(args.processorId, 80, 'processorId'),
          { name: capStr(args.name, 64, 'name'), symbol: capStr(args.symbol, 16, 'symbol'), chain: args.chain });
        if (opts.onChange) opts.onChange(); return it; },
      allocate_spu: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.allocateSpu({ label: capStr(args.label, 48, 'label'), ability: args.ability, processorId: args.processorId,
          storageAllowance: args.storageAllowance, processingAllowance: args.processingAllowance });
        if (opts.onChange) opts.onChange(); return r; },
      spu_status: function (args) { sanitize(args); ws.normalizeSpus();
        return { spus: ws.spus.map(function(x){return {id:x.id,address:x.address,label:x.label,ability:x.ability,status:x.status,
            innerChainId:x.innerChainId,allowance:x.allowance,spent:x.spent,balance:ws.spuBalance(x),jobsDone:x.jobsDone,
            holdsFunds:false,holdsKeys:false};}),
          addressSpace: '1000^5 logical (sparse; only allocated SPUs materialize)',
          materialized: ws.spus.length,
          innerChains: ws.innerChains.map(function(c){return {id:c.id,spuId:c.spuId,name:c.name,isolated:true,height:c.records.length,anchor:c.anchor};}),
          shareGrants: ws.shareGrants.map(function(g){return {id:g.id,innerChainId:g.innerChainId,grantee:g.grantee,scopes:g.scopes,status:g.status};}),
          imaginationForks: ws.imaginationForks.map(function(f){return {id:f.id,name:f.name,label:f.label,records:f.records.length};}),
          unit: 'accounting-credit (not money/token)', network: 'none — local only' }; },
      create_inner_chain: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var c = await ws.createInnerChain(capStr(args.spuId, 80, 'spuId'), { name: args.name });
        if (opts.onChange) opts.onChange(); return c; },
      append_inner: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = await ws.appendInner(capStr(args.innerChainId, 80, 'innerChainId'),
          { text: capStr(args.text, 4000, 'text'), source: args.source, author: args.author });
        if (opts.onChange) opts.onChange(); return r; },
      retrieve_inner: function (args) {
        args = sanitize(args); client(args.clientId, 'think');
        return ws.retrieveInner(capStr(args.innerChainId, 80, 'innerChainId'), capStr(args.question, 500, 'question'), 5)
          .map(function(h){return {recordId:h.record.id,text:h.record.text,source:h.record.source,score:h.score,isolated:true};}); },
      anchor_inner_chain: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var a = await ws.anchorInnerChain(capStr(args.innerChainId, 80, 'innerChainId'));
        if (opts.onChange) opts.onChange(); return a; },
      run_spu_job: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = await ws.runSpuJob(capStr(args.spuId, 80, 'spuId'), { type: args.type, question: args.question });
        if (opts.onChange) opts.onChange(); return r; },
      use_share_grant: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = await ws.useShareGrant(capStr(args.grantId, 80, 'grantId'),
          { grantee: capStr(args.grantee, 64, 'grantee'), action: args.action, question: args.question, text: args.text, source: args.source });
        if (opts.onChange) opts.onChange(); return r; },
      fork_imagination: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var f = ws.forkImagination({ name: args.name });
        if (opts.onChange) opts.onChange(); return f; },
      deposit_imagination: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = await ws.depositImagination(capStr(args.forkId, 80, 'forkId'),
          { text: capStr(args.text, 4000, 'text'), citations: args.citations, source: args.source });
        if (opts.onChange) opts.onChange(); return r; },
      promote_imagination: async function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = await ws.promoteImagination(capStr(args.forkId, 80, 'forkId'),
          capStr(args.recordId, 80, 'recordId'), capStr(args.verifierId, 80, 'verifierId'));
        if (opts.onChange) opts.onChange(); return r; },
      abacus_status: function (args) { sanitize(args); return ws.abacusLattice(); },
      deploy_abacus_cell: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.deployAbacusCell({ row: args.row, col: args.col, label: args.label, ability: args.ability, power: args.power });
        if (opts.onChange) opts.onChange(); return r; },
      tick_abacus: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.tickAbacus(); if (opts.onChange) opts.onChange(); return r; },
      sleep_abacus_cell: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.sleepAbacusCell(capStr(args.cellId, 40, 'cellId'));
        if (opts.onChange) opts.onChange(); return r; },
      wake_abacus_cell: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.wakeAbacusCell(capStr(args.cellId, 40, 'cellId'));
        if (opts.onChange) opts.onChange(); return r; },
      retire_abacus_cell: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.retireAbacusCell(capStr(args.cellId, 40, 'cellId'));
        if (opts.onChange) opts.onChange(); return r; },
      revive_abacus_cell: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.reviveAbacusCell(capStr(args.cellId, 40, 'cellId'));
        if (opts.onChange) opts.onChange(); return r; },
      route_abacus_message: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.routeAbacusMessage(capStr(args.grantId, 80, 'grantId'),
          { action: args.action, text: args.text });
        if (opts.onChange) opts.onChange(); return r; },
      breathing_status: function (args) { sanitize(args); return ws.breathingStatus(); },
      observe_demand: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.observeDemand(args.demand);
        if (opts.onChange) opts.onChange(); return r; },
      create_shadow_cell: function (args) {
        args = sanitize(args); client(args.clientId, 'work');
        var r = ws.createShadowCell(capStr(args.cellId, 40, 'cellId'),
          { label: args.label, ability: args.ability, power: args.power });
        if (opts.onChange) opts.onChange(); return r; },
      disconnect: function (args) {
        args = sanitize(args);
        var c = client(args.clientId);
        c.status = 'disconnected';
        return { disconnected: c.id };
      },
      audit_log: function (args) { sanitize(args); return audit.slice(-50); }
    };
    DENIED.forEach(function (t) {
      api[t] = function () { log(t, false, 'owner-only', DENY_CODES[t]); var e=err('PERMISSION_DENIED', t + ' is owner-only. AI sockets work inside granted capabilities only.'); e.denyCode=DENY_CODES[t]; throw e; };
    });

    // Wrap every tool: rate limit + audit.
    TOOLS.forEach(function (t) {
      var fn = api[t];
      api[t] = async function (args) {
        try { rate(calls, 60); var r = await fn(args); log(t, true, '', 'OK'); return r; }
        catch (e) { var dc=denyCode(e,t); e.denyCode=dc; log(t, false, e.message, dc); throw e; }
      };
    });
    api.call = async function (tool, args) {
      if (DENIED.indexOf(tool) >= 0) return api[tool](args);
      if (TOOLS.indexOf(tool) < 0) { log(String(tool), false, 'unknown tool', 'DENY_UNKNOWN_TOOL'); var ue=err('UNKNOWN_TOOL', 'Unknown tool: ' + tool); ue.denyCode='DENY_UNKNOWN_TOOL'; throw ue; }
      return api[tool](args);
    };

    // Same-origin postMessage bridge. Cross-origin frames get nothing.
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('message', async function (ev) {
        if (ev.origin !== window.location.origin) return;
        var d = ev.data;
        if (!d || d.ziniumAi !== 1 || typeof d.tool !== 'string') return;
        try {
          rate(bridgeCalls, 30);
          var result = await api.call(d.tool, d.args || {});
          ev.source.postMessage({ ziniumAi: 1, id: d.id, ok: true, result: result }, ev.origin);
        } catch (e) {
          try { ev.source.postMessage({ ziniumAi: 1, id: d.id, ok: false, error: { code: e.code || 'ERROR', message: e.message } }, ev.origin); } catch (x) {}
        }
      });
      // WebMCP registration when the browser supports it.
      try {
        if (navigator.modelContext && navigator.modelContext.registerTool) {
          TOOLS.forEach(function (t) {
            navigator.modelContext.registerTool({ name: 'zinium_' + t,
              description: 'ZINIUM Workstation tool: ' + t + '. Owner-approved socket + capability scopes; owner-only actions denied.',
              inputSchema: { type: 'object', properties: {} },
              execute: function (args) { return api.call(t, args || {}); } });
          });
        }
      } catch (e) {}
      try { window.dispatchEvent(new CustomEvent('zinium-ai-ready', { detail: { version: api.version, tools: TOOLS } })); } catch (e) {}
    }
    api.getAudit=function(){return audit.slice();}; api.setAudit=function(a){if(Array.isArray(a))audit=a.slice(-500);}; api.attach = attach;
    return api;
  }

  var exp = { attach: attach, TOOLS: TOOLS, DENIED: DENIED, CAPS: CAPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  else root.ZiniumAI = exp;
})(typeof window !== 'undefined' ? window : this);
