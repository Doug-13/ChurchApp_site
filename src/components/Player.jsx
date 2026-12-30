import { useEffect, useRef } from "react";
import { mdiMusicNote, mdiSkipNext, mdiSkipPrevious, mdiVolumeHigh } from "@mdi/js";
import { songVideo, thumb } from "../lib/music";
import { Icon, IconButton } from "./ui";
import { tr } from "../lib/i18n";

const YT = "https://www.youtube.com";

// Toca os vídeos do YouTube do repertório em sequência, como o "Cante com a gente" do app.
export default function Player({ songs, currentId, onChange }) {
  const frame = useRef(null);
  const list = songs.filter((s) => s.status !== "REMOVED" && songVideo(s));
  const i = list.findIndex((s) => s.id === currentId);
  const song = list[i];
  const next = list[i + 1];
  const nextId = next?.id;

  useEffect(() => {
    // O player avisa por mensagem quando o vídeo termina (estado 0).
    const onMessage = (e) => {
      if (e.origin !== YT || e.source !== frame.current?.contentWindow) return;
      try {
        const m = JSON.parse(e.data);
        const ended = (m.event === "onStateChange" && m.info === 0) || (m.event === "infoDelivery" && m.info?.playerState === 0);
        if (ended && nextId) onChange(nextId);
      } catch { /* mensagem de outro formato */ }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [nextId, onChange]);

  if (!song) return null;
  const listen = () => {
    const send = (m) => frame.current?.contentWindow?.postMessage(JSON.stringify(m), YT);
    send({ event: "listening", id: 1, channel: "widget" });
    send({ event: "command", func: "addEventListener", args: ["onStateChange"], id: 1, channel: "widget" });
  };
  return (
    <section className="card player" aria-label={tr("Player")}>
      <iframe key={song.id} ref={frame} title={song.title} onLoad={listen} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin"
        src={`${YT}/embed/${songVideo(song)}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`} />
      <div className="now">
        <div className="grow"><div className="small strong playing">{tr("TOCANDO, {0} de {1}", i + 1, list.length)}</div><div className="strong truncate">{song.title}</div></div>
        <IconButton icon={mdiSkipPrevious} label={tr("Música anterior")} disabled={i === 0} onClick={() => onChange(list[i - 1].id)} />
        <IconButton icon={mdiSkipNext} label={tr("Próxima música")} disabled={!next} onClick={() => onChange(next.id)} />
      </div>
      <ul className="list">
        {list.map((s) => (
          <li key={s.id} className={s.id === song.id ? "current" : ""}><Cover song={s} /><button type="button" className="link-cell grow truncate" aria-current={s.id === song.id} onClick={() => onChange(s.id)}>{s.title}</button>{s.id === song.id && <Icon path={mdiVolumeHigh} />}</li>
        ))}
      </ul>
    </section>
  );
}

export function Cover({ song }) {
  const id = songVideo(song);
  return <span className="song-cover">{id ? <img src={thumb(id)} alt="" loading="lazy" onError={(e) => { e.target.style.display = "none"; }} /> : <Icon path={mdiMusicNote} />}</span>;
}
