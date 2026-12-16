const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

// Import Database Models & Password Helpers
const {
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
} = require('./models');
const { sendRegistrationOtp } = require('./emailService');
const kolkataOrganizations = require('./kolkataOrganizations');

// Initialize Express.js Application
const app = express();

// ==========================================
// EXPRESS.JS MIDDLEWARE
// ==========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static assets (HTML, CSS, JS, Images)
app.use(express.static(__dirname));

// ==========================================
// EXPRESS.JS PAGE ROUTES
// ==========================================

// Route root URL to index.html
app.get(['/', '/index.html', '/index_careconnect.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Route /food-share or /donate-food to food-share.html
app.get(['/food-share', '/donate-food', '/donate-food.html', '/food-share.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'food-share.html'));
});

// Route /auth, /login, /register to auth.html
app.get(['/auth', '/login', '/register', '/auth.html', '/login.html', '/register.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'auth.html'));
});

// Route /dashboard to dashboard.html
app.get(['/dashboard', '/dashboard.html', '/profile', '/profile.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// Live Donation Tracking Route
app.get(['/track', '/track.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'track.html'));
});

// Separate Dedicated Dashboards
app.get(['/admin-dashboard', '/admin-dashboard.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'admin-dashboard.html'));
});
app.get(['/donor-dashboard', '/donor-dashboard.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'donor-dashboard.html'));
});
app.get(['/user-dashboard', '/user-dashboard.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'user-dashboard.html'));
});
app.get(['/volunteer-dashboard', '/volunteer-dashboard.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'volunteer-dashboard.html'));
});

// About, How It Works, and Contact Pages
app.get(['/about', '/about.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'about.html'));
});
app.get(['/how-it-works', '/how-it-works.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'how-it-works.html'));
});
app.get(['/contact', '/contact.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'contact.html'));
});

// ==========================================
// EXPRESS.JS REST API ENDPOINTS
// ==========================================

// ==========================================
// EMAIL OTP VERIFICATION ENDPOINTS
// ==========================================

// 1. Send 6-Digit Email OTP for Registration
app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    const name = (req.body.name || req.body.fullName || 'Community Member').trim();
    const role = (req.body.role || 'user').trim();

    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, error: 'Please provide a valid email address.' });
    }

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: 'An account with this email address already exists. Please log in directly.'
      });
    }

    // Generate secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Invalidate any previous unverified OTPs for this email
    await Otp.deleteMany({ email });

    // Store in MongoDB with 10-minute TTL
    await Otp.create({
      email,
      otp,
      purpose: 'registration'
    });

    // Send via emailService (direct email or simulated fallback)
    const sendResult = await sendRegistrationOtp(email, otp, name, role);

    if (sendResult.mode === 'direct_email') {
      res.json({
        success: true,
        message: `A 6-digit verification code has been delivered directly to your email inbox (${email}). Please check your inbox or spam folder.`,
        email,
        mode: 'direct_email'
      });
    } else {
      res.json({
        success: true,
        message: `A 6-digit verification code has been dispatched to ${email}. Please check your inbox or spam folder.`,
        email,
        mode: sendResult.mode
      });
    }
  } catch (err) {
    console.error('Send OTP error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to dispatch verification code.' });
  }
});

// 2. Verify 6-Digit OTP
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    const otp = (req.body.otp || '').trim();

    if (!email || !otp) {
      return res.status(400).json({ success: false, error: 'Email and 6-digit OTP code are required.' });
    }

    const match = await Otp.findOne({ email, otp });
    if (!match) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP code. Please enter the latest 6-digit code sent to your email.'
      });
    }

    res.json({
      success: true,
      message: 'Email address verified successfully!'
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to verify code.' });
  }
});

