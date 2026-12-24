"use client";

import { useState } from "react";

/** A block of code or a command, with a copy button. `label` names the file or says what it is. */
export default function CopyCode({ code, label, copy = true }: { code: string; label?: string; copy?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <figure className="grid min-w-0 overflow-hidden rounded-[18px] border-[1.5px] border-ink bg-ink text-card">
      {(label || copy) && (
        <figcaption className="flex min-h-[44px] items-center justify-between gap-3 px-4 pt-2">
          <span className="font-mono text-[12px] opacity-80">{label}</span>
          {copy && (
            <button
              type="button"
              className="btn-ghost btn-sm shrink-0"
              onClick={() =>
                navigator.clipboard.writeText(code).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                })
              }
            >
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </figcaption>
      )}
      <pre tabIndex={0} className="overflow-x-auto px-4 pb-4 pt-2 font-mono text-[13px] leading-[1.6]">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
