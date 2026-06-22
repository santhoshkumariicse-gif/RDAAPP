const TERMS_VERSION = 'v1.0-2026-03-18';

const TERMS_SECTIONS = [
  {
    title: '1. Platform Role',
    body: 'RDA provides a digital platform to connect lorry owners and drivers. Unless separately agreed in writing, RDA is not the direct transporter, carrier, or employer for jobs arranged through the app.',
  },
  {
    title: '2. Account Integrity',
    body: 'You agree to provide accurate account details, maintain valid contact information, and keep your credentials confidential. You are responsible for actions performed from your account.',
  },
  {
    title: '3. Legal and Safety Compliance',
    body: 'Drivers and owners must hold all required licenses, registrations, permits, and insurance. You must follow applicable transport, road safety, labor, and tax laws in your operating region.',
  },
  {
    title: '4. Booking and Payment Records',
    body: 'Booking confirmations, cancellations, status updates, and wallet transactions shown in the platform are treated as primary service records, subject to correction for clear technical errors.',
  },
  {
    title: '5. Prohibited Conduct',
    body: 'Fraud, misrepresentation, harassment, unlawful goods transport, tampering, unauthorized access, and abuse of payment or review systems are strictly prohibited.',
  },
  {
    title: '6. Limitation of Liability',
    body: 'To the fullest extent allowed by law, RDA is not liable for indirect, incidental, special, consequential, or punitive losses. Aggregate liability is limited to service fees paid through the platform in the prior three months.',
  },
  {
    title: '7. Suspension and Termination',
    body: 'RDA may suspend, restrict, or terminate accounts for legal violations, safety risks, policy breaches, fraud indicators, or operational misuse, with or without prior notice when urgently required.',
  },
  {
    title: '8. Governing Law',
    body: 'These Terms and your use of the RDA platform are governed by and construed in accordance with the laws of India. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts in [Your City/State].',
  },
  {
    title: '9. Changes to Terms',
    body: 'RDA may revise these terms for legal, regulatory, or service updates. Continued use after updates means acceptance of the revised version from its effective date.',
  },
];

export default function TermsAndConditions() {
  return (
    <div className="min-h-[80vh] py-10 px-4">
      <div className="max-w-4xl mx-auto rounded-2xl p-6 md:p-8" style={{ background: 'rgba(12,0,5,0.8)', border: '1px solid rgba(255,60,80,0.22)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}>
        <h1 className="text-2xl md:text-3xl font-bold" style={{ color: '#ffd0d8' }}>Terms and Conditions</h1>
        <p className="mt-2 text-sm" style={{ color: 'rgba(255,220,228,0.78)' }}>Effective date: March 18, 2026 | Version: {TERMS_VERSION}</p>

        <div className="mt-6 space-y-3">
          {TERMS_SECTIONS.map((section) => (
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
