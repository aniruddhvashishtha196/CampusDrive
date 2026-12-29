import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import { Readable } from 'node:stream';
import { randomBytes } from 'node:crypto';
import { CONFIG } from './config.js';
import { User, Tenant, File, Share, Activity } from './models.js';
import { authenticate, requireTenant } from './middleware.js';
import { uploadObject, deleteObject, objectUrl } from './storage.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: 'draft-7', legacyHeaders: false }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: CONFIG.MAX_FILE_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, CONFIG.ALLOWED_MIME_TYPES.includes(file.mimetype) && CONFIG.ALLOWED_EXTENSIONS.includes(ext));
  }
});

const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const cleanUser = user => ({ id: user._id, name: user.name, email: user.email });
const tokenFor = user => jwt.sign({ id: String(user._id), email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
const addActivity = (tenant, user, action, fileName, details = '') =>
  Activity.create({ tenant, user, action, fileName, details });
const usedBytes = tenantFiles => tenantFiles.reduce((sum, f) => sum + f.versions.reduce((n, v) => n + v.bytes, 0), 0);
const formatFile = f => ({
  id: f._id, name: f.name, updatedAt: f.updatedAt,
  versions: f.versions.map(v => ({ id: v._id, bytes: v.bytes, sha256: v.sha256, mimeType: v.mimeType, createdAt: v.createdAt, uploadedBy: v.uploadedBy }))
});

app.get('/health', (_req, res) => res.json({
  status: 'ok',
  roll_no: process.env.ROLL_NO || 'ADD_YOUR_ROLL_NUMBER',
  problem: 3,
  commit: process.env.COMMIT_SHA || 'local-development'
}));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const { name, email, password, tenantName } = req.body;
  if (!name || !email || !password || !tenantName) return res.status(400).json({ message: 'Name, email, password and tenant name are required.' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  const normalizedEmail = email.toLowerCase().trim();
  if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'An account with this email already exists.' });
  const user = await User.create({ name, email: normalizedEmail, passwordHash: await bcrypt.hash(password, 12) });
  const tenant = await Tenant.create({
    name: tenantName,
    inviteCode: randomBytes(4).toString('hex').toUpperCase(),
    members: [{ user: user._id, role: 'owner' }]
  });
  res.status(201).json({ token: tokenFor(user), user: cleanUser(user), tenant: { id: tenant._id, name: tenant.name, inviteCode: tenant.inviteCode, role: 'owner' } });
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(req.body.password || '', user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password.' });
  res.json({ token: tokenFor(user), user: cleanUser(user) });
}));

app.get('/api/auth/me', authenticate, asyncRoute(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: 'User no longer exists.' });
  res.json({ user: cleanUser(user) });
}));

app.get('/api/tenants', authenticate, asyncRoute(async (req, res) => {
  const tenants = await Tenant.find({ 'members.user': req.user.id });
  res.json({ tenants: tenants.map(t => ({ id: t._id, name: t.name, inviteCode: t.members.find(m => String(m.user) === req.user.id)?.role === 'owner' ? t.inviteCode : undefined, role: t.members.find(m => String(m.user) === req.user.id)?.role })) });
}));

app.post('/api/tenants/join', authenticate, asyncRoute(async (req, res) => {
  const code = String(req.body.inviteCode || '').trim().toUpperCase();
  const tenant = await Tenant.findOne({ inviteCode: code });
  if (!tenant) return res.status(404).json({ message: 'Invite code is invalid.' });
  if (tenant.members.some(m => String(m.user) === req.user.id)) return res.status(409).json({ message: 'You are already a member of this tenant.' });
  tenant.members.push({ user: req.user.id, role: 'member' });
  await tenant.save();
  res.json({ tenant: { id: tenant._id, name: tenant.name, role: 'member' } });
}));

app.get('/api/tenants/:id/usage', authenticate, asyncRoute(async (req, res) => {
  const tenant = await Tenant.findById(req.params.id);
  if (!tenant) return res.status(404).json({ message: 'Tenant not found.' });
  if (!tenant.members.some(m => String(m.user) === req.user.id)) return res.status(403).json({ message: 'You do not have access to this tenant.' });
  const files = await File.find({ tenant: tenant._id });
  const used = usedBytes(files);
  res.json({ quota: CONFIG.TENANT_QUOTA_BYTES, used, remaining: Math.max(0, CONFIG.TENANT_QUOTA_BYTES - used), percent: Math.min(100, used / CONFIG.TENANT_QUOTA_BYTES * 100) });
}));

app.get('/api/tenants/:id/activity', authenticate, asyncRoute(async (req, res) => {
  const tenant = await Tenant.findById(req.params.id);
  if (!tenant) return res.status(404).json({ message: 'Tenant not found.' });
  if (!tenant.members.some(m => String(m.user) === req.user.id)) return res.status(403).json({ message: 'You do not have access to this tenant.' });
  const logs = await Activity.find({ tenant: tenant._id }).populate('user', 'name email').sort({ createdAt: -1 }).limit(100);
  res.json({ activity: logs });
}));