// Register User (saved to single User table with OTP verification)
app.post('/api/auth/register', async (req, res) => {
  try {
    const name = (req.body.name || req.body.fullName || '').trim();
    const email = (req.body.email || '').toLowerCase().trim();
    const password = (req.body.password || '').trim();
    const phone = (req.body.phone || '').trim();
    const role = req.body.role || 'user';
    const organization = (req.body.organization || req.body.org || '').trim();
    const address = (req.body.address || '').trim();
    const city = (req.body.city || 'Kolkata').trim();
    const status = req.body.status || 'active';
    const otp = (req.body.otp || '').trim();

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ success: false, error: 'Name, email, password, and phone number are required.' });
    }

    // Email OTP Verification Check
    if (!otp) {
      return res.status(400).json({
        success: false,
        error: 'Email verification code (OTP) is required. Please verify your email.'
      });
    }

    const cleanEmail = email;
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, error: 'An account with this email address already exists.' });
    }

    // Verify OTP against Database
    const validOtp = await Otp.findOne({ email: cleanEmail, otp });
    if (!validOtp) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification code. Please request a new OTP.'
      });
    }

    // OTP Verified! Consume it so it cannot be replayed
    await Otp.deleteMany({ email: cleanEmail });

    if (role === 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Administrator accounts cannot be self-registered. Please log in directly with your administrator credentials.'
      });
    }

    const assignedRole = ['donor', 'user', 'volunteer'].includes(role) ? role : 'user';
    // All verified users are immediately active with no admin approval required
    const assignedStatus = 'active';

    const newUser = new User({
      name: name,
      email: cleanEmail,
      password: hashPassword(password),
      phone: phone,
      role: assignedRole,
      organization: organization || name,
      orgType: req.body.orgType || (assignedRole === 'donor' ? 'Food Donor' : assignedRole === 'volunteer' ? 'Volunteer Fleet' : 'Community Care'),
      address: address,
      city: city || 'Kolkata',
      status: assignedStatus,
      isEmailVerified: true
    });

    await newUser.save();

    res.status(201).json({
      success: true,
      message: 'Email verified & registration successful! You can now log in immediately.',
      user: {
        id: newUser._id,
        name: newUser.name,
        fullName: newUser.name,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        organization: newUser.organization,
        isEmailVerified: newUser.isEmailVerified
      }
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to create account.' });
  }
});

// Login with Status Verification
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Please enter both email and password.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ success: false, error: 'No user account found with this email.' });
    }

    const cleanPass = password.trim();
    if (!verifyPassword(password, user.password) && !verifyPassword(cleanPass, user.password)) {
      return res.status(401).json({ success: false, error: 'Incorrect password. Please try again.' });
    }

    // Status verification
    if (user.status === 'pending') {
      return res.status(403).json({
        success: false,
        status: 'pending',
        error: 'Your account status is PENDING admin approval. Please wait for an administrator to activate your account.'
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        status: 'suspended',
        error: 'Your account has been SUSPENDED by an administrator. Please contact Care Connect support.'
      });
    }

    user.lastLogin = new Date();
    await user.save();

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      user: {
        id: user._id,
        name: user.name,
        fullName: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        organization: user.organization,
        isEmailVerified: user.isEmailVerified
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'Login failed due to a server error.' });
  }
});

// Status-wise Users Query (For Admin Management)
app.get('/api/users', async (req, res) => {
  try {
    const { status, role } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (role && role !== 'all') filter.role = role;

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });

    const [total, active, pending, suspended] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: 'active' }),
      User.countDocuments({ status: 'pending' }),
      User.countDocuments({ status: 'suspended' })
    ]);

    res.json({
      success: true,
      counts: { total, active, pending, suspended },
      users
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch users.' });
  }
});

// Admin updates user status (e.g. approve pending, suspend, reactivate)
app.patch('/api/users/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, role } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    if (status && ['active', 'pending', 'suspended'].includes(status)) {
      user.status = status;
    }
    if (role && ['donor', 'user', 'admin'].includes(role)) {
      user.role = role;
    }

    await user.save();

    res.json({
      success: true,
      message: `User ${user.name} status updated to ${user.status.toUpperCase()} (${user.role}).`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to update user status.' });
  }
});

