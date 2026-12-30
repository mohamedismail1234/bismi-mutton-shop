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
    // Optional for social login customers (Google / Facebook)
    mobile: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    passwordHash: { type: String, default: '' },
    passwordSalt: { type: String, default: '' },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'facebook'],
      default: 'local',
    },
    googleId: { type: String, default: '' },
    facebookId: { type: String, default: '' },
    socialUsername: { type: String, default: '', trim: true },
    profilePicture: { type: String, default: '' },
    deliveryAddress: { type: String, default: '', trim: true },
    city: { type: String, default: 'Peravurani', trim: true },
    district: { type: String, default: 'Thanjavur', trim: true },
    state: { type: String, default: 'Tamil Nadu', trim: true },
    pincode: { type: String, default: '', trim: true },
    lastLoginAt: { type: String, default: '' },
    lastLoginProvider: {
      type: String,
      enum: ['local', 'google', 'facebook'],
      default: 'local',
    },
    loginCount: { type: Number, default: 1 },
  },
  { timestamps: true }
)

// Partial unique indexes so multiple social-login users without mobile/email never collide on ""
customerSchema.index(
  { mobile: 1 },
  { unique: true, partialFilterExpression: { mobile: { $gt: '' } }, name: 'mobile_unique_nonempty' }
)
customerSchema.index(
  { googleId: 1 },
  { unique: true, partialFilterExpression: { googleId: { $gt: '' } }, name: 'googleId_unique_nonempty' }
)
customerSchema.index(
  { facebookId: 1 },
  { unique: true, partialFilterExpression: { facebookId: { $gt: '' } }, name: 'facebookId_unique_nonempty' }
)

const loginLogSchema = new mongoose.Schema(
  {
    logId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    fullName: { type: String, default: '' },
    email: { type: String, default: '' },
    mobile: { type: String, default: '' },
    socialUsername: { type: String, default: '' },
    profilePicture: { type: String, default: '' },
    provider: {
      type: String,
      enum: ['local', 'google', 'facebook'],
      default: 'local',
      index: true,
    },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    loginAt: { type: String, required: true, index: true },
  },
  { timestamps: true, collection: 'customer_logins' }
)

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, default: '', index: true },
    customerName: { type: String, required: true },
    mobile: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    email: { type: String, default: '' },
    source: { type: String, default: 'Online Booking' },
    items: { type: [orderItemSchema], default: [] },
    totalQuantityKg: { type: Number, default: 0 },
    totalSummaryText: { type: String, default: '' },
    totalAmount: { type: Number, default: 0, min: 0 },
    estimatedTotal: { type: Number, default: 0, min: 0 },
    confirmedTotal: { type: Number, default: null },
    paymentMethod: { type: String, default: 'Cash on Delivery / Pickup' },
    paymentStatus: { type: String, default: 'Pending' },
    deliveryAddress: { type: String, default: '' },
    preferredDate: { type: String, default: '' },
    preferredTime: { type: String, default: '' },
    instructions: { type: String, default: '' },
    shopNote: { type: String, default: '' },
    status: {
      type: String,
      enum: [
        'Pending Shop Confirmation',
        'Confirmed',
        'Ready for Pickup',
        'Completed',
        'Order Placed',
        'Order Confirmed',
        'Preparing Your Order',
        'Ready for Delivery',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
      ],
      default: 'Pending Shop Confirmation',
    },
    cancelReason: { type: String, default: '' },
    confirmedAt: { type: String, default: '' },
    emailNotifiedAt: { type: String, default: '' },
    emailNotifiedStatus: { type: String, default: '' },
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

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    tamilName: { type: String, default: '', trim: true },
    category: { type: String, default: 'Prime Cuts', trim: true },
    shortDescription: { type: String, default: '', trim: true },
    unit: { type: String, default: 'Kg', trim: true },
    allowedUnits: { type: [String], default: ['Kg'] },
    minQty: { type: Number, default: 0.5 },
    step: { type: Number, default: 0.5 },
    pricePerUnit: { type: Number, required: true, min: 0 },
    priceByUnit: { type: mongoose.Schema.Types.Mixed, default: {} },
    image: { type: String, default: '' },
    imageKey: { type: String, default: '' },
    featuredOnHome: { type: Boolean, default: true },
    available: { type: Boolean, default: true },
    tag: { type: String, default: '', trim: true },
    isPlaceholderImage: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'products' }
)

const galleryItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, default: 'Fresh Mutton', trim: true },
    caption: { type: String, default: '', trim: true },
    image: { type: String, default: '' },
    imageKey: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'gallery_items' }
)

const nutritionItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Muscle Cut', trim: true },
    image: { type: String, default: '' },
    imageKey: { type: String, default: '' },
    servingBasis: { type: String, default: 'Per 100g, raw edible portion', trim: true },
    dataQuality: { type: String, default: 'Approximate reference estimate', trim: true },
    overview: { type: String, default: '', trim: true },
    metrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    proteinInfo: { type: String, default: '', trim: true },
    fatInfo: { type: String, default: '', trim: true },
    vitaminsAndMinerals: { type: [String], default: [] },
    benefits: { type: String, default: '', trim: true },
    balancedDietNote: { type: String, default: '', trim: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'nutrition_items' }
)

const contactInquirySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    subject: { type: String, default: '', trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, default: 'New' },
  },
  { timestamps: true, collection: 'contact_inquiries' }
)

export const CustomerModel =
  mongoose.models.Customer || mongoose.model('Customer', customerSchema)
export const LoginLogModel =
  mongoose.models.LoginLog || mongoose.model('LoginLog', loginLogSchema)
export const OrderModel = mongoose.models.Order || mongoose.model('Order', orderSchema)
export const SupportTicketModel =
  mongoose.models.SupportTicket || mongoose.model('SupportTicket', supportTicketSchema)
export const ProductModel =
  mongoose.models.Product || mongoose.model('Product', productSchema)
export const GalleryItemModel =
  mongoose.models.GalleryItem || mongoose.model('GalleryItem', galleryItemSchema)
export const NutritionItemModel =
  mongoose.models.NutritionItem || mongoose.model('NutritionItem', nutritionItemSchema)
export const ContactInquiryModel =
  mongoose.models.ContactInquiry || mongoose.model('ContactInquiry', contactInquirySchema)
