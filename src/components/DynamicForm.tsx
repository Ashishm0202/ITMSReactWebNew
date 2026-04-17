import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import axios from 'axios'
import axiosCon from '../services/AxiosConnection'
import appAxiosCon from '../services/ApplicationConnection'
import { brand } from '../theme/colors'
import { MasterM } from '../types/Master'

/* ─── DataSource ──────────────────────────────────────────────────── */

interface DataSourceM {
  id: string
  uriFormat?: string | null
  [key: string]: unknown
}

/* ─── Parivahan ──────────────────────────────────────────────────── */

interface ParivahanM {
  vehicle_Category?: string | null
  make?: string | null
  owner_Name?: string | null
  rC_No?: string | null
  engine_No?: string | null
  chassis_No?: string | null
  rC_Valid_to?: string | null
  insurance_Number?: string | null
  insurance_Valid_TO?: string | null
  permit_Number?: string | null
  permit_Valid_To?: string | null
  puC_Number?: string | null
  puC_Valid_To?: string | null
  gross_Weight?: number | string | null
  tare_Weight?: number | string | null
  net_Carrying_Capacity?: number | string | null
}

// Mirrors Blazor LoadParivahanData displayToPropertyMap — keyed by field.display (case-insensitive)
const PARIVAHAN_DISPLAY_MAP: Record<string, keyof ParivahanM> = {
  'vehicle type':                 'vehicle_Category',
  'vehicle manufacture':          'make',
  'owner name':                   'owner_Name',
  'vehicle number':               'rC_No',
  'engine number':                'engine_No',
  'chassis number':               'chassis_No',
  'rc number':                    'rC_No',
  'rc validity date':             'rC_Valid_to',
  'insurance number':             'insurance_Number',
  'insurance validity date':      'insurance_Valid_TO',
  'permit number':                'permit_Number',
  'permit validity date':         'permit_Valid_To',
  'puc number':                   'puC_Number',
  'vehicle puc validity date':    'puC_Valid_To',
  'vehicle gross weight (mt)':    'gross_Weight',
  'vehicle tare weight (mt)':     'tare_Weight',
  'vehicle allow weight (mt)':    'net_Carrying_Capacity',
}

const PARIVAHAN_USER_ID = '58abff44-5f44-4c58-98dd-ba3685827b33'

/* ─── Sarathi (Driver Licence) ───────────────────────────────────── */

interface SarathiM {
  firstName?: string | null
  middleNo?: string | null
  lastName?: string | null
  date_of_Birth?: string | null
  license_Valid_From?: string | null
  license_Valid_To?: string | null
  license_Issuing_Authority?: string | null
  hazardous_Certificate_Number?: string | null
  hazardous_Certificate_Valid_From?: string | null
  hazardous_Certificate_Valid_To?: string | null
  hazardous_Certificate_Issuing_Authority?: string | null
  driver_Aadhar_Number?: string | null
  postal_Code?: string | null
  driverimg?: string | null
  [key: string]: string | null | undefined
}

// Keyed by field.display (lowercase) → SarathiM response field name
// Special value '__fullName' means concatenate firstName + middleNo + lastName
const SARATHI_DISPLAY_MAP: Record<string, string> = {
  'drivername':                     '__fullName',
  'driver name':                    '__fullName',
  'name':                           '__fullName',
  'date of birth':                  'date_of_Birth',
  'dob':                            'date_of_Birth',
  'licence number':                 'license_Valid_To',   // no dlNo in response; best we can do is validity
  'license expiry date':            'license_Valid_To',
  'licexpdate':                     'license_Valid_To',
  'hcv validity date':              'hazardous_Certificate_Valid_To',
  'hcvexpdate':                     'hazardous_Certificate_Valid_To',
  'aadharno':                       'driver_Aadhar_Number',
  'adhar no':                       'driver_Aadhar_Number',
  'aadhar number':                  'driver_Aadhar_Number',
  'driveraddress':                  'address',
  'driver address':                 'address',
  'address':                        'address',
  'driver image':                   'driverimg',
  'driverimage':                    'driverimg',
}

// sapNames that identify the licence-number field (for inline Fetch button)
const SARATHI_FETCH_SAP_NAMES = new Set([
  'DREGNO',
  'LICNO', 'DLNO', 'DL_NO', 'LIC_NO', 'LICENCE_NO', 'LICENSENO', 'LICENCENO',
])

const MONTH_MAP: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
}

/** Normalises any date string to "yyyy-MM-dd" for HTML date inputs.
 *  Handles: "yyyy-MM-dd" (passthrough), "dd-MMM-yyyy" ("10-Dec-2035"),
 *           "dd-MM-yyyy" ("22-02-1995"), "dd-mm-yyyy" (user typed) */
function parseParivahanDate(val: string): string {
  if (!val) return val
  const parts = val.split('-')
  if (parts.length !== 3) return val
  const [a, b, c] = parts
  // Already yyyy-MM-dd (year first, 4-digit)
  if (a.length === 4) return val
  // dd-MMM-yyyy: middle part is alpha month name
  const namedMonth = MONTH_MAP[b.toLowerCase()]
  if (namedMonth) return `${c}-${namedMonth}-${a.padStart(2, '0')}`
  // dd-MM-yyyy: all numeric, day first (c is 4-digit year)
  if (c.length === 4) return `${c}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`
  return val
}

/* ─── Types ──────────────────────────────────────────────────────── */

export interface Sizing {
  xs?: number
  sm?: number
  md?: number
  lg?: number
  xl?: number
}

export interface DDData {
  text: string
  value: string
}

