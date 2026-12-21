import React, {useMemo, useState} from 'react';

export interface DirectoryUser {
  id: string;
  name: string;
  phone: string;
  accountType: 'customer' | 'captain';
  captainRoleTitle?: string;
  captainRoleTitleTe?: string;
  vehicleCategory?: string;
  verificationStatus?: string;
  isOnline?: boolean;
  totalBookings?: number;
  createdAt?: string;
}

interface AdminPhoneSearchProps {
  customers: DirectoryUser[];
  captains: DirectoryUser[];
  onApproveCaptain?: (id: string) => void;
  onRejectCaptain?: (id: string) => void;
}

const normalizePhone = (value = '') => String(value).replace(/\D/g, '').slice(-10);

export function AdminPhoneSearch({
  customers = [],
  captains = [],
  onApproveCaptain,
  onRejectCaptain,
}: AdminPhoneSearchProps) {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'customer' | 'captain'>('all');
  const [submittedQuery, setSubmittedQuery] = useState('');

  const allRecords = useMemo(() => {
    const normalizedCustomers = customers.map((c) => ({...c, accountType: 'customer' as const}));
    const normalizedCaptains = captains.map((c) => ({...c, accountType: 'captain' as const}));
    return [...normalizedCustomers, ...normalizedCaptains];
  }, [customers, captains]);

  const activeSearchDigits = normalizePhone(submittedQuery || query);

  const results = useMemo(() => {
    if (!activeSearchDigits) return [];
    return allRecords.filter((item) => {
      if (filterType !== 'all' && item.accountType !== filterType) return false;
      return normalizePhone(item.phone).includes(activeSearchDigits);
    });
  }, [allRecords, activeSearchDigits, filterType]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(query);
  };

  const handleClear = () => {
    setQuery('');
    setSubmittedQuery('');
  };

  return (
    <div className="w-full rounded-2xl border border-slate-700 bg-[#0b1320] p-4 text-white space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-amber-400">
            ఫోన్ నెంబర్ సెర్చ్ (Admin Search)
          </h3>
          <p className="text-xs text-slate-400">
            కస్టమర్ లేదా కెప్టెన్ ఫోన్ నెంబర్ ఎంటర్ చేసి వివరాలు చూడండి
          </p>
        </div>
        <div className="flex gap-1.5 text-xs">
          {(['all', 'customer', 'captain'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                filterType === type
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {type === 'all' ? 'అన్నీ' : type === 'customer' ? 'కస్టమర్' : 'కెప్టెన్'}
            </button>
          ))}
        </div>
      </div>

      {/* సెర్చ్ బార్ */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="tel"
          inputMode="numeric"
          maxLength={14}
          placeholder="10 అంకెల ఫోన్ నెంబర్ కొట్టండి (ఉదా: 9491954341)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 rounded-xl border border-slate-600 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
        >
          Search
        </button>
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 cursor-pointer"
          >
            Clear
          </button>
        )}
      </form>

      {/* సెర్చ్ ఫలితాలు */}
      {!activeSearchDigits ? (
        <p className="text-xs text-slate-500">
          సెర్చ్ చేయడానికి పైన ఫోన్ నెంబర్ టైప్ చేయండి.
        </p>
      ) : results.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-center text-xs text-rose-400">
          &quot;{activeSearchDigits}&quot; నెంబర్‌తో కస్టమర్ లేదా కెప్టెన్ వివరాలు కనిపించలేదు.
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">
            మొత్తం <span className="font-bold text-emerald-400">{results.length}</span> వివరాలు దొరికాయి:
          </p>
          {results.map((user) => (
            <div
              key={`${user.accountType}-${user.id}`}
              className="rounded-2xl border border-slate-700 bg-slate-900 p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-white">{user.name || 'పేరు లేదు'}</p>
                  <a
                    href={`tel:${normalizePhone(user.phone)}`}
                    className="text-sm font-semibold text-emerald-400 hover:underline"
                  >
                    📞 {normalizePhone(user.phone)}
                  </a>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    user.accountType === 'captain'
                      ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                      : 'bg-blue-500/20 text-blue-300 border border-blue-400/40'
                  }`}
                >
                  {user.accountType === 'captain'
                    ? user.captainRoleTitleTe || user.captainRoleTitle || 'Captain'
                    : 'Customer'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs text-slate-300">
                <p>
                  <span className="text-slate-500">ID:</span> {user.id}
                </p>
                {user.accountType === 'captain' && (
                  <p>
                    <span className="text-slate-500">Status:</span>{' '}
                    <span
                      className={
                        user.verificationStatus === 'approved'
                          ? 'text-emerald-400 font-semibold'
                          : user.verificationStatus === 'rejected'
                            ? 'text-rose-400 font-semibold'
                            : 'text-amber-300 font-semibold'
                      }
                    >
                      {user.verificationStatus || 'pending_verification'}
                    </span>
                  </p>
                )}
                {user.accountType === 'captain' && (
                  <p>
                    <span className="text-slate-500">Live:</span>{' '}
                    {user.isOnline ? '🟢 Online' : '⚫ Offline'}
                  </p>
                )}
                {typeof user.totalBookings === 'number' && (
                  <p>
                    <span className="text-slate-500">Bookings:</span> {user.totalBookings}
                  </p>
                )}
              </div>

              {user.accountType === 'captain' &&
                user.verificationStatus === 'pending_verification' &&
                (onApproveCaptain || onRejectCaptain) && (
                  <div className="flex gap-2 pt-2">
                    {onApproveCaptain && (
                      <button
                        type="button"
                        onClick={() => onApproveCaptain(user.id)}
                        className="flex-1 rounded-xl bg-emerald-500 py-2 text-xs font-bold text-slate-950 cursor-pointer hover:bg-emerald-400 transition"
                      >
                        Approve
                      </button>
                    )}
                    {onRejectCaptain && (
                      <button
                        type="button"
                        onClick={() => onRejectCaptain(user.id)}
                        className="flex-1 rounded-xl bg-rose-500 py-2 text-xs font-bold text-white cursor-pointer hover:bg-rose-400 transition"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
