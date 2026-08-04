"use client"

import * as React from "react"
import { Shield, Lock, CreditCard, Radio, Globe } from "lucide-react"

import { RegistrationForm } from "@/components/RegistrationForm"
import { SignInForm } from "@/components/SignInForm"
import { PasskeyModal } from "@/components/PasskeyModal"

type AuthMode = "signup" | "signin"

export default function Home() {
  const [authMode, setAuthMode] = React.useState<AuthMode>("signup")
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [customerName, setCustomerName] = React.useState("")

  const handleRegistrationSuccess = (name: string) => {
    setCustomerName(name)
    sessionStorage.setItem("trustpass_customer_name", name)
    setIsModalOpen(true)
  }

  return (
    <div className="min-h-screen w-full relative bg-background text-foreground flex flex-col overflow-x-hidden">
      
      {/* Decorative Premium Background Gradients & SVG Grid */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Soft Radial Gradients for fintech ambiance */}
        <div className="absolute top-[-10%] left-[-10%] h-[600px] w-[600px] rounded-full bg-blue-500/[0.04] dark:bg-blue-500/[0.02] blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[700px] w-[700px] rounded-full bg-indigo-500/[0.04] dark:bg-indigo-500/[0.02] blur-[150px]" />
        
        {/* Clean, low-opacity geometric grid line pattern */}
        <svg
          className="absolute inset-0 h-full w-full stroke-blue-500/[0.03] dark:stroke-blue-500/[0.015]"
          mask-image="radial-gradient(100% 100% at top right, white, transparent)"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="grid-pattern"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
              x="100%"
              y="-1"
            >
              <path d="M.5 40V.5H40" fill="none" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" strokeWidth="0" fill="url(#grid-pattern)" />
        </svg>
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between border-b border-border/10">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-md shadow-blue-500/10">
            <Shield className="h-5.5 w-5.5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">
            Trust<span className="text-primary font-black">Pass</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground border border-border/50 rounded-full px-3 py-1.5 bg-card/50">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Secured by Passkey Network</span>
        </div>
      </header>

      {/* Main Grid Content */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Left Side: Brand Marketing & Key Highlights */}
        <section className="lg:col-span-6 flex flex-col gap-8 text-left">
          <div className="flex flex-col gap-4">
            {/* Tag / Micro-header */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-primary bg-primary/[0.05] w-fit">
              <Lock className="h-3.5 w-3.5" />
              <span>Next-Gen Banking Security</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground leading-[1.08] lg:max-w-xl">
              The secure path to passwordless <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">finance.</span>
            </h1>
            
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed lg:max-w-lg">
              TrustPass integrates state-of-the-art biometrics to protect your bank balance. Say goodbye to phishing, data leaks, and insecure passwords.
            </p>
          </div>

          {/* Bullet Items */}
          <div className="flex flex-col gap-5 lg:max-w-lg">
            <div className="flex gap-4">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-card border border-border/60 shadow-sm flex items-center justify-center text-primary">
                <CreditCard className="h-5 w-5" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="text-sm font-bold text-foreground">Military-Grade Encryption</h3>
                <p className="text-xs text-muted-foreground leading-normal">
                  Your biometric metadata remains safely isolated on your hardware chip. No one else has access.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-card border border-border/60 shadow-sm flex items-center justify-center text-primary">
                <Radio className="h-5 w-5" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="text-sm font-bold text-foreground">Zero-Knowledge Protocol</h3>
                <p className="text-xs text-muted-foreground leading-normal">
                  We verify your login dynamically. Your passwords are never transmitted or stored on any server.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-card border border-border/60 shadow-sm flex items-center justify-center text-primary">
                <Globe className="h-5 w-5" />
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="text-sm font-bold text-foreground">Global Regulatory Compliance</h3>
                <p className="text-xs text-muted-foreground leading-normal">
                  FIDO2 and WebAuthn compliant. Matches strictest banking standards globally.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side: Sign Up / Sign In */}
        <section className="lg:col-span-6 flex flex-col items-center w-full gap-4">
          <div className="flex w-full max-w-lg rounded-xl border border-border/60 bg-card/40 backdrop-blur-sm p-1">
            <button
              type="button"
              onClick={() => setAuthMode("signup")}
              className={[
                "flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all cursor-pointer",
                authMode === "signup"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("signin")}
              className={[
                "flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all cursor-pointer",
                authMode === "signin"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              Sign In
            </button>
          </div>

          {authMode === "signup" ? (
            <RegistrationForm onSuccess={handleRegistrationSuccess} />
          ) : (
            <SignInForm />
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-8 border-t border-border/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} TrustPass Bank Inc. All rights reserved.
        </span>
        <div className="flex gap-5 text-xs text-muted-foreground font-semibold">
          <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-foreground transition-colors">Security Disclosure</a>
          <a href="#" className="hover:text-foreground transition-colors">Support Center</a>
        </div>
      </footer>

      {/* Biometric Passkey Modal overlay */}
      <PasskeyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        customerName={customerName}
      />
    </div>
  )
}
