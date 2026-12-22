"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROWS_COOKIE, pageSizeFor } from "./logic";

/** Sets the page size from the window height, so a tall screen shows more rows and no empty space. */
export function PageSize({ size }: { size: number }) {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => {
      const n = pageSizeFor(innerWidth, innerHeight);
      if (n === size) return;
      document.cookie = `${ROWS_COOKIE}=${n}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    };
    const onResize = () => { clearTimeout(timer); timer = setTimeout(sync, 250); };
    sync();
    addEventListener("resize", onResize);
    return () => { clearTimeout(timer); removeEventListener("resize", onResize); };
  }, [size, router]);
  return null;
}
