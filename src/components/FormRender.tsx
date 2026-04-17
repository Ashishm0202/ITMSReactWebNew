import React, { useEffect, useRef, useState } from 'react'
import { cache } from '../utils/cache'
import DynamicForm, { DynamicFormHandle, ElementListC } from './DynamicForm'
import { MasterApi } from '../services/Api'
import { MasterM, ConfigFormM } from '../types/Master'
import { useData } from '../context/DataProvider'
import { brand } from '../theme/colors'
import appAxiosCon from '../services/ApplicationConnection'
import axiosCon from '../services/AxiosConnection'

interface Props {
  formSD?: ElementListC[]          // optional – fetched internally if omitted/empty
  formId?: string                  // explicit Guid override (mirrors Blazor @page "/FormConfig/{ID:guid}")
  configForm?: ConfigFormM
  masterData?: MasterM | null      // pass when editing an existing record
  view?: boolean                   // read-only mode
  parivahanMode?: boolean          // enables vehicle fetch button on REGNO field
  sarathiMode?: boolean            // enables driver fetch button on licence no field
  onClose: () => void
  onSaved?: (saved: MasterM) => void
}

/** Normalize raw PascalCase API schema fields to camelCase ElementListC */
function normalizeField(f: any): ElementListC {
  return {
    ...f,
    itemName:             f.itemName             ?? f.ItemName             ?? f.item_name             ?? '',
    sapName:              f.sapName              ?? f.SapName              ?? f.sap_name,
    type:                 f.type                 ?? f.Type                 ?? '',
    display:              f.display              ?? f.Display              ?? '',
    values:               f.values               ?? f.Values               ?? null,
    dateValue:            f.dateValue            ?? f.DateValue            ?? null,
    isMandatory:          f.isMandatory          ?? f.IsMandatory          ?? false,
    isReadonly:           f.isReadonly           ?? f.IsReadonly           ?? f.IsReadOnly ?? false,
    calculation:          f.calculation          ?? f.Calculation          ?? null,
    validation:           f.validation           ?? f.Validation           ?? null,
    validationMessage:    f.validationMessage    ?? f.ValidationMessage    ?? null,
    validationProperties: f.validationProperties ?? f.ValidationProperties ?? null,
    sizing:               f.sizing               ?? f.Sizing               ?? null,
    dataSourceID:         f.dataSourceID         ?? f.DataSourceID         ?? f.datasourceID ?? f.DatasourceID ?? null,
    jsonData:             f.jsonData             ?? f.JsonData             ?? f.json_data    ?? null,
    load:                 f.load                 ?? f.Load                 ?? false,
    tag:                  f.tag                  ?? f.Tag                  ?? null,
  }
}

const EMPTY_IMG =
  'https://aonapps.in:7089/Uploads/75eeb622-fa55-4ef9-9001-e04c9d3b9958/ScreenShots/Sample_20251219_183812.png'

