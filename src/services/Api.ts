import axios from 'axios'
import appAxiosCon from './ApplicationConnection'
import axiosCon from './AxiosConnection'
import { MasterM } from '../types/Master'
import { LoginPayload } from '@/types/Login'
import { GPEntryMasterM } from '@/types/GPEntryMasterM '
import { UserData, UserRole } from '@/types/UserData'
import { WorkflowPayload, WorkflowStepTimeline } from '@/types/Workflow'
import { MaterialM } from '@/types/MaterialM'
import { LocationM } from '@/types/LocationM'

const ApplicationID = import.meta.env.VITE_APP_ID
const CompanyId = import.meta.env.VITE_COMPANY_ID

// Dashboard API
export const dashboardAPI = {
  getAll: async () => {
    try {
      const response = await axiosCon.getWithHeaders('/Dashboard', {
        appid: ApplicationID ?? '',
      })
      return response
    } catch (error) {
      console.error('Error fetching dashboard:', error)
      throw error
    }
  },

  getById: async (id: string) => {
    try {
      const response = await axiosCon.getJSON(`/dashboards/${id}`)
      return response
    } catch (error) {
      console.error('Error fetching dashboard by id:', error)
      throw error
    }
  },

  create: async (dashboard: any) => {
    try {
      const response = await axiosCon.post('/dashboards', dashboard)
      return response
    } catch (error) {
      console.error('Error creating dashboard:', error)
      throw error
    }
  },

  update: async (id: string, dashboard: any) => {
    try {
      const response = await axiosCon.post(`/dashboards/${id}`, dashboard)
      return response
    } catch (error) {
      console.error('Error updating dashboard:', error)
      throw error
    }
  },

  delete: async (id: string) => {
    try {
      const response = await axiosCon.post(`/dashboards/delete/${id}`, {})
      return response
    } catch (error) {
      console.error('Error deleting dashboard:', error)
      throw error
    }
  },
}

// User Api
export const UserApi = {
  getById: async (userId: string) => {
    try {
      const response = await axiosCon.getWithHeaders(`/User/Sel/${userId}`, {
        appid: ApplicationID ?? '',
      })
      return response
    } catch (error) {
      console.error('Error fetching user:', error)
      throw error
    }
  },
  getAll: async () => {
    try {
      const response : UserData[] = await axiosCon.getWithHeaders('/User', {
        appid: ApplicationID ?? '',
      })
      return response;
    } catch (error) {
      console.error('Error fetching users:', error)
      throw error
    }
  },
  post: async (data: any) => {
    try {
      const response = await axiosCon.postWithHeaders('/User', data, {
        appid: ApplicationID ?? '',
      })
      return response
    } catch (error) {
      console.error('Error creating user:', error)
      throw error
    }
  },

}

// User Roles Api
export const UserRolesApi = {
  getByRoleId: async (roleId: string) => {
    try {
      const response: UserRole = await axiosCon.getWithHeaders(`/Role/Sel/${roleId}`, {
        appid: ApplicationID ?? '',
      })
      return response
    } catch (error) {
      console.error('Error fetching user roles:', error)
      throw error
    }
  },
}

//Roles Api
export const RolesApi = {
  getAll: async () => {
    try {
      const response = await axiosCon.getWithHeaders('/Role/ACT', {
        appid: ApplicationID ?? '',
      })
      return response
    } catch (error) {
      console.error('Error fetching roles:', error)
      throw error
    }
  },
}

// Login Api
export const LoginApi = {
  post: async (data: LoginPayload) => {
    try {
      const response = await axiosCon.postWithHeaders('/Login', data, {
        appid: ApplicationID ?? '',
        'Content-Type': 'application/json-patch+json',
        accept: 'text/plain',
      })
      return response
    } catch (error) {
      console.error('Error fetching Login:', error)
      throw error
    }
  },
}

// Navigation Api
export const NavigationApi = {
  getAll: async () => {
    try {
      const res = await axiosCon.getWithHeaders('/Navigation', {
        appid: ApplicationID ?? '',
      })
      return res
    } catch (error) {
      console.error('Error fetching Navigation', error)
      throw error
    }
  },
}

