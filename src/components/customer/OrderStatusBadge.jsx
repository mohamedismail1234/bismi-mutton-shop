const STATUS_STYLES = {
  'Pending Shop Confirmation': 'bg-amber-50 text-amber-800 border-amber-200',
  'Order Placed': 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-[#6B1220]/10 text-[#6B1220] border-[#6B1220]/25',
  'Order Confirmed': 'bg-[#6B1220]/10 text-[#6B1220] border-[#6B1220]/25',
  'Preparing Your Order': 'bg-orange-50 text-orange-800 border-orange-200',
  'Ready for Pickup': 'bg-sky-50 text-sky-800 border-sky-200',
  'Ready for Delivery': 'bg-sky-50 text-sky-800 border-sky-200',
  'Out for Delivery': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
}

export default function OrderStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-neutral-100 text-neutral-700 border-neutral-200'
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${style}`}
    >
      {status}
    </span>
  )
}
