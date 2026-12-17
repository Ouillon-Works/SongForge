import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/SongForge/");
});
afterEach(() => vi.unstubAllGlobals());

it("shows the mission before the interactive lessons and saves a new draft", () => {
  const { unmount } = render(<App />);
  expect(screen.getByText("唱成自己的歌。")).toBeVisible();
  click("开始使用引导");
  expect(screen.getByText("播放示例")).toBeVisible();
  click("下一步：看指法");
  expect(screen.getByLabelText("吉他六线谱")).toBeVisible();
  expect(localStorage.getItem("songforge.studio.v1")).toBeNull();
  click("下一步：写歌词");
  expect(screen.getByText("生成弹唱谱")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("我的歌词"), {
    target: { value: "路灯亮了，天还没黑" },
  });
  click("流行 · 扫弦");
  click("上一步");
  click("下一步：写歌词");
  click("生成弹唱谱");
  expect(screen.getByDisplayValue("天还没黑")).toBeVisible();
  const studio = JSON.parse(localStorage.getItem("songforge.studio.v1")!);
  expect(studio.songs[0].pattern).toBe("strum");
  unmount();
  render(<App />);
  expect(screen.getByDisplayValue("天还没黑")).toBeVisible();
});

it("keeps existing edits when skipping or replaying the guide", () => {
  render(<App />);
  click("直接进入工作台");
  fireEvent.change(screen.getByLabelText("第 1 小节歌词"), {
    target: { value: "别覆盖这句" },
  });
  const before = localStorage.getItem("songforge.studio.v1");
  click("设置");
  click("我们的理念与使用引导");
  click("直接写歌");
  click("跳过引导");
  expect(screen.getByDisplayValue("别覆盖这句")).toBeVisible();
  expect(localStorage.getItem("songforge.studio.v1")).toBe(before);
});

it("allows returning visitors to follow a welcome link without losing the URL query", () => {
  localStorage.setItem("songforge.welcome.v1", "done");
  history.replaceState(null, "", "/SongForge/?intro=1#welcome");
  render(<App />);
  click("直接进入工作台");
  expect(location.hash).toBe("");
  expect(location.search).toBe("?intro=1");
  history.replaceState(null, "", "#welcome");
  fireEvent(window, new Event("hashchange"));
  expect(screen.getByText("开始使用引导")).toBeVisible();
});

it("does not interrupt the desktop edition", () => {
  vi.stubGlobal("__TAURI__", { core: { invoke: vi.fn() } });
  render(<App />);
  expect(screen.getByRole("heading", { name: "山风来信" })).toBeVisible();
});