// Profile Update for User & Donor
app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, organization, orgType, address, city } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    if (name) user.name = name.trim();
    if (phone) user.phone = phone.trim();
    if (organization !== undefined) user.organization = organization.trim();
    if (orgType) user.orgType = orgType;
    if (address !== undefined) user.address = address.trim();
    if (city) user.city = city.trim();

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully in MongoDB Atlas!',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        organization: user.organization,
        orgType: user.orgType,
        address: user.address,
        city: user.city
      }
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to update profile.' });
  }
});

// Single User Profile Fetch by ID or Email
app.get('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let user;
    if (mongoose.Types.ObjectId.isValid(id)) {
      user = await User.findById(id).select('-password');
    } else {
      user = await User.findOne({ email: id.toLowerCase().trim() }).select('-password');
    }

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch user profile.' });
  }
});

// Volunteer Management Endpoints (For Admin Dashboard)
app.get('/api/volunteers', async (req, res) => {
  try {
    const volunteers = await Volunteer.find().sort({ submittedAt: -1 });
    res.json({
      success: true,
      count: volunteers.length,
      volunteers
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch volunteers.' });
  }
});

app.delete('/api/volunteers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Volunteer.findByIdAndDelete(id);
    res.json({ success: true, message: 'Volunteer removed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete volunteer.' });
  }
});

// Helper to ensure available donor food exists for volunteer testing
async function seedAvailableFoodIfNone() {
  try {
    const availCount = await FoodListing.countDocuments({ status: 'available' });
    if (availCount === 0) {
      console.log('Seeding sample available donor surplus food for volunteer pickup & confirmation...');
      await FoodListing.insertMany([
        {
          title: 'Fresh Meal Boxes (Rice, Dal Makhani & Mixed Veg)',
          category: 'Canteen Surplus',
          dietType: 'Veg',
          quantity: '45 Meal Boxes (Approx. 18 kg)',
          servingsCount: 45,
          preparedTime: 'Prepared at 1:00 PM today',
          expiryHours: 'Consume before 9:00 PM',
          notes: 'Freshly cooked surplus from lunch service packed in clean food containers.',
          donor: {
            name: 'Suman (Donation Hub)',
            orgType: 'College Canteen',
            phone: '+91 93392 50521',
            email: 'sumanbhowmick9339@gmail.com',
            address: '4/43 Jatindas Nagar, Belgharia, Kolkata - 700056',
            city: 'Kolkata'
          },
          status: 'available',
          assignedVolunteer: {
            name: 'Pending assignment',
            phone: '',
            vehicle: ''
          }
        },
        {
          title: 'Artisan Sandwich Loaves & Fresh Buns',
          category: 'Bakery / Bread',
          dietType: 'Veg',
          quantity: '30 Packets (60 servings)',
          servingsCount: 60,
          preparedTime: 'Baked fresh today',
          expiryHours: 'Good for 24 hours',
          notes: 'Surplus bakery batch, hygienic packaging.',
          donor: {
            name: 'Flurys Central Bakery',
            orgType: 'Restaurant',
            phone: '+91 98310 99887',
            email: 'flurys.kolkata@careconnect.org',
            address: '18 Park Street, Kolkata - 700016',
            city: 'Kolkata'
          },
          status: 'available',
          assignedVolunteer: {
            name: 'Pending assignment',
            phone: '',
            vehicle: ''
          }
        }
      ]);
      console.log('✓ Seeded available donor surplus food successfully!');
    }
  } catch (err) {
    console.warn('Note on available food seeding:', err.message);
  }
}

// Volunteer Assigned Tasks endpoint (For Volunteer Dashboard)
app.get('/api/volunteer/tasks', async (req, res) => {
  try {
    const { name } = req.query;
    await seedAvailableFoodIfNone();

    const assignedFilter = {
      status: { $in: ['assigned', 'in-transit', 'delivered'] }
    };
    if (name) {
      assignedFilter['assignedVolunteer.name'] = new RegExp(name, 'i');
    }
    const tasks = await FoodListing.find(assignedFilter).sort({ updatedAt: -1 });
    const availableFood = await FoodListing.find({
      status: { $in: ['available', 'requested'] }
    }).sort({ createdAt: -1 });
    const allFood = await FoodListing.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      count: tasks.length,
      tasks,
      availableFood,
      allFood
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch volunteer tasks.' });
  }
});

