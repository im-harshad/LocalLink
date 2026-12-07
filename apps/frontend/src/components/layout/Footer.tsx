import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[var(--ll-border)] bg-[var(--ll-primary)] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <MapPin className="h-5 w-5 text-[#4F8CFF]" />
              <span className="text-lg font-bold">LocalLink</span>
            </div>
            <p className="text-sm text-slate-400">
              Discover. Connect. Get Things Done. Your trusted hyperlocal services marketplace across
              all cities and pincodes in India.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Marketplace</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/explore" className="hover:text-white">
                  Explore Services
                </Link>
              </li>
              <li>
                <Link to="/providers" className="hover:text-white">
                  Provider Directory
                </Link>
              </li>
              <li>
                <Link to="/register/provider" className="hover:text-white">
                  Become a Provider
                </Link>
              </li>
              <li>
                <Link to="/register/customer" className="hover:text-white">
                  Customer Sign Up
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Support & Legal</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-white">
                  About LocalLink
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white">
                  Help & FAQ
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Pan-India Coverage</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>Available Across All Indian States</li>
              <li>Metro Cities, Tier-2 & Tier-3 Towns</li>
              <li>Search by Any 6-Digit Pincode</li>
              <li>Verified Local Professionals Near You</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-700/60 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} LocalLink Technologies India. All rights reserved.</p>
          <p>Built for verified hyperlocal professionals across India.</p>
        </div>
      </div>
    </footer>
  );
}
