'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Trophy } from 'lucide-react';

export const primaryButton =
  'w-full py-3 min-h-[46px] rounded-full bg-[#06A858] hover:bg-[#08BD64] active:scale-[0.99] disabled:opacity-60 text-white text-sm font-semibold tracking-wide shadow-[0_10px_28px_-8px_rgba(6,168,88,0.55)] transition-all';

/** The dark split screen shared by sign-in, password recovery and password reset. */
export const AuthShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    className="min-h-screen w-full overflow-x-hidden flex flex-col"
    style={{
      backgroundColor: '#070B09',
      backgroundImage:
        'radial-gradient(circle at 10% 92%, rgba(15, 118, 66, 0.52) 0%, rgba(10, 54, 34, 0.24) 36%, transparent 62%), radial-gradient(circle at 99% 55%, rgba(15, 118, 66, 0.28) 0%, transparent 26%)',
    }}
  >
    <div className="flex-1 w-full grid md:grid-cols-2 items-stretch min-h-screen">
      {/* Edge-to-edge stadium photo: a header on phones, the right half on larger screens */}
      <div className="h-44 md:h-auto md:order-2 relative overflow-hidden bg-[#0B192C]">
        <Image
          src="/images/stadium-arena.jpg"
          alt="Stadium football match under evening floodlights"
          fill
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B09] via-[#070B09]/25 to-transparent md:from-[#070B09]/35 md:via-transparent md:to-[#070B09]/10" />
      </div>

      <main className="p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative z-10">
        <div className="flex flex-col items-start gap-2.5">
          <Link
            href="/"
            aria-label="Back to public website"
            className="inline-flex items-center justify-center w-9 h-9 -ml-2 rounded-lg text-[#8B9B94] hover:text-white hover:bg-[#16201C] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Link href="/" className="inline-flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[#0F5132]/45 border border-[#10B981]/45 flex items-center justify-center shadow-[0_0_18px_rgba(16,185,129,0.22)]">
              <Trophy className="w-4 h-4 text-[#10B981]" />
            </span>
            <span className="font-display font-semibold text-[15px] tracking-tight text-white group-hover:text-[#A7F3D0] transition-colors">
              HargeisaScore
            </span>
          </Link>
        </div>
        <div className="w-full max-w-[340px] mx-auto my-auto py-8 md:py-6">{children}</div>
        <div className="h-4" aria-hidden="true" />
      </main>
    </div>
  </div>
);

export const AuthHeading: React.FC<{ icon: React.ReactNode; title: string; text: string }> = ({ icon, title, text }) => (
  <>
    <div className="flex justify-center">
      <div className="w-14 h-14 rounded-full bg-[#0F5132]/25 border border-[#10B981]/35 flex items-center justify-center shadow-[0_0_26px_rgba(16,185,129,0.2)]">
        <div className="w-9 h-9 rounded-full bg-[#0D8A4D] flex items-center justify-center text-white">{icon}</div>
      </div>
    </div>
    <div className="text-center mt-5">
      <h1 className="text-[24px] font-display font-bold text-white tracking-tight">{title}</h1>
      <p className="text-[13px] text-[#8B9B94] mt-1.5 leading-relaxed">{text}</p>
    </div>
  </>
);

export const AuthError: React.FC<{ message: string }> = ({ message }) =>
  message ? (
    <div
      role="alert"
      className="mt-5 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#7F1D1D]/35 border border-[#EF4444]/40 text-xs text-[#FECACA]"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" />
      <span>{message}</span>
    </div>
  ) : null;

export const AuthField: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; trailing?: React.ReactNode }
> = ({ id, label, trailing, ...input }) => (
  <div>
    <label htmlFor={id} className="block text-xs font-medium text-[#8B9B94] mb-1.5">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        {...input}
        className={`w-full pl-4 ${trailing ? 'pr-11' : 'pr-4'} py-2.5 min-h-[44px] rounded-xl bg-[#16201C]/90 border border-[#24322B] text-sm text-white placeholder:text-[#6B7C74] focus:bg-[#1A2621] focus:outline-none focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 transition-all`}
      />
      {trailing}
    </div>
  </div>
);
