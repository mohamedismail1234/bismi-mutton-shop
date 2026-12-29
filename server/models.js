import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.1 },
    unit: { type: String, default: 'Kg' },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
)

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    timestamp: { type: String, required: true },
  },
  { _id: false }
)

const customerSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, index: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true },
    profilePicture: { type: String, default: '' },
    deliveryAddress: { type: String, default: '', trim: true },
    city: { type: String, default: 'Peravurani', trim: true },
    district: { type: String, default: 'Thanjavur', trim: true },
    state: { type: String, default: 'Tamil Nadu', trim: true },
    pincode: { type: String, default: '', trim: true },
  },
  { timestamps: true }
)

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    mobile: { type: String, required: true },
    email: { type: String, default: '' },
    items: { type: [orderItemSchema], default: [] },
    totalQuantityKg: { type: Number, default: 0 },
    totalSummaryText: { type: String, default: '' },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, default: 'Cash on Delivery / Pickup' },
    paymentStatus: { type: String, default: 'Pending' },
    deliveryAddress: { type: String, default: '' },
    preferredDate: { type: String, default: '' },
    preferredTime: { type: String, default: '' },
    instructions: { type: String, default: '' },
    status: {
      type: String,
      enum: [
        'Order Placed',
        'Order Confirmed',
        'Preparing Your Order',
        'Ready for Delivery',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
      ],
      default: 'Order Placed',
    },
    cancelReason: { type: String, default: '' },
    statusHistory: { type: [statusHistorySchema], default: [] },
    orderDate: { type: String, required: true },
  },
  { timestamps: true }
)

const supportTicketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    orderId: { type: String, default: '', trim: true },
    issueCategory: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, default: 'Open' },
  },
  { timestamps: true }
)

export const CustomerModel =
  mongoose.models.Customer || mongoose.model('Customer', customerSchema)
export const OrderModel = mongoose.models.Order || mongoose.model('Order', orderSchema)
export const SupportTicketModel =
  mongoose.models.SupportTicket || mongoose.model('SupportTicket', supportTicketSchema)
