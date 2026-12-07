"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";

/** Downloads the PDF slip, passing the student's own time zone for the date line. */
export default function SlipButton({ attemptId }: { attemptId: string }) {
  const [tz, setTz] = useState("UTC");
  useEffect(() => { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"); }, []);
  return (
    <a href={`/api/attempts/${attemptId}/slip?tz=${encodeURIComponent(tz)}`} className="btn !bg-sun !text-navy">
      <Download size={16} /> Download result slip (PDF)
    </a>
  );
}
