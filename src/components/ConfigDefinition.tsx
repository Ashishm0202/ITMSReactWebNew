import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { brand } from '../theme/colors'
import {
  FormFieldsApi,
  LookupApi,
  DataSourceApi,
  ConfigSchemaApi,
} from '../services/Api'
import { useData } from '../context/DataProvider'

/* ── Types ─────────────────────────────────────────────────────────── */

interface SizingM {
  xs?: number | null
  sm?: number | null
  md?: number | null
  lg?: number | null
  xl?: number | null
}

interface ConfigSchemaM {
  id?: string
  formId?: string
  fieldId?: string
  fieldName?: string
  display?: string
  itemName?: string
  type?: string
  source?: string
  calculation?: string
  sequence?: number | null
  isEditable?: boolean
  isReadonly?: boolean
  isMandatory?: boolean
  isVisible?: boolean
  isSAP?: boolean
  status?: number
  dataSourceID?: string | null
  jsonData?: string
  validation?: string
  validationProperties?: string
  sapName?: string
  sizing?: string
  sizingJson?: SizingM
  reset?: boolean
  createdBy?: string
}

interface ConfigFieldsM {
  id?: string
  fieldName?: string
}

interface LookupM {
  id?: string
  type?: string
  name?: string
}

interface DataSourceM {
  id?: string
  sourceName?: string
  sourceDesc?: string
  fields?: string
}

interface DataSourceFieldV {
  field?: string
}

export interface ConfigFormM {
  id?: string
  name?: string
  description?: string
  workFlowId?: string | null
  createdOn?: string
  createdBy?: string
}

interface Props {
  head: ConfigFormM
  onClose: () => void
}

const defaultSchema = (): ConfigSchemaM => ({ status: 0 })

const SIZING_KEYS: (keyof SizingM)[] = ['xs', 'sm', 'md', 'lg', 'xl']


/* ── Component ─────────────────────────────────────────────────────── */

