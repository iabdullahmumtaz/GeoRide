import mongoose, { HydratedDocument, Model, Schema, Types } from 'mongoose';

export interface IPoint {
  lat: number;
  lng: number;
  address?: string;
}

export type RideStatus = 'requested' | 'accepted' | 'arriving' | 'in_progress' | 'completed' | 'cancelled';

export interface IRide {
  rider: Types.ObjectId;
  driver?: Types.ObjectId;
  pickup: IPoint;
  dropoff: IPoint;
  distanceKm: number;
  fare: number;
  status: RideStatus;
  driverLocation?: { lat: number; lng: number };
}

export type IRideDocument = HydratedDocument<IRide>;
export type RideModel = Model<IRide>;

const pointSchema = new Schema<IPoint>({ lat: Number, lng: Number, address: String }, { _id: false });

const rideSchema = new Schema<IRide>(
  {
    rider: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    driver: { type: Schema.Types.ObjectId, ref: 'User' },
    pickup: { type: pointSchema, required: true },
    dropoff: { type: pointSchema, required: true },
    distanceKm: { type: Number, required: true },
    fare: { type: Number, required: true },
    status: {
      type: String,
      enum: ['requested', 'accepted', 'arriving', 'in_progress', 'completed', 'cancelled'],
      default: 'requested',
    },
    driverLocation: { lat: Number, lng: Number },
  },
  { timestamps: true }
);

export default mongoose.model<IRide, RideModel>('Ride', rideSchema);
