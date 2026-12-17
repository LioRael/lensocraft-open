export const DEFAULT_UPLOAD_BYTES = 16 * 1024 * 1024;
// This streaming slice deliberately caps configuration at 16 MiB. Larger files need a separately reviewed flow.
export const uploadLimit = (value: string) => {
  const size = Number(value);
  if (!Number.isSafeInteger(size) || size < 22 || size > DEFAULT_UPLOAD_BYTES) {
    throw new Error("UPLOAD_MAX_BYTES must be between 22 and 16777216");
  }
  return size;
};
