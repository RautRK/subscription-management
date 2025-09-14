import mongoose from 'mongoose';
import { ENV } from './env.js';

export async function connectMongo() {
  await mongoose.connect(ENV.MONGO_URI);
  mongoose.connection.on('connected', () => console.log('🗄️ Mongo connected'));
  mongoose.connection.on('error', (err) => console.error('Mongo error:', err));
}
