// The released adapter pumps into a FixedLengthStream. A rejected provider PUT
// must close its unread input, otherwise cancellation can wait forever for backpressure.
// Keep this application boundary small; do not patch an unrelated framework checkout.
const closeFailedBody = async (body: unknown, error: unknown) => {
  if (body instanceof ReadableStream && !body.locked) {
    await body.cancel(error);
  }
};
export const settlingR2Binding = (bucket: R2Bucket) =>
  new Proxy(bucket, {
    get(target, key) {
      if (key === "put") {
        return async (...args: Parameters<R2Bucket["put"]>) => {
          try {
            return await target.put(...args);
          } catch (error) {
            await closeFailedBody(args[1], error);
            throw error;
          }
        };
      }
      const value = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
