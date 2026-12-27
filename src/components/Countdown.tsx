"use client";

import { useEffect, useState } from "react";

const TARGET = new Date("2027-01-15T00:00:00-08:00").getTime();

type Parts = { days: number; hours: number; minutes: number; seconds: number; done: boolean };

function partsFrom(now: number): Parts {
  const diff = TARGET - now;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  }
  const secondsTotal = Math.floor(diff / 1000);
  return {
    days: Math.floor(secondsTotal / 86400),
    hours: Math.floor((secondsTotal % 86400) / 3600),
    minutes: Math.floor((secondsTotal % 3600) / 60),
    seconds: secondsTotal % 60,
    done: false,
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function Countdown() {
  const [parts, setParts] = useState<Parts | null>(null);

  useEffect(() => {
    const tick = () => setParts(partsFrom(Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (parts?.done) {
    return <p className="countdown-done">Bright Little Earthquake is out now.</p>;
  }

  const units = [
    { label: "Days", value: parts ? String(parts.days) : "—" },
    { label: "Hours", value: parts ? pad(parts.hours) : "—" },
    { label: "Minutes", value: parts ? pad(parts.minutes) : "—" },
    { label: "Seconds", value: parts ? pad(parts.seconds) : "—" },
  ];

  return (
    <div className="countdown" role="timer" aria-live="polite" aria-label="Countdown to January 15, 2027">
      {units.map((unit) => (
        <div className="countdown-unit" key={unit.label}>
          <span className="countdown-value">{unit.value}</span>
          <span className="countdown-label">{unit.label}</span>
        </div>
      ))}
    </div>
  );
}
