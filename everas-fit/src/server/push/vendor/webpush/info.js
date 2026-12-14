// RFC 8291 §3.4 — null bytes built without \\0 string literals (OpenNext/esbuild-safe).
function encode(text) {
  return new TextEncoder().encode(text);
}
export function createKeyInfo(clientPublic, serverPublic) {
  const prefix = encode('WebPush: info');
  const out = new Uint8Array(prefix.length + 1 + clientPublic.length + serverPublic.length);
  out.set(prefix, 0);
  out[prefix.length] = 0;
  out.set(clientPublic, prefix.length + 1);
  out.set(serverPublic, prefix.length + 1 + clientPublic.length);
  return out;
}
export function createInfo(type) {
  const prefix = encode(`Content-Encoding: ${type}`);
  const out = new Uint8Array(prefix.length + 1);
  out.set(prefix, 0);
  out[prefix.length] = 0;
  return out;
}
