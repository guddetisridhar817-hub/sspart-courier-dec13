import React, {useEffect, useState} from 'react';
import {BRAND_LOGO_URL} from '../constants';

export interface CaptainProfileData {
  captainId?: string;
  name?: string;
  address?: string;
  phone?: string;
  vehicleType?: string; // ఉదా: Bike / Auto Trolley / Big Truck / Technician
  vehicleNumber?: string;
  photoUrl?: string;
  approvalStatus?: string;
}

interface CaptainProfileCardProps {
  profile: CaptainProfileData;
  onSaveProfile?: (updated: CaptainProfileData) => Promise<void> | void;
  defaultOpen?: boolean;
}

export const CaptainProfileCard: React.FC<CaptainProfileCardProps> = ({
  profile,
  onSaveProfile,
  defaultOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [imgError, setImgError] = useState(false);
  const [draft, setDraft] = useState<CaptainProfileData>({
    name: profile.name || '',
    address: profile.address || '',
    phone: profile.phone || '9491954341',
    vehicleType: profile.vehicleType || '',
    vehicleNumber: profile.vehicleNumber || '',
  });

  useEffect(() => {
    setImgError(false);
  }, [profile.photoUrl]);

  useEffect(() => {
    if (!editing) {
      setDraft({
        name: profile.name || '',
        address: profile.address || '',
        phone: profile.phone || '9491954341',
        vehicleType: profile.vehicleType || '',
        vehicleNumber: profile.vehicleNumber || '',
      });
    }
  }, [profile.name, profile.address, profile.phone, profile.vehicleType, profile.vehicleNumber, editing]);

  const displayName = profile.name?.trim() || 'Driver';
  const displayAddress = profile.address?.trim() || 'Hyderabad';
  const displayPhone = profile.phone?.trim() || '9491954341';
  const displayVehicleType = profile.vehicleType?.trim() || 'Not set';
  const displayVehicleNumber = profile.vehicleNumber?.trim() || '';

  const handleSave = async () => {
    setErrorMsg('');
    const trimmedName = (draft.name || '').trim();
    const cleanedPhone = (draft.phone || '').replace(/\D/g, '');
    if (!trimmedName) {
      setErrorMsg('దయచేసి డ్రైవర్ పేరు నమోదు చేయండి.');
      return;
    }
    if (cleanedPhone.length < 10 || cleanedPhone.length > 15) {
      setErrorMsg('సరైన 10 అంకెల ఫోన్ నంబర్ నమోదు చేయండి.');
      return;
    }
    if (!onSaveProfile) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        ...profile,
        ...draft,
        name: trimmedName,
        phone: cleanedPhone,
        address: (draft.address || '').trim(),
        vehicleType: (draft.vehicleType || '').trim(),
        vehicleNumber: (draft.vehicleNumber || '').trim().toUpperCase(),
      });
      setEditing(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'ప్రొఫైల్ సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-clip rounded-2xl border border-amber-400/30 bg-[#17211c] p-4 text-white shadow-lg box-border">
      {/* Profile Toggle Header */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
        >
          {imgError ? (
            <div className="h-12 w-12 shrink-0 rounded-full border-2 border-emerald-400 bg-white text-[#0d5c2d] font-bold text-base flex items-center justify-center">
              {displayName.charAt(0).toUpperCase() || 'D'}
            </div>
          ) : (
            <img
              src={profile.photoUrl || BRAND_LOGO_URL}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`h-12 w-12 shrink-0 rounded-full border-2 border-emerald-400 ${
                profile.photoUrl ? 'object-cover bg-white' : 'object-contain bg-[#fff200] p-0.5'
              }`}
            />
          )}
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wide text-amber-300">
              Driver Profile
            </div>
            <div className="truncate text-base font-bold text-white leading-snug">
              {displayName}
            </div>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {isOpen && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setDraft({
                  name: profile.name || '',
                  address: profile.address || '',
                  phone: profile.phone || '9491954341',
                  vehicleType: profile.vehicleType || '',
                  vehicleNumber: profile.vehicleNumber || '',
                });
                setEditing((prev) => !prev);
              }}
              className="rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-sm font-semibold text-amber-200 cursor-pointer"
            >
              {editing ? 'Cancel' : 'Edit'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-white cursor-pointer"
          >
            {isOpen ? 'Hide' : 'Profile'}
          </button>
        </div>
      </div>

      {/* Profile Details / Edit Form */}
      {isOpen && (
        <div className="mt-3 border-t border-white/10 pt-3 min-w-0">
          {!editing ? (
            <div className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2 min-w-0">
              <div className="rounded-xl bg-white/5 px-3 py-2.5 min-w-0">
                <div className="text-sm font-medium text-white/70">డ్రైవర్ పేరు (Name)</div>
                <div className="text-base font-bold text-white break-words">{displayName}</div>
              </div>
              <div className="rounded-xl bg-white/5 px-3 py-2.5 min-w-0">
                <div className="text-sm font-medium text-white/70">ఫోన్ నంబర్ (Phone)</div>
                <div className="text-base font-bold text-white break-words font-mono tabular-nums">
                  {displayPhone}
                </div>
              </div>
              <div className="rounded-xl bg-white/5 px-3 py-2.5 min-w-0">
                <div className="text-sm font-medium text-white/70">అడ్రస్ (Address)</div>
                <div className="text-base font-bold text-white break-words">{displayAddress}</div>
              </div>
              <div className="rounded-xl bg-white/5 px-3 py-2.5 min-w-0">
                <div className="text-sm font-medium text-white/70">వెహికల్ టైపు (Vehicle Type)</div>
                <div className="text-base font-bold text-emerald-300 break-words">
                  {displayVehicleType}
                  {displayVehicleNumber ? ` · ${displayVehicleNumber}` : ''}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-sm min-w-0">
              <label className="block space-y-1">
                <span className="text-sm font-medium text-white/80">డ్రైవర్ పేరు</span>
                <input
                  type="text"
                  maxLength={100}
                  value={draft.name || ''}
                  onChange={(e) => setDraft({...draft, name: e.target.value})}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-base font-semibold text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-white/80">అడ్రస్</span>
                <input
                  type="text"
                  maxLength={400}
                  value={draft.address || ''}
                  onChange={(e) => setDraft({...draft, address: e.target.value})}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-base font-semibold text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-white/80">ఫోన్ నంబర్</span>
                <input
                  type="tel"
                  maxLength={15}
                  value={draft.phone || ''}
                  onChange={(e) => setDraft({...draft, phone: e.target.value})}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-base font-semibold text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-white/80">వెహికల్ టైపు</span>
                <input
                  type="text"
                  maxLength={100}
                  placeholder="Bike / Auto Trolley / Big Truck"
                  value={draft.vehicleType || ''}
                  onChange={(e) => setDraft({...draft, vehicleType: e.target.value})}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-base font-semibold text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-white/80">వాహన నంబర్ (Vehicle No.)</span>
                <input
                  type="text"
                  maxLength={30}
                  placeholder="TS09AB1234"
                  value={draft.vehicleNumber || ''}
                  onChange={(e) => setDraft({...draft, vehicleNumber: e.target.value})}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-base font-semibold text-white uppercase"
                />
              </label>
              {errorMsg && (
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-sm font-medium text-rose-200">
                  {errorMsg}
                </div>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-base font-bold text-white disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
