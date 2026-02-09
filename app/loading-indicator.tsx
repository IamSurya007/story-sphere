"use client";

import NProgress from "nprogress";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function LoadingIndicator() {
  const pathname = usePathname();

  useEffect(() => {

    NProgress.start();
    return () => {
      NProgress.done();
    };
  }, [pathname]);

  return null;
}