export default function FormRender({
  formSD: formSDProp = [],
  formId,
  configForm: configFormProp,
  masterData,
  view = false,
  parivahanMode = false,
  sarathiMode = false,
  onClose,
  onSaved,
}: Props) {
  const { currentUser } = useData()
  const formRef = useRef<DynamicFormHandle>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [load, setLoad] = useState(false)
  const [formSD, setFormSD] = useState<ElementListC[]>(formSDProp)
  const [configForm, setConfigForm] = useState<ConfigFormM | undefined>(configFormProp)

  // Mirror Blazor FormConfig OnInitializedAsync: derive effectiveId then fetch schemas
  useEffect(() => {
    if (formSDProp.length > 0) {
      setFormSD(formSDProp.map(normalizeField))
      return
    }

    const effectiveId =
      formId ??
      (configFormProp?.id ? String(configFormProp.id) : null) ??
      (masterData?.Vid ? String(masterData.Vid) : null)

    if (!effectiveId) return

    const schemaKey = `form-schema-v2:${effectiveId}`
    const configKey = `form-config-v2:${effectiveId}`
    const SCHEMA_TTL = 30 * 60 * 1000 // 30 minutes — schemas rarely change

    let cancelled = false
    ;(async () => {
      const cachedSchemas = await cache.get<ElementListC[]>(schemaKey)
      const cachedConfig  = await cache.get<ConfigFormM>(configKey)

      if (cachedSchemas && cachedConfig) {
        if (!cancelled) {
          setFormSD(cachedSchemas.map(normalizeField))
          setConfigForm(cachedConfig)
        }
        return
      }

      setLoad(true)
      try {
        const [schemas, cfg] = await Promise.all([
          cachedSchemas ? Promise.resolve(cachedSchemas) : appAxiosCon.get(`/ConfigMaster/ELE/${effectiveId}`),
          cachedConfig  ? Promise.resolve(cachedConfig)  : appAxiosCon.get(`/ConfigForm/ById/${effectiveId}`),
        ])
        if (!cancelled) {
          const normalized = (schemas ?? []).map(normalizeField)
          await cache.set(schemaKey, normalized, SCHEMA_TTL)
          await cache.set(configKey, cfg ?? configFormProp, SCHEMA_TTL)
          setFormSD(normalized)
          setConfigForm(cfg ?? configFormProp)
        }
      } catch {
        // leave formSD empty – will show empty state
      } finally {
        if (!cancelled) setLoad(false)
      }
    })()

    return () => { cancelled = true }
  }, [formId, configFormProp?.id, masterData?.Vid])

  const saveAction = async () => {
    const valid = formRef.current?.validate()
    if (!valid) return

    let jsonData: string
    let result: Record<string, unknown>
    try {
      result = formRef.current!.serializeAndSubmit()
      jsonData = JSON.stringify(result)
    } catch {
      return
    }

    // Mirror Blazor: FormSD.FirstOrDefault(x => x.FieldName == "SetValue")
    // Value comes from the live serialized result (formSD schema has values: null)
    const setValueField = formSD.find((f) =>
      (f as any).fieldName === 'SetValue' ||
      (f as any).FieldName === 'SetValue' ||
      f.tag === 'SetValue' ||
      f.itemName === 'SetValue'
    )
    // Get the live value from serialized data using the field's display name
    const setValue = setValueField
      ? (result[setValueField.display] ?? result[(setValueField as any).Display] ?? null) as string | null
      : null

    // Blazor: mst.Vid = FormSD.FirstOrDefault().FormId
    //         mst.Vkey = FormSD.FirstOrDefault().Name
    const firstField = formSD[0] as any

    const EMPTY_GUID = '00000000-0000-0000-0000-000000000000'

    const vidValue: string =
      formId ??
      configForm?.id ??
      firstField?.formId ?? firstField?.FormId ??
      EMPTY_GUID

    // Blazor: mst.CompanyId = _company.ID  (from user configuration JSON)
    let companyId: string | null = masterData?.companyId ?? masterData?.CompanyId ?? null
    if (!companyId && currentUser?.configuration) {
      try {
        const cfg = JSON.parse(currentUser.configuration)
        companyId =
          cfg?.CompanyId ?? cfg?.companyId ??
          cfg?.Company?.ID ?? cfg?.company?.id ??
          cfg?.ID ?? cfg?.id ?? null
      } catch { /* ignore */ }
    }

    const mst: MasterM = {
      ...(masterData?.id != null ? { ID: masterData.id } : {}),
      ...(masterData?.id != null ? { Status: 0 } : {}),
       ...(currentUser?.roleId === '566de1d6-04bf-4a0c-9886-840b5d8cd63c'
      ? { Status: 1 }
      : {Status:0}),
      CompanyId: companyId,
      Vid:       vidValue,
      Vkey:      configForm?.name ?? firstField?.name ?? firstField?.Name ?? null,
      Value:     setValue,
      DataValue: jsonData,
      CreatedBy: currentUser?.name ?? null,
      Process:   'Common',
      State:     'Active'
     
    
    }



    try {
      setBusy(true)
      setError(null)
      const res: MasterM = await MasterApi.post(mst)
      if (res) {
        const savedId = res.ID
        const wfId = configForm?.workFlowId ?? (configForm as any)?.WorkFlowId
        const resStatus = res.Status
        if (wfId && savedId && currentUser?.roleId!=='566de1d6-04bf-4a0c-9886-840b5d8cd63c') 
          {
          const docname = `${mst.Value}`
          try {
            const wfPayload = {
              WorkflowID:   wfId,
              InstanceCode: JSON.stringify({ Id: savedId }),
              Data:         JSON.stringify(res),
              Document:     docname,
              UserId:       currentUser?.userID ?? '',
              Header:       JSON.stringify({}),
            }
            await axiosCon.postWithHeaders('/WorkflowOperation/INITIATE', wfPayload, {
              'AppID':          import.meta.env.VITE_APP_ID ?? '',
              'Authorization':  `Bearer ${currentUser?.accessTag ?? ''}`,
              'Content-Type':   'application/json',
            })
          } catch (wfErr: any) {
            console.error('[FormRender] workflow error:', wfErr?.response?.data ?? wfErr?.message)
          }
        }
        onSaved?.(res as any)
        onClose()
      }
    } catch (err: any) {
      const d = err?.response?.data
      const msg = typeof d === 'string' ? d
        : d?.message ?? d?.title ?? d?.errors
          ? JSON.stringify(d.errors)
          : err?.message ?? 'Save failed.'
      console.error('[FormRender] save error:', d ?? err?.message)
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  /* ── loading state (fetching schema) ───────────────────────── */
  if (load) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
        <Spinner />
      </div>
    )
  }

  /* ── empty state ─────────────────────────────────────────────── */
  if (formSD.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 24 }}>
        <img
          src={EMPTY_IMG}
          alt="No form"
          style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 20 }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
        <p style={{ color: brand.textSecondary, marginTop: 16, fontSize: 14 }}>No form fields configured.</p>
      </div>
    )
  }

  /* ── form ────────────────────────────────────────────────────── */
  return (
    <div>
      <DynamicForm
        ref={formRef}
        formSD={formSD}
        configForm={configForm}
        masterData={masterData}
        parivahanMode={parivahanMode}
        sarathiMode={sarathiMode}
      />

      {error && (
        <div style={{
          margin: '12px 0 0',
          padding: '10px 14px',
          backgroundColor: '#fff0f0',
          border: `1px solid ${brand.error}`,
          borderRadius: 8,
          color: brand.error,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <i className="fa-solid fa-triangle-exclamation" />
          {error}
        </div>
      )}

      {!view && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20, gap: 12 }}>
          <button
            onClick={onClose}
            disabled={busy}
            style={{
              padding: '10px 28px',
              backgroundColor: '#fff',
              color: brand.textSecondary,
              border: '1px solid #ccc',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={saveAction}
            disabled={busy}
            style={{
              padding: '10px 32px',
              backgroundColor: busy ? '#aaa' : brand.secondary,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: busy ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              transition: 'background-color 0.2s',
            }}
          >
            {busy ? (
              <>
                <Spinner />
                Saving…
              </>
            ) : (
              <>
                <i className="fa-solid fa-floppy-disk" />
                Submit
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}

/* ─── Spinner dot-loader (matches Blazor .loader CSS) ───────────── */
function Spinner() {
  return (
    <>
      <style>{`
        @keyframes spinDots {
          100% { transform: rotate(1turn); }
        }
        .fd-spinner {
          --d: 14px;
          width: 4px; height: 4px;
          border-radius: 50%;
          color: #fff;
          box-shadow:
            calc(1*var(--d))    calc(0*var(--d))    0 0px,
            calc(.707*var(--d)) calc(.707*var(--d))  0 1px,
            calc(0*var(--d))    calc(1*var(--d))    0 2px,
            calc(-.707*var(--d))calc(.707*var(--d))  0 3px,
            calc(-1*var(--d))   calc(0*var(--d))    0 4px,
            calc(-.707*var(--d))calc(-.707*var(--d)) 0 5px,
            calc(0*var(--d))    calc(-1*var(--d))   0 6px;
          animation: spinDots 1s infinite steps(8);
          flex-shrink: 0;
        }
      `}</style>
      <div className="fd-spinner" />
    </>
  )
}
