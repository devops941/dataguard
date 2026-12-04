import apiClient from './api';
import { Report, PaginatedResponse } from '../types';

export const reportService = {
  async createReport(
    datasetId: string,
    format: 'pdf' | 'excel' | 'csv' | 'xlsx',
    reportType: 'full' | 'quality' | 'profiling' | 'outliers' = 'full'
  ): Promise<Report> {
    // Map 'excel' → 'xlsx' to match backend enum
    const backendFormat = format === 'excel' ? 'xlsx' : format;
    const response = await apiClient.post<Report>('/v1/reports', {
      dataset_id: datasetId,
      format: backendFormat,
    });
    return response.data;
  },

  async listReports(params?: {
    page?: number;
    page_size?: number;
    dataset_id?: string;
  }): Promise<PaginatedResponse<Report>> {
    const response = await apiClient.get<PaginatedResponse<Report>>('/v1/reports', { params });
    return response.data;
  },

  async getReport(reportId: string): Promise<Report> {
    const response = await apiClient.get<Report>(`/v1/reports/${reportId}`);
    return response.data;
  },

  async downloadReport(reportId: string): Promise<void> {
    const response = await apiClient.get(`/v1/reports/${reportId}/download`, {
      responseType: 'blob',
    });

    const contentDisposition = response.headers['content-disposition'];
    let filename = `report-${reportId}`;
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?([^"]+)"?/);
      if (match) filename = match[1];
    }

    const url = window.URL.createObjectURL(new Blob([response.data as BlobPart]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async deleteReport(reportId: string): Promise<void> {
    await apiClient.delete(`/v1/reports/${reportId}`);
  },
};
