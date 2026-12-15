import type { Song } from "../types";
interface ResponseBody {
  status: number;
  data: unknown;
}
declare global {
  interface Window {
    __TAURI__?: {
      core: {
        invoke: (
          name: string,
          params: Record<string, string>,
        ) => Promise<ResponseBody>;
      };
    };
  }
}
export class QuotaError extends Error {
  constructor() {
    super("DeepSeek 余额不足，请前往 platform.deepseek.com 充值");
    this.name = "QuotaError";
  }
}
async function request<T>(path: string, key: string, text = ""): Promise<T> {
  let result: ResponseBody;
  if (window.__TAURI__) {
    result = await window.__TAURI__.core.invoke("engine_request", {
      path,
      key,
      text,
    });
  } else {
    if (!import.meta.env.DEV || key) throw Error("请在桌面版使用个人密钥。");
    const resp = await fetch(
      `/api${path}`,
      text
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
          }
        : {},
    );
    result = { status: resp.status, data: await resp.json() };
  }
  if (result.status === 402) throw new QuotaError();
  if (result.status === 401) throw Error("请在设置中检查 DeepSeek 密钥。");
  if (result.status >= 400)
    throw Error(`创作服务暂时不可用（${result.status}），原文已保留。`);
  return result.data as T;
}
export const generateSong = (text: string, key = "") =>
  request<Song>("/songs/generate", key, text);
export const listSongs = () => request<Song[]>("/songs", "");
export const getQuota = (key = "") =>
  request<{ balance: number }>("/quota", key);
