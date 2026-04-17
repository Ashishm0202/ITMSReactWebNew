export interface GPEntryMasterM {
  id?: string

  companyId?: string
  plantId?: string

  vehicleNo: string
  driverName?: string
  gatepassNo?: string

  loadingUnloadingFlag: number
  jsonData?: string
  transporter?: string

  processType: string
  vehicleStatus: number

  createdBy?: string
  updatedBy?: string

  multiWT: boolean
  status?: string
  prefix?: string
  weightStatus?: string
}