// Navigation config for role based
export const NavigationConfig = {
  getAll: async (roleId: string) => {
    try {
      const res = await axiosCon.getWithHeaders(`/NavigationConfig/${roleId}`, {
        appid: ApplicationID ?? '',
      })
      return res
    } catch (error) {
      console.log('Error fetching Navigation Config', error)
      throw error
    }
  },
}

// Location Masters


// Plant Data
export const PlantApi = {
  getAct: async (locationId: string) => {
    try {
      const res = await appAxiosCon.get(`/PlantMasters/ACT/${locationId}`)
      return res
    } catch (error) {
      console.log('Error fetching Plant', error)
      throw error
    }
  },
}

// SBU Data
export const SBUApi = {
  getAct: async (PlantId: string) => {
    try {
      const res = await appAxiosCon.get(`/DeptMasters/ACT/${PlantId}`)
      return res
    } catch (error) {
      console.log('Error fetching SBU', error)
      throw error
    }
  },
}

// Sub-SBU Data
export const subSbuApi = {
  getAct: async (unitId: string) => {
    try {
      const res = await appAxiosCon.get(`/SubDepartments/${unitId}`)
      return res
    } catch (error) {
      console.log('Error fetching SBU', error)
      throw error
    }
  },
}

// Sample Data Api
export const SampleApi = {
  getAct: async (subUnitId: string) => {
    try {
      const res = await appAxiosCon.get(`/SampleMasters/ACT/${subUnitId}`)
      return res
    } catch (error) {
      console.log('Error fetching SBU', error)
      throw error
    }
  },
}

// Shift Masters
export const ShiftMaterApi = {
  getLocationWise: async (locationId: string) => {
    try {
      const res = await appAxiosCon.get(`/ShiftMasters/LocationWise/${locationId}`)
      return res
    } catch (error) {
      console.log(error)
      throw error
    }
  },
}

// Notification
export const NotifyApi = {
  postNotify: async (_data: string) => {
    try {
      const res = await appAxiosCon.get('/UlipNotify')
      return res
    } catch (error) {
      console.log(error)
      throw error
    }
  },
}

// Form Fields API  — VITE_APP_API_URL
export const FormFieldsApi = {
  getAll: async () => {
    try {
      const res = await appAxiosCon.get('/FormFields/GETALL')
      return res
    } catch (error) {
      console.error('Error fetching FormFields', error)
      throw error
    }
  },
}

// Lookup Master API  — VITE_APP_API_URL
export const LookupApi = {
  getAll: async () => {
    try {
      const res = await appAxiosCon.get('/LookupMaster/ALL')
      return res
    } catch (error) {
      console.error('Error fetching Lookups', error)
      throw error
    }
  },
}

// Data Source API  — VITE_API_URL
export const DataSourceApi = {
  getActive: async () => {
    try {
      const res = await axiosCon.getWithHeaders('/datasources/act', { appid: ApplicationID ?? '' })
      return res
    } catch (error) {
      console.error('Error fetching DataSources', error)
      throw error
    }
  },
}

// Config Schema (ConfigMaster) API  — VITE_APP_API_URL
export const ConfigSchemaApi = {
  getByFormId: async (formId: string) => {
    try {
      const res = await appAxiosCon.get('/ConfigMaster/' + formId)
      return res
    } catch (error) {
      console.error('Error fetching ConfigSchema', error)
      throw error
    }
  },

  save: async (data: any) => {
    try {
      const res = await appAxiosCon.post('/ConfigMaster', data)
      return res
    } catch (error) {
      console.error('Error saving ConfigSchema', error)
      throw error
    }
  },

  saveSequence: async (data: any[]) => {
    try {
      const res = await appAxiosCon.post('/ConfigMaster/SEQ', data)
      return res
    } catch (error) {
      console.error('Error saving sequence', error)
      throw error
    }
  },
}

// Analysis Definition API  — VITE_APP_API_URL
export const AnalysisDefinitionApi = {
  get: async (formId: string) => {
    try {
      const res = await appAxiosCon.get('/AnalysisDefination/AnalysisDefination/' + formId)
      return res
    } catch (error) {
      console.error('Error fetching AnalysisDefinition', error)
      throw error
    }
  },

  fetch: async (sourceFormId: string, targetFormId: string) => {
    try {
      const res = await appAxiosCon.post(
        `/AnalysisDefination/AnalysisDefinationFetch/${sourceFormId}/${targetFormId}`,
        null
      )
      return res
    } catch (error) {
      console.error('Error fetching AnalysisDefinition', error)
      throw error
    }
  },
}

