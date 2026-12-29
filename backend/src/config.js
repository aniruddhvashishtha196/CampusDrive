export const CONFIG = Object.freeze({
  TENANT_QUOTA_BYTES: 15 * 1024 * 1024,
  SHARE_EXPIRY_MINUTES: 10,
  VERSIONS_KEPT: 3,
  MAX_FILE_BYTES: 15 * 1024 * 1024,
  ALLOWED_MIME_TYPES: [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ],
  ALLOWED_EXTENSIONS: ['.pdf', '.png', '.jpg', '.jpeg', '.docx']
});
