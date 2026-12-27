import { Countdown } from "@/components/Countdown";
import {
  AppleIcon,
  FacebookIcon,
  InstagramIcon,
  LinkIcon,
  MailIcon,
  SoundcloudIcon,
  SpotifyIcon,
  TiktokIcon,
  YoutubeIcon,
} from "@/components/Icons";
import { CatalogWatchButton, LyricVideos } from "@/components/LyricVideos";
import { LyricsExperience } from "@/components/LyricsExperience";
import { MailingList } from "@/components/MailingList";
import { SiteHeader } from "@/components/SiteHeader";

const CATALOG = [
  "Monsters",
  "Snowfall",
  "White Dark",
  "Shades of Blue",
  "Second Degree",
  "Morning",
  "Thin Fault",
  "Venom",
  "Changing",
  "Slip Away",
];

const PLATFORMS = [
  { href: "https://open.spotify.com/artist/2wccQDOFAFGSd2XQJvKbTF", label: "Spotify", icon: SpotifyIcon },
  { href: "https://music.apple.com/us/artist/falsewave/1868537594", label: "Apple Music", icon: AppleIcon },
  { href: "https://www.youtube.com/@FalseWave", label: "YouTube", icon: YoutubeIcon },
  { href: "https://soundcloud.com/falsewave", label: "SoundCloud", icon: SoundcloudIcon },
  { href: "https://hyperfollow.com/falsewave", label: "All Links", icon: LinkIcon },
];

