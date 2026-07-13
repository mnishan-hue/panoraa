import { Link } from "wouter";
import { Star, ArrowLeft } from "lucide-react";

export default function Terms() {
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
          <h1 className="font-['Space_Grotesk'] text-4xl font-bold mb-3">Terms of Service</h1>
          <p className="text-white/40 text-sm">Last updated: June 2026</p>
        </div>

        <div className="prose prose-invert max-w-none space-y-10 text-white/70 leading-relaxed">

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">1. Acceptance of Terms</h2>
            <p>By creating an account or using Panoraa ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not use the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">2. Description of Service</h2>
            <p>Panoraa is a real-time aerospace tracking platform that allows users to monitor aircraft positions, satellite orbits, and ISS passes, and optionally project this data onto surfaces using a projector. The Service is provided for personal, non-commercial, educational, and hobbyist purposes.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">3. Accounts</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>You must create an account to access Projection Mode and personalised features</li>
              <li>You are responsible for maintaining the security of your account credentials</li>
              <li>You must provide accurate information during registration</li>
              <li>One account per person — automated account creation is prohibited</li>
              <li>You must be at least 13 years of age to use the Service</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">4. Subscription Plans & Free Trial</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong className="text-white">Free Trial</strong> — New users receive 1 hour of Projection Mode at no cost. This trial is one-time and non-transferable</li>
              <li><strong className="text-white">Monthly Plan</strong> — ₹249/month, billed monthly, provides unlimited Projection Mode access</li>
              <li><strong className="text-white">Yearly Plan</strong> — ₹2000/year, billed annually, provides unlimited Projection Mode access</li>
              <li>Subscriptions auto-renew unless cancelled before the renewal date</li>
              <li>Prices are in Indian Rupees (INR) and inclusive of applicable taxes</li>
              <li>Plan changes take effect at the next billing cycle</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">5. Payments & Refunds</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>All payments are processed by Razorpay and are subject to their terms</li>
              <li>Subscription fees are non-refundable except where required by applicable law</li>
              <li>If a payment fails, your subscription will be paused. Access will resume once payment is resolved</li>
              <li>For billing disputes, contact us within 30 days of the charge</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">6. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul className="list-disc pl-6 mt-3 space-y-2">
              <li>Use the Service for any unlawful purpose or in violation of aviation regulations</li>
              <li>Attempt to reverse-engineer, scrape, or circumvent the Service's access controls</li>
              <li>Share subscription access with other users</li>
              <li>Use aircraft position data to interfere with air traffic or navigation</li>
              <li>Attempt to overload, hack, or disrupt our servers</li>
              <li>Create multiple accounts to exploit the free trial</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">7. Data Accuracy Disclaimer</h2>
            <p>Aircraft position data is sourced from public ADS-B networks (airplanes.live) and may be delayed, incomplete, or inaccurate. Satellite orbital data is sourced from CelesTrak TLEs and is an approximation. <strong className="text-white">Panoraa data must not be used for flight safety, navigation, or air traffic control purposes.</strong> Always rely on official DGCA/FAA/Eurocontrol sources for safety-critical information.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">8. Intellectual Property</h2>
            <p>All Panoraa software, design, and branding is owned by Panoraa. The underlying flight data and satellite data is sourced from public third-party feeds and is subject to their respective terms. You may not reproduce or redistribute Panoraa's interface or code without written permission.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">9. Limitation of Liability</h2>
            <p>Panoraa is provided "as is" without warranty of any kind. To the maximum extent permitted by law, Panoraa shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the Service, including loss of data or interruption of service.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">10. Termination</h2>
            <p>We reserve the right to suspend or terminate your account if you violate these Terms. You may cancel your account at any time by contacting us. Upon termination, your access to paid features will end at the close of the current billing period.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">11. Governing Law</h2>
            <p>These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in Bengaluru, Karnataka, India.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white font-['Space_Grotesk'] mb-3">12. Contact</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>Email: <a href="mailto:contactusplanoraa@gmail.com" className="text-purple-400 hover:text-purple-300">contactusplanoraa@gmail.com</a></li>
              <li>WhatsApp: <a href="https://wa.me/918310260793" target="_blank" rel="noreferrer" className="text-purple-400 hover:text-purple-300">+91 83102 60793</a></li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
