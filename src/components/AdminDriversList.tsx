import React, {useMemo, useState} from 'react';
import AdminImagePreviewModal from './AdminImagePreviewModal';

export interface AdminDriverRecord {
  id?: string;
  uid?: string;
  docId?: string;
  partnerId?: string;
  name?: string;
  phone?: string;
  mobile?: string;
  area?: string;
  registerDate?: string;
  createdAtMs?: number;
  status?: string;
  isApproved?: boolean;
  isOnline?: boolean;
  rechargeStatus?: string;
  source?: 'driver' | 'partner' | 'captain' | 'technician';
  vehicleNumber?: string;
  rcNumber?: string;
  vehicleNo?: string;
  bikeNumber?: string;
  vehicleType?: string;
  vehicleCategory?: string;
  aadhaar?: string;
  aadhaarDoc?: string;
  licenseNumber?: string;
  licenseDoc?: string;
  selfieUrl?: string;
  vehiclePhotoDoc?: string;
  rcDoc?: string;
  insuranceDoc?: string;
  fitnessDoc?: string;
  rcStatus?: string;
  permitStatus?: string;
  insuranceStatus?: string;
  fitnessStatus?: string;
  vehicleDocsStatus?: {
    rc?: string;
    permit?: string;
    insurance?: string;
    fitness?: string;
  };
}

interface AdminDriversListProps {
  drivers?: AdminDriverRecord[];
  isRefreshing?: boolean;
  onRefresh?: () => void | Promise<void>;
  onApprove?: (driver: AdminDriverRecord) => void | Promise<void>;
  onReject?: (driver: AdminDriverRecord) => void | Promise<void>;
  onResetPending?: (driver: AdminDriverRecord) => void | Promise<void>;
}

const TABS = ['all', 'pending', 'approved', 'rejected'] as const;
type DriverTab = (typeof TABS)[number];

const normalize = (val: unknown = '') =>
  String(val)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

function resolveDriverStatus(d: AdminDriverRecord): Exclude<DriverTab, 'all'> {
  const raw = String(d.status || '').trim().toLowerCase();
  if (raw === 'rejected') return 'rejected';
  if (raw === 'approved' || raw === 'active' || d.isApproved === true) return 'approved';
  return 'pending';
}

function getVehicleNo(d: AdminDriverRecord): string {
  return d.vehicleNumber || d.rcNumber || d.vehicleNo || d.bikeNumber || '';
}

function formatRegisteredDate(d: AdminDriverRecord): string {
  if (d.registerDate && d.registerDate.trim()) return d.registerDate.trim();
  if (typeof d.createdAtMs === 'number' && Number.isFinite(d.createdAtMs) && d.createdAtMs > 0) {
    try {
      return new Date(d.createdAtMs).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '-';
    }
  }
  return '-';
}

function getSourceLabel(source?: AdminDriverRecord['source']): string {
  if (source === 'captain') return 'Service Captain';
  if (source === 'technician') return 'Technician';
  if (source === 'partner') return 'Sarathi / Partner';
  return 'Driver';
}

