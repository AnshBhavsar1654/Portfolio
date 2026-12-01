"use client";

import { useEffect, useState } from "react";

// Live clock for a given IANA zone. Renders a placeholder until mounted so
// the server and client markup agree.
export function LocalTime({
  timeZone,
  seconds = true,
}: {
  timeZone: string;
  seconds?: boolean;
}) {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      ...(seconds ? { second: "2-digit" as const } : {}),
      hour12: false,
    });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, seconds ? 1000 : 15000);
    return () => window.clearInterval(id);
  }, [timeZone, seconds]);

  return (
    <time suppressHydrationWarning className="tabular-nums">
      {now ?? (seconds ? "--:--:--" : "--:--")}
    </time>
  );
}