app.get('/api/files', authenticate, asyncRoute(async (req, res) => {
  const tenant = await Tenant.findById(req.query.tenantId);
  if (!tenant) return res.status(404).json({ message: 'Tenant not found.' });
  if (!tenant.members.some(m => String(m.user) === req.user.id)) return res.status(403).json({ message: 'You do not have access to this tenant.' });
  const files = await File.find({ tenant: tenant._id }).sort({ updatedAt: -1 });
  res.json({ files: files.map(formatFile) });
}));

app.post('/api/files', authenticate, upload.single('file'), asyncRoute(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose a PDF, PNG, JPG or DOCX file.' });
  const tenant = await Tenant.findById(req.body.tenantId);
  if (!tenant) return res.status(404).json({ message: 'Tenant not found.' });
  if (!tenant.members.some(m => String(m.user) === req.user.id)) return res.status(403).json({ message: 'You do not have access to this tenant.' });
  const safeName = path.basename(req.file.originalname).replace(/[\\x00-\\x1f]/g, '').slice(0, 180);
  const digest = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
  let file = await File.findOne({ tenant: tenant._id, name: safeName });
  const currentFiles = await File.find({ tenant: tenant._id });
  const used = usedBytes(currentFiles);
  const removedBytes = file && file.versions.length >= CONFIG.VERSIONS_KEPT ? file.versions[0].bytes : 0;
  const nextUsed = used - removedBytes + req.file.size;
  if (nextUsed > CONFIG.TENANT_QUOTA_BYTES) {
    return res.status(413).json({ message: `Quota exceeded: currently using ${used} bytes; this upload is ${req.file.size} bytes; oldest version removed would free ${removedBytes} bytes; quota is ${CONFIG.TENANT_QUOTA_BYTES} bytes.`, used, uploadBytes: req.file.size, freedByPruning: removedBytes, quota: CONFIG.TENANT_QUOTA_BYTES });
  }
  const objectId = `${tenant._id}/${crypto.randomUUID()}`;
  const stored = await uploadObject(req.file.buffer, objectId, req.file.mimetype);
  if (!file) file = new File({ tenant: tenant._id, name: safeName, versions: [] });
  file.versions.push({ publicId: stored.public_id, bytes: req.file.size, sha256: digest, originalName: safeName, mimeType: req.file.mimetype, uploadedBy: req.user.id });
  let pruned = [];
  if (file.versions.length > CONFIG.VERSIONS_KEPT) pruned = file.versions.splice(0, file.versions.length - CONFIG.VERSIONS_KEPT);
  await file.save();
  await Promise.all(pruned.map(v => deleteObject(v.publicId)));
  await addActivity(tenant._id, req.user.id, 'upload', safeName, `Uploaded ${req.file.size} bytes; version ${file.versions.length}.`);
  res.status(201).json({ file: formatFile(file), usage: { used: nextUsed, remaining: CONFIG.TENANT_QUOTA_BYTES - nextUsed, quota: CONFIG.TENANT_QUOTA_BYTES } });
}));

async function accessibleFile(fileId, userId) {
  const file = await File.findById(fileId);
  if (!file) return { error: [404, 'File not found.'] };
  const tenant = await Tenant.findById(file.tenant);
  if (!tenant?.members.some(m => String(m.user) === userId)) return { error: [403, 'You do not have access to this file.'] };
  return { file, tenant };
}

app.get('/api/files/:id', authenticate, asyncRoute(async (req, res) => {
  const found = await accessibleFile(req.params.id, req.user.id);
  if (found.error) return res.status(found.error[0]).json({ message: found.error[1] });
  res.json({ file: formatFile(found.file) });
}));