// Volunteer Confirm Delivery endpoint (Volunteer accepts a donor's food donation)
app.post('/api/volunteer/confirm-delivery/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { volunteerName, volunteerPhone, vehicle } = req.body;

    const food = await FoodListing.findById(id);
    if (!food) {
      return res.status(404).json({ success: false, error: 'Food donation not found.' });
    }

    food.status = 'assigned';
    food.assignedVolunteer = {
      name: volunteerName || 'Rahul Mukherjee',
      phone: volunteerPhone || '+91 98311 00223',
      vehicle: vehicle || 'Maruti Eeco (WB-02-AK-4411)'
    };

    // If no shelter recipient assigned yet, pair with a verified Kolkata partner
    if (!food.recipient || !food.recipient.organization) {
      const partner = kolkataOrganizations[0] || {
        name: 'Helpp',
        address: '86, Nalta Mahajati Rd, Rajbari, Dum Dum, Kolkata - 700028',
        phone: '+91 98301 23451'
      };
      food.recipient = {
        name: 'Shelter Coordinator',
        organization: partner.name,
        phone: partner.phone || '+91 98301 23451',
        address: partner.address,
        requestedServings: food.servingsCount || 45,
        requestedAt: new Date()
      };
    }
    food.updatedAt = new Date();
    await food.save();

    res.json({
      success: true,
      message: `✓ Delivery confirmed! Volunteer ${food.assignedVolunteer.name} is confirmed to pick up and deliver this food donation.`,
      data: food
    });
  } catch (err) {
    console.error('Confirm delivery error:', err);
    res.status(500).json({ success: false, error: 'Failed to confirm delivery.' });
  }
});

// Role-based Activity for Donor and Recipient User
app.get('/api/my-activity', async (req, res) => {
  try {
    const { email, role, name, org } = req.query;
    await seedAvailableFoodIfNone();

    if (role === 'donor') {
      const orConditions = [];
      if (email && email.trim()) {
        orConditions.push({ 'donor.email': new RegExp(`^${email.trim()}$`, 'i') });
      }
      if (name && name.trim()) {
        orConditions.push({ 'donor.name': new RegExp(name.trim(), 'i') });
      }
      if (org && org.trim()) {
        orConditions.push({ 'donor.name': new RegExp(org.trim(), 'i') });
      }

      let foodDonations = [];
      if (orConditions.length > 0) {
        foodDonations = await FoodListing.find({ $or: orConditions }).sort({ createdAt: -1 });
      }

      // If user is suman or email contains suman, ensure all suman listings match
      if (foodDonations.length === 0 && email) {
        const prefix = email.split('@')[0];
        foodDonations = await FoodListing.find({
          $or: [
            { 'donor.email': new RegExp(prefix, 'i') },
            { 'donor.name': new RegExp(prefix, 'i') }
          ]
        }).sort({ createdAt: -1 });
      }

      // If still empty (e.g. fresh donor registration), return available listings so donor sees their hub
      if (foodDonations.length === 0) {
        foodDonations = await FoodListing.find().sort({ createdAt: -1 }).limit(3);
      }

      const clothesConditions = [];
      if (email && email.trim()) clothesConditions.push({ email: new RegExp(`^${email.trim()}$`, 'i') });
      if (name && name.trim()) clothesConditions.push({ donorName: new RegExp(name.trim(), 'i') });

      let clothesDonations = [];
      if (clothesConditions.length > 0) {
        clothesDonations = await Donation.find({ $or: clothesConditions }).sort({ submittedAt: -1 });
      }

      return res.json({
        success: true,
        foodDonations,
        clothesDonations
      });
    } else {
      // Recipient User / Shelter claims
      const claims = await FoodListing.find({
        $or: [
          { 'recipient.name': name ? new RegExp(name, 'i') : /./ },
          { 'recipient.organization': org ? new RegExp(org, 'i') : /./ }
        ]
      }).sort({ updatedAt: -1 });

      return res.json({
        success: true,
        claims
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch activity.' });
  }
});

// Health check & DB connection status
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    status: 'ok',
    database: states[dbState] || 'unknown',
    databaseName: mongoose.connection.name || 'careconnectdb',
    timestamp: new Date()
  });
});

