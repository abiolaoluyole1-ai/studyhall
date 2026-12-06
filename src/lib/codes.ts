import { randomInt } from "node:crypto";

// No 0/O, 1/I/L: easy to read aloud and write on a board
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function randomCode(len: number) {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

/** Class join code like "BIO-4K7P", built from the class name. */
export function joinCodeFor(name: string) {
  const prefix = (name.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || "CLS").padEnd(3, "X");
  return `${prefix}-${randomCode(4)}`;
}

/** Personal student code like "K7P-Q2M". */
export function studentCode() {
  return `${randomCode(3)}-${randomCode(3)}`;
}

export function normalizeCode(input: string) {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return s.length > 3 ? `${s.slice(0, s.length - (s.length === 6 ? 3 : 4))}-${s.slice(s.length - (s.length === 6 ? 3 : 4))}` : s;
}