export default function ConfigDefinition({ head, onClose }: Props) {
  const { currentUser } = useData()

  /* ─ data ─ */
  const [schemaList, setSchemaList] = useState<ConfigSchemaM[]>([])
  const [allFields, setAllFields] = useState<ConfigFieldsM[]>([])
  const [lookups, setLookups] = useState<LookupM[]>([])
  const [dataSources, setDataSources] = useState<DataSourceM[]>([])

  /* ─ loading ─ */
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [seqBusy, setSeqBusy] = useState(false)

  /* ─ form state ─ */
  const [form, setForm] = useState<ConfigSchemaM>(defaultSchema())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)

  /* ─ autocomplete: fields ─ */
  const [fieldSearch, setFieldSearch] = useState('')
  const [fieldOpen, setFieldOpen] = useState(false)
  const [selectedField, setSelectedField] = useState<ConfigFieldsM | null>(null)
  const fieldRef = useRef<HTMLDivElement>(null)

  /* ─ autocomplete: data source ─ */
  const [dsSearch, setDsSearch] = useState('')
  const [dsOpen, setDsOpen] = useState(false)
  const [selectedDS, setSelectedDS] = useState<DataSourceM | null>(null)
  const [dsFields, setDsFields] = useState<DataSourceFieldV[]>([])
  const dsRef = useRef<HTMLDivElement>(null)

  /* ─ multi-select: special attributes ─ */
  const [attOpen, setAttOpen] = useState(false)
  const [selectedOptions, setSelectedOptions] = useState<string[]>([])
  const attRef = useRef<HTMLDivElement>(null)

  /* ── Derived ────────────────────────────────────────────────────── */

  const sourceNames = useMemo(
    () => lookups.filter(l => l.type === 'SOURCE').map(l => l.name as string),
    [lookups]
  )
  const typeNames = useMemo(
    () => lookups.filter(l => l.type === 'DATATYPE').map(l => l.name as string),
    [lookups]
  )
  const specialAttributes = useMemo(
    () => [...new Set(lookups.filter(l => l.type === 'FORMATTRIBUTES').map(l => l.name as string))],
    [lookups]
  )

  const isCalculatedOrComposite = form.source === 'Calculated' || form.source === 'Composite'

  const activeSchema = useMemo(
    () => [...schemaList.filter(s => s.status !== 1)].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0)),
    [schemaList]
  )
  const deletedSchema = useMemo(() => schemaList.filter(s => s.status === 1), [schemaList])

  const filteredFields = useMemo(
    () =>
      allFields.filter(
        f =>
          (f.fieldName ?? '').toLowerCase().includes(fieldSearch.toLowerCase()) &&
          (!form.id
            ? !schemaList.some(s => s.fieldId === f.id && s.status !== 1)
            : true)
      ),
    [allFields, fieldSearch, schemaList, form.id]
  )

  const filteredDS = useMemo(
    () =>
      dataSources.filter(d =>
        `${d.sourceName} ${d.sourceDesc}`.toLowerCase().includes(dsSearch.toLowerCase())
      ),
    [dataSources, dsSearch]
  )

  /* ── Outside-click handler ──────────────────────────────────────── */

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (fieldRef.current && !fieldRef.current.contains(e.target as Node)) setFieldOpen(false)
      if (dsRef.current && !dsRef.current.contains(e.target as Node)) setDsOpen(false)
      if (attRef.current && !attRef.current.contains(e.target as Node)) setAttOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  /* ── Load schema ────────────────────────────────────────────────── */

  const loadSchema = useCallback(async () => {
    if (!head.id) return
    try {
      const data = await ConfigSchemaApi.getByFormId(head.id)
      setSchemaList(data ?? [])
    } catch {
      setSchemaList([])
    }
  }, [head.id])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      try {
        const [fieldsData, lookupsData, dsData] = await Promise.all([
          FormFieldsApi.getAll(),
          LookupApi.getAll(),
          DataSourceApi.getActive(),
        ])
        setAllFields(fieldsData ?? [])
        setLookups(lookupsData ?? [])
        setDataSources(dsData ?? [])
        await loadSchema()
      } catch {
        /* silent */
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [loadSchema])

  /* ── Field autocomplete ─────────────────────────────────────────── */

  const selectField = (f: ConfigFieldsM) => {
    if (!form.display || form.display === selectedField?.fieldName) {
      setForm(prev => ({ ...prev, display: f.fieldName, fieldId: f.id, fieldName: f.fieldName }))
    } else {
      setForm(prev => ({ ...prev, fieldId: f.id, fieldName: f.fieldName }))
    }
    setSelectedField(f)
    setFieldSearch(f.fieldName ?? '')
    setFieldOpen(false)
    setErrors(e => ({ ...e, fieldId: '' }))
  }

  const clearField = () => {
    setSelectedField(null)
    setForm(prev => ({ ...prev, fieldId: undefined, fieldName: undefined }))
    setFieldSearch('')
  }

  /* ── Source change ──────────────────────────────────────────────── */

  const handleSourceChange = (val: string) => {
    setForm(prev => ({
      ...prev,
      source: val,
      type: val === 'Calculated' || val === 'Composite' ? 'NUMBER' : prev.type,
    }))
    setErrors(e => ({ ...e, source: '' }))
  }

  /* ── Special attributes multiselect ────────────────────────────── */

  const toggleAttribute = (att: string) => {
    setSelectedOptions(prev => {
      const next = prev.includes(att) ? prev.filter(o => o !== att) : [...prev, att]
      setForm(f => ({
        ...f,
        isMandatory: next.includes('Mandatory'),
        isVisible: next.includes('Show'),
        isSAP: next.includes('ToSAP'),
        isEditable: next.includes('Editable'),
        isReadonly: next.includes('Readonly'),
      }))
      return next
    })
  }

  /* ── DataSource autocomplete ────────────────────────────────────── */

  const selectDS = (ds: DataSourceM) => {
    setSelectedDS(ds)
    setDsSearch(`${ds.sourceName} (${ds.sourceDesc})`)
    setDsOpen(false)
    try { setDsFields(ds.fields ? JSON.parse(ds.fields) : []) } catch { setDsFields([]) }
    setForm(prev => ({ ...prev, dataSourceID: ds.id }))
  }

  const clearDS = () => {
    setSelectedDS(null)
    setDsSearch('')
    setDsFields([])
    setForm(prev => ({ ...prev, dataSourceID: null }))
  }

  /* ── Sequence ───────────────────────────────────────────────────── */

  const swapSequence = (a: ConfigSchemaM, b: ConfigSchemaM) => {
    setSchemaList(prev =>
      prev.map(s => {
        if (s.id === a.id) return { ...s, sequence: b.sequence }
        if (s.id === b.id) return { ...s, sequence: a.sequence }
        return s
      })
    )
  }

  const saveSequence = async () => {
    setSeqBusy(true)
    try {
      await ConfigSchemaApi.saveSequence(activeSchema)
      resetForm()
      await loadSchema()
    } catch {
      /* silent */
    } finally {
      setSeqBusy(false)
    }
  }

  /* ── Edit / Delete ──────────────────────────────────────────────── */

  const editSchema = (item: ConfigSchemaM) => {
    const cloned: ConfigSchemaM = { ...item }
    try { cloned.sizingJson = cloned.sizing ? JSON.parse(cloned.sizing) : {} } catch { cloned.sizingJson = {} }
    setForm(cloned)

    const opts: string[] = []
    if (cloned.isMandatory) opts.push('Mandatory')
    if (cloned.isVisible) opts.push('Show')
    if (cloned.isSAP) opts.push('ToSAP')
    if (cloned.isReadonly) opts.push('Readonly')
    if (cloned.isEditable) opts.push('Editable')
    setSelectedOptions(opts)

    const f = allFields.find(f => f.id === cloned.fieldId)
    if (f) { setSelectedField(f); setFieldSearch(f.fieldName ?? '') }

    if (cloned.dataSourceID) {
      const ds = dataSources.find(d => d.id === cloned.dataSourceID)
      if (ds) {
        setSelectedDS(ds)
        setDsSearch(`${ds.sourceName} (${ds.sourceDesc})`)
        try { setDsFields(ds.fields ? JSON.parse(ds.fields) : []) } catch { setDsFields([]) }
      }
    }

    setErrors({})
    setSubmitError(null)
  }

  const deleteSchema = async (item: ConfigSchemaM) => {
    try {
      await ConfigSchemaApi.save({ ...item, status: item.status === 0 ? 1 : 0 })
      await loadSchema()
    } catch {
      /* silent */
    }
  }

  /* ── Submit ─────────────────────────────────────────────────────── */

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.fieldId) e.fieldId = 'Field is required.'
    if (!form.source) e.source = 'Source is required.'
    if (!isCalculatedOrComposite && form.source !== 'Api' && !form.type) e.type = 'Type is required.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setBusy(true)
    setSubmitError(null)
    try {
      const payload: ConfigSchemaM = {
        ...form,
        dataSourceID: selectedDS?.id ?? form.dataSourceID ?? null,
        sizing: JSON.stringify(form.sizingJson ?? {}),
      }
      if (!payload.id) {
        const maxSeq = activeSchema.length > 0 ? Math.max(...activeSchema.map(s => s.sequence ?? 0)) : 0
        payload.formId = head.id
        payload.sequence = maxSeq + 1
        payload.createdBy = currentUser?.username ?? ''
      }
      await ConfigSchemaApi.save(payload)
      resetForm()
      await loadSchema()
    } catch {
      setSubmitError('Failed to save. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const resetForm = () => {
    setForm(defaultSchema())
    setSelectedField(null)
    setSelectedDS(null)
    setDsFields([])
    setSelectedOptions([])
    setFieldSearch('')
    setDsSearch('')
    setErrors({})
    setSubmitError(null)
  }

  /* ── Render ─────────────────────────────────────────────────────── */

  return (
    <div style={S.overlay}>
      <div style={S.panel}>
        {/* Header */}
        <div style={S.header}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>Config Definition</div>
            <div style={{ fontSize: 12, opacity: 0.8, marginTop: 2 }}>{head.name}</div>
          </div>
          <button onClick={onClose} style={S.closeBtn} title="Close">
            <i className="fa-solid fa-xmark" style={{ fontSize: 20 }} />
          </button>
        </div>

        {/* Content */}
        <div style={S.scrollArea}>
          {loading ? (
            <div style={S.center}>
              <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
              Loading…
            </div>
          ) : (
            <>
              {/* ── Add / Edit Form ── */}
              <div style={S.card}>
                <div style={S.sectionTitle}>
                  <i className={`fa-solid fa-${form.id ? 'pen-to-square' : 'circle-plus'}`} style={{ marginRight: 8 }} />
                  {form.id ? 'Edit Schema Field' : 'Add Schema Field'}
                </div>

                {submitError && (
                  <div style={S.errorBanner}>
                    <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 8 }} />
                    {submitError}
                  </div>
                )}

                {/* Form grid — wrapping flex row, md~2 columns per item */}
                <div style={S.formGrid}>
                  {/* Fields autocomplete */}
                  <div style={S.col} ref={fieldRef}>
                    <label style={S.label}>Fields <span style={{ color: brand.error }}>*</span></label>
                    <div style={{ position: 'relative' }}>
                      <input
                        style={{ ...S.input, ...(errors.fieldId ? S.inputErr : {}), paddingRight: selectedField ? 30 : undefined }}
                        value={fieldSearch}
                        disabled={!!form.id}
                        onChange={e => { setFieldSearch(e.target.value); setFieldOpen(true); if (!e.target.value) clearField() }}
                        onFocus={() => setFieldOpen(true)}
                        placeholder="Search field…"
                        autoComplete="off"
                      />
                      {selectedField && !form.id && (
                        <button type="button" style={S.clearBtn} onClick={clearField}>
                          <i className="fa-solid fa-xmark" style={{ fontSize: 10 }} />
                        </button>
                      )}
                      {fieldOpen && filteredFields.length > 0 && (
                        <div style={S.dropdown}>
                          {filteredFields.map(f => (
                            <div key={f.id} style={S.dropItem} onMouseDown={() => selectField(f)}>
                              {f.fieldName}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {errors.fieldId && <span style={S.errTxt}>{errors.fieldId}</span>}
                  </div>

                  {/* Display Name */}
                  <div style={S.col}>
                    <label style={S.label}>Display Name</label>
                    <input style={S.input} value={form.display ?? ''} onChange={e => setForm(f => ({ ...f, display: e.target.value }))} placeholder="Display name" />
                  </div>

                  {/* Tag Name */}
                  <div style={S.col}>
                    <label style={S.label}>Tag Name</label>
                    <input style={S.input} value={form.itemName ?? ''} onChange={e => setForm(f => ({ ...f, itemName: e.target.value }))} placeholder="Tag name" />
                  </div>

                  {/* Source */}
                  <div style={S.col}>
                    <label style={S.label}>Source <span style={{ color: brand.error }}>*</span></label>
                    <select
                      style={{ ...S.input, ...(errors.source ? S.inputErr : {}) }}
                      value={form.source ?? ''}
                      onChange={e => handleSourceChange(e.target.value)}
                    >
                      <option value="">Select source…</option>
                      {sourceNames.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                    {errors.source && <span style={S.errTxt}>{errors.source}</span>}
                  </div>

                  {/* Type (conditional by source) */}
                  {form.source && form.source !== 'Api' && (
                    <div style={S.col}>
                      <label style={S.label}>Type {!isCalculatedOrComposite && <span style={{ color: brand.error }}>*</span>}</label>
                      {isCalculatedOrComposite ? (
                        <input style={{ ...S.input, backgroundColor: '#f0f0f0', color: '#888' }} value="NUMBER" disabled />
                      ) : (
                        <select
                          style={{ ...S.input, ...(errors.type ? S.inputErr : {}) }}
                          value={form.type ?? ''}
                          onChange={e => { setForm(f => ({ ...f, type: e.target.value })); setErrors(er => ({ ...er, type: '' })) }}
                        >
                          <option value="">Select type…</option>
                          {typeNames.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                      )}
                      {errors.type && <span style={S.errTxt}>{errors.type}</span>}
                    </div>
                  )}

                  {/* Calculation (Calculated source) */}
                  {form.source === 'Calculated' && (
                    <div style={S.col}>
                      <label style={S.label}>Calculation</label>
                      <input
                        style={{ ...S.input, backgroundColor: '#f0f0f0' }}
                        value={form.calculation ?? ''}
                        readOnly
                        placeholder="Calculation expression"
                      />
                    </div>
                  )}

                  {/* SAP Name */}
                  <div style={S.col}>
                    <label style={S.label}>SAP Name</label>
                    <input style={S.input} value={form.sapName ?? ''} onChange={e => setForm(f => ({ ...f, sapName: e.target.value }))} placeholder="SAP name" />
                  </div>

                  {/* Validation */}
                  <div style={S.col}>
                    <label style={S.label}>Validation</label>
                    <input style={S.input} value={form.validation ?? ''} onChange={e => setForm(f => ({ ...f, validation: e.target.value }))} placeholder="Regex / rule" />
                  </div>

                  {/* Validation Properties */}
                  <div style={S.col}>
                    <label style={S.label}>Validation Properties</label>
                    <input style={S.input} value={form.validationProperties ?? ''} onChange={e => setForm(f => ({ ...f, validationProperties: e.target.value }))} placeholder="Validation properties" />
                  </div>

                  {/* Calculation Param (non-Calculated source) */}
                  {form.source !== 'Calculated' && (
                    <div style={S.col}>
                      <label style={S.label}>Calculation Param</label>
                      <input style={S.input} value={form.calculation ?? ''} onChange={e => setForm(f => ({ ...f, calculation: e.target.value }))} placeholder="Calculation param" />
                    </div>
                  )}

                  {/* Special Attributes multiselect */}
                  <div style={{ ...S.col, flex: '1 1 220px' }} ref={attRef}>
                    <label style={S.label}>Special Attribute</label>
                    <div style={{ position: 'relative' }}>
                      <div
                        style={{ ...S.input, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', userSelect: 'none', minHeight: 36 }}
                        onClick={() => setAttOpen(o => !o)}
                      >
                        <span style={{ fontSize: 13, color: selectedOptions.length ? brand.textPrimary : '#aaa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {selectedOptions.length ? selectedOptions.join(', ') : 'Select attributes…'}
                        </span>
                        <i className={`fa-solid fa-chevron-${attOpen ? 'up' : 'down'}`} style={{ fontSize: 10, color: '#888', flexShrink: 0 }} />
                      </div>
                      {attOpen && (
                        <div style={{ ...S.dropdown, zIndex: 50 }}>
                          {specialAttributes.map(att => (
                            <div
                              key={att}
                              style={{ ...S.dropItem, display: 'flex', alignItems: 'center', gap: 8 }}
                              onMouseDown={e => { e.preventDefault(); toggleAttribute(att) }}
                            >
                              <input type="checkbox" readOnly checked={selectedOptions.includes(att)} style={{ margin: 0, cursor: 'pointer' }} />
                              <span style={{ fontSize: 13 }}>{att}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sizing row */}
                <div style={{ marginTop: 14 }}>
                  <label style={S.label}>Responsive Sizing</label>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {SIZING_KEYS.map(key => (
                      <div key={key} style={{ flex: '1 1 70px', minWidth: 60 }}>
                        <label style={{ ...S.label, textTransform: 'uppercase', fontSize: 11 }}>{key}</label>
                        <input
                          type="number"
                          style={{ ...S.input, padding: '7px 8px' }}
                          value={form.sizingJson?.[key] ?? ''}
                          onChange={e => setForm(f => ({
                            ...f,
                            sizingJson: { ...(f.sizingJson ?? {}), [key]: e.target.value ? Number(e.target.value) : null },
                          }))}
                          min={0}
                          max={12}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* DataSource + JSON (if type is DROPDOWN) */}
                {form.type === 'DROPDOWN' && (
                  <div style={{ marginTop: 14 }}>
                    <label style={S.label}>Data Source</label>
                    <div style={{ position: 'relative', maxWidth: 500 }} ref={dsRef}>
                      <input
                        style={{ ...S.input, paddingRight: selectedDS ? 30 : undefined }}
                        value={dsSearch}
                        onChange={e => { setDsSearch(e.target.value); setDsOpen(true); if (!e.target.value) clearDS() }}
                        onFocus={() => setDsOpen(true)}
                        placeholder="Search data source…"
                        autoComplete="off"
                      />
                      {selectedDS && (
                        <button type="button" style={S.clearBtn} onClick={clearDS}>
                          <i className="fa-solid fa-xmark" style={{ fontSize: 10 }} />
                        </button>
                      )}
                      {dsOpen && filteredDS.length > 0 && (
                        <div style={S.dropdown}>
                          {filteredDS.map(d => (
                            <div key={d.id} style={S.dropItem} onMouseDown={() => selectDS(d)}>
                              <div style={{ fontWeight: 600, fontSize: 13 }}>{d.sourceName}</div>
                              <div style={{ fontSize: 12, color: brand.textSecondary }}>{d.sourceDesc}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {dsFields.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {dsFields.map((df, i) => (
                          <span key={i} style={S.chip}>{df.field}</span>
                        ))}
                      </div>
                    )}

                    <div style={{ marginTop: 12 }}>
                      <label style={S.label}>JSON Data</label>
                      <textarea
                        style={{ ...S.input, minHeight: 80, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }}
                        value={form.jsonData ?? ''}
                        onChange={e => setForm(f => ({ ...f, jsonData: e.target.value }))}
                        placeholder="Enter source data…"
                      />
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                  <button onClick={handleSubmit} style={S.saveBtn} disabled={busy}>
                    {busy
                      ? <><i className="fa-solid fa-circle-notch fa-spin" style={{ marginRight: 6 }} />Saving…</>
                      : <><i className="fa-solid fa-floppy-disk" style={{ marginRight: 6 }} />Save</>}
                  </button>
                  <button onClick={resetForm} style={S.resetBtn} disabled={busy}>
                    <i className="fa-solid fa-rotate-left" style={{ marginRight: 6 }} />Reset
                  </button>
                </div>
              </div>

              {/* ── Schema items table ── */}
              <div style={S.card}>
                <div style={S.sectionTitle}>
                  <i className="fa-solid fa-table-list" style={{ marginRight: 8 }} />
                  Schema Fields
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ ...S.table, minWidth: 900 }}>
                    <thead>
                      <tr style={{ backgroundColor: brand.primary }}>
                        {['Fields', 'Display', 'Type', 'Source', 'Calc Param', 'Seq',
                          'Editable', 'Readonly', 'Mandatory', 'Show', 'ToSAP', 'Action'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {/* ─ Non Deleted group ─ */}
                      <tr>
                        <td colSpan={12} style={S.groupHeader}>
                          <span style={{ fontWeight: 700, marginRight: 12 }}>Non Deleted</span>
                          <button
                            onClick={saveSequence}
                            style={{ ...S.priBtn, padding: '4px 12px', fontSize: 12 }}
                            disabled={seqBusy || activeSchema.length === 0}
                          >
                            {seqBusy
                              ? <i className="fa-solid fa-circle-notch fa-spin" />
                              : <><i className="fa-solid fa-floppy-disk" style={{ marginRight: 5 }} />Save Sequence</>}
                          </button>
                        </td>
                      </tr>
                      {activeSchema.length === 0 ? (
                        <tr>
                          <td colSpan={12} style={{ ...S.td, textAlign: 'center', color: brand.textSecondary }}>
                            No fields added yet.
                          </td>
                        </tr>
                      ) : (
                        activeSchema.map((item, i) => (
                          <tr
                            key={item.id ?? i}
                            style={{ backgroundColor: i % 2 === 0 ? '#fff' : '#f9fbff' }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#eef5ff')}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = i % 2 === 0 ? '#fff' : '#f9fbff')}
                          >
                            <td style={{ ...S.td, fontWeight: 500 }}>{item.fieldName}</td>
                            <td style={S.td}>{item.display}</td>
                            <td style={S.td}>{item.type}</td>
                            <td style={S.td}>{item.source}</td>
                            <td style={S.td}>{item.calculation}</td>
                            <td style={{ ...S.td, textAlign: 'center' }}>{item.sequence}</td>
                            <BoolCell val={item.isEditable} />
                            <BoolCell val={item.isReadonly} />
                            <BoolCell val={item.isMandatory} />
                            <BoolCell val={item.isVisible} />
                            <BoolCell val={item.isSAP} />
                            <td style={{ ...S.td, textAlign: 'center' }}>
                              <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                                {i > 0 && (
                                  <button style={S.iconBtn(brand.secondary)} onClick={() => swapSequence(item, activeSchema[i - 1])} title="Move Up">
                                    <i className="fa-solid fa-arrow-up" />
                                  </button>
                                )}
                                {i < activeSchema.length - 1 && (
                                  <button style={S.iconBtn(brand.secondary)} onClick={() => swapSequence(item, activeSchema[i + 1])} title="Move Down">
                                    <i className="fa-solid fa-arrow-down" />
                                  </button>
                                )}
                                <button style={S.iconBtn(brand.primary)} onClick={() => editSchema(item)} title="Edit">
                                  <i className="fa-solid fa-pen" />
                                </button>
                                <button style={S.iconBtn('#e53935')} onClick={() => deleteSchema(item)} title="Delete">
                                  <i className="fa-solid fa-trash" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}

                      {/* ─ Deleted group ─ */}
                      {deletedSchema.length > 0 && (
                        <>
                          <tr>
                            <td colSpan={12} style={{ ...S.groupHeader, backgroundColor: '#ffebee', color: '#c62828' }}>
                              <span style={{ fontWeight: 700 }}>Deleted</span>
                            </td>
                          </tr>
                          {deletedSchema.map((item, i) => (
                            <tr key={item.id ?? `d${i}`} style={{ backgroundColor: '#fff5f5', opacity: 0.85 }}>
                              <td style={{ ...S.td, fontWeight: 500, textDecoration: 'line-through' }}>{item.fieldName}</td>
                              <td style={S.td}>{item.display}</td>
                              <td style={S.td}>{item.type}</td>
                              <td style={S.td}>{item.source}</td>
                              <td style={S.td}>{item.calculation}</td>
                              <td style={{ ...S.td, textAlign: 'center' }}>{item.sequence}</td>
                              {[...Array(5)].map((_, k) => <td key={k} style={S.td} />)}
                              <td style={{ ...S.td, textAlign: 'center' }}>
                                <button style={S.iconBtn('#e53935')} onClick={() => deleteSchema(item)} title="Undelete">
                                  <i className="fa-solid fa-trash-arrow-up" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── Boolean cell helper ────────────────────────────────────────────── */
function BoolCell({ val }: { val?: boolean }) {
  return (
    <td style={{ padding: '10px 12px', borderBottom: '1px solid #eee', textAlign: 'center', fontSize: 14 }}>
      {val ? <i className="fa-solid fa-check" style={{ color: brand.secondary }} /> : ''}
    </td>
  )
}

/* ── Styles ─────────────────────────────────────────────────────────── */
const S = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    zIndex: 900,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  } as React.CSSProperties,

  panel: {
    width: '100vw',
    height: '100vh',
    backgroundColor: brand.background,
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 0 40px rgba(0,0,0,0.25)',
  } as React.CSSProperties,

  header: {
    backgroundColor: brand.primary,
    color: '#fff',
    padding: '14px 20px',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexShrink: 0,
  } as React.CSSProperties,

  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#fff',
    cursor: 'pointer',
    padding: 4,
    borderRadius: 4,
    lineHeight: 1,
    opacity: 0.8,
  } as React.CSSProperties,

  scrollArea: {
    flex: 1,
    overflowY: 'auto',
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  } as React.CSSProperties,

  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
    padding: 20,
  } as React.CSSProperties,

  sectionTitle: {
    fontSize: 15,
    fontWeight: 700,
    color: brand.primary,
    marginBottom: 14,
    display: 'flex',
    alignItems: 'center',
  } as React.CSSProperties,

  center: {
    padding: 40,
    textAlign: 'center',
    color: brand.textSecondary,
  } as React.CSSProperties,

  formGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 12,
  } as React.CSSProperties,

  col: {
    flex: '1 1 170px',
    minWidth: 150,
  } as React.CSSProperties,

  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    color: brand.textPrimary,
    marginBottom: 5,
  } as React.CSSProperties,

  input: {
    width: '100%',
    padding: '8px 10px',
    border: '1px solid #ccc',
    borderRadius: 6,
    fontSize: 13,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s',
    backgroundColor: '#fff',
  } as React.CSSProperties,

  inputErr: { borderColor: brand.error } as React.CSSProperties,

  errTxt: {
    fontSize: 11,
    color: brand.error,
    marginTop: 3,
    display: 'block',
  } as React.CSSProperties,

  errorBanner: {
    backgroundColor: '#fff3f3',
    border: '1px solid #ffcccc',
    color: brand.error,
    borderRadius: 6,
    padding: '10px 14px',
    fontSize: 13,
    marginBottom: 14,
    display: 'flex',
    alignItems: 'center',
  } as React.CSSProperties,

  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    border: '1px solid #ddd',
    borderRadius: 6,
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    zIndex: 30,
    maxHeight: 220,
    overflowY: 'auto',
    marginTop: 2,
  } as React.CSSProperties,

  dropItem: {
    padding: '8px 12px',
    cursor: 'pointer',
    borderBottom: '1px solid #f0f0f0',
    fontSize: 13,
  } as React.CSSProperties,

  clearBtn: {
    position: 'absolute',
    right: 8,
    top: '50%',
    transform: 'translateY(-50%)',
    background: '#e0e0e0',
    border: 'none',
    borderRadius: '50%',
    width: 18,
    height: 18,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    color: '#555',
    zIndex: 1,
  } as React.CSSProperties,

  chip: {
    padding: '3px 10px',
    backgroundColor: brand.primaryLight,
    color: brand.primary,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: 500,
  } as React.CSSProperties,

  table: {
    width: '100%',
    borderCollapse: 'collapse',
  } as React.CSSProperties,

  th: {
    padding: '10px 12px',
    textAlign: 'left',
    color: '#fff',
    fontWeight: 600,
    fontSize: 12,
    whiteSpace: 'nowrap',
  } as React.CSSProperties,

  td: {
    padding: '10px 12px',
    fontSize: 13,
    color: brand.textPrimary,
    borderBottom: '1px solid #eee',
    whiteSpace: 'nowrap',
  } as React.CSSProperties,

  groupHeader: {
    padding: '8px 12px',
    backgroundColor: '#f0f4fa',
    color: brand.primary,
    fontWeight: 600,
    fontSize: 13,
    borderBottom: '1px solid #e0e7f0',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  } as React.CSSProperties,

  iconBtn: (bg: string): React.CSSProperties => ({
    width: 28,
    height: 28,
    backgroundColor: bg,
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 12,
    flexShrink: 0,
  }),

  saveBtn: {
    padding: '8px 20px',
    backgroundColor: brand.info,
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  } as React.CSSProperties,

  resetBtn: {
    padding: '8px 20px',
    backgroundColor: brand.tertiary,
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  } as React.CSSProperties,

  priBtn: {
    padding: '7px 14px',
    backgroundColor: brand.primary,
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  } as React.CSSProperties,

  secBtn: {
    padding: '7px 14px',
    backgroundColor: '#f5f5f5',
    color: brand.textPrimary,
    border: '1px solid #ccc',
    borderRadius: 6,
    fontSize: 13,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  } as React.CSSProperties,
}
