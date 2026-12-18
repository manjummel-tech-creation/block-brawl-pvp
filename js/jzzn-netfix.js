// ===== jzzn-netfix: online play, dead relay removed + clearer "why isn't it connecting" =====
// The free TURN relay in g6-online (openrelay.metered.ca) no longer exists (its address doesn't resolve any more), so it only slowed
// connections down and could not relay anything. It's removed, a few more STUN servers are added, and a small candidate pool speeds up
// the first connection. If you have your own TURN relay (e.g. a free one from metered.ca / Cloudflare), put it in CFG.turn =
// { urls: ['turn:host:443'], username: '...', credential: '...' } and it is used too (needed on school / strict networks).
// While a join is stuck, the status line now shows the real WebRTC state after 8 s so you can tell what's blocking.
NET_OPTS.config.iceServers = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:global.stun.twilio.com:3478'] }
];
if (CFG.turn && CFG.turn.urls) NET_OPTS.config.iceServers.push(CFG.turn);
NET_OPTS.config.iceCandidatePoolSize = 4;
const _joinOnlineNF = joinOnline;
joinOnline = async function (code, retry) {
  const r = _joinOnlineNF(code, retry);
  setTimeout(() => {
    try {
      const c = NET.hostConn;
      if (NET.role === 'client' && c && !c.open && c.peerConnection) {
        const pc = c.peerConnection;
        netStatus(`Reaching room <b style="color:#ffff70">${NET.code}</b>… still negotiating (ice: ${pc.iceConnectionState}, signal: ${pc.signalingState}). If this stays on "checking", your network is blocking direct connections: try a phone hotspot, or have the host and you use the same Wi-Fi.`);
      }
    } catch (e) { /* status hint only */ }
  }, 8000);
  return r;
};
