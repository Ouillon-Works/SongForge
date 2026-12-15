import { useState, type ChangeEvent } from "react";

function handleFile(setText: (t: string) => void) {
  return (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ""));
    reader.readAsText(file);
    e.target.value = "";
  };
}

export function InspirationForm({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (trimmed) {
          onSubmit(trimmed);
          setText("");
        }
      }}
    >
      <label>
        导入灵感文件（.md/.txt）
        <input type="file" accept=".md,.markdown,.txt" onChange={handleFile(setText)} />
      </label>
      <textarea
        aria-label="灵感内容"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="写下你的灵感：一段心情、一个画面、几句词……"
        rows={6}
      />
      <button type="submit" disabled={!text.trim()}>
        生成歌曲
      </button>
    </form>
  );
}
