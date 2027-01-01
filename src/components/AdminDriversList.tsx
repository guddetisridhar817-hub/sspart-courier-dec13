import React, {useMemo, useState} from 'react';

export interface AdminDriverRecord {
  id?: string;
  uid?: string;
  docId?: string;
  name?: string;
  phone?: string;
  mobile?: string;
  status?: string;
  isApproved?: boolean;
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
  onApprove?: (driver: AdminDriverRecord) => void | Promise<void>;
  onReject?: (driver: AdminDriverRecord) => void | Promise<void>;
  onResetPending?: (driver: AdminDriverRecord) => void | Promise<void>;
}

const TABS = ['pending', 'approved', 'rejected'] as const;
type DriverTab = (typeof TABS)[number];

const normalize = (val: unknown = '') =>
  String(val)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ''); // TS09UA1234 లేదా ts 09 ua 1234 రెండింటినీ మ్యాచ్ చేస్తుంది

function resolveDriverStatus(d: AdminDriverRecord): DriverTab {
  const raw = String(d.status || '').toLowerCase();
  if (raw === 'rejected') return 'rejected';
  if (raw === 'approved' || d.isApproved === true) return 'approved';
  return 'pending';
}

function getVehicleNo(d: AdminDriverRecord): string {
  return d.vehicleNumber || d.rcNumber || d.vehicleNo || d.bikeNumber || '';
}

export default function AdminDriversList({
  drivers = [],
  onApprove,
  onReject,
  onResetPending,
}: AdminDriversListProps) {
  const [activeTab, setActiveTab] = useState<DriverTab>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  const cleanQuery = normalize(searchQuery);

  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      const status = resolveDriverStatus(d);
      // సెర్చ్ టైప్ చేస్తుంటే అన్ని ట్యాబ్‌లలో (Pending/Approved/Rejected) వెతికి చూపిస్తుంది
      const matchesTab = cleanQuery ? true : status === activeTab;
      if (!matchesTab) return false;
      if (!cleanQuery) return true;

      const phoneMatch = normalize(d.phone || d.mobile || '').includes(cleanQuery);
      const vehicleMatch = normalize(getVehicleNo(d)).includes(cleanQuery);
      const nameMatch = normalize(d.name || '').includes(cleanQuery);
      return phoneMatch || vehicleMatch || nameMatch;
    });
  }, [drivers, activeTab, cleanQuery]);

  return (
    <div className="bg-white text-black min-h-[60vh] p-4 border border-gray-300 rounded-xl">
      {/* Header + Clear Search Box */}
      <div className="flex flex-col gap-3 pb-4 border-b border-gray-300">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-black">
            Drivers Directory (Pending / Approved / Rejected)
          </h2>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-3 py-1 text-xs font-bold bg-white text-black border border-black rounded-md cursor-pointer"
            >
              Clear Search
            </button>
          )}
        </div>

        <div className="relative flex items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Phone number లేదా Vehicle number (e.g. TS09..., 94919...) ఎంటర్ చేయండి"
            className="w-full bg-white text-black placeholder-gray-600 border-2 border-black rounded-lg px-3.5 py-2.5 text-sm font-medium focus:outline-none"
          />
        </div>
      </div>

      {/* Tabs (Search ఖాళీగా ఉన్నప్పుడు ఫిల్టర్ అవుతాయి) */}
      <div className="flex flex-wrap gap-2 my-4">
        {TABS.map((tab) => {
          const count = drivers.filter((d) => resolveDriverStatus(d) === tab).length;
          const isActive = !cleanQuery && activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveTab(tab);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-bold capitalize border cursor-pointer ${
                isActive
                  ? 'bg-black text-white border-black'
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
            const cardKey = driver.id || driver.uid || driver.docId || `${driver.phone || 'drv'}-${index}`;
            const vehicleNo = getVehicleNo(driver) || '-';
            const aadhaarDisplay = driver.aadhaar || (driver.aadhaarDoc ? 'Uploaded' : '-');
            const licenseDisplay = driver.licenseNumber || (driver.licenseDoc ? 'Uploaded' : '-');
            const rcStatus = driver.rcStatus || driver.vehicleDocsStatus?.rc || '-';
            const permitStatus = driver.permitStatus || driver.vehicleDocsStatus?.permit || '-';
            const insuranceStatus = driver.insuranceStatus || driver.vehicleDocsStatus?.insurance || '-';
            const fitnessStatus = driver.fitnessStatus || driver.vehicleDocsStatus?.fitness || '-';

            return (
              <div
                key={cardKey}
                className="bg-white text-black border border-gray-400 rounded-lg p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-2">
                  <div>
                    <div className="text-base font-bold text-black">
                      {driver.name || 'Driver'}
                    </div>
                    <div className="text-sm font-semibold text-black">
                      Phone: {driver.phone || driver.mobile || '-'}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 text-xs font-bold uppercase bg-white text-black border border-black rounded">
                    {status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm text-black">
                  <div>
                    <strong>Vehicle No:</strong> {vehicleNo}
                  </div>
                  <div>
                    <strong>Vehicle Type:</strong> {driver.vehicleType || driver.vehicleCategory || '-'}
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
    </div>
  );
}
