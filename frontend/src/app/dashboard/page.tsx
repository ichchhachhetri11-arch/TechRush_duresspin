"use client"

import * as React from "react"
import { motion } from "framer-motion"
import {
  Shield,
  Fingerprint,
  KeyRound,
  Building2,
  Users,
  ArrowRight,
  Sparkles,
  Lock,
} from "lucide-react"
import Link from "next/link"

type BankId = "retail" | "commercial"

interface BankOption {
  id: BankId
  name: string
  tagline: string
  description: string
  authMethod: string
  authIcon: React.ReactNode
  accentFrom: string
  accentTo: string
  glowColor: string
  features: string[]
  audience: string
}

const BANKS: BankOption[] = [
  {
    id: "retail",
    name: "TrustPass Retail Bank",
    tagline: "Everyday banking, secured by you",
    description:
      "Personal accounts, savings, and everyday payments — protected with device-level biometrics.",
    authMethod: "Touch ID · Face ID · Windows Hello",
    authIcon: <Fingerprint className="h-5 w-5" />,
    accentFrom: "from-blue-500",
    accentTo: "to-indigo-600",
    glowColor: "group-hover:shadow-blue-500/20",
    features: ["Personal checking & savings", "Mobile payments", "Instant transfers"],
    audience: "Individuals & families",
  },
  {
    id: "commercial",
    name: "TrustPass Wealth & Commercial",
    tagline: "Enterprise-grade protection for high-value accounts",
    description:
      "Business treasury, merchant services, and wealth management — authenticated with hardware security keys.",
    authMethod: "FIDO2 Hardware Keys · YubiKey",
    authIcon: <KeyRound className="h-5 w-5" />,
    accentFrom: "from-violet-500",
    accentTo: "to-purple-700",
    glowColor: "group-hover:shadow-violet-500/20",
    features: ["Corporate treasury", "Merchant accounts", "Wealth portfolios"],
    audience: "Businesses & HNW clients",
  },
]

export default function DashboardPage() {
  const [customerName, setCustomerName] = React.useState<string | null>(null)
  const [selectedBank, setSelectedBank] = React.useState<BankId | null>(null)
  const [showComingSoon, setShowComingSoon] = React.useState(false)

  React.useEffect(() => {
    const storedName = sessionStorage.getItem("trustpass_customer_name")
    if (storedName) {
      setCustomerName(storedName)
    }
  }, [])

  const handleSelectBank = (bankId: BankId) => {
    setSelectedBank(bankId)
    setShowComingSoon(true)
    sessionStorage.setItem("trustpass_selected_bank", bankId)
  }

  const selectedBankData = BANKS.find((b) => b.id === selectedBank)

  return (
    <div className="min-h-screen w-full relative bg-background text-foreground flex flex-col overflow-x-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-15%] right-[-5%] h-[500px] w-[500px] rounded-full bg-blue-500/[0.05] blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] h-[600px] w-[600px] rounded-full bg-violet-500/[0.04] blur-[140px]" />
        <svg
          className="absolute inset-0 h-full w-full stroke-blue-500/[0.025]"
          aria-hidden="true"
        >
          <defs>
            <pattern id="dash-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M.5 40V.5H40" fill="none" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" strokeWidth="0" fill="url(#dash-grid)" />
        </svg>
      </div>

      {/* Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-md shadow-blue-500/10 transition-transform group-hover:scale-105">
            <Shield className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Trust<span className="text-primary font-black">Pass</span>
          </span>
        </Link>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground border border-border/50 rounded-full px-3 py-1.5 bg-card/50">
          <Lock className="h-3.5 w-3.5 text-emerald-500" />
          <span>Account secured</span>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-14">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center text-center mb-12 lg:mb-16"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-primary bg-primary/[0.05] mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Choose your banking portal</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-4 max-w-2xl">
            {customerName ? (
              <>
                Welcome,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">
                  {customerName.split(" ")[0]}
                </span>
              </>
            ) : (
              "Select Your Bank"
            )}
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
            TrustPass connects you to two specialized banking portals. Each uses a
            different authentication method tailored to your account type.
          </p>
        </motion.div>

        {/* Bank Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {BANKS.map((bank, index) => {
            const isSelected = selectedBank === bank.id

            return (
              <motion.button
                key={bank.id}
                type="button"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.12 }}
                onClick={() => handleSelectBank(bank.id)}
                className={[
                  "group relative w-full text-left rounded-2xl border bg-card/70 backdrop-blur-xl p-6 sm:p-8 transition-all duration-300 cursor-pointer",
                  "hover:scale-[1.02] hover:shadow-2xl",
                  bank.glowColor,
                  isSelected
                    ? "border-primary/50 ring-2 ring-primary/30 shadow-xl shadow-primary/10"
                    : "border-border/60 hover:border-primary/30",
                ].join(" ")}
              >
                {/* Top accent bar */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r ${bank.accentFrom} ${bank.accentTo} opacity-80 group-hover:opacity-100 transition-opacity`}
                />

                {/* Glow orb on hover */}
                <div className="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-primary/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <div className="relative flex flex-col gap-5">
                  {/* Header row */}
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`h-12 w-12 rounded-xl bg-gradient-to-br ${bank.accentFrom} ${bank.accentTo} flex items-center justify-center text-white shadow-lg`}
                    >
                      {bank.id === "retail" ? (
                        <Users className="h-6 w-6" />
                      ) : (
                        <Building2 className="h-6 w-6" />
                      )}
                    </div>
                    {isSelected && (
                      <motion.span
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 rounded-full px-2.5 py-1"
                      >
                        Selected
                      </motion.span>
                    )}
                  </div>

                  {/* Title & description */}
                  <div className="flex flex-col gap-2">
                    <h2 className="text-xl sm:text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
                      {bank.name}
                    </h2>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {bank.audience}
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {bank.description}
                    </p>
                  </div>

                  {/* Auth method badge */}
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-muted/40 border border-border/50">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      {bank.authIcon}
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Sign-in method
                      </span>
                      <span className="text-xs font-semibold text-foreground truncate">
                        {bank.authMethod}
                      </span>
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="flex flex-col gap-2">
                    {bank.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-xs text-muted-foreground"
                      >
                        <span className="h-1 w-1 rounded-full bg-primary shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {/* CTA row */}
                  <div className="flex items-center justify-between pt-2 border-t border-border/40">
                    <span className="text-xs text-muted-foreground italic">{bank.tagline}</span>
                    <span className="flex items-center gap-1 text-xs font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                      Select portal
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>

        {/* Coming soon notice */}
        {showComingSoon && selectedBankData && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 max-w-lg mx-auto p-4 rounded-xl border border-primary/20 bg-primary/[0.03] text-center"
          >
            <p className="text-sm font-semibold text-foreground mb-1">
              {selectedBankData.name} selected
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              The {selectedBankData.authMethod.split("·")[0].trim()} sign-in flow is
              being built by your team. Your account is registered and ready.
            </p>
            <Link href={`/signup?bank=${selectedBankData.id}`} className="mt-4 inline-block bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition">
              Continue to Sign Up
            </Link>
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-8 border-t border-border/10 text-center">
        <span className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} TrustPass Bank Inc. · Multi-portal banking platform
        </span>
      </footer>
    </div>
  )
}
