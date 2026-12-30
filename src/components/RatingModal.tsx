import {useEffect, useState, type FormEvent} from 'react';
import {CheckCircle2, MessageCircle, Star, X} from 'lucide-react';
import {CARE_PHONE, RATING_LABELS, RATING_TAGS} from '../constants';
import {translations} from '../i18n';
import type {Booking, Lang} from '../types';

interface RatingModalProps {
  booking: Booking | null;
  lang: Lang;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmitRating: (
    booking: Booking,
    payload: {rating: number; ratingTags: string[]; ratingComment: string}
  ) => Promise<void> | void;
}

export function RatingModal({
  booking,
  lang,
  isSubmitting = false,
  onClose,
  onSubmitRating,
}: RatingModalProps) {
  const t = translations[lang];
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setRating(0);
    setHoverRating(0);
    setSelectedTags([]);
    setComment('');
    setErrorMsg('');
  }, [booking?.id, booking?.docId]);

  useEffect(() => {
    if (!booking) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [booking, onClose]);

  if (!booking) return null;

  const serviceTitle = lang === 'te' ? booking.serviceTe : booking.serviceEn;
  const activeStars = hoverRating || rating;

  const toggleTag = (tagLabel: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagLabel)
        ? prev.filter((item) => item !== tagLabel)
        : prev.length < 5
          ? [...prev, tagLabel]
          : prev
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setErrorMsg(t.ratingErrorSelectStar);
      return;
    }
    setErrorMsg('');
    await onSubmitRating(booking, {
      rating,
      ratingTags: selectedTags.slice(0, 5),
      ratingComment: comment.trim().slice(0, 400),
    });
  };

  const bookingOrderDisplay = booking?.id ?? booking?.orderNumber ?? '';
  const whatsappText = encodeURIComponent(
    `⭐ *MitroSpot - కొత్త రేటింగ్ (Customer Rating)*\nబుకింగ్ ID: #${bookingOrderDisplay}\nసర్వీస్: ${serviceTitle}\nరేటింగ్: ${rating || 5}/5 ⭐\nట్యాగ్స్: ${selectedTags.join(', ') || 'లేవు'}\nకామెంట్: ${comment.trim() || 'లేదు'}`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rating-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 relative text-center space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.cancelBtn}
          className="absolute top-3 right-3 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t.ratingCompletedBadge}</span>
        </div>

        <div>
          <h2 id="rating-modal-title" className="text-lg sm:text-xl font-bold text-slate-900">
            {t.ratingModalTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {lang === 'te' ? 'బుకింగ్ ID' : 'Booking ID'}:{' '}
            <span className="font-mono font-semibold tabular-nums">#{bookingOrderDisplay}</span> ·{' '}
            {serviceTitle} ({booking.customer})
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div
              className="flex items-center justify-center gap-2 py-1"
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeStars;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => {
                      setRating(star);
                      if (errorMsg) setErrorMsg('');
                    }}
                    onMouseEnter={() => setHoverRating(star)}
                    aria-label={`${star} star`}
                    className="p-1.5 rounded-lg hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <Star
                      className={`w-9 h-9 transition-colors ${
                        filled ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 min-h-[20px] mt-1">
              {rating > 0 ? RATING_LABELS[lang][rating as 1 | 2 | 3 | 4 | 5] : t.ratingSelectPrompt}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {RATING_TAGS.map((tag) => {
              const label = lang === 'te' ? tag.te : tag.en;
              const selected = selectedTags.includes(label);
              return (
                <button
                  key={tag.en}
                  type="button"
                  onClick={() => toggleTag(label)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    selected
                      ? 'bg-[#1D6FB8] text-white border-[#1D6FB8]'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200/70'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div>
            <textarea
              rows={3}
              maxLength={400}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.ratingCommentPlaceholder}
              className="w-full p-3 border border-slate-200 rounded-xl text-sm bg-white text-slate-900 resize-none focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
            />
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5"
            >
              {errorMsg}
            </p>
          )}

          <div className="space-y-2.5">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {isSubmitting ? t.ratingSubmittingBtn : t.ratingSubmitBtn}
            </button>
            {rating > 0 && (
              <a
                href={`https://wa.me/91${CARE_PHONE}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{t.ratingSendWhatsappBtn}</span>
              </a>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