// Config Form API
export const ConfigFormApi = {
  getAll: async () => {
    try {
      const res = await appAxiosCon.get('/ConfigForm/GETALL')
      return res
    } catch (error) {
      console.error('Error fetching ConfigForm', error)
      throw error
    }
  },

  save: async (data: any) => {
    try {
      const res = await appAxiosCon.post('/ConfigForm', data)
      return res
    } catch (error) {
      console.error('Error saving ConfigForm', error)
      throw error
    }
  },

  delete: async (id: string | number) => {
    try {
      const res = await appAxiosCon.post(`/ConfigForm/DELETE/${id}`, {})
      return res
    } catch (error) {
      console.error('Error deleting ConfigForm', error)
      throw error
    }
  },
}

// Workflow management
export const getWorkFlowData = async () => {
  try {
    const res = await axiosCon.getWithHeaders('/WorkflowMaster', {
      appid: ApplicationID ?? '',
    })
    return res
  } catch (error) {
    throw error
  }
}

export const getWorkflowTaskData = async (userId: string) => {
  try {
    const res = await axiosCon.getWithHeaders(
      `/WorkflowOperation/ASSIGNEDTASK/${userId}`,
      { appid: ApplicationID ?? '' }
    )
    return res
  } catch (error) {
    console.log(error)
    throw error
  }
}

export const getWorkFlowStep = async (workFlowId: string) => {
  try {
    const res = axiosCon.getWithHeaders(`/WorkflowStep/${workFlowId}`, {
      appid: ApplicationID ?? '',
    })
    return res
  } catch (error) {
    console.log(error)
    throw error
  }
}

export const getWorkflowOperation = async (stepInstanceId: string) => {
  try {
    const res = axiosCon.getWithHeaders(
      `/WorkflowOperation/USRTASK/${stepInstanceId}`,
      { appid: ApplicationID ?? '' }
    )
    return res
  } catch (error) {
    throw error
  }
}

export const getWorkflowTimeline = async (instanceId: string) => {
  try {
    const res = await axiosCon.postWithHeaders('/WorkflowOperation/TIMELINE', JSON.stringify(instanceId), {
      appid: ApplicationID ?? '',
      'Content-Type': 'application/json',
    })
    return res as WorkflowStepTimeline[]
  } catch (error) {
    throw error
  }
}

//post workflow operation
export const postWorkflowOperation = async (data: any) => {
  try {
    const res = await axiosCon.postWithHeaders('/WorkflowOperation/PROCESS', data, {
      appid: ApplicationID ?? '',
    })
    return res
  } catch (error) {
    throw error
  }
}

// Master API
export const MasterApi = {
  post: async (data: any): Promise<MasterM> => {
    const raw = await axios.post(`${import.meta.env.VITE_APP_API_URL}/Master`, data)
    const d = raw.data
    // Normalize camelCase API response → PascalCase MasterM
    const result: MasterM = {
      ID:         d.id          ?? d.ID         ?? null,
      CompanyId:  d.companyId   ?? d.CompanyId  ?? null,
      LocationId: d.locationId  ?? d.LocationId ?? null,
      PlantId:    d.plantId     ?? d.PlantId    ?? null,
      Vid:        d.vid         ?? d.Vid        ?? null,
      Vkey:       d.vkey        ?? d.Vkey       ?? null,
      Value:      d.value       ?? d.Value      ?? null,
      DataValue:  d.dataValue   ?? d.DataValue  ?? null,
      Process:    d.process     ?? d.Process    ?? null,
      State:      d.state       ?? d.State      ?? null,
      Status:     d.status      ?? d.Status     ?? null,
      CreatedBy:  d.createdBy   ?? d.CreatedBy  ?? null,
      CreatedOn:  d.createdOn   ?? d.CreatedOn  ?? null,
      UpdatedBy:  d.updatedBy   ?? d.UpdatedBy  ?? null,
      UpdatedOn:  d.updatedOn   ?? d.UpdatedOn  ?? null,
    }
    return result
  },
}
export const GPEntryMasterApi = {

  getAll: async (): Promise<GPEntryMasterM[]> => {
    const res = await appAxiosCon.get('/GPEntryMaster')
    return res
  },

  save: async (data: GPEntryMasterM): Promise<any> => {
    const res = await appAxiosCon.post('/GPEntryMaster', data)
    return res
  },

  delete: async (id: string): Promise<any> => {
    const res = await axios.delete(`${import.meta.env.VITE_APP_API_URL}/GPEntryMaster/${id}`)
    return res.data
  },

  approve: async (id: string): Promise<any> => {
    const res = await appAxiosCon.post(`/GPEntryMaster/approve/${id}`, {})
    return res
  },
} 
// Transporter
export const getTransporter = async () => {
  try {
    const res = await appAxiosCon.get('/Master/Transporter')
    return typeof res === 'string' ? JSON.parse(res) : res
  } catch (error) {
    console.log(error)
    throw error
  }
}

