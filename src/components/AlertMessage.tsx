import React, { useEffect, useRef } from 'react'

export type AlertType = 'success' | 'error' | 'warning' | 'info'

interface AlertMessageProps {
  visible: boolean
  message: string
  onDismiss: () => void
  type?: AlertType
  duration?: number
}

const alertConfig: Record<AlertType, { icon: string; bg: string; border: string; color: string }> = {
  success: { icon: '✓', bg: '#e6f4ea', border: '#2e7d32', color: '#2e7d32' },
  error:   { icon: '✕', bg: '#fdecea', border: '#d32f2f', color: '#d32f2f' },
  warning: { icon: '⚠', bg: '#fff8e1', border: '#f9a825', color: '#f9a825' },
  info:    { icon: 'ℹ', bg: '#e3f2fd', border: '#1976d2', color: '#1976d2' },
}

const AlertMessage: React.FC<AlertMessageProps> = ({
  visible,
  message,
  onDismiss,
  type = 'info',
  duration = 2000,
}) => {
  const cfg = alertConfig[type]
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!visible) return
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(onDismiss, duration)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [visible, duration, onDismiss])

  if (!visible) return null

  return (
    <div style={{
      position: 'fixed',
      top: 16,
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9999,
      minWidth: 320,
      maxWidth: 520,
      width: 'calc(100% - 32px)',
      animation: 'slideDown 0.3s ease',
    }}>
      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        backgroundColor: cfg.bg,
        borderLeft: `5px solid ${cfg.border}`,
        borderRadius: 12,
        padding: '12px 14px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
      }}>
        <span style={{ fontSize: 20, color: cfg.color, fontWeight: 700, flexShrink: 0 }}>
          {cfg.icon}
        </span>
        <span style={{ flex: 1, fontSize: 14, color: '#333' }}>{message}</span>
        <button
          onClick={onDismiss}
          style={{
            background: 'none',
            border: 'none',
            fontSize: 18,
            color: '#555',
            cursor: 'pointer',
            padding: '0 4px',
            lineHeight: 1,
            flexShrink: 0,
          }}
        >
          ×
        </button>
      </div>
    </div>
  )
}

export default AlertMessage
