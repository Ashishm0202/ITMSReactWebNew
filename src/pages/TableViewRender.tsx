import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getWorkflowOperation, postWorkflowOperation } from '../services/Api'
import {
  WorkflowStepTypes,
  ParsedStartData,
  ParsedVariantStepData,
  WorkflowPayload,
} from '../types/Workflow'
import { parseWorkflowStepData } from '../utils/workflowUtils'
import RNInput from '../components/RNInput'
import { brand } from '../theme/colors'
import { cache } from '../utils/cache'
import { useData } from '../context/DataProvider'
import { useAlert } from '../context/AlertContext'
import FormRender from '../components/FormRender'
import { Modal } from '../components/MasterPageLayout'
import { MasterM } from '@/types/Master'

const WORKFLOW_TTL = 15 * 60 * 1000 // 15 minutes

/* ── helpers ── */

const replaceBlock = (
  html: string,
  regex: RegExp,
  rows?: any[],
  rowBuilder?: (rows: any[]) => string
) => {
  if (!rows || !rowBuilder) return html
  return html.replace(regex, rowBuilder(rows))
}

const buildVariantRows = (rows: any[] = []) =>
  rows
    .map(
      (item) => `
      <tr>
        <td>${item.ChemicalName ?? 'null'}</td>
        <td>${item.DisplayName ?? 'null'}</td>
        <td>${item.MIC ?? 'null'}</td>
        <td>${item.StdMin ?? 'null'}</td>
        <td>${item.StdMax ?? 'null'}</td>
        <td>${item.VarMin ?? 'null'}</td>
        <td>${item.VarMax ?? 'null'}</td>
      </tr>`
    )
    .join('')

const isVariantStep = (
  data: ParsedStartData | ParsedVariantStepData
): data is ParsedVariantStepData => {
  return (data as ParsedVariantStepData)?.START !== undefined
}

/* ── HTML card builders ── */

const buildOrderApprovalCards = (orders: any[] = []) =>
  orders
    .map(
      (order, index) => {
        const chemicals = JSON.parse(order.ChemicalSpecification || '[]')
        return `
    <div style="border:1px solid #ddd;border-radius:10px;margin-bottom:16px;overflow:hidden;font-family:sans-serif;">
      <div style="background:#1976d2;color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:16px;font-weight:bold;">Order ID: ${order.OrderID}</div>
          <div style="font-size:12px;opacity:0.8;">Item #${index + 1}</div>
        </div>
        <div style="background:#fff;color:#1976d2;padding:4px 10px;border-radius:12px;font-size:12px;font-weight:bold;">
          ${order.OrderType}
        </div>
      </div>
      <div style="padding:12px 14px;">
        <div style="background:#f5f5f5;padding:10px;border-radius:6px;margin-bottom:12px;">
          <div><b>Customer Code:</b> ${order.CustomerCode}</div>
          <div><b>Customer Name:</b> ${order.CustomerName}</div>
          <div><b>Order Type:</b> ${order.OrderType}</div>
        </div>
        <div style="margin-bottom:12px;">
          <div><b>Material Group:</b> ${order.MatGroup}</div>
          <div><b>Material Code:</b> ${order.MaterialCode}</div>
          <div><b>Material Name:</b> ${order.MatName}</div>
          <div><b>Material Type:</b> ${order.MatType}</div>
        </div>
        <div style="margin-bottom:12px;">
          <div><b>Variant Code:</b> ${order.VariantCode ?? '-'}</div>
          <div><b>Variant Name:</b> ${order.VariantName ?? '-'}</div>
          <div><b>Quantity:</b> ${order.Quantity}</div>
          <div><b>Month / Year:</b> ${order.Months} / ${order.Years}</div>
        </div>
        ${
          chemicals.length > 0
            ? `<div style="font-weight:bold;margin-bottom:6px;">Chemical Specification</div>
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <tr style="background:#333;color:#fff;">
                <th style="border:1px solid #ccc;padding:6px;">Element</th>
                <th style="border:1px solid #ccc;padding:6px;text-align:right;">Std Min</th>
                <th style="border:1px solid #ccc;padding:6px;text-align:right;">Std Max</th>
                <th style="border:1px solid #ccc;padding:6px;text-align:right;">Var Min</th>
                <th style="border:1px solid #ccc;padding:6px;text-align:right;">Var Max</th>
              </tr>
              ${chemicals
                .map(
                  (c: any) => `
                <tr>
                  <td style="border:1px solid #ccc;padding:6px;font-weight:bold;">${c.ChemicalName}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.StdMin}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.StdMax}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.VarMin ?? ''}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.VarMax ?? ''}</td>
                </tr>`
                )
                .join('')}
            </table>`
            : `<div style="text-align:center;color:#666;padding:10px;">No chemical specification available</div>`
        }
      </div>
    </div>`
      }
    )
    .join('')