export interface ElementListC {
  itemName: string
  sapName?: string
  type: string
  display: string
  values?: string | null
  dateValue?: string | null        // ISO date string e.g. "2024-06-01"
  ddDatas?: DDData[] | null
  isMandatory?: boolean
  isReadonly?: boolean
  calculation?: string
  validation?: string              // regex pattern
  validationMessage?: string
  validationProperties?: string
  sizing?: string
  sizingJson?: Sizing
  dataSourceID?: string | null
  jsonData?: string | null
  load?: boolean
  tag?: string
}

export interface ConfigFormM {
  name: string
}

/** Methods exposed to parent via ref */
export interface DynamicFormHandle {
  /** Returns serialized JSON keyed by sapName, or throws on invalid */
  serializeAndSubmit: () => Record<string, unknown>
  /** Triggers validation; returns true if all fields are valid */
  validate: () => boolean
}

interface Props {
  formSD: ElementListC[]
  configForm?: ConfigFormM
  masterData?: MasterM | null
  parivahanMode?: boolean
  sarathiMode?: boolean
  onValueChanged?: (fields: ElementListC[]) => void
}

/* ─── Grid helpers ───────────────────────────────────────────────── */

function colWidth(sizingJson?: Sizing): string {
  // priority: lg → md → sm → xs → default 50 %
  const cols = sizingJson?.lg ?? sizingJson?.md ?? sizingJson?.sm ?? sizingJson?.xs ?? 6
  return `${(cols / 12) * 100}%`
}

/* ─── SearchableSelect ───────────────────────────────────────────── */

interface SearchableSelectProps {
  options: DDData[]
  selectedValues: string[]          // array of `value` strings (multi via comma)
  onChange: (values: string[]) => void
  label: string
  required?: boolean
  disabled?: boolean
  error?: string
}

