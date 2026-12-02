import { MapPin, ShieldCheck, UserRound } from "lucide-react";
import { Avatar, ProfileFields } from "../components/Profile";
import { Badge, Card, SectionHeader } from "../components/ui";
import { useStore } from "../lib/store";

export function ProfilePage() {
  const { state } = useStore();
  const profile = state.profile;
  const nama = profile.panggilan || profile.nama || "Sashi";

  return (
    <div className="page-enter mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-zine text-[10px] font-bold uppercase tracking-[0.18em] text-burnt-700">
            Profil
          </p>
          <h2 className="font-editorial mt-1 text-2xl font-bold tracking-tight text-ink-900">
            Data diri & foto profil
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Identitas ini hanya tampil di perangkatmu dan bisa diubah kapan saja.
          </p>
        </div>
        <Badge tone="emerald">
          <ShieldCheck className="h-3 w-3" /> Tersimpan lokal
        </Badge>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-4 border-b-2 border-ink-900 bg-bone-100 px-4 py-5 sm:flex-row sm:items-center sm:px-5">
          <Avatar className="h-16 w-16 text-lg ring-ink-900" />
          <div className="min-w-0 flex-1">
            <p className="font-editorial truncate text-lg font-bold text-ink-900">{nama}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <UserRound className="h-3.5 w-3.5" />
                {profile.peran || "Peran belum diisi"}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {profile.kota || "Kota belum diisi"}
              </span>
            </p>
            {profile.motto && (
              <p className="font-editorial mt-2 text-xs italic text-slate-600">
                “{profile.motto}”
              </p>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <SectionHeader
            icon={UserRound}
            title="Ubah data diri"
            desc="Perubahan baru tersimpan setelah tombol Simpan profil ditekan."
          />
          <div className="mt-4">
            <ProfileFields />
          </div>
        </div>
      </Card>
    </div>
  );
}
