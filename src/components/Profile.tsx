import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, Check, ImagePlus, Loader2, UserRound, X } from "lucide-react";
import { compressImage } from "../lib/image";
import { useStore } from "../lib/store";
import type { Profile } from "../types";
import { Btn, Field, Input, Textarea, cn } from "./ui";

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "SB";
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function Avatar({ className }: { className?: string }) {
  const { state } = useStore();
  const profile = state.profile;
  const label = profile.panggilan || profile.nama || "Profil";

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-burnt-600 text-xs font-bold text-bone-50 ring-2 ring-ink-900",
        className ?? "h-9 w-9",
      )}
      aria-label={`Foto profil ${label}`}
    >
      {profile.foto ? (
        <img src={profile.foto} alt={label} className="h-full w-full object-cover" />
      ) : (
        <span>{initials(label)}</span>
      )}
    </span>
  );
}

export function ProfileFields({
  onSaved,
  hideActions,
}: {
  onSaved?: () => void;
  hideActions?: boolean;
}) {
  const { state, setProfile } = useStore();
  const [draft, setDraft] = useState<Profile>(state.profile);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setDraft(state.profile), [state.profile]);

  const update = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const onPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const foto = await compressImage(file);
      update("foto", foto);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Foto gagal diproses.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  };

  const save = () => {
    setProfile({
      ...draft,
      nama: draft.nama.trim() || "Sashi",
      panggilan: draft.panggilan.trim() || draft.nama.trim() || "Sashi",
      motto: draft.motto.trim(),
    });
    setSaved(true);
    onSaved?.();
  };

  return (
    <div className="space-y-4">
      <div className="scrap flex items-center gap-4 p-3.5">
        <div className="relative">
          <Avatar className="h-16 w-16 text-lg ring-copper-300/80" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn-zine absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-ink-900 text-bone-50 ring-2 ring-bone-50"
            aria-label="Ganti foto profil"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-editorial truncate text-sm font-bold text-ink-900">
            {draft.panggilan || draft.nama || "Nama belum diisi"}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            {draft.peran || "Peran belum diisi"} · {draft.kota || "Kota belum diisi"}
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={onPhoto}
            className="hidden"
            aria-label="Pilih foto profil"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="font-zine mt-2 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-burnt-700 hover:text-burgundy-700"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            {busy ? "Memproses foto…" : draft.foto ? "Ganti foto" : "Tambah foto"}
          </button>
          {draft.foto && (
            <button
              type="button"
              onClick={() => update("foto", undefined)}
              className="ml-3 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-600"
            >
              <X className="h-3 w-3" /> Hapus
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded border-2 border-ink-900 bg-burgundy-700/12 px-3 py-2 font-zine text-[10px] font-bold text-burgundy-700 shadow-[2px_2px_0_#241f1c]">
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama lengkap">
          <Input value={draft.nama} onChange={(e) => update("nama", e.target.value)} placeholder="Nama kamu" />
        </Field>
        <Field label="Panggilan">
          <Input
            value={draft.panggilan}
            onChange={(e) => update("panggilan", e.target.value)}
            placeholder="Misalnya Sashi"
          />
        </Field>
        <Field label="Peran / status">
          <Input
            value={draft.peran}
            onChange={(e) => update("peran", e.target.value)}
            placeholder="Mahasiswa, karyawan, dll."
          />
        </Field>
        <Field label="Kota">
          <Input value={draft.kota} onChange={(e) => update("kota", e.target.value)} placeholder="Kota domisili" />
        </Field>
      </div>

      <Field label="Motto pribadi">
        <Textarea
          value={draft.motto}
          onChange={(e) => update("motto", e.target.value)}
          placeholder="Satu kalimat yang bikin kamu konsisten."
          className="min-h-[68px]"
        />
      </Field>

      {!hideActions && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink-900 pt-3">
          <p className="font-zine text-[9px] uppercase leading-relaxed tracking-[0.06em] text-slate-500">
            Foto dikompresi dan disimpan di peramban ini saja. Tidak ada unggahan ke server.
          </p>
          <Btn variant="primary" size="sm" onClick={save}>
            {saved ? <Check className="h-3.5 w-3.5" /> : <UserRound className="h-3.5 w-3.5" />}
            {saved ? "Tersimpan" : "Simpan profil"}
          </Btn>
        </div>
      )}
    </div>
  );
}


