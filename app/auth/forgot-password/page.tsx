import { ForgotPasswordForm } from '@/components/forgot-password-form'

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-[#000] relative overflow-hidden">
      {/* Cinematic Split Background Effect */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-[#fff] hidden md:block transition-all duration-1000 ease-in-out" />
      <div className="absolute top-0 left-0 w-1/2 h-full bg-[#000] hidden md:block" />
      
      <div className="relative z-10 w-full max-w-sm px-6">
        <ForgotPasswordForm />
      </div>
    </div>
  )
}
