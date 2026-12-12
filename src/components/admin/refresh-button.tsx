"use client";

import { useState } from "react";
import { refreshSite } from "@/lib/admin/actions";
import { useRunAction } from "./toast";

export function RefreshButton() {
  const run = useRunAction();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      className="dugme dugme-acik mt-5 disabled:opacity-60"
      onClick={async () => {
        setPending(true);
        await run(refreshSite);
        setPending(false);
      }}
    >
      {pending ? "Yenileniyor…" : "Siteyi yenile"}
    </button>
  );
}
