import { useState } from 'react';
import {
  X,
  Sparkles,
  Check,
  ShieldCheck,
  CreditCard,
  Zap,
  Lock,
  ArrowRight,
  Info
} from 'lucide-react';

const BENEFITS = [
  'Unlimited AI Resume Analysis',
  'Advanced Job Matching',
  'Detailed Skill Gap Insights',
  'Smart Resume Suggestions',
  'Resume Score Improvement Tips',
  'Priority Career Insights',
  'Download Detailed Analysis Reports',
];

export default function UpgradeModal({ isOpen, onClose }) {
  const [step, setStep] = useState('plan'); // 'plan' | 'checkout' | 'demo_notice'
  const [selectedMethod, setSelectedMethod] = useState('upi');

  if (!isOpen) return null;

  const handleClose = () => {
    setStep('plan');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0F172A]/65 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={handleClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-[#E8EAF2] overflow-hidden z-10 animate-fade-in">
        {/* Top Gradient Header */}
        <div className="relative bg-gradient-to-br from-[#111827] via-[#1E1B4B] to-[#312E81] px-7 py-6 text-white overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#635BFF]/25 blur-2xl pointer-events-none" />
          <div className="absolute right-8 bottom-2 w-24 h-24 rounded-full bg-[#14B8A6]/20 blur-xl pointer-events-none" />

          <div className="flex items-start justify-between gap-4 relative z-10">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-purple-200 border border-white/15 mb-3">
                <Sparkles className="w-3.5 h-3.5 text-[#14B8A6]" />
                PREMIUM SUBSCRIPTION
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                CareerMatch AI Premium
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Unlock the full power of AI career intelligence.
              </p>
            </div>

            <button
              onClick={handleClose}
              className="p-2 rounded-full bg-white/10 text-slate-300 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pricing Badge */}
          <div className="mt-5 pt-4 border-t border-white/10 flex items-baseline gap-2 relative z-10">
            <span className="text-3xl sm:text-4xl font-extrabold text-white">₹500</span>
            <span className="text-sm font-medium text-purple-200">/ Month</span>
            <span className="ml-auto text-xs font-semibold px-2.5 py-1 rounded-full bg-[#14B8A6]/20 text-[#5EEAD4] border border-[#14B8A6]/30">
              Cancel Anytime
            </span>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 sm:p-7">
          {step === 'plan' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-[#172033] uppercase tracking-wider mb-3.5">
                  Included Premium Benefits
                </h3>
                <ul className="space-y-3">
                  {BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-3 text-[15px] text-[#172033] font-medium">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2] flex items-center gap-3 text-xs text-[#64748B]">
                <ShieldCheck className="w-5 h-5 text-[#635BFF] shrink-0" />
                <span>
                  Instant access to all AI career optimization tools. Demo checkout environment enabled.
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={handleClose}
                  className="h-11 px-5 rounded-xl border border-[#E8EAF2] text-sm font-semibold text-[#64748B] hover:text-[#172033] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Maybe Later
                </button>
                <button
                  onClick={() => setStep('checkout')}
                  className="flex-1 h-11 px-6 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-sm font-bold shadow-lg shadow-[#635BFF]/25 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 fill-current" />
                  <span>Upgrade Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 'checkout' && (
            <div className="space-y-5 animate-fade-in">
              {/* Demo Checkout Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong className="font-bold block">Demo Checkout Mode</strong>
                  No real payment gateway is connected yet. No real money will be charged.
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#172033] mb-2.5">
                  Select Demo Payment Method
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'upi', label: 'UPI / QR (Demo)' },
                    { id: 'card', label: 'Credit / Debit Card' },
                  ].map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethod(method.id)}
                      className={`h-11 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        selectedMethod === method.id
                          ? 'border-[#635BFF] bg-[#EEF2FF] text-[#635BFF]'
                          : 'border-[#E8EAF2] bg-white text-[#64748B] hover:border-slate-300'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>{method.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2] space-y-2 text-sm">
                <div className="flex justify-between text-[#64748B]">
                  <span>CareerMatch AI Premium (Monthly)</span>
                  <span className="font-semibold text-[#172033]">₹500.00</span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>Taxes & Fees (Demo)</span>
                  <span className="font-semibold text-[#172033]">₹0.00</span>
                </div>
                <div className="pt-2 border-t border-[#E8EAF2] flex justify-between font-bold text-base text-[#172033]">
                  <span>Total Payable (Demo)</span>
                  <span className="text-[#635BFF]">₹500 / Month</span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('plan')}
                  className="h-11 px-5 rounded-xl border border-[#E8EAF2] text-sm font-semibold text-[#64748B] hover:text-[#172033] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep('demo_notice')}
                  className="flex-1 h-11 px-6 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-sm font-bold shadow-lg shadow-[#635BFF]/25 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Proceed in Demo Checkout</span>
                </button>
              </div>
            </div>
          )}

          {step === 'demo_notice' && (
            <div className="text-center space-y-5 py-3 animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-xs">
                <Info className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                  Demo Checkout Sandbox
                </span>
                <h3 className="text-xl font-extrabold text-[#172033]">
                  Payment Gateway Not Connected Yet
                </h3>
                <p className="text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
                  This is a clearly labelled <strong>Demo Checkout</strong> for the <strong>CareerMatch AI Premium (₹500 / Month)</strong> plan. No real payment has been processed or charged. Connect your backend payment gateway (e.g., Razorpay or Stripe) to enable live billing.
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('plan')}
                  className="h-11 px-5 rounded-xl border border-[#E8EAF2] text-sm font-semibold text-[#172033] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  View Plan Details
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="h-11 px-6 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] text-white text-sm font-bold shadow-md shadow-[#635BFF]/25 transition-all cursor-pointer"
                >
                  Return to Workspace
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
