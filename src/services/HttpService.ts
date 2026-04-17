import axios from "axios";
import type { AxiosInstance, AxiosRequestConfig } from "axios";

const baseURL = import.meta.env.VITE_API_URL;
const appId = import.meta.env.VITE_APP_ID;

class HttpService {
  private http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: baseURL,
    });

    this.http.interceptors.request.use((config) => {
      config.headers["AppId"] = appId;
      return config;
    });
  }

  // ============================
  // GET
  // ============================
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.http.get<T>(url, config);
    return res.data;
  }

  async getString(url: string): Promise<string> {
    const res = await this.http.get(url);
    return res.data;
  }

  // ============================
  // POST
  // ============================
  async post<T>(url: string, data: any): Promise<T> {
    const res = await this.http.post<T>(url, data);
    return res.data;
  }

  async postString(url: string, data: any): Promise<string> {
    const res = await this.http.post(url, data);
    return res.data;
  }

  async postBoolean(url: string, data: any): Promise<boolean> {
    try {
      await this.http.post(url, data);
      return true;
    } catch {
      return false;
    }
  }

  // ============================
  // FILE DOWNLOAD
  // ============================
  async downloadFile(url: string, data: any, filename: string) {
    const res = await this.http.post(url, data, {
      responseType: "blob",
    });

    const blob = new Blob([res.data]);
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  }

  // ============================
  // FILE UPLOAD
  // ============================
  async uploadFile(url: string, formData: FormData): Promise<string> {
    const res = await this.http.post(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return res.data;
  }
}

export default new HttpService();