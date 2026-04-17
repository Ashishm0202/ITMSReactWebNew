import React, { useState, useEffect } from 'react'
import GenerateCaptcha from '../utils/GenerateCaptcha'

interface CaptchaProps {
  onChange?: (value: string) => void
  captchaValue?: (captcha: string) => void
}

export default function Captcha({ onChange, captchaValue }: CaptchaProps) {
  const [captcha, setCaptcha] = useState(GenerateCaptcha())
  const [input, setInput] = useState('')

  useEffect(() => {
    captchaValue?.(captcha.raw)
  }, [])

  const refreshCaptcha = () => {
    const newCaptcha = GenerateCaptcha(captcha.raw)
    setCaptcha(newCaptcha)
    setInput('')
    onChange?.('')
    captchaValue?.(newCaptcha.raw)
  }

  return (
    <div style={{ width: '100%', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <div style={{
          flex: 1,
          padding: '12px 16px',
          backgroundColor: '#f3f6ff',
          borderRadius: 12,
          border: '1px solid #d0d7ff',
          textAlign: 'center',
          letterSpacing: 6,
          fontSize: 24,
          fontWeight: 700,
          color: '#2a2a72',
          userSelect: 'none',
          fontFamily: 'monospace',
        }}>
          {captcha.styled}
        </div>
        <button
          type="button"
          onClick={refreshCaptcha}
          title="Refresh captcha"
          style={{
            background: 'none',
            border: '1px solid #007AFF',
            borderRadius: '50%',
            width: 42,
            height: 42,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#007AFF',
            fontSize: 18,
            flexShrink: 0,
          }}
        >
          ↻
        </button>
      </div>
      <input
        type="text"
        value={input}
        onChange={(e) => {
          setInput(e.target.value)
          onChange?.(e.target.value)
        }}
        placeholder="Enter captcha"
        style={{
          width: '100%',
          border: '1px solid #ccc',
          borderRadius: 12,
          padding: '12px 16px',
          fontSize: 16,
          outline: 'none',
          boxSizing: 'border-box',
        }}
      />
    </div>
  )
}