app.get('/api/files/:id/download', authenticate, asyncRoute(async (req, res) => {
  const found = await accessibleFile(req.params.id, req.user.id);
  if (found.error) return res.status(found.error[0]).json({ message: found.error[1] });
  const version = req.query.versionId ? found.file.versions.id(req.query.versionId) : found.file.versions.at(-1);
  if (!version) return res.status(404).json({ message: 'Version not found.' });
  await addActivity(found.tenant._id, req.user.id, 'download', found.file.name, `Downloaded version ${version._id}.`);
  const upstream = await fetch(objectUrl(version.publicId, false));
  if (!upstream.ok) return res.status(502).json({ message: 'Could not retrieve the file from object storage.' });
  res.setHeader('Content-Type', version.mimeType);
  res.setHeader('Content-Length', String(version.bytes));
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(version.originalName)}`);
  Readable.fromWeb(upstream.body).pipe(res);
}));

app.post('/api/files/:id/share', authenticate, asyncRoute(async (req, res) => {
  const found = await accessibleFile(req.params.id, req.user.id);
  if (found.error) return res.status(found.error[0]).json({ message: found.error[1] });
  const version = req.body.versionId ? found.file.versions.id(req.body.versionId) : found.file.versions.at(-1);
  if (!version) return res.status(404).json({ message: 'Version not found.' });
  const token = randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + CONFIG.SHARE_EXPIRY_MINUTES * 60_000);
  await Share.create({ token, file: found.file._id, versionId: version._id, expiresAt, createdBy: req.user.id });
  await addActivity(found.tenant._id, req.user.id, 'share', found.file.name, `Share link expires at ${expiresAt.toISOString()}.`);
  res.status(201).json({ url: `${req.protocol}://${req.get('host')}/s/${token}`, expiresAt });
}));

app.get('/s/:token', asyncRoute(async (req, res) => {
  const share = await Share.findOne({ token: req.params.token });
  if (!share || share.expiresAt <= new Date()) return res.status(410).json({ message: 'This share link has expired or is invalid.' });
  const file = await File.findById(share.file);
  const version = file?.versions.id(share.versionId);
  if (!version) return res.status(410).json({ message: 'The shared file version is no longer available.' });
  const tenant = await Tenant.findById(file.tenant);
  await addActivity(tenant._id, share.createdBy, 'download', file.name, 'Downloaded through a share link.');
  const upstream = await fetch(objectUrl(version.publicId, false));
  if (!upstream.ok) return res.status(502).json({ message: 'Could not retrieve the file from object storage.' });
  res.setHeader('Content-Type', version.mimeType);
  res.setHeader('Content-Length', String(version.bytes));
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(version.originalName)}`);
  return Readable.fromWeb(upstream.body).pipe(res);
}));

app.post('/api/files/:id/restore/:versionId', authenticate, asyncRoute(async (req, res) => {
  const found = await accessibleFile(req.params.id, req.user.id);
  if (found.error) return res.status(found.error[0]).json({ message: found.error[1] });
  const old = found.file.versions.id(req.params.versionId);
  if (!old) return res.status(404).json({ message: 'Version not found.' });
  const files = await File.find({ tenant: found.tenant._id });
  const used = usedBytes(files);
  const removedBytes = found.file.versions.length >= CONFIG.VERSIONS_KEPT ? found.file.versions[0].bytes : 0;
  const nextUsed = used - removedBytes + old.bytes;
  if (nextUsed > CONFIG.TENANT_QUOTA_BYTES) return res.status(413).json({ message: `Quota exceeded: ${used} bytes used; restoring needs ${old.bytes} bytes and pruning frees ${removedBytes} bytes; quota is ${CONFIG.TENANT_QUOTA_BYTES} bytes.` });
  const newId = `${found.tenant._id}/${crypto.randomUUID()}`;
  const result = await uploadObject(await (await fetch(objectUrl(old.publicId, false))).arrayBuffer().then(b => Buffer.from(b)), newId, old.mimeType);
  found.file.versions.push({ publicId: result.public_id, bytes: old.bytes, sha256: old.sha256, originalName: old.originalName, mimeType: old.mimeType, uploadedBy: req.user.id });
  let pruned = [];
  if (found.file.versions.length > CONFIG.VERSIONS_KEPT) pruned = found.file.versions.splice(0, found.file.versions.length - CONFIG.VERSIONS_KEPT);
  await found.file.save();
  await Promise.all(pruned.map(v => deleteObject(v.publicId)));
  await addActivity(found.tenant._id, req.user.id, 'restore', found.file.name, `Restored version ${req.params.versionId}.`);
  res.json({ file: formatFile(found.file) });
}));

app.delete('/api/files/:id', authenticate, asyncRoute(async (req, res) => {
  const found = await accessibleFile(req.params.id, req.user.id);
  if (found.error) return res.status(found.error[0]).json({ message: found.error[1] });
  await Promise.all(found.file.versions.map(v => deleteObject(v.publicId)));
  await Share.deleteMany({ file: found.file._id });
  await File.deleteOne({ _id: found.file._id });
  await addActivity(found.tenant._id, req.user.id, 'delete', found.file.name, 'Deleted file and all stored versions.');
  res.json({ message: 'File and its versions deleted.' });
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'File is larger than the 15 MB upload limit.' });
  if (err.message?.includes('Cloudinary')) return res.status(502).json({ message: 'Object storage error. Please try again.' });
  res.status(500).json({ message: 'Unexpected server error.' });
});

const port = process.env.PORT || 5000;
await mongoose.connect(process.env.MONGODB_URI);
app.listen(port, () => console.log(`CampusDrive API listening on ${port}`));
