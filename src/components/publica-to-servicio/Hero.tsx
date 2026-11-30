'use client'

import Image from 'next/image'
import { cn } from '@/lib/cn'

export default function Hero() {
  return (
    <section className="relative w-full h-[600px] bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] overflow-hidden">
      <div className="relative w-full h-full">
        <Image
          src="/hero-image.webp"
          alt="Hero background"
          fill
          className="object-cover w-full h-full"
          priority
        />
      </div>

      {/* Navy overlay */}
      <div className="absolute inset-0 bg-noa-navy/85 shadow-sm" />
      
      {/* Cyan glow top-right */}
      <div className="absolute top-0 right-0 h-16 w-16 bg-noa-cyan/15 blur-3xl" />

      {/* Hero content */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-16">
        <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
          El profesional que necesitás en tu zona
        </h1>
        <p className="mt-4 text-xl md:text-2xl text-[#C7D6F2] max-w-2xl">
          Plomeros, electricistas, beauty, fletes, clases y más. Los encontrás por rubro y ciudad,
          y los contactás directo por WhatsApp. Sin comisiones ni intermediarios.
        </p>
      </div>
    </section>
  )
}