const SearchableSelect = memo(function SearchableSelect({
  options,
  selectedValues,
  onChange,
  label,
  required,
  disabled,
  error,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const filtered = options.filter((o) =>
    (o.text ?? '').toLowerCase().includes(search.toLowerCase())
  )

  const select = (val: string) => {
    onChange([val])
    setOpen(false)
    setSearch('')
  }

  const selected = selectedValues[0] ?? ''
  const displayText = options.find((o) => o.value === selected)?.text ?? ''

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <div
        onClick={() => !disabled && setOpen((p) => !p)}
        style={{
          border: `1px solid ${error ? brand.error : '#bbb'}`,
          borderRadius: 6,
          padding: '10px 12px',
          fontSize: 14,
          cursor: disabled ? 'not-allowed' : 'pointer',
          backgroundColor: disabled ? '#f5f5f5' : '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          minHeight: 42,
          color: displayText ? brand.textPrimary : '#aaa',
        }}
      >
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {displayText || <span style={{ color: '#aaa' }}>Select...</span>}
        </span>
        <i className={`fa-solid fa-chevron-${open ? 'up' : 'down'}`} style={{ fontSize: 12, color: '#888', flexShrink: 0 }} />
      </div>

      {error && <div style={{ color: brand.error, fontSize: 11, marginTop: 2 }}>{error}</div>}

      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000,
          backgroundColor: '#fff', border: '1px solid #ddd',
          borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          maxHeight: 260, overflow: 'hidden', display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ padding: '8px 10px', borderBottom: '1px solid #eee' }}>
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%', border: '1px solid #ddd', borderRadius: 4,
                padding: '6px 10px', fontSize: 13, outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>
          <div style={{ overflowY: 'auto', maxHeight: 200 }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '12px 14px', color: '#aaa', fontSize: 13 }}>No results</div>
            ) : (
              filtered.map((o) => {
                const isSelected = o.value === selected
                return (
                  <div
                    key={o.value}
                    onClick={() => select(o.value)}
                    style={{
                      padding: '9px 14px',
                      fontSize: 13,
                      cursor: 'pointer',
                      backgroundColor: isSelected ? brand.primaryLight : 'transparent',
                      color: isSelected ? brand.primary : brand.textPrimary,
                      fontWeight: isSelected ? 600 : 400,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = '#f5f5f5'
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = 'transparent'
                    }}
                  >
                    {isSelected && <i className="fa-solid fa-check" style={{ color: brand.primary, width: 14, fontSize: 12 }} />}
                    {!isSelected && <span style={{ width: 14, display: 'inline-block' }} />}
                    {o.text}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
})

/* ─── Field wrapper (label + grid cell) ─────────────────────────── */

interface FieldWrapperProps {
  label?: string
  required?: boolean
  error?: string
  sizing?: Sizing
  children: React.ReactNode
  style?: React.CSSProperties
}

const FieldWrapper = memo(function FieldWrapper({ label, required, error, sizing, children, style }: FieldWrapperProps) {
  return (
    <div style={{ width: colWidth(sizing), padding: '6px 8px', boxSizing: 'border-box', ...style }}>
      {label && (
        <label style={{ display: 'block', fontSize: 12, color: error ? brand.error : brand.textSecondary, marginBottom: 4, fontWeight: 500 }}>
          {label}{required && <span style={{ color: brand.error }}> *</span>}
        </label>
      )}
      {children}
      {error && <div style={{ color: brand.error, fontSize: 11, marginTop: 3 }}>{error}</div>}
    </div>
  )
})

/* ─── Input base style ───────────────────────────────────────────── */

const inputBase = (error?: string, disabled?: boolean): React.CSSProperties => ({
  width: '100%',
  boxSizing: 'border-box',
  border: `1px solid ${error ? brand.error : '#bbb'}`,
  borderRadius: 6,
  padding: '9px 12px',
  fontSize: 14,
  color: brand.textPrimary,
  backgroundColor: disabled ? '#f5f5f5' : '#fff',
  outline: 'none',
  fontFamily: 'inherit',
})

/* ─── Main component ─────────────────────────────────────────────── */

const DynamicForm = forwardRef<DynamicFormHandle, Props>(function DynamicForm(
  { formSD: initialFormSD, configForm, masterData, parivahanMode = false, sarathiMode = false, onValueChanged },
  ref
) {
  const [fields, setFields] = useState<ElementListC[]>(() => {
    const mapped = initialFormSD.map((f) => ({
      ...f,
      sizingJson: f.sizingJson ?? parseSizing(f.sizing),
    }))
    return loadEditData(mapped, masterData)
  })

  // Always-current ref — avoids stale closure in useImperativeHandle
  const fieldsRef = useRef(fields)
  fieldsRef.current = fields

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Datasource cache: dataSourceId → fetched array
  const sourceCacheRef = useRef<Record<string, unknown[]>>({})

  // Load all dropdown ddDatas on mount (mirrors Blazor OnInitializedAsync)
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      // 1. Fetch all active datasource configs
      let datasources: DataSourceM[] = []
      try {
        datasources = await axiosCon.getWithHeaders('/datasources/act', { AppID: import.meta.env.VITE_APP_ID ?? '' })
        if (!Array.isArray(datasources)) datasources = []
      } catch { datasources = [] }

      const currentFields = fieldsRef.current
      const formObj = buildFormObj(currentFields)

      // 2. Fetch data for each field that has a dataSourceID (only once per unique ID)
      // API may return PascalCase — read both
      const getFieldDsId  = (f: ElementListC) => f.dataSourceID ?? (f as any).DataSourceID ?? null
      const getFieldJsonData = (f: ElementListC) => f.jsonData ?? (f as any).JsonData ?? null
      const getDsId       = (d: DataSourceM)   => d.id ?? (d as any).ID ?? ''
      const getDsUri      = (d: DataSourceM)   => d.uriFormat ?? (d as any).UriFormat ?? (d as any).uriformat ?? ''

      const fetchPromises = currentFields
        .filter((f) => getFieldDsId(f) && !sourceCacheRef.current[getFieldDsId(f)])
        .map(async (f) => {
          const dsId = getFieldDsId(f)
          const ds = datasources.find((d) => String(getDsId(d)).toLowerCase() === String(dsId).toLowerCase())
          if (!ds) return
          const uriFormat = getDsUri(ds)
          if (!uriFormat) return
          const uri = processUriTemplate(uriFormat, formObj)
          if (!uri) return
          try {
            const res = await axios.get(uri)
            const arr = Array.isArray(res.data) ? res.data : []
            if (!cancelled) sourceCacheRef.current[dsId] = arr
          } catch { /* leave cache empty */ }
        })
      await Promise.all(fetchPromises)
      if (cancelled) return

      // 3. Evaluate jsonData for every dropdown field → set ddDatas
      setFields((prev) =>
        prev.map((f) => {
          if (f.type !== 'DROPDOWN') return f
          const jd = getFieldJsonData(f)
          if (!jd) return f
          const dsId = getFieldDsId(f)
          const data = dsId ? (sourceCacheRef.current[dsId] ?? []) : []
          const ddDatas = evalJsonData(jd, formObj, data)
          return { ...f, ddDatas }
        })
      )
    })()
    return () => { cancelled = true }
  }, []) // run once on mount — schema is final by the time DynamicForm mounts

  /** Re-evaluate cascade dropdowns inline — returns new fields array (no extra setFields) */
  const applyCascade = useCallback((changedItemName: string, updatedFields: ElementListC[]): ElementListC[] => {
    const expr = `form.${changedItemName}`
    const hasDeps = updatedFields.some((f) => {
      const jd = f.jsonData ?? (f as any).JsonData ?? ''
      return f.type === 'DROPDOWN' && jd?.includes(expr)
    })
    if (!hasDeps) return updatedFields
    const formObj = buildFormObj(updatedFields)
    return updatedFields.map((f) => {
      const jd = f.jsonData ?? (f as any).JsonData ?? null
      if (f.type !== 'DROPDOWN' || !jd?.includes(expr)) return f
      const dsId = f.dataSourceID ?? (f as any).DataSourceID ?? null
      const data = dsId ? (sourceCacheRef.current[dsId] ?? []) : []
      return { ...f, ddDatas: evalJsonData(jd, formObj, data) }
    })
  }, [])

  const [parivahanLoading, setParivahanLoading] = useState(false)
  const [parivahanError, setParivahanError] = useState<string | null>(null)
  const [sarathiLoading, setSarathiLoading] = useState(false)
  const [sarathiError, setSarathiError] = useState<string | null>(null)

  const fetchParivahan = async (vehicleNo: string) => {
    if (!vehicleNo.trim()) return
    setParivahanLoading(true)
    setParivahanError(null)
    try {
      const res = await axios.get<ParivahanM>(
        `https://aonapps.in:7082/Vahan/Veh?VehicleNo=${encodeURIComponent(vehicleNo.trim())}&UserID=${PARIVAHAN_USER_ID}`
      )
      const data = res.data
      setFields((prev) =>
        prev.map((f) => {
          const propKey = PARIVAHAN_DISPLAY_MAP[f.display?.toLowerCase() ?? '']
          if (!propKey) return f
          const val = data[propKey]
          if (val == null) return f
          const strVal = f.type === 'DATETIME'
            ? parseParivahanDate(String(val))
            : String(val)
          return setValueForEdit(f, strVal)
        })
      )
    } catch {
      setParivahanError('Failed to fetch vehicle data. Check the vehicle number.')
    } finally {
      setParivahanLoading(false)
    }
  }

  const fetchSarathi = async (dlNo: string) => {
    if (!dlNo.trim()) return
    setSarathiError(null)

    // Find DOB field — supports TEXT (dd-mm-yyyy typed) or DATETIME (yyyy-MM-dd)
    const dobField = fields.find((f) =>
      f.display?.toLowerCase() === 'dob' ||
      f.display?.toLowerCase().includes('date of birth') ||
      f.sapName?.toUpperCase() === 'DOB' ||
      f.sapName?.toUpperCase() === 'DRVDOB'
    )
    const dobRaw = dobField?.dateValue ?? dobField?.values ?? ''
    if (!dobRaw.trim()) {
      setSarathiError('Please enter Date of Birth first.')
      return
    }

    // API expects yyyy-MM-dd (date picker already provides this format)
    const dobForApi = dobRaw.trim()

    setSarathiLoading(true)
    try {
      const res = await axios.get<SarathiM>(
        `https://aonapps.in:7082/Sarathi/Sarathi/01?DlNo=${encodeURIComponent(dlNo.trim())}&Dob=${encodeURIComponent(dobForApi)}&UserID=${PARIVAHAN_USER_ID}`
      )
      const data = res.data

      // Build full name from parts
      const fullName = [data.firstName, data.middleNo, data.lastName]
        .filter(Boolean).join(' ').trim()

      setFields((prev) =>
        prev.map((f) => {
          // DOB was entered by user to make the query — don't overwrite it
          if (
            f.sapName?.toUpperCase() === 'DOB' ||
            f.sapName?.toUpperCase() === 'DRVDOB' ||
            f.display?.toLowerCase().includes('date of birth')
          ) return f

          const propKey = SARATHI_DISPLAY_MAP[f.display?.toLowerCase() ?? '']
          if (!propKey) return f

          let strVal: string
          if (propKey === '__fullName') {
            if (!fullName) return f
            strVal = fullName
          } else {
            const val = data[propKey]
            if (val == null || val === '') return f
            strVal = f.type === 'DATETIME'
              ? parseParivahanDate(String(val))
              : String(val)
          }
          return setValueForEdit(f, strVal)
        })
      )
    } catch {
      setSarathiError('Failed to fetch driver data. Check the licence number and date of birth.')
    } finally {
      setSarathiLoading(false)
    }
  }

  /* Validate a single field value */
  const validateField = (field: ElementListC, value?: string | null): string => {
    if (field.isMandatory && !value?.trim()) return `${field.display} is required!`
    if (field.validation && value && !new RegExp(field.validation).test(value)) {
      return field.validationMessage || `Not a valid input for ${field.display}`
    }
    return ''
  }

  /* Validate all fields */
  const validateAll = (): boolean => {
    const newErrors: Record<string, string> = {}
    fields.forEach((f) => {
      const err = validateField(f, f.type === 'DATETIME' ? f.dateValue : f.values)
      if (err) newErrors[f.itemName] = err
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* Expose methods to parent */
  useImperativeHandle(ref, () => ({
    validate: validateAll,
    serializeAndSubmit: () => {
      if (!validateAll()) throw new Error('Form has validation errors')
      const data: Record<string, unknown> = {}
      fieldsRef.current.forEach((f) => {
        const key: string | undefined = f.display ?? (f as any).Display
        if (!key) return
        data[key] = getValueForSerialize(f)
      })
      return data
    },
  }))

  /* Update a single field */

  const handleChange = useCallback((fieldIdx: number, rawValue: unknown) => {
    const latest = fieldsRef.current[fieldIdx]
    if (!latest) return
    let updated: ElementListC
    switch (latest.type) {
      case 'TEXT':
      case 'LONG TEXT':
      case 'FILEUPLOAD':
      case 'CAMERA':
        updated = { ...latest, values: (rawValue ?? '') as string }
        break
      case 'NUMBER':
        updated = { ...latest, values: rawValue != null ? String(rawValue) : '' }
        break
      case 'BOOLEAN':
        updated = { ...latest, values: rawValue ? '1' : '0' }
        break
      case 'DATETIME':
        updated = { ...latest, dateValue: rawValue as string, values: rawValue as string }
        break
      case 'DROPDOWN':
        updated = { ...latest, values: (rawValue as string[]).join(',') }
        break
      default:
        return
    }
    const withUpdate = fieldsRef.current.map((f, i) => i === fieldIdx ? updated : f)
    const withCalc = recalculate(withUpdate)
    const final = applyCascade(latest.itemName, withCalc)
    setFields(final)
    onValueChanged?.(final)
    setErrors((prev) => { const c = { ...prev }; delete c[latest.itemName]; return c })
  }, [applyCascade, onValueChanged])

  const formObjForRender = useMemo(() => buildFormObj(fields), [fields])

  return (
    <div style={{ fontFamily: 'inherit' }}>
      {/* Card */}
      <div style={{
        backgroundColor: '#fff',
        borderRadius: 12,
        boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
        padding: 24,
      }}>
        {configForm?.name && (
          <>
            <h3 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 700, color: brand.primary }}>
              {configForm.name}
            </h3>
            <div style={{ height: 1, backgroundColor: '#eee', margin: '12px 0 20px' }} />
          </>
        )}

        {/* Grid */}
        <div style={{ display: 'flex', flexWrap: 'wrap', margin: '0 -8px' }}>
          {fields.map((field, idx) => {
            const fieldKey = field.itemName ?? `field-${idx}`
            const err = errors[field.itemName]
            const onChange = (rawValue: unknown) => handleChange(idx, rawValue)
            switch (field.type) {

              /* ── TEXT ─────────────────────────────────────── */
              case 'TEXT': {
                const isParivahanFetch =
                  parivahanMode && field.sapName?.toUpperCase() === 'REGNO'
                const isSarathiFetch =
                  sarathiMode && (
                    SARATHI_FETCH_SAP_NAMES.has(field.sapName?.toUpperCase() ?? '') ||
                    field.display?.toLowerCase().includes('licence') ||
                    field.display?.toLowerCase().includes('license')
                  )
                const showFetch  = isParivahanFetch || isSarathiFetch
                const fetchBusy  = isParivahanFetch ? parivahanLoading : sarathiLoading
                const fetchErrMsg = isParivahanFetch ? parivahanError  : sarathiError
                const onFetch    = () => isParivahanFetch
                  ? fetchParivahan(field.values ?? '')
                  : fetchSarathi(field.values ?? '')

                return (
                  <FieldWrapper key={fieldKey} label={field.display} required={field.isMandatory} error={err} sizing={field.sizingJson}>
                    <input
                      type="text"
                      value={field.values ?? ''}
                      readOnly={field.isReadonly}
                      onChange={(e) => onChange(e.target.value)}
                      style={inputBase(err, field.isReadonly)}
                    />
                    {showFetch && (
                      <>
                        <button
                          onClick={onFetch}
                          disabled={fetchBusy || !field.values?.trim()}
                          style={{
                            marginTop: 6,
                            padding: '5px 12px',
                            backgroundColor: isParivahanFetch ? '#6d28d9' : brand.primary,
                            color: '#fff', border: 'none', borderRadius: 6,
                            fontSize: 12, fontWeight: 600, cursor: 'pointer',
                            opacity: (fetchBusy || !field.values?.trim()) ? 0.6 : 1,
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                          }}
                        >
                          {fetchBusy
                            ? <><i className="fa-solid fa-circle-notch fa-spin" />Fetching…</>
                            : <><i className={`fa-solid ${isParivahanFetch ? 'fa-satellite-dish' : 'fa-id-badge'}`} />Fetch</>
                          }
                        </button>
                        {fetchErrMsg && (
                          <div style={{ color: brand.error, fontSize: 11, marginTop: 4 }}>{fetchErrMsg}</div>
                        )}
                      </>
                    )}
                    {field.load && <LoadingBar />}
                  </FieldWrapper>
                )
              }

              /* ── LONG TEXT ────────────────────────────────── */
              case 'LONG TEXT':
                return (
                  <FieldWrapper key={fieldKey} label={field.display} required={field.isMandatory} error={err} sizing={field.sizingJson}>
                    <textarea
                      rows={4}
                      value={field.values ?? ''}
                      readOnly={field.isReadonly}
                      onChange={(e) => onChange(e.target.value)}
                      style={{ ...inputBase(err, field.isReadonly), resize: 'vertical' }}
                    />
                  </FieldWrapper>
                )

              /* ── NUMBER ───────────────────────────────────── */
              case 'NUMBER':
                return (
                  <FieldWrapper key={fieldKey} label={field.display} required={field.isMandatory} error={err} sizing={field.sizingJson}>
                    <input
                      type="number"
                      value={field.values ?? ''}
                      readOnly={field.isReadonly}
                      placeholder={field.calculation ?? ''}
                      onChange={(e) => onChange(e.target.value)}
                      style={inputBase(err, field.isReadonly)}
                    />
                  </FieldWrapper>
                )

              /* ── DATETIME ─────────────────────────────────── */
              case 'DATETIME': {
                const { min: dtMin, max: dtMax } = parseValidationProps(field.validationProperties, formObjForRender)
                const isDobField = sarathiMode && (
                  field.sapName?.toUpperCase() === 'DOB' ||
                  field.sapName?.toUpperCase() === 'DRVDOB' ||
                  field.display?.toLowerCase().includes('date of birth')
                )
                // Find the licence field value for the Fetch button
                const licenceField = isDobField
                  ? fields.find((f) =>
                      SARATHI_FETCH_SAP_NAMES.has(f.sapName?.toUpperCase() ?? '') ||
                      f.display?.toLowerCase().includes('licence') ||
                      f.display?.toLowerCase().includes('license')
                    )
                  : null
                return (
                  <React.Fragment key={fieldKey}>
                    <FieldWrapper label={field.display} required={field.isMandatory} error={err} sizing={field.sizingJson}>
                      <input
                        type="date"
                        value={field.dateValue ?? ''}
                        readOnly={field.isReadonly}
                        min={dtMin}
                        max={dtMax}
                        onChange={(e) => onChange(e.target.value)}
                        style={inputBase(err, field.isReadonly)}
                      />
                    </FieldWrapper>
                    {isDobField && (
                      <FieldWrapper sizing={{ xs: 12, sm: 12, md: 12, lg: 12 }}>
                        <button
                          type="button"
                          onClick={() => fetchSarathi(licenceField?.values ?? '')}
                          disabled={sarathiLoading || !licenceField?.values?.trim() || !field.dateValue?.trim()}
                          style={{
                            padding: '10px 20px',
                            backgroundColor: sarathiLoading || !licenceField?.values?.trim() || !field.dateValue?.trim() ? '#94a3b8' : brand.primary,
                            color: '#fff', border: 'none', borderRadius: 8,
                            fontSize: 13, fontWeight: 600, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 8,
                          }}
                        >
                          {sarathiLoading
                            ? <><i className="fa-solid fa-circle-notch fa-spin" />Fetching…</>
                            : <><i className="fa-solid fa-magnifying-glass" />Fetch from Sarathi</>
                          }
                        </button>
                        {sarathiError && <div style={{ color: brand.error, fontSize: 11, marginTop: 6 }}>{sarathiError}</div>}
                      </FieldWrapper>
                    )}
                  </React.Fragment>
                )
              }

              /* ── BOOLEAN ──────────────────────────────────── */
              case 'BOOLEAN':
                return (
                  <FieldWrapper key={fieldKey} sizing={field.sizingJson}>
                    <div style={{
                      border: '1px solid #ddd', borderRadius: 8, padding: '10px 14px',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    }}>
                      <span style={{ fontSize: 14, color: brand.textPrimary }}>{field.display}</span>
                      <Toggle
                        checked={field.values === '1'}
                        onChange={(v) => onChange(v)}
                        disabled={field.isReadonly}
                      />
                    </div>
                  </FieldWrapper>
                )

              /* ── CHECKLIST ────────────────────────────────── */
              case 'CHECKLIST':
                return (
                  <FieldWrapper key={fieldKey} sizing={field.sizingJson}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: brand.textPrimary }}>
                      {field.display}
                    </span>
                  </FieldWrapper>
                )

              /* ── FILEUPLOAD / CAMERA ──────────────────────── */
              case 'FILEUPLOAD':
              case 'CAMERA':
                return (
                  <FieldWrapper key={fieldKey} label={field.display} required={field.isMandatory} error={err}
                    sizing={field.sizingJson}>
                    <FileField
                      label={field.display}
                      required={field.isMandatory}
                      value={field.values ?? ''}
                      disabled={field.isReadonly}
                      cameraMode={field.type === 'CAMERA'}
                      error={err}
                      onUploaded={(serverPath) => onChange(serverPath)}
                      onDeleted={() => onChange('')}
                    />
                  </FieldWrapper>
                )

              /* ── DROPDOWN ─────────────────────────────────── */
              case 'DROPDOWN':
                if (!field.ddDatas) {
                  return (
                    <FieldWrapper key={fieldKey} sizing={field.sizingJson}>
                      <SkeletonBox height={42} />
                    </FieldWrapper>
                  )
                }
                return (
                  <FieldWrapper key={fieldKey} label={field.display} required={field.isMandatory} error={err} sizing={field.sizingJson}>
                    <SearchableSelect
                      label={field.display}
                      required={field.isMandatory}
                      disabled={field.isReadonly}
                      options={field.ddDatas}
                      selectedValues={(field.values ?? '').split(',').filter(Boolean)}
                      onChange={(vals) => onChange(vals)}
                      error={err}
                    />
                  </FieldWrapper>
                )

              default:
                return null
            }
          })}
        </div>
      </div>
    </div>
  )
})

