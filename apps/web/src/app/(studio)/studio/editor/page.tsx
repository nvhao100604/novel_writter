import type { EditorDocument } from "@repo/contracts";
import Link from "next/link";

const EMPTY_DOC: EditorDocument = {
  type: "doc",
  content: [],
};

export default function StudioEditorPage() {
  return (
    <div className="space-y-6 rounded-xl border border-neutral-200 bg-white p-6">
      <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
        <div>
          <h1 className="text-xl font-bold">Chapter Editor</h1>
          <p className="text-xs text-neutral-500">
            Contract type: <code className="font-mono">EditorDocument</code> (nodes:{" "}
            {EMPTY_DOC.content.length})
          </p>
        </div>
        <Link
          href="/studio"
          className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Back to Studio
        </Link>
      </div>

      <div className="min-h-64 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-500">
        Rich-text editor canvas placeholder...
      </div>
    </div>
  );
}
