/**
 * ============================================================
 * CARE CONNECT — NODE.JS SERVER ENTRYPOINT
 * ============================================================
 * Runtime: Node.js
 * Database: MongoDB Atlas (via Mongoose)
 * Application: Express.js (imported from app.js)
 */

const dns = require('dns');
// Ensures reliable MongoDB Atlas SRV record lookups on Windows
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {}

const path = require('path');
const http = require('http');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Import the separated Express.js application
const app = require('./app');

// Import Database Models and Helpers for Seeding
const {
  hashPassword,
  User,
  FoodListing,
  Volunteer
} = require('./models');

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// ==========================================
// SEED INITIAL DEMO DATA (IF DB EMPTY)
// ==========================================
async function seedInitialUsers() {
  try {
    const count = await User.countDocuments();
    if (count === 0) {
      console.log('Seeding initial users in one collection with statuses...');
      await User.insertMany([
        {
          name: 'Care Connect Administrator',
          email: 'admin@careconnect.org',
          password: hashPassword('admin123'),
          phone: '+91 98300 11223',
          role: 'admin',
          organization: 'Care Connect HQ',
          status: 'active'
        },
        {
          name: 'Xavier Canteen Manager',
          email: 'donor@canteen.com',
          password: hashPassword('donor123'),
          phone: '+91 98301 22345',
          role: 'donor',
          organization: 'St. Xavier’s College Central Canteen',
          orgType: 'College Canteen',
          status: 'active'
        },
        {
          name: 'Sister Priyanka',
          email: 'shelter@sunrise.org',
          password: hashPassword('user123'),
          phone: '+91 98302 44556',
          role: 'user',
          organization: 'Sunrise Senior Care Home',
          orgType: 'Old Age Home',
          status: 'active'
        },
        {
          name: 'Rahul Mukherjee (Volunteer Driver)',
          email: 'volunteer@careconnect.org',
          password: hashPassword('volunteer123'),
          phone: '+91 98311 00223',
          role: 'volunteer',
          organization: 'Maruti Eeco (WB-02-AK-4411)',
          orgType: 'Volunteer Fleet',
          address: 'Salt Lake Block CD, Kolkata',
          city: 'Kolkata',
          status: 'active'
        },
        {
          name: 'Grand Spice Caterer',
          email: 'pending@caterer.com',
          password: hashPassword('pending123'),
          phone: '+91 98309 88776',
          role: 'donor',
          organization: 'Grand Spice Banquet & Caterers',
          orgType: 'Event Caterer',
          status: 'pending' // Demonstrates pending approval workflow
        }
      ]);
      console.log('Seeded demo users across all roles & statuses.');
    }
  } catch (err) {
    console.warn('Note on user seeding:', err.message);
  }
}

// Ensure at least one master admin exists so system is never locked out
async function ensureAdminExists() {
  try {
    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      await User.create({
        name: 'Care Connect Administrator',
        email: 'admin@careconnect.org',
        password: hashPassword('admin123'),
        phone: '+91 98300 11223',
        role: 'admin',
        organization: 'Care Connect HQ',
        status: 'active',
        isEmailVerified: true
      });
      console.log('✓ Initialized master administrator (admin@careconnect.org).');
    }
  } catch (err) {
    console.warn('Note on admin init:', err.message);
  }
}

