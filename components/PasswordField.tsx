'use client';

import { useState } from 'react';

/**
 * Campo de senha com botão "Mostrar"/"Ocultar".
 * Mesmo visual dos outros inputs do app (borda arredondada, padding p-3).
 * Usado no login do aluno, no login do professor, no cadastro e na
 * redefinição de senha — um só componente para o comportamento não divergir.
 */
export default function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  required = true,
  minLength,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="text-sm font-bold text-stone-700">
      {label}
      <span className="relative mt-1 block">
        <input
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-stone-300 p-3 pr-20 font-normal"
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-sm font-bold text-leaf-dark hover:bg-leaf-light/60"
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </span>
    </label>
  );
}