const buildMaterialPlanningCards = (orders: any[] = []) =>
  orders
    .map((order, index) => {
      const chemicals = JSON.parse(order.ChemicalSpecification || '[]')
      const dayPlan = order.DayValueSheet || {}
      const dayHeaders = Object.keys(dayPlan)
        .map((d) => `<th style="border:1px solid #ccc;padding:4px;">Day ${d}</th>`)
        .join('')
      const dayValues = Object.values(dayPlan)
        .map(
          (v: any) => `
        <td style="border:1px solid #ccc;padding:4px;${v ? 'background:#e8f5e9;font-weight:bold;' : 'color:#999;'}">
          ${v ?? '-'}
        </td>`
        )
        .join('')

      return `
    <div style="border:1px solid #ddd;border-radius:10px;margin-bottom:16px;overflow:hidden;font-family:sans-serif;">
      <div style="background:#1976d2;color:#fff;padding:12px 14px;display:flex;justify-content:space-between;">
        <div>
          <div style="font-size:16px;font-weight:bold;">Order ID: ${order.OrderID}</div>
          <div style="font-size:12px;opacity:0.8;">Item #${index + 1}</div>
        </div>
        <div style="background:#fff;color:#1976d2;padding:4px 10px;border-radius:12px;font-size:12px;font-weight:bold;">
          ${order.OrderType}
        </div>
      </div>
      <div style="padding:12px 14px;">
        <div style="font-weight:bold;margin-bottom:6px;">Material Planning (Day Wise)</div>
        <table style="width:100%;border-collapse:collapse;text-align:center;font-size:12px;margin-bottom:8px;">
          <tr style="background:#f0f0f0;">${dayHeaders}</tr>
          <tr>${dayValues}</tr>
        </table>
        <div style="text-align:right;margin-bottom:10px;">
          <span style="background:#1976d2;color:#fff;padding:4px 8px;border-radius:4px;margin-right:6px;">
            Planned: ${order.PlaningQty}
          </span>
          <span style="background:#ffc107;color:#000;padding:4px 8px;border-radius:4px;">
            Pending: ${order.PendingQty}
          </span>
        </div>
        ${
          chemicals.length > 0
            ? `<div style="font-weight:bold;margin:8px 0 6px;">Chemical Specification</div>
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <tr style="background:#333;color:#fff;">
                <th style="border:1px solid #ccc;padding:6px;">Element</th>
                <th style="border:1px solid #ccc;padding:6px;">Std Min</th>
                <th style="border:1px solid #ccc;padding:6px;">Std Max</th>
                <th style="border:1px solid #ccc;padding:6px;">Var Min</th>
                <th style="border:1px solid #ccc;padding:6px;">Var Max</th>
              </tr>
              ${chemicals
                .map(
                  (c: any) => `
                <tr>
                  <td style="border:1px solid #ccc;padding:6px;font-weight:bold;">${c.ChemicalName}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.StdMin}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.StdMax}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.VarMin ?? ''}</td>
                  <td style="border:1px solid #ccc;padding:6px;text-align:right;">${c.VarMax ?? ''}</td>
                </tr>`
                )
                .join('')}
            </table>`
            : `<div style="text-align:center;color:#666;padding:10px;">No chemical specification available</div>`
        }
      </div>
    </div>`
    })
    .join('')

