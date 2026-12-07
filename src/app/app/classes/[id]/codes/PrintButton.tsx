"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return <button onClick={() => window.print()} className="btn btn-brand"><Printer size={16} /> Print / save as PDF</button>;
}
