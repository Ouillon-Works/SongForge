import { it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("songforge.welcome.v1", "done");
});
it("opens a real example, edits a measure, shows the matching TAB, saves and restores", () => {
  const { unmount } = render(<App />);
  expect(screen.getByRole("heading", { name: "山风来信" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("第 1 小节歌词"), {
    target: { value: "我的第一行" },
  });
  fireEvent.click(screen.getByRole("button", { name: "六线谱" }));
  expect(screen.getAllByLabelText("吉他六线谱")).toHaveLength(16);
  unmount();
  render(<App />);
  expect(screen.getByDisplayValue("我的第一行")).toBeInTheDocument();
});
it("creates from text without a key and keeps edits across project switches", () => {
  render(<App />);
  fireEvent.click(screen.getByText("新建作品"));
  fireEvent.change(screen.getByLabelText("灵感原文"), {
    target: { value: "跨过河岸，船开了" },
  });
  fireEvent.click(screen.getByText("生成弹唱谱"));
  expect(screen.getByDisplayValue("船开了")).toBeInTheDocument();
  fireEvent.click(screen.getByText("蓝色末班车"));
  expect(screen.getByDisplayValue("站台剩一把蓝伞")).toBeInTheDocument();
});
