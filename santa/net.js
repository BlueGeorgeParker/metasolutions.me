/* Playing with friends. One player's game is the real one (the host); friends who open the link join it. Up to four.
   Browsers talk straight to each other (WebRTC). A meeting service only introduces them: it is contacted when someone presses "Invite friends" or opens an invite link, never otherwise.
   It speaks the PeerJS server's language: {type, src, dst, payload} over a web socket. */
(function () {
  'use strict';
  const MEET = 'wss://0.peerjs.com/peerjs?key=peerjs', STUN = 'stun:stun.l.google.com:19302', SITE = 'https://rogueacademia.net/santa/', V = 1, MOST = 4;
  const q = new URLSearchParams(location.search).get('meet'), local = q && /^ws:\/\/(127\.0\.0\.1|localhost):\d+$/.test(q) ? q + '/peerjs?key=peerjs' : ''; /* tests bring their own meeting place on this computer */
  const word = n => { const a = new Uint8Array(n), s = 'abcdefghjkmnpqrstuvwxyz23456789'; crypto.getRandomValues(a); return Array.from(a, v => s[v % s.length]).join(''); };
  const N = G.net = { role: '', me: 0, most: MOST, code: (location.hash.match(/^#with=([a-z0-9]{6,20})$/) || [])[1] || '', on: {}, peers: new Map(), get live() { return N.role === 'guest' || N.peers.size > 0; } };
  const tell = (k, ...a) => N.on[k] && N.on[k](...a); let ws = null, beat = 0, mine = '', again = 0;
  const ICE = () => ({ iceServers: local ? [] : [{ urls: STUN }] });

  /* ---- the meeting place ---- */
  const meet = (id, got) => new Promise((yes, no) => {
    let open = false; ws = new WebSocket((local || MEET) + '&id=' + id + '&token=' + word(10) + '&version=1.5.4'); const late = setTimeout(() => { if (!open) { no(Error('no answer')); try { ws.close(); } catch (e) { } } }, 12000);
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.type === 'OPEN') { open = true; clearTimeout(late); clearInterval(beat); beat = setInterval(() => { if (ws && ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000); again = 0; yes(); } else if (m.type === 'ID-TAKEN' || m.type === 'ERROR') { clearTimeout(late); no(Error(m.type)); } else got(m); };
    ws.onerror = () => { clearTimeout(late); no(Error('no meeting place')); }; const w = ws; ws.onclose = () => { clearTimeout(late); if (open && w === ws && N.role === 'host') setTimeout(() => meet(id, got).catch(() => { }), Math.min(30000, 2000 * ++again)); };
  });
  /* the service hangs up on any message without all of these fields */
  const post = (dst, type, payload, cid) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, payload: Object.assign({ type: 'data', connectionId: cid, label: 'sure', reliable: true, serialization: 'json' }, payload), dst })); };

  /* ---- one friend's line: `sure` for things that must arrive, `quick` for where everyone is ---- */
  const line = (other, id, cid) => {
    const pc = new RTCPeerConnection(ICE()), L = { pc, other, id, sure: null, quick: null, wait: [], dead: false, seen: performance.now() };
    pc.onicecandidate = e => { if (e.candidate) post(other, 'CANDIDATE', { candidate: e.candidate.toJSON() }, cid); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') drop(L); else if (pc.connectionState === 'disconnected') setTimeout(() => { if (pc.connectionState === 'disconnected') drop(L); }, 8000); };
    L.send = m => { if (L.sure && L.sure.readyState === 'open') L.sure.send(JSON.stringify(m)); }; L.fast = m => { if (L.quick && L.quick.readyState === 'open' && L.quick.bufferedAmount < 20000) L.quick.send(JSON.stringify(m)); };
    L.take = c => { L[c.label] = c; c.onmessage = e => { L.seen = performance.now(); if (typeof e.data !== 'string' || e.data.length > 200000) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') heard(L, m); }; c.onclose = () => drop(L); if (c.label === 'sure') c.onopen = () => tell('line', L); };
    L.ice = async c => { if (pc.remoteDescription) await pc.addIceCandidate(c).catch(() => { }); else L.wait.push(c); }; L.set = async d => { await pc.setRemoteDescription(d); for (const c of L.wait.splice(0)) await pc.addIceCandidate(c).catch(() => { }); };
    return L;
  };
  const drop = L => { if (L.dead) return; L.dead = true; try { L.pc.close(); } catch (e) { } if (N.role === 'host') { if (N.peers.get(L.id) === L) { N.peers.delete(L.id); tell('left', L.id); } lines.delete(L.other); } else if (L === N.host) { N.host = null; tell('ended'); } };
  const lines = new Map();

  /* ---- what the lines carry. The host passes on what friends say to the other friends ---- */
  const heard = (L, m) => {
    if (N.role === 'host') { if (m.t === 'hello') return hello(L, m); if (!N.peers.has(L.id)) return; tell('from', L.id, m); }
    else if (m.t === 'welcome') { N.me = m.me; tell('welcome', m); } else if (m.t === 'no') { L.no = m.why; tell('no', m.why); } else tell('from', m.p === undefined ? 0 : m.p, m);
  };
  const hello = (L, m) => { if (m.v !== V) { L.send({ t: 'no', why: 'version' }); return; } if (N.peers.has(L.id)) return; let id = 1; while (N.peers.has(id)) id++; if (id >= MOST) { L.send({ t: 'no', why: 'full' }); return; } L.id = id; N.peers.set(id, L); tell('joined', id, m, L); };
  N.send = (m, but) => { if (N.role === 'guest') { if (N.host) N.host.send(m); } else for (const [id, L] of N.peers) if (id !== but) L.send(m); };
  N.fast = (m, but) => { if (N.role === 'guest') { if (N.host) N.host.fast(m); } else for (const [id, L] of N.peers) if (id !== but) L.fast(m); };
  N.to = (id, m) => { const L = N.peers.get(id); if (L) L.send(m); };

  /* ---- the host opens the door ---- */
  N.link = () => (location.protocol === 'file:' && !local ? SITE : location.href.split('#')[0]) + '#with=' + N.code;
  N.open = async code => {
    if (N.role) return; N.role = 'host'; N.code = code || word(9); mine = 'santa-' + N.code;
    const got = async m => {
      let L = lines.get(m.src); if (m.type === 'OFFER') { if (L) drop(L); L = line(m.src, -1, m.payload.connectionId); lines.set(m.src, L); L.pc.ondatachannel = e => { if (e.channel.label === 'sure' || e.channel.label === 'quick') L.take(e.channel); }; await L.set(m.payload.sdp); await L.pc.setLocalDescription(await L.pc.createAnswer()); post(m.src, 'ANSWER', { sdp: L.pc.localDescription }, m.payload.connectionId); }
      else if (m.type === 'CANDIDATE' && L) L.ice(m.payload.candidate);
    };
    try { for (let i = 0; ; i++) try { await meet(mine, m => got(m).catch(() => { })); break; } catch (e) { if (e.message !== 'ID-TAKEN' || i > 3) throw e; await new Promise(r => setTimeout(r, 2500)); /* just reloaded: the old place is still being let go */ } } catch (e) { N.role = ''; throw e; }
  };
  N.shut = () => { for (const L of [...N.peers.values()]) drop(L); N.role = ''; N.code = ''; clearInterval(beat); if (ws) { const w = ws; ws = null; w.close(); } };
  /* ---- a friend walks in. Gives the welcome, or throws why not ---- */
  N.join = hi => new Promise((yes, no) => {
    N.role = 'guest'; let L = null, over = false; const fail = e => { if (over) return; over = true; clearTimeout(late); N.on.welcome = N.on.no = N.on.line = null; if (L) { L.dead = true; L.pc.close(); } no(e); }, late = setTimeout(() => fail(Error('no answer')), 25000);
    N.on.welcome = m => { if (over) return; over = true; clearTimeout(late); N.host = L; N.on.no = null; yes(m); if (ws) { const w = ws; ws = null; clearInterval(beat); w.close(); } }; N.on.no = why => fail(Error(why)); N.on.line = () => L.send(Object.assign({ t: 'hello', v: V }, hi));
    meet('santa-' + word(14), m => { if (!L || m.src !== L.other) return; if (m.type === 'ANSWER') L.set(m.payload.sdp).catch(fail); else if (m.type === 'CANDIDATE') L.ice(m.payload.candidate); else if (m.type === 'EXPIRE' || m.type === 'LEAVE') fail(Error('gone')); }).then(async () => {
      const cid = 'dc_' + word(11); L = line('santa-' + N.code, 0, cid); L.take(L.pc.createDataChannel('sure')); L.take(L.pc.createDataChannel('quick', { ordered: false, maxRetransmits: 0 })); await L.pc.setLocalDescription(await L.pc.createOffer()); post(L.other, 'OFFER', { sdp: L.pc.localDescription }, cid);
    }).catch(fail);
  });
  addEventListener('pagehide', () => { for (const L of N.peers.values()) L.pc.close(); if (N.host) N.host.pc.close(); });
  addEventListener('hashchange', () => { if (/^#with=/.test(location.hash)) location.reload(); });
})();
