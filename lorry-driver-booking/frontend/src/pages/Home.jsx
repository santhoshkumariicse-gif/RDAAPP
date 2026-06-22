import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Truck, Search, ShieldCheck, 
  Star, Bell, 
  Zap, Award 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: Search, title: 'Smart Search', desc: 'Filter drivers by location, license type, and availability in seconds.' },
  { icon: ShieldCheck, title: 'Verified Drivers', desc: 'All drivers are license-verified and background checked for your peace of mind.' },
  { icon: Star, title: 'Ratings & Reviews', desc: 'Make informed decisions with real feedback from fellow lorry owners.' },
  { icon: Zap, title: 'Real-time Updates', desc: 'Live booking tracking and instant notifications powered by Socket.io.' },
  { icon: Bell, title: 'Smart Alerts', desc: 'Instant push & email alerts for bookings, confirmations, and milestones.' },
  { icon: Award, title: 'Premium Drivers', desc: 'Get access to our top-rated featured drivers for sensitive cargo.' },
];

const STATS = [
  { value: '2k+', label: 'Verified Drivers' },
  { value: '5k+', label: 'Successful Trips' },
  { value: '500+', label: 'Transport Hubs' },
  { value: '4.9★', label: 'Safety Rating' },
];

export default function Home() {
  const { user } = useAuth();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3
      }
    }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  return (
    <div className="overflow-hidden min-h-screen bg-[#080b10] grid-bg">
      {/* Hero Section */}
      <section className="relative pt-24 md:pt-32 pb-16 md:pb-20 px-4">
        {/* Glow Effects */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-600/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-pink-600/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] md:text-xs mb-6 md:mb-8 font-semibold uppercase tracking-widest border border-red-500/30 bg-red-500/10 text-red-400"
          >
            <Truck className="w-4 h-4" />
            Next-Gen Driver Booking Platform
          </motion.div>
          
          <motion.h1 
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-4xl sm:text-5xl md:text-8xl font-black leading-[1.05] mb-6 md:mb-8 tracking-tighter max-w-4xl mx-auto"
          >
            On-Demand Drivers <br />
            <span className="text-gradient">Faster Than Ever.</span>
          </motion.h1>

          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="text-base md:text-xl max-w-2xl mx-auto mb-10 md:mb-12 text-slate-400 font-medium leading-relaxed px-1"
          >
            Empower your logistics business with a seamless marketplace. Vetted professionals, 
            real-time tracking, and instant bookings at your fingertips.
          </motion.p>

          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="flex flex-col sm:flex-row gap-3 sm:gap-6 justify-center max-w-xl mx-auto"
          >
            <Link
              to="/drivers"
              className="group relative w-full sm:w-auto px-8 py-4 font-bold text-white rounded-2xl overflow-hidden transition-all hover:scale-105 active:scale-95"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-rose-600 group-hover:from-red-500 group-hover:to-rose-500 transition-all" />
              <div className="relative flex items-center justify-center gap-2">
                Find a Driver <Search className="w-5 h-5" />
              </div>
            </Link>

            {!user && (
              <Link
                to="/register"
                className="btn-secondary w-full sm:w-auto px-8 py-4 font-bold rounded-2xl border-white/10 hover:border-red-500/50 flex items-center justify-center gap-2"
              >
                Get Started Free <Zap className="w-5 h-5 text-red-400" />
              </Link>
            )}
          </motion.div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="py-10 md:py-12 border-y border-white/5 bg-black/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
          {STATS.map((stat, i) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <div className="text-3xl md:text-4xl font-extrabold text-white mb-1">{stat.value}</div>
              <div className="text-xs font-bold uppercase tracking-widest text-slate-500">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 md:py-32 px-4 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14 md:mb-24">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-red-500 mb-4">The Platform</h2>
            <h3 className="text-2xl sm:text-3xl md:text-6xl font-black text-white tracking-tight max-w-4xl mx-auto">
              Powerful Features <br />
              <span className="text-slate-500">for Modern Logistics.</span>
            </h3>
          </div>

          <motion.div 
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8"
          >
            {FEATURES.map((feature) => (
              <motion.div 
                key={feature.title}
                variants={item}
                className="glass-panel premium-border p-6 md:p-8 rounded-[28px] md:rounded-[32px] group hover:bg-white/5 transition-colors"
              >
                <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
                  <feature.icon className="w-7 h-7 text-red-500" />
                </div>
                <h4 className="text-xl font-bold text-white mb-3">{feature.title}</h4>
                <p className="text-slate-400 leading-relaxed text-sm">
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Trust Quote / Banner */}
      <section className="py-16 md:py-24 px-4 bg-gradient-to-b from-transparent to-red-600/5">
        <div className="max-w-4xl mx-auto text-center border border-white/5 bg-white/5 backdrop-blur-sm p-6 md:p-12 rounded-[32px] md:rounded-[48px] premium-border">
          <div className="flex justify-center mb-8">
            <div className="flex gap-1">
              {[1,2,3,4,5].map(i => <Star key={i} className="w-6 h-6 fill-red-500 text-red-500" />)}
            </div>
          </div>
          <blockquote className="text-xl md:text-4xl font-bold text-white mb-6 md:mb-8 tracking-tight italic">
            "This platform transformed how we manage driver shortages. It's fast, reliable, and highly profitable for our fleet operations."
          </blockquote>
          <cite className="font-bold text-red-500 uppercase tracking-widest text-sm not-italic">— Logistics Director, Global Freight Co.</cite>
        </div>
      </section>

      {/* CTA Section */}
      {!user && (
        <section className="py-20 md:py-32 px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-red-600/10 blur-[150px] pointer-events-none translate-y-1/2" />
          <div className="max-w-7xl mx-auto bg-gradient-to-br from-red-600 to-rose-700 rounded-[32px] md:rounded-[48px] p-8 md:p-24 text-center relative z-10 overflow-hidden shadow-2xl shadow-red-600/20">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            
            <h2 className="text-3xl sm:text-4xl md:text-7xl font-black text-white mb-6 md:mb-8 tracking-tighter max-w-4xl mx-auto">
              Ready to scaling <br className="hidden md:block"/> your business?
            </h2>
            <p className="text-red-100 text-base md:text-xl max-w-2xl mx-auto mb-8 md:mb-12 font-medium">
              Join the future of lorry driver booking. Sign up today and experience the difference.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 justify-center max-w-xl mx-auto">
              <Link to="/register" className="w-full sm:w-auto px-12 py-5 bg-white text-red-600 font-black rounded-2xl hover:bg-slate-100 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-black/20">
                Register Now
              </Link>
              <Link to="/login" className="w-full sm:w-auto px-12 py-5 bg-red-800 text-white font-black rounded-2xl hover:bg-black/20 transition-all hover:scale-105 active:scale-95 border border-white/20">
                Log In
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Footer Minimal */}
      <footer className="py-12 px-4 border-t border-white/5 text-center">
        <div className="max-w-7xl mx-auto text-slate-500 text-xs font-bold uppercase tracking-widest">
          © 2026 RDA LOGISTICS NETWORK. ALL RIGHTS RESERVED.
        </div>
      </footer>
    </div>
  );
}
