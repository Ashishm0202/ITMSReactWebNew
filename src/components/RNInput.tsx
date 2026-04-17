import React, { useState, CSSProperties } from 'react'

interface RNInputProps {
  label: string
  value: string
  onChangeText?: (text: string) => void
  icon?: string            // material icon name (unused on web — kept for API compat)
  variant?: 'default' | 'password' | 'search'
  autoFocus?: boolean
  error?: string
  disabled?: boolean
  style?: CSSProperties
}

const RNInput: React.FC<RNInputProps> = ({
  label,
  value,
  onChangeText,
  variant = 'default',
  autoFocus = false,
  error,
  disabled = false,
  style,
}) => {
  const [focused, setFocused] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = variant === 'password'
  const isSearch = variant === 'search'
  const isFloating = focused || !!value

  const borderColor = error ? '#d32f2f' : focused ? '#035283' : '#ccc'

  return (
    <div style={{ marginBottom: 16, position: 'relative' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        border: `1.5px solid ${borderColor}`,
        borderRadius: 12,
        backgroundColor: disabled ? '#f5f5f5' : '#fff',
        padding: '0 12px',
        position: 'relative',
        transition: 'border-color 0.2s',
      }}>
        {/* Floating label */}
        <label style={{
          position: 'absolute',
          left: 12,
          top: isFloating ? -10 : '50%',
          transform: isFloating ? 'none' : 'translateY(-50%)',
          fontSize: isFloating ? 11 : 15,
          color: error ? '#d32f2f' : focused ? '#035283' : '#999',
          backgroundColor: disabled ? '#f5f5f5' : '#fff',
          padding: isFloating ? '0 4px' : '0',
          transition: 'all 0.15s ease',
          pointerEvents: 'none',
          zIndex: 1,
          fontWeight: isFloating ? 500 : 400,
        }}>
          {label}
        </label>

        {isSearch && (
          <span style={{ marginRight: 6, color: '#999', fontSize: 16 }}>🔍</span>
        )}

        <input
          type={isPassword && !showPassword ? 'password' : 'text'}
          value={value}
          autoFocus={autoFocus}
          disabled={disabled}
          onChange={(e) => onChangeText?.(e.target.value)}
          onFocus={() => !disabled && setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            height: 46,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontSize: 15,
            color: disabled ? '#888' : '#212121',
            paddingTop: 8,
            ...style,
          }}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0 4px',
              color: '#777',
              fontSize: 16,
            }}
          >
            {showPassword ? '🙈' : '👁'}
          </button>
        )}

        {isSearch && value.length > 0 && (
          <button
            type="button"
            onClick={() => onChangeText?.('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999' }}
          >
            ×
          </button>
        )}
      </div>

      {error && (
        <span style={{ color: '#d32f2f', fontSize: 12, marginTop: 4, marginLeft: 4, display: 'block' }}>
          {error}
        </span>
      )}
    </div>
  )
}

export default RNInput
