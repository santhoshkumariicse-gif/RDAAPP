const REQUIRED_ENV_VARS = ['DATABASE_URL', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];

const OPTIONAL_ENV_VARS = ['CLIENT_URL', 'CLIENT_URLS', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'GOOGLE_CLIENT_ID', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_FRUGAL_MODEL', 'AI_FRUGAL_MODE', 'AI_MAX_HISTORY_MESSAGES', 'AI_MAX_INPUT_CHARS', 'AI_MAX_OUTPUT_TOKENS', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'ENTRA_CLIENT_ID', 'ENTRA_TENANT_ID'];

const validateEnvironment = () => {
  const missingRequired = REQUIRED_ENV_VARS.filter((name) => !String(process.env[name] || '').trim());

  if (missingRequired.length > 0) {
    const allowPartial = String(process.env.ALLOW_START_WITHOUT_DB || '').toLowerCase() === 'true';
    if (allowPartial) {
      console.warn(`Missing environment variables (continuing): ${missingRequired.join(', ')}`);
      return;
    }
    throw new Error(`Missing required environment variables: ${missingRequired.join(', ')}`);
  }

  const jwtSecret = String(process.env.JWT_SECRET || '').trim();
  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  const missingOptional = OPTIONAL_ENV_VARS.filter((name) => !String(process.env[name] || '').trim());
  if (missingOptional.length > 0 && process.env.NODE_ENV === 'production') {
    console.warn(`Optional environment variables not set: ${missingOptional.join(', ')}`);
  }
};

module.exports = {
  validateEnvironment,
};