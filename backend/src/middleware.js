import jwt from 'jsonwebtoken';
import { Tenant } from './models.js';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Authentication required.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

export async function requireTenant(req, res, next) {
  try {
    const tenantId = req.params.tenantId || req.params.id || req.body.tenantId || req.query.tenantId;
    if (!tenantId) return res.status(400).json({ message: 'tenantId is required.' });
    const tenant = await Tenant.findById(tenantId);
    if (!tenant) return res.status(404).json({ message: 'Tenant not found.' });
    const member = tenant.members.find(m => String(m.user) === req.user.id);
    if (!member) return res.status(403).json({ message: 'You do not have access to this tenant.' });
    req.tenant = tenant;
    req.member = member;
    next();
  } catch (error) { next(error); }
}

export function requireOwner(req, res, next) {
  if (req.member?.role !== 'owner') return res.status(403).json({ message: 'Only the tenant owner can do this.' });
  next();
}
