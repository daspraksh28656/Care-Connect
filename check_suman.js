const mongoose = require('mongoose');
(async () => {
  try {
    await mongoose.connect('mongodb+srv://careconnect:careconnect123@cluster0.k26l1.mongodb.net/careconnectdb?retryWrites=true&w=majority&appName=Cluster0');
    const u = await mongoose.connection.db.collection('users').findOne({ email: 'sumanbhowmick9339@gmail.com' });
    console.log('Suman user:', u ? { email: u.email, role: u.role, passwordType: u.password ? (u.password.startsWith('sha256$') ? 'sha256' : 'plain') : 'none' } : 'not found');
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
