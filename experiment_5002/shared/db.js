import mongoose from 'mongoose';

export const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/websec';

export const Profile = mongoose.model('Profile', new mongoose.Schema({
  userId: { type: Number, required: true, unique: true },
  username: { type: String, required: true, unique: true },
  displayName: String,
  email: String,
  role: { type: String, enum: ['user', 'admin'] },
  marker: String,
  jobTitle: String,
  department: String,
  location: String,
  joined: String,
  about: String,
}));

export async function connectMongo() {
  await mongoose.connect(MONGO_URL, { serverSelectionTimeoutMS: 4000 });
  return mongoose;
}
