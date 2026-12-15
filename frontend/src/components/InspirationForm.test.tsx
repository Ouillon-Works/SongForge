import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InspirationForm } from "./InspirationForm";

describe("InspirationForm", () => {
  it("提交时输出trim后的文字并清空", () => {
    const onSubmit = vi.fn();
    render(<InspirationForm onSubmit={onSubmit} />);
    const textarea = screen.getByPlaceholderText(/写下你的灵感/);
    fireEvent.change(textarea, {
      target: { value: "  夏天的傍晚  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "生成歌曲" }));
    expect(onSubmit).toHaveBeenCalledWith("夏天的傍晚");
    expect(textarea).toHaveValue("");
    expect(screen.getByLabelText("灵感内容")).toHaveValue("");
  });

  it("空文字时按钮禁用", () => {
    render(<InspirationForm onSubmit={vi.fn()} />);
    expect(screen.getByRole("button", { name: "生成歌曲" })).toBeDisabled();
  });

  it("导入 .md/.txt 文件填充文本框", async () => {
    render(<InspirationForm onSubmit={vi.fn()} />);
    const input = screen.getByLabelText(/导入灵感文件/);
    const file = new File(["夏天傍晚的操场"], "灵感.md", { type: "text/markdown" });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() =>
      expect(screen.getByPlaceholderText(/写下你的灵感/)).toHaveValue("夏天傍晚的操场"),
    );
  });
});