export default function AdminDriversList({
  drivers = [],
  isRefreshing = false,
  onRefresh,
  onApprove,
  onReject,
  onResetPending,
}: AdminDriversListProps) {
  const [activeTab, setActiveTab] = useState<DriverTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewImage, setPreviewImage] = useState<{url: string; title: string} | null>(null);

  const cleanQuery = normalize(searchQuery);

  const sortedDrivers = useMemo(
    () => [...drivers].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
    [drivers]
  );

  const filteredDrivers = useMemo(() => {
    return sortedDrivers.filter((d) => {
      const status = resolveDriverStatus(d);
      const matchesTab = cleanQuery || activeTab === 'all' ? true : status === activeTab;
      if (!matchesTab) return false;
      if (!cleanQuery) return true;

      return (
        normalize(d.phone || d.mobile || '').includes(cleanQuery) ||
        normalize(getVehicleNo(d)).includes(cleanQuery) ||
        normalize(d.name || '').includes(cleanQuery) ||
        normalize(d.partnerId || '').includes(cleanQuery) ||
        normalize(d.area || '').includes(cleanQuery)
      );
    });
  }, [sortedDrivers, activeTab, cleanQuery]);

  return (
    <div className="bg-white text-black min-h-[60vh] p-4 border border-gray-300 rounded-xl">
      {/* Header + Refresh + Clear Search Box */}
      <div className="flex flex-col gap-3 pb-4 border-b border-gray-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-black">
              All Registered Drivers ({sortedDrivers.length})
            </h2>
            <p className="text-xs text-gray-700">
              ఆప్ ప్రారంభం నుండి ఇప్పటివరకు రిజిస్టర్ అయిన ప్రతి డ్రైవర్ (కొత్తవి ముందుగా)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                disabled={isRefreshing}
                onClick={() => void onRefresh()}
                className="px-3 py-1.5 text-xs font-bold bg-black text-white rounded-md cursor-pointer disabled:opacity-50"
              >
                {isRefreshing ? 'Refreshing...' : 'Refresh All'}
              </button>
            )}
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-3 py-1.5 text-xs font-bold bg-white text-black border border-black rounded-md cursor-pointer"
              >
                Clear Search
              </button>
            )}
          </div>
        </div>

        <div className="relative flex items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Name, Phone, ID, Area లేదా Vehicle number ఎంటర్ చేయండి"
            className="w-full bg-white text-black placeholder-gray-600 border-2 border-black rounded-lg px-3.5 py-2.5 text-sm font-medium focus:outline-none"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 my-4">
        {TABS.map((tab) => {
          const count =
            tab === 'all'
              ? sortedDrivers.length
              : sortedDrivers.filter((d) => resolveDriverStatus(d) === tab).length;
          const isActive = !cleanQuery && activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              data-active={isActive ? 'true' : 'false'}
              onClick={() => {
                setSearchQuery('');
                setActiveTab(tab);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-bold capitalize border cursor-pointer ${
                isActive
                  ? 'active-tab bg-black text-white border-black'
                  : 'bg-white text-black border-gray-400'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {/* Results Count */}
      <div className="text-xs font-semibold text-black mb-3">
        {cleanQuery
          ? `Search results for "${searchQuery}": ${filteredDrivers.length}`
          : `Showing ${activeTab}: ${filteredDrivers.length}`}
      </div>

      {/* Driver Cards */}
      {filteredDrivers.length === 0 ? (
        <div className="bg-white text-black border border-gray-300 rounded-lg p-6 text-center text-sm">
          ఈ నంబర్ / వెహికల్‌తో డ్రైవర్ వివరాలు దొరకలేదు.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDrivers.map((driver, index) => {
            const status = resolveDriverStatus(driver);
            const cardKey =
              driver.id || driver.uid || driver.docId || `${driver.phone || 'drv'}-${index}`;
            const phoneDisplay = driver.phone || driver.mobile || '-';
            const vehicleNo = getVehicleNo(driver) || '-';
            const aadhaarDisplay = driver.aadhaar || (driver.aadhaarDoc ? 'Uploaded' : '-');
            const licenseDisplay = driver.licenseNumber || (driver.licenseDoc ? 'Uploaded' : '-');
            const rcStatus = driver.rcStatus || driver.vehicleDocsStatus?.rc || '-';
            const permitStatus = driver.permitStatus || driver.vehicleDocsStatus?.permit || '-';
            const insuranceStatus =
              driver.insuranceStatus || driver.vehicleDocsStatus?.insurance || '-';
            const fitnessStatus = driver.fitnessStatus || driver.vehicleDocsStatus?.fitness || '-';
            const registeredAt = formatRegisteredDate(driver);

            return (
              <div
                key={cardKey}
                className="bg-white text-black border border-gray-400 rounded-lg p-4 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-200 pb-2">
                  <div>
                    <div className="text-base font-bold text-black">
                      {driver.name || 'Driver'}{' '}
                      {driver.partnerId ? (
                        <span className="text-xs font-semibold text-gray-700">
                          ({driver.partnerId})
                        </span>
                      ) : null}
                    </div>
                    <div className="text-sm font-semibold text-black">
                      Phone:{' '}
                      {phoneDisplay !== '-' ? (
                        <a href={`tel:${phoneDisplay}`} className="underline text-black">
                          {phoneDisplay}
                        </a>
                      ) : (
                        '-'
                      )}
                    </div>
                    <div className="text-xs text-gray-700 mt-0.5">
                      Registered: {registeredAt} • {getSourceLabel(driver.source)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="px-2.5 py-1 text-xs font-bold uppercase bg-white text-black border border-black rounded">
                      {status}
                    </span>
                    <span className="text-[11px] font-semibold text-gray-700">
                      {driver.isOnline ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm text-black">
                  <div>
                    <strong>Vehicle No:</strong> {vehicleNo}
                  </div>
                  <div>
                    <strong>Vehicle Type:</strong>{' '}
                    {driver.vehicleType || driver.vehicleCategory || '-'}
                  </div>
                  <div>
                    <strong>Area / Zone:</strong> {driver.area || '-'}
                  </div>
                  <div>
                    <strong>Recharge:</strong> {driver.rechargeStatus || '-'}
                  </div>
                  <div>
                    <strong>Aadhaar:</strong> {aadhaarDisplay}
                  </div>
                  <div>
                    <strong>Driving Licence:</strong> {licenseDisplay}
                  </div>
                  <div>
                    <strong>RC / Permit:</strong> {rcStatus} / {permitStatus}
                  </div>
                  <div>
                    <strong>Insurance / Fitness:</strong> {insuranceStatus} / {fitnessStatus}
                  </div>
                </div>

                {(driver.selfieUrl ||
                  driver.vehiclePhotoDoc ||
                  driver.aadhaarDoc ||
                  driver.licenseDoc ||
                  driver.rcDoc ||
                  driver.insuranceDoc ||
                  driver.fitnessDoc) && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      {label: 'Selfie', url: driver.selfieUrl},
                      {label: 'Vehicle Photo', url: driver.vehiclePhotoDoc},
                      {label: 'Aadhaar', url: driver.aadhaarDoc},
                      {label: 'Licence', url: driver.licenseDoc},
                      {label: 'RC', url: driver.rcDoc},
                      {label: 'Insurance', url: driver.insuranceDoc},
                      {label: 'Fitness', url: driver.fitnessDoc},
                    ]
                      .filter((item): item is {label: string; url: string} =>
                        Boolean(item.url && item.url.trim())
                      )
                      .map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewImage({
                              url: item.url,
                              title: `${driver.name || 'Driver'} — ${item.label}`,
                            });
                          }}
                          className="px-2.5 py-1 text-xs font-bold bg-white text-black border border-black rounded cursor-pointer"
                        >
                          View {item.label}
                        </button>
                      ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  {status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onApprove?.(driver)}
                      className="px-3.5 py-1.5 text-xs font-bold bg-black text-white rounded-md cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                  {status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => onReject?.(driver)}
                      className="px-3.5 py-1.5 text-xs font-bold bg-white text-black border border-black rounded-md cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                  {status !== 'pending' && (
                    <button
                      type="button"
                      onClick={() => onResetPending?.(driver)}
                      className="px-3.5 py-1.5 text-xs font-bold bg-white text-black border border-gray-400 rounded-md cursor-pointer"
                    >
                      Move to Pending
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminImagePreviewModal
        imageUrl={previewImage?.url ?? null}
        title={previewImage?.title ?? 'Document Verification'}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
