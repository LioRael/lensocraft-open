import { createHash } from "node:crypto";

import type { Files, FileRecord } from "@lenso/storage/files";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import { HttpError } from "./contracts";
import type { Access } from "./resources";
import * as s from "./schema";

export const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;
const ZIP_TAIL_BYTES = 65_557;
interface Hashes {
  hash_sha1: string;
  hash_sha512: string;
}
interface Inspection {
  hashes: Hashes | null;
  prefix: Uint8Array;
  prefixSize: number;
  sha1: ReturnType<typeof createHash>;
  sha512: ReturnType<typeof createHash>;
  size: number;
  tail: Uint8Array;
}
const uploadFilename = (encoded: string | null) => {
  let filename: string;
  try {
    filename = decodeURIComponent(encoded ?? "");
  } catch {
    throw new HttpError(400, "Invalid filename");
  }
  const hasControl = [...filename].some((character) => {
    const code = character.codePointAt(0) ?? 0;
    return code < 32 || code === 127;
  });
  if (
    hasControl ||
    !/^[^/\\]{1,180}\.(jar|zip|mcpack|mcworld)$/i.test(filename)
  ) {
    throw new HttpError(400, "Unsupported filename");
  }
  return filename;
};
const parseSize = (value: string) => {
  if (!/^\d+$/.test(value)) {
    throw new HttpError(411, "File size required");
  }
  const size = Number(value);
  if (!Number.isSafeInteger(size) || size < 22) {
    throw new HttpError(400, "Invalid archive size");
  }
  if (size > MAX_UPLOAD_BYTES) {
    throw new HttpError(413, "Payload too large");
  }
  return size;
};
const uploadSize = (request: Request) => {
  const transport = request.headers.get("content-length");
  const declared = request.headers.get("x-file-size");
  const size = parseSize(transport ?? declared ?? "");
  if (declared && parseSize(declared) !== size) {
    throw new HttpError(400, "Conflicting file size");
  }
  return size;
};
const appendTail = (tail: Uint8Array, chunk: Uint8Array) => {
  if (chunk.length >= ZIP_TAIL_BYTES) {
    return chunk.slice(-ZIP_TAIL_BYTES);
  }
  const retained = tail.slice(-Math.max(0, ZIP_TAIL_BYTES - chunk.length));
  const combined = new Uint8Array(retained.length + chunk.length);
  combined.set(retained);
  combined.set(chunk, retained.length);
  return combined;
};
const inspectPrefix = (state: Inspection, chunk: Uint8Array) => {
  const count = Math.min(4 - state.prefixSize, chunk.length);
  state.prefix.set(chunk.subarray(0, count), state.prefixSize);
  state.prefixSize += count;
  if (state.prefixSize < 4) {
    return;
  }
  const [p, k, a, b] = state.prefix;
  if (p !== 80 || k !== 75 || !((a === 3 && b === 4) || (a === 5 && b === 6))) {
    throw new HttpError(400, "Expected ZIP container");
  }
};
const inspectChunk = (
  state: Inspection,
  chunk: Uint8Array,
  expected: number
) => {
  state.size += chunk.byteLength;
  if (state.size > expected || state.size > MAX_UPLOAD_BYTES) {
    throw new HttpError(413, "Payload exceeds declared size");
  }
  inspectPrefix(state, chunk);
  state.sha1.update(chunk);
  state.sha512.update(chunk);
  state.tail = appendTail(state.tail, chunk);
};
const validDirectory = (view: DataView, offset: number, absolute: number) => {
  const count = view.getUint16(offset + 10, true);
  const directorySize = view.getUint32(offset + 12, true);
  const directoryOffset = view.getUint32(offset + 16, true);
  return (
    view.getUint16(offset + 4, true) === 0 &&
    view.getUint16(offset + 6, true) === 0 &&
    view.getUint16(offset + 8, true) === count &&
    count < 65_535 &&
    directoryOffset + directorySize === absolute &&
    (count === 0 ? directorySize === 0 : directorySize >= count * 46)
  );
};
const validateArchiveEnd = (state: Inspection, expected: number) => {
  if (state.size !== expected) {
    throw new HttpError(400, "Truncated archive");
  }
  const view = new DataView(
    state.tail.buffer,
    state.tail.byteOffset,
    state.tail.byteLength
  );
  for (let offset = state.tail.length - 22; offset >= 0; offset -= 1) {
    if (
      view.getUint32(offset, true) === 101_010_256 &&
      offset + 22 + view.getUint16(offset + 20, true) === state.tail.length &&
      validDirectory(view, offset, expected - state.tail.length + offset)
    ) {
      return;
    }
  }
  throw new HttpError(
    400,
    "Invalid ZIP directory; ZIP64 and multi-volume uploads are not supported"
  );
};
const inspectedBody = (request: Request, size: number) => {
  if (!request.body) {
    throw new HttpError(400, "Body required");
  }
  const state: Inspection = {
    hashes: null,
    prefix: new Uint8Array(4),
    prefixSize: 0,
    sha1: createHash("sha1"),
    sha512: createHash("sha512"),
    size: 0,
    tail: new Uint8Array(),
  };
  const body = request.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      flush() {
        validateArchiveEnd(state, size);
        state.hashes = {
          hash_sha1: state.sha1.digest("hex"),
          hash_sha512: state.sha512.digest("hex"),
        };
      },
      transform(chunk, controller) {
        inspectChunk(state, chunk, size);
        controller.enqueue(chunk);
      },
    })
  );
  return {
    body,
    hashes: () => {
      if (!state.hashes) {
        throw new HttpError(409, "Upload incomplete");
      }
      return state.hashes;
    },
  };
};
const recoveryFailure = (error: unknown, cleanupError: unknown) =>
  new AggregateError(
    [error, cleanupError],
    "File metadata and recovery failed",
    { cause: error }
  );