export default function HomePage() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <section className="hero" id="top">
          <div className="hero-backdrop" aria-hidden="true">
            <img src="/assets/silver-tide-hero.jpg" alt="" />
          </div>
          <div className="hero-shade" />
          <div className="hero-inner">
            <img
              className="hero-logo"
              src="/assets/falsewave-logo-transparent.png"
              alt="FALSEWAVE"
              width={1337}
              height={275}
            />
            <p className="eyebrow">New single · January 15, 2027</p>
            <h1>Bright Little Earthquake</h1>
            <p className="hero-lead">
              The first single from <span>Silver Tide</span>, the full-length album arriving April 16, 2027.
            </p>
            <Countdown />
            <div className="hero-actions">
              <a
                className="btn"
                href="https://distrokid.com/hyperfollow/falsewave/bright-little-earthquake"
                target="_blank"
                rel="noreferrer"
              >
                Pre-Save Bright Little Earthquake
              </a>
              <a className="btn btn-ghost" href="https://hyperfollow.com/falsewave" target="_blank" rel="noreferrer">
                Stream Catalog
              </a>
            </div>
          </div>
        </section>

        <section className="section" id="listen">
          <div className="section-head">
            <p className="eyebrow">Listen</p>
            <h2>Streaming</h2>
            <p>Current releases are up on the major platforms. The catalog link collects them in one place.</p>
          </div>
          <figure className="banner-frame">
            <img
              src="/assets/soundcloud-banner-2480x520.jpg"
              alt="Silver Tide artwork"
              width={2480}
              height={520}
            />
          </figure>
          <div className="listen-grid">
            <div className="player-card">
              <iframe
                title="FALSEWAVE on Spotify"
                src="https://open.spotify.com/embed/artist/2wccQDOFAFGSd2XQJvKbTF?utm_source=generator&theme=0"
                width="100%"
                height="352"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            </div>
            <div className="platform-panel">
              <p className="panel-label">Find FALSEWAVE</p>
              <ul className="platform-list">
                {PLATFORMS.map((platform) => {
                  const Icon = platform.icon;
                  return (
                    <li key={platform.href}>
                      <a href={platform.href} target="_blank" rel="noreferrer">
                        <Icon className="platform-icon" />
                        <span>{platform.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        <section className="section section-alt" id="watch">
          <div className="section-head">
            <p className="eyebrow">Watch</p>
            <h2>Lyric videos</h2>
            <p>Official lyric videos for the ten released tracks. Pick a song, or open it on YouTube.</p>
          </div>
          <LyricVideos />
        </section>

        <section className="section" id="silver-tide">
          <div className="section-head">
            <p className="eyebrow">Silver Tide</p>
            <h2>Release schedule</h2>
            <p>Four singles lead into the 14-track album. Open a single to read its lyrics.</p>
          </div>
          <LyricsExperience />
        </section>

        <section className="section section-alt" id="catalog">
          <div className="section-head">
            <p className="eyebrow">Slip Away era</p>
            <h2>Released catalog</h2>
            <p>Ten tracks already out. Watch the lyric videos, or stream the set on Spotify and SoundCloud.</p>
          </div>
          <ol className="catalog-list">
            {CATALOG.map((track, index) => (
              <li key={track}>
                <span className="catalog-num">{String(index + 1).padStart(2, "0")}</span>
                <span className="catalog-title">{track}</span>
                <span className="catalog-links">
                  <CatalogWatchButton title={track} />
                  <a href="https://open.spotify.com/artist/2wccQDOFAFGSd2XQJvKbTF" target="_blank" rel="noreferrer">
                    Spotify
                  </a>
                  <a href="https://soundcloud.com/falsewave/sets/slip-away" target="_blank" rel="noreferrer">
                    SoundCloud
                  </a>
                  {track === "Shades of Blue" ? (
                    <a href="https://distrokid.com/hyperfollow/falsewave/shades-of-blue" target="_blank" rel="noreferrer">
                      HyperFollow
                    </a>
                  ) : null}
                  {track === "White Dark" ? (
                    <a href="https://distrokid.com/hyperfollow/falsewave/white-dark" target="_blank" rel="noreferrer">
                      HyperFollow
                    </a>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="section" id="about">
          <div className="about-grid">
            <div>
              <p className="eyebrow">About</p>
              <h2>FALSEWAVE</h2>
              <p className="about-bio">
                FALSEWAVE is a heavy rock / post-hardcore project out of Redlands, CA — original lyrics &amp; guitar,
                built out in suno. New single &quot;Bright Little Earthquake&quot; arrives January 15, 2027, leading into
                the full-length album &quot;Silver Tide&quot; this spring.
              </p>
              <p className="credit-line">original lyrics &amp; guitar, built out in suno</p>
            </div>
            <figure className="about-art">
              <img
                src="/assets/silver-tide-cover.jpg"
                alt="Silver Tide album cover"
                width={1600}
                height={1600}
                loading="lazy"
              />
            </figure>
          </div>
        </section>

        <section className="section section-alt" id="updates">
          <div className="updates-panel">
            <div>
              <p className="eyebrow">Updates</p>
              <h2>Release list</h2>
              <p>Leave an email for notes when a new FALSEWAVE release is out. No account required.</p>
            </div>
            <MailingList />
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <img src="/assets/falsewave-logo-transparent.png" alt="FALSEWAVE" width={1337} height={275} />
          <p className="credit-line">original lyrics &amp; guitar, built out in suno</p>
          <ul className="footer-links">
            <li>
              <a href="https://www.instagram.com/falsewavemusic/" target="_blank" rel="noreferrer">
                <InstagramIcon className="platform-icon" />
                Instagram
              </a>
            </li>
            <li>
              <a href="https://www.tiktok.com/@falsewavemusic" target="_blank" rel="noreferrer">
                <TiktokIcon className="platform-icon" />
                TikTok
              </a>
            </li>
            <li>
              <a href="https://www.youtube.com/@FalseWave" target="_blank" rel="noreferrer">
                <YoutubeIcon className="platform-icon" />
                YouTube
              </a>
            </li>
            <li>
              <a href="https://www.facebook.com/profile.php?id=61563225787760" target="_blank" rel="noreferrer">
                <FacebookIcon className="platform-icon" />
                Facebook
              </a>
            </li>
            <li>
              <a href="https://soundcloud.com/falsewave" target="_blank" rel="noreferrer">
                <SoundcloudIcon className="platform-icon" />
                SoundCloud
              </a>
            </li>
            <li>
              <a href="https://hyperfollow.com/falsewave" target="_blank" rel="noreferrer">
                <LinkIcon className="platform-icon" />
                HyperFollow
              </a>
            </li>
            <li>
              <a href="mailto:falsewavemusic@gmail.com">
                <MailIcon className="platform-icon" />
                Contact
              </a>
            </li>
          </ul>
          <p className="footer-place">Redlands, CA</p>
        </div>
      </footer>
    </>
  );
}
