export interface WorkflowTypes {
  id: string;
  applicationId: string;
  name: string;
  description: string;
  identification: string;
  createdBy: string;
  createdOn: Date;
  lastUpdatedBy: string;
  lastUpdatedOn: Date;
  status: number;
}


export interface WorkflowTaskAssigned {
  instanceId: string;
  workFlowInstanceId: string;
  documentName: string;
  workFlowName: string;
  workFlowDesc: string;
  createdOn: Date;
  initiatedBy: string;
  header: string;
}


export interface WorkflowStepTypes {
  id: string;
  applicationId: string;
  workflowId: string;
  name: string;
  description: string;
  stepType: string;
  getApiCalls: string;
  data: string;
  configurations: string;
  createdBy: string;
  createdOn: Date;
  lastUpdatedBy: string;
  lastUpdatedOn: Date;
  status: number;
}

export interface StartData {
  Id: string;

  Company: string | null;
  Location_Id: string | null;
  Plant_Id: string | null;
  Dept_Id: string | null;
  Sub_deptId: string | null;

  Sample_Id: string | null;
  RefSampleCode: string | null;
  RefDependentSampCode: string;
  SampleCode: string;
  BatchNo: string | null;
  DraftID: string | null;

  NABL: string | null;

  ReceivedWeight: number | null;
  HandoverWeight: number | null;

  DateTime: string; // ISO string
  Shift: string;

  LabUser: string | null;
  ProcessUser: string | null;
  SecurityUser: string | null;

  F_Year: string | null;

  Doc_Date: string; // ISO date
  SampleCollectionDate: string | null;
  SampleCollectionTime: string | null;

  Data: string; // JSON string → parse to ParameterData[]

  HeaderData: any | null;
  InspectionData: any | null;
  SequenceData: any | null;

  Status: number;

  AssignedTo: string | null;
  AssignedTo2: string | null;
  AssignedOn: string | null;
  AssignedOn2: string | null;

  RegisteredOn: string | null;
  RegisteredBy: string | null;

  ReceivedOn: string | null;
  ReceivedBy: string | null;

  AnalystOn: string | null;
  AnalystBy: string | null;

  PublishedOn: string | null;
  PublishedBy: string | null;

  ApprovedOn: string | null;
  ApprovedBy: string | null;

  RejectedOn: string | null;
  RejectedBy: string | null;
  Rejected: boolean | null;

  HandoverOn: string | null;
  HandoverBy: string | null;

  ReversedOn: string | null;
  ReversedBy: string | null;
  ActionOn: string | null;

  RefNo: string | null;
}

export interface ParameterData {
  Param: string;
  Tag: string;
  Sap: string | null;

  Value: number | null;
  Uom: string;

  Min: number | null;
  Max: number | null;

  Seq: string;
  Precision: number;

  DataType: "Number" | "Text" | string;

  SpecialAttributes: string[];
  ReportAttributes: string[];
}


export type ParsedStartData = Omit<StartData, "Data"> & {
  Data: ParameterData[];
};


// variant master types------
export interface VariantMaster {
  ID: string;
  MaterialId: string;
  MatGroup: string;
  MatCode: string;
  PlanType: string;
  CustomerCode: string;
  VariantCode: string;
  VariantName: string;
  VariantDesc: string;
  CreatedBy: string;
  CreatedOn: string; // ISO datetime
  UpdatedBy: string | null;
  UpdatedOn: string | null;
  Status: number;
}

export interface ChemicalProperty {
  ID: string;
  MaterialId: string;
  MatCode: string;
  VariantId: string;
  VariantCode: string;
  TagID: string;
  UomId: string;

  ChemicalName: string;
  DisplayName: string;
  MIC: string;

  StdMin: number | null;
  StdMax: number | null;
  VarMin: number | null;
  VarMax: number | null;

  FromSap: boolean;
  Status: number;

  CreatedBy: string;
  CreatedOn: string; // ISO datetime
  UpdatedBy: string | null;
  UpdateOn: string | null;
}

export interface StartVariantPayload {
  START: {
    variantM: VariantMaster;
    ChemicalProp: ChemicalProperty[];
  },
  VariantApproval: {
    remark: string,
    approval: string
  };
}



export interface ParsedStartStepData {
  Start: ParsedStartData;
}

export interface ParsedVariantStepData {
  START: {
    variantM: VariantMaster;
    ChemicalProp: ChemicalProperty[];
  };
  VariantApproval: {
    remark: string;
    approval: string;
  };
}

export type WorkflowStepDataMap = {
  START_SAMPLE: ParsedStartStepData;
  START_VARIANT: ParsedVariantStepData;
};

export type ParsedWorkflowStep<T extends keyof WorkflowStepDataMap> =
Omit<WorkflowStepTypes, "data"> & {
name: T;
data: WorkflowStepDataMap[T];
};



export interface WorkflowStepTimeline {
  stepName: string;
  stepStatus: number;
  stepStartedOn: string;
  actionBy: string | null;
  actionTime: string | null;
  actionStatus: number | null;
}

// export workflow operation processing types
export type WorkflowPayload = {
  userId: string;
  data: string;
  source: string;
  assignRoles?: string;
  assignUsers?: string;
  stepJump?: string;
  currentStepInstanceId: string;
  currentInstanceId?: string;
  status: number;
};