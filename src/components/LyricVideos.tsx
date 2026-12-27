"use client";

import { useEffect, useId, useRef, useState } from "react";
import { embedSrc, lyricVideos, videoByTitle, type LyricVideo } from "@/lib/videos";

function VideoModal({
  video,
  onClose,
}: {
  video: LyricVideo;
  onClose: () => void;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      lastFocus.current?.focus();
    };
  }, [onClose]);

  return (
    <div className="modal-root" role="presentation">
      <button className="modal-backdrop" type="button" aria-label="Close lyric video" onClick={onClose} />
      <div className="video-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="lyrics-modal-head">
          <div>
            <p className="release-kicker">Lyric video</p>
            <h2 id={titleId}>{video.title}</h2>
          </div>
          <button ref={closeRef} className="icon-close" type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="video-frame">
          <iframe
            title={`${video.title} official lyric video`}
            src={embedSrc(video.id)}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
        <a className="btn btn-ghost btn-small video-youtube-link" href={video.url} target="_blank" rel="noreferrer">
          Watch on YouTube
        </a>
      </div>
    </div>
  );
}

export function LyricVideos() {
  const [selected, setSelected] = useState(lyricVideos[0]);

  return (
    <div className="watch-grid">
      <div className="watch-player">
        <div className="video-frame">
          <iframe
            key={selected.id}
            title={`${selected.title} official lyric video`}
            src={embedSrc(selected.id)}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
          />
        </div>
        <div className="watch-now">
          <div>
            <p className="release-kicker">{selected.group}</p>
            <h3>{selected.title}</h3>
          </div>
          <a className="btn btn-ghost btn-small" href={selected.url} target="_blank" rel="noreferrer">
            Watch on YouTube
          </a>
        </div>
      </div>
      <ol className="video-playlist" aria-label="Lyric video playlist">
        {lyricVideos.map((video, index) => {
          const active = video.id === selected.id;
          return (
            <li key={video.id}>
              <button
                className={active ? "playlist-item is-active" : "playlist-item"}
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => setSelected(video)}
              >
                <span className="catalog-num">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <span className="playlist-title">{video.title}</span>
                  <span className="playlist-group">{video.group}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function CatalogWatchButton({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const video = videoByTitle(title);
  if (!video) return null;

  return (
    <>
      <button className="catalog-watch" type="button" onClick={() => setOpen(true)}>
        Watch Lyric Video
      </button>
      {open ? <VideoModal video={video} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