const buildGenericDataCard = (data: any) => {
  if (!data) return ''
  const dataValue =
    data.DataValue && typeof data.DataValue === 'object'
      ? data.DataValue
      : typeof data.DataValue === 'string'
      ? (() => { try { return JSON.parse(data.DataValue) } catch { return {} } })()
      : {}

  const entries = Object.entries(dataValue).filter(([, v]) => v !== null && v !== undefined)
  if (entries.length === 0) return ''

  const rows = entries
    .map(
      ([key, value]) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;font-weight:500;color:#555;width:45%;">${key}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;color:#222;">${value ?? '-'}</td>
      </tr>`
    )
    .join('')

  return `
    <div style="border:1px solid #ddd;border-radius:10px;overflow:hidden;font-family:sans-serif;margin-bottom:16px;">
      <div style="background:#1976d2;color:#fff;padding:12px 16px;font-size:15px;font-weight:bold;">
        ${data.Vkey ?? 'Details'}
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        ${rows}
      </table>
    </div>`
}

/* ── Universal template evaluator ──────────────────────────────────────────
   Handles any ${...} expression regardless of complexity:
     • Simple tokens:       ${$.Start.Key}
     • Ternary/null-check:  ${($.Start.Key)==null?"":$.Start.Key}
     • JSON.parse:          ${JSON.parse($.Start.DataValue||'{}')['Key']}
     • IIFE blocks:         ${(()=>{ var x=...; return html; })()}
     • Plain HTML (no ${}): returned as-is
   Uses char-by-char brace-depth tracking — regex cannot handle nested braces.
─────────────────────────────────────────────────────────────────────────── */

const evaluateTemplate = (template: string, startData: any): string => {
  if (!template) return ''
  if (!template.includes('${')) return template   // plain HTML, no expressions

  // DataValue is pre-parsed to an object by workflowUtils, but templates call
  // JSON.parse($.Start.DataValue). Re-stringify so that call works correctly.
  const startForEval = startData ? {
    ...startData,
    DataValue: typeof startData.DataValue === 'object' && startData.DataValue !== null
      ? JSON.stringify(startData.DataValue)
      : (startData.DataValue ?? '{}'),
  } : startData

  const context = { Start: startForEval }

  let result = ''
  let i = 0

  while (i < template.length) {
    if (template[i] === '$' && template[i + 1] === '{') {
      // Walk forward counting { / } to find the matching closing brace
      let depth = 0
      let j = i + 1
      while (j < template.length) {
        if (template[j] === '{') depth++
        else if (template[j] === '}') { depth--; if (depth === 0) break }
        j++
      }
      const expr = template.slice(i + 2, j) // content between ${ … }
      try {
        // eslint-disable-next-line no-new-func
        const fn  = new Function('$', `return (${expr})`)
        const val = fn(context)
        result += val !== null && val !== undefined ? String(val) : ''
      } catch (e) {
        console.warn('Template expr failed:', expr.slice(0, 80), e)
        // silently skip broken expressions — don't leak raw JS into the page
      }
      i = j + 1
    } else {
      result += template[i]
      i++
    }
  }
  return result
}

const CHEMICAL_PROP_REGEX =
  /\$\{\s*\(\$\.START\.ChemicalProp\s*==\s*null\)\s*\?\s*''\s*:\s*\(\$\.START\.ChemicalProp\)\.map\([\s\S]*?\)\.join\(''\)\s*\}/g

const resolveVariantStartField = (html: string, variant: ParsedVariantStepData) => {
  if (!html || !variant) return html
  return html
    .replace(/\$\{\$\.START\.variantM\.MatGroup\}/g, variant.START.variantM.MatGroup ?? '')
    .replace(/\$\{\$\.START\.variantM\.MatCode\}/g, variant.START.variantM.MatCode ?? '')
    .replace(/\$\{\$\.START\.variantM\.PlanType\}/g, variant.START.variantM.PlanType ?? '')
    .replace(/\$\{\$\.START\.variantM\.CustomerCode\}/g, variant.START.variantM.CustomerCode ?? '')
    .replace(/\$\{\$\.START\.variantM\.VariantCode\}/g, variant.START.variantM.VariantCode ?? '')
    .replace(/\$\{\$\.START\.variantM\.VariantName\}/g, variant.START.variantM.VariantName ?? '')
    .replace(/\$\{\$\.START\.variantM\.VariantDesc\}/g, variant.START.variantM.VariantDesc ?? '')
}

const resolveVariantTableData = (template: string, variantData: ParsedVariantStepData) => {
  let html = resolveVariantStartField(template, variantData)
  html = replaceBlock(html, CHEMICAL_PROP_REGEX, variantData.START.ChemicalProp, buildVariantRows)
  return html
}

/* ── component ── */

export default function TableViewRender() {
  const [workFlowStepsData, setWorkFlowStepsData] = useState<WorkflowStepTypes | null>(null)
  const [formObj, setFormObj] = useState<any>(null)
  const [startData, setStartData] = useState<ParsedStartData | null>(null)
  const [variantData, setVariantData] = useState<ParsedVariantStepData | null>(null)
  const [orderList, setOrderList] = useState<any[] | null>(null)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const htmlContainerRef = useRef<HTMLDivElement>(null)

  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const instanceId = searchParams.get('instanceId')

  const { currentUser } = useData();
    const { showAlert } = useAlert()

  /* fetch */
  const fetchWorkflowOperation = async (id: string, force = false) => {
    const cacheKey = `workflow-operation:${id}`

    if (!force) {
      const cached = await cache.get<WorkflowStepTypes>(cacheKey)
      if (cached) { setWorkFlowStepsData(cached); return }
    }

    // Offline: serve stale cache before even attempting the network
    if (!navigator.onLine) {
      const stale = await cache.getStale<WorkflowStepTypes>(cacheKey)
      if (stale) { setWorkFlowStepsData(stale); return }
    }

    setLoading(true)
    setError(null)
    try {
      const res = await getWorkflowOperation(id)
      await cache.set(cacheKey, res, WORKFLOW_TTL)
      setWorkFlowStepsData(res)
    } catch (e: any) {
      // Offline fallback: serve stale cache if the request failed due to no network
      if (!navigator.onLine) {
        const stale = await cache.getStale<WorkflowStepTypes>(cacheKey)
        if (stale) { setWorkFlowStepsData(stale); setLoading(false); return }
      }
      setError(e?.response?.data || 'Unable to load workflow data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (instanceId) fetchWorkflowOperation(instanceId)
  }, [instanceId])

  /* parse data */
  useEffect(() => {
    if (!workFlowStepsData?.data) return
    try {
      const parsed = parseWorkflowStepData(workFlowStepsData)
      if (workFlowStepsData.name === 'VariantApproval' && isVariantStep(parsed)) {
        setVariantData(parsed)
        setStartData(null)
        setOrderList(null)
      } else if (
        workFlowStepsData.name === 'OrderApproval' ||
        workFlowStepsData.name === 'MatPlanApproval'
      ) {
        setOrderList((parsed as any).Start || [])
        setStartData(null)
        setVariantData(null)
      } else {
        setStartData(parsed as ParsedStartData)
        setVariantData(null)
        setOrderList(null)
      }
      setStartData(parsed as ParsedStartData)
        setVariantData(null)
        setOrderList(null)
    } catch (e) {
      console.error('Workflow data parse failed', e)
    }
  }, [workFlowStepsData])

  /* parse form config */
  useEffect(() => {
    if (!workFlowStepsData?.configurations) return
    try {
      const parsedConfig = JSON.parse(workFlowStepsData.configurations)
      if (typeof parsedConfig.Form === 'string') {
        setFormObj(JSON.parse(parsedConfig.Form))
      } else {
        setFormObj(parsedConfig.Form)
      }
    } catch (e) {
      console.log('Config/Form parse failed', e)
    }
  }, [workFlowStepsData])
  

  /* init form values */
  useEffect(() => {
    if (!formObj?.FormConfig?.FormItems) return
    const initial: Record<string, any> = {}
    formObj.FormConfig.FormItems.forEach((item: any) => {
      initial[item.Tag] = item.Value ?? item.DDItem?.Value ?? ''
    })
    setFormValues(initial)
  }, [formObj])

  /* resolve HTML */
  const resolvedHtml = (() => {
    const template = formObj?.FormConfig?.ViewData

    // If a template exists, always evaluate it universally — works for any HTML/JS mix
    if (template) {
      return evaluateTemplate(template, startData)
    }

    // No template: fall back to built-in card builders
    if (workFlowStepsData?.name === 'VariantApproval' && variantData) {
      return resolveVariantTableData('', variantData)
    }
    if (workFlowStepsData?.name === 'OrderApproval' && orderList) {
      return buildOrderApprovalCards(orderList)
    }
    if (workFlowStepsData?.name === 'MatPlanApproval' && orderList) {
      return buildMaterialPlanningCards(orderList)
    }
    if (startData) {
      return buildGenericDataCard(startData)
    }
    return ''
  })()

  /* execute <script> tags inside rendered HTML */
  useEffect(() => {
    if (!htmlContainerRef.current || !resolvedHtml) return
    htmlContainerRef.current.querySelectorAll('script').forEach((oldScript) => {
      const newScript = document.createElement('script')
      newScript.textContent = oldScript.textContent
      document.body.appendChild(newScript)
      document.body.removeChild(newScript)
    })
  }, [resolvedHtml])

  /* page title */
  const pageTitle =
    workFlowStepsData?.name === 'VariantApproval' && variantData
      ? 'Variant Approval'
      : workFlowStepsData?.name === 'OrderApproval'
      ? 'Order Approval'
      : workFlowStepsData?.name === 'MatPlanApproval'
      ? 'Material Planning'
      : startData?.SampleCode ?? 'Approval Detail'
    
type DialogMode = 'add' | 'edit' | 'view'
const FORM_ID     = '3DE96F9C-6FDF-4D04-B81B-1F766A57FC10'
interface MasterItem {
  id: number
  vkey: string
  value: string
  dataValue?: string
  status?: number
  [key: string]: any
}
 const [dialogOpen, setDialogOpen]       = useState(false)
  const [dialogMode, setDialogMode]       = useState<DialogMode>('add')
  const [selectedItem, setSelectedItem]   = useState<MasterItem | null>(null)


    const openDialog = (mode: DialogMode, item?: MasterItem) => {
    setDialogMode(mode)
    setDialogOpen(true)
  }
  const masterDataForForm: MasterM | null = selectedItem
      ? { }
      : null

       const modalIcon  = dialogMode === 'edit' ? 'fa-pen-to-square' : dialogMode === 'view' ? 'fa-eye' : 'fa-plus'
         const modalTitle = dialogMode === 'add' ? 'Add ' : dialogMode === 'edit' ? 'Edit ' : 'View'
  /* submit */
  const handleSubmit = async () => {
    if (!formObj?.FormConfig?.FormItems) return
    const invalid = formObj.FormConfig.FormItems.find(
      (i: any) => i.IsReq && !formValues[i.Tag]
    )
    if (invalid) {
      alert(invalid.ValidationMessage || `${invalid.Label} is required`)
      return
    }

      const payload = {
        userId: currentUser?.userID ?? '',
        data: JSON.stringify(formValues),
        source: resolvedHtml,
        currentStepInstanceId: instanceId ?? '',
        status: 0
      };
    
      await postWorkflowOperation(payload);
      showAlert('Operation successful', 'success')
      navigate(-1)
  }

  /* ── loading state ── */
  if (loading) {
    return (
      <div style={fullCenterStyle}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 36, color: brand.primary, marginBottom: 16 }} />
        <p style={{ color: brand.textSecondary, fontSize: 15 }}>Loading workflow data…</p>
      </div>
    )
  }

  /* ── error state ── */
  if (error) {
    return (
      <div style={{ padding: 24 }}>
        <button onClick={() => navigate(-1)} style={backBtnStyle}>
          <i className="fa-solid fa-arrow-left" style={{ marginRight: 7 }} />
          Back
        </button>
        <div style={errorBoxStyle}>
          <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 32, color: brand.error, marginBottom: 12, display: 'block' }} />
          <p style={{ fontSize: 16, fontWeight: 600, color: '#B00020', marginBottom: 8 }}>Something went wrong</p>
          <p style={{ fontSize: 14, color: '#333', lineHeight: 1.5 }}>{error}</p>
          <button
            style={{ ...primaryBtnStyle, marginTop: 16 }}
            onClick={() => { if (instanceId) fetchWorkflowOperation(instanceId, true) }}
          >
            <i className="fa-solid fa-rotate-right" style={{ marginRight: 7 }} />
            Retry
          </button>
        </div>
      </div>
    )
  }

  /* ── main view ── */
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header bar */}
      <div style={headerBarStyle}>
        <button onClick={() => navigate(-1)} style={backBtnInlineStyle}>
          <i className="fa-solid fa-arrow-left" style={{ marginRight: 7 }} />
          Back
        </button>
        <span style={{ fontWeight: 700, fontSize: 17, color: brand.primary }}>{pageTitle}</span>
      </div>

      {/* Content + Footer (single scrollable area) */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {/* HTML view */}
        {resolvedHtml ? (
          <div ref={htmlContainerRef} dangerouslySetInnerHTML={{ __html: resolvedHtml }} />
        ) : (
          <div style={{ textAlign: 'center', color: brand.textSecondary, padding: 48 }}>
            <i className="fa-solid fa-file-circle-question" style={{ fontSize: 32, marginBottom: 12, display: 'block' }} />
            No content to display
          </div>
        )}
{/* {currentUser?.roleId === '566de1d6-04bf-4a0c-9886-840b5d8cd63c' &&(
         <button style={submitBtnStyle} >
                <i className="fa-solid fa-edit-pen" style={{ marginRight: 8 }}  onClick={() => openDialog('edit')}/>
                Edit
              </button>
)} */}


{dialogOpen && (
        <Modal title={modalTitle} icon={modalIcon} onClose={() => setDialogOpen(false)}>
          <FormRender
            formId={FORM_ID}
            masterData={masterDataForForm}
            view={dialogMode === 'view'}
            onClose={() => setDialogOpen(false)}
            onSaved={() => { setDialogOpen(false);  }}
          />
        </Modal>
      )}

        {/* Footer form — row layout */}
        {formObj?.FormConfig?.FormItems?.length > 0 && (
          <div style={footerStyle}>
            <div style={footerRowStyle}>
              {formObj.FormConfig.FormItems.map((item: any, index: number) => {
                switch (item.Type) {
                  case 'TextBox':
                    return (
                      <div key={index} style={{ flex: 1, minWidth: 160 }}>
                        <RNInput
                          label={item.Label}
                          value={formValues[item.Tag] ?? ''}
                          onChangeText={(text: string) =>
                            setFormValues((prev) => ({ ...prev, [item.Tag]: text }))
                          }
                        />
                      </div>
                    )

                  case 'Choice': {
                    const options = item.DDItem?.JsonData ? JSON.parse(item.DDItem.JsonData) : []
                    return (
                      <div key={index} style={{ flex: 1, minWidth: 160, marginBottom: 16 }}>
                        <label style={selectLabelStyle}>{item.Label}</label>
                        <select
                          value={formValues[item.Tag] ?? ''}
                          onChange={(e) =>
                            setFormValues((prev) => ({ ...prev, [item.Tag]: e.target.value }))
                          }
                          style={selectStyle}
                        >
                          <option value="">— Select {item.Label} —</option>
                          {options.map((opt: any) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.text}
                            </option>
                          ))}
                        </select>
                      </div>
                    )
                  }

                  default:
                    return null
                }
              })}

              <button style={submitBtnStyle} onClick={handleSubmit}>
                <i className="fa-solid fa-paper-plane" style={{ marginRight: 8 }} />
                Submit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

 

/* ── styles ── */

const fullCenterStyle: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 48,
  minHeight: 300,
}

const errorBoxStyle: React.CSSProperties = {
  padding: 24,
  borderRadius: 10,
  backgroundColor: '#FFF3F3',
  border: '1px solid #F5C2C2',
  maxWidth: 480,
  textAlign: 'center',
  marginTop: 16,
}

const backBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  marginBottom: 16,
  padding: '8px 16px',
  backgroundColor: '#f0f0f0',
  border: 'none',
  borderRadius: 8,
  cursor: 'pointer',
  fontSize: 14,
  fontWeight: 500,
  color: brand.textPrimary,
}

const primaryBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '9px 20px',
  backgroundColor: brand.primary,
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
}

const headerBarStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  padding: '12px 20px',
  borderBottom: '1px solid #e0e0e0',
  backgroundColor: '#fff',
  flexShrink: 0,
}

const backBtnInlineStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '6px 14px',
  backgroundColor: '#f0f0f0',
  border: 'none',
  borderRadius: 7,
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 500,
  color: brand.textPrimary,
}

const footerStyle: React.CSSProperties = {
  padding: '16px 0',
  borderTop: '1px solid #e0e0e0',
  marginTop: 16,
}

const footerRowStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const submitBtnStyle: React.CSSProperties = {
  padding: '10px 24px',
  backgroundColor: '#1976d2',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  fontSize: 15,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  whiteSpace: 'nowrap',
  alignSelf: 'flex-end',
}

const selectLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 500,
  color: brand.textSecondary,
  marginBottom: 6,
}

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  border: '1.5px solid #ccc',
  borderRadius: 8,
  fontSize: 14,
  color: brand.textPrimary,
  backgroundColor: '#fff',
  outline: 'none',
  cursor: 'pointer',
}
