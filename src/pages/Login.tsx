import { useState } from 'react'
import { useData } from '../context/DataProvider'
import { useAlert } from '../context/AlertContext'
import logo1 from '../assets/images/pngegg.png'
import logo2 from '../assets/images/aonlogo (1).png'
import whiteLogo from '../assets/images/whitelogo.png'

const NAVY = '#132840'
const BLUE = '#1e3a5f'

export default function LoginPage() {
  const { onLogin }   = useData()
  const { showAlert } = useAlert()

  const [username, setUsername]     = useState('')
  const [password, setPassword]     = useState('')
  const [showPwd, setShowPwd]       = useState(false)
  const [loading, setLoading]       = useState(false)
  const [focusField, setFocusField] = useState<string | null>(null)

  const handleLogin = async () => {
    if (!username.trim()) { showAlert('Please enter a username.', 'error'); return }
    if (!password.trim()) { showAlert('Please enter a password.', 'error'); return }
    try {
      setLoading(true)
      const res = await onLogin(username, password)
      console.log(res)
      if (res.userID != null) {
        showAlert('Login Successful', 'success')
      } else {
        showAlert('Invalid Credentials', 'error')
      }
    } catch {
      showAlert('Something went wrong. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .lp-root {
          min-height: 100vh;
          display: flex;
          font-family: 'Segoe UI', Arial, sans-serif;
          background: linear-gradient(135deg, ${NAVY} 0%, ${BLUE} 55%, #1e50a0 100%);
          position: relative;
          overflow: hidden;
        }

        /* full-page watermark */
        .lp-wm {
          position: absolute;
          bottom: -200px; left: -300px;
          width: 1200px;
          opacity: 0.02;
          pointer-events: none;
          user-select: none;
        }

        img {
        pointer-events: none;
        user-select: none;
        }

        /* ── LEFT PANEL ── */
        .lp-left {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 64px 72px;
          position: relative;
          z-index: 1;
        }
        .lp-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.2);
          border-radius: 100px;
          padding: 6px 18px;
          width: fit-content;
          margin-bottom: 32px;
        }
        .lp-badge .dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; display: inline-block; }
        .lp-badge .txt { font-size: 12px; font-weight: 500; color: #c8daf5; letter-spacing: 0.5px; }

        .lp-left h1 {
          font-size: 46px;
          font-weight: 800;
          color: #fff;
          line-height: 1.12;
          letter-spacing: -1px;
          margin-bottom: 20px;
        }
        .lp-left h1 em { font-style: normal; color: #60a5fa; }
        .lp-left > p {
          font-size: 15px;
          color: #8fb3d4;
          line-height: 1.85;
          max-width: 380px;
          margin-bottom: 52px;
        }
        .lp-features { display: flex; flex-direction: column; gap: 14px; max-width: 340px; }
        .lp-feature { display: flex; align-items: center; gap: 14px; }
        .lp-fi {
          width: 40px; height: 40px; border-radius: 11px;
          background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.15);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .lp-feature span { font-size: 13.5px; color: #c8daf5; font-weight: 500; }

        /* ── RIGHT PANEL ── */
        .lp-right {
          width: 480px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 44px;
          position: relative;
          z-index: 1;
        }

        /* White card with logo bg */
        .lp-card {
          width: 100%;
          background: #fff;
          border-radius: 24px;
          padding: 44px 40px;
          box-shadow: 0 40px 100px rgba(0,0,0,0.45);
          position: relative;
          overflow: hidden;
        }

        /* half-logo background inside card */
        .lp-card-bg {
          position: absolute;
          bottom: -40px;
          right: -60px;
          width: 260px;
          opacity: 0.07;
          pointer-events: none;
          user-select: none;
        }

        /* everything inside card sits above bg */
        .lp-card-content { position: relative; z-index: 1; }

        .lp-logos {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 20px;
          padding-bottom: 28px;
          margin-bottom: 24px;
          border-bottom: 1px solid #f0f4f8;
        }
        .lp-logos-sep { width: 1px; height: 40px; background: #e2e8f0; }

        .lp-card h2 {
          font-size: 22px; font-weight: 700;
          color: ${NAVY}; text-align: center;
          margin-bottom: 6px;
        }
        .lp-sub { font-size: 13px; color: #64748b; text-align: center; margin-bottom: 28px; }

        /* inputs */
        .lp-field { position: relative; margin-bottom: 14px; }
        .lp-field.last { margin-bottom: 24px; }
        .lp-icon {
          position: absolute; left: 15px; top: 50%;
          transform: translateY(-50%);
          font-size: 13px; pointer-events: none;
          transition: color 0.2s;
        }
        .lp-input {
          width: 100%;
          padding: 13px 16px 13px 44px;
          border: 1.5px solid #dde3ee;
          border-radius: 10px;
          font-size: 14px; color: #1a1a2e;
          outline: none;
          background: #f8faff;
          transition: border-color 0.2s, box-shadow 0.2s;
          font-family: inherit;
        }
        .lp-input:focus {
          border-color: ${BLUE};
          box-shadow: 0 0 0 3px rgba(30,58,95,0.08);
        }
        .lp-eye {
          position: absolute; right: 13px; top: 50%;
          transform: translateY(-50%);
          background: none; border: none; cursor: pointer;
          color: #94a3b8; font-size: 13px; padding: 4px;
        }

        /* button */
        .lp-btn {
          width: 100%; padding: 14px;
          background: linear-gradient(135deg, ${BLUE} 0%, ${NAVY} 100%);
          color: #fff; border: none; border-radius: 10px;
          font-size: 15px; font-weight: 700;
          cursor: pointer; letter-spacing: 0.4px;
          box-shadow: 0 8px 24px rgba(19,40,64,0.3);
          transition: opacity 0.2s, transform 0.15s;
          display: flex; align-items: center; justify-content: center; gap: 10px;
          font-family: inherit;
        }
        .lp-btn:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .lp-btn:disabled { background: #94a3b8; box-shadow: none; cursor: not-allowed; transform: none; }

        .lp-footer { margin-top: 20px; text-align: center; font-size: 11px; color: #94a3b8; line-height: 1.9; }
        .lp-footer strong { color: ${BLUE}; }

        /* Mobile */
        @media (max-width: 820px) {
          .lp-left { display: none; }
          .lp-right { width: 100%; padding: 24px 20px; }
          .lp-card { padding: 36px 26px; }
        }
      `}</style>

      <div className="lp-root">
        <img src={whiteLogo} alt="" className="lp-wm" />

        {/* ── Left branding ── */}
        <div className="lp-left">
          <div className="lp-badge">
            <span className="dot" />
            <span className="txt">Hindustan Unilever Limited</span>
          </div>

          <h1>
            Integrated<br />
            <em>Transport</em><br />
            Management
          </h1>

          <p>
            A unified platform to manage vehicles, drivers, transporters,
            gate passes and workflow approvals across HUL's supply chain.
          </p>

          <div className="lp-features">
            {[
              { icon: 'fa-truck',        label: 'Vehicle & Driver Master' },
              { icon: 'fa-route',        label: 'Gate Pass Management' },
              { icon: 'fa-circle-check', label: 'Workflow & Approvals' },
              { icon: 'fa-chart-bar',    label: 'Analytics & Reporting' },
            ].map((f) => (
              <div key={f.label} className="lp-feature">
                <div className="lp-fi">
                  <i className={`fa-solid ${f.icon}`} style={{ color: '#60a5fa', fontSize: 15 }} />
                </div>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right login card ── */}
        <div className="lp-right">
          <div className="lp-card">
            <img src={logo1} alt="" className="lp-card-bg" />

            <div className="lp-card-content">
              <div className="lp-logos">
                <img src={logo2} alt="Aondigicon" style={{ height: 42, width: 'auto', objectFit: 'contain' }} />
                <div className="lp-logos-sep" />
                <img src={logo1} alt="HUL" style={{ height: 55, width: 'auto', objectFit: 'contain' }} />
              </div>

              <h2>Welcome Back</h2>
              <p className="lp-sub">Sign in to your ITMS account</p>

              {/* Username */}
              <div className="lp-field">
                <i className="fa-solid fa-user lp-icon" style={{ color: focusField === 'user' ? BLUE : '#94a3b8' }} />
                <input
                  className="lp-input"
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onFocus={() => setFocusField('user')}
                  onBlur={() => setFocusField(null)}
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                  autoComplete="username"
                />
              </div>

              {/* Password */}
              <div className="lp-field last">
                <i className="fa-solid fa-lock lp-icon" style={{ color: focusField === 'pwd' ? BLUE : '#94a3b8' }} />
                <input
                  className="lp-input"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusField('pwd')}
                  onBlur={() => setFocusField(null)}
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                  style={{ paddingRight: 46 }}
                  autoComplete="current-password"
                />
                <button className="lp-eye" type="button" onClick={() => setShowPwd((p) => !p)}>
                  <i className={`fa-solid ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                </button>
              </div>

              <button className="lp-btn" onClick={handleLogin} disabled={loading}>
                {loading
                  ? <><i className="fa-solid fa-circle-notch fa-spin" /> Signing in…</>
                  : <><i className="fa-solid fa-right-to-bracket" /> Sign In</>
                }
              </button>

              <div className="lp-footer">
                Powered by <strong>Aondigicon LLP</strong><br />
                ITMS · Hindustan Unilever Limited
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
