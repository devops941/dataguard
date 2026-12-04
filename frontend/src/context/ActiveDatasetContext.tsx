import React, { createContext, useContext, useState, useEffect } from 'react';
import { Dataset } from '../types';
import { datasetService } from '../services/datasetService';

export const ENTERPRISE_SAMPLE_DATASETS: Dataset[] = [
  {
    id: 'ds-erp-101',
    name: 'Customer_Master_360.csv',
    description: 'Enterprise global customer master profile containing billing, demographic, and credit risk indicators.',
    workspace_id: 'ws-corp-primary',
    created_by: 'SAP ECC Sync Agent',
    uploaded_by: 'Marcus Vance (Data Steward)',
    file_name: 'Customer_Master_360.csv',
    file_size: 14820100,
    file_type: 'text/csv',
    format: 'CSV',
    row_count: 54200,
    column_count: 24,
    status: 'analyzed',
    quality_score: 92,
    is_active: true,
    tags: ['Customer', 'CRM', 'Tier-1', 'Financial'],
    created_at: '2026-11-15T09:30:00Z',
    updated_at: '2026-11-20T10:15:00Z',
  },
  {
    id: 'ds-erp-102',
    name: 'Financial_Ledger_Transactions_Q3.parquet',
    description: 'General ledger journal entries, cross-currency reconciliations, and tax accounting records.',
    workspace_id: 'ws-corp-primary',
    created_by: 'Oracle ERP Cloud Ingest',
    uploaded_by: 'Elena Rostova (Lead Auditor)',
    file_name: 'Financial_Ledger_Transactions_Q3.parquet',
    file_size: 48920400,
    file_type: 'application/parquet',
    format: 'PARQUET',
    row_count: 184500,
    column_count: 36,
    status: 'analyzed',
    quality_score: 87,
    is_active: true,
    tags: ['Ledger', 'Finance', 'SOX', 'Audited'],
    created_at: '2026-11-12T14:20:00Z',
    updated_at: '2026-11-19T18:45:00Z',
  },
  {
    id: 'ds-erp-103',
    name: 'Supply_Chain_Inventory_Logistics.xlsx',
    description: 'Multi-warehouse stock movements, SKU replenishment buffers, and vendor delivery lead times.',
    workspace_id: 'ws-corp-primary',
    created_by: 'Dynamics 365 Bridge',
    uploaded_by: 'Devon Miller (Supply Ops)',
    file_name: 'Supply_Chain_Inventory_Logistics.xlsx',
    file_size: 8350120,
    file_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    format: 'XLSX',
    row_count: 31250,
    column_count: 18,
    status: 'profiled',
    quality_score: 78,
    is_active: true,
    tags: ['Inventory', 'Logistics', 'Warehouse'],
    created_at: '2026-11-10T11:00:00Z',
    updated_at: '2026-11-18T16:10:00Z',
  },
  {
    id: 'ds-erp-104',
    name: 'Clinical_Trial_Patient_Telemetry_v2.csv',
    description: 'Regulated medical device bio-telemetry, medication dosage compliance, and vitals time-series.',
    workspace_id: 'ws-corp-primary',
    created_by: 'BioResearch Gateway',
    uploaded_by: 'Dr. Sarah Lin (Principal Investigator)',
    file_name: 'Clinical_Trial_Patient_Telemetry_v2.csv',
    file_size: 29401000,
    file_type: 'text/csv',
    format: 'CSV',
    row_count: 98400,
    column_count: 42,
    status: 'analyzed',
    quality_score: 96,
    is_active: true,
    tags: ['Healthcare', 'FDA-21CFR', 'Clinical'],
    created_at: '2026-11-08T08:15:00Z',
    updated_at: '2026-11-17T12:00:00Z',
  },
  {
    id: 'ds-erp-105',
    name: 'ECommerce_Telemetry_Clickstream.json',
    description: 'Raw web traffic events, session funnel abandonments, and basket checkout conversions.',
    workspace_id: 'ws-corp-primary',
    created_by: 'Kafka Realtime Sink',
    uploaded_by: 'Analytics Automation',
    file_name: 'ECommerce_Telemetry_Clickstream.json',
    file_size: 64200100,
    file_type: 'application/json',
    format: 'JSON',
    row_count: 340000,
    column_count: 28,
    status: 'analyzed',
    quality_score: 64,
    is_active: true,
    tags: ['Clickstream', 'Telemetry', 'WebEvents'],
    created_at: '2026-11-05T20:45:00Z',
    updated_at: '2026-11-19T22:30:00Z',
  },
];

interface ActiveDatasetContextType {
  activeDatasetId: string;
  activeDataset: Dataset | null;
  setActiveDatasetId: (id: string) => void;
  datasets: Dataset[];
  refreshDatasets: () => Promise<void>;
}

const ActiveDatasetContext = createContext<ActiveDatasetContextType | undefined>(undefined);

export const ActiveDatasetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [activeDatasetId, setActiveDatasetId] = useState<string>('');

  const fetchDatasets = async () => {
    if (!localStorage.getItem('access_token')) {
      return;
    }
    try {
      const res = await datasetService.listDatasets({ page_size: 50 });
      if (res && res.items) {
        setDatasets(res.items);
        if (res.items.length > 0) {
          if (!activeDatasetId || !res.items.find((d) => d.id === activeDatasetId)) {
            setActiveDatasetId(res.items[0].id);
          }
        } else {
          setActiveDatasetId('');
        }
      }
    } catch {
      // Backend empty or offline
      setDatasets([]);
      setActiveDatasetId('');
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, []);

  const activeDataset = datasets.find((d) => d.id === activeDatasetId) || (datasets.length > 0 ? datasets[0] : null);

  return (
    <ActiveDatasetContext.Provider
      value={{
        activeDatasetId,
        activeDataset,
        setActiveDatasetId,
        datasets,
        refreshDatasets: fetchDatasets,
      }}
    >
      {children}
    </ActiveDatasetContext.Provider>
  );
};

export const useActiveDataset = () => {
  const context = useContext(ActiveDatasetContext);
  if (!context) {
    throw new Error('useActiveDataset must be used within an ActiveDatasetProvider');
  }
  return context;
};