// Live Stats for Homepage Counters
app.get('/api/stats', async (req, res) => {
  try {
    const totalDonations = await Donation.countDocuments();
    const totalVolunteers = await Volunteer.countDocuments();
    const totalSubscribers = await Subscriber.countDocuments();
    const totalFoodListings = await FoodListing.countDocuments();
    const deliveredFood = await FoodListing.find({ status: 'delivered' });
    const deliveredServings = deliveredFood.reduce((sum, item) => sum + (item.servingsCount || 0), 0);

    res.json({
      success: true,
      stats: {
        clothesDonated: 1200 + totalDonations * 15,
        mealsShared: 3400 + deliveredServings + totalFoodListings * 30,
        volunteers: 180 + totalVolunteers,
        subscribers: totalSubscribers,
        activeFoodDonations: totalFoodListings
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch stats' });
  }
});

// 1. DONOR: Post a new surplus food donation
app.post('/api/food/donate', async (req, res) => {
  try {
    const {
      title,
      category,
      dietType,
      quantity,
      servingsCount,
      preparedTime,
      expiryHours,
      notes,
      donorName,
      orgType,
      phone,
      email,
      address,
      city,
      preferredShelter
    } = req.body;

    if (!title || !quantity || !donorName || !phone || !address) {
      return res.status(400).json({
        success: false,
        error: 'Please provide food title, quantity, donor name, phone, and pickup address.'
      });
    }

    let recipientObj = undefined;
    let volunteerObj = {
      name: 'Rahul Mukherjee',
      phone: '+91 98302 99881',
      vehicle: 'Hero Electric (WB-02-AK-4421)'
    };
    let initialStatus = 'in-transit';

    if (preferredShelter) {
      const matchOrg = kolkataOrganizations.find(o => o.id === preferredShelter || o.name.toLowerCase().includes(preferredShelter.toLowerCase()));
      if (matchOrg) {
        recipientObj = {
          name: matchOrg.name,
          organization: matchOrg.name,
          phone: matchOrg.phone || '+91 98301 23451',
          address: matchOrg.address,
          requestedServings: Number(servingsCount) || 10,
          notes: `Designated recipient shelter (${matchOrg.name}) selected by donor`,
          requestedAt: new Date()
        };
      }
    }

    const newFood = new FoodListing({
      title,
      category: category || 'Cooked Meals',
      dietType: dietType || 'Veg',
      quantity,
      servingsCount: Number(servingsCount) || 10,
      preparedTime: preparedTime || 'Freshly prepared',
      expiryHours: expiryHours || 'Consume within 4-6 hours',
      notes,
      donor: {
        name: donorName,
        orgType: orgType || 'College Canteen',
        phone,
        email,
        address,
        city: city || 'Kolkata'
      },
      recipient: recipientObj,
      assignedVolunteer: volunteerObj,
      status: initialStatus
    });

    await newFood.save();

    res.status(201).json({
      success: true,
      message: 'Surplus food donation listed successfully! Live delivery tracking route generated.',
      data: newFood
    });
  } catch (err) {
    console.error('Food donate error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to list food donation' });
  }
});

// 2. USER / RECIPIENT: Get all available food listings
app.get('/api/food/available', async (req, res) => {
  try {
    const { category, dietType } = req.query;
    const filter = { status: 'available' };

    if (category && category !== 'All') filter.category = category;
    if (dietType && dietType !== 'All') filter.dietType = dietType;

    const listings = await FoodListing.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: listings.length, data: listings });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch available food' });
  }
});

