"use client";
import { useCallback, useEffect, useMemo, useState } from "react";

type Ch = { id: number; name: string; url: string; logo: string | null; grp: string; active: boolean; healthy: boolean | null };

async function api(path: string, method = "GET", body?: unknown) {
  const r = await fetch(path, {
    method, headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
}

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [list, setList] = useState<Ch[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("semua");
  const [imp, setImp] = useState("");
  const [add, setAdd] = useState({ name: "", url: "", grp: "", logo: "" });

  const load = useCallback(async () => {
    const r = await api("/api/admin/channels");
    if (r.status === 401) return setAuthed(false);
    setList(r.data); setAuthed(true);
  }, []);
  useEffect(() => { load(); }, [load]);

  const patch = async (id: number, f: Partial<Ch>) => {
    const r = await api(`/api/admin/channels/${id}`, "PATCH", f);
    if (r.ok) setList(l => l.map(c => (c.id === id ? { ...c, ...r.data } : c)));
    else setMsg(r.data.error ?? "Gagal menyimpan");
  };
  const remove = async (c: Ch) => {
    if (!confirm(`Hapus "${c.name}"?`)) return;
    await api(`/api/admin/channels/${c.id}`, "DELETE");
    setList(l => l.filter(x => x.id !== c.id));
  };
  const test = async (ids: number[]) => {
    const r = await api("/api/admin/check", "POST", { ids });
    if (r.ok) setList(l => l.map(c => { const x = (r.data as { id: number; ok: boolean }[]).find(y => y.id === c.id); return x ? { ...c, healthy: x.ok } : c; }));
    else setMsg(r.data.error ?? "Gagal mengecek");
  };
  const testPending = async () => {
    const ids = list.filter(c => c.active && c.healthy === null).map(c => c.id);
    if (!ids.length) return setMsg("Semua channel aktif sudah dicek.");
    setBusy(true);
    for (let i = 0; i < ids.length; i += 30) {
      setMsg(`Mengecek ${Math.min(i + 30, ids.length)} dari ${ids.length}...`);
      await test(ids.slice(i, i + 30));
    }
    setMsg("Pengecekan selesai."); setBusy(false);
  };
  const doImport = async () => {
    if (!imp.trim()) return;
    setBusy(true); setMsg("Mengimpor...");
    const r = await api("/api/admin/import", "POST", /^https?:\/\//i.test(imp.trim()) ? { url: imp.trim() } : { text: imp });
    setBusy(false);
    if (r.ok) { setMsg(`Terbaca ${r.data.parsed}, baru ${r.data.inserted}, dilewati ${r.data.skipped} (sudah ada).`); setImp(""); load(); }
    else setMsg(r.data.error ?? "Impor gagal");
  };
  const doAdd = async () => {
    const r = await api("/api/admin/channels", "POST", add);
    if (r.ok) { setList(l => [...l, r.data]); setAdd({ name: "", url: "", grp: "", logo: "" }); setMsg("Channel ditambahkan."); }
    else setMsg(r.data.error ?? "Gagal menambah");
  };
  const login = async () => {
    const r = await api("/api/admin/login", "POST", { password: pw });
    if (r.ok) { setPw(""); setMsg(""); load(); } else setMsg(r.data.error ?? "Login gagal");
  };
  const logout = async () => { await api("/api/admin/logout", "POST"); setAuthed(false); setList([]); };

  const stats = useMemo(() => ({
    total: list.length, on: list.filter(c => c.active).length,
    dead: list.filter(c => c.healthy === false).length, pending: list.filter(c => c.healthy === null).length,
  }), [list]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter(c =>
      (!s || c.name.toLowerCase().includes(s) || c.grp.toLowerCase().includes(s)) &&
      (filter === "semua" || (filter === "mati" && c.healthy === false) || (filter === "belum" && c.healthy === null) || (filter === "nonaktif" && !c.active))
    ).slice(0, 200);
  }, [list, q, filter]);

  if (authed === null) return <div className="wrap"><p className="sub">Memuat...</p></div>;

  if (!authed) return (
    <div className="wrap login">
      <h1>Admin Ruang TV</h1>
      <p className="sub">Masuk untuk mengelola channel.</p>
      <div className="row">
        <input className="in grow" type="password" placeholder="Password" value={pw}
          onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === "Enter" && login()} />
        <button className="btn pri" onClick={login}>Masuk</button>
      </div>
      {msg && <p className="note">{msg}</p>}
    </div>
  );

  return (
    <div className="wrap">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Kelola channel</h1>
          <p className="sub">{stats.total} channel, {stats.on} aktif, {stats.dead} mati, {stats.pending} belum dicek</p>
        </div>
        <div className="row">
          <a className="btn" href="/" target="_blank">Buka penonton</a>
          <button className="btn" onClick={logout}>Keluar</button>
        </div>
      </div>
      {msg && <div className="box" role="status">{msg}</div>}

      <div className="box">
        <h2>Impor playlist M3U</h2>
        <div className="row">
          <input className="in grow" placeholder="https://contoh.com/list.m3u atau tempel isi M3U" value={imp} onChange={e => setImp(e.target.value)} />
          <button className="btn pri" disabled={busy || !imp.trim()} onClick={doImport}>Impor</button>
        </div>
        <p className="note">Channel dengan URL yang sudah ada akan dilewati. Pastikan sumber playlist boleh dipakai.</p>
      </div>

      <div className="box">
        <h2>Tambah channel</h2>
        <div className="row">
          <input className="in grow" placeholder="Nama" value={add.name} onChange={e => setAdd({ ...add, name: e.target.value })} />
          <input className="in grow" placeholder="URL stream (.m3u8)" value={add.url} onChange={e => setAdd({ ...add, url: e.target.value })} />
          <input className="in" placeholder="Grup" value={add.grp} onChange={e => setAdd({ ...add, grp: e.target.value })} />
          <input className="in" placeholder="URL logo (opsional)" value={add.logo} onChange={e => setAdd({ ...add, logo: e.target.value })} />
          <button className="btn pri" disabled={!add.name || !add.url} onClick={doAdd}>Tambah</button>
        </div>
      </div>

      <div className="box">
        <div className="row" style={{ marginBottom: 12 }}>
          <input className="in grow" placeholder="Cari nama atau grup" value={q} onChange={e => setQ(e.target.value)} />
          <select className="in" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="semua">Semua</option><option value="mati">Mati</option>
            <option value="belum">Belum dicek</option><option value="nonaktif">Nonaktif</option>
          </select>
          <button className="btn" disabled={busy} onClick={testPending}>Cek yang belum dicek</button>
        </div>
        <div className="scroll">
          <table>
            <thead><tr><th>Status</th><th>Nama</th><th>Grup</th><th>Aktif</th><th></th></tr></thead>
            <tbody>
              {rows.map(c => (
                <tr key={c.id}>
                  <td><span className={"dot " + (c.healthy === true ? "ok" : c.healthy === false ? "no" : "")} />{c.healthy === true ? "Hidup" : c.healthy === false ? "Mati" : "Belum dicek"}</td>
                  <td><input className="in" defaultValue={c.name} title={c.url} onBlur={e => e.target.value !== c.name && patch(c.id, { name: e.target.value })} /></td>
                  <td><input className="in" defaultValue={c.grp} onBlur={e => e.target.value !== c.grp && patch(c.id, { grp: e.target.value })} /></td>
                  <td><input type="checkbox" checked={c.active} onChange={e => patch(c.id, { active: e.target.checked })} aria-label={`Aktifkan ${c.name}`} /></td>
                  <td className="row" style={{ flexWrap: "nowrap" }}>
                    <button className="btn" onClick={() => test([c.id])}>Tes</button>
                    <button className="btn bad" onClick={() => remove(c)}>Hapus</button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={5} className="note">Tidak ada channel yang cocok.</td></tr>}
            </tbody>
          </table>
        </div>
        {list.length > 200 && <p className="note">Menampilkan 200 pertama. Gunakan pencarian atau filter untuk mempersempit.</p>}
      </div>
    </div>
  );
}
