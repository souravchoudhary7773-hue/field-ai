/**
 * User model — Field AI authentication + subscription management
 */
import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  name: string;
  mode: 'technician' | 'adventure' | null;
  subscription: {
    plan: 'free' | 'technician_pro' | 'adventure_pro' | 'enterprise';
    status: 'active' | 'canceled' | 'expired' | 'trial';
    expiresAt: Date | null;
  };
  company?: string;
  deviceId?: string;
  lastSyncAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(plain: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    mode: { type: String, enum: ['technician', 'adventure', null], default: null },
    subscription: {
      plan: {
        type: String,
        enum: ['free', 'technician_pro', 'adventure_pro', 'enterprise'],
        default: 'free',
      },
      status: {
        type: String,
        enum: ['active', 'canceled', 'expired', 'trial'],
        default: 'trial',
      },
      expiresAt: { type: Date, default: null },
    },
    company: String,
    deviceId: String,
    lastSyncAt: Date,
  },
  { timestamps: true }
);

UserSchema.methods.comparePassword = async function (plain: string): Promise<boolean> {
  return bcrypt.compare(plain, this.passwordHash);
};

UserSchema.pre('save', async function () {
  if (this.isModified('passwordHash')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  }
});

export const User = mongoose.model<IUser>('User', UserSchema);
