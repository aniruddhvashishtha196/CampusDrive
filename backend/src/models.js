import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const memberSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['owner', 'member'], default: 'member' },
  joinedAt: { type: Date, default: Date.now }
}, { _id: false });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true });

const tenantSchema = new Schema({
  name: { type: String, required: true, trim: true },
  inviteCode: { type: String, required: true, unique: true, index: true },
  members: [memberSchema]
}, { timestamps: true });

const versionSchema = new Schema({
  publicId: { type: String, required: true },
  bytes: { type: Number, required: true },
  sha256: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

const fileSchema = new Schema({
  tenant: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  name: { type: String, required: true },
  versions: [versionSchema]
}, { timestamps: true });
fileSchema.index({ tenant: 1, name: 1 });

const shareSchema = new Schema({
  token: { type: String, required: true, unique: true, index: true },
  file: { type: Schema.Types.ObjectId, ref: 'File', required: true },
  versionId: { type: Schema.Types.ObjectId, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const activitySchema = new Schema({
  tenant: { type: Schema.Types.ObjectId, required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  fileName: String,
  details: String,
  createdAt: { type: Date, default: Date.now }
});

export const User = mongoose.models.User || model('User', userSchema);
export const Tenant = mongoose.models.Tenant || model('Tenant', tenantSchema);
export const File = mongoose.models.File || model('File', fileSchema);
export const Share = mongoose.models.Share || model('Share', shareSchema);
export const Activity = mongoose.models.Activity || model('Activity', activitySchema);
