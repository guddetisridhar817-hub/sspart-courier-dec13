import {
  collection,
  getCountFromServer,
  query,
  where,
} from "firebase/firestore";
import { db } from "../firebase";

export interface RegistrationStats {
  totalCustomers: number;
  totalDrivers: number;
  verifiedDrivers: number;
  pendingDrivers: number;
  customerSource: string;
  driverSource: string;
  checkedAt: string;
}

const CUSTOMER_COLLECTIONS = ["customers", "customer_profiles"];
const DRIVER_COLLECTIONS = [
  "drivers",
  "sspart_partners",
  "service_captains",
  "captains",
  "driver_partners",
];

async function safeCount(
  colName: string,
  filters: Array<{ field: string; value: unknown }> = []
): Promise<number | null> {
  try {
    const baseRef = collection(db, colName);
    const q =
      filters.length > 0
        ? query(baseRef, ...filters.map((f) => where(f.field, "==", f.value)))
        : baseRef;
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch {
    return null;
  }
}

export async function fetchRegisteredCounts(): Promise<RegistrationStats> {
  let totalCustomers = 0;
  let customerSource = "customers";

  for (const colName of CUSTOMER_COLLECTIONS) {
    const count = await safeCount(colName);
    if (typeof count === "number" && count > 0) {
      totalCustomers = count;
      customerSource = colName;
      break;
    }
  }

  let totalDrivers = 0;
  let driverSource = "drivers";
  let verifiedDrivers = 0;
  let pendingDrivers = 0;

  for (const colName of DRIVER_COLLECTIONS) {
    const count = await safeCount(colName);
    if (typeof count === "number" && count > 0) {
      totalDrivers = count;
      driverSource = colName;
      const [approved, pending] = await Promise.all([
        safeCount(colName, [{ field: "status", value: "approved" }]),
        safeCount(colName, [{ field: "status", value: "pending" }]),
      ]);
      verifiedDrivers = approved ?? 0;
      pendingDrivers = pending ?? Math.max(0, totalDrivers - verifiedDrivers);
      break;
    }
  }

  // వేరే కలెక్షన్లలో 0 వస్తే `users` కలెక్షన్ పై cheap aggregation count చెక్ (no full document scan)
  if (totalCustomers === 0 || totalDrivers === 0) {
    try {
      const [allUsers, driverUsers, approvedDriverUsers] = await Promise.all([
        safeCount("users"),
        safeCount("users", [{ field: "role", value: "driver" }]),
        safeCount("users", [
          { field: "role", value: "driver" },
          { field: "status", value: "approved" },
        ]),
      ]);
      const uDrv = driverUsers ?? 0;
      const uVer = approvedDriverUsers ?? 0;
      const uCust = Math.max(0, (allUsers ?? 0) - uDrv);

      if (totalCustomers === 0 && uCust > 0) {
        totalCustomers = uCust;
        customerSource = "users (count)";
      }
      if (totalDrivers === 0 && uDrv > 0) {
        totalDrivers = uDrv;
        verifiedDrivers = uVer;
        pendingDrivers = Math.max(0, uDrv - uVer);
        driverSource = "users (role=driver count)";
      }
    } catch {
      // ignore fallback errors
    }
  }

  return {
    totalCustomers,
    totalDrivers,
    verifiedDrivers,
    pendingDrivers,
    customerSource,
    driverSource,
    checkedAt: new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}
