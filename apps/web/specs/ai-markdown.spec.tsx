import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AiMarkdown } from "../src/components/ai-markdown";

describe("AI Markdown rendering", () => {
  it("renders GFM structures and highlighted code without executing raw HTML", () => {
    const { container } = render(<AiMarkdown content={[
      "## Project status",
      "",
      "**Ready** and *reviewed*.",
      "",
      "| Task | Status |",
      "| --- | --- |",
      "| Website | In progress |",
      "",
      "- [x] Review",
      "- Follow up",
      "",
      "```ts",
      "const count: number = 1;",
      "```",
      "<script>window.__executed = true</script>",
    ].join("\n")} />);

    expect(screen.getByRole("heading", { name: "Project status" })).toBeTruthy();
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByRole("checkbox", { checked: true })).toBeTruthy();
    expect(container.querySelector("pre code.hljs")).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
  });
});
