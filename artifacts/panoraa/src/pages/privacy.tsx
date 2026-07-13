import { Link } from "wouter";
import { Star, ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#080b14] text-white">
      <header className="border-b border-white/5 px-6 py-5">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center">
              <Star className="w-4 h-4 text-white fill-white" />
            </div>
            <span className="font-['Space_Grotesk'] font-bold text-lg tracking-tight">PANORAA</span>
          </div>
          <Link href="/" className="flex items-center gap-2 text-sm text-white/50 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-12">
          <h1 className="font-['Space_Grotesk'] text-4xl font-bold mb-3">Privacy Policy</h1>
          <p className="text-white/40 text-sm">Last updated: June 2026</p>
        </div>

        <div className="prose prose-invert max-w-none space-y-10 text-white/70 leading-relaxed">

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">1. What We Collect</h2>
            <p>When you use Panoraa, we collect the following categories of data:</p>
            <ul className="list-disc pl-6 mt-3 space-y-2">
              <li><strong className="text-white">Account information</strong> — your name, email address, and profile picture provided via sign-in (Google or email). This is managed by Clerk, our authentication provider.</li>
              <li><strong className="text-white">Onboarding preferences</strong> — your answers to setup questions (user type, use case, tracking location, projector availability). These personalise your experience and are stored in our database.</li>
              <li><strong className="text-white">Location data</strong> — your city/region coordinates used to calculate aircraft and satellite visibility. This is entered by you manually or from your browser with your permission. We do not track your precise GPS location automatically.</li>
              <li><strong className="text-white">Projection session data</strong> — when you use Projection Mode, we log session start/end times, duration, and settings to enforce your subscription limits and improve the product.</li>
              <li><strong className="text-white">Payment information</strong> — handled entirely by Razorpay. We store order IDs, payment IDs, and subscription status, but never your card details or bank credentials.</li>
              <li><strong className="text-white">Usage analytics</strong> — total projection minutes, last login time, and session history to power your account dashboard.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">2. How We Use Your Data</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>To provide and personalise the Panoraa service</li>
              <li>To enforce subscription limits (free trial: 1 hour, paid plans: unlimited)</li>
              <li>To process payments and send billing-related communications</li>
              <li>To improve the product based on aggregate usage patterns</li>
              <li>To respond to support requests submitted via email or WhatsApp</li>
            </ul>
            <p className="mt-3">We do not sell your personal data to any third party. We do not use your data for advertising.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">3. Third-Party Services</h2>
            <p>Panoraa integrates with the following third-party services. Each has its own privacy policy:</p>
            <ul className="list-disc pl-6 mt-3 space-y-2">
              <li><strong className="text-white">Clerk</strong> — authentication and user identity management</li>
              <li><strong className="text-white">Razorpay</strong> — payment processing (India). Razorpay may collect billing information per their RBI compliance requirements</li>
              <li><strong className="text-white">airplanes.live / ADS-B Exchange</strong> — live aircraft position data. No personal data is sent to them</li>
              <li><strong className="text-white">CelesTrak</strong> — satellite TLE data. No personal data is sent</li>
              <li><strong className="text-white">adsbdb.com / planespotters.net</strong> — aircraft enrichment and photos. No personal data is sent</li>
              <li><strong className="text-white">Nominatim / OpenStreetMap</strong> — location geocoding. Your search query (city name) is sent</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">4. Data Retention</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Account data is retained as long as your account is active</li>
              <li>Projection session logs are retained for 12 months</li>
              <li>Payment records are retained for 7 years as required by Indian financial regulations</li>
              <li>You may request deletion of your account and personal data by contacting us at <a href="mailto:contactusplanoraa@gmail.com" className="text-purple-400 hover:text-purple-300">contactusplanoraa@gmail.com</a></li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">5. Cookies & Local Storage</h2>
            <p>Panoraa uses browser local storage to remember your location preferences (city name, coordinates) between sessions. We use session cookies set by Clerk for authentication. We do not use advertising or tracking cookies.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">6. Security</h2>
            <p>All data is transmitted over HTTPS. Passwords for admin accounts are stored as bcrypt hashes. Payment signatures are verified using Razorpay's HMAC-SHA256 webhook verification. We never log or store raw payment credentials.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">7. Children's Privacy</h2>
            <p>Panoraa is not directed at children under the age of 13. We do not knowingly collect personal data from children. If you believe a child has provided us with personal information, please contact us immediately.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">8. Changes to This Policy</h2>
            <p>We may update this policy periodically. Material changes will be communicated via email or an in-app notice. Continued use of Panoraa after changes constitutes acceptance of the updated policy.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">9. Contact</h2>
            <p>For privacy-related questions or data deletion requests:</p>
            <ul className="list-disc pl-6 mt-3 space-y-1">
              <li>Email: <a href="mailto:contactusplanoraa@gmail.com" className="text-purple-400 hover:text-purple-300">contactusplanoraa@gmail.com</a></li>
              <li>WhatsApp: <a href="https://wa.me/918310260793" target="_blank" rel="noreferrer" className="text-purple-400 hover:text-purple-300">+91 83102 60793</a></li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
