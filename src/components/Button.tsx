import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary'
}

const VARIANT_CLASSES = {
  primary: 'bg-berry text-white hover:bg-berry-dark',
  secondary: 'border border-line bg-white text-ink hover:bg-soft',
}

export function Button({ variant = 'primary', type = 'button', className = '', ...buttonProps }: ButtonProps) {
  // min-h-11 is 44 px, the smallest comfortable tap size.
  return (
    <button
      type={type}
      className={`min-h-11 rounded-xl px-4 py-2 font-semibold disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${className}`}
      {...buttonProps}
    />
  )
}