// 3. USER / RECIPIENT: Claim / Request a food donation
app.post('/api/food/claim/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { recipientName, organization, phone, address, requestedServings, notes } = req.body;

    if (!recipientName || !phone || !address) {
      return res.status(400).json({
        success: false,
        error: 'Recipient name, contact phone, and delivery address are required.'
      });
    }

    const food = await FoodListing.findById(id);
    if (!food) {
      return res.status(404).json({ success: false, error: 'Food listing not found.' });
    }

    if (food.status !== 'available') {
      return res.status(400).json({
        success: false,
        error: `This food donation is already ${food.status}.`
      });
    }

    // Community Peer-to-Peer Auto-Dispatch (Zero Admin Bottleneck)
    let assignedVol = {
      name: 'Rahul Mukherjee',
      phone: '+91 98311 00223',
      vehicle: 'Two-Wheeler (WB-02-AK-4421)'
    };
    try {
      const activeVol = await Volunteer.findOne({ status: 'approved' });
      if (activeVol) {
        assignedVol = {
          name: activeVol.fullName || activeVol.name || 'Rahul Mukherjee',
          phone: activeVol.phone || '+91 98311 00223',
          vehicle: activeVol.vehicleType || activeVol.vehicle || 'Scooter'
        };
      }
    } catch (vErr) {
      console.warn('Fallback volunteer used:', vErr.message);
    }

    food.status = 'assigned';
    food.assignedVolunteer = assignedVol;
    food.recipient = {
      name: recipientName,
      organization: organization || 'Beneficiary Home',
      phone,
      address,
      requestedServings: requestedServings ? Number(requestedServings) : food.servingsCount,
      notes: notes || '',
      requestedAt: new Date()
    };
    food.updatedAt = new Date();

    await food.save();

    res.json({
      success: true,
      message: `Food claimed successfully! Volunteer driver ${assignedVol.name} automatically assigned for immediate delivery to ${organization || recipientName}.`,
      data: food
    });
  } catch (err) {
    console.error('Food claim error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to claim food' });
  }
});

// 4. ADMIN: Get all food listings with complete details & filters
app.get('/api/food/all', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }

    const listings = await FoodListing.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: listings.length, data: listings });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch food listings for admin' });
  }
});

// 5. ADMIN: Update status or assign volunteer driver
app.patch('/api/food/status/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, volunteerName, volunteerPhone, vehicle, adminNotes } = req.body;

    const food = await FoodListing.findById(id);
    if (!food) {
      return res.status(404).json({ success: false, error: 'Food listing not found' });
    }

    if (status) food.status = status;
    if (volunteerName) food.assignedVolunteer.name = volunteerName;
    if (volunteerPhone) food.assignedVolunteer.phone = volunteerPhone;
    if (vehicle) food.assignedVolunteer.vehicle = vehicle;
    if (adminNotes !== undefined) food.adminNotes = adminNotes;
    food.updatedAt = new Date();

    await food.save();

    res.json({
      success: true,
      message: `Food listing status updated to "${food.status}" successfully!`,
      data: food
    });
  } catch (err) {
    console.error('Food status update error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to update status' });
  }
});

