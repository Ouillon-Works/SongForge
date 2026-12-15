import type { Song } from "../types";

export function SongList({
  songs,
  onSelect,
}: {
  songs: Song[];
  onSelect: (song: Song) => void;
}) {
  if (songs.length === 0) return <p className="empty-songs">还没有歌曲，写下第一段灵感吧。</p>;
  return (
    <ul className="song-list">
      {songs.map((song) => (
        <li key={song.id}>
          <button onClick={() => onSelect(song)}>
            {song.title}（{song.music.key} · {song.music.bpm} BPM）
          </button>
        </li>
      ))}
    </ul>
  );
}
