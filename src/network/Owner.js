import { ownerPin } from "../config.js";
import { publicKey } from "./key.js";
const encode = (s) => new TextEncoder().encode(s);
const bytes = (s) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
let verifier, key, identity, signature;
export async function verify(message, proof) {
  try {
    verifier ??= await crypto.subtle.importKey(
      "raw",
      bytes(publicKey),
      "Ed25519",
      false,
      ["verify"],
    );
    return await crypto.subtle.verify(
      "Ed25519",
      verifier,
      bytes(proof),
      encode(message),
    );
  } catch {
    return false;
  }
}
async function sign(k, message) {
  return btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.sign("Ed25519", k, encode(message)),
      ),
    ),
  );
}
export async function authenticate(secret) {
  try {
    if (ownerPin && secret === ownerPin) {
      if (localStorage.getItem("shift-owner")) await authenticate(null);
      sessionStorage.setItem("shift-pin", "active");
      return true;
    }
    if (
      ownerPin &&
      !secret &&
      sessionStorage.getItem("shift-pin") === "active" &&
      !localStorage.getItem("shift-owner")
    )
      return true;
    const saved = JSON.parse(localStorage.getItem("shift-owner") || "null");
    if (!secret && !saved) return false;
    const candidate = await crypto.subtle.importKey(
      "pkcs8",
      bytes(secret || saved.secret),
      "Ed25519",
      false,
      ["sign"],
    );
    const proof = await sign(candidate, "Slipstream owner v2");
    if (
      !(await verify("Slipstream owner v2", proof)) ||
      (!secret && proof !== saved.proof)
    )
      return false;
    key = candidate;
    if (secret)
      localStorage.setItem("shift-owner", JSON.stringify({ secret, proof }));
    return true;
  } catch {
    return false;
  }
}
export function proofFor(message) {
  if (!key) return "";
  if (identity !== message) {
    identity = message;
    signature = "";
    sign(key, message).then((s) => {
      if (identity === message) signature = s;
    });
  }
  return signature;
}
