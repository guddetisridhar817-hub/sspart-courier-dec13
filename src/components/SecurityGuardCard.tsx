import React, {useState} from 'react';

const WHATSAPP_NUMBER = '919491954341';

interface SecurityGuardCardProps {
  onClose?: () => void;
}

export default function SecurityGuardCard({onClose}: SecurityGuardCardProps) {
  const [area, setArea] = useState('LB Nagar / Hyderabad');
  const [shift, setShift] = useState('Day / Night Shift');

  const message = [
    'నమస్కారం MitroSpot.online,',
    'మాకు Security Guard కావాలి.',
    `ఏరియా: ${area || 'Hyderabad'}`,
    `షిఫ్ట్: ${shift}`,
    'సెక్యూరిటీ గార్డ్ కావాలంటే మేము ప్రొవైడ్ చేస్తాం - దయచేసి వివరాలు పంపండి.',
  ].join('\n');

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  return (
    <div className="rounded-2xl border border-gray-300 bg-white p-4 text-black shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-black">
            Security Guard (సెక్యూరిటీ గార్డ్)
          </h3>
          <p className="mt-1 text-sm font-semibold text-gray-800">
            సెక్యూరిటీ గార్డ్ కావాలంటే మేము ప్రొవైడ్ చేస్తాం.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-2.5 py-1 text-sm font-bold text-black cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input
          type="text"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder="ఏరియా / లొకేషన్ (ఉదా: LB Nagar)"
          className="rounded-lg border border-gray-400 px-3 py-2 text-sm font-semibold text-black"
        />
        <select
          value={shift}
          onChange={(e) => setShift(e.target.value)}
          className="rounded-lg border border-gray-400 px-3 py-2 text-sm font-semibold text-black bg-white"
        >
          <option value="Day Shift">Day Shift</option>
          <option value="Night Shift">Night Shift</option>
          <option value="Day / Night Shift">Day / Night Shift</option>
          <option value="24 Hours">24 Hours</option>
        </select>
      </div>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3.5 flex w-full items-center justify-center rounded-xl bg-emerald-700 py-3 text-base font-extrabold text-white"
      >
        WhatsApp లో Security Guard బుక్ చేయండి (9491954341)
      </a>
    </div>
  );
}
