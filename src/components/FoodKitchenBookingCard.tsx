import React, {useState} from 'react';

const WHATSAPP_ADMIN_PHONE = '919491954341';

export const FOOD_KITCHEN_SERVICE = {
  id: 'food_kitchen_four_seasons',
  title: 'FOOD KITCHEN (FOUR SEASONS CLOUD KITCHEN)',
  badge: 'BULK ORDERS AVAILABLE',
  summary: 'Veg & Non-Veg, Sweets, Tiffins, All Types of Food Items',
  whatsappNumber: WHATSAPP_ADMIN_PHONE,
} as const;

export interface FoodKitchenBookingPayload {
  service: string;
  orderType: string;
  items: string;
  quantityNote: string;
  customerName: string;
  customerPhone: string;
  location: string;
  whatsappPhone: string;
}

interface FoodKitchenBookingCardProps {
  onBooked?: (payload: FoodKitchenBookingPayload) => void;
}

export default function FoodKitchenBookingCard({
  onBooked,
}: FoodKitchenBookingCardProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('Bulk Order');
  const [items, setItems] = useState('Veg & Non-Veg, Sweets, Tiffins');
  const [quantityNote, setQuantityNote] = useState('');
  const [location, setLocation] = useState('Hyderabad');
  const [errorMsg, setErrorMsg] = useState('');

  const buildWhatsAppUrl = () => {
    const text = [
      'నమస్కారం MitroSpot.online — కొత్త Food Kitchen బుకింగ్ వచ్చింది:',
      `కిచెన్: ${FOOD_KITCHEN_SERVICE.title}`,
      `స్టేటస్: ${FOOD_KITCHEN_SERVICE.badge}`,
      `ఐటమ్స్: ${items || FOOD_KITCHEN_SERVICE.summary}`,
      `ఆర్డర్ రకం: ${orderType}`,
      `క్వాంటిటీ / వివరాలు: ${quantityNote || 'సాధారణ ఆర్డర్'}`,
      `కస్టమర్ పేరు: ${customerName || 'పేరు ఇవ్వలేదు'}`,
      `కస్టమర్ ఫోన్: ${customerPhone || 'నెంబర్ ఇవ్వలేదు'}`,
      `లొకేషన్: ${location || 'Hyderabad'}`,
    ].join('\n');
    return `https://wa.me/${WHATSAPP_ADMIN_PHONE}?text=${encodeURIComponent(text)}`;
  };

  const whatsappUrl = buildWhatsAppUrl();

  const handleBookClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (!cleanName) {
      e.preventDefault();
      setErrorMsg('దయచేసి మీ పేరు నమోదు చేయండి.');
      return;
    }
    if (cleanPhone.length !== 10) {
      e.preventDefault();
      setErrorMsg('దయచేసి సరైన 10-అంకెల ఫోన్ నెంబర్ నమోదు చేయండి.');
      return;
    }
    setErrorMsg('');
    onBooked?.({
      service: FOOD_KITCHEN_SERVICE.title,
      orderType,
      items,
      quantityNote,
      customerName: cleanName,
      customerPhone: cleanPhone,
      location,
      whatsappPhone: WHATSAPP_ADMIN_PHONE,
    });
  };

  return (
    <div className="rounded-2xl border border-gray-300 bg-white p-4 text-black shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-md bg-amber-300 px-2.5 py-1 text-xs font-black uppercase text-black">
          BULK ORDERS AVAILABLE
        </span>
        <span className="text-xs font-bold text-emerald-800">
          WhatsApp: 9491954341
        </span>
      </div>

      <div>
        <h3 className="text-base font-black leading-snug text-black">
          FOOD KITCHEN (FOUR SEASONS CLOUD KITCHEN)
        </h3>
        <p className="mt-0.5 text-sm font-semibold text-gray-800">
          Veg &amp; Non-Veg, Sweets, Tiffins, All Types of Food Items, BULK ORDERS AVAILABLE
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input
          type="text"
          required
          value={customerName}
          onChange={(e) => {
            setCustomerName(e.target.value);
            if (errorMsg) setErrorMsg('');
          }}
          placeholder="మీ పేరు (Customer Name)"
          className="rounded-lg border border-gray-400 px-3 py-2 text-sm font-semibold text-black"
        />
        <input
          type="tel"
          required
          maxLength={10}
          value={customerPhone}
          onChange={(e) => {
            setCustomerPhone(e.target.value.replace(/\D/g, ''));
            if (errorMsg) setErrorMsg('');
          }}
          placeholder="10-అంకెల ఫోన్ నెంబర్"
          className="rounded-lg border border-gray-400 px-3 py-2 text-sm font-semibold text-black"
        />
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <select
          value={orderType}
          onChange={(e) => setOrderType(e.target.value)}
          className="rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm font-semibold text-black"
        >
          <option value="Bulk Order">Bulk Order</option>
          <option value="Regular Order">Regular Order</option>
          <option value="Tiffins">Tiffins</option>
          <option value="Sweets & Party Order">Sweets &amp; Party Order</option>
        </select>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="డెలివరీ ఏరియా / లొకేషన్"
          className="rounded-lg border border-gray-400 px-3 py-2 text-sm font-semibold text-black"
        />
      </div>

      <input
        type="text"
        value={items}
        onChange={(e) => setItems(e.target.value)}
        placeholder="Veg & Non-Veg, Sweets, Tiffins, All Types of Food Items"
        className="w-full rounded-lg border border-gray-400 px-3 py-2 text-sm font-semibold text-black"
      />

      <input
        type="text"
        value={quantityNote}
        onChange={(e) => setQuantityNote(e.target.value)}
        placeholder="క్వాంటిటీ / టైమింగ్ (ఉదా: 50 plates biryani, morning tiffins)"
        className="w-full rounded-lg border border-gray-400 px-3 py-2 text-sm font-semibold text-black"
      />

      {errorMsg && (
        <p className="rounded-lg bg-red-50 border border-red-300 px-3 py-2 text-xs font-bold text-red-700">
          {errorMsg}
        </p>
      )}

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleBookClick}
        className="flex w-full items-center justify-center rounded-xl bg-emerald-700 py-3 text-base font-black text-white"
      >
        Book Now — WhatsApp కు పంపండి (9491954341)
      </a>
    </div>
  );
}