async function seedInitialFoodListings() {
  try {
    const count = await FoodListing.countDocuments();
    if (count === 0) {
      console.log('Seeding initial Food Share listings for demo...');
      await FoodListing.insertMany([
        {
          title: 'Steamed Rice, Dal Makhani & Mixed Veg Curry',
          category: 'Canteen Surplus',
          dietType: 'Veg',
          quantity: '50 Meals (Approx. 20 kg)',
          servingsCount: 50,
          preparedTime: 'Prepared at 1:30 PM today',
          expiryHours: 'Best consumed before 9:00 PM',
          notes: 'Packed hygienically in stainless food canisters. Ready for immediate pickup.',
          donor: {
            name: 'St. Xavier’s College Central Canteen',
            orgType: 'College Canteen',
            phone: '+91 98301 22345',
            email: 'canteen@sxccal.edu',
            address: '30 Mother Teresa Sarani',
            city: 'Kolkata'
          },
          status: 'available'
        },
        {
          title: 'Assorted Sandwich Loaves & Fresh Buns',
          category: 'Bakery / Bread',
          dietType: 'Veg',
          quantity: '30 Packets (Approx. 60 servings)',
          servingsCount: 60,
          preparedTime: 'Baked fresh this morning',
          expiryHours: 'Good for 24-36 hours',
          notes: 'All items are 100% vegetarian bakery surplus, freshly baked.',
          donor: {
            name: 'Park Street Artisan Bakery',
            orgType: 'Restaurant',
            phone: '+91 98310 99887',
            email: 'surplus@parkbakes.in',
            address: '14 Park Street',
            city: 'Kolkata'
          },
          status: 'available'
        },
        {
          title: 'Vegetable Pulao & Paneer Butter Masala',
          category: 'Cooked Meals',
          dietType: 'Veg',
          quantity: '40 Meals',
          servingsCount: 40,
          preparedTime: 'Prepared at 3:00 PM today',
          expiryHours: 'Consume within 5 hours',
          notes: 'Surplus lunch buffet from afternoon conference.',
          donor: {
            name: 'Grand Horizon Banquet & Catering',
            orgType: 'Event Caterer',
            phone: '+91 98305 77661',
            email: 'events@grandhorizon.com',
            address: 'Sector V, Salt Lake',
            city: 'Kolkata'
          },
          recipient: {
            name: 'Priyanka Sen',
            organization: 'Sunrise Senior Care Home',
            phone: '+91 98302 44556',
            address: 'Salt Lake Block CD, Kolkata',
            requestedServings: 40,
            requestedAt: new Date(Date.now() - 3600000)
          },
          assignedVolunteer: {
            name: 'Rahul Mukherjee',
            phone: '+91 98311 00223',
            vehicle: 'Maruti Eeco (WB-02-AK-4411)'
          },
          status: 'assigned'
        }
      ]);
      console.log('Seeded 3 Food Share listings successfully.');
    }
  } catch (err) {
    console.warn('Note on seeding:', err.message);
  }
}

async function seedInitialVolunteers() {
  try {
    const count = await Volunteer.countDocuments();
    if (count === 0) {
      console.log('Seeding initial volunteers for Admin view...');
      await Volunteer.insertMany([
        {
          fullName: 'Rahul Mukherjee',
          email: 'rahul.driver@gmail.com',
          phone: '+91 98311 00223',
          city: 'Salt Lake, Kolkata',
          rolePreference: 'Delivery Driver (Car/Bike)',
          availability: 'Weekdays (Morning 8 AM - 12 PM)'
        },
        {
          fullName: 'Ananya Sen',
          email: 'ananya.sen@gmail.com',
          phone: '+91 98305 67890',
          city: 'South Kolkata (Ballygunge)',
          rolePreference: 'Food Safety & Sorter',
          availability: 'Weekends Only (Sat - Sun)'
        },
        {
          fullName: 'Subhash Roy',
          email: 'subhash.roy@hotmail.com',
          phone: '+91 98302 33445',
          city: 'Park Circus / Sealdah',
          rolePreference: 'Home & Shelter Coordinator',
          availability: 'On-Call when urgent food is ready'
        }
      ]);
      console.log('Seeded 3 demo volunteers successfully.');
    }
  } catch (err) {
    console.warn('Note on volunteer seeding:', err.message);
  }
}

// ==========================================
// START SERVER & CONNECT TO MONGOOSE
// ==========================================
if (!MONGODB_URI) {
  console.error('ERROR: MONGODB_URI is not defined in .env');
  process.exit(1);
}

console.log('Connecting to MongoDB Atlas...');
mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
  .then(async () => {
    console.log('Successfully connected to MongoDB Atlas (careconnectdb)!');
    if (process.env.SEED_DEMO === 'true') {
      await seedInitialUsers();
      await seedInitialFoodListings();
      await seedInitialVolunteers();
    } else {
      await ensureAdminExists();
    }

    function startListening(portToTry) {
      const server = app.listen(portToTry, () => {
        console.log(`\n======================================================`);
        console.log(`✓ Care Connect server running at: http://localhost:${portToTry}`);
        console.log(`  • Architecture:     Separated Node.js (server.js) + Express.js (app.js)`);
        console.log(`  • Home Page:        http://localhost:${portToTry}/index_careconnect.html`);
        console.log(`  • Food Share:       http://localhost:${portToTry}/food-share.html`);
        console.log(`  • Login & Register: http://localhost:${portToTry}/auth.html`);
        console.log(`  • User Dashboard:   http://localhost:${portToTry}/dashboard.html`);
        console.log(`======================================================\n`);
      });

      server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          const nextPort = Number(portToTry) + 1;
          console.warn(`[Port ${portToTry} in use] Automatically trying port ${nextPort}...`);
          startListening(nextPort);
        } else {
          console.error('Server error:', err);
        }
      });
    }

    startListening(PORT);
  })
  .catch((err) => {
    console.error('MongoDB Atlas connection error:', err.message);
  });