export default DynamicForm

/* ─── Small helpers ──────────────────────────────────────────────── */

function parseSizing(str?: string): Sizing | undefined {
  if (!str) return undefined
  try { return JSON.parse(str) } catch { return undefined }
}

/* ─── Global JS helpers (also registered on window for use in expressions) ── */

function _zeroPad(n: number) { return String(n).padStart(2, '0') }

/** Format a Date object or ISO string to a specified pattern.
 *  Supported tokens: yyyy, mm (month), dd.  Default: 'yyyy-MM-dd'. */
export function formatDate(date: Date | string | null | undefined, fmt?: string): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const mo = _zeroPad(d.getMonth() + 1)
  const dy = _zeroPad(d.getDate())
  if (!fmt) return `${y}-${mo}-${dy}`
  return fmt
    .replace(/yyyy/gi, String(y))
    .replace(/mm/gi, mo)
    .replace(/dd/gi, dy)
}

/** Returns the date that is 18 years before today, formatted as 'yyyy-MM-dd'. */
export function getDate18YearsAgo(): string {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 18)
  return formatDate(d)
}

// Register on window so that validationProperties expressions can reference them
;(window as any).formatDate = formatDate
;(window as any).getDate18YearsAgo = getDate18YearsAgo

/* ─── Unified expression evaluator (form + data + helpers) ─────── */

