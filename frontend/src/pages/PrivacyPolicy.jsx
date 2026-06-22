const PRIVACY_VERSION = 'v1.0-2026-03-18';

const PRIVACY_SECTIONS = [
  {
    title: '1. Data Collection & Permissions',
    body: 'We collect account details (name, email, phone), profile information (photo, business details), and precise location data to facilitate the matching of drivers and lorry owners. We may also request access to your device camera and gallery for profile picture updates and document verification.',
  },
  {
    title: '2. Google Play Data Safety',
    body: 'In compliance with Google Play Store requirements: We do not sell your personal data. We encrypt data in transit using HTTPS. Personal information is collected for app functionality and account management. We provide a way for users to request data deletion through support.',
  },
  {
    title: '3. Why We Use Data',
    body: 'We use personal data to create accounts, match drivers and owners via location services, process bookings and payments, prevent fraud, comply with legal obligations, and improve service quality.',
  },
  {
    title: '3. Sharing and Disclosure',
    body: 'We share only what is necessary with counterparties in a booking, payment providers, cloud/service partners, and legal authorities where required by applicable law.',
  },
  {
    title: '4. Data Retention',
    body: 'We retain records for as long as needed for business operations, legal compliance, dispute handling, and audit obligations, then delete or anonymize where feasible.',
  },
  {
    title: '5. Security Measures',
    body: 'RDA applies reasonable administrative and technical safeguards, but no transmission or storage method is completely risk-free. You should also protect your account credentials.',
  },
  {
    title: '6. Your Rights',
    body: 'Depending on jurisdiction, you may request access, correction, deletion, portability, or restriction of your personal data, subject to legal and operational exceptions.',
  },
  {
    title: '7. Contact and Complaints',
    body: 'For data requests or privacy concerns, contact RDA support. We will review and respond under applicable law and internal compliance timelines.',
  },
  {
    title: '8. Policy Changes',
    body: 'This policy may be updated to reflect legal, technical, or service changes. Continued use after updates indicates acceptance of the revised policy.',
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="min-h-[80vh] py-10 px-4">
      <div className="max-w-4xl mx-auto rounded-2xl p-6 md:p-8" style={{ background: 'rgba(12,0,5,0.8)', border: '1px solid rgba(255,60,80,0.22)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}>
        <h1 className="text-2xl md:text-3xl font-bold" style={{ color: '#ffd0d8' }}>Privacy Policy</h1>
        <p className="mt-2 text-sm" style={{ color: 'rgba(255,220,228,0.78)' }}>Effective date: March 18, 2026 | Version: {PRIVACY_VERSION}</p>

        <div className="mt-6 space-y-3">
          {PRIVACY_SECTIONS.map((section) => (
            <section key={section.title} className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,60,80,0.16)' }}>
              <h2 className="text-sm md:text-base font-semibold" style={{ color: '#ffc2cc' }}>{section.title}</h2>
              <p className="mt-1 text-sm leading-relaxed" style={{ color: 'rgba(255,230,235,0.9)' }}>{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
