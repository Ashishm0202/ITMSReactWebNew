export interface MasterItem {
  id?: string | null
  companyId?: string | null
  companyName?: string | null
  locationId?: string | null
  locationName?: string | null
  plantId?: string | null
  vid?: string | null
  vkey?: string | null
  value?: string | null
  process?: string | null
  dataValue?: string | null
  state?: string | null
  status?: number | null
  createdBy?: string | null
  createdOn?: string | null
  updatedBy?: string | null
  updatedOn?: string | null
}

export interface MasterM {
  // PascalCase — used when sending to API
  ID?: string | null
  CompanyId?: string | null
  LocationId?: string | null
  PlantId?: string | null
  Vid?: string | null
  Vkey?: string | null
  Value?: string | null
  DataValue?: string | null
  Process?: string | null
  State?: string | null
  Status?: number | null
  CreatedBy?: string | null
  CreatedOn?: string | null
  UpdatedBy?: string | null
  UpdatedOn?: string | null
  // camelCase — returned by API response
  id?: string | null
  companyId?: string | null
  locationId?: string | null
  plantId?: string | null
  vid?: string | null
  vkey?: string | null
  value?: string | null
  dataValue?: string | null
  process?: string | null
  state?: string | null
  status?: number | null
  createdBy?: string | null
  createdOn?: string | null
  updatedBy?: string | null
  updatedOn?: string | null
}

export interface ConfigFormM {
  id?: string | null
  name: string
  description?: string | null
  workFlowId?: string | null
  status?: number | null
  createdOn?: string | null
  createdBy?: string | null
}
