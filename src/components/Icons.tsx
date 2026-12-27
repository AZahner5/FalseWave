type IconProps = { className?: string };

export function SpotifyIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.16a.75.75 0 1 1-.33-1.46c4.56-1.04 8.48-.59 11.66 1.34a.75.75 0 0 1 .25 1.03Zm1.23-2.74a.9.9 0 0 1-1.24.3c-3.23-1.98-8.15-2.56-11.97-1.4a.9.9 0 1 1-.52-1.72c4.36-1.32 9.78-.68 13.43 1.56a.9.9 0 0 1 .3 1.26Zm.1-2.86c-3.87-2.3-10.26-2.51-13.96-1.39a1.05 1.05 0 1 1-.61-2.01c4.25-1.29 11.3-1.04 15.76 1.61a1.05 1.05 0 1 1-1.19 1.79Z"
      />
    </svg>
  );
}

export function AppleIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.4-.9-2.5-3.9ZM14.7 6.3c.6-.8 1.1-1.9.9-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-.9 2.9 1 .1 2-.5 2.7-1.3Z"
      />
    </svg>
  );
}

export function YoutubeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 5 12 5 12 5s-6 0-7.7.3A2.7 2.7 0 0 0 2.4 7.2 28 28 0 0 0 2 12a28 28 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9C6 19 12 19 12 19s6 0 7.7-.3a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.8ZM10 15.2V8.8L15.5 12 10 15.2Z"
      />
    </svg>
  );
}

export function SoundcloudIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M4.2 14.8c0 .9-.3 1.6-.8 1.6s-.8-.7-.8-1.6.3-1.6.8-1.6.8.7.8 1.6Zm1.7-2.3c.4 0 .7.8.7 2.3s-.3 2.3-.7 2.3-.7-.8-.7-2.3.3-2.3.7-2.3Zm1.8-1.4c.4 0 .8 1.1.8 3.1s-.4 3.1-.8 3.1-.8-1.1-.8-3.1.4-3.1.8-3.1Zm1.9-.8c.5 0 .9 1.3.9 3.7s-.4 3.7-.9 3.7-.9-1.3-.9-3.7.4-3.7.9-3.7Zm2-.6c.5 0 1 1.5 1 4.1s-.5 4.1-1 4.1-1-1.5-1-4.1.4-4.1 1-4.1Zm7.3 1.1a3.4 3.4 0 0 0-3.2-2.3c-.3 0-.6 0-.9.1A4.6 4.6 0 0 0 10.4 7c-.2 0-.3.1-.3.3v9.5c0 .2.1.3.3.3h8.1a2.9 2.9 0 0 0 .4-5.8Z"
      />
    </svg>
  );
}

export function LinkIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M10.6 13.4a1 1 0 0 1 0-1.4l2.1-2.1a3 3 0 0 1 4.2 4.2l-1.2 1.2a1 1 0 1 1-1.4-1.4l1.2-1.2a1 1 0 0 0-1.4-1.4l-2.1 2.1a1 1 0 0 1-1.4 0Zm2.8-2.8a1 1 0 0 1 0 1.4l-2.1 2.1a3 3 0 1 1-4.2-4.2l1.2-1.2a1 1 0 0 1 1.4 1.4L8.5 11a1 1 0 0 0 1.4 1.4l2.1-2.1a1 1 0 0 1 1.4 0Z"
      />
    </svg>
  );
}

export function InstagramIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H8Zm9.2 1.3a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM12 8.2A3.8 3.8 0 1 1 8.2 12 3.8 3.8 0 0 1 12 8.2Zm0 2A1.8 1.8 0 1 0 13.8 12 1.8 1.8 0 0 0 12 10.2Z"
      />
    </svg>
  );
}

export function TiktokIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M14.2 3h2.1c.2 1.7 1.2 3.2 2.7 4.1v2.2a6.4 6.4 0 0 1-2.7-.8v6.3A5.8 5.8 0 1 1 9.4 9.2v2.3a3.5 3.5 0 1 0 2.5 3.4V3Z"
      />
    </svg>
  );
}

export function FacebookIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1Z"
      />
    </svg>
  );
}

export function MailIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v.4l8 5 8-5V7H4Zm16 10V9.7l-7.4 4.6a1 1 0 0 1-1.2 0L4 9.7V17h16Z"
      />
    </svg>
  );
}