/** Evaluate any JS expression with form, data, formatDate, getDate18YearsAgo in scope.
 *  Expressions may use ${…} template literals or raw JS.
 */
function evalWithHelpers(
  expr: string,
  form: Record<string, unknown>,
  data: unknown[] = []
): unknown {
  if (!expr?.trim()) return undefined
  try {
    const body = expr.includes('${')
      ? `return \`${expr.replace(/`/g, '\\`')}\``
      : `return (${expr})`
    // eslint-disable-next-line no-new-func
    const fn = new Function('form', 'data', 'formatDate', 'getDate18YearsAgo', body)
    return fn(form, data, formatDate, getDate18YearsAgo)
  } catch {
    return undefined
  }
}

/** Mirrors Blazor ProcessJintData — evaluates a JS expression with form + data context.
 *  form  = { itemName: currentValue, ... }
 *  data  = array fetched from datasource URI
 *  Returns DDData[] or [] on error.
 */
function evalJsonData(
  jsonData: string,
  form: Record<string, unknown>,
  data: unknown[]
): DDData[] {
  if (!jsonData?.trim()) return []
  try {
    const result = evalWithHelpers(jsonData.trim(), form, data)
    if (typeof result === 'string') {
      const parsed = JSON.parse(result)
      return Array.isArray(parsed) ? parsed : []
    }
    return Array.isArray(result) ? (result as DDData[]) : []
  } catch {
    return []
  }
}

