// bcrypt uses only the first 72 UTF-8 bytes. Reject longer input before hashing.
export function validPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 12 && Buffer.byteLength(value, 'utf8') <= 72;
}
