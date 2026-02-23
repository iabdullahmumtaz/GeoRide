import mongoose, { HydratedDocument, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole = 'rider' | 'driver';

export interface IUserLocation {
  lat?: number;
  lng?: number;
  updatedAt?: Date;
}

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  vehicle: string;
  rating: number;
  location?: IUserLocation;
}

export interface IUserMethods {
  comparePassword(plain: string): Promise<boolean>;
}

export type IUserDocument = HydratedDocument<IUser, IUserMethods>;
export type UserModel = Model<IUser, Record<string, never>, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['rider', 'driver'], default: 'rider' },
    vehicle: { type: String, default: '' },
    rating: { type: Number, default: 5 },
    location: { lat: Number, lng: Number, updatedAt: Date },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (this: IUserDocument, plain: string) {
  return bcrypt.compare(plain, this.password);
};

export default mongoose.model<IUser, UserModel>('User', userSchema);
