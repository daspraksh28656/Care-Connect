const mongoose = require('mongoose');
(async () => {
  try {
    await mongoose.connect('mongodb+srv://careconnect:careconnect123@cluster0.k26l1.mongodb.net/careconnectdb?retryWrites=true&w=majority&appName=Cluster0');
    const db = mongoose.connection.db;
    const users = await db.collection('users').find({ role: 'admin' }).toArray();
    console.log('Admins count:', users.length);
    users.forEach(u => console.log(`- ${u.name} | ${u.email} | ${u.role} | status: ${u.status}`));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
