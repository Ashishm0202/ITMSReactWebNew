const modules = [
  { icon: 'fa-truck',          title: 'Vehicle Master',     desc: 'Manage fleet vehicles with RC, insurance and PUC details.',         color: '#2563eb', bg: '#eff6ff', tag: 'Master'      },
  { icon: 'fa-id-card',        title: 'Driver Master',      desc: 'Maintain driver profiles, licences and Sarathi verification.',      color: '#0891b2', bg: '#ecfeff', tag: 'Master'      },
  { icon: 'fa-building',       title: 'Transporter Master', desc: 'Onboard and manage transporter companies and contacts.',            color: '#059669', bg: '#ecfdf5', tag: 'Master'      },
  { icon: 'fa-file-signature', title: 'Gate Pass Entry',    desc: 'Create gate passes for inbound and outbound material movement.',    color: '#d97706', bg: '#fffbeb', tag: 'Transaction' },
  { icon: 'fa-circle-check',   title: 'Approvals',          desc: 'Review and approve pending workflow requests with audit trail.',    color: '#7c3aed', bg: '#f5f3ff', tag: 'Workflow'    },
  { icon: 'fa-gears',          title: 'Configuration',      desc: 'Configure forms, workflows, lookup masters and system settings.',   color: '#db2777', bg: '#fdf2f8', tag: 'Admin'       },
]

const quickStats = [
  { icon: 'fa-truck',      label: 'Vehicles',     color: '#2563eb', bg: '#eff6ff' },
  { icon: 'fa-id-card',    label: 'Drivers',      color: '#0891b2', bg: '#ecfeff' },
  { icon: 'fa-building',   label: 'Transporters', color: '#059669', bg: '#ecfdf5' },
  { icon: 'fa-file-lines', label: 'Gate Passes',  color: '#d97706', bg: '#fffbeb' },
]

export default function Home() {
  return (
    <>
      <style>{`
        .home-root {
          min-height: 100vh;
          background-color: #f1f5f9;
          font-family: 'Segoe UI', Arial, sans-serif;
          padding: 28px 32px;
          box-sizing: border-box;
        }
        .home-hero {
          border-radius: 16px;
          margin-bottom: 24px;
          overflow: hidden;
          background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 55%, #1e40af 100%);
          padding: 32px 40px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          box-shadow: 0 4px 24px rgba(30,58,138,0.18);
          position: relative;
        }
        .home-hero-badge {
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 14px;
          padding: 20px 28px;
        }
        .home-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }
        .home-modules-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        .home-module-card {
          background: #fff;
          border-radius: 14px;
          padding: 22px 22px 20px;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
          cursor: default;
          transition: transform 0.15s, box-shadow 0.15s;
        }
        .home-module-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.10);
        }
        .home-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 4px 0;
          border-top: 1px solid #e2e8f0;
          flex-wrap: wrap;
          gap: 8px;
        }

        /* ── Tablet (≤900px): 2-col modules, 2-col stats ── */
        @media (max-width: 900px) {
          .home-root { padding: 20px 18px; }
          .home-hero { padding: 24px 24px; }
          .home-stats { grid-template-columns: repeat(2, 1fr); }
          .home-modules-grid { grid-template-columns: repeat(2, 1fr); }
        }

        /* ── Mobile (≤560px): 1-col everything, hide badge ── */
        @media (max-width: 560px) {
          .home-root { padding: 16px 14px; }
          .home-hero { flex-direction: column; align-items: flex-start; padding: 22px 20px; }
          .home-hero-badge { display: none; }
          .home-stats { grid-template-columns: repeat(2, 1fr); gap: 10px; }
          .home-modules-grid { grid-template-columns: 1fr; }
          .home-footer { flex-direction: column; align-items: flex-start; }
        }
      `}</style>

      <div className="home-root">

        {/* ── Hero banner ── */}
        <div className="home-hero">
          <div style={{ position: 'absolute', top: -40, right: 160, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: -60, right: 60, width: 260, height: 260, borderRadius: '50%', background: 'rgba(255,255,255,0.03)', pointerEvents: 'none' }} />

          <div style={{ position: 'relative' }}>
            <div style={{ fontSize: 11, color: '#93c5fd', fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10 }}>
              Hindustan Unilever Limited
            </div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#fff', lineHeight: 1.25 }}>
              Integrated Transport<br />Management System
            </h1>
            <p style={{ margin: '12px 0 0', fontSize: 13.5, color: '#93c5fd', maxWidth: 460, lineHeight: 1.7 }}>
              Unified platform for managing vehicles, drivers, transporters, gate passes and approval workflows.
            </p>
          </div>

          <div className="home-hero-badge">
            <i className="fa-solid fa-truck-fast" style={{ fontSize: 36, color: 'rgba(255,255,255,0.75)' }} />
            <div style={{ fontSize: 10, color: '#93c5fd', letterSpacing: 1.5, textTransform: 'uppercase' }}>Powered by</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#fff', letterSpacing: 2 }}>AONDIGICON</div>
          </div>
        </div>

        {/* ── Quick stats ── */}
        <div className="home-stats">
          {quickStats.map((s) => (
            <div key={s.label} style={{
              background: '#fff',
              borderRadius: 12,
              padding: '16px 18px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              borderTop: `3px solid ${s.color}`,
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: 11, flexShrink: 0,
                background: s.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <i className={`fa-solid ${s.icon}`} style={{ color: s.color, fontSize: 18 }} />
              </div>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>—</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 5 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Module cards ── */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <i className="fa-solid fa-th-large" style={{ color: '#475569', fontSize: 14 }} />
            <span style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Modules</span>
            <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 4 }}>Quick access to all sections</span>
          </div>

          <div className="home-modules-grid">
            {modules.map((m) => (
              <div key={m.title} className="home-module-card" style={{ borderBottom: `3px solid ${m.color}` }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{
                    width: 42, height: 42, borderRadius: 11,
                    background: m.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <i className={`fa-solid ${m.icon}`} style={{ color: m.color, fontSize: 17 }} />
                  </div>
                  <span style={{
                    fontSize: 10.5, fontWeight: 600, color: m.color,
                    background: m.bg,
                    padding: '3px 9px', borderRadius: 20,
                    letterSpacing: 0.5,
                  }}>
                    {m.tag}
                  </span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>{m.title}</div>
                <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', lineHeight: 1.65 }}>{m.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="home-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
            <span style={{ fontSize: 12, color: '#94a3b8' }}>All systems operational</span>
          </div>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            <strong style={{ color: '#475569' }}>ITMS</strong> · Hindustan Unilever Limited · Powered by{' '}
            <strong style={{ color: '#475569' }}>Aondigicon LLP</strong>
          </span>
        </div>

      </div>
    </>
  )
}
