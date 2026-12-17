import { useEffect, useRef } from "react";

/**
 * Hook that executes a callback when the component unmounts.
 *
 * @param {(...args: any[]) => any} fn Function to be called on component unmount
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useUnmount = (fn: (...args: any[]) => any) => {
  const ref = useRef(fn);
  ref.current = fn;

  useEffect(
    () => () => {
      ref.current();
    },
    []
  );
};

export default useUnmount;