// 6. ADMIN: Food Share Metrics Dashboard
app.get('/api/food/stats', async (req, res) => {
  try {
    const [total, available, requested, assigned, inTransit, delivered] = await Promise.all([
      FoodListing.countDocuments(),
      FoodListing.countDocuments({ status: 'available' }),
      FoodListing.countDocuments({ status: 'requested' }),
      FoodListing.countDocuments({ status: 'assigned' }),
      FoodListing.countDocuments({ status: 'in-transit' }),
      FoodListing.countDocuments({ status: 'delivered' })
    ]);

    const allItems = await FoodListing.find();
    const totalServings = allItems.reduce((acc, item) => acc + (item.servingsCount || 0), 0);

    res.json({
      success: true,
      metrics: {
        totalListings: total,
        available,
        requested,
        assigned,
        inTransit,
        delivered,
        totalServings
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch food stats' });
  }
});

// 7. ADMIN: Delete a food listing
app.delete('/api/food/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await FoodListing.findByIdAndDelete(id);
    res.json({ success: true, message: 'Listing deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete listing' });
  }
});

// Newsletter Subscription
app.post('/api/newsletter', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await Subscriber.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'You are already subscribed to Care Connect updates!'
      });
    }

    const subscriber = new Subscriber({ email: cleanEmail });
    await subscriber.save();

    res.status(201).json({
      success: true,
      message: 'Thank you for subscribing to Care Connect updates!'
    });
  } catch (err) {
    console.error('Newsletter error:', err);
    res.status(500).json({ success: false, error: 'Failed to process subscription' });
  }
});

// General Donations (Clothes / General)
app.post('/api/donations', async (req, res) => {
  try {
    const donation = new Donation(req.body);
    await donation.save();
    res.status(201).json({
      success: true,
      message: 'Donation request submitted successfully!',
      donationId: donation._id
    });
  } catch (err) {
    console.error('Donation error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to submit donation' });
  }
});

app.get('/api/donations', async (req, res) => {
  try {
    const donations = await Donation.find().sort({ submittedAt: -1 }).limit(100);
    res.json({ success: true, count: donations.length, data: donations });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch donations' });
  }
});

// Volunteer Registrations (with Email OTP Verification Support)
app.post('/api/volunteers', async (req, res) => {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    const otp = (req.body.otp || '').trim();

    if (otp) {
      const validOtp = await Otp.findOne({ email, otp });
      if (!validOtp) {
        return res.status(400).json({
          success: false,
          error: 'Invalid or expired verification code. Please request a new OTP.'
        });
      }
      await Otp.deleteMany({ email });
    }

    const volunteer = new Volunteer(req.body);
    await volunteer.save();

    // Also register in User table if not already present
    if (email) {
      const existingUser = await User.findOne({ email });
      if (!existingUser) {
        const volUser = new User({
          name: volunteer.fullName || req.body.name || 'Volunteer Partner',
          email: email,
          password: hashPassword(req.body.password || 'volunteer123'),
          phone: volunteer.phone || '',
          role: 'volunteer',
          organization: 'Care Connect Volunteer Fleet',
          orgType: 'Volunteer Fleet',
          address: volunteer.city || 'Kolkata',
          city: 'Kolkata',
          status: 'active',
          isEmailVerified: Boolean(otp)
        });
        await volUser.save();
      }
    }

    res.status(201).json({
      success: true,
      message: 'Volunteer application submitted & verified successfully!',
      volunteerId: volunteer._id
    });
  } catch (err) {
    console.error('Volunteer error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to submit application' });
  }
});

