/** Star rating, read out as "4 out of 5 stars". */
export default function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className={`whitespace-nowrap tracking-wider text-gold-600 ${className}`}>
      {"★".repeat(rating)}
      <span className="text-cream-200">{"★".repeat(5 - rating)}</span>
    </span>
  );
}
