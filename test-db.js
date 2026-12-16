const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']); // Fix for Windows SRV DNS resolution

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

console.log('Connecting to MongoDB Atlas...');
mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
  .then(() => {
    console.log('SUCCESS: Successfully connected to MongoDB Atlas (careconnectdb)!');
    mongoose.connection.close();
    process.exit(0);
  })
  .catch(err => {
    console.error('ERROR: Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