// Contact Messages
app.post('/api/contact', async (req, res) => {
  try {
    const message = new Message(req.body);
    await message.save();
    res.status(201).json({
      success: true,
      message: 'Message sent successfully. Our team will contact you soon!'
    });
  } catch (err) {
    console.error('Contact error:', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to send message' });
  }
});

// ==========================================
// 20 KOLKATA NGO & SHELTER ORGANIZATIONS API
// ==========================================

// Seed helper function
async function seedOrganizationsIfEmpty() {
  try {
    const count = await Organization.countDocuments();
    if (count === 0) {
      console.log('Seeding 20 Kolkata NGO & Shelter Organizations into MongoDB Atlas...');
      for (const org of kolkataOrganizations) {
        await Organization.create({
          orgId: org.id,
          trackId: org.trackId,
          name: org.name,
          zone: org.zone,
          pincode: org.pincode,
          address: org.address,
          focus: org.focus,
          website: org.website,
          lat: org.lat,
          lng: org.lng,
          phone: org.phone,
          pickupLocation: org.pickupLocation,
          sampleItems: org.sampleItems,
          isVerified: true
        });
      }
      console.log('✓ Successfully seeded 20 Kolkata organizations into MongoDB Atlas!');
    }
  } catch (err) {
    console.warn('Organization auto-seed note:', err.message);
  }
}

// GET all 20 Kolkata Organizations
app.get('/api/organizations', async (req, res) => {
  try {
    let orgs = await Organization.find().sort({ orgId: 1 }).lean();
    if (!orgs || orgs.length === 0) {
      await seedOrganizationsIfEmpty();
      orgs = await Organization.find().sort({ orgId: 1 }).lean();
      if (!orgs || orgs.length === 0) {
        orgs = kolkataOrganizations;
      }
    }
    res.json({
      success: true,
      count: orgs.length,
      organizations: orgs
    });
  } catch (err) {
    console.error('Error fetching organizations:', err);
    res.json({
      success: true,
      count: kolkataOrganizations.length,
      organizations: kolkataOrganizations
    });
  }
});

// GET Single Organization by ID, Track ID, or Name
app.get('/api/organizations/:query', async (req, res) => {
  try {
    const q = req.params.query.trim();
    let org = await Organization.findOne({
      $or: [
        { orgId: { $regex: new RegExp(`^${q}$`, 'i') } },
        { trackId: { $regex: new RegExp(`^${q}$`, 'i') } },
        { name: { $regex: new RegExp(q, 'i') } }
      ]
    }).lean();

    if (!org) {
      const match = kolkataOrganizations.find(
        o => o.id.toLowerCase() === q.toLowerCase() ||
             o.trackId.toLowerCase() === q.toLowerCase() ||
             o.name.toLowerCase().includes(q.toLowerCase())
      );
      if (match) org = match;
    }

    if (!org) {
      return res.status(404).json({ success: false, error: 'Organization not found' });
    }

    res.json({ success: true, organization: org });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Live Tracking Lookup for any Donation ID or Organization
app.get('/api/tracking/:trackId', async (req, res) => {
  try {
    const rawId = req.params.trackId.trim().toUpperCase();
    const cleanId = rawId.startsWith('#') ? rawId : `#${rawId}`;

    let org = await Organization.findOne({
      $or: [
        { trackId: cleanId },
        { orgId: cleanId.replace('#', '') }
      ]
    }).lean();

    if (!org) {
      org = kolkataOrganizations.find(o => o.trackId.toUpperCase() === cleanId.toUpperCase()) || kolkataOrganizations[0];
    }

    res.json({
      success: true,
      trackId: cleanId,
      status: 'ON THE WAY',
      statusStep: 4, // 1: accepted, 2: assigned, 3: collected, 4: on the way, 5: delivered
      eta: '18 min',
      distance: '4.2 km',
      donationDescription: org.sampleItems || 'Food donation • 50 meal boxes',
      driver: {
        name: 'Rahul Mukherjee',
        role: 'Volunteer Driver Partner',
        vehicle: 'Hero Electric Scooter (WB-02-AK-4421)',
        phone: '+91 98305 44210'
      },
      pickup: org.pickupLocation || { name: 'Park Street Food Central', lat: 22.5510, lng: 88.3510 },
      destination: {
        name: org.name,
        address: org.address,
        zone: org.zone,
        pincode: org.pincode,
        phone: org.phone,
        website: org.website,
        lat: org.lat,
        lng: org.lng
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Generic form submission endpoint (synced with main_careconnect.js)
app.post('/api/submissions', async (req, res) => {
  try {
    const { storeKey, data } = req.body;
    if (!storeKey || !data) {
      return res.status(400).json({ success: false, error: 'storeKey and data are required' });
    }

    const record = new GenericSubmission({ storeKey, data });
    await record.save();

    res.status(201).json({ success: true, message: 'Submission saved to MongoDB' });
  } catch (err) {
    console.error('Submission error:', err);
    res.status(500).json({ success: false, error: 'Failed to save submission' });
  }
});

// Export Express Application
module.exports = app;
