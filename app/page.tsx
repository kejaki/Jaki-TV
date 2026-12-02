"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";

type Ch = { id: number; name: string; url: string; logo: string | null; grp: string };
const ALL = "Semua";

export default function Viewer() {
  const [chs, setChs] = useState<Ch[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [grp, setGrp] = useState(ALL);
  const [q, setQ] = useState("");
  const [cur, setCur] = useState<Ch | null>(null);
  const [panel, setPanel] = useState(true);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const hls = useRef<Hls | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Ambil daftar channel
  useEffect(() => {
    fetch("/api/channels").then(r => r.json()).then((d: Ch[]) => {
      setChs(Array.isArray(d) ? d : []);
      setLoaded(true);
      try {
        const last = Number(localStorage.getItem("last"));
        const c = d.find(x => x.id === last);
        if (c) { setCur(c); setPanel(false); }
      } catch {}
    }).catch(() => setLoaded(true));
  }, []);

  const groups = useMemo(() => [ALL, ...Array.from(new Set(chs.map(c => c.grp)))], [chs]);
  const inGroup = useMemo(() => chs.filter(c => grp === ALL || c.grp === grp), [chs, grp]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? inGroup.filter(c => c.name.toLowerCase().includes(s)) : inGroup;
  }, [inGroup, q]);

  const play = useCallback((c: Ch) => {
    setCur(c); setErr("");
    try { localStorage.setItem("last", String(c.id)); } catch {}
  }, []);

  // Putar stream
  useEffect(() => {
    const v = video.current;
    if (!v || !cur) return;
    hls.current?.destroy(); hls.current = null;
    const url = cur.url;
    if (location.protocol === "https:" && url.startsWith("http:")) {
      setErr("Stream ini memakai http, jadi diblokir browser di situs https. Gunakan sumber https."); return;
    }
    if (Hls.isSupported() && /\.m3u8/i.test(url)) {
      const h = new Hls(); hls.current = h;
      h.loadSource(url); h.attachMedia(v);
      h.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {}));
      h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) setErr("Channel ini tidak bisa diputar sekarang. Coba channel lain."); });
    } else {
      v.src = url; v.play().catch(() => {});
    }
    return () => { hls.current?.destroy(); hls.current = null; };
  }, [cur]);

  // Nama channel muncul sebentar saat ganti channel
  useEffect(() => {
    if (!cur || panel) return;
    setToast(cur.name);
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [cur, panel]);

  // Fokus ke channel yang sedang diputar saat panel dibuka
  useEffect(() => {
    if (!panel) return;
    const el = listRef.current?.querySelector<HTMLButtonElement>(cur ? `[data-id="${cur.id}"]` : "button[data-ch]");
    el?.focus();
  }, [panel, cur, loaded]);

  // Navigasi remote TV
  useEffect(() => {
    const step = (list: Ch[], d: number) => {
      if (!list.length) return;
      const i = list.findIndex(c => c.id === cur?.id);
      play(list[(i + d + list.length) % list.length]);
    };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      const back = ["Escape", "Backspace", "BrowserBack", "GoBack"].includes(k) || e.keyCode === 10009 || e.keyCode === 461;
      if ((e.target as HTMLElement).tagName === "INPUT") {
        if (k === "ArrowDown") { e.preventDefault(); listRef.current?.querySelector<HTMLButtonElement>("button[data-ch]")?.focus(); }
        else if (back && k === "Escape") (e.target as HTMLElement).blur();
        return;
      }
      if (panel) {
        const btns = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-ch]") ?? []);
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        if (k === "ArrowDown" || k === "ArrowUp") {
          e.preventDefault();
          const n = btns[Math.min(Math.max(i + (k === "ArrowDown" ? 1 : -1), 0), btns.length - 1)];
          n?.focus(); n?.scrollIntoView({ block: "nearest" });
        } else if (k === "ArrowRight" || k === "ArrowLeft") {
          if (document.activeElement?.tagName === "BUTTON" && (document.activeElement as HTMLElement).dataset.ch === undefined) return;
          e.preventDefault();
          const gi = groups.indexOf(grp);
          setGrp(groups[(gi + (k === "ArrowRight" ? 1 : -1) + groups.length) % groups.length]);
        } else if (back && cur) { e.preventDefault(); setPanel(false); }
      } else {
        if (k === "ArrowUp" || k === "PageUp" || k === "ChannelUp") { e.preventDefault(); step(inGroup, -1); }
        else if (k === "ArrowDown" || k === "PageDown" || k === "ChannelDown") { e.preventDefault(); step(inGroup, 1); }
        else if (k === "Enter" || k === " ") {
          e.preventDefault();
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else document.documentElement.requestFullscreen?.().catch(() => {});
        } else if (k === "ArrowLeft" || k === "ArrowRight" || back || k === "m") { e.preventDefault(); setPanel(true); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, cur, groups, grp, inGroup, play]);

  return (
    <main className="stage" onClick={() => cur && !panel && setPanel(true)}>
      <video ref={video} autoPlay playsInline />
      {err && <div className="msg"><p>{err}</p></div>}
      {toast && !panel && <div className="toast">{toast}</div>}

      {panel && (
        <aside className="panel" onClick={e => e.stopPropagation()}>
          <h1>Jaki TV</h1>
          <input className="search" placeholder="Cari channel" value={q} onChange={e => setQ(e.target.value)} aria-label="Cari channel" />
          <div className="chips">
            {groups.map(g => (
              <button key={g} className={"chip" + (g === grp ? " on" : "")} onClick={() => setGrp(g)} tabIndex={-1}>{g}</button>
            ))}
          </div>
          <div className="list" ref={listRef}>
            {!loaded && <p className="empty">Memuat channel...</p>}
            {loaded && !shown.length && (
              <p className="empty">{chs.length ? "Tidak ada channel yang cocok." : "Belum ada channel. Tambahkan lewat halaman /admin."}</p>
            )}
            {shown.map(c => (
              <button key={c.id} data-ch data-id={c.id} className={"ch" + (c.id === cur?.id ? " now" : "")}
                onClick={() => { play(c); setPanel(false); }}>
                {c.logo ? <img src={c.logo} alt="" loading="lazy" onError={e => (e.currentTarget.style.visibility = "hidden")} />
                        : <span className="ph">{c.name.slice(0, 1)}</span>}
                <span className="t">{c.name}</span>
              </button>
            ))}
          </div>
          <p className="hint">OK untuk menonton. Saat menonton: atas/bawah ganti channel, OK layar penuh, kiri membuka daftar.</p>
        </aside>
      )}
    </main>
  );
}
