"use client";
import * as React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { RegistrationForm } from "@/components/RegistrationForm";
import { SignInForm } from "@/components/SignInForm";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [authMode, setAuthMode] = React.useState<'signup' | 'signin'>('signup');
  const router = useRouter();

  const handleSuccess = (name: string) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("trustpass_customer_name", name);
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background text-foreground px-4 py-8">
      {authMode === 'signup' ? (
        <Card className="w-full max-w-lg border border-border shadow-2xl bg-card/65 backdrop-blur-xl relative overflow-hidden p-6">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-primary to-blue-500" />
          <CardHeader className="space-y-4 text-center">
            <CardTitle className="text-2xl sm:text-3xl font-extrabold text-foreground">
              Create Your Secure Account
            </CardTitle>
            <CardDescription className="text-muted-foreground text-sm">
              Register your banking credentials. We use passwordless passkey technology to keep your profile secure.
            </CardDescription>
          </CardHeader>
          <div className="space-y-5">
            <RegistrationForm onSuccess={handleSuccess} />
          </div>
          <div className="flex flex-col items-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => setAuthMode(prev => (prev === 'signup' ? 'signin' : 'signup'))}
              className="text-sm underline text-primary"
            >
              Already have an account? Sign In
            </button>
          </div>
        </Card>
      ) : (
        <SignInForm />
      )}
    </div>
  );
}
