"use client";

import { useEffect, useId, useRef, useState } from "react";
import { lyrics, type LyricId } from "@/lib/lyrics";

type Release = {
  id: string;
  title: string;
  kind: string;
  date: string;
  cover: string;
  lyricId?: LyricId;
  presave?: string;
};

const RELEASES: Release[] = [
  {
    id: "ble",
    title: "Bright Little Earthquake",
    kind: "Single",
    date: "Jan 15, 2027",
    cover: "/assets/bright-little-earthquake-single-cover-1024.jpg",
    lyricId: "bright-little-earthquake",
    presave: "https://distrokid.com/hyperfollow/falsewave/bright-little-earthquake",
  },
  {
    id: "stand-tall",
    title: "Stand Tall",
    kind: "Single",
    date: "Feb 5, 2027",
    cover: "/assets/stand-tall-single-cover-1024.jpg",
    lyricId: "stand-tall",
  },
  {
    id: "tide",
    title: "Tide Keeps Turning",
    kind: "Single",
    date: "Feb 26, 2027",
    cover: "/assets/tide-keeps-turning-single-cover-1024.jpg",
    lyricId: "tide-keeps-turning",
  },
  {
    id: "signal",
    title: "Cut the Signal",
    kind: "Single",
    date: "Mar 19, 2027",
    cover: "/assets/cut-the-signal-single-cover-1024.jpg",
    lyricId: "cut-the-signal",
  },
  {
    id: "album",
    title: "Silver Tide",
    kind: "Full 14-Track Album",
    date: "Apr 16, 2027",
    cover: "/assets/silver-tide-cover-3000.jpg",
  },
];

function LyricBody({ text }: { text: string }) {
  return (
    <div className="lyric-body">
      {text.split("\n").map((line, index) => {
        if (line.trim() === "") return <div className="lyric-gap" key={index} />;
        const cue = line.trim().startsWith("[") && line.trim().endsWith("]");
        return (
          <p className={cue ? "lyric-cue" : "lyric-line"} key={index}>
            {line}
          </p>
        );
      })}
    </div>
  );
}

export function LyricsExperience() {
  const [openId, setOpenId] = useState<LyricId | null>(null);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!openId) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      lastFocus.current?.focus();
    };
  }, [openId]);

  const active = openId ? lyrics[openId] : null;

  return (
    <>
      <div className="release-grid">
        {RELEASES.map((release) => (
          <article className={release.id === "album" ? "release-card album-card" : "release-card"} key={release.id}>
            <img src={release.cover} alt={`${release.title} cover art`} width={1024} height={1024} loading="lazy" />
            <div className="release-copy">
              <p className="release-kicker">
                {release.kind} · {release.date}
              </p>
              <h3>{release.title}</h3>
              <div className="release-actions">
                {release.presave ? (
                  <a className="btn btn-small" href={release.presave} target="_blank" rel="noreferrer">
                    Pre-Save
                  </a>
                ) : null}
                {release.lyricId ? (
                  <button className="btn btn-ghost btn-small" type="button" onClick={() => setOpenId(release.lyricId!)}>
                    Read Lyrics
                  </button>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>

      {active ? (
        <div className="modal-root" role="presentation">
          <button className="modal-backdrop" type="button" aria-label="Close lyrics" onClick={() => setOpenId(null)} />
          <div className="lyrics-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <div className="lyrics-modal-head">
              <div>
                <p className="release-kicker">Lyrics</p>
                <h2 id={titleId}>{active.title}</h2>
              </div>
              <button ref={closeRef} className="icon-close" type="button" onClick={() => setOpenId(null)}>
                Close
              </button>
            </div>
            <LyricBody text={active.text} />
          </div>
        </div>
      ) : null}
    </>
  );
}