// Vehicle
export const getVehicle = async () => {
  try {
    const res = await appAxiosCon.get('/Master/Vehicle')
    console.log(res);
    
    return typeof res === 'string' ? JSON.parse(res) : res
  } catch (error) {
    console.log(error)
    throw error
  }
}

// Driver
export const getDriver = async () => {
  try {
    const res = await appAxiosCon.get('/Master/Driver')
    return typeof res === 'string' ? JSON.parse(res) : res
    
  } catch (error) {
    console.log(error)
    throw error
  }
}

// Material API
export const MaterialApi = {

  // ✅ GET ALL
  getAll: async (): Promise<MaterialM[]> => {
    try {
      const res = await appAxiosCon.get('/Material/ALL')
      return res
    } catch (error) {
      console.error('Error fetching materials:', error)
      throw error
    }
  },

  // ✅ GET ACTIVE
  getActive: async (): Promise<MaterialM[]> => {
    try {
      const res = await appAxiosCon.get('/Material/ACT')
      return res
    } catch (error) {
      console.error('Error fetching active materials:', error)
      throw error
    }
  },

  // ✅ POST (INSERT / UPDATE)
  save: async (data: MaterialM): Promise<any> => {
    try {
      const res = await appAxiosCon.post('/Material', data)
      return res
    } catch (error) {
      console.error('Error saving material:', error)
      throw error
    }
  }
}


export const LocationApi = {

  // ✅ GET ALL (by CompanyId)
  getAll: async (): Promise<LocationM[]> => {
    try {
      const res = await appAxiosCon.get(`/LocationMasters/${CompanyId}`)
      return typeof res === 'string' ? JSON.parse(res) : res
    } catch (error) {
      console.error('Error fetching locations:', error)
      throw error
    }
  },

  // ✅ GET ACTIVE
  getActive: async (): Promise<LocationM[]> => {
    try {
      const res = await appAxiosCon.get(`/LocationMasters/ACT?CompanyId=${CompanyId}`)
      return typeof res === 'string' ? JSON.parse(res) : res
    } catch (error) {
      console.error('Error fetching active locations:', error)
      throw error
    }
  },

  // ✅ GET BY ID
  getById: async (id: string): Promise<LocationM> => {
    try {
      const res = await appAxiosCon.get(`/LocationMasters/SEL/${id}`)
      return res
    } catch (error) {
      console.error('Error fetching location by id:', error)
      throw error
    }
  },

  // ✅ GET JSON DATA (LOCDATA)
  getLocData: async (id: string): Promise<any> => {
    try {
      const res = await appAxiosCon.get(`/LocationMasters/LOCDATA/${id}`)
      return typeof res === 'string' ? JSON.parse(res) : res
    } catch (error) {
      console.error('Error fetching location data:', error)
      throw error
    }
  },

  // ✅ SAVE (INSERT / UPDATE)
  save: async (data: LocationM): Promise<any> => {
    try {
      const payload = {
        ...data,
        companyId: CompanyId,
      }

      const res = await appAxiosCon.post('/LocationMasters', payload)
      return res
    } catch (error) {
      console.error('Error saving location:', error)
      throw error
    }
  }
}