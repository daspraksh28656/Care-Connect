const crypto = require('crypto');
const mongoose = require('mongoose');

// Password hashing utility using Node.js built-in crypto
function hashPassword(password) {
  return crypto.createHash('sha256').update(password + '_careconnect_salt').digest('hex');
}
function verifyPassword(password, storedHash) {
  return hashPassword(password) === storedHash;
}

// 1. ONE USER TABLE WITH STATUS (Donor, User/Shelter, Admin, Volunteer)
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  phone: { type: String, required: true, trim: true },
  role: {
    type: String,
    enum: ['donor', 'user', 'admin', 'volunteer'],
    default: 'user'
  },
  organization: { type: String, trim: true, default: '' },
  orgType: { type: String, default: 'Individual' },
  address: { type: String, default: '' },
  city: { type: String, default: 'Kolkata' },
  status: {
    type: String,
    enum: ['active', 'pending', 'suspended'],
    default: 'active'
  },
  isEmailVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  lastLogin: { type: Date }
});
const User = mongoose.model('User', userSchema);

// 2. Newsletter Subscriber Schema
const subscriberSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true
  },
  subscribedAt: {
    type: Date,
    default: Date.now
  }
});
const Subscriber = mongoose.model('Subscriber', subscriberSchema);

// 3. Donation Schema (General / Clothes)
const donationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['clothes', 'food', 'other'],
    default: 'clothes'
  },
  donorName: { type: String, required: true, trim: true },
  email: { type: String, trim: true },
  phone: { type: String, required: true, trim: true },
  pickupAddress: { type: String, required: true },
  city: { type: String, default: 'Kolkata' },
  itemsDescription: { type: String },
  quantity: { type: String },
  pickupDate: { type: Date },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'collected', 'delivered'],
    default: 'pending'
  },
  notes: { type: String },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});
const Donation = mongoose.model('Donation', donationSchema);

// 4. Volunteer Application Schema
const volunteerSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  city: { type: String, trim: true },
  rolePreference: { type: String },
  availability: { type: String },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});
const Volunteer = mongoose.model('Volunteer', volunteerSchema);

// 5. Contact Message Schema
const messageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  phone: { type: String, trim: true },
  subject: { type: String, trim: true },
  message: { type: String, required: true },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});
const Message = mongoose.model('Message', messageSchema);

// 6. Generic Form Submission Schema
const genericSubmissionSchema = new mongoose.Schema({
  storeKey: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});
const GenericSubmission = mongoose.model('GenericSubmission', genericSubmissionSchema);

// 7. FOOD SHARE SCHEMA (Three Roles: Donor, User/Recipient, Admin)
const foodListingSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Cooked Meals', 'Packaged Food', 'Bakery / Bread', 'Fruits & Vegetables', 'Canteen Surplus', 'Other'],
    default: 'Cooked Meals'
  },
  dietType: {
    type: String,
    enum: ['Veg', 'Non-Veg', 'Vegan', 'Egg'],
    default: 'Veg'
  },
  quantity: { type: String, required: true },
  servingsCount: { type: Number, default: 10 },
  preparedTime: { type: String, default: 'Today, freshly prepared' },
  expiryHours: { type: String, default: 'Consume within 4-6 hours' },
  notes: { type: String },

  // ROLE 1: DONOR
  donor: {
    name: { type: String, required: true, trim: true },
    orgType: {
      type: String,
      enum: ['College Canteen', 'Restaurant', 'Event Caterer', 'Hotel', 'Individual Donor', 'Corporate Office'],
      default: 'College Canteen'
    },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    address: { type: String, required: true },
    city: { type: String, default: 'Kolkata' }
  },

  // ROLE 2: USER / RECIPIENT
  recipient: {
    name: { type: String, trim: true },
    organization: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String },
    requestedServings: { type: Number },
    notes: { type: String },
    requestedAt: { type: Date }
  },

  // ROLE 3: ADMIN & VOLUNTEER DISPATCH
  assignedVolunteer: {
    name: { type: String, default: 'Pending assignment' },
    phone: { type: String, default: '' },
    vehicle: { type: String, default: '' }
  },
  status: {
    type: String,
    enum: ['available', 'requested', 'assigned', 'in-transit', 'delivered', 'cancelled'],
    default: 'available'
  },
  adminNotes: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
const FoodListing = mongoose.model('FoodListing', foodListingSchema);

// 8. Email OTP Verification Schema (Auto-expires in 10 minutes)
const otpSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  otp: { type: String, required: true },
  purpose: { type: String, default: 'registration' },
  createdAt: { type: Date, default: Date.now, expires: 600 }
});
const Otp = mongoose.model('Otp', otpSchema);

// 9. Kolkata Partner Organization / Shelter Schema
const organizationSchema = new mongoose.Schema({
  orgId: { type: String, required: true, unique: true },
  trackId: { type: String, default: '#CC1025' },
  name: { type: String, required: true, trim: true },
  zone: { type: String, default: 'North' },
  pincode: { type: String, trim: true },
  address: { type: String, required: true },
  focus: { type: String },
  website: { type: String },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  phone: { type: String },
  pickupLocation: {
    name: { type: String },
    lat: { type: Number },
    lng: { type: Number }
  },
  sampleItems: { type: String },
  isVerified: { type: Boolean, default: true }
});
const Organization = mongoose.model('Organization', organizationSchema);

module.exports = {
  hashPassword,
  verifyPassword,
  User,
  Subscriber,
  Donation,
  Volunteer,
  Message,
  GenericSubmission,
  FoodListing,
  Otp,
  Organization
};