const saveHashes = async (
  db: DrizzleD1Database<typeof s>,
  files: Files<Access>,
  access: Access,
  file: FileRecord,
  hashes: Hashes
) => {
  try {
    await db.insert(s.uploads).values({
      file_id: file.fileId,
      ...hashes,
      resource_id: access.resourceId,
    });
  } catch (error) {
    try {
      await files.delete(access, file.fileId);
    } catch (cleanupError) {
      throw recoveryFailure(error, cleanupError);
    }
    throw error;
  }
};
const boundedUploadSize = (request: Request, maxBytes: number) => {
  const size = uploadSize(request);
  if (size > maxBytes) {
    throw new HttpError(413, `File exceeds the ${maxBytes} byte upload limit`);
  }
  return size;
};
export const uploadResourceFile = async (
  db: DrizzleD1Database<typeof s>,
  files: Files<Access>,
  storageId: string,
  access: Access,
  request: Request,
  maxUploadBytes = MAX_UPLOAD_BYTES
) => {
  const contentType =
    request.headers.get("content-type") ?? "application/octet-stream";
  if (
    ![
      "application/octet-stream",
      "application/zip",
      "application/java-archive",
      "application/x-java-archive",
      "application/x-zip-compressed",
    ].includes(contentType)
  ) {
    throw new HttpError(415, "Unsupported upload content type");
  }
  const filename = uploadFilename(request.headers.get("x-filename"));
  const size = boundedUploadSize(request, maxUploadBytes);
  const inspected = inspectedBody(request, size);
  const file = await files.upload(access, {
    body: inspected.body,
    contentType: "application/zip",
    filename,
    maxBytes: MAX_UPLOAD_BYTES,
    ownerId: access.userId,
    signal: request.signal,
    size,
    storageId,
    tenantId: access.resourceId,
  });
  const hashes = inspected.hashes();
  await saveHashes(db, files, access, file, hashes);
  return {
    file_id: file.fileId,
    file_size: file.size,
    file_type: filename.split(".").at(-1),
    filename,
    ...hashes,
    is_primary: true,
  };
};
