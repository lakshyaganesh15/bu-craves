// Kitchen view LIVE DEMO: one phone (the outlet manager) sends its camera straight to the viewers' browsers (WebRTC, peer to peer).
// Supabase Realtime only carries the small "connection setup" messages; the video itself is never stored or recorded.
// The signalling is behind a tiny Bus interface so it can be tested without Supabase.

export type Msg =
  | { type: "live" } | { type: "ended" }
  | { type: "join"; id: string }
  | { type: "offer"; to: string; sdp: string }
  | { type: "answer"; id: string; sdp: string }
  | { type: "ice"; id?: string; to?: string; candidate: RTCIceCandidateInit };

/** "host" carries host -> viewers messages (only the outlet's manager may send there); "viewers" carries viewer -> host messages. */
export interface Bus {
  send(channel: "host" | "viewers", msg: Msg): void;
  on(channel: "host" | "viewers", fn: (msg: Msg) => void): void;
}

export const ICE_SERVERS: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
export const MAX_VIEWERS = 8;
const HEARTBEAT_MS = 4000;

class Peer {
  pc: RTCPeerConnection;
  private pending: RTCIceCandidateInit[] = [];
  constructor(iceServers: RTCIceServer[]) { this.pc = new RTCPeerConnection({ iceServers }); }
  async addCandidate(c: RTCIceCandidateInit) {
    if (!this.pc.remoteDescription) { this.pending.push(c); return; }
    try { await this.pc.addIceCandidate(c); } catch { /* late or duplicate candidate */ }
  }
  async flush() { const list = this.pending.splice(0); for (const c of list) await this.addCandidate(c); }
  close() { try { this.pc.close(); } catch { /* already closed */ } }
}

export class KitchenHost {
  private peers = new Map<string, Peer>();
  private timer?: ReturnType<typeof setInterval>;
  onViewers: (n: number) => void = () => {};
  constructor(private bus: Bus, private stream: MediaStream, private iceServers: RTCIceServer[] = ICE_SERVERS, private max = MAX_VIEWERS) {
    bus.on("viewers", (m) => void this.handle(m));
  }
  start() { this.bus.send("host", { type: "live" }); this.timer = setInterval(() => this.bus.send("host", { type: "live" }), HEARTBEAT_MS); }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.bus.send("host", { type: "ended" });
    this.peers.forEach((p) => p.close()); this.peers.clear(); this.onViewers(0);
  }
  get viewers() { return this.peers.size; }

  private drop(id: string) { this.peers.get(id)?.close(); this.peers.delete(id); this.onViewers(this.peers.size); }

  private async handle(m: Msg) {
    if (m.type === "join") {
      if (this.peers.size >= this.max && !this.peers.has(m.id)) return;
      this.drop(m.id);
      const peer = new Peer(this.iceServers);
      this.peers.set(m.id, peer);
      this.stream.getTracks().forEach((t) => peer.pc.addTrack(t, this.stream));
      peer.pc.onicecandidate = (e) => { if (e.candidate) this.bus.send("host", { type: "ice", to: m.id, candidate: e.candidate.toJSON() }); };
      peer.pc.onconnectionstatechange = () => {
        if (peer.pc.connectionState === "failed" || peer.pc.connectionState === "closed" || peer.pc.connectionState === "disconnected") this.drop(m.id);
        else this.onViewers(this.peers.size);
      };
      const offer = await peer.pc.createOffer();
      await peer.pc.setLocalDescription(offer);
      this.bus.send("host", { type: "offer", to: m.id, sdp: offer.sdp! });
      this.onViewers(this.peers.size);
    } else if (m.type === "answer") {
      const peer = this.peers.get(m.id);
      if (!peer) return;
      await peer.pc.setRemoteDescription({ type: "answer", sdp: m.sdp });
      await peer.flush();
    } else if (m.type === "ice" && m.id) {
      await this.peers.get(m.id)?.addCandidate(m.candidate);
    }
  }
}

export type ViewerState = "searching" | "connecting" | "live" | "ended";

export class KitchenViewer {
  readonly id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()).slice(2);
  private peer?: Peer;
  private lastJoin = 0;
  state: ViewerState = "searching";
  onStream: (s: MediaStream) => void = () => {};
  onState: (s: ViewerState) => void = () => {};
  constructor(private bus: Bus, private iceServers: RTCIceServer[] = ICE_SERVERS) { bus.on("host", (m) => void this.handle(m)); }

  private set(s: ViewerState) { this.state = s; this.onState(s); }
  /** Ask the host for the picture (the host also announces itself every few seconds while live). */
  join() { this.lastJoin = Date.now(); this.set("connecting"); this.bus.send("viewers", { type: "join", id: this.id }); }
  close() { this.peer?.close(); this.peer = undefined; }

  private async handle(m: Msg) {
    if (m.type === "live") {
      const healthy = this.peer && ["connected", "connecting", "new"].includes(this.peer.pc.connectionState) && this.state !== "ended";
      if (!healthy && Date.now() - this.lastJoin > 6000) this.join();
    } else if (m.type === "ended") {
      this.close(); this.set("ended");
    } else if (m.type === "offer" && m.to === this.id) {
      this.close();
      const peer = new Peer(this.iceServers);
      this.peer = peer;
      peer.pc.ontrack = (e) => { if (e.streams[0]) { this.onStream(e.streams[0]); this.set("live"); } };
      peer.pc.onicecandidate = (e) => { if (e.candidate) this.bus.send("viewers", { type: "ice", id: this.id, candidate: e.candidate.toJSON() }); };
      peer.pc.onconnectionstatechange = () => { if (peer.pc.connectionState === "failed") this.set("searching"); };
      await peer.pc.setRemoteDescription({ type: "offer", sdp: m.sdp });
      await peer.flush();
      const answer = await peer.pc.createAnswer();
      await peer.pc.setLocalDescription(answer);
      this.bus.send("viewers", { type: "answer", id: this.id, sdp: answer.sdp! });
    } else if (m.type === "ice" && m.to === this.id) {
      await this.peer?.addCandidate(m.candidate);
    }
  }
}

/** Asks the server for STUN + (if configured) TURN servers, so the demo also works across different mobile networks. Never throws. */
export async function fetchIceServers(): Promise<RTCIceServer[]> {
  try {
    const r = await fetch("/api/turn", { cache: "no-store" });
    const j = (await r.json()) as { iceServers?: RTCIceServer[] };
    if (Array.isArray(j.iceServers) && j.iceServers.length) return j.iceServers;
  } catch { /* offline or blocked: use STUN only */ }
  return ICE_SERVERS;
}