/** Process a URI template that may contain ${form.fieldName} placeholders */
function processUriTemplate(
  uri: string,
  form: Record<string, unknown>
): string {
  if (!uri?.includes('${')) return uri
  const result = evalWithHelpers(uri, form)
  return typeof result === 'string' ? result : uri
}

/** Re-evaluate all calculation fields using current form values */
function recalculate(fields: ElementListC[]): ElementListC[] {
  const hasCalc = fields.some((f) => f.calculation)
  if (!hasCalc) return fields
  const form = buildFormObj(fields)
  return fields.map((f) => {
    if (!f.calculation) return f
    const result = evalWithHelpers(f.calculation, form)
    if (result == null) return f
    const strVal = String(result)
    if (f.type === 'DATETIME') return { ...f, dateValue: strVal, values: strVal }
    return { ...f, values: strVal }
  })
}

/** Parse field.validationProperties JSON and evaluate any ${…} expressions.
 *  Returns { min, max } for use as HTML date input attributes. */
function parseValidationProps(
  props: string | undefined,
  form: Record<string, unknown>
): { min?: string; max?: string } {
  if (!props?.trim()) return {}
  try {
    const parsed: Record<string, string> = JSON.parse(props)
    const evalStr = (v?: string) => {
      if (!v) return undefined
      if (!v.includes('${')) return v
      // Strip outer ${…} if the whole value is one expression
      const inner = v.trim()
      const result = evalWithHelpers(inner, form)
      return result != null ? String(result) : undefined
    }
    return {
      min: evalStr(parsed.MinDate ?? parsed.minDate),
      max: evalStr(parsed.MaxDate ?? parsed.maxDate),
    }
  } catch {
    return {}
  }
}

