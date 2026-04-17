import {
  WorkflowStepTypes,
  ParsedStartData,
  StartData,
  ParsedVariantStepData,
} from '../types/Workflow'

export const parseWorkflowStepData = (
  step: WorkflowStepTypes
): ParsedStartData | ParsedVariantStepData => {
  const payload = JSON.parse(step.data)

  // Variant Approval step
  if (step.name === 'VariantApproval') {
    return payload as ParsedVariantStepData
  }

  // Normal Start / Approval step
  if (payload?.Start) {
    const start = payload.Start as StartData

    const parsedStart: ParsedStartData = {
      ...start,
      Data: typeof start.Data === 'string' ? JSON.parse(start.Data) : (start.Data ?? []),
    }

    // Parse DataValue JSON string into an object so the renderer can use it dynamically
    const rawDataValue = (start as any).DataValue
    if (typeof rawDataValue === 'string') {
      try {
        (parsedStart as any).DataValue = JSON.parse(rawDataValue)
      } catch {
        (parsedStart as any).DataValue = {}
      }
    }

    return parsedStart
  }

  throw new Error(`Unsupported workflow step payload: ${step.name}`)
}
