"use client";

import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Copy } from "lucide-react";
import { toast } from "sonner";

function textContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textContent).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textContent(node.props.children);
  return "";
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const code = Children.toArray(children).find((child) => isValidElement(child) && child.type === "code");
  const text = isValidElement<{ children?: ReactNode }>(code) ? textContent(code.props.children).replace(/\n$/, "") : "";
  return <div className="ai-code-wrap"><pre>{children}</pre><button type="button" className="ai-code-copy" aria-label="Copy code" onClick={() => void navigator.clipboard.writeText(text).then(() => toast.success("Code copied"))}><Copy size={14} /></button></div>;
}

export function AiMarkdown({ content }: { content: string }) {
  return <div className="ai-markdown">
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{
      pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
      a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
    }}>{content}</ReactMarkdown>
  </div>;
}
