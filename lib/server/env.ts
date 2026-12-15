import "server-only";

const read = (name: string) => process.env[name]?.trim() ?? "";

const required = (name: string) => {
  const v = read(name);
  if (!v) throw new Error(`Missing environment variable: ${name}`);
  return v;
};

export const env = {
  get supabaseUrl() {
    return required("NEXT_PUBLIC_SUPABASE_URL");
  },
  get supabaseSecretKey() {
    return required("SUPABASE_SECRET_KEY");
  },
  get imagekitPrivateKey() {
    return required("IMAGEKIT_PRIVATE_KEY");
  },
  get imagekitPublicKey() {
    return required("NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY");
  },
  get imagekitUrlEndpoint() {
    return required("NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT");
  },
  /** Razorpay keys. Optional: without them checkout offers Cash on Delivery only. */
  get razorpayKeyId() {
    return read("RAZORPAY_KEY_ID");
  },
  get razorpayKeySecret() {
    return read("RAZORPAY_KEY_SECRET");
  },
  /** Set in Razorpay Dashboard > Settings > Webhooks, and here. */
  get razorpayWebhookSecret() {
    return read("RAZORPAY_WEBHOOK_SECRET");
  },
  /** Shiprocket API user (Shiprocket > Settings > API). Optional: without it orders are shipped by hand. */
  get shiprocketEmail() {
    return read("SHIPROCKET_API_EMAIL");
  },
  get shiprocketPassword() {
    return read("SHIPROCKET_API_PASSWORD");
  },
  /** The pickup address's name in Shiprocket > Settings > Pickup Addresses. */
  get shiprocketPickupLocation() {
    return read("SHIPROCKET_PICKUP_LOCATION");
  },
  get shiprocketChannelId() {
    return Number(read("SHIPROCKET_CHANNEL_ID")) || null;
  },
  /** Shiprocket sends it back in the x-api-key header of every webhook. */
  get shiprocketWebhookSecret() {
    return read("SHIPROCKET_WEBHOOK_SECRET");
  },
  /** Brevo transactional email. Optional: without it no emails are sent. */
  get brevoApiKey() {
    return read("BREVO_API_KEY");
  },
  /** "Name<email@domain>" or just the email; the address must be a sender verified in Brevo. */
  get brevoSender() {
    return read("BREVO_SENDER_MAIL");
  },
  /** Signs admin and customer login cookies. At least 32 characters. */
  get jwtSecret() {
    const s = required("JWT_SECRET");
    if (s.length < 32) throw new Error("JWT_SECRET must be at least 32 characters long.");
    return s;
  },
};
