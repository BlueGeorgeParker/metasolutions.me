/* Friends in the same sty. Browsers talk straight to each other (WebRTC); the PeerJS meeting service only introduces them. Grown from the Santa game's net.js.
   One pig's browser is the middle that passes things on. When that pig leaves (it will: it dunks into a game), another pig takes over the same sty by itself. */
const q = new URLSearchParams(location.search).get('meet'), local = q && /^ws:\/\/(127\.0\.0\.1|localhost):\d+$/.test(q) ? q + '/peerjs?key=peerjs' : ''; // tests bring their own meeting place on this computer
const MEET = local || 'wss://0.peerjs.com/peerjs?key=peerjs', ICE = { iceServers: local ? [] : [{ urls: 'stun:stun.l.google.com:19302' }] }, V = 1;
export const word = n => { const a = new Uint8Array(n), s = 'abcdefghjkmnpqrstuvwxyz23456789'; crypto.getRandomValues(a); return Array.from(a, v => s[v % s.length]).join(''); };
const nap = ms => new Promise(r => setTimeout(r, ms));

export class Sty {
  constructor(code, hello, on, most = 12) { Object.assign(this, { code, hello, on, most, me: word(8), role: '', lines: new Map(), host: null, ws: null, over: false }); this.run(); }
  /* keep trying to be in the sty: join whoever is in the middle, or be the middle */
  async run() {
    for (let miss = 0; !this.over;) {
      try { await this.join(); miss = 0; this.on.state('in'); await this.lost; if (this.over) return; this.on.clear(); await nap(150 + Math.random() * 900); continue; } catch (e) { if (e.message === 'full' || e.message === 'version') { this.on.state(e.message); return; } }
      try { await this.sit(); this.on.state('in'); await this.lost; } catch (e) { if (e.message !== 'ID-TAKEN') { this.on.state('alone'); miss++; } }
      await nap(Math.min(20000, 700 + miss * 2500));
    }
  }
  meet(id, got) {
    return new Promise((yes, no) => {
      let open = false, beat; const ws = new WebSocket(`${MEET}&id=${id}&token=${word(10)}&version=1.5.4`), late = setTimeout(() => { no(Error('no answer')); ws.close(); }, 9000);
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.type === 'OPEN') { open = true; clearTimeout(late); beat = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); yes(ws); } else if (m.type === 'ID-TAKEN' || m.type === 'ERROR') { clearTimeout(late); no(Error(m.type)); ws.close(); } else got(m, ws); };
      ws.onerror = () => { clearTimeout(late); no(Error('no meeting place')); }; ws.onclose = () => { clearTimeout(late); clearInterval(beat); if (!open) no(Error('no meeting place')); else ws.gone && ws.gone(); };
    });
  }
  post(ws, dst, type, payload, cid) { if (ws.readyState === 1) ws.send(JSON.stringify({ type, dst, payload: { type: 'data', connectionId: cid, label: 'sure', reliable: true, serialization: 'json', ...payload } })); } // the service hangs up on a message without all of these
  line(ws, other, cid) {
    const pc = new RTCPeerConnection(ICE), L = { pc, other, id: '', wait: [], dead: false };
    pc.onicecandidate = e => e.candidate && this.post(ws, other, 'CANDIDATE', { candidate: e.candidate.toJSON() }, cid);
    pc.onconnectionstatechange = () => { const s = pc.connectionState; if (s === 'failed' || s === 'closed') this.drop(L); else if (s === 'disconnected') setTimeout(() => pc.connectionState === 'disconnected' && this.drop(L), 4000); };
    L.say = (m, quick) => { const c = quick ? L.quick : L.sure; if (c && c.readyState === 'open' && (!quick || c.bufferedAmount < 20000)) c.send(JSON.stringify(m)); };
    L.take = c => { L[c.label] = c; c.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 20000) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') this.heard(L, m); }; c.onclose = () => this.drop(L); if (c.label === 'sure') c.onopen = () => L.ready && L.ready(); };
    L.ice = async c => { if (pc.remoteDescription) await pc.addIceCandidate(c).catch(() => {}); else L.wait.push(c); }; L.set = async d => { await pc.setRemoteDescription(d); for (const c of L.wait.splice(0)) await pc.addIceCandidate(c).catch(() => {}); };
    return L;
  }
  drop(L) { if (L.dead) return; L.dead = true; try { L.pc.close(); } catch (e) {} if (this.role === 'host') { this.lines.delete(L.other); if (L.id) { this.on.left(L.id); this.tell({ t: 'left', id: L.id }); } } else if (L === this.host) { this.host = null; this.role = ''; this.end(); } else L.fail && L.fail(Error('gone')); }

  async sit() {                                            // be the middle
    this.lost = new Promise(r => { this.end = r; });
    this.ws = await this.meet('slop-' + this.code, async (m, ws) => { let L = this.lines.get(m.src); try {
      if (m.type === 'OFFER') { if (L) this.drop(L); L = this.line(ws, m.src, m.payload.connectionId); this.lines.set(m.src, L); L.pc.ondatachannel = e => ['sure', 'quick'].includes(e.channel.label) && L.take(e.channel); await L.set(m.payload.sdp); await L.pc.setLocalDescription(await L.pc.createAnswer()); this.post(ws, m.src, 'ANSWER', { sdp: L.pc.localDescription }, m.payload.connectionId); }
      else if (m.type === 'CANDIDATE' && L) L.ice(m.payload.candidate); } catch (e) {} });
    this.role = 'host'; const again = () => { if (this.over || this.role !== 'host') return; if (!this.lines.size) { this.role = ''; this.end(); } else setTimeout(again, 5000); }; this.ws.gone = again; // the service hung up: friends already here stay; once nobody is left, start over
  }
  join() {                                                 // walk in on whoever is the middle
    return new Promise((yes, no) => {
      let L, over = false; const fail = e => { if (over) return; over = true; clearTimeout(late); if (L) { L.dead = true; L.pc.close(); } if (ws_) ws_.close(); no(e); }, late = setTimeout(() => fail(Error('no answer')), 9000); let ws_;
      this.lost = new Promise(r => { this.end = r; }); const me = 'slop-' + word(14);
      this.meet(me, m => { if (!L || m.src !== L.other) return; if (m.type === 'ANSWER') L.set(m.payload.sdp).catch(fail); else if (m.type === 'CANDIDATE') L.ice(m.payload.candidate); else if (m.type === 'EXPIRE' || m.type === 'LEAVE') fail(Error('nobody')); }).then(async ws => {
        ws_ = ws; const cid = 'dc_' + word(11); L = this.line(ws, 'slop-' + this.code, cid); L.fail = fail; L.ready = () => L.say({ t: 'hello', v: V, id: this.me, ...this.hello() });
        L.welcome = m => { if (over) return; over = true; clearTimeout(late); this.role = 'guest'; this.host = L; ws.close(); this.on.open(m.open || {}); for (const p of m.who) this.on.came(p.id, p); yes(); }; L.no = m => fail(Error(m.why));
        L.take(L.pc.createDataChannel('sure')); L.take(L.pc.createDataChannel('quick', { ordered: false, maxRetransmits: 0 })); await L.pc.setLocalDescription(await L.pc.createOffer()); this.post(ws, L.other, 'OFFER', { sdp: L.pc.localDescription }, cid);
      }).catch(fail);
    });
  }
  heard(L, m) {
    if (this.role === 'host') {
      if (m.t === 'hello') { if (m.v !== V) return L.say({ t: 'no', why: 'version' }); if (this.lines.size >= this.most) return L.say({ t: 'no', why: 'full' }); if (L.id || !/^[a-z0-9]{8}$/.test(m.id)) return;
        L.id = m.id; L.who = { id: m.id, name: String(m.name || '').slice(0, 16), look: +m.look || 0 }; L.say({ t: 'welcome', open: this.on.openNow(), who: [{ id: this.me, ...this.hello() }, ...[...this.lines.values()].filter(o => o.who && o !== L).map(o => o.who)] }); this.tell({ t: 'came', who: L.who }, false, L); return this.on.came(L.id, L.who); }
      if (!L.id) return; m.id = L.id; if (m.t === 'ask') return this.on.ask(L.id, m, a => L.say(a)); if (m.t !== 's' && m.t !== 'dunk') return; this.tell(m, m.t === 's', L); this.on.said(m.id, m);
    } else if (m.t === 'welcome') L.welcome && L.welcome(m); else if (m.t === 'no') L.no && L.no(m); else if (m.t === 'came') this.on.came(m.who.id, m.who); else if (m.t === 'left') this.on.left(m.id); else if (m.t === 'open') this.on.open(m.open); else if (m.t === 'answer') this.answer && this.answer(m); else this.on.said(m.id, m);
  }
  tell(m, quick, but) { for (const L of this.lines.values()) if (L !== but && L.id) L.say(m, quick); }
  say(m, quick) { m.id = this.me; if (this.role === 'host') this.tell(m, quick); else if (this.host) this.host.say(m, quick); }
  /* ask the middle something; answers within a second or gives null */
  ask(m) { if (this.role !== 'guest' || !this.host) return Promise.resolve(null); return new Promise(yes => { const late = setTimeout(() => yes(null), 1000); this.answer = a => { clearTimeout(late); yes(a); }; this.host.say({ t: 'ask', ...m }); }); }
  leave() { this.over = true; for (const L of this.lines.values()) L.pc.close(); if (this.host) this.host.pc.close(); if (this.ws) this.ws.close(); }
}