/** Build a form-values object keyed by itemName from current fields */
function buildFormObj(fields: ElementListC[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  fields.forEach((f) => {
    if (!f.itemName) return
    obj[f.itemName] = f.type === 'DATETIME' ? (f.dateValue ?? '') : (f.values ?? '')
  })
  return obj
}

function setValueForEdit(field: ElementListC, value: string): ElementListC {
  switch (field.type) {
    case 'TEXT':
    case 'LONG TEXT':
    case 'FILEUPLOAD':
    case 'CAMERA':
    case 'NUMBER':
    case 'DROPDOWN':
      return { ...field, values: value }
    case 'BOOLEAN':
      return { ...field, values: value === '1' ? '1' : '0' }
    case 'DATETIME':
      return { ...field, dateValue: value, values: value }
    default:
      return field
  }
}

function loadEditData(fields: ElementListC[], masterData?: MasterM | null): ElementListC[] {
  if (!masterData?.dataValue) return fields
  let dict: Record<string, unknown> = {}
  try { dict = JSON.parse(masterData.dataValue) } catch { return fields }
  return fields.map((field) => {
    if (!field.display) return field
    const key = Object.keys(dict).find(
      (k) => k.toLowerCase() === field.display!.toLowerCase()
    )
    if (!key) return field
    return setValueForEdit(field, dict[key] != null ? String(dict[key]) : '')
  })
}

function getValueForSerialize(field: ElementListC): unknown {
  const type       = field.type       ?? (field as any).Type
  const dateValue  = field.dateValue  ?? (field as any).DateValue
  const values     = field.values     ?? (field as any).Values
  switch (type) {
    case 'DATETIME':
      return dateValue ?? null
    case 'BOOLEAN':
      return values === '1' ? '1' : '0'
    default:
      return values ?? ''
  }
}

function LoadingBar() {
  return (
    <div style={{ height: 3, backgroundColor: '#e0e0e0', borderRadius: 2, marginTop: 4, overflow: 'hidden' }}>
      <div style={{
        height: '100%', width: '40%', backgroundColor: brand.primary,
        borderRadius: 2, animation: 'slide 1.2s infinite ease-in-out',
      }} />
      <style>{`@keyframes slide { 0%{transform:translateX(-100%)} 100%{transform:translateX(350%)} }`}</style>
    </div>
  )
}

function SkeletonBox({ height }: { height: number }) {
  return (
    <div style={{
      height, backgroundColor: '#ebebeb', borderRadius: 6,
      animation: 'pulse 1.5s infinite',
    }}>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>
    </div>
  )
}

interface ToggleProps {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}

function Toggle({ checked, onChange, disabled }: ToggleProps) {
  return (
    <div
      onClick={() => !disabled && onChange(!checked)}
      style={{
        width: 44, height: 24, borderRadius: 12, position: 'relative',
        backgroundColor: checked ? brand.primary : '#ccc',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background-color 0.2s',
        flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute', top: 3, left: checked ? 23 : 3,
        width: 18, height: 18, borderRadius: '50%', backgroundColor: '#fff',
        transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      }} />
    </div>
  )
}

/* ─── File / Camera field ────────────────────────────────────────── */

/** Reads a File as base64 string (strips data-URI prefix). */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      resolve(result.includes(',') ? result.split(',')[1] : result)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

const FILE_API_BASE = ((import.meta.env.VITE_API_URL as string) ?? '').replace(/\/api$/, '')
/** Converts a server-returned relative path to an absolute preview URL */
const filePreviewUrl = (path: string) =>
  path.startsWith('http') ? path : `${FILE_API_BASE}${path.startsWith('/') ? '' : '/'}${path}`

interface FileFieldProps {
  label: string
  required?: boolean
  error?: string
  value: string           // server path (empty when nothing uploaded)
  disabled?: boolean
  cameraMode?: boolean    // true = CAMERA field (show image + camera buttons); false = FILEUPLOAD (file only)
  onUploaded: (serverPath: string) => void
  onDeleted: () => void
}

function FileField({ label, required, error, value, disabled, cameraMode = false, onUploaded, onDeleted }: FileFieldProps) {
  const [uploading, setUploading]   = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [menuOpen, setMenuOpen]     = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const fileRef    = useRef<HTMLInputElement>(null)
  const videoRef   = useRef<HTMLVideoElement>(null)
  const streamRef  = useRef<MediaStream | null>(null)
  const menuRef    = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  const openCamera = async () => {
    setCameraOpen(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch {
      setUploadError('Camera access denied or not available.')
      setCameraOpen(false)
    }
  }

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width  = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    canvas.toBlob(async (blob) => {
      if (!blob) return
      stopStream()
      setCameraOpen(false)
      const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' })
      await upload(file)
    }, 'image/jpeg', 0.92)
  }

  const closeCamera = () => {
    stopStream()
    setCameraOpen(false)
  }

  const isImage = /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(value)
  const previewUrl = value ? filePreviewUrl(value) : ''

  const APP_ID = (import.meta.env.VITE_APP_ID as string) ?? ''

  const upload = async (file: File) => {
    setUploading(true)
    setUploadError(null)
    try {
      const base64 = await fileToBase64(file)
      const payload = {
        FileName: file.name,
        FileContent: base64,
        Directory: null,
        IsReplace: !!value,
        OldFile: value || null,
      }
      const res = await axiosCon.postWithHeaders('/FileUpload/', payload, { AppID: APP_ID })
      const serverPath: string = typeof res === 'string' ? res : ((res as any)?.data ?? '')
      if (serverPath) {
        onUploaded(serverPath)
      } else {
        setUploadError('Upload failed. Please try again.')
      }
    } catch (err: any) {
      const msg = err?.response?.data ?? err?.message ?? 'Upload failed'
      setUploadError(typeof msg === 'string' ? msg : 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async () => {
    try { await axiosCon.getWithHeaders(`/FileUpload/Delete?objectKey=${encodeURIComponent(value)}`, { AppID: APP_ID }) } catch { /* ignore */ }
    onDeleted()
  }

  const btnBase: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    border: `1px solid ${brand.primary}`, borderRadius: 6,
    padding: '7px 12px', fontSize: 13, fontWeight: 500,
    cursor: 'pointer', backgroundColor: '#fff', color: brand.primary,
  }
  const iconBtnStyle = (color: string): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 32, height: 32, borderRadius: 6,
    border: `1px solid ${color}`, backgroundColor: '#fff',
    color, cursor: 'pointer', fontSize: 14,
  })

  if (value) {
    return (
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 12,
        padding: '10px 14px', border: '1px solid #ddd', borderRadius: 8,
      }}>
        {isImage ? (
          <img
            src={previewUrl}
            alt="preview"
            onClick={() => window.open(previewUrl, '_blank')}
            style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 6, cursor: 'pointer', flexShrink: 0 }}
          />
        ) : (
          <div style={{
            width: 72, height: 72, display: 'flex', alignItems: 'center', justifyContent: 'center',
            backgroundColor: '#f0f4ff', borderRadius: 6, flexShrink: 0,
          }}>
            <i className="fa-solid fa-file" style={{ fontSize: 28, color: brand.primary }} />
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 12, color: '#2e7d32', fontWeight: 500 }}>
            <i className="fa-solid fa-circle-check" style={{ marginRight: 4 }} />Uploaded
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" title="Preview" onClick={() => window.open(previewUrl, '_blank')} style={iconBtnStyle(brand.primary)}>
              <i className="fa-solid fa-eye" />
            </button>
            {!disabled && (
              <button type="button" title="Delete" onClick={handleDelete} style={iconBtnStyle('#d32f2f')}>
                <i className="fa-solid fa-trash" />
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* hidden file input */}
      <input
        ref={fileRef}
        type="file"
        accept={cameraMode ? 'image/*' : 'image/*,.pdf,.doc,.docx'}
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }}
      />

      {cameraMode ? (
        <>
          <div ref={menuRef} style={{ position: 'relative', display: 'inline-block' }}>
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => setMenuOpen((p) => !p)}
              style={{ ...btnBase, opacity: disabled || uploading ? 0.6 : 1, cursor: disabled || uploading ? 'not-allowed' : 'pointer' }}
            >
              <i className="fa-solid fa-camera" />
              {label || 'Add Photo'}{required && ' *'}
            </button>

            {menuOpen && (
              <div style={{
                position: 'absolute', top: '110%', left: 0, zIndex: 100,
                backgroundColor: '#fff', border: '1px solid #ddd',
                borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                minWidth: 160, overflow: 'hidden',
              }}>
                <div
                  onClick={() => { setMenuOpen(false); fileRef.current?.click() }}
                  style={{ padding: '10px 16px', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f5f5f5')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <i className="fa-solid fa-image" style={{ color: brand.primary, width: 16 }} />
                  Gallery
                </div>
                <div
                  onClick={() => { setMenuOpen(false); openCamera() }}
                  style={{ padding: '10px 16px', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, borderTop: '1px solid #eee' }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f5f5f5')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <i className="fa-solid fa-camera" style={{ color: brand.primary, width: 16 }} />
                  Camera
                </div>
              </div>
            )}
          </div>

          {/* Camera preview modal */}
          {cameraOpen && (
            <div style={{
              position: 'fixed', inset: 0, zIndex: 2000,
              backgroundColor: 'rgba(0,0,0,0.85)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16,
            }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                style={{ maxWidth: '90vw', maxHeight: '60vh', borderRadius: 10, background: '#000' }}
              />
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  onClick={capturePhoto}
                  style={{
                    padding: '10px 28px', borderRadius: 8, border: 'none',
                    backgroundColor: brand.primary, color: '#fff',
                    fontSize: 15, fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 8,
                  }}
                >
                  <i className="fa-solid fa-camera" /> Capture
                </button>
                <button
                  type="button"
                  onClick={closeCamera}
                  style={{
                    padding: '10px 20px', borderRadius: 8, border: '1px solid #fff',
                    backgroundColor: 'transparent', color: '#fff',
                    fontSize: 15, cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => fileRef.current?.click()}
          style={{ ...btnBase, opacity: disabled || uploading ? 0.6 : 1, cursor: disabled || uploading ? 'not-allowed' : 'pointer' }}
        >
          <i className="fa-solid fa-paperclip" />
          {label || 'Attach File'}{required && ' *'}
        </button>
      )}

      {uploading && <LoadingBar />}
      {uploadError && <div style={{ color: brand.error, fontSize: 11, marginTop: 4 }}>{uploadError}</div>}
      {error && <div style={{ color: brand.error, fontSize: 11, marginTop: 2 }}>{error}</div>}
    </div>
  )
}
