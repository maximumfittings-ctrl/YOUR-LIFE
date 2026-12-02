import React, { useState } from 'react';
import { ShieldCheck, User, Wrench, X, RefreshCw } from 'lucide-react';
import type { AppMode, Language } from '../types';
import { t } from '../i18n';
import { DEMO_ACCOUNTS } from '../services/dataClient';

interface Props {
  lang: Language;
  mode: AppMode;
  open: boolean;
  onClose: () => void;
  onSelectDemoAccount: (uid: string) => void;
  onResetDemoData: () => Promise<void>;
}

export const AuthGateModal: React.FC<Props> = ({
  lang,
  mode,
  open,
  onClose,
  onSelectDemoAccount,
  onResetDemoData,
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!open) return null;

  const handleReset = async () => {
    setBusy('reset');
    setErr(null);
    try {
      await onResetDemoData();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Reset failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'loginTitle')}
    >
      <div className="bg-[#FAF8F4] w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-[#0D3B2E]/15 max-h-[92vh] overflow-y-auto p-5 sm:p-7 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#0D3B2E]/10 pb-4">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">LIFE — YOUR LIFE</p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0D3B2E] mt-1">{t(lang, 'loginTitle')}</h2>
            <p className="text-sm text-[#2C4A3E] mt-1">{t(lang, 'loginSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#0D3B2E]/15 text-[#0D3B2E] hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {err && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {err}
          </div>
        )}

        {/* Strictly Two Login Options: User Login & Provider Login */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-[#0D3B2E]">
                <User className="w-5 h-5 text-[#0F766E]" />
                <h3 className="text-base font-semibold">{t(lang, 'userLoginTitle')}</h3>
              </div>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{t(lang, 'userLoginDesc')}</p>
              <p className="text-xs text-[#0F766E] mt-2">
                {lang === 'hi'
                  ? 'भूमिकाएँ: Receiver · Owner · Tenant'
                  : 'Listing roles: Receiver · Owner · Tenant'}
              </p>
            </div>

          </div>

          <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-[#0D3B2E]">
                <Wrench className="w-5 h-5 text-[#0F766E]" />
                <h3 className="text-base font-semibold">{t(lang, 'providerLoginTitle')}</h3>
              </div>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{t(lang, 'providerLoginDesc')}</p>
              <p className="text-xs text-[#0F766E] mt-2">
                {lang === 'hi'
                  ? 'उपस्थिति नियंत्रण: SERVICE · SECURITY · Agent'
                  : 'Presence controls: SERVICE · SECURITY · Agent'}
              </p>
            </div>

          </div>
        </div>

        {/* Clearly Labelled Demo Mode Fictional Accounts */}
        <div className="bg-white border border-[#0D3B2E]/15 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              <h4 className="text-sm font-semibold text-[#0D3B2E]">{t(lang, 'demoAccountsHeading')}</h4>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:underline min-h-[36px] px-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'Demo डेटा रीसेट करें' : 'Reset Demo Store'}
            </button>
          </div>
          <p className="text-xs text-slate-600">
            {lang === 'hi' ? 'डेमो खाते काल्पनिक हैं।' : 'Choose a fictional account to sign in to the local prototype.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.uid}
                type="button"
                onClick={() => {
                  onSelectDemoAccount(acc.uid);
                  onClose();
                }}
                className="text-left p-3 rounded-xl border border-[#0D3B2E]/15 hover:border-[#0F766E] hover:bg-[#FAF8F4] transition-colors min-h-[56px]"
              >
                <div className="text-sm font-semibold text-[#0D3B2E]">
                  {lang === 'hi' ? acc.labelHi : acc.label}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {acc.accountType === 'user' ? 'User Login' : 'Provider Login'} · {acc.roleHint}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
