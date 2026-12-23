export interface NavSlotItem {
  id: string;
  label: string;
  subtitle?: string;
}

export function buildUpdatedBottomNav<T extends NavSlotItem>(
  items: T[],
  extraSecondOption: T
): T[] {
  const rideGoIndex = items.findIndex((item) =>
    `${item.id} ${item.label}`.toLowerCase().includes('ridego')
  );
  const withoutRideGo = items.filter((item) => {
    const key = `${item.id} ${item.label}`.toLowerCase();
    return !key.includes('ridego');
  });
  const hasDelivery = withoutRideGo.some((item) =>
    `${item.id} ${item.label}`.toLowerCase().includes('delivery')
  );

  // Insert the 2nd extra option right after Delivery, or in the exact slot where RideGo was
  if (hasDelivery) {
    const result: T[] = [];
    for (const item of withoutRideGo) {
      result.push(item);
      if (`${item.id} ${item.label}`.toLowerCase().includes('delivery')) {
        result.push(extraSecondOption);
      }
    }
    return result;
  }

  if (rideGoIndex >= 0) {
    const result = [...withoutRideGo];
    result.splice(Math.min(rideGoIndex, result.length), 0, extraSecondOption);
    return result;
  }

  return [...withoutRideGo, extraSecondOption];
}
